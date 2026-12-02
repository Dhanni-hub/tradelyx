import { describe, expect, it } from "vitest";
import { calculatePerformanceMetrics, type PerformanceRow } from "@/lib/performance/stats";

function row(id: string, r: number, market: "FOREX" | "CRYPTO" = "FOREX"): PerformanceRow {
  return { id, instrument: { symbol: "EURUSD" }, market: { code: market }, direction: "BUY", status: r >= 0 ? "TP1_HIT" : "SL_HIT", outcome: r >= 0 ? "TP1" : "STOP_LOSS", resultR: { toString: () => String(r) }, closedAt: new Date("2026-11-10T12:00:00Z"), r, plannedRiskReward: 2 };
}

describe("recorded performance calculations", () => {
  it("includes losses and calculates win rate, R totals, drawdown and market/month groups", () => {
    const stats = calculatePerformanceMetrics([row("a", 2), row("b", -3), row("c", 1, "CRYPTO")]);
    expect(stats.total).toBe(3);
    expect(stats.wins).toBe(2);
    expect(stats.losses).toBe(1);
    expect(stats.winRate).toBeCloseTo(66.6667, 3);
    expect(stats.totalR).toBe(0);
    expect(stats.averageR).toBe(0);
    expect(stats.averageRiskReward).toBe(2);
    expect(stats.maxDrawdown).toBe(3);
    expect(stats.curve).toEqual([2, -1, 0]);
    expect(stats.monthly[0]).toMatchObject({ month: "2026-11", signals: 3, wins: 2 });
    expect(stats.byMarket).toHaveLength(2);
  });

  it("returns null rates and zero drawdown when no results exist", () => {
    const stats = calculatePerformanceMetrics([]);
    expect(stats.total).toBe(0);
    expect(stats.winRate).toBeNull();
    expect(stats.averageR).toBeNull();
    expect(stats.averageRiskReward).toBeNull();
    expect(stats.maxDrawdown).toBe(0);
    expect(stats.best).toBeNull();
  });
});
