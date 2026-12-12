import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  findPayment: vi.fn(),
  paystackVerify: vi.fn(),
  transaction: vi.fn(),
  audit: vi.fn(),
  sendAdminAlert: vi.fn(),
  sendTelegramToUser: vi.fn(),
}));

vi.mock("@/lib/db/client", () => ({
  prisma: {
    payment: { findUnique: mocks.findPayment },
    $transaction: mocks.transaction,
  },
}));
vi.mock("@/lib/payments/paystack", () => ({ paystackVerify: mocks.paystackVerify }));
vi.mock("@/lib/audit/log", () => ({ audit: mocks.audit }));
vi.mock("@/lib/telegram/admin-alerts", () => ({ sendAdminTelegramAlert: mocks.sendAdminAlert }));
vi.mock("@/lib/telegram/member-updates", () => ({ sendTelegramToUser: mocks.sendTelegramToUser }));

import { handlePaystackWebhookEvent } from "@/lib/payments/fulfillment";

describe("Paystack webhook fulfillment idempotency", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.findPayment.mockResolvedValue({
      id: "payment_1",
      userId: "user_1",
      paystackReference: "TLX_ALREADY_FULFILLED",
      status: "SUCCESS",
      webhookProcessed: true,
    });
  });

  it("ignores repeat charge.success deliveries after fulfillment", async () => {
    const event = { reference: "TLX_ALREADY_FULFILLED" };
    await handlePaystackWebhookEvent("charge.success", event);
    await handlePaystackWebhookEvent("charge.success", event);

    expect(mocks.findPayment).toHaveBeenCalledTimes(2);
    expect(mocks.paystackVerify).not.toHaveBeenCalled();
    expect(mocks.transaction).not.toHaveBeenCalled();
    expect(mocks.audit).not.toHaveBeenCalled();
  });
});
