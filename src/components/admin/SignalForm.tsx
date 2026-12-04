"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { GlassCard } from "@/components/ui/GlassCard";
import {
  GlassInput,
  GlassSelect,
  GlassTextarea,
} from "@/components/ui/FormInputs";
import { GlassButton } from "@/components/ui/GlassButton";
import { CandlestickSetupPreview } from "@/components/signals/CandlestickSetupPreview";
import type { AccessTier, ChartInput, Direction, EntryType, Market } from "@/types";

export interface InstrumentOption {
  id: string;
  symbol: string;
  name: string;
  pipDecimal: number;
  marketId: string;
  marketCode: Market;
}

export interface MarketOption {
  id: string;
  code: Market;
  name: string;
}

interface SignalFormProps {
  markets: MarketOption[];
  instruments: InstrumentOption[];
  mode: "create" | "edit";
  signalId?: string;
  requireChangeNote?: boolean;
  initial?: {
    marketId: string;
    instrumentId: string;
    direction: Direction;
    accessTier: AccessTier;
    entryType: EntryType;
    entryPrice: string;
    entryPriceHigh: string;
    stopLoss: string;
    tp1: string;
    tp2: string;
    tp3: string;
    timeframe: string;
    analysis: string;
    reason?: string;
    isBacktested?: boolean;
    overrideReason: string;
  };
}

export function SignalForm({
  markets,
  instruments,
  mode,
  signalId,
  requireChangeNote = false,
  initial,
}: SignalFormProps) {
  const router = useRouter();
  const initialMarketId = initial?.marketId ?? markets[0]?.id ?? "";
  const initialInstrument = instruments.find((instrument) => instrument.id === initial?.instrumentId)
    ?? instruments.find((instrument) => instrument.marketId === initialMarketId);
  const initialDirection = initial?.direction ?? "BUY";
  const [marketId, setMarketId] = useState(initialMarketId);
  const filteredInstruments = useMemo(
    () => instruments.filter((i) => i.marketId === marketId),
    [instruments, marketId]
  );

  const [instrumentId, setInstrumentId] = useState(
    initial?.instrumentId ?? initialInstrument?.id ?? filteredInstruments[0]?.id ?? ""
  );
  const [direction, setDirection] = useState<Direction>(initialDirection);
  const [accessTier, setAccessTier] = useState<AccessTier>(initial?.accessTier ?? "FREE");
  const [entryType, setEntryType] = useState<EntryType>(initial?.entryType ?? "MARKET");
  const [entryPrice, setEntryPrice] = useState(initial?.entryPrice ?? "");
  const [entryPriceHigh, setEntryPriceHigh] = useState(initial?.entryPriceHigh ?? "");
  const [stopLoss, setStopLoss] = useState(initial?.stopLoss ?? "");
  const [tp1, setTp1] = useState(initial?.tp1 ?? "");
  const [tp2, setTp2] = useState(initial?.tp2 ?? "");
  const [tp3, setTp3] = useState(initial?.tp3 ?? "");
  const [timeframe, setTimeframe] = useState(initial?.timeframe ?? "4H");
  const [analysis, setAnalysis] = useState(initial?.analysis ?? "");
  const [reason, setReason] = useState(initial?.reason ?? "");
  const [isBacktested, setIsBacktested] = useState(initial?.isBacktested ?? false);
  const [overrideReason, setOverrideReason] = useState(initial?.overrideReason ?? "");
  const [changeNote, setChangeNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const activeInstrument =
    instruments.find((i) => i.id === instrumentId) ?? filteredInstruments[0];
  const activeMarket = markets.find((m) => m.id === marketId);

  function clearSetupLevels() {
    if (mode !== "create") return;
    setEntryPrice("");
    setEntryPriceHigh("");
    setStopLoss("");
    setTp1("");
    setTp2("");
    setTp3("");
  }

  const previewChartInput = useMemo<ChartInput | null>(() => {
    const ep = Number(entryPrice);
    const sl = Number(stopLoss);
    const targets = [tp1, tp2, tp3]
      .map((val, idx) => ({ level: idx + 1, price: parseFloat(val) }))
      .filter((t) => Number.isFinite(t.price) && t.price > 0);

    if (!Number.isFinite(ep) || ep <= 0 || !Number.isFinite(sl) || sl <= 0 || targets.length === 0) return null;

    return {
      instrument: activeInstrument?.symbol ?? "EURUSD",
      market: activeMarket?.code ?? ("FOREX" as Market),
      direction,
      entryType,
      entryPrice: ep,
      entryPriceHigh: entryPriceHigh ? parseFloat(entryPriceHigh) : null,
      stopLoss: sl,
      targets,
      timeframe,
      pipDecimal: activeInstrument?.pipDecimal ?? 4,
    };
  }, [
    activeInstrument,
    activeMarket,
    direction,
    entryType,
    entryPrice,
    entryPriceHigh,
    stopLoss,
    tp1,
    tp2,
    tp3,
    timeframe,
  ]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);

    const targets = [tp1, tp2, tp3]
      .map((p, i) => ({ level: i + 1, price: p.trim() }))
      .filter((t) => t.price.length > 0);

    const payload = {
      marketId,
      instrumentId: activeInstrument?.id ?? instrumentId,
      direction,
      accessTier,
      entryType,
      entryPrice: entryPrice.trim(),
      entryPriceHigh: entryPriceHigh.trim() || null,
      stopLoss: stopLoss.trim(),
      timeframe: timeframe.trim(),
      analysis: analysis.trim() || null,
      reason: reason.trim() || null,
      isBacktested,
      overrideReason: overrideReason.trim() || null,
      targets,
      ...(mode === "edit" ? { changeNote } : {}),
    };

    try {
      const url =
        mode === "create"
          ? "/api/admin/signals"
          : `/api/admin/signals/${signalId}`;
      const res = await fetch(url, {
        method: mode === "create" ? "POST" : "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Failed to save signal.");
        return;
      }

      router.push("/admin/signals");
      router.refresh();
    } catch {
      setError("Network error while saving signal.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
      <GlassCard level={2} className="min-w-0 xl:col-span-7 p-4 sm:p-6">
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <GlassSelect
              label="Market"
              value={marketId}
              onChange={(e) => {
                const nextM = e.target.value;
                setMarketId(nextM);
                const firstInst = instruments.find((i) => i.marketId === nextM);
                if (firstInst) {
                  setInstrumentId(firstInst.id);
                  const nextMarket = markets.find((item) => item.id === nextM);
                  if (nextMarket) clearSetupLevels();
                }
              }}
              options={markets.map((m) => ({ value: m.id, label: m.name }))}
            />
            <GlassSelect
              label="Instrument"
              value={activeInstrument?.id ?? instrumentId}
              onChange={(e) => {
                setInstrumentId(e.target.value);
                const nextInstrument = instruments.find((item) => item.id === e.target.value);
                if (nextInstrument) clearSetupLevels();
              }}
              options={filteredInstruments.map((i) => ({
                value: i.id,
                label: `${i.symbol} — ${i.name}`,
              }))}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <GlassSelect
              label="Direction"
              value={direction}
              onChange={(e) => {
                setDirection(e.target.value as Direction);
                clearSetupLevels();
              }}
              options={[
                { value: "BUY", label: "BUY" },
                { value: "SELL", label: "SELL" },
              ]}
            />
            <GlassSelect
              label="Access Tier"
              value={accessTier}
              onChange={(e) => setAccessTier(e.target.value as AccessTier)}
              options={[
                { value: "FREE", label: "FREE" },
                { value: "PRO", label: "PRO" },
              ]}
            />
            <GlassSelect
              label="Entry Type"
              value={entryType}
              onChange={(e) => setEntryType(e.target.value as EntryType)}
              options={[
                { value: "MARKET", label: "MARKET" },
                { value: "LIMIT", label: "LIMIT" },
              ]}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <GlassInput
              label="Entry Price"
              value={entryPrice}
              onChange={(e) => setEntryPrice(e.target.value)}
              required
            />
            {entryType === "LIMIT" && (
              <GlassInput
                label="Entry High (optional)"
                value={entryPriceHigh}
                onChange={(e) => setEntryPriceHigh(e.target.value)}
              />
            )}
            <GlassInput
              label="Stop Loss"
              value={stopLoss}
              onChange={(e) => setStopLoss(e.target.value)}
              required
            />
            <GlassInput
              label="Timeframe"
              value={timeframe}
              onChange={(e) => setTimeframe(e.target.value)}
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <GlassInput
              label="TP1"
              value={tp1}
              onChange={(e) => setTp1(e.target.value)}
              required
            />
            <GlassInput
              label="TP2 (optional)"
              value={tp2}
              onChange={(e) => setTp2(e.target.value)}
            />
            <GlassInput
              label="TP3 (optional)"
              value={tp3}
              onChange={(e) => setTp3(e.target.value)}
            />
          </div>

          <GlassTextarea
            label="Analyst Notes"
            value={analysis}
            onChange={(e) => setAnalysis(e.target.value)}
            placeholder="Structure, key liquidity levels, and invalidation context..."
          />

          <div className="space-y-1.5">
            <GlassTextarea
              label="Signal Reason (optional, max 280 characters)"
              value={reason}
              onChange={(event) => setReason(event.target.value.slice(0, 280))}
              maxLength={280}
              placeholder="One concise line explaining the setup thesis."
            />
            <p className="text-xs text-[#AAB6C7]">{reason.length}/280</p>
          </div>

          <label className="flex items-start gap-2 text-sm text-[#AAB6C7]">
            <input type="checkbox" checked={isBacktested} onChange={(event) => setIsBacktested(event.target.checked)} className="mt-1 accent-[#D6B46A]" />
            Mark this signal as backtested data (excluded from live performance by default).
          </label>

          <GlassInput
            label="Override Reason (only if bypassing direction rules)"
            value={overrideReason}
            onChange={(e) => setOverrideReason(e.target.value)}
          />

          {mode === "edit" && (
            <GlassInput
              label={requireChangeNote ? "Revision Change Note (required)" : "Revision Change Note"}
              value={changeNote}
              onChange={(e) => setChangeNote(e.target.value)}
              placeholder="e.g. Adjusted stop loss to breakeven"
              required={requireChangeNote}
            />
          )}

          {error && (
            <div
              role="alert"
              className="rounded-xl bg-[rgba(220,104,104,0.12)] border border-[rgba(220,104,104,0.35)] px-4 py-3 text-xs text-[#f08080]"
            >
              {error}
            </div>
          )}

          <GlassButton type="submit" variant="primary" icon="save" loading={saving}>
            {mode === "create" ? "Save Signal Draft" : "Save Revision"}
          </GlassButton>
        </form>
      </GlassCard>

      <div className="min-w-0 space-y-3 xl:col-span-5 xl:sticky xl:top-24 xl:self-start">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#AAB6C7]">
          Live Setup Illustration Preview
        </p>
        <p className="text-xs text-[#AAB6C7]/75">Illustrative candlesticks from these levels; confirm current pricing before publishing.</p>
        {previewChartInput ? (
          <CandlestickSetupPreview input={previewChartInput} />
        ) : (
          <div className="flex min-h-48 items-center justify-center rounded-2xl border border-dashed border-white/15 bg-white/[0.02] px-6 text-center text-sm text-[#AAB6C7]">
            Enter actual entry, stop-loss, and TP1 levels to preview this setup.
          </div>
        )}
      </div>
    </div>
  );
}
