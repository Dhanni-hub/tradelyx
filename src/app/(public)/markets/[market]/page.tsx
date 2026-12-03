import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { GlassCard } from "@/components/ui/GlassCard";
import { MarketBadge } from "@/components/ui/Badges";
import { BreadcrumbStructuredData } from "@/components/seo/StructuredData";
import { createSeoMetadata } from "@/lib/seo/site";
import type { Market } from "@/types";

const marketPages = {
  forex: {
    name: "Forex",
    code: "FOREX" as Market,
    title: "Forex Trading Signals & Market Analysis",
    description: "Explore structured Forex pair analysis from TRADElyx, with defined entry zones, stop levels, targets, and transparent signal history.",
    intro: "Foreign exchange prices compare one currency with another. TRADElyx Forex setups identify a pair, direction, entry area, invalidation level, and staged targets so the structure can be reviewed before any independent trading decision.",
    context: "Currency prices can react to economic releases, central-bank decisions, liquidity conditions, and activity across global trading sessions. Gaps and fast moves can cause execution to differ from an indicated level.",
    review: ["Check which currency is base and which is quote before interpreting a pair.", "Review the entry range, stop level, timeframe, and any recorded updates together.", "Account for spreads, slippage, leverage, and scheduled economic events."],
    instruments: "Examples of commonly followed pairs include EURUSD, GBPUSD, USDJPY, and GBPJPY. Coverage varies with the setups analysts publish; this page does not promise a signal for every instrument.",
  },
  crypto: {
    name: "Cryptocurrency",
    code: "CRYPTO" as Market,
    title: "Cryptocurrency Trading Signals & Analysis",
    description: "Read TRADElyx cryptocurrency market analysis and learn how signal entries, invalidation levels, targets, and updates are presented.",
    intro: "Cryptocurrency markets trade across many venues and may remain active around the clock. A TRADElyx crypto setup records its instrument, direction, timeframe, entry area, stop level, and targets for review in that market context.",
    context: "Digital-asset prices may move sharply during weekends, liquidity changes, exchange-specific events, or market-wide repricing. Prices and execution can differ between exchanges, and digital assets carry substantial volatility and custody risks.",
    review: ["Confirm the exact trading pair and venue used for your own execution.", "Check the stop level and position exposure before acting on a volatile move.", "Treat setup illustrations as level diagrams, not live exchange price feeds."],
    instruments: "Coverage may include liquid pairs such as BTCUSDT, ETHUSDT, SOLUSDT, and BNBUSDT. Availability depends on signals actually published by the analyst team.",
  },
  stocks: {
    name: "Stocks",
    code: "STOCKS" as Market,
    title: "Stock Market Analysis & Trading Setups",
    description: "Explore TRADElyx stock market setups with defined levels, timeframes, analyst notes for Pro members, and recorded outcomes.",
    intro: "A stock setup describes a listed equity, direction, timeframe, entry area, stop level, and one or more targets. TRADElyx keeps the published levels and subsequent updates available for review.",
    context: "Equity prices can respond to company announcements, earnings, market hours, liquidity, and broader index moves. Trading halts, overnight gaps, corporate actions, and execution costs can affect results.",
    review: ["Verify the ticker, exchange, and whether your broker supports the instrument.", "Check earnings dates, market hours, and overnight gap exposure.", "Review the stop and targets against your own account size and risk limits."],
    instruments: "Examples may include AAPL, MSFT, NVDA, and TSLA. This list describes possible coverage, not a current recommendation or promise of a published setup.",
  },
} satisfies Record<string, {
  name: string;
  code: Market;
  title: string;
  description: string;
  intro: string;
  context: string;
  review: string[];
  instruments: string;
}>;

type MarketSlug = keyof typeof marketPages;

export function generateStaticParams() {
  return Object.keys(marketPages).map((market) => ({ market }));
}

export async function generateMetadata({ params }: { params: Promise<{ market: string }> }): Promise<Metadata> {
  const { market } = await params;
  const page = marketPages[market as MarketSlug];
  if (!page) return { title: "Market not found", robots: { index: false, follow: false } };
  return createSeoMetadata(page.title, page.description, `/markets/${market}`);
}

export default async function MarketLandingPage({ params }: { params: Promise<{ market: string }> }) {
  const { market } = await params;
  const page = marketPages[market as MarketSlug];
  if (!page) notFound();

  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 py-12 sm:px-6 sm:py-16">
      <BreadcrumbStructuredData items={[{ name: "Home", path: "/" }, { name: "Markets", path: "/markets" }, { name: page.name, path: `/markets/${market}` }]} />
      <header className="max-w-3xl space-y-4">
        <MarketBadge market={page.code} />
        <h1 className="text-3xl font-bold leading-tight text-[#F4F6FA] sm:text-5xl">{page.title}</h1>
        <p className="text-base leading-relaxed text-[#AAB6C7] sm:text-lg">{page.intro}</p>
      </header>

      <section className="grid gap-4 md:grid-cols-2" aria-label={`${page.name} market information`}>
        <GlassCard level={1} className="space-y-3 p-5 sm:p-6">
          <h2 className="text-lg font-semibold text-[#F4F6FA]">Market context</h2>
          <p className="text-sm leading-relaxed text-[#AAB6C7]">{page.context}</p>
        </GlassCard>
        <GlassCard level={1} className="space-y-3 p-5 sm:p-6">
          <h2 className="text-lg font-semibold text-[#F4F6FA]">Instruments and coverage</h2>
          <p className="text-sm leading-relaxed text-[#AAB6C7]">{page.instruments}</p>
          <p className="text-xs leading-relaxed text-[#AAB6C7]">Only signals actually published appear in the signal history; examples on this page are not live prices.</p>
        </GlassCard>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-semibold text-[#F4F6FA]">What to review in a {page.name} setup</h2>
        <ul className="grid gap-3 sm:grid-cols-3">
          {page.review.map((item, index) => (
            <li key={item} className="rounded-2xl border border-white/10 bg-white/[0.035] p-4">
              <span className="text-xs font-semibold text-[#D6B46A]">0{index + 1}</span>
              <p className="mt-2 text-sm leading-relaxed text-[#D0D5DB]">{item}</p>
            </li>
          ))}
        </ul>
      </section>

      <GlassCard level={2} className="flex flex-col justify-between gap-5 p-5 sm:flex-row sm:items-center sm:p-6">
        <div>
          <h2 className="text-lg font-semibold text-[#F4F6FA]">Explore the TRADElyx process</h2>
          <p className="mt-1 text-sm text-[#AAB6C7]">Review how signals are published and how recorded outcomes are calculated.</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link href="/how-it-works" className="glass-btn glass-btn-secondary rounded-xl px-4 py-2.5 text-sm">How it works</Link>
          <Link href="/performance" className="glass-btn glass-btn-primary rounded-xl px-4 py-2.5 text-sm">View performance</Link>
        </div>
      </GlassCard>

      <p className="text-xs leading-relaxed text-[#AAB6C7]">Educational market analysis, not financial advice. Trading Forex, cryptocurrency, and stocks involves risk, including loss of capital. See the <Link href="/risk-management" className="underline underline-offset-2">risk management guide</Link> and <Link href="/risk-disclosure" className="underline underline-offset-2">full risk disclosure</Link>.</p>
    </div>
  );
}
