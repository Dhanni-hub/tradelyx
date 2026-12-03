import { prisma } from "@/lib/db/client";
import { formatSignalPrice } from "@/lib/signals/format-price";

type PostEvent = "PUBLISHED" | "CLOSED";

function formatResult(outcome: string, resultR: number | null) {
  if (outcome === "STOP_LOSS") return "SL hit -1R";
  if (outcome === "TP1" || outcome === "TP2" || outcome === "TP3") {
    return `${outcome} hit ${resultR === null ? "" : `${resultR >= 0 ? "+" : ""}${resultR.toFixed(1)}R`}`.trim();
  }
  if (outcome === "BREAKEVEN") return "Breakeven 0R";
  return `Manually closed ${resultR === null ? "" : `${resultR >= 0 ? "+" : ""}${resultR.toFixed(1)}R`}`.trim();
}

async function buildMessage(signalId: string, event: PostEvent) {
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
  if (event === "CLOSED") {
    return `${signal.instrument.symbol} · ${signal.market.code} · ${signal.direction}\n${formatResult(signal.outcome, signal.resultR === null ? null : Number(signal.resultR))}\n${signalUrl}\nEducational analysis, not financial advice.`;
  }

  if (signal.accessTier === "PRO") {
    return `${signal.instrument.symbol} · ${signal.market.code} · ${signal.direction}\nFull levels for Pro members\n${signalUrl}`;
  }

  const price = (value: { toString(): string }) => formatSignalPrice(value.toString(), signal.market.code, signal.instrument.symbol, signal.instrument.pipDecimal);
  const entry = `Entry: ${price(signal.entryPrice)}${signal.entryPriceHigh ? ` – ${price(signal.entryPriceHigh)}` : ""}`;
  const targets = signal.targets.map((target) => `TP${target.level}: ${price(target.price)}`).join("\n");
  const reason = signal.reason?.replace(/[\r\n]+/g, " ").trim();
  return [
    `${signal.instrument.symbol} · ${signal.market.code} · ${signal.direction}`,
    entry,
    `SL: ${price(signal.stopLoss)}`,
    targets,
    `Timeframe: ${signal.timeframe}`,
    ...(reason ? [`Reason: ${reason}`] : []),
    "Educational analysis, not financial advice.",
  ].join("\n");
}

/** Best-effort Telegram delivery. A unique database row prevents duplicate posts per event. */
export async function postSignalToTelegram(signalId: string, event: PostEvent): Promise<void> {
  let claimed = false;
  try {
    const token = process.env.TELEGRAM_BOT_TOKEN;
    const chatId = process.env.TELEGRAM_CHANNEL_ID;
    if (!token || !chatId) {
      console.error(`Telegram ${event.toLowerCase()} post skipped: required bot configuration is missing.`);
      return;
    }

    await prisma.signalTelegramPost.create({ data: { signalId, event, status: "PENDING" } });
    claimed = true;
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
    if (error && typeof error === "object" && "code" in error && error.code === "P2002") return;
    const message = error instanceof Error ? error.message : "Unknown Telegram delivery failure";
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
