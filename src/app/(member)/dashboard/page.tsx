import Link from "next/link";
import { requireAuth } from "@/lib/auth/session";
import { hasProAccess } from "@/lib/auth/entitlement";
import { prisma } from "@/lib/db/client";
import { getSignalsForUser } from "@/lib/signals/queries";
import { EmptyState } from "@/components/ui/States";
import { SignalCard } from "@/components/signals/SignalCard";
import { NavIcon, type NavIconName } from "@/components/ui/NavIcon";
import { EducationalRiskNote } from "@/components/ui/EducationalRiskNote";

export default async function DashboardPage() {
  const user = await requireAuth();
  const [isPro, activeCount, completedCount, recentSignals] = await Promise.all([
    hasProAccess(user.id),
    prisma.signal.count({ where: { status: "ACTIVE" } }),
    prisma.signal.count({ where: { status: { in: ["TP1_HIT", "TP2_HIT", "TP3_HIT", "SL_HIT", "CLOSED_MANUAL", "COMPLETED"] } } }),
    getSignalsForUser({ userId: user.id, status: "ACTIVE", limit: 6 }),
  ]);
  const firstName = user.name?.trim().split(/\s+/)[0] || "Trader";

  return (
    <div className="space-y-5 sm:space-y-7">
      <section className="border-b border-white/10 pb-4 sm:pb-5" aria-labelledby="dashboard-title">
        <div className="flex min-w-0 items-center gap-2.5">
          <h1 id="dashboard-title" className="whitespace-nowrap text-lg font-bold tracking-tight text-[#F4F6FA] sm:text-2xl">
            Welcome back, {firstName}
          </h1>
        </div>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
          <p className="max-w-2xl text-sm text-[#AAB6C7]">
            Live market setups &amp; active levels
          </p>
          {!isPro && (
            <Link href="/subscription" className="inline-flex min-h-10 shrink-0 items-center gap-2 rounded-xl bg-[#D6B46A] px-3.5 py-2 text-xs font-bold text-[#111214] transition-colors hover:bg-[#E5C77F]">
              Unlock Pro <span aria-hidden="true">→</span>
            </Link>
          )}
        </div>
      </section>

      <EducationalRiskNote />

      <section aria-label="Signal overview" className="grid grid-cols-3 divide-x divide-white/10 rounded-2xl border border-white/10 bg-[#111216] px-1 py-3 sm:px-4">
        <div className="pr-1 sm:pr-4">
          <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[#AAB6C7]">
            <NavIcon name="trend-up" className="size-3.5 text-[#45C486]" /> Active
          </p>
          <p className="mt-1 text-xl font-bold tabular-nums text-[#F4F6FA] sm:text-2xl">{activeCount}</p>
        </div>
        <div className="px-1 sm:px-4">
          <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[#AAB6C7]"><NavIcon name="check-circle" className="size-3.5 shrink-0 text-[#AAB6C7]" /> Completed</p>
          <p className="mt-1 text-xl font-bold tabular-nums text-[#F4F6FA] sm:text-2xl">{completedCount}</p>
        </div>
        <div className="pl-1 sm:pl-4">
          <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[#AAB6C7]"><NavIcon name={isPro ? "crown" : "shield"} className={`size-3.5 shrink-0 ${isPro ? "text-[#D4A853]" : "text-[#AAB6C7]"}`} /> Your access</p>
          <p className={`mt-1 text-xl font-bold sm:text-2xl ${isPro ? "text-[#D4A853]" : "text-[#F4F6FA]"}`}>{isPro ? "Pro" : "Free"}</p>
        </div>
      </section>

      <nav aria-label="Browse signal markets" className="flex items-center gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <span className="mr-1 shrink-0 text-xs font-semibold uppercase tracking-wide text-[#AAB6C7]">Markets</span>
        {([
          ["All", "/signals", "layers", true],
          ["Forex", "/signals?market=FOREX", "globe", false],
          ["Crypto", "/signals?market=CRYPTO", "coins", false],
          ["Stocks", "/signals?market=STOCKS", "chart", false],
        ] as const).map(([label, href, icon, active]) => (
          <Link key={href} href={href} aria-current={active ? "page" : undefined} className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${active ? "border-white/20 bg-white/10 text-white" : "border-white/10 text-[#C7CFD1] hover:border-white/25 hover:bg-white/[0.04] hover:text-white"}`}>
            <NavIcon name={icon as NavIconName} className="size-3.5" />
            {label}
          </Link>
        ))}
      </nav>

      <section aria-labelledby="latest-signals-title">
        <div className="mb-2.5 flex items-end justify-between gap-3">
          <div>
            <h2 id="latest-signals-title" className="text-base font-semibold text-[#F4F6FA] sm:text-lg">Latest setups</h2>
            <p className="mt-0.5 text-xs text-[#AAB6C7]">A quick view of active opportunities</p>
          </div>
          <Link href="/signals" className="shrink-0 text-xs font-semibold text-[#8FC7B8] hover:text-white">All signals <span aria-hidden="true">→</span></Link>
        </div>

        {recentSignals.length === 0 ? (
          <EmptyState
            title="No active signals right now"
            description="New analyst-reviewed setups will appear here when they are published."
          />
        ) : (
          <div className="space-y-3">
            {recentSignals.map((signal) => <SignalCard key={signal.id} signal={signal} />)}
          </div>
        )}
      </section>

      <p className="border-t border-white/10 pt-3 text-xs leading-relaxed text-[#AAB6C7]/80">Signals are educational market information, not financial advice. Always manage your own risk.</p>
    </div>
  );
}
