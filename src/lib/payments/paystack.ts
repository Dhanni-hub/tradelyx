// Tradelyx — Paystack integration (server-side only)
// Never import this from client components.

import crypto from "crypto";
import type { PaystackInitResponse, PaystackVerifyResponse } from "@/types";
import { BILLING_CURRENCY, DEFAULT_REGION, formatMinorCurrency } from "@/lib/regions";

const PAYSTACK_BASE = "https://api.paystack.co";

function getSecretKey(): string {
  const key = process.env.PAYSTACK_SECRET_KEY?.trim();
  if (!key) throw new Error("PAYSTACK_SECRET_KEY is not configured");
  return key;
}

/** Paystack test keys are server-side and use the documented sk_test_ prefix. */
export function isPaystackTestMode(): boolean {
  return process.env.PAYSTACK_SECRET_KEY?.trim().startsWith("sk_test_") ?? false;
}

/** Initialize a Paystack transaction. Amount must be in kobo. */
export async function paystackInitialize(params: {
  email: string;
  amountKobo: number;
  reference: string;
  callbackUrl: string;
  metadata?: Record<string, unknown>;
}): Promise<PaystackInitResponse> {
  const res = await fetch(`${PAYSTACK_BASE}/transaction/initialize`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${getSecretKey()}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      email: params.email,
      amount: params.amountKobo,
      reference: params.reference,
      currency: BILLING_CURRENCY,
      callback_url: params.callbackUrl,
      metadata: params.metadata,
    }),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Paystack init failed: ${res.status} ${text}`);
  }

  return res.json() as Promise<PaystackInitResponse>;
}

/** Verify a transaction by reference. */
export async function paystackVerify(
  reference: string
): Promise<PaystackVerifyResponse> {
  const res = await fetch(
    `${PAYSTACK_BASE}/transaction/verify/${encodeURIComponent(reference)}`,
    {
      headers: { Authorization: `Bearer ${getSecretKey()}` },
      cache: "no-store",
    }
  );

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Paystack verify failed: ${res.status} ${text}`);
  }

  return res.json() as Promise<PaystackVerifyResponse>;
}

/**
 * Verify a Paystack webhook signature.
 * Must be called with the raw request body (Buffer/string).
 * Returns true if the signature is valid.
 */
export function verifyWebhookSignature(
  rawBody: string,
  signature: string
): boolean {
  const secret = process.env.PAYSTACK_SECRET_KEY?.trim();
  // Missing configuration and malformed signatures must fail closed.
  if (!secret || !/^[a-f0-9]{128}$/i.test(signature)) return false;

  const expected = crypto
    .createHmac("sha512", secret)
    .update(rawBody)
    .digest("hex");
  // Use timingSafeEqual to prevent timing attacks
  try {
    const actualBuffer = Buffer.from(signature, "hex");
    const expectedBuffer = Buffer.from(expected, "hex");
    if (actualBuffer.length !== expectedBuffer.length) return false;

    return crypto.timingSafeEqual(
      actualBuffer,
      expectedBuffer
    );
  } catch {
    return false;
  }
}

/** Convert NGN amount (number) to kobo using integer arithmetic. */
export function ngnToKobo(ngn: number): number {
  return Math.round(ngn * 100);
}

/** Convert kobo (integer) to NGN string for display. */
export function koboToNgn(kobo: number): string {
  return (kobo / 100).toFixed(2);
}

/** Format kobo amount as NGN currency string. */
export function formatNgn(kobo: number): string {
  const formatted = formatMinorCurrency(kobo, BILLING_CURRENCY, DEFAULT_REGION.locale);
  return formatted.replace(/\.00(?=\D*$)/, "");
}
