import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { generateSecureToken, hashResetToken } from "@/lib/auth/crypto";

describe("password reset token primitives", () => {
  it("generates a 256-bit hexadecimal token", () => {
    const token = generateSecureToken(32);
    expect(token).toMatch(/^[a-f\d]{64}$/i);
  });

  it("stores the SHA-256 digest instead of the raw token", () => {
    const token = "a".repeat(64);
    const digest = hashResetToken(token);
    expect(digest).toBe(createHash("sha256").update(token, "utf8").digest("hex"));
    expect(digest).not.toBe(token);
  });
});
