import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/client";
import { getApiUser, hasPermission } from "@/lib/auth/session";
import { audit } from "@/lib/audit/log";
import { getClientIp } from "@/lib/auth/rate-limit";
import { sendAdminTelegramAlert } from "@/lib/telegram/admin-alerts";
import { sendTelegramToUsers } from "@/lib/telegram/member-updates";
import type { Prisma } from "@prisma/client";
import { isApprovedMarketNewsSource } from "@/lib/notifications/market-news-source";

const notifSchema = z.object({
  title: z.string().trim().min(3).max(120),
  body: z.string().trim().min(5).max(2000),
  targetTier: z.enum(["ALL", "FREE", "PRO"]),
  category: z.enum(["ANNOUNCEMENTS", "MARKET_NEWS"]).default("ANNOUNCEMENTS"),
  sourceName: z.string().trim().max(120).optional(),
  sourceUrl: z.string().url().max(2048).optional(),
  sourcePublishedAt: z.string().datetime().optional(),
  sourceConfirmed: z.boolean().default(false),
}).superRefine((data, context) => {
  if (data.category !== "MARKET_NEWS") return;
  if (!data.sourceName || data.sourceName.length < 2) {
    context.addIssue({ code: "custom", message: "Add the publication or source name.", path: ["sourceName"] });
  }
  if (!data.sourceUrl) {
    context.addIssue({ code: "custom", message: "Add the original source URL.", path: ["sourceUrl"] });
  }
  if (!data.sourceConfirmed) {
    context.addIssue({ code: "custom", message: "Confirm that you reviewed the source before sending market news.", path: ["sourceConfirmed"] });
  }
});

export async function POST(request: Request) {
  const actor = await getApiUser();
  if (!actor || !(await hasPermission(actor.id, "NOTIFICATIONS_SEND"))) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = notifSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid input" },
      { status: 400 }
    );
  }

  if (parsed.data.category === "MARKET_NEWS") {
    const allowedDomains = (process.env.MARKET_NEWS_ALLOWED_DOMAINS ?? "")
      .split(",")
      .map((domain) => domain.trim().toLowerCase().replace(/^\.+|\.+$/g, ""))
      .filter(Boolean);
    if (!allowedDomains.length) {
      return NextResponse.json({ error: "Market news is unavailable until MARKET_NEWS_ALLOWED_DOMAINS is configured." }, { status: 503 });
    }
    if (!isApprovedMarketNewsSource(parsed.data.sourceUrl!, allowedDomains)) {
      return NextResponse.json({ error: "This source domain is not on the approved market news list." }, { status: 400 });
    }
  }

  const now = new Date();
  const activePro: Prisma.UserWhereInput = {
    subscriptions: {
      some: {
        plan: { code: "PRO" },
        status: { in: ["ACTIVE", "COMPLIMENTARY"] },
        expiresAt: { gt: now },
      },
    },
  };
  const users = await prisma.user.findMany({
    where: {
      isActive: true,
      ...(parsed.data.targetTier === "PRO" ? activePro : {}),
      ...(parsed.data.targetTier === "FREE" ? { NOT: activePro } : {}),
    },
    select: { id: true },
  });

  const notif = await prisma.notification.create({
    data: {
      title: parsed.data.title,
      body: parsed.data.body,
      category: parsed.data.category,
      targetTier: parsed.data.targetTier === "ALL" ? null : parsed.data.targetTier,
      sourceName: parsed.data.category === "MARKET_NEWS" ? parsed.data.sourceName : null,
      sourceUrl: parsed.data.category === "MARKET_NEWS" ? parsed.data.sourceUrl : null,
      sourcePublishedAt: parsed.data.category === "MARKET_NEWS" && parsed.data.sourcePublishedAt
        ? new Date(parsed.data.sourcePublishedAt)
        : null,
      isVerified: parsed.data.category === "MARKET_NEWS" && parsed.data.sourceConfirmed,
      createdBy: actor.id,
    },
  });

  if (users.length > 0) {
    await prisma.notificationDelivery.createMany({
      data: users.map((u) => ({ notificationId: notif.id, userId: u.id })),
      skipDuplicates: true,
    });
  }

  await audit({
    actorId: actor.id,
    action: "NOTIFICATION_SENT",
    entityType: "Notification",
    entityId: notif.id,
    metadata: { targetTier: parsed.data.targetTier, recipientCount: users.length },
    ipAddress: getClientIp(request),
  });

  const { sendWebPushForNotification } = await import("@/lib/push/server");
  const memberTelegramText = [
    `TRADElyx · ${parsed.data.title}`,
    "",
    parsed.data.body,
    ...(parsed.data.category === "MARKET_NEWS" && parsed.data.sourceUrl
      ? ["", `Source: ${parsed.data.sourceName}`, parsed.data.sourceUrl]
      : []),
    "",
    `Open TRADElyx: ${process.env.APP_URL ?? ""}`,
  ].join("\n");
  const sideChannels = await Promise.allSettled([
    sendAdminTelegramAlert(`TRADElyx · Member notification sent\nAudience: ${parsed.data.targetTier}\nRecipients: ${users.length}\nTitle: ${parsed.data.title}`),
    sendTelegramToUsers(users.map((user) => user.id), memberTelegramText),
    sendWebPushForNotification(notif.id),
  ]);
  if (sideChannels.some((result) => result.status === "rejected")) {
    console.error("One or more notification channels failed; the in-app notification was saved.");
  }

  return NextResponse.json({ notification: notif, recipientCount: users.length }, { status: 201 });
}
