import React from "react";
import { requireAdminPermission } from "@/lib/auth/session";
import { prisma } from "@/lib/db/client";
import { GlassCard } from "@/components/ui/GlassCard";
import { MarketBadge } from "@/components/ui/Badges";

export default async function AdminMarketsPage() {
  await requireAdminPermission("CONTENT_MANAGE");

  const markets = await prisma.market.findMany({
    include: {
      instruments: { orderBy: { sortOrder: "asc" } },
    },
    orderBy: { sortOrder: "asc" },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-[#F4F6FA]">
          Markets &amp; Instruments
        </h1>
        <p className="text-sm text-[#AAB6C7] mt-1">
          Configured trading markets and supported symbols.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {markets.map((m) => (
          <GlassCard key={m.id} level={2} className="p-6 space-y-4">
            <div className="flex items-center justify-between">
              <MarketBadge market={m.code} />
              <span className="text-xs text-[#AAB6C7]">
                {m.instruments.length} instruments
              </span>
            </div>
            <h2 className="text-xl font-bold text-[#F4F6FA]">{m.name}</h2>
            <div className="space-y-2 pt-2 border-t border-white/8">
              {m.instruments.map((inst) => (
                <div
                  key={inst.id}
                  className="flex items-center justify-between text-xs py-1"
                >
                  <span className="font-mono font-semibold text-[#F4F6FA]">
                    {inst.symbol}
                  </span>
                  <span className="text-[#AAB6C7]">
                    {inst.name} ({inst.pipDecimal}dp)
                  </span>
                </div>
              ))}
            </div>
          </GlassCard>
        ))}
      </div>
    </div>
  );
}
