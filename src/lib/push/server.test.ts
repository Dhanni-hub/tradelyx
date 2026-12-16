import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/db/client", () => ({
  prisma: {
    notification: { findUnique: vi.fn() },
    pushDelivery: { create: vi.fn(), update: vi.fn(), updateMany: vi.fn(), findMany: vi.fn(), findUnique: vi.fn() },
    pushSubscription: { deleteMany: vi.fn() },
    user: { findUnique: vi.fn() },
  },
}));
vi.mock("web-push", () => ({
  setVapidDetails: vi.fn(),
  sendNotification: vi.fn(),
}));

import { prisma } from "@/lib/db/client";
import * as webpush from "web-push";
import { encryptPushSecret } from "@/lib/push/crypto";
import { isWithinQuietHours, sendWebPushForNotification } from "@/lib/push/server";

const db = prisma as unknown as {
  notification: { findUnique: ReturnType<typeof vi.fn> };
    pushDelivery: { create: ReturnType<typeof vi.fn>; update: ReturnType<typeof vi.fn>; updateMany: ReturnType<typeof vi.fn>; findMany: ReturnType<typeof vi.fn>; findUnique: ReturnType<typeof vi.fn> };
  pushSubscription: { deleteMany: ReturnType<typeof vi.fn> };
};
const mockedWebPush = webpush as unknown as {
  setVapidDetails: ReturnType<typeof vi.fn>;
  sendNotification: ReturnType<typeof vi.fn>;
};

function makeSubscription(id: string) {
  return {
    id,
    userId: "user-1",
    endpointCiphertext: encryptPushSecret(`https://fcm.googleapis.com/fcm/send/${id}`),
    p256dhCiphertext: encryptPushSecret(`public-key-${id}`),
    authCiphertext: encryptPushSecret(`auth-key-${id}`),
  };
}

function notification(subscriptions = [makeSubscription("device-1")]) {
  return {
    id: "notification-1",
    title: "New setup",
    body: "A signal is active.",
    category: "SIGNALS",
    sourceName: null,
    signalId: "signal-1",
    deliveries: [{
      user: {
        id: "user-1",
        isActive: true,
        notificationPreference: null,
        pushSubscriptions: subscriptions,
      },
    }],
  };
}

describe("Web Push delivery", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.WEB_PUSH_VAPID_PUBLIC_KEY = Buffer.alloc(65, 1).toString("base64url");
    process.env.WEB_PUSH_VAPID_PRIVATE_KEY = Buffer.alloc(32, 2).toString("base64url");
    process.env.WEB_PUSH_SUBJECT = "mailto:support@tradelyx.com.ng";
    process.env.WEB_PUSH_SUBSCRIPTION_KEY = Buffer.alloc(32, 7).toString("base64");
    db.notification.findUnique.mockResolvedValue(notification());
    db.pushDelivery.findMany.mockResolvedValue([]);
    db.pushDelivery.create.mockResolvedValue({});
    db.pushDelivery.update.mockResolvedValue({});
    db.pushDelivery.updateMany.mockResolvedValue({ count: 1 });
    db.pushDelivery.findUnique.mockResolvedValue({ status: "FAILED", attempts: 3 });
    db.pushSubscription.deleteMany.mockResolvedValue({ count: 1 });
    mockedWebPush.sendNotification.mockResolvedValue({});
  });

  it("sends to every registered device without exposing subscription data in the payload", async () => {
    db.notification.findUnique.mockResolvedValue(notification([makeSubscription("phone"), makeSubscription("laptop")]));
    const result = await sendWebPushForNotification("notification-1");
    expect(result).toEqual({ sent: 2 });
    expect(mockedWebPush.sendNotification).toHaveBeenCalledTimes(2);
    const payload = JSON.parse(mockedWebPush.sendNotification.mock.calls[0][1] as string) as Record<string, unknown>;
    expect(payload).toMatchObject({ title: "New setup", url: "/signals/signal-1" });
    expect(JSON.stringify(payload)).not.toContain("fcm.googleapis.com");
  });

  it("deduplicates per notification and device", async () => {
    const keys = new Set<string>();
    db.pushDelivery.create.mockImplementation(async ({ data }: { data: { dedupeKey: string } }) => {
      if (keys.has(data.dedupeKey)) throw { code: "P2002" };
      keys.add(data.dedupeKey);
      return {};
    });
    await sendWebPushForNotification("notification-1");
    await sendWebPushForNotification("notification-1");
    expect(mockedWebPush.sendNotification).toHaveBeenCalledTimes(1);
  });

  it("retries transient provider failures and records the completed attempt count", async () => {
    mockedWebPush.sendNotification
      .mockRejectedValueOnce({ statusCode: 503 })
      .mockRejectedValueOnce({ statusCode: 503 })
      .mockResolvedValueOnce({});
    const result = await sendWebPushForNotification("notification-1");
    expect(result).toEqual({ sent: 1 });
    expect(mockedWebPush.sendNotification).toHaveBeenCalledTimes(3);
    expect(db.pushDelivery.update).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ status: "SENT", attempts: 3 }),
    }));
  });

  it("allows an authorized retry path to reclaim failed delivery rows without resending successful rows", async () => {
    db.pushDelivery.findUnique.mockResolvedValue({ status: "FAILED", attempts: 3 });
    const result = await sendWebPushForNotification("notification-1", { retryFailed: true });
    expect(result).toEqual({ sent: 1 });
    expect(db.pushDelivery.updateMany).toHaveBeenCalledWith(expect.objectContaining({
      where: expect.objectContaining({ status: "FAILED", attempts: { lt: 6 } }),
      data: expect.objectContaining({ status: "PENDING" }),
    }));

    db.pushDelivery.findUnique.mockResolvedValue({ status: "SENT", attempts: 1 });
    const duplicate = await sendWebPushForNotification("notification-1", { retryFailed: true });
    expect(duplicate).toEqual({ sent: 0 });
    expect(mockedWebPush.sendNotification).toHaveBeenCalledTimes(1);
  });

  it("removes expired endpoints and retains only a sanitized failure reason", async () => {
    mockedWebPush.sendNotification.mockRejectedValue({ statusCode: 410 });
    const result = await sendWebPushForNotification("notification-1");
    expect(result).toEqual({ sent: 0 });
    expect(db.pushSubscription.deleteMany).toHaveBeenCalledWith({ where: { id: "device-1", userId: "user-1" } });
    expect(db.pushDelivery.update).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ status: "FAILED", error: "Push endpoint expired" }),
    }));
  });
});

describe("quiet hours", () => {
  it("handles daytime and overnight ranges in the selected timezone", () => {
    const overnight = { quietHoursStart: "22:00", quietHoursEnd: "07:00", timeZone: "Africa/Lagos" };
    expect(isWithinQuietHours(overnight, new Date("2026-12-15T22:30:00.000Z"))).toBe(true);
    expect(isWithinQuietHours(overnight, new Date("2026-12-15T08:30:00.000Z"))).toBe(false);
    expect(isWithinQuietHours({ quietHoursStart: "09:00", quietHoursEnd: "17:00", timeZone: "Africa/Lagos" }, new Date("2026-12-15T10:00:00.000Z"))).toBe(true);
  });
});
