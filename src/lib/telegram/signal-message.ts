export interface TelegramSignalMessageInput {
  title: string;
  symbol: string;
  market: string;
  direction: string;
  access: "FREE" | "PRO";
  audience: "FREE" | "PRO";
  timeframe: string;
  entry: string;
  stopLoss: string;
  targets: Array<{ level: number; price: string }>;
  reason?: string | null;
  advancedAnalysis?: string | null;
  riskRewardByTarget?: string[];
  statusLine?: string;
  resultLine?: string;
  updateNote?: string | null;
  url: string;
}

function cleanLine(value: string, maxLength: number) {
  return value.replace(/[\r\n]+/g, " ").replace(/\s+/g, " ").trim().slice(0, maxLength);
}

function marketEmoji(market: string) {
  if (market === "FOREX") return "💱";
  if (market === "CRYPTO") return "₿";
  if (market === "STOCKS") return "📈";
  return "📊";
}

function eventEmoji(title: string, statusLine?: string) {
  const event = `${title} ${statusLine ?? ""}`.toLowerCase();
  if (event.includes("cancel")) return "🚫";
  if (event.includes("result") || event.includes("closed")) {
    if (event.includes("stop loss") || event.includes("loss")) return "🛑";
    if (event.includes("breakeven")) return "⚖️";
    return "🏁";
  }
  if (event.includes("update")) return "🔄";
  if (event.includes("publish") || event.includes("active")) return "📣";
  return "📊";
}

/** Personal bot signal message. Callers choose an audience before building the message. */
export function formatTelegramSignalMessage(input: TelegramSignalMessageInput): string {
  const reason = input.reason ? cleanLine(input.reason, 280) : "";
  const analysis = input.advancedAnalysis ? cleanLine(input.advancedAnalysis, 1100) : "";
  const note = input.updateNote ? cleanLine(input.updateNote, 280) : "";

  const directionEmoji = input.direction === "BUY" ? "🟢⬆️" : "🔴⬇️";
  const accessLabel = input.access === "PRO" ? "⭐ PRO" : "🆓 FREE";
  const status = input.statusLine ? cleanLine(input.statusLine, 300) : "";
  const resultPrefix = input.resultLine?.includes("-") ? "🔻" : "✅";

  return [
    `${eventEmoji(input.title, status)} TRADElyx · ${cleanLine(input.title, 60).toUpperCase()}`,
    `${marketEmoji(input.market)} ${cleanLine(input.symbol, 30)} · ${cleanLine(input.market, 20)} · ${directionEmoji} ${cleanLine(input.direction, 10)}`,
    `⏱️ ${cleanLine(input.timeframe, 20)} · ${accessLabel}`,
    status ? `📌 ${status}` : "",
    `📍 Entry: ${input.entry}`,
    `🛑 Stop loss: ${input.stopLoss}`,
    ...input.targets.map((target) => `🎯 TP${target.level}: ${target.price}`),
    input.resultLine ? `${resultPrefix} ${cleanLine(input.resultLine, 300)}` : "",
    reason ? `💡 Reason: ${reason}` : "",
    ...(input.audience === "PRO" && analysis ? [`🧠 Advanced analysis: ${analysis}`] : []),
    ...(input.audience === "PRO" ? (input.riskRewardByTarget ?? []).map((line) => `📐 ${line}`) : []),
    note ? `📝 Update: ${note}` : "",
    `🔗 ${input.url}`,
    "⚠️ Educational analysis, not financial advice.",
  ].filter(Boolean).join("\n");
}
