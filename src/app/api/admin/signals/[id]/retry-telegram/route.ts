import { NextResponse } from "next/server";
import { getApiUser, hasPermission } from "@/lib/auth/session";
import { prisma } from "@/lib/db/client";
import { postSignalToTelegram, type TelegramPostEvent } from "@/lib/telegram/signal-posts";
import { z } from "zod";

const retrySchema = z.object({ event: z.enum(["PUBLISHED", "CLOSED", "CANCELLED"]) });
const CLOSED_STATUSES = ["TP1_HIT", "TP2_HIT", "TP3_HIT", "SL_HIT", "CLOSED_MANUAL", "COMPLETED"] as const;

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await getApiUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!(await hasPermission(user.id, "signals.publish"))) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = retrySchema.safeParse(await request.json().catch(() => null));
  if (!body.success) return NextResponse.json({ error: "Invalid Telegram event" }, { status: 400 });

  const { id } = await context.params;
  const signal = await prisma.signal.findUnique({
    where: { id },
    select: { status: true, publishedAt: true },
  });
  if (!signal?.publishedAt) return NextResponse.json({ error: "Published signal not found" }, { status: 404 });

  const event = body.data.event satisfies TelegramPostEvent;
  if (event === "CANCELLED" && signal.status !== "CANCELLED") {
    return NextResponse.json({ error: "Cancellation event does not match the signal state" }, { status: 409 });
  }
  if (event === "CLOSED" && !CLOSED_STATUSES.includes(signal.status as (typeof CLOSED_STATUSES)[number])) {
    return NextResponse.json({ error: "Closed event does not match the signal state" }, { status: 409 });
  }

  const previous = await prisma.signalTelegramPost.findUnique({
    where: { signalId_event: { signalId: id, event } },
    select: { status: true },
  });
  if (previous?.status !== "FAILED") {
    return NextResponse.json({ error: "Only failed Telegram deliveries can be retried" }, { status: 409 });
  }

  await postSignalToTelegram(id, event);
  const latest = await prisma.signalTelegramPost.findUnique({
    where: { signalId_event: { signalId: id, event } },
    select: { status: true },
  });
  if (latest?.status !== "SENT") {
    return NextResponse.json({ error: "Telegram delivery retry failed. Check the delivery status and try again." }, { status: 502 });
  }
  return NextResponse.json({ ok: true });
}
