import React from "react";
import Link from "next/link";
import { requireAdminPermission } from "@/lib/auth/session";
import { prisma } from "@/lib/db/client";
import { GlassCard, GlassPanel } from "@/components/ui/GlassCard";
import { NavIcon, type NavIconName } from "@/components/ui/NavIcon";
import { formatRegionalDate } from "@/lib/regions";
import { hasPermission } from "@/lib/auth/session";
import { getLagosDay } from "@/lib/analytics/site-metrics";
import { SiteAnalyticsChart } from "@/components/analytics/SiteAnalyticsChart";
import { getAdminCommerceReport } from "@/lib/admin/commerce-report";
import { formatNgn } from "@/lib/payments/paystack";

export default async function AdminOverviewPage() {
  const admin = await requireAdminPermission("signals.read");

  const now = new Date();
  const [canViewAnalytics, canViewUsers, canViewSubscriptions, canViewPayments] = await Promise.all([
    hasPermission(admin.id, "performance.view"),
    hasPermission(admin.id, "USERS_READ"),
    hasPermission(admin.id, "SUBSCRIPTIONS_READ"),
    hasPermission(admin.id, "PAYMENTS_READ"),
  ]);
  const endDay = getLagosDay(now);
  const startDay = new Date(endDay);
  startDay.setUTCDate(startDay.getUTCDate() - 29);
  let analyticsUnavailable = false;
  const dailyMetricsQuery = canViewAnalytics
    ? prisma.siteDailyMetric.findMany({ where: { day: { gte: startDay, lte: endDay } }, orderBy: { day: "asc" } }).catch(() => {
        analyticsUnavailable = true;
        console.warn("Admin site analytics are unavailable; verify the additive analytics migration is applied.");
        return [];
      })
    : Promise.resolve([]);
  const [commerce, recentLogs, dailyMetrics] = await Promise.all([
    getAdminCommerceReport({
      users: canViewUsers,
      subscriptions: canViewSubscriptions,
      payments: canViewPayments,
    }, now),
    prisma.auditLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 8,
      include: { actor: { select: { email: true } } },
    }),
    dailyMetricsQuery,
  ]);

  const metricsByDay = new Map(dailyMetrics.map((metric) => [metric.day.toISOString().slice(0, 10), metric]));
  const activityPoints = Array.from({ length: 30 }, (_, index) => {
    const day = new Date(startDay);
    day.setUTCDate(day.getUTCDate() + index);
    const key = day.toISOString().slice(0, 10);
    const metric = metricsByDay.get(key);
    return {
      day: key,
      label: new Intl.DateTimeFormat("en-NG", { day: "numeric", month: "short", timeZone: "UTC" }).format(day),
      newBrowsers: metric?.uniqueVisitors ?? 0,
      telegramClicks: metric?.telegramLinkClicks ?? 0,
      telegramConnections: metric?.telegramConnections ?? 0,
    };
  });
  const activityTotals = activityPoints.reduce((totals, point) => ({
    newBrowsers: totals.newBrowsers + point.newBrowsers,
    telegramClicks: totals.telegramClicks + point.telegramClicks,
    telegramConnections: totals.telegramConnections + point.telegramConnections,
  }), { newBrowsers: 0, telegramClicks: 0, telegramConnections: 0 });
  const commerceCards: Array<{ label: string; value: string; icon: NavIconName; tone: string; hint?: string }> = [];
  if (commerce.registeredUsers !== null) {
    commerceCards.push({ label: "Registered Users", value: commerce.registeredUsers.toLocaleString(), icon: "users", tone: "text-[#F4F6FA]" });
  }
  if (commerce.testUsers !== null) {
    commerceCards.push({ label: "Test Users", value: commerce.testUsers.toLocaleString(), icon: "shield", tone: "text-[#D6B46A]" });
  }
  if (commerce.activeProMembers !== null) {
    commerceCards.push({ label: "Active Pro Members", value: commerce.activeProMembers.toLocaleString(), icon: "crown", tone: "text-[#D6B46A]" });
  }
  if (commerce.payingProSubscribers !== null) {
    commerceCards.push({ label: "Paying Pro Subscribers", value: commerce.payingProSubscribers.toLocaleString(), icon: "subscribers", tone: "text-[#53C78C]" });
  }
  if (commerce.verifiedRevenueKobo !== null) {
    commerceCards.push({ label: "Verified Revenue", value: formatNgn(commerce.verifiedRevenueKobo), icon: "payments", tone: "text-[#53C78C]" });
  }
  if (commerce.failedPendingPayments !== null) {
    commerceCards.push({ label: "Failed/Pending Payments", value: commerce.failedPendingPayments.toLocaleString(), icon: "payments", tone: "text-[#F08080]", hint: "Includes abandoned checkouts" });
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#F4F6FA]">
            Admin Overview
          </h1>
          <p className="text-sm text-[#AAB6C7] mt-1">
            Account and membership overview.
          </p>
        </div>
        <Link
          href="/admin/signals/new"
          className="glass-btn glass-btn-primary px-5 py-2.5 text-sm rounded-xl"
        >
          + New Signal
        </Link>
      </div>

      {commerceCards.length > 0 && (
        <section aria-label="Customer and billing metrics">
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
            {commerceCards.map((metric) => (
              <GlassCard key={metric.label} level={1} className="min-w-0 p-3.5 sm:p-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="min-h-8 text-[10px] font-semibold uppercase leading-4 tracking-wide text-[#AAB6C7] sm:text-xs">{metric.label}</p>
                  <NavIcon name={metric.icon} className={`size-4 shrink-0 ${metric.tone}`} />
                </div>
                <p className={`mt-2 truncate text-xl font-bold tabular-nums sm:text-2xl ${metric.tone}`}>{metric.value}</p>
                {"hint" in metric && metric.hint && <p className="mt-1 text-[10px] leading-4 text-[#858E9A]">{metric.hint}</p>}
              </GlassCard>
            ))}
          </div>
          <p className="mt-2 text-xs leading-relaxed text-[#858E9A]">
            Active Pro includes paid and complimentary access. Paying subscribers exclude test accounts and require a current paid Pro subscription plus a server-verified successful Paystack payment. Verified revenue excludes test-mode transactions, refunds, reversals, duplicate references and older transactions whose mode is unknown.
          </p>
        </section>
      )}

      {canViewAnalytics && (
        <GlassCard level={1} className="space-y-5 p-4 sm:p-6">
          <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="text-lg font-semibold text-[#F4F6FA]">New visitor browsers &amp; Telegram</h2>
              <p className="mt-1 text-sm text-[#AAB6C7]">Daily visits and Telegram engagement · last 30 days</p>
            </div>
            <span className="text-xs text-[#858E9A]">Africa/Lagos reporting days</span>
          </div>
          <div className="grid grid-cols-3 gap-2 sm:gap-3">
            {[
              { label: "New browser profiles", value: activityTotals.newBrowsers, tone: "text-[#5BB8FF]" },
              { label: "Telegram clicks", value: activityTotals.telegramClicks, tone: "text-[#D6B46A]" },
              { label: "Telegram links", value: activityTotals.telegramConnections, tone: "text-[#53C78C]" },
            ].map((metric) => (
              <div key={metric.label} className="min-w-0 rounded-xl border border-white/10 bg-white/[0.025] p-3">
                <p className="truncate text-[11px] text-[#AAB6C7] sm:text-xs">{metric.label}</p>
                <p className={`mt-1 text-lg font-bold tabular-nums sm:text-xl ${metric.tone}`}>{metric.value.toLocaleString()}</p>
              </div>
            ))}
          </div>
          <SiteAnalyticsChart points={activityPoints} />
          <p className="text-xs leading-relaxed text-[#858E9A]">
            One browser profile is counted once, on its first anonymous visit. Signed-in member and admin browsers are excluded. This is a privacy-friendly browser estimate, not a hardware-level device count. Tracking starts with this release; earlier page loads cannot be deduplicated from the old totals.
          </p>
          {analyticsUnavailable && (
            <p role="status" className="rounded-xl border border-[#D6B46A]/20 bg-[#D6B46A]/[0.06] px-3 py-2 text-xs text-[#D6B46A]">
              Analytics storage is not ready yet. Apply the pending additive database migration to begin recording activity.
            </p>
          )}
        </GlassCard>
      )}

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
