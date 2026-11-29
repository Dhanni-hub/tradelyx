// Auth, RBAC, and Pro payload stripping tests
import { describe, it, expect } from "vitest";
import { stripProSignalPayload } from "@/lib/auth/entitlement";
import { hashPassword, verifyPassword, normalizeEmail } from "@/lib/auth/crypto";
import { checkRateLimit } from "@/lib/auth/rate-limit";

describe("Pro signal payload stripping", () => {
  it("strips all protected fields from a Pro signal", () => {
    const raw = {
      id: "sig_1",
      market: "FOREX",
      instrument: "EURUSD",
      direction: "BUY",
      accessTier: "PRO",
      entryPrice: "1.0850",
      entryPriceHigh: "1.0870",
      stopLoss: "1.0800",
      targets: [{ level: 1, price: "1.0920" }],
      analysis: "Secret institutional analysis",
      latestChartSvg: "<svg>secret</svg>",
    };

    const stripped = stripProSignalPayload(raw) as Record<string, unknown>;
    expect(stripped.id).toBe("sig_1");
    expect(stripped.instrument).toBe("EURUSD");
    expect(stripped.entryPrice).toBeUndefined();
    expect(stripped.entryPriceHigh).toBeUndefined();
    expect(stripped.stopLoss).toBeUndefined();
    expect(stripped.targets).toBeUndefined();
    expect(stripped.analysis).toBeUndefined();
    expect(stripped.latestChartSvg).toBeUndefined();
  });
});

describe("Password hashing & email normalization", () => {
  it("hashes and verifies passwords accurately", async () => {
    const hash = await hashPassword("StrongPass123!");
    expect(hash).not.toBe("StrongPass123!");
    expect(await verifyPassword("StrongPass123!", hash)).toBe(true);
    expect(await verifyPassword("WrongPass", hash)).toBe(false);
  }, 15000);

  it("normalizes email to lowercase trimmed", () => {
    expect(normalizeEmail("  User@Example.COM ")).toBe("user@example.com");
  });
});

describe("Rate limiter", () => {
  it("blocks requests exceeding the limit", () => {
    const key = `test-key-${Date.now()}`;
    expect(checkRateLimit(key, 2, 60_000).allowed).toBe(true);
    expect(checkRateLimit(key, 2, 60_000).allowed).toBe(true);
    expect(checkRateLimit(key, 2, 60_000).allowed).toBe(false);
  });
});
