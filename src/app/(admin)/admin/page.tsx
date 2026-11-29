import React from "react";
import Link from "next/link";
import { requireAdmin } from "@/lib/auth/session";
import { prisma } from "@/lib/db/client";
import { formatNgn } from "@/lib/payments/paystack";
import { GlassCard, GlassPanel } from "@/components/ui/GlassCard";

export default async function AdminOverviewPage() {
  await requireAdmin();

  const now = new Date();
  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  const [
    totalUsers,
    activeProCount,
    activeSignals,
    paymentsToday,
    grossRevenueAgg,
    recentLogs,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.subscription.count({
      where: {
        status: { in: ["ACTIVE", "COMPLIMENTARY"] },
        expiresAt: { gt: now },
      },
    }),
    prisma.signal.count({ where: { status: "ACTIVE" } }),
    prisma.payment.count({
      where: { status: "SUCCESS", paidAt: { gte: startOfDay } },
    }),
    prisma.payment.aggregate({
      where: { status: "SUCCESS" },
      _sum: { amountKobo: true },
    }),
    prisma.auditLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 8,
      include: { actor: { select: { email: true } } },
    }),
  ]);

  const grossKobo = grossRevenueAgg._sum.amountKobo ?? 0;

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#F4F6FA]">
            Admin Overview
          </h1>
          <p className="text-sm text-[#AAB6C7] mt-1">
            Platform metrics, signal activity, and NGN revenue.
          </p>
        </div>
        <Link
          href="/admin/signals/new"
          className="glass-btn glass-btn-primary px-5 py-2.5 text-sm rounded-xl"
        >
          + New Signal
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <GlassCard level={1} className="p-5">
          <p className="text-xs text-[#AAB6C7] uppercase tracking-wider">Users</p>
          <p className="text-2xl font-bold text-[#F4F6FA] tabular-nums mt-1.5">
            {totalUsers}
          </p>
        </GlassCard>
        <GlassCard level={1} className="p-5">
          <p className="text-xs text-[#AAB6C7] uppercase tracking-wider">Active Pro</p>
          <p className="text-2xl font-bold text-gradient-gold tabular-nums mt-1.5">
            {activeProCount}
          </p>
        </GlassCard>
        <GlassCard level={1} className="p-5">
          <p className="text-xs text-[#AAB6C7] uppercase tracking-wider">Active Signals</p>
          <p className="text-2xl font-bold text-[#4A9EFF] tabular-nums mt-1.5">
            {activeSignals}
          </p>
        </GlassCard>
        <GlassCard level={1} className="p-5">
          <p className="text-xs text-[#AAB6C7] uppercase tracking-wider">Payments Today</p>
          <p className="text-2xl font-bold text-[#F4F6FA] tabular-nums mt-1.5">
            {paymentsToday}
          </p>
        </GlassCard>
        <GlassCard level={1} className="p-5">
          <p className="text-xs text-[#AAB6C7] uppercase tracking-wider">Gross NGN</p>
          <p className="text-2xl font-bold text-[#16A36A] tabular-nums mt-1.5">
            {formatNgn(grossKobo)}
          </p>
        </GlassCard>
      </div>

      <GlassPanel
        title="Recent Audit Activity"
        action={
          <Link
            href="/admin/audit-logs"
            className="text-xs text-[#4A9EFF] hover:underline"
          >
            View all →
          </Link>
        }
      >
        {recentLogs.length === 0 ? (
          <p className="text-sm text-[#AAB6C7]">No audit entries yet.</p>
        ) : (
          <div className="space-y-2">
            {recentLogs.map((log) => (
              <div
                key={log.id}
                className="glass-l1 rounded-xl px-4 py-2.5 flex items-center justify-between gap-4 text-xs"
              >
                <div>
                  <span className="font-semibold text-[#F4F6FA]">{log.action}</span>
                  <span className="text-[#AAB6C7] ml-2">
                    by {log.actor?.email ?? "system"}
                  </span>
                </div>
                <span className="text-[#AAB6C7] shrink-0">
                  {new Date(log.createdAt).toLocaleString("en-NG")}
                </span>
              </div>
            ))}
          </div>
        )}
      </GlassPanel>
    </div>
  );
}
