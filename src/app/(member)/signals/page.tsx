import React from "react";
import Link from "next/link";
import { requireAuth } from "@/lib/auth/session";
import { getSignalsForUser } from "@/lib/signals/queries";
import { SignalCard } from "@/components/signals/SignalCard";
import { EmptyState } from "@/components/ui/States";
import { NavIcon } from "@/components/ui/NavIcon";
import { EducationalRiskNote } from "@/components/ui/EducationalRiskNote";
import { StarterGuideLink } from "@/components/dashboard/StarterGuideLink";

interface SignalsPageProps {
  searchParams: Promise<{ market?: string; status?: string }>;
}

const MARKETS = [
  { key: "", label: "All Markets", icon: "layers" as const },
  { key: "FOREX", label: "Forex", icon: "globe" as const },
  { key: "CRYPTO", label: "Crypto", icon: "coins" as const },
  { key: "STOCKS", label: "Stocks", icon: "chart" as const },
];

const STATUSES = [
  { key: "ACTIVE", label: "Active" },
  { key: "CLOSED", label: "Closed" },
  { key: "CANCELLED", label: "Cancelled" },
];

export default async function SignalsPage({ searchParams }: SignalsPageProps) {
  const user = await requireAuth();
  const params = await searchParams;
  const market = params.market ?? "";
  const status = params.status ?? "ACTIVE";

  const signals = await getSignalsForUser({
    userId: user.id,
    market: market || undefined,
    status,
    limit: 50,
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-[#F4F6FA]">Signals</h1>
        <p className="text-sm text-[#AAB6C7] mt-1">
          Curated Forex, Cryptocurrency, and Stock setups. Tap “Show live chart” on any signal to expand its TradingView candles, or open full details.
        </p>
      </div>
      <EducationalRiskNote />
      <div className="flex justify-end"><StarterGuideLink /></div>

      {/* Filters */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex max-w-full gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {MARKETS.map((m) => {
            const active = market === m.key;
            const href = `/signals?${new URLSearchParams({
              ...(m.key ? { market: m.key } : {}),
              status,
            }).toString()}`;
            return (
              <Link
                key={m.label}
                href={href}
                aria-current={active ? "page" : undefined}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-medium transition-colors ${
                  active
                    ? "border-white/20 bg-white/10 text-[#F4F6FA]"
                    : "border-white/10 bg-[#111216] text-[#AAB6C7] hover:border-white/20 hover:text-[#F4F6FA]"
                }`}
              >
                <NavIcon name={m.icon} className="size-4" />
                {m.label}
              </Link>
            );
          })}
        </div>

        <div className="flex gap-2">
          {STATUSES.map((s) => {
            const active = status === s.key;
            const href = `/signals?${new URLSearchParams({
              ...(market ? { market } : {}),
              status: s.key,
            }).toString()}`;
            return (
              <Link
                key={s.key}
                href={href}
                className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-colors ${
                  active
                    ? "bg-white/15 text-[#F4F6FA]"
                    : "text-[#AAB6C7] hover:text-[#F4F6FA] hover:bg-white/5"
                }`}
              >
                {s.label}
              </Link>
            );
          })}
        </div>
      </div>

      {/* Feed */}
      {signals.length === 0 ? (
        <div className="glass-l1 rounded-2xl">
          <EmptyState
            icon={<NavIcon name="signals" className="size-8 text-[#8FC7B8]" />}
            title={status === "ACTIVE" && market ? `No active ${market.toLowerCase()} signals right now` : "No signals match this filter"}
            description="Try switching markets or viewing completed setups."
          />
        </div>
      ) : (
        <div className="space-y-3">
          {signals.map((sig) => (
            <SignalCard key={sig.id} signal={sig} />
          ))}
        </div>
      )}
    </div>
  );
}
