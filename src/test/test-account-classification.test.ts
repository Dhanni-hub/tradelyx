import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  transaction: vi.fn(),
  findUser: vi.fn(),
  updateUser: vi.fn(),
  updateSubscription: vi.fn(),
  updatePayment: vi.fn(),
  writeAudit: vi.fn(),
}));

vi.mock("@/lib/auth/session", () => ({
  getApiUser: vi.fn().mockResolvedValue({ id: "admin_1", role: "SUPER_ADMIN" }),
  hasPermission: vi.fn().mockResolvedValue(true),
}));
vi.mock("@/lib/db/client", () => ({ prisma: { $transaction: mocks.transaction } }));
vi.mock("@/lib/auth/rate-limit", () => ({
  checkRateLimit: vi.fn().mockReturnValue({ allowed: true }),
  getClientIp: vi.fn().mockReturnValue("127.0.0.1"),
}));
vi.mock("@/lib/audit/log", () => ({ writeAuditInTransaction: mocks.writeAudit }));

import { PATCH } from "@/app/api/admin/users/[id]/test-account/route";

describe("internal/test account classification", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.findUser.mockResolvedValue({ id: "founder_1", isTestAccount: false });
    mocks.updateUser.mockResolvedValue({ id: "founder_1", isTestAccount: true });
    mocks.transaction.mockImplementation(async (callback) => callback({
      user: { findUnique: mocks.findUser, update: mocks.updateUser },
      subscription: { update: mocks.updateSubscription },
      payment: { update: mocks.updatePayment },
    }));
  });

  it("changes only the reporting flag and preserves membership and payment records", async () => {
    const request = new Request("https://tradelyx.com.ng/api/admin/users/founder_1/test-account", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isTestAccount: true }),
    });
    const response = await PATCH(request, { params: Promise.resolve({ id: "founder_1" }) });

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ isTestAccount: true });
    expect(mocks.updateUser).toHaveBeenCalledWith({
      where: { id: "founder_1" },
      data: { isTestAccount: true },
    });
    expect(mocks.updateSubscription).not.toHaveBeenCalled();
    expect(mocks.updatePayment).not.toHaveBeenCalled();
    expect(mocks.writeAudit).toHaveBeenCalledOnce();
  });
});
