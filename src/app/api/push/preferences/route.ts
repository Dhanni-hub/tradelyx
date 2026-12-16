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

export async function GET() {
  const user = await getApiUser();
  if (!user) return NextResponse.json({ error: "Sign in to manage notifications." }, { status: 401 });
  if (!checkRateLimit(`push-preferences:${user.id}`, 30, 60_000).allowed) return NextResponse.json({ error: "Please wait before checking notification settings again." }, { status: 429 });
  const [preferences, deviceCount] = await Promise.all([
    prisma.notificationPreference.findUnique({ where: { userId: user.id } }),
    prisma.pushSubscription.count({ where: { userId: user.id } }),
  ]);
  return NextResponse.json({
    preferences: preferences ?? DEFAULT_NOTIFICATION_PREFERENCES,
    deviceCount,
    supportedByServer: Boolean(getWebPushPublicKey()),
    publicKey: getWebPushPublicKey(),
  });
}

export async function PATCH(request: Request) {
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
  return NextResponse.json({ preferences });
}
