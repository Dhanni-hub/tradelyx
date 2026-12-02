// Tradelyx — Idempotent Paystack payment verification & subscription fulfillment

import { prisma } from "@/lib/db/client";
import { paystackVerify } from "@/lib/payments/paystack";
import { audit } from "@/lib/audit/log";
import { sendAdminTelegramAlert } from "@/lib/telegram/admin-alerts";
import { BILLING_CURRENCY, DEFAULT_REGION, formatMinorCurrency } from "@/lib/regions";
import { sendTelegramToUser } from "@/lib/telegram/member-updates";
import type { Prisma } from "@prisma/client";

export interface VerificationCheckInput {
  paystackStatus: string;
  paystackReference: string;
  paystackAmountKobo: number;
  paystackCurrency: string;
  expectedReference: string;
  expectedAmountKobo: number;
}

/** Pure verification check — easy to unit test */
export function validatePaystackVerification(
  input: VerificationCheckInput
): { ok: true } | { ok: false; reason: string } {
  if (input.paystackStatus !== "success") {
    return { ok: false, reason: `Payment status is ${input.paystackStatus}` };
  }
  if (input.paystackReference !== input.expectedReference) {
    return { ok: false, reason: "Transaction reference mismatch" };
  }
  if (input.paystackCurrency.toUpperCase() !== BILLING_CURRENCY) {
    return { ok: false, reason: `Invalid currency ${input.paystackCurrency}` };
  }
  if (input.paystackAmountKobo !== input.expectedAmountKobo) {
    return {
      ok: false,
      reason: `Amount mismatch: expected ${input.expectedAmountKobo}, got ${input.paystackAmountKobo}`,
    };
  }
  return { ok: true };
}

/**
 * Verifies a Paystack transaction server-side and fulfills the subscription
 * inside an idempotent database transaction.
 */
export async function verifyAndFulfillPayment(
  reference: string,
  expectedUserId?: string
): Promise<{ ok: boolean; status: string; message: string }> {
  const payment = await prisma.payment.findUnique({
    where: { paystackReference: reference },
  });

  if (!payment) {
    return { ok: false, status: "NOT_FOUND", message: "Payment record not found" };
  }

  if (expectedUserId && payment.userId !== expectedUserId) {
    return { ok: false, status: "FORBIDDEN", message: "Payment does not belong to user" };
  }

  if (payment.webhookProcessed && payment.status === "SUCCESS") {
    return { ok: true, status: "SUCCESS", message: "Already fulfilled" };
  }

  const verified = await paystackVerify(reference);
  const vData = verified.data;

  if (vData.status === "failed" || vData.status === "abandoned") {
    const mappedStatus = vData.status === "failed" ? "FAILED" : "ABANDONED";
    await prisma.payment.update({
      where: { id: payment.id },
      data: {
        status: mappedStatus,
        ...(mappedStatus === "FAILED"
          ? { failedAt: new Date() }
          : { abandonedAt: new Date() }),
        paystackData: vData as unknown as Prisma.InputJsonValue,
      },
    });
    await audit({
      actorId: payment.userId,
      action: "PAYMENT_FAILED",
      entityType: "Payment",
      entityId: payment.id,
      metadata: { reference, status: mappedStatus },
    });
    await sendAdminTelegramAlert(`TRADElyx · Payment ${mappedStatus.toLowerCase()}\nA checkout did not complete.`);
    await sendTelegramToUser(payment.userId, `TRADElyx payment update\nYour Pro payment was ${vData.status}. If you believe this is incorrect, contact support.`);
    return { ok: false, status: mappedStatus, message: `Payment ${vData.status}` };
  }

  const check = validatePaystackVerification({
    paystackStatus: vData.status,
    paystackReference: vData.reference,
    paystackAmountKobo: vData.amount,
    paystackCurrency: vData.currency,
    expectedReference: payment.paystackReference,
    expectedAmountKobo: payment.amountKobo,
  });

  if (!check.ok) {
    await prisma.payment.update({
      where: { id: payment.id },
      data: {
        status: "FAILED",
        failedAt: new Date(),
        paystackData: vData as unknown as Prisma.InputJsonValue,
      },
    });
    await audit({
      actorId: payment.userId,
      action: "PAYMENT_FAILED",
      entityType: "Payment",
      entityId: payment.id,
      metadata: { reference, reason: check.reason },
    });
    await sendAdminTelegramAlert(`TRADElyx · Payment verification rejected\n${check.reason}`);
    await sendTelegramToUser(payment.userId, "TRADElyx payment update\nWe could not verify this payment, so Pro access was not activated. Please contact support if funds were deducted.");
    return { ok: false, status: "FAILED", message: check.reason };
  }

  // Idempotent atomic fulfillment
  const result = await prisma.$transaction(async (tx) => {
    // Claim processing lock atomically
    const claimed = await tx.payment.updateMany({
      where: { id: payment.id, webhookProcessed: false },
      data: {
        webhookProcessed: true,
        webhookProcessedAt: new Date(),
      },
    });

    if (claimed.count === 0) {
      return { alreadyProcessed: true };
    }

    const snap = (payment.paystackData ?? {}) as {
      planId?: string;
      planVersionId?: string;
      durationDays?: number;
    };

    const proPlan = await tx.plan.findUnique({
      where: { code: "PRO" },
      include: { currentVersion: true },
    });

    const planId = snap.planId ?? proPlan?.id;
    const planVersionId = snap.planVersionId ?? proPlan?.currentVersionId;
    const durationDays = snap.durationDays ?? proPlan?.currentVersion?.durationDays ?? 30;

    if (!planId || !planVersionId) {
      throw new Error("PRO plan configuration missing");
    }

    const now = new Date();
    const existingActive = await tx.subscription.findFirst({
      where: {
        userId: payment.userId,
        status: { in: ["ACTIVE", "COMPLIMENTARY"] },
        expiresAt: { gt: now },
      },
      orderBy: { expiresAt: "desc" },
    });

    const startFrom = existingActive ? existingActive.expiresAt : now;
    const expiresAt = new Date(
      startFrom.getTime() + durationDays * 24 * 60 * 60 * 1000
    );

    const subscription = await tx.subscription.create({
      data: {
        userId: payment.userId,
        planId,
        planVersionId,
        status: "ACTIVE",
        purchasePriceKobo: payment.amountKobo,
        durationDays,
        startedAt: now,
        expiresAt,
      },
    });

    await tx.payment.update({
      where: { id: payment.id },
      data: {
        status: "SUCCESS",
        subscriptionId: subscription.id,
        paidAt: vData.paid_at ? new Date(vData.paid_at) : now,
        paystackData: vData as unknown as Prisma.InputJsonValue,
      },
    });

    return { alreadyProcessed: false, subscriptionId: subscription.id };
  });

  if (!result.alreadyProcessed) {
    await audit({
      actorId: payment.userId,
      action: "PAYMENT_SUCCESS",
      entityType: "Payment",
      entityId: payment.id,
      metadata: {
        reference,
        amountKobo: payment.amountKobo,
        subscriptionId: result.subscriptionId,
      },
    });
    await sendAdminTelegramAlert(`TRADElyx · Pro payment verified\nAmount: ${formatMinorCurrency(payment.amountKobo, BILLING_CURRENCY, DEFAULT_REGION.locale)}\nPro access activated.`);
    await sendTelegramToUser(payment.userId, "TRADElyx payment confirmed\nYour Pro membership is now active.");
  }

  return { ok: true, status: "SUCCESS", message: "Subscription activated" };
}

/** Handle Paystack webhook events */
export async function handlePaystackWebhookEvent(
  event: string,
  data: Record<string, unknown>
): Promise<void> {
  const reference =
    typeof data.reference === "string" ? data.reference : undefined;

  if (!reference) return;

  if (event === "charge.success") {
    await verifyAndFulfillPayment(reference);
    return;
  }

  if (
    event === "refund.processed" ||
    event === "charge.dispute.create" ||
    event === "charge.dispute.resolve"
  ) {
    const payment = await prisma.payment.findUnique({
      where: { paystackReference: reference },
    });
    if (!payment) return;

    const newStatus = event === "refund.processed" ? "REFUNDED" : "REVERSED";

    await prisma.$transaction(async (tx) => {
      await tx.payment.update({
        where: { id: payment.id },
        data: {
          status: newStatus,
          ...(newStatus === "REFUNDED"
            ? { refundedAt: new Date() }
            : { reversedAt: new Date() }),
        },
      });

      if (payment.subscriptionId) {
        await tx.subscription.update({
          where: { id: payment.subscriptionId },
          data: {
            status: "REFUNDED",
            revokedAt: new Date(),
            revokeReason: `Paystack event: ${event}`,
          },
        });
      }
    });

    await audit({
      actorId: payment.userId,
      action: "PAYMENT_REFUNDED",
      entityType: "Payment",
      entityId: payment.id,
      metadata: { event, reference },
    });
    await sendAdminTelegramAlert(`TRADElyx · Payment ${newStatus.toLowerCase()}\nPaystack event: ${event}`);
    await sendTelegramToUser(payment.userId, `TRADElyx subscription update\nYour payment was ${newStatus.toLowerCase()} and the associated Pro access was updated. Contact support if you need help.`);
  }
}
