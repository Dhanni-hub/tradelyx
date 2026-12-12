import { describe, expect, it, vi } from "vitest";
import type { PrismaClient } from "@prisma/client";
import {
  failedPendingPaymentWhere,
  getAdminCommerceReport,
  payingProUserWhere,
  sumUniqueVerifiedRevenue,
  verifiedRevenuePaymentWhere,
} from "@/lib/admin/commerce-report";

type ReportDb = Pick<PrismaClient, "user" | "payment">;

function createDb(options: {
  userCounts: number[];
  revenueRows?: Array<{ paystackReference: string; amountKobo: number }>;
  failedPendingCount?: number;
}) {
  const userCount = vi.fn();
  for (const count of options.userCounts) userCount.mockResolvedValueOnce(count);

  const paymentFindMany = vi.fn().mockResolvedValue(options.revenueRows ?? []);
  const paymentCount = vi.fn().mockResolvedValue(options.failedPendingCount ?? 0);
  const db = {
    user: { count: userCount },
    payment: { findMany: paymentFindMany, count: paymentCount },
  } as unknown as ReportDb;

  return { db, userCount, paymentFindMany, paymentCount };
}

describe("admin subscription and revenue reporting", () => {
  const now = new Date("2026-12-12T12:00:00.000Z");
  const allAccess = { users: true, subscriptions: true, payments: true };

  it("does not count two test founders with complimentary Pro and no payments as paying subscribers", async () => {
    const mock = createDb({ userCounts: [15, 2, 2, 0] });
    const report = await getAdminCommerceReport(allAccess, now, mock.db);

    expect(report).toMatchObject({
      registeredUsers: 15,
      testUsers: 2,
      activeProMembers: 2,
      payingProSubscribers: 0,
      verifiedRevenueKobo: 0,
    });
    const activeProWhere = mock.userCount.mock.calls[2]?.[0].where;
    expect(activeProWhere?.isTestAccount).toBeUndefined();
    expect(activeProWhere?.subscriptions?.some).toMatchObject({
      plan: { code: "PRO" },
      status: { in: ["ACTIVE", "COMPLIMENTARY"] },
    });
    expect(mock.userCount.mock.calls[3]?.[0]).toEqual({ where: payingProUserWhere(now) });
  });

  it("excludes test accounts and test-mode transactions from customer revenue", async () => {
    const mock = createDb({ userCounts: [15, 2, 2, 0] });
    await getAdminCommerceReport(allAccess, now, mock.db);

    const revenueWhere = mock.paymentFindMany.mock.calls[0]?.[0].where;
    expect(revenueWhere).toEqual(verifiedRevenuePaymentWhere());
    expect(revenueWhere).toMatchObject({ isTest: false, user: { isTestAccount: false } });
    expect(revenueWhere).toMatchObject({ status: "SUCCESS", webhookProcessed: true });
  });

  it("counts a current paid Pro subscriber and its verified successful Paystack amount", async () => {
    const mock = createDb({
      userCounts: [16, 2, 3, 1],
      revenueRows: [{ paystackReference: "TLX_LIVE_1", amountKobo: 1_250_000 }],
      failedPendingCount: 4,
    });
    const report = await getAdminCommerceReport(allAccess, now, mock.db);

    expect(report.payingProSubscribers).toBe(1);
    expect(report.verifiedRevenueKobo).toBe(1_250_000);
    expect(report.failedPendingPayments).toBe(4);
    expect(mock.paymentCount.mock.calls[0]?.[0].where).toEqual(failedPendingPaymentWhere());
  });

  it("does not inflate revenue when duplicate webhook deliveries share a Paystack reference", () => {
    expect(sumUniqueVerifiedRevenue([
      { paystackReference: "TLX_DUPLICATE", amountKobo: 500_000 },
      { paystackReference: "TLX_DUPLICATE", amountKobo: 500_000 },
      { paystackReference: "TLX_OTHER", amountKobo: 200_000 },
    ])).toBe(700_000);
    expect(verifiedRevenuePaymentWhere().webhookProcessed).toBe(true);
  });

  it("runs reporting as read-only and leaves payment data unchanged", async () => {
    const rows = [{ paystackReference: "TLX_KEEP", amountKobo: 700_000 }];
    const snapshot = structuredClone(rows);
    const mock = createDb({ userCounts: [15, 2, 2, 1], revenueRows: rows });
    await getAdminCommerceReport(allAccess, now, mock.db);

    expect(rows).toEqual(snapshot);
    expect(mock.userCount).toHaveBeenCalledTimes(4);
    expect(mock.paymentFindMany).toHaveBeenCalledTimes(1);
    expect(mock.paymentCount).toHaveBeenCalledTimes(1);
  });
});
