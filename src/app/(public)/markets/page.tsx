import React from "react";
import Link from "next/link";
import { GlassCard } from "@/components/ui/GlassCard";
import { MarketBadge } from "@/components/ui/Badges";
import { SignalSetupChart } from "@/components/signals/SignalSetupChart";
import { createSeoMetadata } from "@/lib/seo/site";

export const metadata = createSeoMetadata("Forex, Crypto & Stock Markets", "Explore TRADElyx coverage across currency pairs, digital assets, and global equities, including setup levels and typical timeframes.", "/markets");

const MARKET_DETAILS = [
  {
    code: "FOREX" as const,
    name: "Forex",
    description:
      "Major, minor, and precious metal pairs analyzed around key London and New York liquidity windows.",
    instruments: ["EURUSD", "GBPUSD", "USDJPY", "USDCHF", "AUDUSD", "USDCAD", "GBPJPY", "XAUUSD"],
    timeframes: ["15M", "1H", "4H", "D1"],
  },
  {
    code: "CRYPTO" as const,
    name: "Cryptocurrency",
    description:
      "High-liquidity USDT pairs with clear invalidation zones and staged take-profit targets.",
    instruments: ["BTCUSDT", "ETHUSDT", "BNBUSDT", "SOLUSDT", "XRPUSDT", "ADAUSDT"],
    timeframes: ["1H", "4H", "D1"],
  },
  {
    code: "STOCKS" as const,
    name: "Stocks",
    description:
      "Swing and position setups on leading global technology and blue-chip equities.",
    instruments: ["AAPL", "GOOGL", "MSFT", "AMZN", "TSLA", "NVDA"],
    timeframes: ["4H", "D1", "W1"],
  },
];

export default function MarketsPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 space-y-14">
      <div className="text-center space-y-3 max-w-2xl mx-auto">
        <span className="text-xs font-semibold uppercase tracking-widest text-[#4A9EFF]">
          Supported Markets
        </span>
        <h1 className="text-3xl sm:text-5xl font-bold text-[#F4F6FA]">
          Three Markets. Precision Levels.
        </h1>
        <p className="text-base text-[#AAB6C7]">
          Tradelyx covers Forex, Cryptocurrency, and Stocks—all within one
          consistent Liquid Glass interface.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {MARKET_DETAILS.map((m) => (
          <GlassCard key={m.code} level={2} className="p-6 flex flex-col justify-between space-y-5">
            <div className="space-y-3">
              <MarketBadge market={m.code} />
              <h2 className="text-2xl font-bold text-[#F4F6FA]">{m.name}</h2>
              <Link href={`/markets/${m.code === "FOREX" ? "forex" : m.code === "CRYPTO" ? "crypto" : "stocks"}`} className="inline-flex text-sm font-medium text-[#D6B46A] hover:text-[#F4F6FA]">
                Explore {m.name} analysis <span aria-hidden="true" className="ml-1">→</span>
              </Link>
              <p className="text-sm text-[#AAB6C7] leading-relaxed">
                {m.description}
              </p>
            </div>

            <div className="space-y-3 pt-4 border-t border-white/8">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#AAB6C7] mb-2">
                  Instruments
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {m.instruments.map((inst) => (
                    <span
                      key={inst}
                      className="text-xs font-mono tabular-nums px-2 py-1 rounded-lg bg-white/5 text-[#F4F6FA]"
                    >
                      {inst}
                    </span>
                  ))}
                </div>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#AAB6C7] mb-2">
                  Typical Timeframes
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {m.timeframes.map((tf) => (
                    <span
                      key={tf}
                      className="text-xs px-2 py-0.5 rounded-md bg-[rgba(74,158,255,0.1)] text-[#4A9EFF] font-medium"
                    >
                      {tf}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </GlassCard>
        ))}
      </div>

      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-[#F4F6FA]">
            Sample Crypto Setup Illustration
          </h2>
          <Link
            href="/register"
            className="text-sm text-[#4A9EFF] hover:text-[#7B6EF6] transition-colors"
          >
            Access signals →
          </Link>
        </div>
        <SignalSetupChart
          input={{
            instrument: "BTCUSDT",
            market: "CRYPTO",
            direction: "SELL",
            entryType: "MARKET",
            entryPrice: 65400,
            entryPriceHigh: null,
            stopLoss: 66800,
            targets: [
              { level: 1, price: 63200 },
              { level: 2, price: 61500 },
            ],
            timeframe: "1H",
            pipDecimal: 2,
          }}
        />
      </div>
    </div>
  );
}
