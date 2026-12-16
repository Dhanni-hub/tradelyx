import { describe, expect, it } from "vitest";
import { isApprovedMarketNewsSource } from "@/lib/notifications/market-news-source";

describe("market news source allowlist", () => {
  const domains = ["example.com", "markets.example.org"];

  it("allows HTTPS source links on an approved domain and its subdomains", () => {
    expect(isApprovedMarketNewsSource("https://example.com/story/1", domains)).toBe(true);
    expect(isApprovedMarketNewsSource("https://research.markets.example.org/story", domains)).toBe(true);
  });

  it("rejects lookalike hosts, non-HTTPS links, credentials, and unlisted domains", () => {
    expect(isApprovedMarketNewsSource("https://example.com.attacker.test/story", domains)).toBe(false);
    expect(isApprovedMarketNewsSource("http://example.com/story", domains)).toBe(false);
    expect(isApprovedMarketNewsSource("https://user:pass@example.com/story", domains)).toBe(false);
    expect(isApprovedMarketNewsSource("https://unknown.test/story", domains)).toBe(false);
  });
});
