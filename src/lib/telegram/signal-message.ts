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

/** Personal bot signal message. Callers choose an audience before building the message. */
export function formatTelegramSignalMessage(input: TelegramSignalMessageInput): string {
  const reason = input.reason ? cleanLine(input.reason, 280) : "";
  const analysis = input.advancedAnalysis ? cleanLine(input.advancedAnalysis, 1100) : "";
  const note = input.updateNote ? cleanLine(input.updateNote, 280) : "";

  return [
    `TRADElyx ${input.title} · ${input.symbol} · ${input.market}`,
    `${input.direction} · ${input.timeframe} · ${input.access}`,
    input.statusLine ? cleanLine(input.statusLine, 300) : "",
    `Entry: ${input.entry}`,
    `SL: ${input.stopLoss}`,
    ...input.targets.map((target) => `TP${target.level}: ${target.price}`),
    input.resultLine ? cleanLine(input.resultLine, 300) : "",
    reason ? `Reason: ${reason}` : "",
    ...(input.audience === "PRO" && analysis ? [`Advanced analysis: ${analysis}`] : []),
    ...(input.audience === "PRO" ? input.riskRewardByTarget ?? [] : []),
    note ? `Update: ${note}` : "",
    input.url,
    "Educational analysis, not financial advice.",
  ].filter(Boolean).join("\n");
}
