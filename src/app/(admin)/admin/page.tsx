import React from "react";
import Link from "next/link";
import { requireAdminPermission } from "@/lib/auth/session";
import { prisma } from "@/lib/db/client";
import { formatNgn } from "@/lib/payments/paystack";
import { GlassCard, GlassPanel } from "@/components/ui/GlassCard";
import { NavIcon, type NavIconName } from "@/components/ui/NavIcon";
import { formatRegionalDate } from "@/lib/regions";

export default async function AdminOverviewPage() {
  await requireAdminPermission("signals.read");

  const now = new Date();
  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  const [
    totalUsers,
    activeProCount,
    activeSignals,
    completedSignals,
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
    prisma.signal.count({ where: { status: { in: ["TP1_HIT", "TP2_HIT", "TP3_HIT", "SL_HIT", "CLOSED_MANUAL", "COMPLETED"] } } }),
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

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
        {[
          { label: "Users", value: totalUsers, icon: "users" as const, tone: "text-[#F4F6FA]" },
          { label: "Active Pro", value: activeProCount, icon: "plans" as const, tone: "text-[#D6B46A]" },
          { label: "Active signals", value: activeSignals, icon: "signals" as const, tone: "text-[#8FC7B8]" },
          { label: "Completed", value: completedSignals, icon: "overview" as const, tone: "text-[#8FC7B8]" },
          { label: "Payments today", value: paymentsToday, icon: "payments" as const, tone: "text-[#F4F6FA]" },
          { label: "Gross NGN", value: formatNgn(grossKobo), icon: "payments" as const, tone: "text-[#8FC7B8]" },
        ].map((metric) => (
          <GlassCard key={metric.label} level={1} className="min-w-0 p-3.5 sm:p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="truncate text-[10px] font-semibold uppercase tracking-wide text-[#AAB6C7] sm:text-xs">{metric.label}</p>
              <NavIcon name={metric.icon as NavIconName} className={`size-4 shrink-0 ${metric.tone}`} />
            </div>
            <p className={`mt-2 truncate text-xl font-bold tabular-nums sm:text-2xl ${metric.tone}`}>{metric.value}</p>
          </GlassCard>
        ))}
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
                  {formatRegionalDate(log.createdAt, { dateStyle: "medium", timeStyle: "short" })}
                </span>
              </div>
            ))}
          </div>
        )}
      </GlassPanel>
    </div>
  );
}
