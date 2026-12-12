import type { Prisma, PrismaClient } from "@prisma/client";
import { prisma } from "@/lib/db/client";

type ReportingDatabase = Pick<PrismaClient, "user" | "payment">;

export type CommerceReportAccess = {
  users: boolean;
  subscriptions: boolean;
  payments: boolean;
};

export function activeProSubscriptionWhere(now: Date): Prisma.SubscriptionWhereInput {
  return {
    plan: { code: "PRO" },
    status: { in: ["ACTIVE", "COMPLIMENTARY"] },
    expiresAt: { gt: now },
  };
}

export function verifiedRevenuePaymentWhere(): Prisma.PaymentWhereInput {
  return {
    status: "SUCCESS",
    webhookProcessed: true,
    paidAt: { not: null },
    isTest: false,
    amountKobo: { gt: 0 },
    currency: "NGN",
    subscriptionId: { not: null },
    user: { isTestAccount: false },
  };
}

export function payingProUserWhere(now: Date): Prisma.UserWhereInput {
  return {
    isTestAccount: false,
    subscriptions: {
      some: {
        plan: { code: "PRO" },
        status: "ACTIVE",
        expiresAt: { gt: now },
        isComplimentary: false,
        purchasePriceKobo: { gt: 0 },
        payments: { some: verifiedRevenuePaymentWhere() },
      },
    },
  };
}

export function failedPendingPaymentWhere(): Prisma.PaymentWhereInput {
  return {
    status: { in: ["PENDING", "FAILED", "ABANDONED"] },
    isTest: false,
    user: { isTestAccount: false },
  };
}

/** Sum distinct Paystack references defensively; the database also enforces reference uniqueness. */
export function sumUniqueVerifiedRevenue(
  payments: Array<{ paystackReference: string; amountKobo: number }>,
): number {
  const seen = new Set<string>();
  return payments.reduce((total, payment) => {
    if (seen.has(payment.paystackReference)) return total;
    seen.add(payment.paystackReference);
    return total + payment.amountKobo;
  }, 0);
}

export async function getAdminCommerceReport(
  access: CommerceReportAccess,
  now = new Date(),
  db: ReportingDatabase = prisma,
) {
  const [registeredUsers, testUsers, activeProMembers, payingProSubscribers, revenueRows, failedPendingPayments] =
    await Promise.all([
      access.users ? db.user.count() : Promise.resolve(null),
      access.users ? db.user.count({ where: { isTestAccount: true } }) : Promise.resolve(null),
      access.subscriptions
        ? db.user.count({
            where: {
              subscriptions: { some: activeProSubscriptionWhere(now) },
            },
          })
        : Promise.resolve(null),
      access.payments ? db.user.count({ where: payingProUserWhere(now) }) : Promise.resolve(null),
      access.payments
        ? db.payment.findMany({
            where: verifiedRevenuePaymentWhere(),
            select: { paystackReference: true, amountKobo: true },
          })
        : Promise.resolve(null),
      access.payments
        ? db.payment.count({ where: failedPendingPaymentWhere() })
        : Promise.resolve(null),
    ]);

  return {
    registeredUsers,
    testUsers,
    activeProMembers,
    payingProSubscribers,
    verifiedRevenueKobo: revenueRows ? sumUniqueVerifiedRevenue(revenueRows) : null,
    failedPendingPayments,
  };
}
