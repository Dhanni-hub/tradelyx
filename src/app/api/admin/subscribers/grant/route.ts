import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/client";
import { getApiUser, hasPermission } from "@/lib/auth/session";
import { audit } from "@/lib/audit/log";
import { getClientIp } from "@/lib/auth/rate-limit";
import { sendAdminTelegramAlert } from "@/lib/telegram/admin-alerts";
import { sendTelegramToUser } from "@/lib/telegram/member-updates";

const grantSchema = z.object({
  email: z.string().trim().email(),
  durationDays: z.number().int().min(1).max(365),
  reason: z.string().trim().min(3).max(300),
});

export async function POST(request: Request) {
  const actor = await getApiUser();
  if (!actor || !(await hasPermission(actor.id, "SUBSCRIPTIONS_MANAGE"))) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = grantSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid input" },
      { status: 400 }
    );
  }

  const target = await prisma.user.findUnique({
    where: { emailNormalized: parsed.data.email.toLowerCase().trim() },
  });
  if (!target) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  const plan = await prisma.plan.findUnique({
    where: { code: "PRO" },
    include: { currentVersion: true },
  });
  if (!plan || !plan.currentVersionId) {
    return NextResponse.json({ error: "PRO plan missing" }, { status: 400 });
  }

  const now = new Date();
  const expiresAt = new Date(
    now.getTime() + parsed.data.durationDays * 24 * 60 * 60 * 1000
  );

  const sub = await prisma.subscription.create({
    data: {
      userId: target.id,
      planId: plan.id,
      planVersionId: plan.currentVersionId,
      status: "COMPLIMENTARY",
      purchasePriceKobo: 0,
      durationDays: parsed.data.durationDays,
      startedAt: now,
      expiresAt,
      isComplimentary: true,
      compGrantedBy: actor.id,
      compReason: parsed.data.reason,
    },
  });

  await audit({
    actorId: actor.id,
    action: "SUBSCRIPTION_GRANTED",
    entityType: "Subscription",
    entityId: sub.id,
    metadata: {
      targetUserId: target.id,
      durationDays: parsed.data.durationDays,
      reason: parsed.data.reason,
    },
    ipAddress: getClientIp(request),
  });

  await sendAdminTelegramAlert(`TRADElyx · Complimentary Pro access granted\nDuration: ${parsed.data.durationDays} days\nReason: ${parsed.data.reason}`);
  await sendTelegramToUser(target.id, `TRADElyx membership update\nPro access has been activated for ${parsed.data.durationDays} days.`);

  return NextResponse.json({ subscription: sub }, { status: 201 });
}
