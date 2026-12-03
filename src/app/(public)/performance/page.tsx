import Link from "next/link";
import { GlassCard } from "@/components/ui/GlassCard";
import { DirectionBadge, MarketBadge, SignalStatusBadge } from "@/components/ui/Badges";
import { RiskDisclosure } from "@/components/ui/RiskDisclosure";
import type { Market } from "@/types";
import { getPerformanceStats, getPerformanceWindowStart } from "@/lib/performance/stats";
import { formatRegionalDate } from "@/lib/regions";
import { BreadcrumbStructuredData } from "@/components/seo/StructuredData";
import { createSeoMetadata } from "@/lib/seo/site";

export const dynamic = "force-dynamic";
export const metadata = createSeoMetadata("Signal Performance & Results", "Review recorded TRADElyx signal outcomes, calculation methods, market breakdowns, and historical wins and losses.", "/performance");

const PERIODS = [
  { key: "7d", label: "7d", days: 7 },
  { key: "30d", label: "30d", days: 30 },
  { key: "90d", label: "90d", days: 90 },
  { key: "all", label: "All", days: null },
] as const;
const MARKETS = [
  { key: "", label: "All markets" },
  { key: "FOREX", label: "Forex" },
  { key: "CRYPTO", label: "Crypto" },
  { key: "STOCKS", label: "Stocks" },
] as const;

function EquityCurve({ values }: { values: number[] }) {
  if (values.length < 2) return <p className="py-12 text-center text-sm text-[#AAB6C7]">The equity curve will appear as results are recorded.</p>;
  const width = 800;
  const height = 230;
  const pad = 18;
  const min = Math.min(0, ...values);
  const max = Math.max(0, ...values);
  const range = Math.max(max - min, 1);
  const points = values.map((value, index) => ({
    x: pad + (index / (values.length - 1)) * (width - pad * 2),
    y: pad + ((max - value) / range) * (height - pad * 2),
  }));
  const d = points.map((point, index) => `${index === 0 ? "M" : "L"}${point.x},${point.y}`).join(" ");
  return <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Cumulative closed signal results in R" className="h-48 w-full overflow-visible">
    <line x1={pad} x2={width - pad} y1={pad + ((max) / range) * (height - pad * 2)} y2={pad + ((max) / range) * (height - pad * 2)} stroke="rgba(255,255,255,.15)" strokeDasharray="5 5" />
    <path d={d} fill="none" stroke="#45C486" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    {points.map((point, index) => <circle key={index} cx={point.x} cy={point.y} r="3.5" fill="#45C486" />)}
  </svg>;
}

function formatR(value: number | null, signed = false) {
  if (value === null || !Number.isFinite(value)) return "—";
  return `${signed && value > 0 ? "+" : ""}${value.toFixed(2)}R`;
}

export default async function PerformancePage({ searchParams }: { searchParams: Promise<{ period?: string; market?: string; data?: string }> }) {
  const params = await searchParams;
  const period = PERIODS.find((item) => item.key === params.period)?.key ?? "all";
  const market = MARKETS.some((item) => item.key === params.market) ? (params.market ?? "") : "";
  const backtested = params.data === "backtested";
  const selectedPeriod = PERIODS.find((item) => item.key === period)!;
  const since = selectedPeriod.days === null ? undefined : getPerformanceWindowStart(selectedPeriod.days);
  const stats = await getPerformanceStats({ isBacktested: backtested, market: market ? market as Market : undefined, since });
  const { rows, total, wins, losses, winRate, averageR, averageRiskReward, totalR, maxDrawdown, curve, best, worst, monthly, byMarket } = stats;
  const filters = (nextPeriod: string, nextMarket: string, nextData: string) => `/performance?${new URLSearchParams({ period: nextPeriod, ...(nextMarket ? { market: nextMarket } : {}), ...(nextData === "backtested" ? { data: nextData } : {}) })}`;

  return <div className="mx-auto max-w-6xl space-y-6 px-4 py-10 pb-20 sm:px-6 lg:px-8">
    <BreadcrumbStructuredData items={[{ name: "Home", path: "/" }, { name: "Performance", path: "/performance" }]} />
    <header className="space-y-2">
      <p className="text-xs font-semibold uppercase tracking-widest text-[#D6B46A]">Transparent record</p>
      <h1 className="text-3xl font-bold text-[#F4F6FA] sm:text-4xl">Signal performance</h1>
      <p className="text-sm text-[#AAB6C7]">Closed setups, recorded with their wins and losses.</p>
      <p className="inline-flex rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-xs font-semibold text-[#E2E4E6]">{backtested ? "Backtested signal results · hypothetical" : "Published signal outcomes · not independently verified"}</p>
      <p className="max-w-3xl text-xs leading-relaxed text-[#AAB6C7]">Results use each signal’s stored resultR at closure, ordered by close time. Win rate counts positive R divided by resolved signals with a recorded result. Average TP1 R:R uses absolute TP1 distance divided by the initial entry-to-stop distance. These are signal outcomes, not account returns or verified executions. Drawdown is the peak-to-trough decline of cumulative recorded R in close order.</p>
    </header>

    <div className="flex flex-col gap-4">
      <nav aria-label="Performance date range" className="flex gap-2 overflow-x-auto pb-1">
        {PERIODS.map((item) => <Link key={item.key} href={filters(item.key, market, backtested ? "backtested" : "live")} aria-current={period === item.key ? "page" : undefined} className={`shrink-0 rounded-full border px-3 py-2 text-xs ${period === item.key ? "border-[#D6B46A]/60 bg-[#D6B46A]/15 text-[#F4F6FA]" : "border-white/10 text-[#AAB6C7]"}`}>{item.label}</Link>)}
      </nav>
      <nav aria-label="Performance market" className="flex gap-2 overflow-x-auto pb-1">
        {MARKETS.map((item) => <Link key={item.key || "all"} href={filters(period, item.key, backtested ? "backtested" : "live")} aria-current={market === item.key ? "page" : undefined} className={`shrink-0 rounded-full border px-3 py-2 text-xs ${market === item.key ? "border-white/20 bg-white/10 text-white" : "border-white/10 text-[#AAB6C7]"}`}>{item.label}</Link>)}
      </nav>
      <nav aria-label="Performance data type" className="flex gap-2">
        {[{ key: "live", label: "Live" }, { key: "backtested", label: "Backtested" }].map((item) => <Link key={item.key} href={filters(period, market, item.key)} aria-current={backtested === (item.key === "backtested") ? "page" : undefined} className={`rounded-full border px-3 py-2 text-xs ${backtested === (item.key === "backtested") ? "border-white/20 bg-white/10 text-white" : "border-white/10 text-[#AAB6C7]"}`}>{item.label}</Link>)}
      </nav>
    </div>

    {total < 5 && <GlassCard level={1} className="border border-white/10 p-4 text-sm text-[#AAB6C7]">
      The performance history is still growing. Results and the equity curve below use recorded closes; a broader view will be available after five closed signals.
    </GlassCard>}

    <section aria-label="Performance statistics" className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
      {[
        ["Total signals", total.toString()],
        ["Wins", wins.toString()],
        ["Losses", losses.toString()],
        ["Win rate", winRate === null ? "—" : `${winRate.toFixed(1)}%`],
        ["Average R", formatR(averageR, true)],
        ["Average TP1 R:R", averageRiskReward === null ? "—" : `1:${averageRiskReward.toFixed(2)}`],
        ["Total R", formatR(totalR, true)],
        ["Max drawdown", formatR(-maxDrawdown)],
        ["Best trade", `${best?.instrument.symbol ?? "—"} ${best ? formatR(best.r, true) : ""}`],
        ["Worst trade", `${worst?.instrument.symbol ?? "—"} ${worst ? formatR(worst.r, true) : ""}`],
      ].map(([label, value]) => <GlassCard key={label} level={1} className="min-w-0 p-4">
        <p className="text-xs text-[#AAB6C7]">{label}</p><p className="mt-2 truncate text-lg font-bold tabular-nums text-[#F4F6FA]">{value}</p>
      </GlassCard>)}
    </section>

    <RiskDisclosure compact />

    <GlassCard level={1} className="space-y-3 p-4 sm:p-5">
      <div><h2 className="text-lg font-semibold text-[#F4F6FA]">Equity curve</h2><p className="text-xs text-[#AAB6C7]">Cumulative result in R, by close date</p></div>
      <EquityCurve values={curve} />
    </GlassCard>

    <section className="grid gap-4 lg:grid-cols-2">
      <GlassCard level={1} className="p-4 sm:p-5"><h2 className="text-lg font-semibold text-[#F4F6FA]">Monthly results</h2><div className="mt-3 space-y-2">{monthly.length ? monthly.slice(-12).map((item) => <div key={item.month} className="flex items-center justify-between border-b border-white/5 py-2 text-sm"><span className="text-[#AAB6C7]">{item.month} · {item.signals} signals · {item.wins} wins</span><strong className={item.totalR >= 0 ? "text-[#45C486]" : "text-[#F07878]"}>{formatR(item.totalR, true)}</strong></div>) : <p className="text-sm text-[#AAB6C7]">Monthly results will appear as signals close.</p>}</div></GlassCard>
      <GlassCard level={1} className="p-4 sm:p-5"><h2 className="text-lg font-semibold text-[#F4F6FA]">Market breakdown</h2><div className="mt-3 space-y-2">{byMarket.length ? byMarket.map((item) => <div key={item.market} className="flex items-center justify-between border-b border-white/5 py-2 text-sm"><span className="text-[#AAB6C7]">{item.market} · {item.signals} signals · {item.wins} wins</span><strong className={item.totalR >= 0 ? "text-[#45C486]" : "text-[#F07878]"}>{formatR(item.totalR, true)}</strong></div>) : <p className="text-sm text-[#AAB6C7]">Market results will appear as signals close.</p>}</div></GlassCard>
    </section>

    <section className="space-y-3" aria-labelledby="recent-results-title">
      <div><h2 id="recent-results-title" className="text-lg font-semibold text-[#F4F6FA]">Recent closed signals</h2><p className="text-xs text-[#AAB6C7]">Wins and losses are included.</p></div>
      {rows.length === 0 ? <GlassCard level={1} className="p-8 text-center"><p className="font-semibold text-[#F4F6FA]">No closed results in this range yet</p><p className="mt-1 text-sm text-[#AAB6C7]">Try another date range or market.</p></GlassCard> : <div className="space-y-3">
        {[...rows].reverse().slice(0, 20).map((row) => <Link key={row.id} href={`/signals/${row.id}`} prefetch={false} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#111216] p-4 hover:border-white/20">
          <div className="flex min-w-0 items-center gap-2"><strong className="text-sm text-[#F4F6FA]">{row.instrument.symbol}</strong><MarketBadge market={row.market.code} /><DirectionBadge direction={row.direction} /></div>
          <div className="flex items-center gap-3"><SignalStatusBadge status={row.status} /><time dateTime={row.closedAt?.toISOString()} className="text-xs text-[#AAB6C7]">{row.closedAt ? formatRegionalDate(row.closedAt, { day: "2-digit", month: "short", year: "numeric" }) : "Date unavailable"}</time><strong className={`text-sm tabular-nums ${row.r >= 0 ? "text-[#45C486]" : "text-[#F07878]"}`}>{formatR(row.r, true)}</strong></div>
        </Link>)}
      </div>}
    </section>
  </div>;
}
