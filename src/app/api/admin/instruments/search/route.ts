import { NextResponse } from "next/server";
import { z } from "zod";
import { getApiUser, hasPermission } from "@/lib/auth/session";
import { checkRateLimit, getClientIp } from "@/lib/auth/rate-limit";
import type { Market } from "@/types";

const querySchema = z.object({
  q: z.string().trim().min(2).max(80),
  market: z.enum(["FOREX", "CRYPTO", "STOCKS"]),
});

const providerResultSchema = z.object({
  symbol: z.string().min(1),
  instrument_name: z.string().min(1),
  exchange: z.string().optional().nullable(),
  mic_code: z.string().optional().nullable(),
  instrument_type: z.string().optional().nullable(),
  country: z.string().optional().nullable(),
  currency: z.string().optional().nullable(),
});

const providerResponseSchema = z.object({
  data: z.array(providerResultSchema).optional(),
  status: z.string().optional(),
  message: z.string().optional(),
});

function belongsToMarket(type: string, symbol: string, market: Market) {
  const normalizedType = type.toLowerCase();
  if (market === "FOREX") {
    return normalizedType.includes("physical currency") || /^[A-Z]{3}\/[A-Z]{3}$/i.test(symbol);
  }
  if (market === "CRYPTO") {
    return normalizedType.includes("digital currency")
      || normalizedType.includes("cryptocurrency")
      || normalizedType.includes("crypto");
  }
  const listedStockTypes = [
    "stock",
    "equity",
    "depositary receipt",
    "etf",
    "exchange-traded note",
    "closed-end fund",
    "limited partnership",
    "mutual fund",
    "reit",
    "right",
    "structured product",
    "trust",
    "unit",
    "warrant",
  ];
  return listedStockTypes.some((supportedType) => normalizedType.includes(supportedType));
}

function decimalPlaces(market: Market, symbol: string) {
  const normalized = symbol.toUpperCase();
  if (market === "FOREX") return normalized.includes("JPY") || normalized.includes("XAU") ? 2 : 4;
  if (market === "CRYPTO") return normalized.startsWith("BTC") || normalized.startsWith("ETH") ? 2 : 4;
  return 2;
}

export async function GET(request: Request) {
  const user = await getApiUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!(await hasPermission(user.id, "signals.create"))) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const ip = getClientIp(request);
  const limit = checkRateLimit("instrument-catalog:" + user.id + ":" + ip, 20, 60_000);
  if (!limit.allowed) {
    return NextResponse.json({ error: "Instrument search is busy. Wait a moment and try again." }, { status: 429 });
  }

  const searchParams = new URL(request.url).searchParams;
  const parsed = querySchema.safeParse({
    q: searchParams.get("q") ?? "",
    market: searchParams.get("market") ?? "",
  });
  if (!parsed.success) {
    return NextResponse.json({ error: "Enter at least two characters and choose a market." }, { status: 400 });
  }

  const apiKey = process.env.TWELVE_DATA_API_KEY?.trim();
  if (!apiKey) {
    return NextResponse.json(
      { error: "Global catalogue search needs the server-only TWELVE_DATA_API_KEY. You can still add a ticker manually." },
      { status: 503 },
    );
  }

  const url = new URL("https://api.twelvedata.com/symbol_search");
  url.searchParams.set("symbol", parsed.data.q);
  url.searchParams.set("outputsize", "120");

  try {
    const upstream = await fetch(url, {
      headers: { Authorization: "apikey " + apiKey },
      next: { revalidate: 300 },
      signal: AbortSignal.timeout(10_000),
    });
    if (upstream.status === 429) {
      return NextResponse.json({ error: "The global catalogue is rate limited. Try again shortly." }, { status: 429 });
    }
    if (!upstream.ok) {
      console.warn("Global instrument catalogue request failed", upstream.status);
      return NextResponse.json({ error: "Global instrument search is temporarily unavailable." }, { status: 502 });
    }

    const response = providerResponseSchema.safeParse(await upstream.json());
    if (!response.success || response.data.status === "error") {
      return NextResponse.json({ error: "Global instrument search is temporarily unavailable." }, { status: 502 });
    }

    const results = (response.data.data ?? [])
      .filter((item) => belongsToMarket(item.instrument_type ?? "", item.symbol, parsed.data.market))
      .slice(0, 15)
      .map((item) => ({
        symbol: item.symbol,
        name: item.instrument_name,
        exchange: item.exchange ?? null,
        micCode: item.mic_code ?? null,
        country: item.country ?? null,
        currency: item.currency ?? null,
        instrumentType: item.instrument_type ?? null,
        pipDecimal: decimalPlaces(parsed.data.market, item.symbol),
        marketCode: parsed.data.market,
      }));

    return NextResponse.json({ results }, {
      headers: { "Cache-Control": "private, max-age=60, stale-while-revalidate=120" },
    });
  } catch (error) {
    if (error instanceof Error && error.name !== "AbortError" && error.name !== "TimeoutError") {
      console.warn("Global instrument catalogue request failed", error.name);
    }
    return NextResponse.json({ error: "Global instrument search is temporarily unavailable." }, { status: 502 });
  }
}
