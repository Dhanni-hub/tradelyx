import { prisma } from "@/lib/db/client";
import { formatSignalPrice } from "@/lib/signals/format-price";
import type { Market } from "@/types";

export type TelegramPostEvent = "PUBLISHED" | "CLOSED" | "CANCELLED";

interface ChannelSignal {
  accessTier: "FREE" | "PRO";
  direction: "BUY" | "SELL";
  outcome: string;
  cancelReason?: string | null;
  resultR: { toString(): string } | null;
  reason: string | null;
  timeframe: string;
  entryPrice: { toString(): string };
  entryPriceHigh: { toString(): string } | null;
  stopLoss: { toString(): string };
  market: { code: Market };
  instrument: { symbol: string; pipDecimal: number };
  targets: Array<{ level: number; price: { toString(): string } }>;
}

function formatResult(outcome: string, resultR: number | null) {
  if (outcome === "STOP_LOSS") return "SL hit -1R";
  if (outcome === "TP1" || outcome === "TP2" || outcome === "TP3") {
    return `${outcome} hit ${resultR === null ? "" : `${resultR >= 0 ? "+" : ""}${resultR.toFixed(1)}R`}`.trim();
  }
  if (outcome === "BREAKEVEN") return "Breakeven 0R";
  return `Manually closed ${resultR === null ? "" : `${resultR >= 0 ? "+" : ""}${resultR.toFixed(1)}R`}`.trim();
}

function marketEmoji(market: string) {
  if (market === "FOREX") return "💱";
  if (market === "CRYPTO") return "₿";
  if (market === "STOCKS") return "📈";
  return "📊";
}

/** Public channel formatting; Pro levels are never included in a channel post. */
export function formatTelegramChannelSignalMessage(signal: ChannelSignal, event: TelegramPostEvent, signalUrl: string) {
  const directionEmoji = signal.direction === "BUY" ? "🟢⬆️" : "🔴⬇️";
  const headline = `${marketEmoji(signal.market.code)} ${signal.instrument.symbol} · ${signal.market.code} · ${directionEmoji} ${signal.direction}`;

  if (event === "CANCELLED") {
    return [
      "🚫 TRADElyx · SIGNAL CANCELLED",
      headline,
      "This published setup was cancelled.",
      ...(signal.cancelReason ? [`Reason: ${signal.cancelReason.replace(/[\r\n]+/g, " ").trim()}`] : []),
      `🔗 ${signalUrl}`,
      "⚠️ Educational analysis, not financial advice.",
    ].join("\n");
  }

  if (event === "CLOSED") {
    const resultEmoji = signal.outcome === "STOP_LOSS" ? "🛑" : signal.outcome === "BREAKEVEN" ? "⚖️" : "🏁";
    return [
      "🏁 TRADElyx · SIGNAL RESULT",
      headline,
      `${resultEmoji} ${formatResult(signal.outcome, signal.resultR === null ? null : Number(signal.resultR))}`,
      `🔗 ${signalUrl}`,
      "⚠️ Educational analysis, not financial advice.",
    ].join("\n");
  }

  if (signal.accessTier === "PRO") {
    return [
      "📣 TRADElyx · NEW PRO SIGNAL",
      headline,
      "🔒 Full levels for Pro members",
      `🔗 ${signalUrl}`,
      "⚠️ Educational analysis, not financial advice.",
    ].join("\n");
  }

  const price = (value: { toString(): string }) => formatSignalPrice(value.toString(), signal.market.code, signal.instrument.symbol, signal.instrument.pipDecimal);
  const entry = `${price(signal.entryPrice)}${signal.entryPriceHigh ? ` – ${price(signal.entryPriceHigh)}` : ""}`;
  const reason = signal.reason?.replace(/[\r\n]+/g, " ").trim();
  return [
    "📣 TRADElyx · NEW FREE SIGNAL",
    headline,
    `⏱️ Timeframe: ${signal.timeframe}`,
    `📍 Entry: ${entry}`,
    `🛑 SL: ${price(signal.stopLoss)}`,
    ...signal.targets.map((target) => `🎯 TP${target.level}: ${price(target.price)}`),
    ...(reason ? [`💡 Reason: ${reason}`] : []),
    `🔗 ${signalUrl}`,
    "⚠️ Educational analysis, not financial advice.",
  ].join("\n");
}

async function buildMessage(signalId: string, event: TelegramPostEvent) {
  const signal = await prisma.signal.findUnique({
    where: { id: signalId },
    include: {
      market: { select: { code: true } },
      instrument: { select: { symbol: true, pipDecimal: true } },
      targets: { orderBy: { level: "asc" } },
    },
  });
  if (!signal) throw new Error("Signal not found for Telegram post");

  const baseUrl = (process.env.APP_URL ?? "").replace(/\/$/, "");
  const signalUrl = `${baseUrl}/signals/${signal.id}`;
  return formatTelegramChannelSignalMessage(signal as ChannelSignal, event, signalUrl);
}

/** Best-effort Telegram delivery. A unique database row prevents duplicate posts per event. */
export async function postSignalToTelegram(signalId: string, event: TelegramPostEvent): Promise<void> {
  let claimed = false;
  let token: string | undefined;
  try {
    token = process.env.TELEGRAM_BOT_TOKEN;
    const chatId = process.env.TELEGRAM_CHANNEL_ID;
    if (!token || !chatId) {
      console.error(`Telegram ${event.toLowerCase()} post skipped: required bot configuration is missing.`);
      return;
    }

    try {
      await prisma.signalTelegramPost.create({ data: { signalId, event, status: "PENDING" } });
      claimed = true;
    } catch (error) {
      if (!(error && typeof error === "object" && "code" in error && error.code === "P2002")) throw error;
      const retry = await prisma.signalTelegramPost.updateMany({
        where: { signalId, event, status: "FAILED" },
        data: { status: "PENDING", error: null },
      });
      if (retry.count !== 1) return;
      claimed = true;
    }
    const text = await buildMessage(signalId, event);
    const response = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: chatId, text, disable_web_page_preview: false }),
      signal: AbortSignal.timeout(8000),
    });
    const result = await response.json().catch(() => null) as {
      ok?: boolean;
      description?: string;
      result?: { message_id?: number };
    } | null;
    if (!response.ok || !result?.ok) throw new Error(result?.description ?? `Telegram returned HTTP ${response.status}`);

    await prisma.signalTelegramPost.update({
      where: { signalId_event: { signalId, event } },
      data: { status: "SENT", telegramMessageId: result.result?.message_id?.toString(), sentAt: new Date(), error: null },
    });
  } catch (error) {
    const rawMessage = error instanceof Error ? error.message : "Unknown Telegram delivery failure";
    const message = token ? rawMessage.replaceAll(token, "[redacted]") : rawMessage;
    try {
      if (claimed) await prisma.signalTelegramPost.updateMany({
        where: { signalId, event, status: "PENDING" },
        data: { status: "FAILED", error: message.slice(0, 2000) },
      });
    } catch {
      // A missing migration or database outage must not prevent signal workflows.
    }
    console.error(`Telegram ${event.toLowerCase()} post failed for signal ${signalId}:`, message);
  }
}
