import React from "react";
import Link from "next/link";
import { requireAdminPermission } from "@/lib/auth/session";
import { prisma } from "@/lib/db/client";
import { GlassCard } from "@/components/ui/GlassCard";
import {
  AccessBadge,
  DirectionBadge,
  MarketBadge,
  SignalStatusBadge,
} from "@/components/ui/Badges";
import { AdminSignalActions } from "@/components/admin/AdminSignalActions";
import { formatSignalPrice } from "@/lib/signals/format-price";

export default async function AdminSignalsPage() {
  await requireAdminPermission("signals.read");

  const signals = await prisma.signal.findMany({
    include: {
      market: { select: { code: true } },
      instrument: { select: { symbol: true, pipDecimal: true } },
      targets: { select: { level: true }, orderBy: { level: "asc" } },
      telegramPosts: { select: { event: true, status: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 50,
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#F4F6FA]">
            Manage Signals
          </h1>
          <p className="text-sm text-[#AAB6C7] mt-1">
            Drafts stay private. Submit for review, approve, then publish to show members and send the configured Telegram update.
          </p>
        </div>
        <Link
          href="/admin/signals/new"
          className="glass-btn glass-btn-primary px-5 py-2.5 text-sm rounded-xl"
        >
          + Create Signal
        </Link>
      </div>

      <div className="space-y-3">
        {signals.length === 0 ? (
          <GlassCard level={1} className="p-8 text-center text-sm text-[#AAB6C7]">
            No signals created yet. Click &ldquo;+ Create Signal&rdquo; to save your first draft, then submit, approve, and publish it.
          </GlassCard>
        ) : (
          signals.map((sig) => (
            <GlassCard
              key={sig.id}
              level={2}
              className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold text-[#F4F6FA]">
                    {sig.instrument.symbol}
                  </span>
                  <MarketBadge market={sig.market.code} />
                  <DirectionBadge direction={sig.direction} />
                  <AccessBadge tier={sig.accessTier} />
                  <SignalStatusBadge status={sig.status} />
                </div>
                <p className="text-xs text-[#AAB6C7] tabular-nums">
                  Entry: {formatSignalPrice(sig.entryPrice.toString(), sig.market.code, sig.instrument.symbol, sig.instrument.pipDecimal)} · SL: {formatSignalPrice(sig.stopLoss.toString(), sig.market.code, sig.instrument.symbol, sig.instrument.pipDecimal)} ·{" "}
                  {sig.timeframe} · Outcome: {sig.outcome}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Link
                  href={`/admin/signals/${sig.id}/edit`}
                  prefetch={false}
                  className="glass-btn glass-btn-secondary px-3 py-1.5 text-xs rounded-xl"
                >
                  Edit
                </Link>
                <AdminSignalActions
                  signalId={sig.id}
                  status={sig.status}
                  targetLevels={sig.targets.map((target) => target.level)}
                  requiresActualEntryPrice={sig.entryType === "LIMIT"}
                  telegramRetryEvents={sig.telegramPosts.filter((post) => post.status === "FAILED").map((post) => post.event)}
                />
              </div>
            </GlassCard>
          ))
        )}
      </div>
    </div>
  );
}
