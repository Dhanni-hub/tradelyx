import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/client";
import { getApiUser, hasPermission } from "@/lib/auth/session";
import { audit } from "@/lib/audit/log";
import { getClientIp } from "@/lib/auth/rate-limit";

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
  });

  await audit({
    actorId: actor.id,
    action: "SUBSCRIPTION_REVOKED",
    entityType: "Subscription",
    entityId: sub.id,
    metadata: { reason: parsed.data.reason },
    ipAddress: getClientIp(request),
  });

  return NextResponse.json({ subscription: sub });
}
