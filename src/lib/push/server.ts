import { randomUUID } from "node:crypto";
import { sendNotification, setVapidDetails } from "web-push";
import { prisma } from "@/lib/db/client";
import { decryptPushSecret, isPushEncryptionConfigured } from "@/lib/push/crypto";

export type PushCategory = "SIGNALS" | "SIGNAL_UPDATES" | "MARKET_NEWS" | "ANNOUNCEMENTS";

const MAX_PUSH_NOTIFICATIONS_PER_DAY = 10;

export const DEFAULT_NOTIFICATION_PREFERENCES = {
  allEnabled: true,
  signals: true,
  signalUpdates: true,
  marketNews: true,
  announcements: true,
  quietHoursStart: null as string | null,
  quietHoursEnd: null as string | null,
  timeZone: "Africa/Lagos",
};

interface VapidConfig {
  publicKey: string;
  privateKey: string;
  subject: string;
}

function getVapidConfig(): VapidConfig | null {
  const publicKey = process.env.WEB_PUSH_VAPID_PUBLIC_KEY?.trim();
  const privateKey = process.env.WEB_PUSH_VAPID_PRIVATE_KEY?.trim();
  const subject = process.env.WEB_PUSH_SUBJECT?.trim();
  if (!publicKey || !privateKey || !subject || !isPushEncryptionConfigured()) return null;
  const validSubject = subject.startsWith("mailto:")
    ? /^mailto:[^\s@]+@[^\s@]+$/.test(subject)
    : (() => {
        try {
          const url = new URL(subject);
          return url.protocol === "https:" && Boolean(url.hostname) && !url.username && !url.password;
        } catch {
          return false;
        }
      })();
  if (!validSubject) return null;
  if (!/^[A-Za-z0-9_-]+$/.test(publicKey) || Buffer.from(publicKey, "base64url").length !== 65 || Buffer.from(publicKey, "base64url").toString("base64url") !== publicKey) return null;
  if (!/^[A-Za-z0-9_-]+$/.test(privateKey) || Buffer.from(privateKey, "base64url").length !== 32 || Buffer.from(privateKey, "base64url").toString("base64url") !== privateKey) return null;
  return { publicKey, privateKey, subject };
}

export function getWebPushPublicKey() {
  return getVapidConfig()?.publicKey ?? null;
}

export function isWebPushConfigured() {
  return getVapidConfig() !== null;
}

function initializeWebPush(config: VapidConfig) {
  setVapidDetails(config.subject, config.publicKey, config.privateKey);
}

export function isValidTimeZone(timeZone: string) {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone }).format(new Date());
    return true;
  } catch {
    return false;
  }
}

function parseClock(value: string | null | undefined) {
  if (!value || !/^([01]\d|2[0-3]):[0-5]\d$/.test(value)) return null;
  const [hour, minute] = value.split(":").map(Number);
  return hour * 60 + minute;
}

export function isWithinQuietHours(
  preferences: Pick<typeof DEFAULT_NOTIFICATION_PREFERENCES, "quietHoursStart" | "quietHoursEnd" | "timeZone">,
  now = new Date(),
) {
  const start = parseClock(preferences.quietHoursStart);
  const end = parseClock(preferences.quietHoursEnd);
  if (start === null || end === null || start === end || !isValidTimeZone(preferences.timeZone)) return false;

  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: preferences.timeZone,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const hour = Number(parts.find((part) => part.type === "hour")?.value ?? 0);
  const minute = Number(parts.find((part) => part.type === "minute")?.value ?? 0);
  const localMinute = hour * 60 + minute;
  return start < end
    ? localMinute >= start && localMinute < end
    : localMinute >= start || localMinute < end;
}

function preferenceAllows(preferences: typeof DEFAULT_NOTIFICATION_PREFERENCES, category: PushCategory) {
  if (!preferences.allEnabled) return false;
  if (category === "SIGNALS") return preferences.signals;
  if (category === "SIGNAL_UPDATES") return preferences.signalUpdates;
  if (category === "MARKET_NEWS") return preferences.marketNews;
  return preferences.announcements;
}

function errorStatus(error: unknown) {
  if (!error || typeof error !== "object" || !("statusCode" in error)) return null;
  const status = Number(error.statusCode);
  return Number.isInteger(status) ? status : null;
}

async function sendToSubscription(
  subscription: {
    id: string;
    userId: string;
    endpointCiphertext: string;
    p256dhCiphertext: string;
    authCiphertext: string;
  },
  payload: { title: string; body: string; url: string; tag: string },
  dedupeKey: string,
  notificationId: string | null,
  retryFailed = false,
) {
  let startingAttempts = 0;
  try {
    if (retryFailed) {
      const existing = await prisma.pushDelivery.findUnique({
        where: { dedupeKey },
        select: { status: true, attempts: true },
      });
      if (!existing || existing.status !== "FAILED" || existing.attempts >= 6) return "DUPLICATE" as const;
      const claimed = await prisma.pushDelivery.updateMany({
        where: { dedupeKey, status: "FAILED", attempts: { lt: 6 } },
        data: { status: "PENDING", error: null },
      });
      if (claimed.count !== 1) return "DUPLICATE" as const;
      startingAttempts = existing.attempts;
    } else {
      await prisma.pushDelivery.create({
        data: { userId: subscription.userId, subscriptionId: subscription.id, notificationId, dedupeKey, status: "PENDING", attempts: 0 },
      });
    }
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "P2002") return "DUPLICATE" as const;
    throw error;
  }

  let attempts = 0;
  let lastError: unknown;
  const lastAttempt = Math.min(startingAttempts + 3, 6);
  for (let attempt = startingAttempts + 1; attempt <= lastAttempt; attempt += 1) {
    attempts = attempt;
    try {
      const endpoint = decryptPushSecret(subscription.endpointCiphertext);
      const p256dh = decryptPushSecret(subscription.p256dhCiphertext);
      const auth = decryptPushSecret(subscription.authCiphertext);
      await sendNotification(
        { endpoint, keys: { p256dh, auth } },
        JSON.stringify(payload),
        { TTL: 3600, urgency: "normal" },
      );
      await prisma.pushDelivery.update({
        where: { dedupeKey },
        data: { status: "SENT", attempts: attempt, sentAt: new Date(), error: null },
      });
      return "SENT" as const;
    } catch (error) {
      lastError = error;
      const status = errorStatus(error);
      if (status === 404 || status === 410) {
        await prisma.pushDelivery.update({
          where: { dedupeKey },
          data: { status: "FAILED", attempts: attempt, error: "Push endpoint expired" },
        }).catch(() => undefined);
        await prisma.pushSubscription.deleteMany({
          where: { id: subscription.id, userId: subscription.userId },
        });
        return "EXPIRED" as const;
      }
      const retryable = status === null || status === 408 || status === 429 || status >= 500;
      if (!retryable || attempt === lastAttempt) break;
      await new Promise((resolve) => setTimeout(resolve, (attempt - startingAttempts) * 200));
    }
  }

  const status = errorStatus(lastError);
  await prisma.pushDelivery.update({
    where: { dedupeKey },
    data: {
      status: "FAILED",
      attempts,
      error: status ? `Push provider returned HTTP ${status}` : "Web Push delivery failed after retries",
    },
  }).catch(() => undefined);
  console.error("Web Push delivery failed after retries; subscription details were withheld.");
  return "FAILED" as const;
}

/** Sends a stored notification to its eligible, preference-enabled subscriptions. */
export async function sendWebPushForNotification(notificationId: string, options: { retryFailed?: boolean } = {}) {
  const config = getVapidConfig();
  if (!config) return { sent: 0, skipped: "not-configured" as const };

  try {
    initializeWebPush(config);
    const notification = await prisma.notification.findUnique({
      where: { id: notificationId },
      include: {
        deliveries: {
          include: {
            user: {
              select: {
                id: true,
                isActive: true,
                notificationPreference: true,
                pushSubscriptions: {
                  select: {
                    id: true,
                    userId: true,
                    endpointCiphertext: true,
                    p256dhCiphertext: true,
                    authCiphertext: true,
                  },
                },
              },
            },
          },
        },
      },
    });
    if (!notification) return { sent: 0, skipped: "notification-missing" as const };

    let sent = 0;
    const title = notification.title.slice(0, 120);
    const body = notification.category === "MARKET_NEWS" && notification.sourceName
      ? `${notification.body}\nSource: ${notification.sourceName}`.slice(0, 240)
      : notification.body.slice(0, 240);
    const payload = {
      title,
      body,
      url: notification.signalId ? `/signals/${notification.signalId}` : "/notifications",
      tag: `tradelyx:${notification.id}`,
    };

    const dailyCountByUser = new Map<string, number>();
    const dayStart = new Date();
    dayStart.setHours(0, 0, 0, 0);

    for (const delivery of notification.deliveries) {
      const user = delivery.user;
      if (!user.isActive || user.pushSubscriptions.length === 0) continue;
      const savedPreferences = user.notificationPreference;
      const preferences = savedPreferences
        ? { ...DEFAULT_NOTIFICATION_PREFERENCES, ...savedPreferences }
        : DEFAULT_NOTIFICATION_PREFERENCES;
      if (!preferenceAllows(preferences, notification.category)) continue;

      let dailyCount = dailyCountByUser.get(user.id);
      if (dailyCount === undefined) {
        const recent = await prisma.pushDelivery.findMany({
          where: {
            status: "SENT",
            sentAt: { gte: dayStart },
            userId: user.id,
          },
          select: { notificationId: true },
        });
        dailyCount = new Set(recent.map((row) => row.notificationId).filter(Boolean)).size;
        dailyCountByUser.set(user.id, dailyCount);
      }

      let sentForNotification = false;
      for (const subscription of user.pushSubscriptions) {
        const dedupeKey = `${notification.id}:${subscription.id}`;
        if (isWithinQuietHours(preferences) || dailyCount >= MAX_PUSH_NOTIFICATIONS_PER_DAY) {
          try {
            await prisma.pushDelivery.create({
              data: { userId: user.id, subscriptionId: subscription.id, notificationId: notification.id, dedupeKey, status: "SUPPRESSED", attempts: 0 },
            });
          } catch (error) {
            if (!(error && typeof error === "object" && "code" in error && error.code === "P2002")) throw error;
          }
          continue;
        }

        const result = await sendToSubscription(subscription, payload, dedupeKey, notification.id, options.retryFailed === true);
        if (result === "SENT") {
          sent += 1;
          sentForNotification = true;
        }
      }
      if (sentForNotification) dailyCount += 1;
      dailyCountByUser.set(user.id, dailyCount);
    }
    return { sent };
  } catch (error) {
    console.error("Web Push notification processing failed:", error instanceof Error ? error.name : "Unknown error");
    return { sent: 0, skipped: "delivery-error" as const };
  }
}

/** Explicit, authenticated settings-page test; only the requesting user's devices receive it. */
export async function sendWebPushTest(userId: string) {
  const config = getVapidConfig();
  if (!config) return { sent: 0, reason: "not-configured" as const };
  initializeWebPush(config);
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { pushSubscriptions: { select: {
      id: true,
      userId: true,
      endpointCiphertext: true,
      p256dhCiphertext: true,
      authCiphertext: true,
    } } },
  });
  if (!user?.pushSubscriptions.length) return { sent: 0, reason: "no-subscriptions" as const };

  let sent = 0;
  const testId = randomUUID();
  for (const subscription of user.pushSubscriptions) {
    const result = await sendToSubscription(
      subscription,
      { title: "TRADElyx notifications are on", body: "This test confirms this device can receive push alerts.", url: "/settings", tag: `tradelyx:test:${testId}` },
      `test:${testId}:${subscription.id}`,
      null,
    );
    if (result === "SENT") sent += 1;
  }
  return { sent, reason: sent ? undefined : "delivery-failed" as const };
}
