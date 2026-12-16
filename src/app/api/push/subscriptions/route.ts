import { NextResponse } from "next/server";
import { z } from "zod";
import { getApiUser } from "@/lib/auth/session";
import { checkRateLimit } from "@/lib/auth/rate-limit";
import { prisma } from "@/lib/db/client";
import { encryptPushSecret, hashPushEndpoint } from "@/lib/push/crypto";
import { isWebPushConfigured } from "@/lib/push/server";

const subscriptionSchema = z.object({
  endpoint: z.string().url().max(2048).refine(isAllowedPushEndpoint, "Push endpoint must use a supported public push service over HTTPS."),
  expirationTime: z.number().finite().positive().nullable().optional(),
  keys: z.object({
    p256dh: z.string().min(40).max(256).regex(/^[A-Za-z0-9_-]+$/).refine((value) => Buffer.from(value, "base64url").length === 65 && Buffer.from(value, "base64url").toString("base64url") === value),
    auth: z.string().min(16).max(128).regex(/^[A-Za-z0-9_-]+$/).refine((value) => Buffer.from(value, "base64url").length === 16 && Buffer.from(value, "base64url").toString("base64url") === value),
  }),
});

const MAX_PUSH_DEVICES_PER_ACCOUNT = 20;

function isAllowedPushEndpoint(value: string) {
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.username || url.password || url.port) return false;
    const host = url.hostname.toLowerCase();
    return host === "fcm.googleapis.com"
      || host === "updates.push.services.mozilla.com"
      || host === "web.push.apple.com"
      || host === "notify.windows.com"
      || host.endsWith(".notify.windows.com");
  } catch {
    return false;
  }
}

export async function POST(request: Request) {
  const user = await getApiUser();
  if (!user) return NextResponse.json({ error: "Sign in to enable push notifications." }, { status: 401 });
  if (!isWebPushConfigured()) return NextResponse.json({ error: "Web Push is not configured on this server." }, { status: 503 });
  if (!checkRateLimit(`push-subscribe:${user.id}`, 12, 60_000).allowed) {
    return NextResponse.json({ error: "Please wait before changing this device's push subscription again." }, { status: 429 });
  }

  const body = await request.json().catch(() => null);
  const parsed = subscriptionSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid push subscription." }, { status: 400 });

  try {
    const subscription = parsed.data;
    const endpointHash = hashPushEndpoint(subscription.endpoint);
    const existing = await prisma.pushSubscription.findUnique({
      where: { endpointHash },
      select: { id: true, userId: true },
    });
    if (existing && existing.userId !== user.id) {
      return NextResponse.json({ error: "This browser device is linked to another account. Disconnect it there before linking it here." }, { status: 409 });
    }
    if (!existing && await prisma.pushSubscription.count({ where: { userId: user.id } }) >= MAX_PUSH_DEVICES_PER_ACCOUNT) {
      return NextResponse.json({ error: `A maximum of ${MAX_PUSH_DEVICES_PER_ACCOUNT} devices can be connected to one account.` }, { status: 429 });
    }
    await prisma.pushSubscription.upsert({
      where: { endpointHash },
      create: {
        userId: user.id,
        endpointHash,
        endpointCiphertext: encryptPushSecret(subscription.endpoint),
        p256dhCiphertext: encryptPushSecret(subscription.keys.p256dh),
        authCiphertext: encryptPushSecret(subscription.keys.auth),
        expiresAt: subscription.expirationTime ? new Date(subscription.expirationTime) : null,
      },
      update: {
        userId: user.id,
        endpointCiphertext: encryptPushSecret(subscription.endpoint),
        p256dhCiphertext: encryptPushSecret(subscription.keys.p256dh),
        authCiphertext: encryptPushSecret(subscription.keys.auth),
        expiresAt: subscription.expirationTime ? new Date(subscription.expirationTime) : null,
      },
    });
    const count = await prisma.pushSubscription.count({ where: { userId: user.id } });
    return NextResponse.json({ registered: true, deviceCount: count }, { status: 201 });
  } catch (error) {
    console.error("Could not store Web Push subscription:", error instanceof Error ? error.name : "Unknown error");
    return NextResponse.json({ error: "Could not save this device's push subscription." }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const user = await getApiUser();
  if (!user) return NextResponse.json({ error: "Sign in to manage push notifications." }, { status: 401 });
  if (!checkRateLimit(`push-unsubscribe:${user.id}`, 12, 60_000).allowed) {
    return NextResponse.json({ error: "Please wait before changing this device's push subscription again." }, { status: 429 });
  }

  const body = await request.json().catch(() => ({})) as { endpoint?: unknown; allDevices?: unknown };
  if (body.allDevices === true) {
    const result = await prisma.pushSubscription.deleteMany({ where: { userId: user.id } });
    return NextResponse.json({ removed: result.count });
  }
  if (typeof body.endpoint !== "string" || body.endpoint.length > 2048) {
    return NextResponse.json({ error: "A valid subscription endpoint is required." }, { status: 400 });
  }

  const endpointHash = hashPushEndpoint(body.endpoint);
  const result = await prisma.pushSubscription.deleteMany({ where: { userId: user.id, endpointHash } });
  return NextResponse.json({ removed: result.count });
}
