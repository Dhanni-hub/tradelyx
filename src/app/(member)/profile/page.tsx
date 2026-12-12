import React from "react";
import Link from "next/link";
import { requireAuth } from "@/lib/auth/session";
import { hasProAccess } from "@/lib/auth/entitlement";
import { GlassCard } from "@/components/ui/GlassCard";
import { AccessBadge } from "@/components/ui/Badges";
import { ProfileActions } from "@/components/dashboard/ProfileActions";
import { NavIcon } from "@/components/ui/NavIcon";
import { prisma } from "@/lib/db/client";
import { InviteFriendsCard } from "@/components/dashboard/InviteFriendsCard";
import { TelegramNotificationsCard } from "@/components/dashboard/TelegramNotificationsCard";
import { InstallPwaCard } from "@/components/pwa/InstallPwaCard";
import { StarterGuideLink } from "@/components/dashboard/StarterGuideLink";

export default async function ProfilePage() {
  const user = await requireAuth();
  const [isPro, referral] = await Promise.all([
    hasProAccess(user.id),
    prisma.user.findUnique({ where: { id: user.id }, select: { referralCode: true, telegramLinkedAt: true, _count: { select: { referrals: true } } } }),
  ]);
  const appUrl = (process.env.APP_URL ?? "http://localhost:3000").replace(/\/$/, "");

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-[#F4F6FA]">Profile</h1>
        <p className="text-sm text-[#AAB6C7] mt-1">
          Your Tradelyx account overview.
        </p>
      </div>

      <div className="flex justify-end"><StarterGuideLink /></div>

      <GlassCard level={2} className="space-y-5 p-4 sm:p-6">
        <div className="flex min-w-0 items-start justify-between gap-3">
          <div>
            <p className="truncate text-lg font-bold text-[#F4F6FA]">
              {user.name ?? "Member"}
            </p>
            <p className="text-sm text-[#AAB6C7]">{user.email}</p>
          </div>
          <AccessBadge tier={isPro ? "PRO" : "FREE"} />
        </div>

        <hr className="divider-glass" />

        <div className="grid grid-cols-2 gap-4 border-y border-white/10 py-4 text-sm">
          <div>
            <span className="text-xs text-[#AAB6C7] block">Role</span>
            <span className="inline-flex items-center gap-2 font-medium text-[#F4F6FA]">
              <NavIcon name={user.role === "SUPER_ADMIN" ? "shield" : "profile"} className="size-4 text-[#D6B46A]" />
              {user.role === "SUPER_ADMIN" ? "Super Admin" : user.role === "ADMIN" ? "Admin" : "Member"}
            </span>
          </div>
          <div>
            <span className="text-xs text-[#AAB6C7] block">Membership</span>
            <span className="font-medium text-[#F4F6FA]">
              {isPro ? "Pro Active" : "Free Tier"}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Link href="/subscription" className="glass-btn glass-btn-gold flex min-h-12 items-center justify-center gap-2 rounded-xl px-3 py-3 text-center text-xs font-semibold sm:text-sm">
            <NavIcon name="plans" className="size-4 shrink-0" />
            <span>Manage Subscription</span>
          </Link>
          <Link href="/settings" className="glass-btn glass-btn-secondary flex min-h-12 items-center justify-center gap-2 rounded-xl px-3 py-3 text-center text-xs font-semibold sm:text-sm">
            <NavIcon name="settings" className="size-4 shrink-0" />
            <span>Settings</span>
          </Link>
        </div>
        <ProfileActions user={user} />
      </GlassCard>
      <InstallPwaCard />
      <TelegramNotificationsCard linked={Boolean(referral?.telegramLinkedAt)} />
      {referral && <InviteFriendsCard referralLink={`${appUrl}/r/${referral.referralCode}`} referralCount={referral._count.referrals} />}
    </div>
  );
}
