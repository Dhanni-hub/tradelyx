import { createHash, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/client";
import { sendTelegramChatMessage } from "@/lib/telegram/member-updates";
import { recordSiteMetric } from "@/lib/analytics/site-metrics";

interface TelegramUpdate {
  message?: {
    text?: string;
    chat?: { id?: number; type?: string };
  };
}

function secretMatches(received: string | null, expected: string | undefined) {
  if (!received || !expected) return false;
  const a = Buffer.from(received);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function POST(request: Request) {
  if (!process.env.TELEGRAM_BOT_TOKEN || !process.env.TELEGRAM_WEBHOOK_SECRET) {
    return NextResponse.json({ error: "Webhook is not configured" }, { status: 503 });
  }
  if (!secretMatches(request.headers.get("x-telegram-bot-api-secret-token"), process.env.TELEGRAM_WEBHOOK_SECRET)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const update = await request.json().catch(() => null) as TelegramUpdate | null;
  const message = update?.message;
  const text = message?.text?.trim() ?? "";
  const chatId = message?.chat?.id;
  if (typeof chatId !== "number" || message?.chat?.type !== "private") return NextResponse.json({ ok: true });

  const startCommand = text.match(/^\/start(?:@\w+)?(?:\s+(.+))?$/);
  if (startCommand) {
    const token = startCommand[1]?.trim();
    if (!token) {
      await sendTelegramChatMessage(
        String(chatId),
        "Welcome to TRADElyx updates. To connect this Telegram account, sign in at https://www.tradelyx.com.ng, open Profile, and choose Activate Telegram. You can disconnect at any time with /stop."
      );
      return NextResponse.json({ ok: true });
    }
    if (!/^[A-Za-z0-9_-]{20,100}$/.test(token)) {
      await sendTelegramChatMessage(String(chatId), "Open the Telegram connect link from your TRADElyx profile to activate updates.");
      return NextResponse.json({ ok: true });
    }
    const hash = createHash("sha256").update(token).digest("hex");
    const account = await prisma.user.findFirst({ where: { telegramLinkHash: hash, telegramLinkExpiresAt: { gt: new Date() }, isActive: true }, select: { id: true } });
    if (!account) {
      await sendTelegramChatMessage(String(chatId), "That connect link expired. Generate a fresh one from your TRADElyx profile.");
      return NextResponse.json({ ok: true });
    }
    try {
      const linked = await prisma.user.updateMany({
        where: { id: account.id, telegramLinkHash: hash, telegramLinkExpiresAt: { gt: new Date() } },
        data: { telegramChatId: String(chatId), telegramLinkedAt: new Date(), telegramLinkHash: null, telegramLinkExpiresAt: null },
      });
      if (linked.count === 1) {
        await recordSiteMetric("telegram_connection");
        await sendTelegramChatMessage(String(chatId), "TRADElyx Telegram updates are now active. Send /stop at any time to disconnect.");
      }
    } catch (error) {
      if ((error as { code?: string })?.code !== "P2002") {
        console.error("Telegram account linking failed:", error instanceof Error ? error.message : "Unknown error");
        return NextResponse.json({ error: "Could not link Telegram account" }, { status: 500 });
      }
      console.error("Telegram account linking failed:", error instanceof Error ? error.message : "Unknown error");
      await sendTelegramChatMessage(String(chatId), "This Telegram chat is already connected to another TRADElyx account.");
    }
  } else if (/^\/stop(?:@\w+)?(?:\s|$)/.test(text)) {
    const result = await prisma.user.updateMany({ where: { telegramChatId: String(chatId) }, data: { telegramChatId: null, telegramLinkedAt: null } });
    if (result.count) await sendTelegramChatMessage(String(chatId), "TRADElyx Telegram updates are disconnected.");
  }
  return NextResponse.json({ ok: true });
}
