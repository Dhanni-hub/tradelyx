import React from "react";
import Link from "next/link";
import { requireAuth } from "@/lib/auth/session";
import { hasProAccess } from "@/lib/auth/entitlement";
import { prisma } from "@/lib/db/client";
import { getSignalsForUser } from "@/lib/signals/queries";
import { GlassCard, GlassPanel } from "@/components/ui/GlassCard";
import { AccessBadge } from "@/components/ui/Badges";
import { EmptyState } from "@/components/ui/States";
import { SiriOrb } from "@/components/brand/SiriOrb";
import { SignalCard } from "@/components/signals/SignalCard";

export default async function DashboardPage() {
  const user = await requireAuth();
  const [isPro, activeCount, completedCount, recentSignals] = await Promise.all([
    hasProAccess(user.id),
    prisma.signal.count({ where: { status: "ACTIVE" } }),
    prisma.signal.count({ where: { status: "COMPLETED" } }),
    getSignalsForUser({ userId: user.id, status: "ACTIVE", limit: 6 }),
  ]);

  return (
    <div className="space-y-8">
      {/* Welcome Glass Panel with Siri Orb */}
      <GlassCard level={2} className="p-6 sm:p-8 flex flex-col sm:flex-row items-center justify-between gap-6">
        <div className="flex items-center gap-5">
          <SiriOrb size={64} intensity={0.7} animated className="shrink-0" />
          <div>
            <div className="flex items-center gap-2.5 mb-1">
              <h1 className="text-xl sm:text-2xl font-bold text-[#F4F6FA]">
                Welcome back, {user.name?.split(" ")[0] ?? "Trader"}
              </h1>
              <AccessBadge tier={isPro ? "PRO" : "FREE"} />
            </div>
            <p className="text-sm text-[#AAB6C7]">
              {isPro
                ? "Your Pro membership is active. All Forex, Crypto, and Stock setups are unlocked."
                : "You are on the Free tier. Upgrade to Pro to unlock all exclusive setups."}
            </p>
          </div>
        </div>

        {!isPro && (
          <Link
            href="/subscription"
            className="glass-btn glass-btn-gold px-5 py-2.5 text-sm rounded-xl shrink-0 w-full sm:w-auto"
          >
            Upgrade to Pro
          </Link>
        )}
      </GlassCard>

      {/* Summary Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <GlassCard level={1} className="p-5">
          <p className="text-xs font-medium text-[#AAB6C7] uppercase tracking-wider">
            Active Signals
          </p>
          <p className="text-3xl font-bold text-[#F4F6FA] tabular-nums mt-2">
            {activeCount}
          </p>
        </GlassCard>
        <GlassCard level={1} className="p-5">
          <p className="text-xs font-medium text-[#AAB6C7] uppercase tracking-wider">
            Completed Signals
          </p>
          <p className="text-3xl font-bold text-[#F4F6FA] tabular-nums mt-2">
            {completedCount}
          </p>
        </GlassCard>
        <GlassCard level={1} className="p-5">
          <p className="text-xs font-medium text-[#AAB6C7] uppercase tracking-wider">
            Membership Tier
          </p>
          <p className="text-3xl font-bold tabular-nums mt-2 text-gradient-gold">
            {isPro ? "Pro" : "Free"}
          </p>
        </GlassCard>
      </div>

      {/* Market Quick Filters */}
      <div className="flex flex-wrap items-center gap-2">
        <Link
          href="/signals"
          className="glass-btn glass-btn-secondary px-4 py-2 text-xs rounded-xl"
        >
          All Markets
        </Link>
        <Link
          href="/signals?market=FOREX"
          className="glass-btn glass-btn-secondary px-4 py-2 text-xs rounded-xl"
        >
          Forex
        </Link>
        <Link
          href="/signals?market=CRYPTO"
          className="glass-btn glass-btn-secondary px-4 py-2 text-xs rounded-xl"
        >
          Crypto
        </Link>
        <Link
          href="/signals?market=STOCKS"
          className="glass-btn glass-btn-secondary px-4 py-2 text-xs rounded-xl"
        >
          Stocks
        </Link>
      </div>

      {/* Latest Active Signals */}
      <GlassPanel
        title="Latest Active Signals"
        action={
          <Link
            href="/signals"
            className="text-xs font-medium text-[#4A9EFF] hover:text-[#7B6EF6] transition-colors"
          >
            View all →
          </Link>
        }
      >
        {recentSignals.length === 0 ? (
          <EmptyState
            icon={<SiriOrb size={48} intensity={0.4} animated={false} />}
            title="No active signals yet"
            description="New analyst-curated setups will appear here as soon as they are published."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {recentSignals.map((sig) => (
              <SignalCard key={sig.id} signal={sig} />
            ))}
          </div>
        )}
      </GlassPanel>
    </div>
  );
}
