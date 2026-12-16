import { NextResponse } from "next/server";
import { z } from "zod";
import { getApiUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db/client";
import { DEFAULT_NOTIFICATION_PREFERENCES, getWebPushPublicKey, isValidTimeZone } from "@/lib/push/server";
import { checkRateLimit } from "@/lib/auth/rate-limit";

const timeSchema = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).nullable();

const preferencesSchema = z.object({
  allEnabled: z.boolean(),
  signals: z.boolean(),
  signalUpdates: z.boolean(),
  marketNews: z.boolean(),
  announcements: z.boolean(),
  quietHoursStart: timeSchema,
  quietHoursEnd: timeSchema,
  timeZone: z.string().trim().min(1).max(100).refine(isValidTimeZone, "Enter a valid time zone, such as Africa/Lagos."),
}).superRefine((value, context) => {
  if ((value.quietHoursStart === null) !== (value.quietHoursEnd === null)) {
    context.addIssue({ code: "custom", message: "Set both quiet-hours times or leave both empty.", path: ["quietHoursEnd"] });
  }
  if (value.quietHoursStart && value.quietHoursStart === value.quietHoursEnd) {
    context.addIssue({ code: "custom", message: "Quiet-hours start and end must be different.", path: ["quietHoursEnd"] });
  }
});

function databaseUnavailable() {
  console.error("Push preference request failed during a database operation.");
  return NextResponse.json(
    { error: "Notification settings are temporarily unavailable. Please try again shortly." },
    { status: 503, headers: { "Retry-After": "5", "Cache-Control": "no-store" } },
  );
}

export async function GET() {
  try {
    const user = await getApiUser();
    if (!user) return NextResponse.json({ error: "Sign in to manage notifications." }, { status: 401 });
    if (!checkRateLimit(`push-preferences:${user.id}`, 30, 60_000).allowed) return NextResponse.json({ error: "Please wait before checking notification settings again." }, { status: 429 });
    const accountSettings = await prisma.user.findUnique({
      where: { id: user.id },
      select: {
        notificationPreference: true,
        _count: { select: { pushSubscriptions: true } },
      },
    });
    if (!accountSettings) return NextResponse.json({ error: "Sign in to manage notifications." }, { status: 401 });
    const publicKey = getWebPushPublicKey();
    return NextResponse.json({
      preferences: accountSettings.notificationPreference ?? DEFAULT_NOTIFICATION_PREFERENCES,
      deviceCount: accountSettings._count.pushSubscriptions,
      supportedByServer: Boolean(publicKey),
      publicKey,
    }, { headers: { "Cache-Control": "private, no-store" } });
  } catch {
    return databaseUnavailable();
  }
}

export async function PATCH(request: Request) {
  try {
    const user = await getApiUser();
    if (!user) return NextResponse.json({ error: "Sign in to manage notifications." }, { status: 401 });
    if (!checkRateLimit(`push-preferences:${user.id}`, 20, 60_000).allowed) return NextResponse.json({ error: "Please wait before changing notification settings again." }, { status: 429 });
    const body = await request.json().catch(() => null);
    const parsed = preferencesSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid notification preferences." }, { status: 400 });
    }

    const preferences = await prisma.notificationPreference.upsert({
      where: { userId: user.id },
      create: { userId: user.id, ...parsed.data },
      update: parsed.data,
    });
    return NextResponse.json({ preferences }, { headers: { "Cache-Control": "private, no-store" } });
  } catch {
    return databaseUnavailable();
  }
}
