import Link from "next/link";
import { GlassCard } from "@/components/ui/GlassCard";
import { BreadcrumbStructuredData } from "@/components/seo/StructuredData";
import { createSeoMetadata } from "@/lib/seo/site";

export const metadata = createSeoMetadata(
  "Trading Signals Website for Forex, Crypto & Stocks",
  "Compare structured Forex, cryptocurrency and stock trading signals on TRADElyx. Review entry, stop and target levels, publication updates, access options and risk information.",
  "/trading-signals",
);

const providerChecks = [
  {
    title: "Defined setup levels",
    body: "A useful setup should identify its market, instrument, direction, timeframe, entry area, invalidation or stop level, and planned targets. Check that these details are clear before deciding whether the analysis is relevant to you.",
  },
  {
    title: "Visible updates and outcomes",
    body: "Look for publication times, material changes, cancellations, wins and losses in the historical record. A performance summary is meaningful only when its calculation method and included trades are clear.",
  },
  {
    title: "Access and payment terms",
    body: "Understand which information is available without payment, what a paid plan adds, how long access lasts, and whether a charge renews automatically. TRADElyx Pro is sold as a one-time payment for a stated access period.",
  },
];

export default function TradingSignalsPage() {
  return (
    <div className="mx-auto max-w-5xl space-y-10 px-4 py-12 sm:px-6 sm:py-16">
      <BreadcrumbStructuredData items={[
        { name: "Home", path: "/" },
        { name: "Trading Signals", path: "/trading-signals" },
      ]} />

      <header className="max-w-3xl space-y-4">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#D6B46A]">Trading research platform</p>
        <h1 className="text-3xl font-bold leading-tight text-[#F4F6FA] sm:text-5xl">
          Looking for a trading signals website?
        </h1>
        <p className="text-base leading-relaxed text-[#AAB6C7] sm:text-lg">
          TRADElyx publishes structured Forex, cryptocurrency and stock market setups in one place. Each published setup
          is presented with its direction, timeframe and price levels so readers can review the idea and its context
          before making their own decisions.
        </p>
        <div className="flex flex-wrap gap-3 pt-1">
          <Link href="/register" className="glass-btn glass-btn-primary rounded-xl px-5 py-3 text-sm">Explore free access</Link>
          <Link href="/markets" className="glass-btn glass-btn-secondary rounded-xl px-5 py-3 text-sm">Browse market guides</Link>
        </div>
      </header>

      <section className="grid gap-4 md:grid-cols-3" aria-label="What to look for in a trading signals service">
        {providerChecks.map((item, index) => (
          <GlassCard key={item.title} level={1} className="space-y-3 p-5">
            <span className="inline-flex size-8 items-center justify-center rounded-xl border border-[#D6B46A]/20 bg-[#D6B46A]/[0.08] text-sm font-semibold text-[#D6B46A]">0{index + 1}</span>
            <h2 className="text-lg font-semibold text-[#F4F6FA]">{item.title}</h2>
            <p className="text-sm leading-relaxed text-[#AAB6C7]">{item.body}</p>
          </GlassCard>
        ))}
      </section>

      <section className="space-y-4">
        <h2 className="text-2xl font-semibold text-[#F4F6FA]">Markets covered by TRADElyx</h2>
        <p className="max-w-3xl text-sm leading-relaxed text-[#AAB6C7]">
          Market behavior and trading hours differ. Forex pairs can respond to economic releases and currency liquidity;
          digital assets trade across venues and can be highly volatile; listed stocks are affected by company news,
          earnings, exchange hours and overnight gaps. Review each market on its own terms.
        </p>
        <div className="grid gap-3 sm:grid-cols-3">
          {[
            { name: "Forex signals", href: "/markets/forex", text: "Currency-pair setups and session context." },
            { name: "Crypto signals", href: "/markets/crypto", text: "Digital-asset pairs, volatility and venue context." },
            { name: "Stock analysis", href: "/markets/stocks", text: "Equity setups with exchange and event considerations." },
          ].map((market) => (
            <Link key={market.href} href={market.href} className="rounded-2xl border border-white/10 bg-white/[0.025] p-4 transition-colors hover:border-white/20 hover:bg-white/[0.05]">
              <h3 className="font-semibold text-[#F4F6FA]">{market.name}</h3>
              <p className="mt-1 text-sm leading-relaxed text-[#AAB6C7]">{market.text}</p>
              <span className="mt-3 inline-block text-sm font-medium text-[#D6B46A]">Read market guide <span aria-hidden="true">→</span></span>
            </Link>
          ))}
        </div>
      </section>

      <GlassCard level={2} className="space-y-4 p-5 sm:p-7">
        <h2 className="text-2xl font-semibold text-[#F4F6FA]">How to review a signal</h2>
        <p className="text-sm leading-relaxed text-[#AAB6C7]">
          Start with the instrument and timeframe. Compare the entry area with the stop level to understand where the
          setup is invalidated, then review the stated targets and any subsequent revisions. Prices can move before an
          order is placed, and spreads, slippage, leverage, liquidity and venue differences can change an individual
          result. A signal is research information, not an instruction to trade.
        </p>
        <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
          <Link className="text-[#D6B46A] hover:text-[#F4F6FA]" href="/how-it-works">How TRADElyx works</Link>
          <Link className="text-[#D6B46A] hover:text-[#F4F6FA]" href="/performance">Performance records</Link>
          <Link className="text-[#D6B46A] hover:text-[#F4F6FA]" href="/risk-management">Risk management guide</Link>
          <Link className="text-[#D6B46A] hover:text-[#F4F6FA]" href="/pricing">Free and Pro pricing</Link>
        </div>
      </GlassCard>

      <p className="border-t border-white/10 pt-5 text-xs leading-relaxed text-[#AAB6C7]">
        Trading Forex, cryptocurrency and stocks involves risk, including possible loss of capital. TRADElyx provides
        informational and educational market analysis, not financial advice. Past results do not predict future outcomes.
      </p>
    </div>
  );
}
