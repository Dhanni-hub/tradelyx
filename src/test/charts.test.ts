// Chart engine tests
import { describe, it, expect } from "vitest";
import { generateSignalChartSvg, generateChartAccessibilitySummary } from "@/lib/charts/engine";
import type { ChartInput } from "@/types";

const buySignal: ChartInput = {
  instrument: "EURUSD",
  market: "FOREX",
  direction: "BUY",
  entryType: "LIMIT",
  entryPrice: 1.0850,
  entryPriceHigh: 1.0870,
  stopLoss: 1.0800,
  targets: [
    { level: 1, price: 1.0920 },
    { level: 2, price: 1.0970 },
    { level: 3, price: 1.1020 },
  ],
  timeframe: "4H",
  pipDecimal: 4,
};

const sellSignal: ChartInput = {
  instrument: "BTCUSDT",
  market: "CRYPTO",
  direction: "SELL",
  entryType: "MARKET",
  entryPrice: 65000,
  entryPriceHigh: null,
  stopLoss: 67000,
  targets: [
    { level: 1, price: 63000 },
    { level: 2, price: 61000 },
  ],
  timeframe: "1H",
  pipDecimal: 2,
};

describe("generateSignalChartSvg", () => {
  it("generates valid SVG for a BUY LIMIT signal", () => {
    const svg = generateSignalChartSvg(buySignal);
    expect(svg).toContain("<svg");
    expect(svg).toContain("</svg>");
    expect(svg).toContain("EURUSD");
    expect(svg).toContain("BUY");
    expect(svg).toContain("SL");
    expect(svg).toContain("ENTRY");
    expect(svg).toContain("TP1");
    expect(svg).toContain("TP2");
    expect(svg).toContain("TP3");
    expect(svg).toContain("4H");
  });

  it("generates valid SVG for a SELL MARKET signal", () => {
    const svg = generateSignalChartSvg(sellSignal);
    expect(svg).toContain("BTCUSDT");
    expect(svg).toContain("SELL");
    expect(svg).toContain("TP1");
    expect(svg).toContain("TP2");
    expect(svg).not.toContain("TP3");
  });

  it("includes disclaimer text", () => {
    const svg = generateSignalChartSvg(buySignal);
    expect(svg).toContain("not live market data");
  });

  it("includes actual entered price values", () => {
    const svg = generateSignalChartSvg(buySignal);
    // Entry price should appear in labels
    expect(svg).toContain("1.0850");
    expect(svg).toContain("1.0800");
  });

  it("includes accessibility attributes", () => {
    const svg = generateSignalChartSvg(buySignal);
    expect(svg).toContain('role="img"');
    expect(svg).toContain("aria-label");
    expect(svg).toContain("not live market data");
  });
});

describe("generateChartAccessibilitySummary", () => {
  it("returns a readable text summary", () => {
    const summary = generateChartAccessibilitySummary(buySignal);
    expect(summary).toContain("EURUSD");
    expect(summary).toContain("BUY");
    expect(summary).toContain("not live market data");
  });
});
