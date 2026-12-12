import { NextResponse } from "next/server";
import crypto from "crypto";
import { prisma } from "@/lib/db/client";
import { getApiUser } from "@/lib/auth/session";
import { isPaystackTestMode, paystackInitialize } from "@/lib/payments/paystack";
import { checkRateLimit, getClientIp } from "@/lib/auth/rate-limit";
import { audit } from "@/lib/audit/log";
import { BILLING_CURRENCY } from "@/lib/regions";
import { getEffectivePlanPrice } from "@/lib/plans/price";

export async function POST(request: Request) {
  const user = await getApiUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const ip = getClientIp(request);
  const limit = checkRateLimit(`checkout:${user.id}:${ip}`, 5, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many checkout requests. Please wait a minute." },
      { status: 429 }
    );
  }

  // Server loads authoritative Pro plan and price — never trust client
  const plan = await prisma.plan.findUnique({
    where: { code: "PRO" },
    include: { currentVersion: true },
  });

  if (!plan || !plan.isActive || !plan.currentVersion || !plan.currentVersion.isPublished) {
    return NextResponse.json(
      { error: "Pro plan is currently unavailable." },
      { status: 400 }
    );
  }

  const version = plan.currentVersion;
  const amountKobo = getEffectivePlanPrice(version).priceKobo;

  const reference = `TLX_${Date.now()}_${crypto.randomBytes(6).toString("hex")}`;

  // Snapshot plan terms in pending payment
  const payment = await prisma.payment.create({
    data: {
      userId: user.id,
      paystackReference: reference,
      amountKobo,
      currency: BILLING_CURRENCY,
      status: "PENDING",
      isTest: isPaystackTestMode(),
      paystackData: {
        planId: plan.id,
        planVersionId: version.id,
        durationDays: version.durationDays,
      },
    },
  });

  try {
    const appUrl = process.env.APP_URL ?? "http://localhost:3000";
    const init = await paystackInitialize({
      email: user.email,
      amountKobo,
      reference,
      callbackUrl: `${appUrl}/api/checkout/verify`,
      metadata: {
        userId: user.id,
        paymentId: payment.id,
        planVersionId: version.id,
      },
    });

    await audit({
      actorId: user.id,
      action: "PAYMENT_INITIALIZED",
      entityType: "Payment",
      entityId: payment.id,
      metadata: { reference, amountKobo },
      ipAddress: ip,
    });

    return NextResponse.json({
      authorizationUrl: init.data.authorization_url,
      reference: init.data.reference,
    });
  } catch (err) {
    await prisma.payment.update({
      where: { id: payment.id },
      data: { status: "FAILED", failedAt: new Date() },
    });
    const msg = err instanceof Error ? err.message : "Payment initialization failed";
    return NextResponse.json({ error: msg }, { status: 502 });
  }
}
