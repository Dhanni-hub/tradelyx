// Tradelyx — Signal engine service (server-side only)
// Handles signal creation, immutable revisions, chart snapshots, publishing & outcomes.

import { prisma } from "@/lib/db/client";
import { generateSignalChartSvg } from "@/lib/charts/engine";
import { audit } from "@/lib/audit/log";
import type { SignalFormData } from "@/lib/signals/validation";
import type { SignalOutcome } from "@/types";
import { postSignalToTelegram } from "@/lib/telegram/signal-posts";

async function buildChartSvgForSignal(params: {
  marketCode: "FOREX" | "CRYPTO" | "STOCKS";
  instrumentSymbol: string;
  pipDecimal: number;
  direction: "BUY" | "SELL";
  entryType: "MARKET" | "LIMIT";
  entryPrice: number;
  entryPriceHigh: number | null;
  stopLoss: number;
  targets: { level: number; price: number }[];
  timeframe: string;
}) {
  return generateSignalChartSvg({
    instrument: params.instrumentSymbol,
    market: params.marketCode,
    direction: params.direction,
    entryType: params.entryType,
    entryPrice: params.entryPrice,
    entryPriceHigh: params.entryPriceHigh,
    stopLoss: params.stopLoss,
    targets: params.targets,
    timeframe: params.timeframe,
    pipDecimal: params.pipDecimal,
  });
}

export async function createSignal(
  data: SignalFormData,
  actorId: string,
  ipAddress?: string
) {
  const [market, instrument] = await Promise.all([
    prisma.market.findUnique({ where: { id: data.marketId } }),
    prisma.instrument.findUnique({ where: { id: data.instrumentId } }),
  ]);

  if (!market || !instrument) {
    throw new Error("Invalid market or instrument");
  }

  const svgData = await buildChartSvgForSignal({
    marketCode: market.code,
    instrumentSymbol: instrument.symbol,
    pipDecimal: instrument.pipDecimal,
    direction: data.direction,
    entryType: data.entryType,
    entryPrice: parseFloat(data.entryPrice),
    entryPriceHigh: data.entryPriceHigh ? parseFloat(data.entryPriceHigh) : null,
    stopLoss: parseFloat(data.stopLoss),
    targets: data.targets.map((t) => ({
      level: t.level,
      price: parseFloat(t.price),
    })),
    timeframe: data.timeframe,
  });

  const signal = await prisma.$transaction(async (tx) => {
    const created = await tx.signal.create({
      data: {
        marketId: data.marketId,
        instrumentId: data.instrumentId,
        direction: data.direction,
        accessTier: data.accessTier,
        entryType: data.entryType,
        entryPrice: data.entryPrice,
        entryPriceHigh: data.entryPriceHigh ?? null,
        stopLoss: data.stopLoss,
        timeframe: data.timeframe,
        analysis: data.analysis ?? null,
        reason: data.reason ?? null,
        isBacktested: data.isBacktested,
        overrideReason: data.overrideReason ?? null,
        status: "DRAFT",
        outcome: "UNRESOLVED",
        authorId: actorId,
        targets: {
          create: data.targets.map((t) => ({
            level: t.level,
            price: t.price,
          })),
        },
      },
      include: { targets: true },
    });

    const revision = await tx.signalRevision.create({
      data: {
        signalId: created.id,
        revisionNum: 1,
        snapshot: {
          ...created,
          entryPrice: created.entryPrice.toString(),
          entryPriceHigh: created.entryPriceHigh?.toString() ?? null,
          stopLoss: created.stopLoss.toString(),
          targets: created.targets.map((t) => ({
            level: t.level,
            price: t.price.toString(),
          })),
        },
        changeNote: "Initial draft created",
        authorId: actorId,
      },
    });

    await tx.signalChartSnapshot.create({
      data: {
        signalId: created.id,
        revisionId: revision.id,
        svgData,
      },
    });

    return created;
  });

  await audit({
    actorId,
    action: "SIGNAL_CREATED",
    entityType: "Signal",
    entityId: signal.id,
    metadata: {
      instrument: instrument.symbol,
      direction: data.direction,
      accessTier: data.accessTier,
    },
    ipAddress,
  });

  return signal;
}

export async function updateSignal(
  signalId: string,
  data: SignalFormData,
  actorId: string,
  changeNote?: string,
  ipAddress?: string
) {
  const existing = await prisma.signal.findUnique({
    where: { id: signalId },
    include: {
      market: true,
      instrument: true,
      revisions: { orderBy: { revisionNum: "desc" }, take: 1 },
    },
  });

  if (!existing) throw new Error("Signal not found");

  const [market, instrument] = await Promise.all([
    prisma.market.findUnique({ where: { id: data.marketId } }),
    prisma.instrument.findUnique({ where: { id: data.instrumentId } }),
  ]);

  if (!market || !instrument) {
    throw new Error("Invalid market or instrument");
  }

  const svgData = await buildChartSvgForSignal({
    marketCode: market.code,
    instrumentSymbol: instrument.symbol,
    pipDecimal: instrument.pipDecimal,
    direction: data.direction,
    entryType: data.entryType,
    entryPrice: parseFloat(data.entryPrice),
    entryPriceHigh: data.entryPriceHigh ? parseFloat(data.entryPriceHigh) : null,
    stopLoss: parseFloat(data.stopLoss),
    targets: data.targets.map((t) => ({
      level: t.level,
      price: parseFloat(t.price),
    })),
    timeframe: data.timeframe,
  });

  const nextRevNum = (existing.revisions[0]?.revisionNum ?? 0) + 1;

  const updated = await prisma.$transaction(async (tx) => {
    await tx.signalTarget.deleteMany({ where: { signalId } });

    const sig = await tx.signal.update({
      where: { id: signalId },
      data: {
        marketId: data.marketId,
        instrumentId: data.instrumentId,
        direction: data.direction,
        accessTier: data.accessTier,
        entryType: data.entryType,
        entryPrice: data.entryPrice,
        entryPriceHigh: data.entryPriceHigh ?? null,
        stopLoss: data.stopLoss,
        timeframe: data.timeframe,
        analysis: data.analysis ?? null,
        reason: data.reason ?? null,
        isBacktested: data.isBacktested,
        overrideReason: data.overrideReason ?? null,
        targets: {
          create: data.targets.map((t) => ({
            level: t.level,
            price: t.price,
          })),
        },
      },
      include: { targets: true },
    });

    const revision = await tx.signalRevision.create({
      data: {
        signalId: sig.id,
        revisionNum: nextRevNum,
        snapshot: {
          ...sig,
          entryPrice: sig.entryPrice.toString(),
          entryPriceHigh: sig.entryPriceHigh?.toString() ?? null,
          stopLoss: sig.stopLoss.toString(),
          targets: sig.targets.map((t) => ({
            level: t.level,
            price: t.price.toString(),
          })),
        },
        changeNote: changeNote?.trim() || "Signal levels or notes updated",
        authorId: actorId,
      },
    });

    await tx.signalChartSnapshot.create({
      data: {
        signalId: sig.id,
        revisionId: revision.id,
        svgData,
      },
    });

    return sig;
  });

  await audit({
    actorId,
    action: "SIGNAL_UPDATED",
    entityType: "Signal",
    entityId: signalId,
    metadata: { revisionNum: nextRevNum, changeNote },
    ipAddress,
  });

  return updated;
}

export async function publishSignal(
  signalId: string,
  actorId: string,
  ipAddress?: string
) {
  const signal = await prisma.signal.findUnique({
    where: { id: signalId },
    include: {
      instrument: true,
      targets: true,
      revisions: { orderBy: { revisionNum: "desc" }, take: 1 },
    },
  });

  if (!signal) throw new Error("Signal not found");
  if (signal.status !== "DRAFT") {
    throw new Error("Only DRAFT signals can be published");
  }

  const nextRevNum = (signal.revisions[0]?.revisionNum ?? 0) + 1;
  const now = new Date();

  const published = await prisma.$transaction(async (tx) => {
    const sig = await tx.signal.update({
      where: { id: signalId },
      data: {
        status: "ACTIVE",
        publishedAt: now,
      },
      include: { targets: true },
    });

    await tx.signalRevision.create({
      data: {
        signalId: sig.id,
        revisionNum: nextRevNum,
        snapshot: {
          ...sig,
          entryPrice: sig.entryPrice.toString(),
          entryPriceHigh: sig.entryPriceHigh?.toString() ?? null,
          stopLoss: sig.stopLoss.toString(),
          targets: sig.targets.map((t) => ({
            level: t.level,
            price: t.price.toString(),
          })),
        },
        changeNote: "Signal published to members",
        authorId: actorId,
      },
    });

    // Dispatch notifications to eligible users
    const eligibleUsers =
      sig.accessTier === "FREE"
        ? await tx.user.findMany({
            where: { isActive: true },
            select: { id: true },
          })
        : await tx.user.findMany({
            where: {
              isActive: true,
              OR: [
                { role: { in: ["ADMIN", "SUPER_ADMIN"] } },
                {
                  subscriptions: {
                    some: {
                      status: { in: ["ACTIVE", "COMPLIMENTARY"] },
                      expiresAt: { gt: now },
                    },
                  },
                },
              ],
            },
            select: { id: true },
          });

    if (eligibleUsers.length > 0) {
      const notif = await tx.notification.create({
        data: {
          title: `New ${sig.accessTier} Signal: ${signal.instrument.symbol} ${sig.direction}`,
          body: `${sig.entryType} setup on ${sig.timeframe} timeframe is now active.`,
          targetTier: sig.accessTier,
          signalId: sig.id,
          createdBy: actorId,
        },
      });

      await tx.notificationDelivery.createMany({
        data: eligibleUsers.map((u) => ({
          notificationId: notif.id,
          userId: u.id,
        })),
        skipDuplicates: true,
      });
    }

    return sig;
  });

  await audit({
    actorId,
    action: "SIGNAL_PUBLISHED",
    entityType: "Signal",
    entityId: signalId,
    metadata: {
      instrument: signal.instrument.symbol,
      accessTier: signal.accessTier,
    },
    ipAddress,
  });

  await postSignalToTelegram(signal.id, "PUBLISHED");

  return published;
}

export async function completeSignal(
  signalId: string,
  outcome: SignalOutcome,
  requestedExitPrice: number | null,
  actorId: string,
  ipAddress?: string
) {
  const signal = await prisma.signal.findUnique({
    where: { id: signalId },
    include: {
      targets: true,
      revisions: { orderBy: { revisionNum: "desc" }, take: 1 },
    },
  });

  if (!signal) throw new Error("Signal not found");
  if (signal.status !== "ACTIVE") {
    throw new Error("Only active signals can be closed");
  }

  const targetLevel = outcome === "TP1" ? 1 : outcome === "TP2" ? 2 : outcome === "TP3" ? 3 : null;
  const target = targetLevel === null ? null : signal.targets.find((item) => item.level === targetLevel);
  if (targetLevel !== null && !target) throw new Error(`TP${targetLevel} is not configured for this signal`);
  if (outcome === "MANUALLY_CLOSED" && (requestedExitPrice === null || !Number.isFinite(requestedExitPrice) || requestedExitPrice <= 0)) {
    throw new Error("Enter a valid exit price to close manually");
  }

  const exitPrice = target ? Number(target.price) : outcome === "STOP_LOSS" ? Number(signal.stopLoss) : outcome === "BREAKEVEN" ? Number(signal.entryPrice) : requestedExitPrice;
  const risk = Math.abs(Number(signal.entryPrice) - Number(signal.stopLoss));
  if (!exitPrice || risk <= 0) throw new Error("Signal entry and stop loss must define a non-zero risk");
  const signedMove = (exitPrice - Number(signal.entryPrice)) * (signal.direction === "BUY" ? 1 : -1);
  const resultR = Number((signedMove / risk).toFixed(4));
  const nextStatus = outcome === "TP1" ? "TP1_HIT"
    : outcome === "TP2" ? "TP2_HIT"
      : outcome === "TP3" ? "TP3_HIT"
        : outcome === "STOP_LOSS" ? "SL_HIT" : "CLOSED_MANUAL";

  const nextRevNum = (signal.revisions[0]?.revisionNum ?? 0) + 1;
  const now = new Date();

  const completed = await prisma.$transaction(async (tx) => {
    const claimed = await tx.signal.updateMany({
      where: { id: signalId, status: "ACTIVE" },
      data: {
        status: nextStatus,
        outcome,
        completedAt: now,
        closedAt: now,
        resultR: resultR.toFixed(4),
      },
    });
    if (claimed.count !== 1) throw new Error("This signal was already closed");

    if (targetLevel !== null) {
      await tx.signalTarget.updateMany({
        where: { signalId, level: { lte: targetLevel } },
        data: { hit: true, hitAt: now },
      });
    }
    const sig = await tx.signal.findUniqueOrThrow({ where: { id: signalId }, include: { targets: true } });

    await tx.signalRevision.create({
      data: {
        signalId: sig.id,
        revisionNum: nextRevNum,
        snapshot: {
          ...sig,
          entryPrice: sig.entryPrice.toString(),
          entryPriceHigh: sig.entryPriceHigh?.toString() ?? null,
          stopLoss: sig.stopLoss.toString(),
          targets: sig.targets.map((t) => ({
            level: t.level,
            price: t.price.toString(),
          })),
        },
        changeNote: `Signal closed (${outcome}) at ${exitPrice}; result ${resultR.toFixed(2)}R`,
        authorId: actorId,
      },
    });

    return sig;
  });

  await audit({
    actorId,
    action: "SIGNAL_COMPLETED",
    entityType: "Signal",
    entityId: signalId,
    metadata: { outcome, exitPrice, resultR },
    ipAddress,
  });

  await postSignalToTelegram(signalId, "CLOSED");

  return completed;
}

export async function cancelSignal(
  signalId: string,
  cancelReason: string,
  actorId: string,
  ipAddress?: string
) {
  if (!cancelReason.trim()) {
    throw new Error("Cancellation reason is required");
  }

  const signal = await prisma.signal.findUnique({
    where: { id: signalId },
    include: {
      targets: true,
      revisions: { orderBy: { revisionNum: "desc" }, take: 1 },
    },
  });

  if (!signal) throw new Error("Signal not found");
  if (signal.status === "CANCELLED") {
    throw new Error("Signal is already cancelled");
  }

  const nextRevNum = (signal.revisions[0]?.revisionNum ?? 0) + 1;
  const now = new Date();

  const cancelled = await prisma.$transaction(async (tx) => {
    const sig = await tx.signal.update({
      where: { id: signalId },
      data: {
        status: "CANCELLED",
        cancelledAt: now,
        closedAt: now,
        cancelReason: cancelReason.trim(),
      },
      include: { targets: true },
    });

    await tx.signalRevision.create({
      data: {
        signalId: sig.id,
        revisionNum: nextRevNum,
        snapshot: {
          ...sig,
          entryPrice: sig.entryPrice.toString(),
          entryPriceHigh: sig.entryPriceHigh?.toString() ?? null,
          stopLoss: sig.stopLoss.toString(),
          targets: sig.targets.map((t) => ({
            level: t.level,
            price: t.price.toString(),
          })),
        },
        changeNote: `Signal cancelled: ${cancelReason.trim()}`,
        authorId: actorId,
      },
    });

    return sig;
  });

  await audit({
    actorId,
    action: "SIGNAL_CANCELLED",
    entityType: "Signal",
    entityId: signalId,
    metadata: { cancelReason: cancelReason.trim() },
    ipAddress,
  });

  return cancelled;
}
