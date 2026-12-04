import React from "react";
import { notFound } from "next/navigation";
import { requireAdmin, hasPermission } from "@/lib/auth/session";
import { prisma } from "@/lib/db/client";
import { SignalForm } from "@/components/admin/SignalForm";

export default async function EditSignalPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireAdmin();
  const { id } = await params;
  const existing = await prisma.signal.findUnique({ where: { id }, select: { authorId: true, status: true } });
  if (!existing || !["DRAFT", "RETURNED_FOR_CORRECTION", "ACTIVE"].includes(existing.status)) notFound();
  const canEditAny = await hasPermission(user.id, "signals.edit_any");
  const canReview = await hasPermission(user.id, "signals.review");
  const canEdit = existing.status === "ACTIVE"
    ? canEditAny && canReview
    : canEditAny || (existing.authorId === user.id && await hasPermission(user.id, "signals.edit_own"));
  if (!canEdit) notFound();

  const signal = await prisma.signal.findUnique({
    where: { id },
    include: { targets: { orderBy: { level: "asc" } } },
  });
  if (!signal) notFound();

  const [markets, instruments] = await Promise.all([
    prisma.market.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: "asc" },
      select: { id: true, code: true, name: true },
    }),
    prisma.instrument.findMany({
      where: { OR: [{ isActive: true }, { id: signal.instrumentId }] },
      orderBy: { sortOrder: "asc" },
      include: { market: { select: { code: true } } },
    }),
  ]);

  const tp1 = signal.targets.find((t) => t.level === 1)?.price.toString() ?? "";
  const tp2 = signal.targets.find((t) => t.level === 2)?.price.toString() ?? "";
  const tp3 = signal.targets.find((t) => t.level === 3)?.price.toString() ?? "";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-[#F4F6FA]">
          Edit Signal
        </h1>
        <p className="text-sm text-[#AAB6C7] mt-1">
          Saving creates an immutable revision snapshot and updates the setup chart. Published setups can only be changed by a reviewer or Super Admin, with a recorded reason.
        </p>
      </div>

      <SignalForm
        mode="edit"
        signalId={signal.id}
        requireChangeNote={signal.status === "ACTIVE"}
        markets={markets}
        instruments={instruments.map((i) => ({
          id: i.id,
          symbol: i.symbol,
          name: i.name,
          pipDecimal: i.pipDecimal,
          marketId: i.marketId,
          marketCode: i.market.code,
        }))}
        initial={{
          marketId: signal.marketId,
          instrumentId: signal.instrumentId,
          direction: signal.direction,
          accessTier: signal.accessTier,
          entryType: signal.entryType,
          entryPrice: signal.entryPrice.toString(),
          entryPriceHigh: signal.entryPriceHigh?.toString() ?? "",
          stopLoss: signal.stopLoss.toString(),
          tp1,
          tp2,
          tp3,
          timeframe: signal.timeframe,
          analysis: signal.analysis ?? "",
          reason: signal.reason ?? "",
          isBacktested: signal.isBacktested,
          overrideReason: signal.overrideReason ?? "",
        }}
      />
    </div>
  );
}
