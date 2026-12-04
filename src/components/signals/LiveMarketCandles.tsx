"use client";

import { useEffect, useRef, useState } from "react";
import type { Market } from "@/types";

const NASDAQ_SYMBOLS = new Set([
  "AAPL", "ADBE", "AMAT", "AMZN", "AVGO", "COST", "CSCO", "GOOG", "GOOGL",
  "INTC", "META", "MSFT", "NFLX", "NVDA", "PEP", "QCOM", "TSLA",
]);
const NYSE_SYMBOLS = new Set([
  "BAC", "CVX", "DIS", "GE", "IBM", "JNJ", "JPM", "KO", "MCD", "NKE",
  "ORCL", "PG", "UBER", "V", "WMT", "XOM",
]);

function toTradingViewSymbol(market: Market, rawSymbol: string) {
  const symbol = rawSymbol.trim().toUpperCase();
  if (/^[A-Z0-9._-]{2,16}:[A-Z0-9][A-Z0-9._/-]{1,23}$/.test(symbol)) {
    return symbol;
  }

  const compact = symbol.replace(/[\/._-]/g, "");
  if (market === "FOREX") {
    return "FX:" + compact;
  }

  if (market === "CRYPTO") {
    let pair = compact;
    if (!/(USDT|USDC|BUSD|BTC|ETH)$/.test(pair)) {
      pair = pair.endsWith("USD") ? pair.slice(0, -3) + "USDT" : pair + "USDT";
    }
    return "BINANCE:" + pair;
  }

  // Common listings are mapped to their primary exchange. For another exchange,
  // admins can enter an exchange-qualified symbol such as NYSE:IBM or NGX:ZENITHBANK.
  const exchange = NASDAQ_SYMBOLS.has(compact)
    ? "NASDAQ"
    : NYSE_SYMBOLS.has(compact)
      ? "NYSE"
      : null;
  return exchange ? exchange + ":" + compact : compact;
}

function toTradingViewInterval(timeframe: string) {
  const normalized = timeframe.trim().toUpperCase();
  const intervals: Record<string, string> = {
    "1M": "1",
    "5M": "5",
    "15M": "15",
    "30M": "30",
    "1H": "60",
    "2H": "120",
    "4H": "240",
    "6H": "360",
    "8H": "480",
    "12H": "720",
    "1D": "D",
    "1W": "W",
    "1MO": "M",
  };
  return intervals[normalized] ?? "60";
}

export function LiveMarketCandles({
  market,
  instrument,
  timeframe,
}: {
  market: Market;
  instrument: string;
  timeframe: string;
}) {
  const mountRef = useRef<HTMLDivElement>(null);
  const [loadError, setLoadError] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const providerSymbol = toTradingViewSymbol(market, instrument);
  const interval = toTradingViewInterval(timeframe);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    setLoadError(false);
    setIsLoading(true);
    mount.replaceChildren();

    const widgetRoot = document.createElement("div");
    widgetRoot.className = "tradingview-widget-container__widget";
    widgetRoot.style.width = "100%";
    widgetRoot.style.height = "100%";

    const script = document.createElement("script");
    script.type = "text/javascript";
    script.src = "https://s3.tradingview.com/external-embedding/embed-widget-advanced-chart.js";
    script.async = true;
    script.textContent = JSON.stringify({
      autosize: true,
      symbol: providerSymbol,
      interval,
      timezone: "Africa/Lagos",
      theme: "dark",
      style: "1",
      locale: "en",
      backgroundColor: "#0B0B0D",
      gridColor: "rgba(255,255,255,0.06)",
      hide_top_toolbar: true,
      hide_side_toolbar: true,
      hide_legend: false,
      hide_volume: true,
      allow_symbol_change: false,
      save_image: false,
      calendar: false,
      details: false,
      hotlist: false,
      withdateranges: false,
    });
    script.addEventListener("error", () => setLoadError(true), { once: true });

    mount.append(widgetRoot, script);
    const widgetObserver = new MutationObserver(() => {
      if (widgetRoot.querySelector("iframe")) {
        setIsLoading(false);
        widgetObserver.disconnect();
      }
    });
    widgetObserver.observe(widgetRoot, { childList: true, subtree: true });
    const fallbackTimer = window.setTimeout(() => {
      if (!widgetRoot.querySelector("iframe")) {
        setLoadError(true);
      } else {
        setIsLoading(false);
      }
    }, 15000);

    return () => {
      if (fallbackTimer !== undefined) window.clearTimeout(fallbackTimer);
      widgetObserver.disconnect();
      script.remove();
      mount.replaceChildren();
    };
  }, [interval, providerSymbol]);

  const marketDataLabel = market === "STOCKS"
    ? "Stock data may be delayed by exchange"
    : "Real-time market feed";

  return (
    <section className="glass-l2 min-w-0 overflow-hidden rounded-2xl border border-white/10">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 pb-3 pt-4 sm:px-5">
        <div>
          <h2 className="text-base font-semibold text-[#F4F6FA]">Live market candles</h2>
          <p className="mt-1 text-xs text-[#AAB6C7]">{instrument} · {timeframe}</p>
        </div>
        <span className={"inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium text-[#AAB6C7] " + (market === "STOCKS" ? "border-[#D6B46A]/20 bg-[#D6B46A]/[0.07]" : "border-[#53C78C]/20 bg-[#53C78C]/[0.07]")}>
          <span className={"size-2 rounded-full " + (market === "STOCKS" ? "bg-[#D6B46A]" : "bg-[#53C78C]")} aria-hidden="true" />
          {marketDataLabel}
        </span>
      </div>

      <div className="relative h-[360px] min-w-0 overflow-hidden bg-[#0B0B0D] sm:h-[440px]">
        <div
          ref={mountRef}
          className="h-full w-full"
          aria-label={"TradingView candlestick chart for " + instrument}
        />
        {isLoading && !loadError && (
          <div className="absolute inset-0 z-10 grid place-items-center bg-[#0B0B0D] text-sm text-[#AAB6C7]" role="status">
            Connecting to the market feed…
          </div>
        )}
        {loadError && (
          <div className="absolute inset-0 z-10 grid place-items-center bg-[#0B0B0D] px-6 text-center">
            <p className="max-w-sm text-sm leading-relaxed text-[#AAB6C7]">
              The market chart could not load. Try again shortly or check the instrument&apos;s exchange symbol.
            </p>
          </div>
        )}
      </div>

      <p className="px-4 py-3 text-xs leading-relaxed text-[#858E9A] sm:px-5">
        Market data and candles are supplied by TradingView. Real-time availability varies by market and exchange; some stock exchanges provide delayed data.
      </p>
    </section>
  );
}
