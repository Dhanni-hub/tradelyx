import React from "react";
import { requireAdminPermission } from "@/lib/auth/session";
import { prisma } from "@/lib/db/client";
import { GlassCard } from "@/components/ui/GlassCard";
import { NotificationComposer } from "@/components/admin/NotificationComposer";
import { formatRegionalDate } from "@/lib/regions";

export default async function AdminNotificationsPage() {
  await requireAdminPermission("NOTIFICATIONS_SEND");

  const recent = await prisma.notification.findMany({
    orderBy: { createdAt: "desc" },
    take: 20,
    include: { _count: { select: { deliveries: true } } },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-[#F4F6FA]">
          Notifications
        </h1>
        <p className="text-sm text-[#AAB6C7] mt-1">
          Broadcast announcements to members or Pro subscribers.
        </p>
      </div>

      <NotificationComposer />

      <div className="space-y-3">
        {recent.map((n) => (
          <GlassCard key={n.id} level={1} className="p-4 space-y-1">
            <div className="flex items-center justify-between text-xs text-[#AAB6C7]">
              <span>Audience: {n.targetTier ?? "ALL"} · {n._count.deliveries} recipients</span>
              <span>{formatRegionalDate(n.createdAt, { dateStyle: "medium", timeStyle: "short" })}</span>
            </div>
            <p className="text-sm font-semibold text-[#F4F6FA]">{n.title}</p>
            <p className="text-xs text-[#AAB6C7]">{n.body}</p>
          </GlassCard>
        ))}
      </div>
    </div>
  );
}
