import { prisma } from "@/lib/db/client";
import type { Market, SignalStatus } from "@/types";

export const CLOSED_SIGNAL_STATUSES = ["TP1_HIT", "TP2_HIT", "TP3_HIT", "SL_HIT", "CLOSED_MANUAL", "COMPLETED"] as const;

export function getPerformanceWindowStart(days: number): Date {
  return new Date(Date.now() - days * 86_400_000);
}

export interface PerformanceRow {
  id: string;
  instrument: { symbol: string };
  market: { code: Market };
  direction: "BUY" | "SELL";
  status: SignalStatus;
  outcome: string;
  resultR: { toString(): string } | null;
  closedAt: Date | null;
  r: number;
  plannedRiskReward?: number | null;
}

export function calculatePerformanceMetrics(rows: PerformanceRow[]) {
  const total = rows.length;
  const wins = rows.filter((row) => row.r > 0).length;
  const totalR = rows.reduce((sum, row) => sum + row.r, 0);
  const plannedRatios = rows.map((row) => row.plannedRiskReward).filter((ratio): ratio is number => typeof ratio === "number" && Number.isFinite(ratio));
  const averageR = total ? totalR / total : null;
  const winRate = total ? (wins / total) * 100 : null;
  let equity = 0;
  let peak = 0;
  let maxDrawdown = 0;
  const curve = rows.map((row) => {
    equity += row.r;
    peak = Math.max(peak, equity);
    maxDrawdown = Math.max(maxDrawdown, peak - equity);
    return equity;
  });
  const best = rows.reduce<PerformanceRow | null>((current, row) => !current || row.r > current.r ? row : current, null);
  const worst = rows.reduce<PerformanceRow | null>((current, row) => !current || row.r < current.r ? row : current, null);
  const monthlyMap = new Map<string, { month: string; signals: number; wins: number; totalR: number }>();
  const marketMap = new Map<Market, { market: Market; signals: number; wins: number; totalR: number }>();
  for (const row of rows) {
    if (row.closedAt) {
      const month = `${row.closedAt.getUTCFullYear()}-${String(row.closedAt.getUTCMonth() + 1).padStart(2, "0")}`;
      const current = monthlyMap.get(month) ?? { month, signals: 0, wins: 0, totalR: 0 };
      current.signals += 1; current.wins += Number(row.r > 0); current.totalR += row.r; monthlyMap.set(month, current);
    }
    const marketStats = marketMap.get(row.market.code) ?? { market: row.market.code, signals: 0, wins: 0, totalR: 0 };
    marketStats.signals += 1; marketStats.wins += Number(row.r > 0); marketStats.totalR += row.r; marketMap.set(row.market.code, marketStats);
  }
  return { rows, total, wins, losses: rows.filter((row) => row.r < 0).length, winRate, averageR, averageRiskReward: plannedRatios.length ? plannedRatios.reduce((sum, ratio) => sum + ratio, 0) / plannedRatios.length : null, totalR, maxDrawdown, curve, best, worst, monthly: [...monthlyMap.values()], byMarket: [...marketMap.values()] };
}

export async function getPerformanceStats(options: { isBacktested?: boolean; market?: Market; since?: Date } = {}) {
  const records = await prisma.signal.findMany({
    where: {
      status: { in: [...CLOSED_SIGNAL_STATUSES] },
      closedAt: { not: null, ...(options.since ? { gte: options.since } : {}) },
      resultR: { not: null },
      isBacktested: options.isBacktested ?? false,
      ...(options.market ? { market: { code: options.market } } : {}),
    },
    select: {
      id: true,
      instrument: { select: { symbol: true } },
      market: { select: { code: true } },
      direction: true,
      status: true,
      outcome: true,
      resultR: true,
      closedAt: true,
      entryPrice: true,
      stopLoss: true,
      targets: { where: { level: 1 }, select: { price: true } },
    },
    orderBy: { closedAt: "asc" },
  });
  const rows = records.filter((record) => record.resultR !== null).map((record) => {
    const risk = Math.abs(Number(record.entryPrice) - Number(record.stopLoss));
    const target = record.targets[0];
    return { ...record, r: Number(record.resultR), plannedRiskReward: target && risk > 0 ? Math.abs(Number(target.price) - Number(record.entryPrice)) / risk : null };
  });
  return calculatePerformanceMetrics(rows);
}
