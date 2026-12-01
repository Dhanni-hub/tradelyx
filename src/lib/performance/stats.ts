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
    },
    orderBy: { closedAt: "asc" },
  });
  const rows = records.filter((record) => record.resultR !== null).map((record) => ({ ...record, r: Number(record.resultR) }));
  const total = rows.length;
  const wins = rows.filter((row) => row.r > 0).length;
  const totalR = rows.reduce((sum, row) => sum + row.r, 0);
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
  return { rows, total, wins, winRate, averageR, totalR, maxDrawdown, curve, best, worst };
}
