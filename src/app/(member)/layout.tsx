import React from "react";
import { requireAuth } from "@/lib/auth/session";
import { hasProAccess } from "@/lib/auth/entitlement";
import { prisma } from "@/lib/db/client";
import { MemberShell } from "@/components/dashboard/MemberShell";

export default async function MemberLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireAuth();
  const [isPro, unreadCount] = await Promise.all([
    hasProAccess(user.id),
    prisma.notificationDelivery.count({
      where: { userId: user.id, readAt: null },
    }),
  ]);

  return (
    <MemberShell user={user} isPro={isPro} unreadNotifications={unreadCount}>
      {children}
    </MemberShell>
  );
}
