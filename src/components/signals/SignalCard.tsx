import React from "react";
import Link from "next/link";
import { GlassCard } from "@/components/ui/GlassCard";
import {
  AccessBadge,
  DirectionBadge,
  MarketBadge,
  SignalStatusBadge,
} from "@/components/ui/Badges";
import type { AccessTier, Direction, EntryType, Market, SignalStatus, SignalTarget } from "@/types";

export interface SignalCardItem {
  id: string;
  market: Market;
  instrument: string;
  instrumentName: string;
  direction: Direction;
  accessTier: AccessTier;
  entryType: EntryType;
  timeframe: string;
  status: SignalStatus;
  publishedAt: Date | null;
  isLocked: boolean;
  entryPrice?: string;
  stopLoss?: string;
  targets?: SignalTarget[];
}

export function SignalCard({ signal }: { signal: SignalCardItem }) {
  const tp1 = signal.targets?.find((t) => t.level === 1);

  return (
    <Link href={`/signals/${signal.id}`} className="block">
      <GlassCard level={2} hover className="p-5 space-y-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <h3 className="text-base font-bold text-[#F4F6FA]">
                {signal.instrument}
              </h3>
              <MarketBadge market={signal.market} />
            </div>
            <p className="text-xs text-[#AAB6C7]">{signal.instrumentName}</p>
          </div>

          <div className="flex flex-col items-end gap-1.5">
            <div className="flex items-center gap-1.5">
              <DirectionBadge direction={signal.direction} />
              <AccessBadge tier={signal.accessTier} />
            </div>
            <SignalStatusBadge status={signal.status} />
          </div>
        </div>

        {signal.isLocked ? (
          <div className="rounded-xl bg-[rgba(214,180,106,0.06)] border border-[rgba(214,180,106,0.2)] px-4 py-3 flex items-center justify-between">
            <span className="text-xs font-medium text-[#D6B46A]">
              ★ Pro setup — upgrade to unlock entry, SL &amp; targets
            </span>
            <span className="text-xs text-[#F4F6FA] font-semibold">Unlock →</span>
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-3 pt-2 border-t border-white/8 text-xs tabular-nums">
            <div>
              <span className="text-[#AAB6C7] block mb-0.5">
                Entry ({signal.entryType})
              </span>
              <span className="font-mono font-semibold text-[#4A9EFF]">
                {signal.entryPrice}
              </span>
            </div>
            <div>
              <span className="text-[#AAB6C7] block mb-0.5">Stop Loss</span>
              <span className="font-mono font-semibold text-[#DC6868]">
                {signal.stopLoss}
              </span>
            </div>
            <div>
              <span className="text-[#AAB6C7] block mb-0.5">TP1</span>
              <span className="font-mono font-semibold text-[#16A36A]">
                {tp1?.price ?? "—"}
              </span>
            </div>
          </div>
        )}

        <div className="flex items-center justify-between text-[11px] text-[#AAB6C7]">
          <span>Timeframe: {signal.timeframe}</span>
          <span>
            {signal.publishedAt
              ? new Date(signal.publishedAt).toLocaleDateString("en-NG", {
                  month: "short",
                  day: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                })
              : "Draft"}
          </span>
        </div>
      </GlassCard>
    </Link>
  );
}
