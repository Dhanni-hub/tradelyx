import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getSessionUser } from "@/lib/auth/session";
import { getSignalDetail } from "@/lib/signals/queries";
import { generateSignalChartSvg } from "@/lib/charts/engine";
import { GlassCard, GlassPanel } from "@/components/ui/GlassCard";
import {
  AccessBadge,
  DirectionBadge,
  MarketBadge,
  SignalStatusBadge,
} from "@/components/ui/Badges";
import { EducationalRiskNote } from "@/components/ui/EducationalRiskNote";
import { CandlestickSetupPreview } from "@/components/signals/CandlestickSetupPreview";
import { LiveMarketCandles } from "@/components/signals/LiveMarketCandles";
import { ExportChartButton } from "@/components/signals/ExportChartButton";
import { NavIcon } from "@/components/ui/NavIcon";
import { CopySignalButton } from "@/components/signals/CopySignalButton";
import { formatSignalPrice } from "@/lib/signals/format-price";
import { formatRegionalDate } from "@/lib/regions";
import { ShareSignalButton } from "@/components/signals/ShareSignalButton";
import { BreadcrumbStructuredData } from "@/components/seo/StructuredData";
import { canonicalUrl, createSeoMetadata, SITE_ORIGIN } from "@/lib/seo/site";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const signal = await getSignalDetail(id, null);
  if (!signal) return { title: "Signal not found", robots: { index: false, follow: false } };
  if (signal.isLocked) {
    return createSeoMetadata(
      `${signal.instrument} Pro Signal`,
      `A ${signal.market} ${signal.instrument} setup is available to Pro members. Sign in to view the protected setup details.`,
      `/signals/${signal.id}`,
      { noIndex: true },
    );
  }
  const closed = signal.status !== "ACTIVE";
  const result = signal.resultR === null ? "" : ` Result: ${Number(signal.resultR) > 0 ? "+" : ""}${Number(signal.resultR).toFixed(1)}R.`;
  const title = `${signal.instrument} ${signal.direction} ${closed ? "Closed Signal" : "Signal Setup"}`;
  const description = `${signal.market} ${signal.instrument} ${signal.direction} setup on ${signal.timeframe}.${result} Educational market analysis, not financial advice.`;
  const image = `${SITE_ORIGIN}/signals/${signal.id}/opengraph-image`;
  return {
    ...createSeoMetadata(title, description, `/signals/${signal.id}`, { noIndex: !closed, type: "article", image }),
    openGraph: {
      title: `${title} · TRADElyx`,
      description,
      url: canonicalUrl(`/signals/${signal.id}`),
      siteName: "TRADElyx",
      type: "article",
      images: [{ url: image, width: 1200, height: 630, alt: `${signal.instrument} ${signal.direction} signal result` }],
    },
  };
}

export default async function SignalDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await getSessionUser();
  const { id } = await params;
  const signal = await getSignalDetail(id, user?.id ?? null);

  if (!signal) {
    notFound();
  }

  const shareResult = signal.resultR === null
    ? null
    : `Result: ${Number(signal.resultR) > 0 ? "+" : ""}${Number(signal.resultR).toFixed(1)}R`;
  const shareStatus = signal.status
    ? signal.status.replaceAll("_", " ").toLowerCase()
    : "active";
  const shareText = [
    `TRADElyx ${signal.market} setup`,
    `${signal.instrument} · ${signal.direction} · ${signal.timeframe}`,
    `Status: ${shareStatus}`,
    shareResult,
    "Open the signal page to review its details and market chart.",
  ].filter(Boolean).join("\n");
  const shareUrl = canonicalUrl(`/signals/${signal.id}`);

  // Pro-locked view — strictly zero protected payload rendered
  if (signal.isLocked) {
    return (
      <div className="space-y-6">
        <Link
          href={user ? "/signals" : "/"}
          className="inline-flex items-center gap-1.5 text-xs text-[#AAB6C7] hover:text-[#F4F6FA]"
        >
          ← Back to Signals
        </Link>

        <GlassCard level={2} className="p-8 sm:p-12 text-center space-y-6">
          <div className="flex justify-center">
            <NavIcon name="plans" className="size-8 text-[#D6B46A]" />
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
          <p className="text-xs text-[#AAB6C7]">Unlock Pro to see exact entry, stop loss, and targets.</p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <Link
              href={user ? "/subscription" : "/pricing"}
              className="glass-btn glass-btn-gold px-7 py-3 rounded-2xl text-sm inline-flex"
            >
              Upgrade to Pro
            </Link>
            <ShareSignalButton title={`${signal.instrument} ${signal.direction} signal`} text={shareText} url={shareUrl} />
          </div>
        </GlassCard>

        <LiveMarketCandles
          market={signal.market}
          instrument={signal.instrument}
          timeframe={signal.timeframe}
        />
        <EducationalRiskNote />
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
  const price = (value: string | number) => formatSignalPrice(value, signal.market, signal.instrument, signal.pipDecimal);
  const resultLabel = signal.resultR === null ? null
    : signal.outcome === "STOP_LOSS" ? "SL hit -1R"
      : signal.outcome === "BREAKEVEN" ? "Breakeven 0R"
        : signal.outcome.startsWith("TP") ? `${signal.outcome} hit ${Number(signal.resultR) >= 0 ? "+" : ""}${Number(signal.resultR).toFixed(1)}R`
          : `Manually closed ${Number(signal.resultR) >= 0 ? "+" : ""}${Number(signal.resultR).toFixed(1)}R`;
  const risk = Math.abs(Number(signal.entryPrice) - Number(signal.stopLoss));
  const firstTarget = signal.targets.find((target) => target.level === 1);
  const riskReward = risk > 0 && firstTarget ? (Math.abs(Number(firstTarget.price) - Number(signal.entryPrice)) / risk).toFixed(2) : null;
  const targetRiskRewards = signal.targets.map((target) => ({
    level: target.level,
    ratio: risk > 0 ? (Math.abs(Number(target.price) - Number(signal.entryPrice)) / risk).toFixed(2) : null,
  }));

  return (
    <div className="space-y-6">
      <BreadcrumbStructuredData items={[{ name: "Home", path: "/" }, { name: "Signals", path: "/signals" }, { name: `${signal.instrument} ${signal.direction}`, path: `/signals/${signal.id}` }]} />
      <div className="flex items-center justify-between gap-4">
        <Link
          href={user ? "/signals" : "/"}
          className="inline-flex items-center gap-1.5 text-xs text-[#AAB6C7] hover:text-[#F4F6FA]"
        >
          ← Back to Signals
        </Link>
        <div className="flex items-center gap-2">
          <ShareSignalButton title={`${signal.instrument} ${signal.direction} signal`} text={shareText} url={shareUrl} />
      <CopySignalButton text={`TRADElyx signal: ${signal.instrument} (${signal.market})\nDirection: ${signal.direction}\nEntry: ${price(signal.entryPrice)}${signal.entryPriceHigh ? ` - ${price(signal.entryPriceHigh)}` : ""}${signal.actualEntryPrice ? `\nActual fill: ${price(signal.actualEntryPrice)}` : ""}\nStop Loss: ${price(signal.stopLoss)}\n${signal.targets.map((target) => `TP${target.level}: ${price(target.price)}`).join("\n")}\nTimeframe: ${signal.timeframe}`} />
          <ExportChartButton svgData={svgForExport} filename={`tradelyx-${signal.instrument}-${signal.timeframe}`} />
        </div>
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
              {formatRegionalDate(signal.publishedAt, {
                dateStyle: "medium",
                timeStyle: "short",
              })}
            </p>
          )}
          <p>Outcome: {signal.outcome}</p>
          {riskReward && <p>Risk-to-reward at TP1: 1:{riskReward}</p>}
          {resultLabel && <p className={`mt-1 font-semibold ${Number(signal.resultR) >= 0 ? "text-[#16A36A]" : "text-[#DC6868]"}`}>{resultLabel}</p>}
        </div>
      </GlassCard>

      {signal.analyst && <GlassCard level={1} className="flex items-center gap-3 p-4">
        {signal.analyst.profileImageUrl ? <div aria-hidden="true" className="size-12 shrink-0 rounded-full bg-cover bg-center" style={{ backgroundImage: `url("${signal.analyst.profileImageUrl.replaceAll('"', '')}")` }} /> : <div aria-hidden="true" className="grid size-12 place-items-center rounded-full bg-white/10 text-sm font-semibold text-[#D6B46A]">{signal.analyst.displayName.slice(0, 1).toUpperCase()}</div>}
        <div><p className="text-sm font-semibold text-[#F4F6FA]">{signal.analyst.displayName}</p><p className="text-xs text-[#AAB6C7]">{signal.analyst.specialisation}</p>{signal.analyst.biography && <p className="mt-1 max-w-2xl text-xs text-[#AAB6C7]">{signal.analyst.biography}</p>}</div>
      </GlassCard>}

      <LiveMarketCandles
        market={signal.market}
        instrument={signal.instrument}
        timeframe={signal.timeframe}
      />

      {/* Candles are illustrative; every level uses the permission-filtered signal values above. */}
      <figure className="glass-l2 min-w-0 overflow-hidden rounded-2xl border border-white/10 p-3 sm:p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 px-1">
          <div>
            <h2 className="text-base font-semibold text-[#F4F6FA]">Signal setup candles</h2>
            <p className="mt-1 text-xs text-[#AAB6C7]">Entry, stop and targets from this published setup</p>
          </div>
          <span className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 text-xs text-[#AAB6C7]">
            Setup illustration
          </span>
        </div>
        <div className="overflow-hidden rounded-xl border border-white/10">
          <CandlestickSetupPreview input={chartInput} />
        </div>
        <figcaption className="px-2 pt-2 text-xs leading-relaxed text-[#858E9A]">
          Illustrative candles mapped to the published entry, stop loss and targets. Use the live market chart above to view current market activity.
        </figcaption>
      </figure>

      {/* Price Levels & Analysis */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <GlassPanel title="Price Levels" className="lg:col-span-5 space-y-3">
          <div className="glass-l1 rounded-xl p-3.5 flex justify-between text-sm">
            <span className="text-[#AAB6C7]">Entry ({signal.entryType})</span>
            <span className="font-mono tabular-nums font-semibold text-[#4A9EFF]">
              {price(signal.entryPrice)}
              {signal.entryPriceHigh ? ` – ${price(signal.entryPriceHigh)}` : ""}
            </span>
          </div>
          {signal.actualEntryPrice && <div className="glass-l1 rounded-xl p-3.5 flex justify-between text-sm">
            <span className="text-[#AAB6C7]">Actual fill</span>
            <span className="font-mono tabular-nums font-semibold text-[#F4F6FA]">{price(signal.actualEntryPrice)}</span>
          </div>}
          <div className="glass-l1 rounded-xl p-3.5 flex justify-between text-sm">
            <span className="text-[#AAB6C7]">Stop Loss</span>
            <span className="font-mono tabular-nums font-semibold text-[#DC6868]">
              {price(signal.stopLoss)}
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
                {price(tp.price)}
              </span>
            </div>
          ))}
        </GlassPanel>

        <GlassPanel title={signal.viewerHasPro ? "Pro Analyst Notes" : "Setup Notes"} className="lg:col-span-7 space-y-4">
          {signal.reason && <p className="text-sm font-medium text-[#E2E4E6]">{signal.reason}</p>}
          {signal.viewerHasPro ? (
            <p className="text-sm text-[#AAB6C7] leading-relaxed whitespace-pre-line">
              {signal.analysis || "No additional analyst notes provided for this setup."}
            </p>
          ) : (
            <div className="rounded-xl border border-[#D6B46A]/20 bg-[#D6B46A]/[0.06] p-4">
              <p className="text-sm font-semibold text-[#F4F6FA]">Get the full Pro breakdown</p>
              <p className="mt-1 text-sm leading-relaxed text-[#AAB6C7]">
                Pro includes analyst commentary, target-by-target risk-to-reward, and the published update history.
              </p>
              <Link href={user ? "/subscription" : "/pricing"} className="glass-btn glass-btn-gold mt-3 inline-flex rounded-xl px-4 py-2 text-sm font-semibold">
                Explore Pro
              </Link>
            </div>
          )}

          {signal.cancelReason && (
            <div className="rounded-xl bg-[rgba(220,104,104,0.1)] border border-[rgba(220,104,104,0.3)] p-3 text-xs text-[#f08080]">
              <strong>Cancellation Reason:</strong> {signal.cancelReason}
            </div>
          )}

          {signal.viewerHasPro && signal.revisions.length > 0 && (
            <div className="pt-4 border-t border-white/8">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#AAB6C7] mb-3">
                Revision History
              </h3>
              <ul className="space-y-2 text-xs text-[#AAB6C7]">
                {signal.revisions.map((rev) => (
                  <li key={rev.id} className="flex justify-between gap-4">
                    <span>
                      v{rev.revisionNum}: {rev.changeNote ?? "Signal updated"}
                      {rev.authorName && <span className="ml-2 opacity-75">by {rev.authorName}</span>}
                    </span>
                    <span className="shrink-0 opacity-75">
                      {formatRegionalDate(rev.createdAt, { dateStyle: "medium" })}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </GlassPanel>
      </div>

      {signal.viewerHasPro && (
        <GlassPanel title="Pro risk breakdown" className="space-y-3">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="glass-l1 rounded-xl p-3">
              <p className="text-xs text-[#AAB6C7]">Risk to stop</p>
              <p className="mt-1 text-sm font-semibold tabular-nums text-[#DC6868]">{price(risk)}</p>
            </div>
            {targetRiskRewards.map(({ level, ratio }) => (
              <div key={level} className="glass-l1 rounded-xl p-3">
                <p className="text-xs text-[#AAB6C7]">TP{level} risk-to-reward</p>
                <p className="mt-1 text-sm font-semibold tabular-nums text-[#16A36A]">{ratio ? `1:${ratio}` : "—"}</p>
              </div>
            ))}
          </div>
          <p className="text-xs text-[#AAB6C7]">Risk-to-reward compares the distance from entry to each target against the distance from entry to the stop loss. It does not represent a realized return.</p>
        </GlassPanel>
      )}

      <EducationalRiskNote />
    </div>
  );
}
