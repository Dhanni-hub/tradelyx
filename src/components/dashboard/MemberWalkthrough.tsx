"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { NavIcon } from "@/components/ui/NavIcon";

const STORAGE_KEY = "tradelyx:member-quick-start-dismissed:v1";

const STEPS = [
  {
    number: "01",
    icon: "markets" as const,
    title: "Choose a market",
    text: "Browse Forex, Crypto, or Stocks to find setups in the markets you follow.",
  },
  {
    number: "02",
    icon: "chart" as const,
    title: "Open the live chart",
    text: "On a signal, tap “Show live chart” to expand TradingView candles right there.",
  },
  {
    number: "03",
    icon: "signals" as const,
    title: "Review the setup",
    text: "Open full details to check entry, stop, targets, timeframe, and updates before deciding what to do.",
  },
];

export function MemberWalkthrough() {
  const [ready, setReady] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        setOpen(window.localStorage.getItem(STORAGE_KEY) !== "dismissed");
      } catch {
        setOpen(true);
      }
      setReady(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  function dismiss() {
    setOpen(false);
    try {
      window.localStorage.setItem(STORAGE_KEY, "dismissed");
    } catch {
      // The guide can still be dismissed for the current page view.
    }
  }

  if (!ready) return null;

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2 text-xs font-semibold text-[#C7CFD1] transition-colors hover:border-white/20 hover:bg-white/[0.06] hover:text-white"
      >
        <NavIcon name="overview" className="size-4" /> Quick guide
      </button>
    );
  }

  return (
    <section
      id="member-quick-start"
      aria-labelledby="member-quick-start-title"
      className="rounded-2xl border border-white/10 bg-[#111216] p-4 sm:p-5"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#D6B46A]">New to TRADElyx?</p>
          <h2 id="member-quick-start-title" className="mt-1 text-lg font-semibold text-[#F4F6FA]">Start with these three steps</h2>
        </div>
        <button
          type="button"
          onClick={dismiss}
          className="shrink-0 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[#AAB6C7] hover:bg-white/[0.06] hover:text-white"
          aria-label="Hide quick start guide"
        >
          Got it
        </button>
      </div>

      <ol className="mt-4 grid gap-3 md:grid-cols-3">
        {STEPS.map((step) => (
          <li key={step.number} className="flex gap-3 rounded-xl border border-white/[0.07] bg-white/[0.025] p-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-[#D6B46A]">
              <NavIcon name={step.icon} className="size-[18px]" />
            </span>
            <div className="min-w-0">
              <p className="text-[10px] font-bold tracking-[0.14em] text-[#929BA7]">STEP {step.number}</p>
              <h3 className="mt-0.5 text-sm font-semibold text-[#F4F6FA]">{step.title}</h3>
              <p className="mt-1 text-xs leading-relaxed text-[#AAB6C7]">{step.text}</p>
            </div>
          </li>
        ))}
      </ol>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.07] pt-3">
        <p className="text-xs leading-relaxed text-[#929BA7]">Locked Pro levels stay private. On a signal details page, use the Share icon for other apps or the WhatsApp icon to send its link.</p>
        <Link href="/signals" className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-[#E9ECEF] px-3.5 py-2 text-xs font-semibold text-[#111214] hover:bg-white">
          Browse signals <NavIcon name="chevron-right" className="size-4" />
        </Link>
      </div>
    </section>
  );
}
