// Tradelyx — Signal queries (server-side, entitlement-aware)

import { prisma } from "@/lib/db/client";
import { getAccessibleTiers } from "@/lib/auth/entitlement";
import type { SignalSummary } from "@/types";
import { PUBLIC_SIGNAL_STATUSES } from "@/lib/signals/workflow";

interface GetSignalsOptions {
  userId: string | null;
  market?: string;
  status?: string;
  limit?: number;
  offset?: number;
}

/**
 * Fetch published signals for a user.
 * Pro signals are stripped of all protected fields (entry, SL, targets, analysis, chart)
 * when the user does not have active Pro entitlement.
 */
export async function getSignalsForUser(options: GetSignalsOptions) {
  const { userId, limit = 20, offset = 0 } = options;
  const requestedStatus = options.status ?? "ACTIVE";
  const status = requestedStatus === "CLOSED" || requestedStatus === "COMPLETED" || requestedStatus === "CANCELLED" ? requestedStatus : "ACTIVE";
  const market = options.market === "FOREX" || options.market === "CRYPTO" || options.market === "STOCKS" ? options.market : undefined;
  const accessibleTiers = await getAccessibleTiers(userId);
  const closedStatuses = ["TP1_HIT", "TP2_HIT", "TP3_HIT", "SL_HIT", "CLOSED_MANUAL", "COMPLETED"] as const;

  let historyDays = 7;
  if (accessibleTiers.includes("PRO") && userId) {
    const subscription = await prisma.subscription.findFirst({
      where: {
        userId,
        plan: { code: "PRO" },
        status: { in: ["ACTIVE", "COMPLIMENTARY"] },
        expiresAt: { gt: new Date() },
      },
      orderBy: { expiresAt: "desc" },
      select: { planVersion: { select: { historyDays: true } } },
    });
    historyDays = subscription?.planVersion.historyDays ?? 30;
  } else {
    const freePlan = await prisma.plan.findUnique({
      where: { code: "FREE" },
      select: { currentVersion: { select: { historyDays: true } } },
    });
    historyDays = freePlan?.currentVersion?.historyDays ?? 7;
  }

  const historyCutoff = new Date(Date.now() - Math.max(1, historyDays) * 24 * 60 * 60 * 1000);
  const isHistoryQuery = status !== "ACTIVE";

  const signals = await prisma.signal.findMany({
    where: {
      status: status === "CLOSED" || status === "COMPLETED" ? { in: [...closedStatuses] } : status,
      publishedAt: { not: null },
      ...(isHistoryQuery ? { closedAt: { gte: historyCutoff } } : {}),
      ...(market
        ? { market: { code: market as "FOREX" | "CRYPTO" | "STOCKS" } }
        : {}),
    },
    include: {
      market: { select: { code: true, name: true } },
      instrument: { select: { symbol: true, name: true, pipDecimal: true } },
      targets: { orderBy: { level: "asc" } },
    },
    orderBy: { publishedAt: "desc" },
    take: limit,
    skip: offset,
  });

  return signals.map((signal) => {
    const isProLocked =
      signal.accessTier === "PRO" && !accessibleTiers.includes("PRO");

    if (isProLocked) {
      return {
        id: signal.id,
        market: signal.market.code,
        instrument: signal.instrument.symbol,
        instrumentName: signal.instrument.name,
        direction: signal.direction,
        accessTier: signal.accessTier,
        entryType: signal.entryType,
        timeframe: signal.timeframe,
        publishedAt: signal.publishedAt,
        createdAt: signal.createdAt,
        updatedAt: signal.updatedAt,
        pipDecimal: signal.instrument.pipDecimal,
        targets: [],
        isLocked: true as const,
      };
    }

    return {
      id: signal.id,
      market: signal.market.code,
      instrument: signal.instrument.symbol,
      instrumentName: signal.instrument.name,
      direction: signal.direction,
      accessTier: signal.accessTier,
      entryType: signal.entryType,
      entryPrice: signal.entryPrice.toString(),
      entryPriceHigh: signal.entryPriceHigh?.toString() ?? null,
      stopLoss: signal.stopLoss.toString(),
      timeframe: signal.timeframe,
      status: signal.status,
      outcome: signal.outcome,
      reason: signal.reason,
      isBacktested: signal.isBacktested,
      closedAt: signal.closedAt,
      resultR: signal.resultR?.toString() ?? null,
      riskRewardRatio: (() => {
        const firstTarget = signal.targets.find((target) => target.level === 1);
        const risk = Math.abs(Number(signal.entryPrice) - Number(signal.stopLoss));
        const reward = firstTarget ? Math.abs(Number(firstTarget.price) - Number(signal.entryPrice)) : 0;
        return risk > 0 && reward > 0 ? Number((reward / risk).toFixed(4)) : null;
      })(),
      publishedAt: signal.publishedAt,
      createdAt: signal.createdAt,
      updatedAt: signal.updatedAt,
      pipDecimal: signal.instrument.pipDecimal,
      targets: signal.targets.map((t) => ({
        level: t.level,
        price: t.price.toString(),
        hit: t.hit,
        hitAt: t.hitAt,
      })),
      isLocked: false as const,
    } satisfies SignalSummary & { isLocked: false };
  });
}

/** Get a single signal detail — enforces entitlement, strips Pro payload if not entitled */
export async function getSignalDetail(signalId: string, userId: string | null) {
  const accessibleTiers = await getAccessibleTiers(userId);

  const signal = await prisma.signal.findUnique({
    where: { id: signalId, status: { in: PUBLIC_SIGNAL_STATUSES }, publishedAt: { not: null } },
    include: {
      market: { select: { code: true, name: true } },
      instrument: { select: { symbol: true, name: true, pipDecimal: true } },
      targets: { orderBy: { level: "asc" } },
      chartSnapshots: {
        orderBy: { createdAt: "desc" },
        take: 1,
        select: { svgData: true },
      },
      revisions: {
        orderBy: { revisionNum: "desc" },
        select: {
          id: true,
          revisionNum: true,
          changeNote: true,
          createdAt: true,
          authorId: true,
        },
      },
    },
  });

  if (!signal) return null;

  const [analyst, revisionAnalysts] = await Promise.all([
    prisma.analystProfile.findUnique({ where: { userId: signal.authorId }, select: { displayName: true, profileImageUrl: true, specialisation: true, biography: true, isActive: true } }),
    prisma.analystProfile.findMany({ where: { userId: { in: [...new Set(signal.revisions.map((revision) => revision.authorId))] }, isActive: true }, select: { userId: true, displayName: true } }),
  ]);
  const publishedRevisions = signal.publishedAt ? signal.revisions.filter((revision) => revision.createdAt >= signal.publishedAt!) : [];
  const publicAnalyst = analyst?.isActive ? { displayName: analyst.displayName, profileImageUrl: analyst.profileImageUrl, specialisation: analyst.specialisation, biography: analyst.biography } : null;

  const isProLocked =
    signal.accessTier === "PRO" && !accessibleTiers.includes("PRO");
  const viewerHasPro = accessibleTiers.includes("PRO");

  if (isProLocked) {
    return {
      id: signal.id,
      market: signal.market.code,
      instrument: signal.instrument.symbol,
      instrumentName: signal.instrument.name,
      direction: signal.direction,
      accessTier: signal.accessTier,
      timeframe: signal.timeframe,
      publishedAt: signal.publishedAt,
      createdAt: signal.createdAt,
      updatedAt: signal.updatedAt,
      isLocked: true as const,
      viewerHasPro: false,
      analyst: publicAnalyst,
      // Do not return Pro prices, status/outcome, results, analysis, or history.
      entryPrice: null,
      entryPriceHigh: null,
      stopLoss: null,
      targets: [],
      analysis: null,
      latestChartSvg: null,
      revisions: [],
      pipDecimal: signal.instrument.pipDecimal,
    };
  }

  return {
    id: signal.id,
    market: signal.market.code,
    instrument: signal.instrument.symbol,
    instrumentName: signal.instrument.name,
    direction: signal.direction,
    accessTier: signal.accessTier,
    entryType: signal.entryType,
    entryPrice: signal.entryPrice.toString(),
    entryPriceHigh: signal.entryPriceHigh?.toString() ?? null,
    actualEntryPrice: signal.actualEntryPrice?.toString() ?? null,
    stopLoss: signal.stopLoss.toString(),
    timeframe: signal.timeframe,
    analysis: viewerHasPro ? signal.analysis : null,
    status: signal.status,
    outcome: signal.outcome,
    reason: signal.reason,
    isBacktested: signal.isBacktested,
    closedAt: signal.closedAt,
    resultR: signal.resultR?.toString() ?? null,
    publishedAt: signal.publishedAt,
    createdAt: signal.createdAt,
    updatedAt: signal.updatedAt,
    completedAt: signal.completedAt,
    cancelledAt: signal.cancelledAt,
    cancelReason: signal.cancelReason,
    pipDecimal: signal.instrument.pipDecimal,
    targets: signal.targets.map((t) => ({
      level: t.level,
      price: t.price.toString(),
      hit: t.hit,
      hitAt: t.hitAt,
    })),
    latestChartSvg: viewerHasPro ? signal.chartSnapshots[0]?.svgData ?? null : null,
    revisions: viewerHasPro ? publishedRevisions.map(({ authorId, ...revision }) => ({ ...revision, authorName: revisionAnalysts.find((author) => author.userId === authorId)?.displayName ?? "TRADElyx team" })) : [],
    analyst: publicAnalyst,
    isLocked: false as const,
    viewerHasPro,
  };
}
