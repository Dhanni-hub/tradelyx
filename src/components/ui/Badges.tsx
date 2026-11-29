import React from "react";
import type { Direction, AccessTier, SignalStatus, Market } from "@/types";

interface BadgeProps {
  children: React.ReactNode;
  className?: string;
}

function BaseBadge({ children, className = "" }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold tracking-wide ${className}`}
    >
      {children}
    </span>
  );
}

export function DirectionBadge({ direction }: { direction: Direction }) {
  return (
    <BaseBadge className={direction === "BUY" ? "badge-buy" : "badge-sell"}>
      {direction === "BUY" ? "▲" : "▼"} {direction}
    </BaseBadge>
  );
}

export function AccessBadge({ tier }: { tier: AccessTier }) {
  return (
    <BaseBadge className={tier === "PRO" ? "badge-pro" : "badge-free"}>
      {tier === "PRO" ? "★ PRO" : "FREE"}
    </BaseBadge>
  );
}

const statusConfig: Record<
  SignalStatus,
  { label: string; color: string; dot: string }
> = {
  DRAFT: {
    label: "Draft",
    color: "text-[#AAB6C7] bg-white/5 border border-white/10",
    dot: "bg-[#AAB6C7]",
  },
  ACTIVE: {
    label: "Active",
    color: "text-[#4A9EFF] bg-[rgba(74,158,255,0.1)] border border-[rgba(74,158,255,0.3)]",
    dot: "bg-[#4A9EFF] animate-pulse",
  },
  COMPLETED: {
    label: "Completed",
    color: "text-[#16A36A] bg-[rgba(22,163,106,0.1)] border border-[rgba(22,163,106,0.3)]",
    dot: "bg-[#16A36A]",
  },
  CANCELLED: {
    label: "Cancelled",
    color: "text-[#DC6868] bg-[rgba(220,104,104,0.1)] border border-[rgba(220,104,104,0.3)]",
    dot: "bg-[#DC6868]",
  },
};

export function SignalStatusBadge({ status }: { status: SignalStatus }) {
  const config = statusConfig[status];
  return (
    <BaseBadge className={config.color}>
      <span className={`w-1.5 h-1.5 rounded-full ${config.dot}`} />
      {config.label}
    </BaseBadge>
  );
}

const marketColors: Record<Market, string> = {
  FOREX: "text-[#4A9EFF] bg-[rgba(74,158,255,0.1)] border border-[rgba(74,158,255,0.25)]",
  CRYPTO: "text-[#7B6EF6] bg-[rgba(123,110,246,0.1)] border border-[rgba(123,110,246,0.25)]",
  STOCKS: "text-[#22D3EE] bg-[rgba(34,211,238,0.1)] border border-[rgba(34,211,238,0.25)]",
};

export function MarketBadge({ market }: { market: Market }) {
  return (
    <BaseBadge className={marketColors[market]}>
      {market}
    </BaseBadge>
  );
}
