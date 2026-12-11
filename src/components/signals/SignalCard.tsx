import Link from "next/link";
import { AccessBadge, DirectionBadge, MarketBadge, SignalStatusBadge } from "@/components/ui/Badges";
import { NavIcon } from "@/components/ui/NavIcon";
import { CopySignalButton } from "@/components/signals/CopySignalButton";
import { SignalChartExpansion } from "@/components/signals/SignalChartExpansion";
import { formatRelativeUpdate, formatSignalPrice } from "@/lib/signals/format-price";
import { formatRegionalDate } from "@/lib/regions";
import type { AccessTier, Direction, EntryType, Market, SignalOutcome, SignalStatus, SignalTarget } from "@/types";

export interface SignalCardItem {
  id: string;
  market: Market;
  instrument: string;
  instrumentName: string;
  direction: Direction;
  accessTier: AccessTier;
  entryType: EntryType;
  timeframe: string;
  status?: SignalStatus;
  outcome?: SignalOutcome;
  resultR?: string | null;
  riskRewardRatio?: number | null;
  publishedAt: Date | null;
  createdAt?: Date;
  updatedAt: Date;
  pipDecimal?: number;
  isLocked: boolean;
  entryPrice?: string;
  stopLoss?: string;
  targets?: SignalTarget[];
}

function completedResult(signal: SignalCardItem, entry: number, stop: number) {
  const outcome = signal.outcome;
  if (signal.isLocked || !signal.status || !outcome) return null;
  const closed = ["TP1_HIT", "TP2_HIT", "TP3_HIT", "SL_HIT", "CLOSED_MANUAL", "COMPLETED"].includes(signal.status);
  if (!closed) return null;
  if (signal.status === "SL_HIT" || outcome === "STOP_LOSS") return { label: "SL hit · -1R", positive: false };
  if (outcome === "BREAKEVEN") return { label: "Breakeven · 0R", positive: null };
  if (outcome === "TP1" || outcome === "TP2" || outcome === "TP3") {
    if (signal.resultR !== null && signal.resultR !== undefined) return { label: `${outcome} hit · ${Number(signal.resultR) >= 0 ? "+" : ""}${Number(signal.resultR).toFixed(1)}R`, positive: true };
    const target = signal.targets?.find((item) => item.level === Number(outcome.slice(2)));
    const risk = Math.abs(entry - stop);
    if (target && risk > 0) return { label: `${outcome} hit · +${(Math.abs(Number(target.price) - entry) / risk).toFixed(1)}R`, positive: true };
    return { label: `${outcome} hit`, positive: true };
  }
  if (signal.status === "CLOSED_MANUAL" && signal.resultR != null) {
    return { label: `Manually closed · ${Number(signal.resultR) >= 0 ? "+" : ""}${Number(signal.resultR).toFixed(1)}R`, positive: Number(signal.resultR) > 0 ? true : Number(signal.resultR) < 0 ? false : null };
  }
  return { label: "Manually closed", positive: null };
}

export function SignalCard({ signal }: { signal: SignalCardItem }) {
  const entry = Number(signal.entryPrice);
  const stop = Number(signal.stopLoss);
  const targetItem = signal.targets?.find((item) => item.level === 1);
  const target = Number(targetItem?.price);
  const hasLevels = !signal.isLocked && Number.isFinite(entry) && Number.isFinite(stop);
  const hasTarget = hasLevels && Number.isFinite(target);
  const risk = hasLevels ? Math.abs(entry - stop) : 0;
  const reward = hasTarget ? Math.abs(target - entry) : 0;
  const rrValue = signal.isLocked ? signal.riskRewardRatio : risk > 0 && reward > 0 ? reward / risk : null;
  const rr = rrValue !== null && rrValue !== undefined && rrValue > 0 ? `1:${rrValue.toFixed(1)}` : null;
  const rawEntryPosition = risk + reward > 0
    ? signal.direction === "BUY" ? risk / (risk + reward) : reward / (risk + reward)
    : 0.5;
  const entryPosition = `${Math.min(0.88, Math.max(0.12, rawEntryPosition)) * 100}%`;
  const result = completedResult(signal, entry, stop);
  const displayDate = signal.publishedAt ?? signal.createdAt;
  const relativeUpdate = formatRelativeUpdate(signal.updatedAt ?? signal.createdAt);
  const canCopy = !signal.isLocked && Boolean(signal.entryPrice && signal.stopLoss && targetItem);
  const copyText = canCopy
    ? [
        `TRADElyx setup · ${signal.instrument} · ${signal.market}`,
        `${signal.direction} · ${signal.timeframe}`,
        `Entry: ${formatSignalPrice(signal.entryPrice!, signal.market, signal.instrument, signal.pipDecimal)}`,
        `Stop Loss: ${formatSignalPrice(signal.stopLoss!, signal.market, signal.instrument, signal.pipDecimal)}`,
        ...(signal.targets ?? []).map((level) => `TP${level.level}: ${formatSignalPrice(level.price, signal.market, signal.instrument, signal.pipDecimal)}`),
      ].join("\n")
    : "";

  return (
    <article className={`group relative isolate overflow-hidden rounded-[1.45rem] border bg-[#101216] shadow-[0_14px_40px_rgba(0,0,0,0.2)] transition duration-200 hover:-translate-y-0.5 hover:bg-[#13161A] ${signal.direction === "BUY" ? "border-emerald-400/20 hover:border-emerald-400/35" : "border-rose-400/20 hover:border-rose-400/35"}`}>
      <Link
        href={`/signals/${signal.id}`}
        prefetch={false}
        aria-label={`${signal.instrument} ${signal.direction} signal. Open full details.`}
        className="absolute inset-0 z-0 rounded-[inherit] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D6B46A]"
      >
        <span className="sr-only">Open {signal.instrument} signal details</span>
      </Link>

      <div className="pointer-events-none relative z-10 space-y-4 p-4 sm:p-5">
        <div className="flex min-w-0 items-start justify-between gap-3 border-b border-white/[0.08] pb-4">
          <div className="min-w-0 space-y-2">
            <div className="flex min-w-0 flex-wrap items-center gap-2">
              <h3 className="truncate text-base font-bold tracking-wide text-[#F4F6FA] sm:text-lg">{signal.instrument}</h3>
              <MarketBadge market={signal.market} />
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs text-[#AAB6C7]">{signal.instrumentName}</span>
              <span className="size-1 rounded-full bg-white/25" aria-hidden="true" />
              <span className="text-xs font-medium text-[#AAB6C7]">{signal.timeframe}</span>
            </div>
          </div>
          <div className="flex shrink-0 flex-col items-end gap-2">
            <DirectionBadge direction={signal.direction} />
            <AccessBadge tier={signal.accessTier} />
          </div>
        </div>

        <section aria-label="Signal entry, stop loss and target levels" className="rounded-2xl border border-white/[0.07] bg-[#090A0C]/80 p-3.5 sm:p-4">
          <div className="mb-4 flex items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-[0.14em] text-[#AAB6C7]">Setup range</span>
            <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-bold tabular-nums ${signal.isLocked ? "border-white/10 bg-white/[0.04] text-[#C7CFD1]" : signal.direction === "BUY" ? "border-emerald-400/25 bg-emerald-400/[0.08] text-emerald-300" : "border-rose-400/25 bg-rose-400/[0.08] text-rose-300"}`}>
              {rr ? <>{rr} <span className="font-semibold opacity-80">R:R</span></> : signal.isLocked ? <><NavIcon name="lock" className="size-3.5" /> Pro levels</> : "R:R unavailable"}
            </span>
          </div>

          <div className="grid grid-cols-3 gap-1.5">
            {([
              ["SL", "#FB777E", signal.stopLoss],
              ["ENTRY", "#E2E5E8", signal.entryPrice],
              ["TP1", "#5CDB9A", targetItem?.price],
            ] as const).map(([label, color, value]) => (
              <div key={label} className={`min-w-0 ${label === "ENTRY" ? "text-center" : label === "TP1" ? "text-right" : ""}`}>
                <p className="text-xs font-bold tracking-wide" style={{ color }}>{label}</p>
                {signal.isLocked ? (
                  <p className={`mt-1 inline-flex items-center gap-1.5 font-mono text-sm font-semibold text-[#AAB6C7] ${label === "ENTRY" ? "justify-center" : label === "TP1" ? "justify-end" : ""}`} aria-label={`${label} hidden for Pro signal`}>
                    <NavIcon name="lock" className="size-3.5 shrink-0" />
                    <span className="select-none blur-[3px]" aria-hidden="true">00.0000</span>
                  </p>
                ) : (
                  <p className="mt-1 truncate font-mono text-sm font-bold tabular-nums text-[#F4F6FA] sm:text-base">
                    {value == null ? "—" : formatSignalPrice(value, signal.market, signal.instrument, signal.pipDecimal)}
                  </p>
                )}
              </div>
            ))}
          </div>

          <div className="relative mt-7 px-1" aria-label="Visual risk and reward range">
            <span className="absolute -top-5 -translate-x-1/2 text-xs font-bold tracking-wide text-white" style={{ left: entryPosition }}>ENTRY</span>
            <div className="relative h-4 overflow-hidden rounded-full bg-white/[0.08] shadow-inner ring-1 ring-white/10">
              {signal.direction === "BUY" ? (
                <>
                  <span className="absolute inset-y-0 left-0 rounded-l-full bg-gradient-to-r from-[#B83C49] to-[#F06A73]" style={{ width: entryPosition }} />
                  <span className="absolute inset-y-0 right-0 rounded-r-full bg-gradient-to-l from-[#258A5A] to-[#4FD18C]" style={{ width: `calc(100% - ${entryPosition})` }} />
                </>
              ) : (
                <>
                  <span className="absolute inset-y-0 left-0 rounded-l-full bg-gradient-to-r from-[#258A5A] to-[#4FD18C]" style={{ width: entryPosition }} />
                  <span className="absolute inset-y-0 right-0 rounded-r-full bg-gradient-to-l from-[#B83C49] to-[#F06A73]" style={{ width: `calc(100% - ${entryPosition})` }} />
                </>
              )}
            </div>
            <span className="absolute top-1/2 size-6 -translate-x-1/2 -translate-y-1/2 rounded-full border-[5px] border-[#111317] bg-white shadow-[0_0_0_2px_rgba(255,255,255,0.5),0_2px_10px_rgba(0,0,0,0.55)]" style={{ left: entryPosition }} aria-hidden="true" />
          </div>
          <div className="mt-3 flex items-center justify-between gap-3 text-xs font-bold tracking-wide">
            <span className={signal.direction === "BUY" ? "text-rose-300" : "text-emerald-300"}>
              {signal.direction === "BUY" ? "SL · RISK" : "TP1 · REWARD"}
            </span>
            <span className={signal.direction === "BUY" ? "text-emerald-300" : "text-rose-300"}>
              {signal.direction === "BUY" ? "TP1 · REWARD" : "SL · RISK"}
            </span>
          </div>
        </section>

        {result && (
          <p className={`flex items-center gap-2 text-sm font-bold ${result.positive === true ? "text-[#5CDB9A]" : result.positive === false ? "text-[#FB777E]" : "text-[#C7CFD1]"}`}>
            <span className={`size-2.5 rounded-full ${result.positive === true ? "bg-[#5CDB9A]" : result.positive === false ? "bg-[#FB777E]" : "bg-[#C7CFD1]"}`} />
            {result.label}
          </p>
        )}

        <div className="flex items-center justify-between gap-2 border-t border-white/[0.08] pt-3">
          <div className="flex min-w-0 flex-col gap-1">
            {signal.isLocked ? (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#D6B46A]"><NavIcon name="lock" className="size-3.5" />Pro details locked</span>
            ) : signal.status ? <SignalStatusBadge status={signal.status} /> : null}
            <span className="truncate text-xs text-[#929BA7]">{relativeUpdate}</span>
          </div>
          <div className="flex min-w-0 items-center gap-2 text-xs text-[#AAB6C7]">
            <span className="truncate text-right">
              {displayDate ? formatRegionalDate(displayDate, { day: "2-digit", month: "short" }) : "Date unavailable"}
            </span>
            {canCopy && <CopySignalButton text={copyText} />}
            <span aria-hidden="true" className="text-lg leading-none text-white/70">›</span>
          </div>
        </div>

        <SignalChartExpansion
          signalId={signal.id}
          instrument={signal.instrument}
          market={signal.market}
          timeframe={signal.timeframe}
        />
      </div>
    </article>
  );
}
