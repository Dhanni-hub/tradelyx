import { GlassCard } from "@/components/ui/GlassCard";
import { CandlestickSetupPreview } from "@/components/signals/CandlestickSetupPreview";
import { formatSignalPrice } from "@/lib/signals/format-price";
import type { ChartInput } from "@/types";

const SAMPLE_SETUP: ChartInput = {
  instrument: "EURUSD",
  market: "FOREX",
  direction: "BUY",
  entryType: "MARKET",
  entryPrice: 1.084,
  entryPriceHigh: null,
  stopLoss: 1.081,
  targets: [
    { level: 1, price: 1.09 },
    { level: 2, price: 1.096 },
  ],
  timeframe: "4H",
  pipDecimal: 4,
};

export function LandingSetupPreview() {
  const risk = Math.abs(SAMPLE_SETUP.entryPrice - SAMPLE_SETUP.stopLoss);
  const reward = Math.abs(SAMPLE_SETUP.targets[0].price - SAMPLE_SETUP.entryPrice);
  const riskReward = risk > 0 ? (reward / risk).toFixed(1) : "—";
  const price = (value: number) =>
    formatSignalPrice(value, SAMPLE_SETUP.market, SAMPLE_SETUP.instrument, SAMPLE_SETUP.pipDecimal);

  return (
    <GlassCard level={2} className="landing-demo-card min-w-0 space-y-3 border border-white/10 p-3 sm:space-y-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold uppercase tracking-[0.14em] text-[#AAB6C7]">
              Example setup
            </span>
            <span className="rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[11px] text-[#AAB6C7]">
              Sample · not live
            </span>
          </div>
          <h2 className="mt-2 text-xl font-bold tracking-tight text-[#F4F6FA] sm:text-2xl">
            EUR/USD
          </h2>
          <p className="mt-0.5 text-sm text-[#AAB6C7]">Forex · Market entry · 4H</p>
        </div>
        <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#53C78C]/25 bg-[#53C78C]/10 px-3 py-1.5 text-xs font-bold text-[#78D9A6]">
          <span aria-hidden="true">↑</span> BUY
        </span>
      </div>

      <figure aria-label="Illustrative EUR/USD signal setup, not live market data" className="overflow-hidden rounded-xl border border-white/10 bg-[#0B0B0D] p-2">
        <div className="sm:hidden"><CandlestickSetupPreview input={SAMPLE_SETUP} compact /></div>
        <div className="hidden sm:block"><CandlestickSetupPreview input={SAMPLE_SETUP} /></div>
      </figure>

      <div className="grid grid-cols-3 gap-2" aria-label="Example signal levels">
        <div className="min-w-0 rounded-xl border border-[#E77979]/20 bg-[#E77979]/[0.06] p-2.5 sm:p-3">
          <p className="text-xs font-semibold text-[#F07878]">STOP LOSS</p>
          <p className="mt-1 truncate font-mono text-sm font-semibold tabular-nums text-[#F4F6FA] sm:text-base">
            {price(SAMPLE_SETUP.stopLoss)}
          </p>
        </div>
        <div className="min-w-0 rounded-xl border border-white/10 bg-white/[0.035] p-2.5 sm:p-3">
          <p className="text-xs font-semibold text-[#AAB6C7]">ENTRY</p>
          <p className="mt-1 truncate font-mono text-sm font-semibold tabular-nums text-[#F4F6FA] sm:text-base">
            {price(SAMPLE_SETUP.entryPrice)}
          </p>
        </div>
        <div className="min-w-0 rounded-xl border border-[#53C78C]/20 bg-[#53C78C]/[0.06] p-2.5 sm:p-3">
          <p className="text-xs font-semibold text-[#78D9A6]">TAKE PROFIT 1</p>
          <p className="mt-1 truncate font-mono text-sm font-semibold tabular-nums text-[#F4F6FA] sm:text-base">
            {price(SAMPLE_SETUP.targets[0].price)}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.025] px-3 py-2.5">
        <span className="shrink-0 text-xs font-semibold text-[#AAB6C7]">R:R</span>
        <div className="flex h-2 min-w-0 flex-1 gap-1" aria-hidden="true">
          <span className="w-1/3 rounded-full bg-[#E77979]" />
          <span className="flex-1 rounded-full bg-[#53C78C]" />
        </div>
        <span className="shrink-0 text-sm font-bold tabular-nums text-[#F4F6FA]">1:{riskReward}</span>
      </div>
    </GlassCard>
  );
}
