import Link from "next/link";
import { requireAuth } from "@/lib/auth/session";
import { hasProAccess } from "@/lib/auth/entitlement";
import { prisma } from "@/lib/db/client";
import { getSignalsForUser } from "@/lib/signals/queries";
import { EmptyState } from "@/components/ui/States";
import { SignalCard } from "@/components/signals/SignalCard";
import { NavIcon, type NavIconName } from "@/components/ui/NavIcon";
import { EducationalRiskNote } from "@/components/ui/EducationalRiskNote";

const marketLinks = [
  ["All", "/signals", "layers"],
  ["Forex", "/signals?market=FOREX", "globe"],
  ["Crypto", "/signals?market=CRYPTO", "coins"],
  ["Stocks", "/signals?market=STOCKS", "chart"],
] as const;

export default async function DashboardPage() {
  const user = await requireAuth();
  const [isPro, activeCount, completedCount, recentSignals] = await Promise.all([
    hasProAccess(user.id),
    prisma.signal.count({ where: { status: "ACTIVE" } }),
    prisma.signal.count({ where: { status: { in: ["TP1_HIT", "TP2_HIT", "TP3_HIT", "SL_HIT", "CLOSED_MANUAL", "COMPLETED"] } } }),
    getSignalsForUser({ userId: user.id, status: "ACTIVE", limit: 3 }),
  ]);
  const firstName = user.name?.trim().split(/\s+/)[0] || "Trader";

  return (
    <div className="space-y-6 sm:space-y-8">
      <section aria-labelledby="dashboard-title" className="overflow-hidden rounded-[1.75rem] border border-white/10 bg-[#111216] shadow-[0_18px_55px_rgba(0,0,0,0.24)]">
        <div className="flex flex-col gap-5 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-7">
          <div className="min-w-0">
            <p className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-[#929BA7]">
              <span className="size-2 rounded-full bg-[#57C889] shadow-[0_0_12px_rgba(87,200,137,0.4)]" />
              Your market desk
            </p>
            <h1 id="dashboard-title" className="text-2xl font-bold tracking-tight text-[#F4F6FA] sm:text-3xl">
              Welcome back, {firstName}
            </h1>
            <p className="mt-2 text-sm text-[#AAB6C7]">
              Live market setups &amp; active levels
            </p>
          </div>
          {!isPro && (
            <Link href="/subscription" className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 self-start rounded-xl bg-[#D6B46A] px-4 py-2.5 text-sm font-bold text-[#111214] transition-colors hover:bg-[#E5C77F] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E5C77F] sm:self-center">
              <NavIcon name="crown" className="size-4" />
              Unlock Pro
              <span aria-hidden="true">→</span>
            </Link>
          )}
        </div>

        <div className="grid grid-cols-3 border-t border-white/10 bg-black/20">
          <div className="min-w-0 px-3 py-3.5 sm:px-6 sm:py-4">
            <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[#AAB6C7]">
              <NavIcon name="trend-up" className="size-4 shrink-0 text-[#57C889]" /> Active
            </p>
            <p className="mt-1.5 text-2xl font-bold tabular-nums text-[#F4F6FA] sm:text-3xl">{activeCount}</p>
            <p className="mt-0.5 text-xs text-[#858E9A]">setups live</p>
          </div>
          <div className="min-w-0 border-x border-white/10 px-3 py-3.5 sm:px-6 sm:py-4">
            <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[#AAB6C7]">
              <NavIcon name="check-circle" className="size-4 shrink-0 text-[#AAB6C7]" /> Closed
            </p>
            <p className="mt-1.5 text-2xl font-bold tabular-nums text-[#F4F6FA] sm:text-3xl">{completedCount}</p>
            <p className="mt-0.5 text-xs text-[#858E9A]">results tracked</p>
          </div>
          <div className="min-w-0 px-3 py-3.5 sm:px-6 sm:py-4">
            <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[#AAB6C7]">
              <NavIcon name={isPro ? "crown" : "shield"} className={`size-4 shrink-0 ${isPro ? "text-[#D4A853]" : "text-[#AAB6C7]"}`} /> Access
            </p>
            <p className={`mt-1.5 text-2xl font-bold sm:text-3xl ${isPro ? "text-[#D4A853]" : "text-[#F4F6FA]"}`}>{isPro ? "Pro" : "Free"}</p>
            <p className="mt-0.5 text-xs text-[#858E9A]">your membership</p>
          </div>
        </div>
      </section>

      <EducationalRiskNote />

      <section aria-labelledby="market-filter-title" className="space-y-2">
        <h2 id="market-filter-title" className="text-xs font-bold uppercase tracking-[0.16em] text-[#929BA7]">Explore markets</h2>
        <nav aria-label="Browse signal markets" className="flex items-center gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {marketLinks.map(([label, href, icon], index) => (
            <Link key={href} href={href} aria-current={index === 0 ? "page" : undefined} className={`inline-flex min-h-10 shrink-0 items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${index === 0 ? "border-white/20 bg-[#E9ECEF] text-[#111214]" : "border-white/10 bg-[#111216] text-[#BFC6CF] hover:border-white/20 hover:bg-white/[0.06] hover:text-white"}`}>
              <NavIcon name={icon as NavIconName} className="size-4" />
              {label}
            </Link>
          ))}
        </nav>
      </section>

      <section aria-labelledby="latest-signals-title">
        <div className="mb-3 flex items-end justify-between gap-3">
          <div>
            <p className="mb-1 text-xs font-bold uppercase tracking-[0.16em] text-[#929BA7]">From the analysts</p>
            <h2 id="latest-signals-title" className="text-xl font-bold text-[#F4F6FA] sm:text-2xl">Latest setups</h2>
            <p className="mt-1 text-sm text-[#AAB6C7]">Three newest active signals, with levels at a glance.</p>
          </div>
          <Link href="/signals" className="inline-flex shrink-0 items-center gap-1 rounded-full border border-white/10 px-3 py-2 text-xs font-semibold text-[#E2E4E6] transition-colors hover:border-white/20 hover:bg-white/[0.05]">
            All signals <span aria-hidden="true">→</span>
          </Link>
        </div>

        {recentSignals.length === 0 ? (
          <EmptyState
            title="No active signals right now"
            description="New analyst-reviewed setups will appear here when they are published."
          />
        ) : (
          <div className="grid grid-cols-1 gap-3 xl:grid-cols-2 xl:gap-4">
            {recentSignals.map((signal) => <SignalCard key={signal.id} signal={signal} />)}
          </div>
        )}
      </section>

      <p className="border-t border-white/10 pt-4 text-xs leading-relaxed text-[#AAB6C7]/80">Signals are educational market information, not financial advice. Always manage your own risk.</p>
    </div>
  );
}
