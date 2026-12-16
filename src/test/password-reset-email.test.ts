import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { buildPasswordResetUrl, sendPasswordResetEmail } from "@/lib/email/password-reset";
import { SITE_ORIGIN } from "@/lib/seo/site";

const mailMocks = vi.hoisted(() => {
  const transport = { sendMail: vi.fn(), close: vi.fn() };
  return { transport, createTransport: vi.fn(() => transport) };
});

vi.mock("nodemailer", () => ({ default: { createTransport: mailMocks.createTransport } }));

const smtpEnv = ["EMAIL_SERVER_HOST", "EMAIL_SERVER_PORT", "EMAIL_SERVER_USER", "EMAIL_SERVER_PASSWORD", "EMAIL_FROM", "APP_URL", "NODE_ENV"] as const;
const originalEnv: Partial<Record<(typeof smtpEnv)[number], string>> = {};
const mutableEnv = process.env as Record<string, string | undefined>;

beforeEach(() => {
  for (const key of smtpEnv) originalEnv[key] = process.env[key];
  process.env.EMAIL_SERVER_HOST = "smtp.example.test";
  process.env.EMAIL_SERVER_PORT = "587";
  process.env.EMAIL_SERVER_USER = "smtp-user-test";
  process.env.EMAIL_SERVER_PASSWORD = "smtp-password-test-only";
  process.env.EMAIL_FROM = "TRADElyx <no-reply@example.test>";
  mutableEnv.NODE_ENV = "production";
  vi.clearAllMocks();
  mailMocks.transport.sendMail.mockResolvedValue({ accepted: ["member@example.test"] });
});

afterEach(() => {
  for (const key of smtpEnv) {
    const value = originalEnv[key];
    if (value === undefined) delete mutableEnv[key];
    else mutableEnv[key] = value;
  }
});

describe("password reset email", () => {
  it("uses the canonical production origin instead of APP_URL or a Vercel host", () => {
    process.env.APP_URL = "https://preview-example.vercel.app";
    expect(buildPasswordResetUrl("test-token")).toBe(`${SITE_ORIGIN}/reset-password?token=test-token`);
  });

  it("sends branded HTML and plain text over the configured SMTP transport", async () => {
    const resetUrl = "https://tradelyx.com.ng/reset-password?token=not-a-real-token";
    await sendPasswordResetEmail({ to: "member@example.test", displayName: "A User", resetUrl });

    expect(mailMocks.createTransport).toHaveBeenCalledWith({
      host: "smtp.example.test",
      port: 587,
      secure: false,
      auth: { user: "smtp-user-test", pass: "smtp-password-test-only" },
    });
    const message = mailMocks.transport.sendMail.mock.calls[0][0];
    expect(message.to).toBe("member@example.test");
    expect(message.subject).toBe("Reset your TRADElyx password");
    expect(message.text).toContain(resetUrl);
    expect(message.text).toContain("expires in one hour");
    expect(message.text).toContain("If you did not request a password reset");
    expect(message.html).toContain("TRADElyx");
    expect(message.html).toContain(resetUrl);
    expect(mailMocks.transport.close).toHaveBeenCalledOnce();
  });

  it("closes SMTP transport when delivery rejects", async () => {
    mailMocks.transport.sendMail.mockRejectedValueOnce(new Error("SMTP transport unavailable"));
    await expect(sendPasswordResetEmail({ to: "member@example.test", displayName: null, resetUrl: "https://tradelyx.com.ng/reset-password?token=x" })).rejects.toThrow("SMTP transport unavailable");
    expect(mailMocks.transport.close).toHaveBeenCalledOnce();
  });
});
