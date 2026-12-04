"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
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
  const [additionalInstruments, setAdditionalInstruments] = useState<InstrumentOption[]>([]);
  const allInstruments = useMemo(() => {
    const unique = new Map<string, InstrumentOption>();
    for (const instrument of [...instruments, ...additionalInstruments]) {
      unique.set(`${instrument.marketId}:${instrument.symbol}`, instrument);
    }
    return [...unique.values()];
  }, [instruments, additionalInstruments]);
  const initialInstrument = allInstruments.find((instrument) => instrument.id === initial?.instrumentId)
    ?? allInstruments.find((instrument) => instrument.marketId === initialMarketId);
  const initialDirection = initial?.direction ?? "BUY";
  const [marketId, setMarketId] = useState(initialMarketId);
  const filteredInstruments = useMemo(
    () => allInstruments.filter((instrument) => instrument.marketId === marketId),
    [allInstruments, marketId]
  );

  const [instrumentId, setInstrumentId] = useState(
    initial?.instrumentId ?? initialInstrument?.id ?? ""
  );
  const [instrumentSearch, setInstrumentSearch] = useState(initialInstrument?.symbol ?? "");
  const [instrumentPickerOpen, setInstrumentPickerOpen] = useState(false);
  const [instrumentActiveIndex, setInstrumentActiveIndex] = useState(0);
  const [creatingInstrument, setCreatingInstrument] = useState(false);
  const instrumentPickerRef = useRef<HTMLDivElement>(null);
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

  const activeInstrument = allInstruments.find((instrument) => instrument.id === instrumentId);
  const activeMarket = markets.find((m) => m.id === marketId);

  const searchText = instrumentSearch.trim();
  const normalizedSearch = searchText.toUpperCase().replace(/[^A-Z0-9]/g, "");
  const instrumentMatches = useMemo(() => {
    if (!searchText) return filteredInstruments.slice(0, 12);
    return filteredInstruments.filter((instrument) => {
      const normalizedSymbol = instrument.symbol.toUpperCase().replace(/[^A-Z0-9]/g, "");
      return normalizedSymbol.includes(normalizedSearch)
        || instrument.name.toLocaleLowerCase().includes(searchText.toLocaleLowerCase());
    }).slice(0, 12);
  }, [filteredInstruments, normalizedSearch, searchText]);
  const exactInstrumentMatch = filteredInstruments.find(
    (instrument) => instrument.symbol.toUpperCase().replace(/[^A-Z0-9]/g, "") === normalizedSearch,
  );
  const symbolToCreate = activeMarket && (activeMarket.code === "FOREX" || activeMarket.code === "CRYPTO")
    ? searchText.toUpperCase().replace(/[/-]/g, "")
    : searchText.toUpperCase();
  const canCreateInstrument = Boolean(
    activeMarket
      && !exactInstrumentMatch
      && (
        /^[A-Z0-9][A-Z0-9._/-]{1,23}$/.test(searchText.toUpperCase())
        || (activeMarket.code === "STOCKS" && /^[A-Z0-9._-]{2,16}:[A-Z0-9][A-Z0-9._/-]{1,23}$/.test(searchText.toUpperCase()))
      ),
  );

  useEffect(() => {
    function closeOnOutsidePointer(event: MouseEvent) {
      if (!instrumentPickerRef.current?.contains(event.target as Node)) {
        setInstrumentPickerOpen(false);
      }
    }
    document.addEventListener("mousedown", closeOnOutsidePointer);
    return () => document.removeEventListener("mousedown", closeOnOutsidePointer);
  }, []);

  function clearSetupLevels() {
    if (mode !== "create") return;
    setEntryPrice("");
    setEntryPriceHigh("");
    setStopLoss("");
    setTp1("");
    setTp2("");
    setTp3("");
  }

  function chooseInstrument(instrument: InstrumentOption) {
    setInstrumentId(instrument.id);
    setInstrumentSearch(instrument.symbol);
    setInstrumentPickerOpen(false);
    setInstrumentActiveIndex(0);
    setError(null);
    clearSetupLevels();
  }

  async function addTypedInstrument() {
    if (!activeMarket || !canCreateInstrument || creatingInstrument) return;
    setCreatingInstrument(true);
    setError(null);
    try {
      const response = await fetch("/api/admin/instruments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ marketId, symbol: symbolToCreate }),
      });
      const data = await response.json().catch(() => ({})) as {
        error?: string;
        instrument?: InstrumentOption;
      };
      if (!response.ok || !data.instrument) {
        setError(data.error ?? "Could not add this instrument.");
        return;
      }
      setAdditionalInstruments((current) => [
        ...current.filter((instrument) => instrument.id !== data.instrument?.id),
        data.instrument!,
      ]);
      chooseInstrument(data.instrument);
    } catch {
      setError("Network error while adding this instrument.");
    } finally {
      setCreatingInstrument(false);
    }
  }

  const previewChartInput = useMemo<ChartInput | null>(() => {
    const ep = Number(entryPrice);
    const sl = Number(stopLoss);
    const targets = [tp1, tp2, tp3]
      .map((val, idx) => ({ level: idx + 1, price: parseFloat(val) }))
      .filter((t) => Number.isFinite(t.price) && t.price > 0);

    if (!activeInstrument || !Number.isFinite(ep) || ep <= 0 || !Number.isFinite(sl) || sl <= 0 || targets.length === 0) return null;

    return {
      instrument: activeInstrument.symbol,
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
                const firstInst = allInstruments.find((instrument) => instrument.marketId === nextM);
                setInstrumentId(firstInst?.id ?? "");
                setInstrumentSearch(firstInst?.symbol ?? "");
                setInstrumentPickerOpen(false);
                clearSetupLevels();
              }}
              options={markets.map((m) => ({ value: m.id, label: m.name }))}
            />
            <div className="flex min-w-0 flex-col gap-1.5">
              <label htmlFor="signal-instrument-search" className="text-sm font-medium text-[#F4F6FA]">
                Instrument
              </label>
              <div ref={instrumentPickerRef} className="relative">
                <input
                  id="signal-instrument-search"
                  type="search"
                  role="combobox"
                  aria-autocomplete="list"
                  aria-expanded={instrumentPickerOpen}
                  aria-controls="signal-instrument-options"
                  aria-activedescendant={instrumentPickerOpen
                    ? instrumentMatches[instrumentActiveIndex]
                      ? `signal-instrument-option-${instrumentMatches[instrumentActiveIndex].id}`
                      : canCreateInstrument && instrumentActiveIndex === instrumentMatches.length
                        ? "signal-instrument-add-option"
                        : undefined
                    : undefined}
                  autoComplete="off"
                  className="input-glass w-full"
                  value={instrumentSearch}
                  placeholder="Search or enter a ticker, e.g. AAPL"
                  onFocus={() => setInstrumentPickerOpen(true)}
                  onChange={(event) => {
                    setInstrumentSearch(event.target.value);
                    setInstrumentId("");
                    setInstrumentPickerOpen(true);
                    setInstrumentActiveIndex(0);
                    setError(null);
                    clearSetupLevels();
                  }}
                  onKeyDown={(event) => {
                    if (event.key === "Escape") {
                      setInstrumentPickerOpen(false);
                    } else if (event.key === "ArrowDown") {
                      event.preventDefault();
                      setInstrumentPickerOpen(true);
                      const lastOptionIndex = instrumentMatches.length + Number(canCreateInstrument) - 1;
                      setInstrumentActiveIndex((index) => Math.min(index + 1, Math.max(lastOptionIndex, 0)));
                    } else if (event.key === "ArrowUp") {
                      event.preventDefault();
                      setInstrumentActiveIndex((index) => Math.max(index - 1, 0));
                    } else if (event.key === "Enter" && instrumentPickerOpen) {
                      if (instrumentActiveIndex < instrumentMatches.length && instrumentMatches[instrumentActiveIndex]) {
                        event.preventDefault();
                        chooseInstrument(instrumentMatches[instrumentActiveIndex]);
                      } else if (canCreateInstrument) {
                        event.preventDefault();
                        void addTypedInstrument();
                      }
                    }
                  }}
                />
                {instrumentPickerOpen && (
                  <div
                    id="signal-instrument-options"
                    role="listbox"
                    aria-label={`${activeMarket?.name ?? "Market"} instruments`}
                    className="absolute inset-x-0 top-full z-50 mt-1 max-h-72 overflow-y-auto rounded-xl border border-white/15 bg-[#111216] p-1.5 shadow-2xl"
                  >
                    {instrumentMatches.map((instrument, index) => (
                      <button
                        key={instrument.id}
                        id={`signal-instrument-option-${instrument.id}`}
                        type="button"
                        role="option"
                        aria-selected={instrument.id === instrumentId}
                        className={`flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-left transition-colors ${index === instrumentActiveIndex ? "bg-white/10" : "hover:bg-white/[0.06]"}`}
                        onMouseDown={(event) => event.preventDefault()}
                        onMouseEnter={() => setInstrumentActiveIndex(index)}
                        onClick={() => chooseInstrument(instrument)}
                      >
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-semibold text-[#F4F6FA]">{instrument.symbol}</span>
                          <span className="block truncate text-xs text-[#AAB6C7]">{instrument.name}</span>
                        </span>
                        {instrument.id === instrumentId && <span className="text-xs text-[#78D9A6]">Selected</span>}
                      </button>
                    ))}
                    {canCreateInstrument && (
                      <button
                        id="signal-instrument-add-option"
                        type="button"
                        role="option"
                        aria-selected={false}
                        disabled={creatingInstrument}
                        className={`mt-1 flex w-full items-center gap-2 rounded-lg border-t border-white/10 px-3 py-3 text-left text-sm font-semibold text-[#D6B46A] disabled:opacity-60 ${instrumentActiveIndex === instrumentMatches.length ? "bg-white/10" : "hover:bg-white/[0.06]"}`}
                        onMouseDown={(event) => event.preventDefault()}
                        onMouseEnter={() => setInstrumentActiveIndex(instrumentMatches.length)}
                        onClick={() => void addTypedInstrument()}
                      >
                        {creatingInstrument ? "Adding…" : `+ Add ${symbolToCreate} to ${activeMarket?.name ?? "market"}`}
                      </button>
                    )}
                    {instrumentMatches.length === 0 && !canCreateInstrument && (
                      <p className="px-3 py-3 text-sm text-[#AAB6C7]">No matching active instrument. Enter a ticker to add it.</p>
                    )}
                    <p className="px-3 pb-2 pt-1 text-xs text-[#858E9A]">
                      {filteredInstruments.length} active {filteredInstruments.length === 1 ? "instrument" : "instruments"} · type to filter
                    </p>
                  </div>
                )}
              </div>
              <p className="text-xs text-[#AAB6C7]">Search existing symbols or add a ticker. For stocks, use EXCHANGE:TICKER when needed, such as NYSE:IBM.</p>
            </div>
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
