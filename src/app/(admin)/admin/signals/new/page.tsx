import React from "react";
import { requireAdminPermission } from "@/lib/auth/session";
import { prisma } from "@/lib/db/client";
import { SignalForm } from "@/components/admin/SignalForm";

export default async function NewSignalPage() {
  await requireAdminPermission("signals.create");

  const [markets, instruments] = await Promise.all([
    prisma.market.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: "asc" },
      select: { id: true, code: true, name: true },
    }),
    prisma.instrument.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: "asc" },
      include: { market: { select: { code: true } } },
    }),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-[#F4F6FA]">
          Create Signal
        </h1>
        <p className="text-sm text-[#AAB6C7] mt-1">
          Configure levels and preview the setup before saving. New signals start as private drafts; only an approved signal becomes visible to members and triggers Telegram delivery when published.
        </p>
      </div>

      <SignalForm
        mode="create"
        markets={markets}
        instruments={instruments.map((i) => ({
          id: i.id,
          symbol: i.symbol,
          name: i.name,
          pipDecimal: i.pipDecimal,
          marketId: i.marketId,
          marketCode: i.market.code,
        }))}
      />
    </div>
  );
}
