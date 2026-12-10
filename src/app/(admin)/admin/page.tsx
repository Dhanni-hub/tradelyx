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

export default async function AdminOverviewPage() {
  const admin = await requireAdminPermission("signals.read");

  const now = new Date();
  const canViewAnalytics = await hasPermission(admin.id, "performance.view");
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
  const [totalUsers, activeProCount, recentLogs, dailyMetrics] = await Promise.all([
    prisma.user.count(),
    prisma.subscription.count({
      where: {
        status: { in: ["ACTIVE", "COMPLIMENTARY"] },
        expiresAt: { gt: now },
        plan: { is: { code: "PRO" } },
      },
    }),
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
      pageViews: metric?.publicPageViews ?? 0,
      telegramClicks: metric?.telegramLinkClicks ?? 0,
      telegramConnections: metric?.telegramConnections ?? 0,
    };
  });
  const activityTotals = activityPoints.reduce((totals, point) => ({
    pageViews: totals.pageViews + point.pageViews,
    telegramClicks: totals.telegramClicks + point.telegramClicks,
    telegramConnections: totals.telegramConnections + point.telegramConnections,
  }), { pageViews: 0, telegramClicks: 0, telegramConnections: 0 });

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

      <div className="grid grid-cols-2 gap-3 sm:max-w-md">
        {[
          { label: "Users", value: totalUsers, icon: "users" as const, tone: "text-[#F4F6FA]" },
          { label: "Active Pro", value: activeProCount, icon: "plans" as const, tone: "text-[#D6B46A]" },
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

      {canViewAnalytics && (
        <GlassCard level={1} className="space-y-5 p-4 sm:p-6">
          <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="text-lg font-semibold text-[#F4F6FA]">Public site activity</h2>
              <p className="mt-1 text-sm text-[#AAB6C7]">Daily visits and Telegram engagement · last 30 days</p>
            </div>
            <span className="text-xs text-[#858E9A]">Africa/Lagos reporting days</span>
          </div>
          <div className="grid grid-cols-3 gap-2 sm:gap-3">
            {[
              { label: "Page views", value: activityTotals.pageViews, tone: "text-[#5BB8FF]" },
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
