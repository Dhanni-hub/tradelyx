// Paystack webhook signature, kobo arithmetic & verification tests
import { describe, it, expect } from "vitest";
import crypto from "crypto";
import {
  verifyWebhookSignature,
  ngnToKobo,
  koboToNgn,
  formatNgn,
  isPaystackTestMode,
} from "@/lib/payments/paystack";
import { validatePaystackVerification } from "@/lib/payments/fulfillment";

describe("verifyWebhookSignature", () => {
  const secret = "sk_test_mock";
  const rawBody = JSON.stringify({
    event: "charge.success",
    data: { reference: "ref123" },
  });

  function makeSignature(body: string, s: string) {
    return crypto.createHmac("sha512", s).update(body).digest("hex");
  }

  it("returns true for a valid signature", () => {
    const sig = makeSignature(rawBody, secret);
    expect(verifyWebhookSignature(rawBody, sig)).toBe(true);
  });

  it("returns false for a tampered body", () => {
    const sig = makeSignature(rawBody, secret);
    expect(verifyWebhookSignature(rawBody + "tampered", sig)).toBe(false);
  });

  it("returns false for wrong secret", () => {
    const sig = makeSignature(rawBody, "wrong-secret");
    expect(verifyWebhookSignature(rawBody, sig)).toBe(false);
  });

  it("returns false for empty signature", () => {
    expect(verifyWebhookSignature(rawBody, "")).toBe(false);
  });

  it("fails closed when the Paystack secret is missing", () => {
    const original = process.env.PAYSTACK_SECRET_KEY;
    delete process.env.PAYSTACK_SECRET_KEY;
    try {
      const sig = makeSignature(rawBody, secret);
      expect(verifyWebhookSignature(rawBody, sig)).toBe(false);
    } finally {
      process.env.PAYSTACK_SECRET_KEY = original;
    }
  });
});

describe("kobo arithmetic", () => {
  it("converts NGN to kobo correctly", () => {
    expect(ngnToKobo(5000)).toBe(500000);
    expect(ngnToKobo(1)).toBe(100);
    expect(ngnToKobo(0.5)).toBe(50);
  });

  it("converts kobo to NGN correctly", () => {
    expect(koboToNgn(500000)).toBe("5000.00");
    expect(koboToNgn(100)).toBe("1.00");
  });

  it("formats NGN correctly", () => {
    const result = formatNgn(500000);
    expect(result).toContain("5,000");
  });
});

describe("Paystack transaction mode detection", () => {
  it("marks server-created transactions as test mode for a Paystack test secret", () => {
    const original = process.env.PAYSTACK_SECRET_KEY;
    process.env.PAYSTACK_SECRET_KEY = "sk_test_example";
    try {
      expect(isPaystackTestMode()).toBe(true);
    } finally {
      if (original === undefined) delete process.env.PAYSTACK_SECRET_KEY;
      else process.env.PAYSTACK_SECRET_KEY = original;
    }
  });

  it("does not treat a live Paystack secret as test mode", () => {
    const original = process.env.PAYSTACK_SECRET_KEY;
    process.env.PAYSTACK_SECRET_KEY = "sk_live_example";
    try {
      expect(isPaystackTestMode()).toBe(false);
    } finally {
      if (original === undefined) delete process.env.PAYSTACK_SECRET_KEY;
      else process.env.PAYSTACK_SECRET_KEY = original;
    }
  });
});

describe("validatePaystackVerification", () => {
  const validInput = {
    paystackStatus: "success",
    paystackReference: "TLX_123",
    paystackAmountKobo: 1500000,
    paystackCurrency: "NGN",
    expectedReference: "TLX_123",
    expectedAmountKobo: 1500000,
  };

  it("passes on exact match", () => {
    expect(validatePaystackVerification(validInput)).toEqual({ ok: true });
  });

  it("fails on wrong amount", () => {
    const res = validatePaystackVerification({
      ...validInput,
      paystackAmountKobo: 100000,
    });
    expect(res.ok).toBe(false);
  });

  it("fails on wrong currency", () => {
    const res = validatePaystackVerification({
      ...validInput,
      paystackCurrency: "USD",
    });
    expect(res.ok).toBe(false);
  });

  it("fails on non-success status", () => {
    const res = validatePaystackVerification({
      ...validInput,
      paystackStatus: "abandoned",
    });
    expect(res.ok).toBe(false);
  });
});
