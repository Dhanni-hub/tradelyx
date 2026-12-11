"use client";

import { useId, useState } from "react";
import Link from "next/link";
import { LiveMarketCandles } from "@/components/signals/LiveMarketCandles";
import { NavIcon } from "@/components/ui/NavIcon";
import type { Market } from "@/types";

export function SignalChartExpansion({
  signalId,
  instrument,
  market,
  timeframe,
}: {
  signalId: string;
  instrument: string;
  market: Market;
  timeframe: string;
}) {
  const [expanded, setExpanded] = useState(false);
  const panelId = useId();

  return (
    <div className="pointer-events-auto relative z-20 border-t border-white/[0.08] pt-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          aria-expanded={expanded}
          aria-controls={panelId}
          onClick={() => setExpanded((value) => !value)}
          className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-white/10 bg-white/[0.035] px-3 py-2 text-xs font-semibold text-[#E4E7EA] transition-colors hover:border-white/20 hover:bg-white/[0.07] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D6B46A]"
        >
          <NavIcon name="chart" className="size-4 text-[#79C5FF]" />
          {expanded ? "Hide live chart" : "Show live chart"}
          <NavIcon name="chevron-right" className={`size-4 transition-transform ${expanded ? "rotate-90" : ""}`} />
        </button>
        <Link
          href={`/signals/${signalId}`}
          prefetch={false}
          className="inline-flex min-h-10 items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold text-[#D6B46A] transition-colors hover:bg-[#D6B46A]/[0.07] hover:text-[#F3D88F] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D6B46A]"
        >
          Full signal details <NavIcon name="chevron-right" className="size-4" />
        </Link>
      </div>

      {expanded && (
        <div id={panelId} className="mt-3 space-y-2" role="region" aria-label={`${instrument} live market chart`}>
          <p className="text-xs leading-relaxed text-[#929BA7]">
            These candles show market activity. The signal entry, stop, and targets are listed in full details.
          </p>
          <LiveMarketCandles market={market} instrument={instrument} timeframe={timeframe} />
        </div>
      )}
    </div>
  );
}
