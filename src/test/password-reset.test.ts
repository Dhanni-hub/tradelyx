import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST as forgotPassword } from "@/app/api/auth/forgot-password/route";
import { POST as resetPassword } from "@/app/api/auth/reset-password/route";
import { getPasswordResetFormError } from "@/lib/auth/password-policy";

const mocks = vi.hoisted(() => ({
  checkRateLimit: vi.fn(),
  getClientIp: vi.fn(),
  generateSecureToken: vi.fn(() => "b".repeat(64)),
  hashResetToken: vi.fn((token: string) => `sha256:${token}`),
  hashPassword: vi.fn(async () => "secure-password-hash"),
  buildPasswordResetUrl: vi.fn((token: string) => `https://tradelyx.com.ng/reset-password?token=${token}`),
  sendPasswordResetEmail: vi.fn(),
  audit: vi.fn(),
  tx: {
    passwordReset: { updateMany: vi.fn() },
    user: { update: vi.fn() },
    session: { deleteMany: vi.fn() },
  },
  prisma: {
    user: { findUnique: vi.fn(), update: vi.fn() },
    passwordReset: { create: vi.fn(), findFirst: vi.fn(), updateMany: vi.fn() },
    session: { deleteMany: vi.fn() },
    $transaction: vi.fn(),
  },
}));

vi.mock("@/lib/db/client", () => ({ prisma: mocks.prisma }));
vi.mock("@/lib/auth/rate-limit", () => ({
  checkRateLimit: mocks.checkRateLimit,
  getClientIp: mocks.getClientIp,
}));
vi.mock("@/lib/auth/crypto", () => ({
  generateSecureToken: mocks.generateSecureToken,
  hashResetToken: mocks.hashResetToken,
  hashPassword: mocks.hashPassword,
  normalizeEmail: (email: string) => email.toLowerCase().trim(),
}));
vi.mock("@/lib/email/password-reset", () => ({
  buildPasswordResetUrl: mocks.buildPasswordResetUrl,
  sendPasswordResetEmail: mocks.sendPasswordResetEmail,
}));
vi.mock("@/lib/audit/log", () => ({ audit: mocks.audit }));

const rawToken = "a".repeat(64);
const account = { id: "user-1", email: "member@example.com", name: "Member", isActive: true };

function post(handler: (request: Request) => Promise<Response>, body: unknown) {
  return handler(new Request("https://tradelyx.com.ng/api/test", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  }));
}

function resetRecord(overrides: Record<string, unknown> = {}) {
  return {
    id: "reset-1",
    userId: account.id,
    token: `sha256:${rawToken}`,
    expiresAt: new Date(Date.now() + 30 * 60 * 1000),
    usedAt: null,
    ...overrides,
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.checkRateLimit.mockReturnValue({ allowed: true, remaining: 4, resetAt: Date.now() + 60_000 });
  mocks.getClientIp.mockReturnValue("203.0.113.10");
  mocks.generateSecureToken.mockReturnValue(rawToken);
  mocks.hashResetToken.mockImplementation((token) => `sha256:${token}`);
  mocks.hashPassword.mockResolvedValue("secure-password-hash");
  mocks.buildPasswordResetUrl.mockImplementation((token) => `https://tradelyx.com.ng/reset-password?token=${token}`);
  mocks.sendPasswordResetEmail.mockResolvedValue(undefined);
  mocks.audit.mockResolvedValue(undefined);
  mocks.prisma.user.findUnique.mockResolvedValue(account);
  mocks.prisma.user.update.mockResolvedValue({ id: account.id });
  mocks.prisma.passwordReset.create.mockResolvedValue({ id: "reset-1" });
  mocks.prisma.passwordReset.findFirst.mockResolvedValue(resetRecord());
  mocks.tx.passwordReset.updateMany.mockResolvedValue({ count: 1 });
  mocks.tx.user.update.mockResolvedValue({ id: account.id });
  mocks.tx.session.deleteMany.mockResolvedValue({ count: 3 });
  mocks.prisma.$transaction.mockImplementation(async (operation) => operation(mocks.tx));
  vi.spyOn(console, "error").mockImplementation(() => undefined);
});

afterEach(() => vi.restoreAllMocks());

describe("password reset request", () => {
  it("creates an expiring record containing a token hash for an active account", async () => {
    const response = await post(forgotPassword, { email: " Member@Example.com " });
    expect(response.status).toBe(200);
    expect(mocks.prisma.passwordReset.create).toHaveBeenCalledOnce();
    const data = mocks.prisma.passwordReset.create.mock.calls[0][0].data;
    expect(data.token).toBe(`sha256:${rawToken}`);
    expect(data.token).not.toBe(rawToken);
    expect(data.userId).toBe(account.id);
    expect(data.expiresAt.getTime()).toBeGreaterThan(Date.now() + 59 * 60 * 1000);
    expect(data.expiresAt.getTime()).toBeLessThan(Date.now() + 61 * 60 * 1000);
  });

  it("invokes the mail sender with the account email and reset URL", async () => {
    await post(forgotPassword, { email: account.email });
    expect(mocks.sendPasswordResetEmail).toHaveBeenCalledWith({
      to: account.email,
      displayName: account.name,
      resetUrl: `https://tradelyx.com.ng/reset-password?token=${rawToken}`,
    });
  });

  it("does not create a token or send mail for an unknown email", async () => {
    mocks.prisma.user.findUnique.mockResolvedValue(null);
    const response = await post(forgotPassword, { email: "unknown@example.com" });
    expect(response.status).toBe(200);
    expect(mocks.prisma.passwordReset.create).not.toHaveBeenCalled();
    expect(mocks.sendPasswordResetEmail).not.toHaveBeenCalled();
  });

  it("records SMTP failures without logging the email address or reset token", async () => {
    mocks.sendPasswordResetEmail.mockRejectedValueOnce(new Error(`SMTP failed for ${account.email} ${rawToken}`));
    const response = await post(forgotPassword, { email: account.email });
    const body = await response.json();
    expect(response.status).toBe(200);
    expect(body.message).toContain("If this email matches an active account");
    const logs = vi.mocked(console.error).mock.calls.flat().join(" ");
    expect(logs).toContain("email delivery failed");
    expect(logs).not.toContain(account.email);
    expect(logs).not.toContain(rawToken);
  });

  it("returns the same public status and message for known and unknown emails", async () => {
    const knownResponse = await post(forgotPassword, { email: account.email });
    const knownBody = await knownResponse.json();
    mocks.prisma.user.findUnique.mockResolvedValueOnce(null);
    const unknownResponse = await post(forgotPassword, { email: "unknown@example.com" });
    const unknownBody = await unknownResponse.json();
    expect(knownResponse.status).toBe(unknownResponse.status);
    expect(knownBody).toEqual(unknownBody);
  });

  it("keeps request rate limiting in place", async () => {
    mocks.checkRateLimit.mockReturnValue({ allowed: false, remaining: 0, resetAt: Date.now() + 60_000 });
    const response = await post(forgotPassword, { email: account.email });
    expect(response.status).toBe(429);
    expect(mocks.prisma.user.findUnique).not.toHaveBeenCalled();
  });
});

describe("password reset consumption", () => {
  it("rejects invalid tokens", async () => {
    mocks.prisma.passwordReset.findFirst.mockResolvedValue(null);
    const response = await post(resetPassword, { token: rawToken, password: "strongpass123" });
    expect(response.status).toBe(400);
    expect(mocks.prisma.$transaction).not.toHaveBeenCalled();
  });

  it("rejects expired tokens", async () => {
    mocks.prisma.passwordReset.findFirst.mockResolvedValue(resetRecord({ expiresAt: new Date(Date.now() - 1000) }));
    const response = await post(resetPassword, { token: rawToken, password: "strongpass123" });
    expect(response.status).toBe(400);
    expect(mocks.prisma.$transaction).not.toHaveBeenCalled();
  });

  it("rejects reused tokens", async () => {
    mocks.prisma.passwordReset.findFirst.mockResolvedValue(resetRecord({ usedAt: new Date() }));
    const response = await post(resetPassword, { token: rawToken, password: "strongpass123" });
    expect(response.status).toBe(400);
    expect(mocks.prisma.$transaction).not.toHaveBeenCalled();
  });

  it("rejects a concurrent reuse when the atomic token claim loses", async () => {
    mocks.tx.passwordReset.updateMany.mockResolvedValueOnce({ count: 0 });
    const response = await post(resetPassword, { token: rawToken, password: "strongpass123" });
    expect(response.status).toBe(400);
    expect(mocks.tx.user.update).not.toHaveBeenCalled();
    expect(mocks.tx.session.deleteMany).not.toHaveBeenCalled();
  });

  it("changes the password, consumes the token, and invalidates all user sessions transactionally", async () => {
    const response = await post(resetPassword, { token: rawToken, password: "strongpass123" });
    expect(response.status).toBe(200);
    expect(mocks.prisma.$transaction).toHaveBeenCalledOnce();
    expect(mocks.tx.passwordReset.updateMany).toHaveBeenCalledWith(expect.objectContaining({
      where: expect.objectContaining({ id: "reset-1", usedAt: null, expiresAt: { gt: expect.any(Date) } }),
    }));
    expect(mocks.tx.user.update).toHaveBeenCalledWith({
      where: { id: account.id },
      data: { passwordHash: "secure-password-hash" },
    });
    expect(mocks.tx.session.deleteMany).toHaveBeenCalledWith({ where: { userId: account.id } });
    expect(mocks.audit).toHaveBeenCalledOnce();
  });
});

describe("reset form validation", () => {
  it("rejects mismatched password confirmation before submission", () => {
    expect(getPasswordResetFormError("strongpass123", "differentpass123")).toBe("The passwords do not match.");
    expect(getPasswordResetFormError("short", "short")).toContain("at least 8 characters");
    expect(getPasswordResetFormError("strongpass123", "strongpass123")).toBeNull();
  });
});
