import React from "react";
import type { Metadata } from "next";
import { requireAuth } from "@/lib/auth/session";
import { hasProAccess } from "@/lib/auth/entitlement";
import { prisma } from "@/lib/db/client";
import { MemberShell } from "@/components/dashboard/MemberShell";
import { BrowserIdentityTracker } from "@/components/analytics/PublicAnalyticsTracker";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function MemberLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireAuth();
  const [isPro, unreadCount] = await Promise.all([
    hasProAccess(user.id).catch(() => false),
    prisma.notificationDelivery.count({
      where: { userId: user.id, readAt: null },
    }).catch(() => 0),
  ]);

  return (
    <>
      <BrowserIdentityTracker knownUser />
      <MemberShell user={user} isPro={isPro} unreadNotifications={unreadCount}>
        {children}
      </MemberShell>
    </>
  );
}
