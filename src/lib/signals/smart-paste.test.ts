import { describe, expect, it } from "vitest";
import { parseSmartSignalText } from "@/lib/signals/smart-paste";

describe("parseSmartSignalText", () => {
  it("parses a labelled Forex setup, entry range, targets, and notes", () => {
    const original = [
      "Market: Forex",
      "Pair: EUR/USD",
      "Side: long",
      "Entry Zone: 1.0800 - 1.0820",
      "SL: 1.0750",
      "TP1: 1.0900",
      "TP2: 1.1000",
      "Time Frame: 4H",
      "Analysis: Price reclaimed the prior session range.",
      "Reason: Breakout retest",
    ].join("\n");

    const parsed = parseSmartSignalText(original);
    expect(parsed).toMatchObject({
      originalText: original,
      market: "FOREX",
      symbol: "EURUSD",
      direction: "BUY",
      entryType: "LIMIT",
      entryPrice: "1.0800",
      entryPriceHigh: "1.0820",
      stopLoss: "1.0750",
      targets: { 1: "1.0900", 2: "1.1000" },
      timeframe: "4H",
      analysis: "Price reclaimed the prior session range.",
      reason: "Breakout retest",
      missing: [],
    });
  });

  it("accepts Crypto and Stocks aliases and SHORT direction", () => {
    const crypto = parseSmartSignalText("Market: digital assets\nTicker: BTC/USDT\nBias: short\nEntry: 64000\nStop Loss: 65000\nTarget: 62000\nTF: 15M");
    expect(crypto).toMatchObject({ market: "CRYPTO", symbol: "BTCUSDT", direction: "SELL", entryPrice: "64000", targets: { 1: "62000" }, timeframe: "15M" });

    const stocks = parseSmartSignalText("Market: equities\nAsset: TSLA\nDirection: bearish\nEntry: 300\nSL: 310\nTake Profit 1: 280\nTimeframe: 1D");
    expect(stocks).toMatchObject({ market: "STOCKS", symbol: "TSLA", direction: "SELL", entryPrice: "300", stopLoss: "310", targets: { 1: "280" }, timeframe: "1D" });
  });

  it("leaves conflicting and malformed values blank and reports missing fields", () => {
    const parsed = parseSmartSignalText("Market: Forex\nSymbol: EURUSD\nDirection: BUY\nEntry: 1.08\nEntry: 1.09\nSL: 1.07 / 1.06\nTP1: 1.12\nTimeframe: 4H");
    expect(parsed.entryPrice).toBeUndefined();
    expect(parsed.stopLoss).toBeUndefined();
    expect(parsed.missing).toContain("Entry");
    expect(parsed.missing).toContain("Stop loss");
    expect(parsed.issues.length).toBeGreaterThanOrEqual(2);
  });

  it("does not guess an entry range when two prices have no separator", () => {
    const parsed = parseSmartSignalText("Entry: 1.0800 1.0820");
    expect(parsed.entryPrice).toBeUndefined();
    expect(parsed.entryPriceHigh).toBeUndefined();
    expect(parsed.issues).toContain("Entry has two prices but no clear range separator; it was not filled.");
  });

  it("maps a multi-target line and preserves unrecognized content", () => {
    const original = "ETHUSDT · CRYPTO · BUY\nEntry: 3200\nSL: 3100\nTargets: 3300, 3400, 3500\nTimeframe: 1H\nLeverage: 10x";
    const parsed = parseSmartSignalText(original);
    expect(parsed).toMatchObject({ market: "CRYPTO", symbol: "ETHUSDT", direction: "BUY", targets: { 1: "3300", 2: "3400", 3: "3500" } });
    expect(parsed.unmappedLines).toContain("Leverage: 10x");
    expect(parsed.originalText).toBe(original);
  });

  it("does not silently truncate notes over the admin field limit", () => {
    const longReason = "x".repeat(281);
    const parsed = parseSmartSignalText(`Reason: ${longReason}`);
    expect(parsed.reason).toBeUndefined();
    expect(parsed.issues).toContain("Reason is longer than the form allows; it was not filled.");
  });
});
