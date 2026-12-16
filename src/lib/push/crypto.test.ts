import { afterEach, describe, expect, it } from "vitest";
import { decryptPushSecret, encryptPushSecret, hashPushEndpoint } from "@/lib/push/crypto";

const previousKey = process.env.WEB_PUSH_SUBSCRIPTION_KEY;

afterEach(() => {
  if (previousKey === undefined) delete process.env.WEB_PUSH_SUBSCRIPTION_KEY;
  else process.env.WEB_PUSH_SUBSCRIPTION_KEY = previousKey;
});

describe("push subscription encryption", () => {
  it("round trips secrets without storing their clear text", () => {
    process.env.WEB_PUSH_SUBSCRIPTION_KEY = Buffer.alloc(32, 9).toString("base64");
    const secret = "https://fcm.googleapis.com/private/device-endpoint";
    const encrypted = encryptPushSecret(secret);
    expect(encrypted).not.toContain(secret);
    expect(decryptPushSecret(encrypted)).toBe(secret);
  });

  it("rejects tampered ciphertext", () => {
    process.env.WEB_PUSH_SUBSCRIPTION_KEY = Buffer.alloc(32, 9).toString("base64");
    const encrypted = encryptPushSecret("browser-key-material");
    const segments = encrypted.split(".");
    segments[3] = `${segments[3].startsWith("A") ? "B" : "A"}${segments[3].slice(1)}`;
    expect(() => decryptPushSecret(segments.join("."))).toThrow();
  });

  it("hashes endpoints for lookup without retaining the raw endpoint as the key", () => {
    const endpoint = "https://fcm.googleapis.com/fcm/send/device-token";
    const digest = hashPushEndpoint(endpoint);
    expect(digest).toMatch(/^[a-f0-9]{64}$/);
    expect(digest).not.toContain("fcm.googleapis.com");
  });
});
