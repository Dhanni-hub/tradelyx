import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/client";
import { getApiUser, hasPermission } from "@/lib/auth/session";
import { audit } from "@/lib/audit/log";
import { getClientIp } from "@/lib/auth/rate-limit";
import { sendAdminTelegramAlert } from "@/lib/telegram/admin-alerts";
import { sendTelegramToUsers } from "@/lib/telegram/member-updates";
import type { Prisma } from "@prisma/client";

const notifSchema = z.object({
  title: z.string().trim().min(3).max(120),
  body: z.string().trim().min(5).max(2000),
  targetTier: z.enum(["ALL", "FREE", "PRO"]),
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
      targetTier: parsed.data.targetTier === "ALL" ? null : parsed.data.targetTier,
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

  await sendAdminTelegramAlert(`TRADElyx · Member notification sent\nAudience: ${parsed.data.targetTier}\nRecipients: ${users.length}\nTitle: ${parsed.data.title}`);
  await sendTelegramToUsers(users.map((user) => user.id), `TRADElyx · ${parsed.data.title}\n\n${parsed.data.body}\n\nOpen TRADElyx: ${process.env.APP_URL ?? ""}`);

  return NextResponse.json({ notification: notif, recipientCount: users.length }, { status: 201 });
}
