import { NextResponse } from "next/server";
import { z } from "zod";
import { audit } from "@/lib/audit/log";
import { getApiUser, hasPermission } from "@/lib/auth/session";
import { prisma } from "@/lib/db/client";
import type { Market } from "@/types";

const createInstrumentSchema = z.object({
  marketId: z.string().min(1).max(64),
  name: z.string().trim().min(1).max(120).optional(),
  symbol: z.string()
    .trim()
    .min(2)
    .max(41)
    .regex(/^(?:[A-Za-z0-9._-]{2,16}:)?[A-Za-z0-9][A-Za-z0-9._/-]{1,23}$/, "Enter a valid ticker symbol"),
});

function defaultPipDecimal(market: Market, symbol: string) {
  if (market === "FOREX") return symbol.includes("JPY") || symbol.includes("XAU") ? 2 : 4;
  if (market === "CRYPTO") return symbol.startsWith("BTC") || symbol.startsWith("ETH") ? 2 : 4;
  return 2;
}

export async function POST(request: Request) {
  const user = await getApiUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!(await hasPermission(user.id, "signals.create"))) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = createInstrumentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid instrument" },
      { status: 400 },
    );
  }

  const symbol = parsed.data.symbol.trim().toUpperCase();
  const market = await prisma.market.findUnique({
    where: { id: parsed.data.marketId },
    select: { id: true, code: true, isActive: true },
  });
  if (!market?.isActive) {
    return NextResponse.json({ error: "Choose an active market" }, { status: 400 });
  }
  if (symbol.includes(":") && market.code !== "STOCKS") {
    return NextResponse.json({ error: "Exchange-qualified symbols are currently supported for stocks only" }, { status: 400 });
  }

  const uniqueKey = { marketId_symbol: { marketId: market.id, symbol } };
  const existing = await prisma.instrument.findUnique({ where: uniqueKey });
  if (existing) {
    if (!existing.isActive) {
      return NextResponse.json(
        { error: "This instrument is inactive. Reactivate it in Markets & Instruments first." },
        { status: 409 },
      );
    }
    return NextResponse.json({
      instrument: {
        id: existing.id,
        symbol: existing.symbol,
        name: existing.name,
        pipDecimal: existing.pipDecimal,
        marketId: existing.marketId,
        marketCode: market.code,
      },
    });
  }

  try {
    const instrument = await prisma.instrument.create({
      data: {
        marketId: market.id,
        symbol,
        name: parsed.data.name ?? symbol,
        pipDecimal: defaultPipDecimal(market.code, symbol),
        isActive: true,
      },
    });

    await audit({
      actorId: user.id,
      action: "INSTRUMENT_CREATED",
      entityType: "Instrument",
      entityId: instrument.id,
      metadata: { symbol, market: market.code },
    });

    return NextResponse.json({
      instrument: {
        id: instrument.id,
        symbol: instrument.symbol,
        name: instrument.name,
        pipDecimal: instrument.pipDecimal,
        marketId: instrument.marketId,
        marketCode: market.code,
      },
    }, { status: 201 });
  } catch (error) {
    if (typeof error === "object" && error !== null && "code" in error && error.code === "P2002") {
      const raced = await prisma.instrument.findUnique({ where: uniqueKey });
      if (raced?.isActive) {
        return NextResponse.json({
          instrument: {
            id: raced.id,
            symbol: raced.symbol,
            name: raced.name,
            pipDecimal: raced.pipDecimal,
            marketId: raced.marketId,
            marketCode: market.code,
          },
        });
      }
    }
    console.error("Could not add admin instrument", error instanceof Error ? error.name : "Unknown error");
    return NextResponse.json({ error: "Could not add this instrument right now" }, { status: 500 });
  }
}
