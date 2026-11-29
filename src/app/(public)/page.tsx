import React from "react";
import Link from "next/link";
import { HeroOrb, SiriOrb } from "@/components/brand/SiriOrb";
import { GlassCard } from "@/components/ui/GlassCard";
import {
  AccessBadge,
  DirectionBadge,
  MarketBadge,
  SignalStatusBadge,
} from "@/components/ui/Badges";
import { SignalSetupChart } from "@/components/signals/SignalSetupChart";
import type { ChartInput } from "@/types";

const SAMPLE_HERO_SIGNALS = [
  {
    instrument: "EUR/USD",
    market: "FOREX" as const,
    direction: "BUY" as const,
    tier: "FREE" as const,
    timeframe: "4H",
    entry: "1.0850",
    sl: "1.0800",
    tp1: "1.0920",
  },
  {
    instrument: "BTC/USDT",
    market: "CRYPTO" as const,
    direction: "SELL" as const,
    tier: "PRO" as const,
    timeframe: "1H",
    entry: "65,400",
    sl: "66,800",
    tp1: "63,200",
  },
];

const SAMPLE_CHART_INPUT: ChartInput = {
  instrument: "EURUSD",
  market: "FOREX",
  direction: "BUY",
  entryType: "LIMIT",
  entryPrice: 1.085,
  entryPriceHigh: 1.087,
  stopLoss: 1.08,
  targets: [
    { level: 1, price: 1.092 },
    { level: 2, price: 1.097 },
    { level: 3, price: 1.102 },
  ],
  timeframe: "4H",
  pipDecimal: 4,
};

const MARKETS = [
  {
    code: "FOREX" as const,
    title: "Forex",
    subtitle: "Major & Cross Currency Pairs",
    description:
      "Structured setups across EUR/USD, GBP/USD, USD/JPY, XAU/USD and key liquidity sessions.",
    pairs: ["EUR/USD", "GBP/USD", "USD/JPY", "XAU/USD"],
  },
  {
    code: "CRYPTO" as const,
    title: "Cryptocurrency",
    subtitle: "High-Liquidity Digital Assets",
    description:
      "Clear entry zones, invalidation levels, and staged targets for major digital asset pairs.",
    pairs: ["BTC/USDT", "ETH/USDT", "SOL/USDT", "BNB/USDT"],
  },
  {
    code: "STOCKS" as const,
    title: "Stocks",
    subtitle: "Global Equities",
    description:
      "Swing and position setups on leading global technology and blue-chip equities.",
    pairs: ["AAPL", "NVDA", "MSFT", "TSLA"],
  },
];

const HOW_STEPS = [
  {
    step: "01",
    title: "Analyst-Reviewed Setups",
    description:
      "Every signal is manually structured by our desk with explicit entry, stop-loss, and multi-target levels—never black-box bots.",
  },
  {
    step: "02",
    title: "Visual Risk/Reward Clarity",
    description:
      "Each setup includes a deterministic setup illustration showing exact price zones, risk-to-reward ratios, and full revision history.",
  },
  {
    step: "03",
    title: "Informed Execution",
    description:
      "Review the analysis, verify your own risk parameters, and execute on your preferred broker or exchange with full control.",
  },
];

const BENEFITS = [
  {
    title: "Transparent History",
    description:
      "Every published signal—including stop-losses and cancelled setups—remains visible in the ledger.",
  },
  {
    title: "Immutable Revisions",
    description:
      "Any material update to a live signal creates a timestamped revision record you can inspect.",
  },
  {
    title: "NGN-Native Pro Access",
    description:
      "Simple one-time NGN payments via Paystack with no surprise recurring auto-debits.",
  },
  {
    title: "Zero Signal Noise",
    description:
      "Clean Liquid Glass workspace focused on levels, invalidation, and timeframe context.",
  },
];

const HOME_FAQS = [
  {
    q: "Does Tradelyx execute trades automatically for me?",
    a: "No. Tradelyx is an informational trading-signals platform, not a broker, exchange, or trading bot. You stay in complete control of your own account and execution.",
  },
  {
    q: "Are the signal charts live market price feeds?",
    a: "No. In this release, charts are deterministic setup illustrations generated directly from analyst-entered entry, stop-loss, and target levels.",
  },
  {
    q: "How does Pro membership billing work?",
    a: "Pro is billed in NGN as a one-time payment through Paystack for a fixed duration. There are no automatic recurring charges.",
  },
];

export default function HomePage() {
  return (
    <div className="pb-12">
      {/* ── 1. HERO ──────────────────────────────────────────────── */}
      <section className="relative overflow-hidden pt-10 pb-20 sm:pt-16 sm:pb-28">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            {/* Left copy */}
            <div className="lg:col-span-7 space-y-7 text-center lg:text-left">
              <div className="inline-flex items-center gap-2 glass-l1 rounded-full px-4 py-1.5 text-xs font-medium text-[#AAB6C7]">
                <span className="w-2 h-2 rounded-full bg-[#4A9EFF] animate-pulse" />
                <span>Liquid Glass Financial Intelligence</span>
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight leading-[1.08] text-[#F4F6FA]">
                Trading signals.{" "}
                <span className="text-gradient-blue-violet">Clear setups.</span>{" "}
                Better-informed decisions.
              </h1>

              <p className="text-base sm:text-lg text-[#AAB6C7] max-w-xl mx-auto lg:mx-0 leading-relaxed">
                Explore analyst-curated Forex, Crypto, and Stock signal setups in
                one calm, precision-engineered workspace—with transparent levels,
                risk zones, and revision history.
              </p>

              <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-4 pt-1">
                <Link
                  href="/register"
                  className="glass-btn glass-btn-primary px-7 py-3.5 text-sm sm:text-base rounded-2xl w-full sm:w-auto"
                >
                  Create free account
                </Link>
                <Link
                  href="/how-it-works"
                  className="glass-btn glass-btn-secondary px-7 py-3.5 text-sm sm:text-base rounded-2xl w-full sm:w-auto"
                >
                  See how it works
                </Link>
              </div>

              <p className="text-xs text-[#AAB6C7]/80">
                Free tier included · NGN Paystack Pro upgrades · No automated trading
              </p>
            </div>

            {/* Right Siri Orb + Floating Signal Previews */}
            <div className="lg:col-span-5 relative flex flex-col items-center justify-center min-h-[380px]">
              <HeroOrb className="scale-90 sm:scale-100" />

              {/* Floating Translucent Signal Preview Panels */}
              <div className="w-full max-w-sm space-y-3 mt-4 lg:mt-0 lg:absolute lg:-bottom-6 lg:inset-x-0 lg:mx-auto">
                {SAMPLE_HERO_SIGNALS.map((sig) => (
                  <GlassCard
                    key={sig.instrument}
                    level={2}
                    className="p-3.5 backdrop-blur-2xl"
                  >
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm text-[#F4F6FA]">
                          {sig.instrument}
                        </span>
                        <MarketBadge market={sig.market} />
                      </div>
                      <div className="flex items-center gap-1.5">
                        <DirectionBadge direction={sig.direction} />
                        <AccessBadge tier={sig.tier} />
                      </div>
                    </div>
                    <div className="grid grid-cols-3 gap-2 text-xs tabular-nums">
                      <div>
                        <span className="text-[#AAB6C7] block">Entry</span>
                        <span className="text-[#4A9EFF] font-semibold">
                          {sig.tier === "PRO" ? "Pro Only" : sig.entry}
                        </span>
                      </div>
                      <div>
                        <span className="text-[#AAB6C7] block">Stop Loss</span>
                        <span className="text-[#DC6868] font-semibold">
                          {sig.tier === "PRO" ? "Locked" : sig.sl}
                        </span>
                      </div>
                      <div>
                        <span className="text-[#AAB6C7] block">TP1 ({sig.timeframe})</span>
                        <span className="text-[#16A36A] font-semibold">
                          {sig.tier === "PRO" ? "Locked" : sig.tp1}
                        </span>
                      </div>
                    </div>
                  </GlassCard>
                ))}
                <p className="text-[11px] text-center text-[#AAB6C7]/70">
                  Illustrative sample preview — not live market data
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── 2. SAMPLE SIGNAL SETUP GRAPHIC ───────────────────────── */}
      <section className="py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-5 space-y-5">
              <span className="text-xs font-semibold uppercase tracking-widest text-[#4A9EFF]">
                Deterministic Chart Engine
              </span>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#F4F6FA]">
                Every setup visualized with exact risk zones
              </h2>
              <p className="text-sm sm:text-base text-[#AAB6C7] leading-relaxed">
                Each signal generates a clean setup illustration directly from the
                analyst&apos;s entry zone, stop-loss, and take-profit targets—with
                calculated risk-to-reward ratios and PNG export.
              </p>
              <div className="space-y-3 pt-2">
                <div className="glass-l1 rounded-xl p-3.5 flex items-center justify-between text-sm">
                  <span className="text-[#AAB6C7]">Entry Zone (LIMIT)</span>
                  <span className="font-mono tabular-nums font-semibold text-[#4A9EFF]">
                    1.0850 – 1.0870
                  </span>
                </div>
                <div className="glass-l1 rounded-xl p-3.5 flex items-center justify-between text-sm">
                  <span className="text-[#AAB6C7]">Stop Loss</span>
                  <span className="font-mono tabular-nums font-semibold text-[#DC6868]">
                    1.0800
                  </span>
                </div>
                <div className="glass-l1 rounded-xl p-3.5 flex items-center justify-between text-sm">
                  <span className="text-[#AAB6C7]">Targets (TP1 / TP2 / TP3)</span>
                  <span className="font-mono tabular-nums font-semibold text-[#16A36A]">
                    1.0920 · 1.0970 · 1.1020
                  </span>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7">
              <SignalSetupChart input={SAMPLE_CHART_INPUT} />
            </div>
          </div>
        </div>
      </section>

      {/* ── 3. SUPPORTED MARKETS ─────────────────────────────────── */}
      <section className="py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-12 space-y-3">
            <span className="text-xs font-semibold uppercase tracking-widest text-[#7B6EF6]">
              Multi-Asset Coverage
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#F4F6FA]">
              Three core markets. One unified interface.
            </h2>
            <p className="text-sm sm:text-base text-[#AAB6C7]">
              Follow structured setups across currency pairs, digital assets, and
              major global equities.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {MARKETS.map((m) => (
              <GlassCard key={m.code} level={2} hover className="p-6 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <MarketBadge market={m.code} />
                    <SignalStatusBadge status="ACTIVE" />
                  </div>
                  <h3 className="text-xl font-bold text-[#F4F6FA] mb-1">
                    {m.title}
                  </h3>
                  <p className="text-xs font-medium text-[#D6B46A] mb-3">
                    {m.subtitle}
                  </p>
                  <p className="text-sm text-[#AAB6C7] leading-relaxed mb-5">
                    {m.description}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2 pt-3 border-t border-white/8">
                  {m.pairs.map((pair) => (
                    <span
                      key={pair}
                      className="text-xs font-mono tabular-nums px-2.5 py-1 rounded-lg bg-white/5 text-[#F4F6FA]"
                    >
                      {pair}
                    </span>
                  ))}
                </div>
              </GlassCard>
            ))}
          </div>
        </div>
      </section>

      {/* ── 4. HOW SIGNALS WORK ──────────────────────────────────── */}
      <section className="py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-12 space-y-3">
            <span className="text-xs font-semibold uppercase tracking-widest text-[#22D3EE]">
              Workflow
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#F4F6FA]">
              Built for clarity, not hype
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {HOW_STEPS.map((s) => (
              <GlassCard key={s.step} level={1} className="p-6 space-y-3">
                <span className="inline-block text-2xl font-bold text-gradient-blue-violet tabular-nums">
                  {s.step}
                </span>
                <h3 className="text-lg font-semibold text-[#F4F6FA]">
                  {s.title}
                </h3>
                <p className="text-sm text-[#AAB6C7] leading-relaxed">
                  {s.description}
                </p>
              </GlassCard>
            ))}
          </div>
        </div>
      </section>

      {/* ── 5. FREE VS PRO COMPARISON ────────────────────────────── */}
      <section className="py-16">
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-12 space-y-3">
            <span className="text-xs font-semibold uppercase tracking-widest text-[#D6B46A]">
              Membership
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#F4F6FA]">
              Start Free. Upgrade when you need Pro.
            </h2>
            <p className="text-sm sm:text-base text-[#AAB6C7]">
              Transparent NGN pricing with Paystack. No hidden fees or forced
              auto-renewals.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Free */}
            <GlassCard level={1} className="p-7 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-xl font-bold text-[#F4F6FA]">Free</h3>
                  <AccessBadge tier="FREE" />
                </div>
                <p className="text-3xl font-bold text-[#F4F6FA] tabular-nums mb-2">
                  ₦0
                  <span className="text-sm font-normal text-[#AAB6C7]"> / forever</span>
                </p>
                <p className="text-sm text-[#AAB6C7] mb-6">
                  Explore Tradelyx with curated Free signals and setup illustrations.
                </p>
                <ul className="space-y-3 text-sm text-[#F4F6FA] mb-8">
                  <li className="flex items-center gap-2.5">
                    <span className="text-[#16A36A]">✓</span> Free Forex, Crypto &amp; Stock signals
                  </li>
                  <li className="flex items-center gap-2.5">
                    <span className="text-[#16A36A]">✓</span> Setup chart illustrations &amp; PNG export
                  </li>
                  <li className="flex items-center gap-2.5">
                    <span className="text-[#16A36A]">✓</span> Standard notifications &amp; history
                  </li>
                </ul>
              </div>
              <Link
                href="/register"
                className="glass-btn glass-btn-secondary w-full py-3 rounded-xl text-sm"
              >
                Create Free Account
              </Link>
            </GlassCard>

            {/* Pro */}
            <GlassCard
              level={2}
              className="p-7 flex flex-col justify-between border-[rgba(214,180,106,0.35)]"
            >
              <div>
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-xl font-bold text-[#F4F6FA]">Pro</h3>
                  <AccessBadge tier="PRO" />
                </div>
                <p className="text-3xl font-bold text-gradient-gold tabular-nums mb-2">
                  ₦15,000
                  <span className="text-sm font-normal text-[#AAB6C7]"> / 30 days</span>
                </p>
                <p className="text-sm text-[#AAB6C7] mb-6">
                  Full access to all Pro setups, priority alerts, and extended history.
                </p>
                <ul className="space-y-3 text-sm text-[#F4F6FA] mb-8">
                  <li className="flex items-center gap-2.5">
                    <span className="text-[#D6B46A]">★</span> Everything in Free
                  </li>
                  <li className="flex items-center gap-2.5">
                    <span className="text-[#D6B46A]">★</span> Full Pro signals across all 3 markets
                  </li>
                  <li className="flex items-center gap-2.5">
                    <span className="text-[#D6B46A]">★</span> Extended 30-day signal history
                  </li>
                  <li className="flex items-center gap-2.5">
                    <span className="text-[#D6B46A]">★</span> Priority signal &amp; revision alerts
                  </li>
                </ul>
              </div>
              <Link
                href="/pricing"
                className="glass-btn glass-btn-gold w-full py-3 rounded-xl text-sm"
              >
                View Pro Plan Details
              </Link>
            </GlassCard>
          </div>
        </div>
      </section>

      {/* ── 6. PLATFORM BENEFITS ─────────────────────────────────── */}
      <section className="py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {BENEFITS.map((b) => (
              <GlassCard key={b.title} level={1} className="p-5 space-y-2">
                <h3 className="text-base font-semibold text-[#F4F6FA]">
                  {b.title}
                </h3>
                <p className="text-sm text-[#AAB6C7] leading-relaxed">
                  {b.description}
                </p>
              </GlassCard>
            ))}
          </div>
        </div>
      </section>

      {/* ── 7. FAQ PREVIEW ───────────────────────────────────────── */}
      <section className="py-16">
        <div className="mx-auto max-w-4xl px-4 sm:px-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <span className="text-xs font-semibold uppercase tracking-widest text-[#4A9EFF]">
                Questions
              </span>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#F4F6FA] mt-1">
                Frequently asked
              </h2>
            </div>
            <Link
              href="/faq"
              className="text-sm text-[#4A9EFF] hover:text-[#7B6EF6] transition-colors"
            >
              View all FAQs →
            </Link>
          </div>

          <div className="space-y-4">
            {HOME_FAQS.map((item) => (
              <GlassCard key={item.q} level={1} className="p-5">
                <h3 className="text-base font-semibold text-[#F4F6FA] mb-2">
                  {item.q}
                </h3>
                <p className="text-sm text-[#AAB6C7] leading-relaxed">
                  {item.a}
                </p>
              </GlassCard>
            ))}
          </div>
        </div>
      </section>

      {/* ── 8. FINAL CTA ─────────────────────────────────────────── */}
      <section className="py-16">
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <GlassCard
            level={2}
            className="p-8 sm:p-12 text-center relative overflow-hidden"
          >
            <div className="flex justify-center mb-6">
              <SiriOrb size={84} intensity={0.7} animated />
            </div>
            <h2 className="text-2xl sm:text-4xl font-bold text-[#F4F6FA] mb-3">
              Ready for clearer market setups?
            </h2>
            <p className="text-sm sm:text-base text-[#AAB6C7] max-w-xl mx-auto mb-7">
              Join Tradelyx for free today and inspect structured Forex, Crypto,
              and Stock setups with full transparency.
            </p>
            <div className="flex flex-col sm:flex-row justify-center gap-4">
              <Link
                href="/register"
                className="glass-btn glass-btn-primary px-8 py-3.5 text-sm sm:text-base rounded-2xl"
              >
                Create free account
              </Link>
              <Link
                href="/pricing"
                className="glass-btn glass-btn-secondary px-8 py-3.5 text-sm sm:text-base rounded-2xl"
              >
                Compare Free &amp; Pro
              </Link>
            </div>
          </GlassCard>
        </div>
      </section>
    </div>
  );
}
