import { describe, expect, it } from "vitest";
import { getSignalTelegramAudienceWhere } from "@/lib/telegram/signal-audience";
import { formatTelegramSignalMessage } from "@/lib/telegram/signal-message";

const messageInput = {
  title: "signal update",
  symbol: "EURUSD",
  market: "FOREX",
  direction: "BUY",
  access: "FREE" as const,
  timeframe: "4H",
  entry: "1.0850",
  stopLoss: "1.0800",
  targets: [{ level: 1, price: "1.0950" }],
  reason: "Support retest",
  advancedAnalysis: "Momentum confirmation and invalidation context",
  riskRewardByTarget: ["TP1 R:R: 1:2.00"],
  statusLine: "Active setup updated",
  updateNote: "Target raised after review",
  url: "https://tradelyx.com.ng/signals/example",
};

describe("tiered Telegram signal delivery", () => {
  it("never selects a Free Telegram audience for a Pro signal", () => {
    expect(getSignalTelegramAudienceWhere("PRO", "FREE")).toBeNull();
  });

  it("sends Free users signal levels and update context without Pro analysis", () => {
    const text = formatTelegramSignalMessage({ ...messageInput, audience: "FREE" });
    expect(text).toContain("Entry: 1.0850");
    expect(text).toContain("Stop loss: 1.0800");
    expect(text).toContain("TP1: 1.0950");
    expect(text).toContain("Update: Target raised after review");
    expect(text).not.toContain("Advanced analysis");
    expect(text).not.toContain("R:R");
    expect(text).not.toContain("Educational analysis, not financial advice.");
    expect(text).toContain(messageInput.url);
  });

  it("includes the richer breakdown for the Pro audience", () => {
    const text = formatTelegramSignalMessage({ ...messageInput, audience: "PRO" });
    expect(text).toContain("Advanced analysis: Momentum confirmation");
    expect(text).toContain("TP1 R:R: 1:2.00");
    expect(text).toContain("Active setup updated");
  });
});
