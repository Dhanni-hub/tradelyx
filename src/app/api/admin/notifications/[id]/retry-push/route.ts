import { NextResponse } from "next/server";
import { getApiUser, hasPermission } from "@/lib/auth/session";
import { checkRateLimit, getClientIp } from "@/lib/auth/rate-limit";
import { audit } from "@/lib/audit/log";
import { prisma } from "@/lib/db/client";
import { isWebPushConfigured, sendWebPushForNotification } from "@/lib/push/server";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const actor = await getApiUser();
  if (!actor || !(await hasPermission(actor.id, "NOTIFICATIONS_SEND"))) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  if (!checkRateLimit(`push-retry:${actor.id}`, 5, 60_000).allowed) {
    return NextResponse.json({ error: "Wait a moment before retrying push delivery again." }, { status: 429 });
  }
  if (!isWebPushConfigured()) return NextResponse.json({ error: "Web Push is not fully configured on this server." }, { status: 503 });

  const { id } = await context.params;
  const notification = await prisma.notification.findUnique({ where: { id }, select: { id: true } });
  if (!notification) return NextResponse.json({ error: "Notification not found." }, { status: 404 });

  const eligibleFailures = await prisma.pushDelivery.count({
    where: { notificationId: id, status: "FAILED", attempts: { lt: 6 } },
  });
  if (!eligibleFailures) return NextResponse.json({ error: "There are no failed device deliveries eligible for retry." }, { status: 409 });

  const result = await sendWebPushForNotification(id, { retryFailed: true });
  await audit({
    actorId: actor.id,
    action: "PUSH_DELIVERY_RETRY",
    entityType: "Notification",
    entityId: id,
    metadata: { eligibleFailures, sent: result.sent },
    ipAddress: getClientIp(request),
  });

  return NextResponse.json({ eligibleFailures, sent: result.sent });
}
