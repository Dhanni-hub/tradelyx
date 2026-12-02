import { describe, expect, it } from "vitest";
import {
  BILLING_CURRENCY,
  DEFAULT_REGION,
  formatMajorCurrency,
  formatMinorCurrency,
  formatRegionalDate,
  getLaunchRegion,
} from "@/lib/regions";

describe("regional configuration", () => {
  it("enables Nigeria as the only billing region using NGN and Paystack", () => {
    expect(DEFAULT_REGION.countryCode).toBe("NG");
    expect(BILLING_CURRENCY).toBe("NGN");
    expect(DEFAULT_REGION.billing.provider).toBe("PAYSTACK");
    expect(getLaunchRegion("ng")).toEqual(DEFAULT_REGION);
    expect(getLaunchRegion("US")).toBeNull();
  });

  it("formats minor and major currency amounts using currency-aware decimals", () => {
    expect(formatMinorCurrency(125050, "NGN", "en-NG")).toContain("1,250.50");
    expect(formatMinorCurrency(1234, "JPY", "en-US")).toContain("1,234");
    expect(formatMajorCurrency(1250, "NGN", "en-NG")).toContain("1,250.00");
  });

  it("uses the Nigerian time zone by default and supports explicit future preferences", () => {
    const timestamp = "2026-12-02T00:30:00.000Z";
    expect(formatRegionalDate(timestamp, { day: "2-digit" })).toBe("02");
    expect(formatRegionalDate(timestamp, { day: "2-digit" }, {
      countryCode: "US",
      locale: "en-US",
      timeZone: "America/New_York",
    })).toBe("01");
  });
});
