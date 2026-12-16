import React from "react";
import Link from "next/link";
import { requireAuth } from "@/lib/auth/session";
import { prisma } from "@/lib/db/client";
import { GlassCard } from "@/components/ui/GlassCard";
import { EmptyState } from "@/components/ui/States";
import { NavIcon } from "@/components/ui/NavIcon";
import { formatRegionalDate } from "@/lib/regions";
import { StarterGuideLink } from "@/components/dashboard/StarterGuideLink";

export default async function NotificationsPage() {
  const user = await requireAuth();

  const inboxResult = await prisma.notificationDelivery.findMany({
    where: { userId: user.id },
    include: { notification: true },
    orderBy: { createdAt: "desc" },
    take: 50,
  }).then((deliveries) => ({ deliveries, failed: false })).catch(() => {
    console.error("Notification inbox could not be loaded.");
    return { deliveries: [], failed: true };
  });
  const deliveries = inboxResult.deliveries;

  // Mark unread notifications as read on page view
  const unreadIds = deliveries.filter((d) => !d.readAt).map((d) => d.id);
  const readStateResult = unreadIds.length > 0
    ? await prisma.notificationDelivery.updateMany({
      where: { id: { in: unreadIds } },
      data: { readAt: new Date() },
    }).then(() => ({ failed: false })).catch(() => {
      console.error("Notification read state could not be updated.");
      return { failed: true };
    })
    : { failed: false };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-[#F4F6FA]">
          Notifications
        </h1>
        <p className="text-sm text-[#AAB6C7] mt-1">
          Signal alerts, revisions, and platform announcements.
        </p>
      </div>

      <div className="flex justify-end"><StarterGuideLink /></div>

      {inboxResult.failed || readStateResult.failed ? (
        <GlassCard level={1} className="space-y-3 border border-white/10 p-6">
          <h2 className="text-base font-semibold text-[#F4F6FA]">Notifications are temporarily unavailable</h2>
          <p className="text-sm text-[#AAB6C7]">Your notifications are safe. Reload this page in a moment to try again.</p>
          <a href="/notifications" className="inline-flex min-h-10 items-center rounded-xl border border-white/15 px-4 text-sm font-semibold text-[#F4F6FA] hover:bg-white/5">Reload notifications</a>
        </GlassCard>
      ) : deliveries.length === 0 ? (
        <GlassCard level={1}>
          <EmptyState
            icon={<NavIcon name="bell" className="size-8 text-[#8FC7B8]" />}
            title="No notifications yet"
            description="When new signals or updates are published for your tier, they will appear here."
          />
        </GlassCard>
      ) : (
        <div className="space-y-3">
          {deliveries.map((d) => (
            <GlassCard key={d.id} level={d.readAt ? 1 : 2} className="p-5 space-y-2">
              <div className="flex items-start justify-between gap-4">
                <h2 className="text-sm font-semibold text-[#F4F6FA]">
                  {d.notification.title}
                </h2>
                <span className="text-[11px] text-[#AAB6C7] shrink-0">
                  {formatRegionalDate(d.createdAt, {
                    month: "short",
                    day: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </span>
              </div>
              <p className="text-sm text-[#AAB6C7]">{d.notification.body}</p>
              {d.notification.category === "MARKET_NEWS" && d.notification.sourceUrl && (
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#AAB6C7]">
                  <a href={d.notification.sourceUrl} target="_blank" rel="noreferrer noopener" className="font-semibold text-[#D6B46A] hover:underline">
                    Source: {d.notification.sourceName ?? "External publication"} ↗
                  </a>
                  {d.notification.sourcePublishedAt && <span>Published {formatRegionalDate(d.notification.sourcePublishedAt, { month: "short", day: "numeric", year: "numeric" })}</span>}
                  {d.notification.isVerified && <span className="rounded-full border border-[#56C38B]/25 px-2 py-1 text-[#8DE0B2]">Source checked by Tradelyx</span>}
                </div>
              )}
              {d.notification.signalId && (
                <Link
                  href={`/signals/${d.notification.signalId}`}
                  prefetch={false}
                  className="inline-block text-xs text-[#4A9EFF] hover:underline"
                >
                  View signal →
                </Link>
              )}
            </GlassCard>
          ))}
        </div>
      )}
    </div>
  );
}
