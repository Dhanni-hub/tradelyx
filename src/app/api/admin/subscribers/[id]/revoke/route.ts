import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/client";
import { getApiUser, hasPermission } from "@/lib/auth/session";
import { audit } from "@/lib/audit/log";
import { getClientIp } from "@/lib/auth/rate-limit";
import { sendAdminTelegramAlert } from "@/lib/telegram/admin-alerts";
import { sendTelegramToUser } from "@/lib/telegram/member-updates";

const revokeSchema = z.object({
  reason: z.string().trim().min(3).max(300),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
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

  const parsed = revokeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Revocation reason required" }, { status: 400 });
  }

  const { id } = await context.params;
  const sub = await prisma.subscription.update({
    where: { id },
    data: {
      status: "REVOKED",
      revokedAt: new Date(),
      revokedBy: actor.id,
      revokeReason: parsed.data.reason,
    },
    select: { id: true, userId: true, status: true },
  });

  await audit({
    actorId: actor.id,
    action: "SUBSCRIPTION_REVOKED",
    entityType: "Subscription",
    entityId: sub.id,
    metadata: { reason: parsed.data.reason },
    ipAddress: getClientIp(request),
  });

  await sendAdminTelegramAlert(`TRADElyx · Pro access revoked\nReason: ${parsed.data.reason}`);
  await sendTelegramToUser(sub.userId, "TRADElyx membership update\nYour Pro access was revoked. Contact support if you believe this was a mistake.");

  return NextResponse.json({ subscription: sub });
}
