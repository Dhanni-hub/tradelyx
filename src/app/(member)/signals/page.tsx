import React from "react";
import Link from "next/link";
import { requireAuth } from "@/lib/auth/session";
import { getSignalsForUser } from "@/lib/signals/queries";
import { SignalCard } from "@/components/signals/SignalCard";
import { EmptyState } from "@/components/ui/States";
import { SiriOrb } from "@/components/brand/SiriOrb";

interface SignalsPageProps {
  searchParams: Promise<{ market?: string; status?: string }>;
}

const MARKETS = [
  { key: "", label: "All Markets" },
  { key: "FOREX", label: "Forex" },
  { key: "CRYPTO", label: "Crypto" },
  { key: "STOCKS", label: "Stocks" },
];

const STATUSES = [
  { key: "ACTIVE", label: "Active" },
  { key: "COMPLETED", label: "Completed" },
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
          Curated Forex, Cryptocurrency, and Stock setups.
        </p>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex flex-wrap gap-2">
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
                className={`px-3.5 py-2 rounded-xl text-xs font-medium transition-colors ${
                  active
                    ? "bg-[rgba(74,158,255,0.2)] border border-[rgba(74,158,255,0.4)] text-[#F4F6FA]"
                    : "glass-l1 text-[#AAB6C7] hover:text-[#F4F6FA]"
                }`}
              >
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
            icon={<SiriOrb size={52} intensity={0.4} animated={false} />}
            title="No signals match this filter"
            description="Try switching markets or viewing completed setups."
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {signals.map((sig) => (
            <SignalCard key={sig.id} signal={sig} />
          ))}
        </div>
      )}
    </div>
  );
}
