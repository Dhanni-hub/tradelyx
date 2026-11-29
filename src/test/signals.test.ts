// Signal validation tests
import { describe, it, expect } from "vitest";
import { validateSignalPrices, signalSchema } from "@/lib/signals/validation";

describe("validateSignalPrices - BUY direction", () => {
  const entry = 1.085;

  it("passes valid BUY setup", () => {
    const result = validateSignalPrices("BUY", entry, 1.08, [1.092, 1.097]);
    expect(result.valid).toBe(true);
    expect(result.errors).toHaveLength(0);
  });

  it("fails when SL is above entry for BUY", () => {
    const result = validateSignalPrices("BUY", entry, 1.09, [1.092]);
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.includes("Stop loss must be below"))).toBe(true);
  });

  it("fails when TP is below entry for BUY", () => {
    const result = validateSignalPrices("BUY", entry, 1.08, [1.08]);
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.includes("TP1 must be above"))).toBe(true);
  });
});

describe("validateSignalPrices - SELL direction", () => {
  const entry = 65000;

  it("passes valid SELL setup", () => {
    const result = validateSignalPrices("SELL", entry, 67000, [63000, 61000]);
    expect(result.valid).toBe(true);
  });

  it("fails when SL is below entry for SELL", () => {
    const result = validateSignalPrices("SELL", entry, 63000, [63000]);
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.includes("Stop loss must be above"))).toBe(true);
  });

  it("fails when TP is above entry for SELL", () => {
    const result = validateSignalPrices("SELL", entry, 67000, [66000]);
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.includes("TP1 must be below"))).toBe(true);
  });
});

describe("signalSchema Zod validation", () => {
  const basePayload = {
    marketId: "ckz1234567890abcdefghijkl",
    instrumentId: "ckz1234567890abcdefghijkm",
    direction: "BUY" as const,
    accessTier: "FREE" as const,
    entryType: "LIMIT" as const,
    entryPrice: "1.0850",
    entryPriceHigh: "1.0870",
    stopLoss: "1.0800",
    timeframe: "4H",
    targets: [{ level: 1, price: "1.0920" }],
  };

  it("accepts a valid LIMIT range signal", () => {
    const parsed = signalSchema.safeParse(basePayload);
    expect(parsed.success).toBe(true);
  });

  it("rejects LIMIT range where entryPriceHigh <= entryPrice", () => {
    const parsed = signalSchema.safeParse({
      ...basePayload,
      entryPriceHigh: "1.0840",
    });
    expect(parsed.success).toBe(false);
  });

  it("allows exceptional price override when overrideReason is supplied", () => {
    const parsed = signalSchema.safeParse({
      ...basePayload,
      stopLoss: "1.0900", // normally invalid for BUY
      overrideReason: "Special hedging setup approved by desk",
    });
    expect(parsed.success).toBe(true);
  });
});
