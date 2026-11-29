import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/client";
import { getApiUser } from "@/lib/auth/session";
import { ngnToKobo } from "@/lib/payments/paystack";
import { audit } from "@/lib/audit/log";
import { getClientIp } from "@/lib/auth/rate-limit";

const planSchema = z.object({
  displayName: z.string().trim().min(2).max(50),
  description: z.string().trim().min(5).max(500),
  priceNgn: z.number().int().min(100),
  durationDays: z.number().int().min(1).max(365),
  promoNgn: z.number().int().min(100).optional().nullable(),
  promoEndsAt: z.string().optional().nullable(),
  benefits: z.array(z.string().trim().min(2)).min(1),
  historyDays: z.number().int().min(1).max(365),
  isPublished: z.boolean(),
});

export async function POST(request: Request) {
  const user = await getApiUser();
  if (!user || user.role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Forbidden: Super Admin only" }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = planSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid plan data" },
      { status: 400 }
    );
  }

  const plan = await prisma.plan.findUnique({ where: { code: "PRO" } });
  if (!plan) {
    return NextResponse.json({ error: "PRO plan not initialized" }, { status: 404 });
  }

  const priceKobo = ngnToKobo(parsed.data.priceNgn);
  const promoKobo = parsed.data.promoNgn ? ngnToKobo(parsed.data.promoNgn) : null;

  // Create immutable new PlanVersion — existing subscriptions retain their original version & terms
  const newVersion = await prisma.$transaction(async (tx) => {
    const version = await tx.planVersion.create({
      data: {
        planId: plan.id,
        displayName: parsed.data.displayName,
        description: parsed.data.description,
        priceKobo,
        durationDays: parsed.data.durationDays,
        promoKobo,
        promoEndsAt: parsed.data.promoEndsAt ? new Date(parsed.data.promoEndsAt) : null,
        benefits: parsed.data.benefits,
        historyDays: parsed.data.historyDays,
        isPublished: parsed.data.isPublished,
        createdBy: user.id,
      },
    });

    await tx.plan.update({
      where: { id: plan.id },
      data: { currentVersionId: version.id },
    });

    return version;
  });

  await audit({
    actorId: user.id,
    action: "PLAN_PRICE_CHANGED",
    entityType: "PlanVersion",
    entityId: newVersion.id,
    metadata: {
      priceKobo,
      durationDays: parsed.data.durationDays,
      isPublished: parsed.data.isPublished,
    },
    ipAddress: getClientIp(request),
  });

  return NextResponse.json({ version: newVersion });
}
