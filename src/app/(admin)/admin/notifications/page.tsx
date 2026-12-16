import React from "react";
import { requireAdminPermission } from "@/lib/auth/session";
import { prisma } from "@/lib/db/client";
import { GlassCard } from "@/components/ui/GlassCard";
import { NotificationComposer } from "@/components/admin/NotificationComposer";
import { formatRegionalDate } from "@/lib/regions";
import { RetryPushButton } from "@/components/admin/RetryPushButton";

export default async function AdminNotificationsPage() {
  await requireAdminPermission("NOTIFICATIONS_SEND");

  const recent = await prisma.notification.findMany({
    orderBy: { createdAt: "desc" },
    take: 20,
    include: { _count: { select: { deliveries: true } } },
  });
  const pushStats = recent.length
    ? await prisma.pushDelivery.groupBy({
        by: ["notificationId", "status"],
        where: { notificationId: { in: recent.map((notification) => notification.id) } },
        _count: { _all: true },
      })
    : [];
  const pushCounts = new Map<string, Record<string, number>>();
  for (const row of pushStats) {
    if (!row.notificationId) continue;
    const counts = pushCounts.get(row.notificationId) ?? {};
    counts[row.status] = row._count._all;
    pushCounts.set(row.notificationId, counts);
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-[#F4F6FA]">
          Notifications
        </h1>
        <p className="text-sm text-[#AAB6C7] mt-1">
          Broadcast announcements or source-checked market news. Web Push delivery is independent of Telegram.
        </p>
      </div>

      <NotificationComposer />

      <div className="space-y-3">
        {recent.map((n) => {
          const push = pushCounts.get(n.id) ?? {};
          return (
          <GlassCard key={n.id} level={1} className="p-4 space-y-1">
            <div className="flex items-center justify-between text-xs text-[#AAB6C7]">
              <span>Audience: {n.targetTier ?? "ALL"} · {n._count.deliveries} recipients</span>
              <span>{formatRegionalDate(n.createdAt, { dateStyle: "medium", timeStyle: "short" })}</span>
            </div>
            <p className="text-sm font-semibold text-[#F4F6FA]">{n.title}</p>
            <p className="text-xs text-[#AAB6C7]">{n.body}</p>
            {n.category === "MARKET_NEWS" && n.sourceUrl && <a href={n.sourceUrl} target="_blank" rel="noreferrer noopener" className="inline-block text-xs font-medium text-[#D6B46A] hover:underline">{n.sourceName} ↗</a>}
            <p className="pt-2 text-[11px] text-[#858E9A]" aria-label="Web Push delivery status">
              Web Push: {push.SENT ?? 0} sent · {push.FAILED ?? 0} failed · {push.SUPPRESSED ?? 0} suppressed · {push.PENDING ?? 0} pending
            </p>
            <RetryPushButton notificationId={n.id} failedCount={push.FAILED ?? 0} />
          </GlassCard>
          );
        })}
      </div>
    </div>
  );
}
