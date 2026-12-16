"use client";

import { useState } from "react";
import { CandlestickSetupPreview } from "@/components/signals/CandlestickSetupPreview";
import { GlassCard } from "@/components/ui/GlassCard";
import { formatSignalPrice } from "@/lib/signals/format-price";
import type { ChartInput, Market } from "@/types";

const EXAMPLES: Record<Market, { label: string; symbol: string; summary: string; chart: ChartInput }> = {
  FOREX: {
    label: "Forex",
    symbol: "EUR/USD",
    summary: "A structured currency-pair setup with a defined invalidation level.",
    chart: {
      instrument: "EURUSD", market: "FOREX", direction: "BUY", entryType: "MARKET",
      entryPrice: 1.084, entryPriceHigh: null, stopLoss: 1.081,
      targets: [{ level: 1, price: 1.09 }, { level: 2, price: 1.096 }], timeframe: "4H", pipDecimal: 4,
    },
  },
  CRYPTO: {
    label: "Crypto",
    symbol: "BTC/USDT",
    summary: "A digital-asset example showing how entries, risk and targets fit together.",
    chart: {
      instrument: "BTCUSDT", market: "CRYPTO", direction: "SELL", entryType: "LIMIT",
      entryPrice: 67200, entryPriceHigh: 67500, stopLoss: 68200,
      targets: [{ level: 1, price: 65000 }, { level: 2, price: 63200 }], timeframe: "4H", pipDecimal: 2,
    },
  },
  STOCKS: {
    label: "Stocks",
    symbol: "MSFT",
    summary: "An equity example with a clear price zone and planned exit levels.",
    chart: {
      instrument: "MSFT", market: "STOCKS", direction: "BUY", entryType: "LIMIT",
      entryPrice: 422, entryPriceHigh: 424, stopLoss: 416,
      targets: [{ level: 1, price: 434 }, { level: 2, price: 441 }], timeframe: "1D", pipDecimal: 2,
    },
  },
};

const MARKETS = Object.keys(EXAMPLES) as Market[];

export function MarketShowcase() {
  const [selected, setSelected] = useState<Market>("FOREX");
  const example = EXAMPLES[selected];
  const formatPrice = (price: number) => formatSignalPrice(price, example.chart.market, example.chart.instrument, example.chart.pipDecimal);

  return (
    <div className="grid items-center gap-8 lg:grid-cols-[0.8fr_1.2fr] lg:gap-12">
      <div className="space-y-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#22D3EE]">One clear view</p>
          <h2 className="mt-3 text-2xl font-bold tracking-tight text-[#F4F6FA] sm:text-3xl">
            See the setup before you act.
          </h2>
          <p className="mt-3 max-w-lg text-sm leading-relaxed text-[#AAB6C7] sm:text-base">
            Explore how Tradelyx presents an entry zone, invalidation and planned targets across the markets we cover.
          </p>
        </div>
        <div className="inline-flex max-w-full gap-1 overflow-x-auto rounded-2xl border border-white/10 bg-[#0B0D12]/90 p-1.5" role="group" aria-label="Choose a market example">
          {MARKETS.map((market) => (
            <button
              key={market}
              type="button"
              aria-pressed={selected === market}
              onClick={() => setSelected(market)}
              className={`shrink-0 rounded-xl px-4 py-2.5 text-sm font-semibold transition-[background,color,box-shadow] duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4A9EFF] ${selected === market ? "bg-[#15283A] text-[#EAF6FF] shadow-[inset_0_0_0_1px_rgba(74,158,255,.25)]" : "text-[#AAB6C7] hover:bg-white/[0.06] hover:text-white"}`}
            >
              {EXAMPLES[market].label}
            </button>
          ))}
        </div>
        <div key={selected} className="market-example-copy" aria-live="polite">
          <p className="font-mono text-sm font-semibold tracking-wide text-[#DCE8F5]">{example.symbol}</p>
          <p className="mt-1 text-sm leading-relaxed text-[#AAB6C7]">{example.summary}</p>
        </div>
      </div>

      <GlassCard level={2} className="landing-demo-card min-w-0 border border-white/10 bg-[#0A0D12]/90 p-3 shadow-[0_24px_80px_rgba(0,0,0,.28)] sm:p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 px-1">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#AAB6C7]">{example.label} setup map</p>
            <p className="mt-1 text-lg font-bold text-[#F4F6FA]">{example.symbol}</p>
          </div>
          <span className="rounded-full border border-[#D6B46A]/25 bg-[#D6B46A]/[0.07] px-3 py-1 text-xs font-medium text-[#E0C784]">Illustration · not live</span>
        </div>
        <div key={selected} className="market-chart-enter overflow-hidden rounded-2xl">
          <CandlestickSetupPreview input={example.chart} />
        </div>
        <div className="mt-3 grid grid-cols-3 gap-2" aria-label={`${example.symbol} example signal prices`}>
          <div className="min-w-0 rounded-xl border border-[#E77979]/20 bg-[#E77979]/[.05] px-2.5 py-2">
            <p className="text-[11px] font-semibold text-[#F07878]">STOP LOSS</p>
            <p className="mt-1 truncate font-mono text-sm font-semibold tabular-nums text-[#F4F6FA]">{formatPrice(example.chart.stopLoss)}</p>
          </div>
          <div className="min-w-0 rounded-xl border border-white/10 bg-white/[.025] px-2.5 py-2">
            <p className="text-[11px] font-semibold text-[#AAB6C7]">ENTRY</p>
            <p className="mt-1 truncate font-mono text-sm font-semibold tabular-nums text-[#F4F6FA]">{formatPrice(example.chart.entryPrice)}{example.chart.entryPriceHigh !== null ? `–${formatPrice(example.chart.entryPriceHigh)}` : ""}</p>
          </div>
          <div className="min-w-0 rounded-xl border border-[#53C78C]/20 bg-[#53C78C]/[.05] px-2.5 py-2">
            <p className="text-[11px] font-semibold text-[#78D9A6]">TAKE PROFIT 1</p>
            <p className="mt-1 truncate font-mono text-sm font-semibold tabular-nums text-[#F4F6FA]">{formatPrice(example.chart.targets[0].price)}</p>
          </div>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-white/[0.08] px-1 pt-3 text-xs text-[#AAB6C7]">
          <span className="inline-flex items-center gap-2"><i className="size-2 rounded-full bg-[#E77979]" />Risk level</span>
          <span className="inline-flex items-center gap-2"><i className="size-2 rounded-full bg-[#82B8AA]" />Entry</span>
          <span className="inline-flex items-center gap-2"><i className="size-2 rounded-full bg-[#53C78C]" />Targets</span>
        </div>
      </GlassCard>
    </div>
  );
}
