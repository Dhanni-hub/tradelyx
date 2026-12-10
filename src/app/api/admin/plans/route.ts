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
  promoEndsAt: z.string().datetime({ offset: true }).optional().nullable(),
  benefits: z.array(z.string().trim().min(2)).min(1),
  historyDays: z.number().int().min(1).max(365),
  isPublished: z.boolean(),
}).superRefine((data, context) => {
  if (data.promoNgn != null && data.promoNgn >= data.priceNgn) {
    context.addIssue({ code: "custom", path: ["promoNgn"], message: "Discount price must be lower than the original price" });
  }
  if (data.promoNgn != null && data.promoEndsAt && new Date(data.promoEndsAt) <= new Date()) {
    context.addIssue({ code: "custom", path: ["promoEndsAt"], message: "Discount end date must be in the future" });
  }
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
  const promoKobo = parsed.data.promoNgn != null ? ngnToKobo(parsed.data.promoNgn) : null;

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
        promoEndsAt: promoKobo !== null && parsed.data.promoEndsAt ? new Date(parsed.data.promoEndsAt) : null,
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
      promoKobo,
      promoEndsAt: newVersion.promoEndsAt?.toISOString() ?? null,
      durationDays: parsed.data.durationDays,
      isPublished: parsed.data.isPublished,
    },
    ipAddress: getClientIp(request),
  });

  return NextResponse.json({ version: newVersion });
}
