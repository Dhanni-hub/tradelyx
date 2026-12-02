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
    <BaseBadge className={tier === "PRO" ? "badge-pro" : "border border-white/10 bg-white/[0.04] text-[#C7CFD1]"}>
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
  SUBMITTED_FOR_REVIEW: { label: "In review", color: "text-[#D6B46A] bg-[rgba(214,180,106,0.1)] border border-[rgba(214,180,106,0.3)]", dot: "bg-[#D6B46A]" },
  RETURNED_FOR_CORRECTION: { label: "Needs changes", color: "text-[#D6B46A] bg-[rgba(214,180,106,0.1)] border border-[rgba(214,180,106,0.3)]", dot: "bg-[#D6B46A]" },
  REJECTED: { label: "Rejected", color: "text-[#DC6868] bg-[rgba(220,104,104,0.1)] border border-[rgba(220,104,104,0.3)]", dot: "bg-[#DC6868]" },
  APPROVED: { label: "Approved", color: "text-[#16A36A] bg-[rgba(22,163,106,0.1)] border border-[rgba(22,163,106,0.3)]", dot: "bg-[#16A36A]" },
  ACTIVE: {
    label: "Active",
    color: "text-[#D2D5D8] bg-white/[0.04] border border-white/10",
    dot: "bg-[#AAB6C7]",
  },
  TP1_HIT: {
    label: "TP1 hit",
    color: "text-[#16A36A] bg-[rgba(22,163,106,0.1)] border border-[rgba(22,163,106,0.3)]",
    dot: "bg-[#16A36A]",
  },
  TP2_HIT: {
    label: "TP2 hit",
    color: "text-[#16A36A] bg-[rgba(22,163,106,0.1)] border border-[rgba(22,163,106,0.3)]",
    dot: "bg-[#16A36A]",
  },
  TP3_HIT: {
    label: "TP3 hit",
    color: "text-[#16A36A] bg-[rgba(22,163,106,0.1)] border border-[rgba(22,163,106,0.3)]",
    dot: "bg-[#16A36A]",
  },
  SL_HIT: {
    label: "SL hit",
    color: "text-[#DC6868] bg-[rgba(220,104,104,0.1)] border border-[rgba(220,104,104,0.3)]",
    dot: "bg-[#DC6868]",
  },
  CLOSED_MANUAL: {
    label: "Closed",
    color: "text-[#AAB6C7] bg-white/5 border border-white/10",
    dot: "bg-[#AAB6C7]",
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
  FOREX: "text-[#C7CFD1] bg-white/[0.04] border border-white/10",
  CRYPTO: "text-[#C7CFD1] bg-white/[0.04] border border-white/10",
  STOCKS: "text-[#C7CFD1] bg-white/[0.04] border border-white/10",
};

export function MarketBadge({ market }: { market: Market }) {
  return (
    <BaseBadge className={marketColors[market]}>
      {market}
    </BaseBadge>
  );
}
