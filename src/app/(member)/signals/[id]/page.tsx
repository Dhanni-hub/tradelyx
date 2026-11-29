import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAuth } from "@/lib/auth/session";
import { getSignalDetail } from "@/lib/signals/queries";
import { generateSignalChartSvg } from "@/lib/charts/engine";
import { GlassCard, GlassPanel } from "@/components/ui/GlassCard";
import {
  AccessBadge,
  DirectionBadge,
  MarketBadge,
  SignalStatusBadge,
} from "@/components/ui/Badges";
import { RiskDisclosure } from "@/components/ui/RiskDisclosure";
import { SignalSetupChart } from "@/components/signals/SignalSetupChart";
import { ExportChartButton } from "@/components/signals/ExportChartButton";
import { SiriOrb } from "@/components/brand/SiriOrb";

export default async function SignalDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireAuth();
  const { id } = await params;
  const signal = await getSignalDetail(id, user.id);

  if (!signal) {
    notFound();
  }

  // Pro-locked view — strictly zero protected payload rendered
  if (signal.isLocked) {
    return (
      <div className="space-y-6">
        <Link
          href="/signals"
          className="inline-flex items-center gap-1.5 text-xs text-[#AAB6C7] hover:text-[#F4F6FA]"
        >
          ← Back to Signals
        </Link>

        <GlassCard level={2} className="p-8 sm:p-12 text-center space-y-6">
          <div className="flex justify-center">
            <SiriOrb size={72} intensity={0.6} animated />
          </div>
          <div className="flex items-center justify-center gap-2">
            <h1 className="text-2xl font-bold text-[#F4F6FA]">
              {signal.instrument}
            </h1>
            <MarketBadge market={signal.market} />
            <DirectionBadge direction={signal.direction} />
            <AccessBadge tier="PRO" />
          </div>
          <p className="text-sm text-[#AAB6C7] max-w-md mx-auto">
            This is a Pro-tier signal ({signal.timeframe}). Upgrade your
            membership to unlock the entry zone, stop-loss, take-profit targets,
            setup chart, and analyst notes.
          </p>
          <Link
            href="/subscription"
            className="glass-btn glass-btn-gold px-7 py-3 rounded-2xl text-sm inline-flex"
          >
            Upgrade to Pro
          </Link>
        </GlassCard>

        <RiskDisclosure compact />
      </div>
    );
  }

  const chartInput = {
    instrument: signal.instrument,
    market: signal.market,
    direction: signal.direction,
    entryType: signal.entryType,
    entryPrice: parseFloat(signal.entryPrice),
    entryPriceHigh: signal.entryPriceHigh ? parseFloat(signal.entryPriceHigh) : null,
    stopLoss: parseFloat(signal.stopLoss),
    targets: signal.targets.map((t) => ({
      level: t.level,
      price: parseFloat(t.price),
    })),
    timeframe: signal.timeframe,
    pipDecimal: signal.pipDecimal,
  };

  const svgForExport = signal.latestChartSvg ?? generateSignalChartSvg(chartInput);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <Link
          href="/signals"
          className="inline-flex items-center gap-1.5 text-xs text-[#AAB6C7] hover:text-[#F4F6FA]"
        >
          ← Back to Signals
        </Link>
        <ExportChartButton
          svgData={svgForExport}
          filename={`tradelyx-${signal.instrument}-${signal.timeframe}`}
        />
      </div>

      {/* Header */}
      <GlassCard level={2} className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <h1 className="text-2xl font-bold text-[#F4F6FA]">
              {signal.instrument}
            </h1>
            <MarketBadge market={signal.market} />
            <DirectionBadge direction={signal.direction} />
            <AccessBadge tier={signal.accessTier} />
            <SignalStatusBadge status={signal.status} />
          </div>
          <p className="text-xs text-[#AAB6C7]">
            {signal.instrumentName} · Timeframe: {signal.timeframe} ·{" "}
            {signal.entryType} Order
          </p>
        </div>
        <div className="text-xs text-[#AAB6C7] sm:text-right">
          {signal.publishedAt && (
            <p>
              Published:{" "}
              {new Date(signal.publishedAt).toLocaleString("en-NG", {
                dateStyle: "medium",
                timeStyle: "short",
              })}
            </p>
          )}
          <p>Outcome: {signal.outcome}</p>
        </div>
      </GlassCard>

      {/* Setup Chart */}
      <SignalSetupChart input={chartInput} />

      {/* Price Levels & Analysis */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <GlassPanel title="Price Levels" className="lg:col-span-5 space-y-3">
          <div className="glass-l1 rounded-xl p-3.5 flex justify-between text-sm">
            <span className="text-[#AAB6C7]">Entry ({signal.entryType})</span>
            <span className="font-mono tabular-nums font-semibold text-[#4A9EFF]">
              {signal.entryPrice}
              {signal.entryPriceHigh ? ` – ${signal.entryPriceHigh}` : ""}
            </span>
          </div>
          <div className="glass-l1 rounded-xl p-3.5 flex justify-between text-sm">
            <span className="text-[#AAB6C7]">Stop Loss</span>
            <span className="font-mono tabular-nums font-semibold text-[#DC6868]">
              {signal.stopLoss}
            </span>
          </div>
          {signal.targets.map((tp) => (
            <div
              key={tp.level}
              className="glass-l1 rounded-xl p-3.5 flex justify-between text-sm"
            >
              <span className="text-[#AAB6C7]">
                Take Profit {tp.level} {tp.hit ? "✓" : ""}
              </span>
              <span className="font-mono tabular-nums font-semibold text-[#16A36A]">
                {tp.price}
              </span>
            </div>
          ))}
        </GlassPanel>

        <GlassPanel title="Analyst Notes" className="lg:col-span-7 space-y-4">
          <p className="text-sm text-[#AAB6C7] leading-relaxed whitespace-pre-line">
            {signal.analysis || "No additional analyst notes provided for this setup."}
          </p>

          {signal.cancelReason && (
            <div className="rounded-xl bg-[rgba(220,104,104,0.1)] border border-[rgba(220,104,104,0.3)] p-3 text-xs text-[#f08080]">
              <strong>Cancellation Reason:</strong> {signal.cancelReason}
            </div>
          )}

          {signal.revisions.length > 0 && (
            <div className="pt-4 border-t border-white/8">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#AAB6C7] mb-3">
                Revision History
              </h3>
              <ul className="space-y-2 text-xs text-[#AAB6C7]">
                {signal.revisions.map((rev) => (
                  <li key={rev.id} className="flex justify-between gap-4">
                    <span>
                      v{rev.revisionNum}: {rev.changeNote ?? "Signal updated"}
                    </span>
                    <span className="shrink-0 opacity-75">
                      {new Date(rev.createdAt).toLocaleDateString("en-NG")}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </GlassPanel>
      </div>

      <RiskDisclosure compact />
    </div>
  );
}
