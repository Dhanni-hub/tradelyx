import React from "react";
import Link from "next/link";
import { requireAuth } from "@/lib/auth/session";
import { hasProAccess } from "@/lib/auth/entitlement";
import { GlassCard } from "@/components/ui/GlassCard";
import { AccessBadge } from "@/components/ui/Badges";

export default async function ProfilePage() {
  const user = await requireAuth();
  const isPro = await hasProAccess(user.id);

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-[#F4F6FA]">Profile</h1>
        <p className="text-sm text-[#AAB6C7] mt-1">
          Your Tradelyx account overview.
        </p>
      </div>

      <GlassCard level={2} className="p-6 space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-lg font-bold text-[#F4F6FA]">
              {user.name ?? "Member"}
            </p>
            <p className="text-sm text-[#AAB6C7]">{user.email}</p>
          </div>
          <AccessBadge tier={isPro ? "PRO" : "FREE"} />
        </div>

        <hr className="divider-glass" />

        <div className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <span className="text-xs text-[#AAB6C7] block">Role</span>
            <span className="font-medium text-[#F4F6FA]">{user.role}</span>
          </div>
          <div>
            <span className="text-xs text-[#AAB6C7] block">Membership</span>
            <span className="font-medium text-[#F4F6FA]">
              {isPro ? "Pro Active" : "Free Tier"}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap gap-3 pt-2">
          <Link
            href="/settings"
            className="glass-btn glass-btn-secondary px-4 py-2 text-xs rounded-xl"
          >
            Account Settings
          </Link>
          <Link
            href="/subscription"
            className="glass-btn glass-btn-gold px-4 py-2 text-xs rounded-xl"
          >
            Manage Subscription
          </Link>
        </div>
      </GlassCard>
    </div>
  );
}
