"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { createPortal } from "react-dom";
import { NavIcon } from "@/components/ui/NavIcon";

// Bump the version when the guide's content or first-run experience changes.
const STORAGE_KEY = "tradelyx:member-starter-guide:v2";

const STEPS = [
  {
    icon: "home" as const,
    title: "Start from your dashboard",
    text: "Your dashboard is the home base: it shows your access level, market shortcuts, and the newest active setups.",
    tip: "Choose a market or open all signals to begin.",
    action: { href: "/signals", label: "Browse signals" },
  },
  {
    icon: "markets" as const,
    title: "Find the market you follow",
    text: "On Signals, choose Forex, Crypto, or Stocks. Use Active for current setups, or switch to Closed and Cancelled to review history.",
    tip: "Filters only change what you see; they do not change a signal.",
    action: { href: "/signals", label: "Open Signals" },
  },
  {
    icon: "signals" as const,
    title: "Read a setup at a glance",
    text: "Check the symbol, BUY or SELL direction, access badge, timeframe, status, and update time. When available, Entry is the planned price, SL is the stop loss, and TP is a take-profit target.",
    tip: "R:R compares the target distance with the stop distance. It is a planning measure, not a promise of a result.",
    action: { href: "/signals", label: "See the signal feed" },
  },
  {
    icon: "chart" as const,
    title: "Open details and the chart",
    text: "Tap a signal or its Full signal details link to view the complete setup, analyst notes, updates, and revision history. On the feed, Show live chart expands the market candles under that setup.",
    tip: "The candles show market activity; the signal levels remain listed separately.",
    action: { href: "/signals", label: "Explore a signal" },
  },
  {
    icon: "lock" as const,
    title: "Know what Free and Pro include",
    text: "Free members can open Free setups. Pro membership adds access to Pro setups and the benefits shown on the Pro & Billing page. Locked Pro levels stay hidden for Free members.",
    tip: "Review the current price, duration, and benefits before choosing to upgrade.",
    action: { href: "/subscription", label: "View Pro & Billing" },
  },
  {
    icon: "copy" as const,
    title: "Copy or share a setup",
    text: "Use the copy icon to copy the levels available to your account. On signal details, use Share or WhatsApp to send the signal link to another app.",
    tip: "A copied or shared link does not unlock Pro-only values for a Free account.",
    action: { href: "/signals", label: "Find a signal to share" },
  },
  {
    icon: "bell" as const,
    title: "Keep up with signal updates",
    text: "The bell opens your in-site notifications. To receive updates through Telegram when you are away, open Profile and connect your Telegram account.",
    tip: "You can return to Notifications anytime from the navigation menu.",
    action: { href: "/profile", label: "Open Profile" },
  },
  {
    icon: "settings" as const,
    title: "Manage your account",
    text: "Profile contains your membership, Telegram connection, invite link, and app installation options. Settings is where you update account details or manage account deletion.",
    tip: "Pro & Billing shows your current plan and payment history.",
    action: { href: "/settings", label: "Open Settings" },
  },
  {
    icon: "shield" as const,
    title: "Use market analysis thoughtfully",
    text: "Tradelyx signals are educational market analysis, not personal financial advice. Review the setup and its stop loss, decide whether it fits your own plan, and understand that trading can result in losses.",
    tip: "Read the Risk Management page for more on using stop losses and managing exposure.",
    action: { href: "/risk-management", label: "Read Risk Management" },
  },
];

export function MemberWalkthrough({ forceOpen = false }: { forceOpen?: boolean }) {
  const [ready, setReady] = useState(false);
  const [open, setOpen] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);
  const dialogRef = useRef<HTMLElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const step = STEPS[stepIndex];
  const isLastStep = stepIndex === STEPS.length - 1;

  useEffect(() => {
    const timer = window.setTimeout(() => {
      let shouldOpen = forceOpen;
      try {
        shouldOpen ||= !window.localStorage.getItem(STORAGE_KEY);
      } catch {
        shouldOpen = true;
      }
      setOpen(shouldOpen);
      setReady(true);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [forceOpen]);

  const closeGuide = useCallback((completed = false) => {
    setOpen(false);
    try {
      window.localStorage.setItem(STORAGE_KEY, completed ? "completed" : "dismissed");
    } catch {
      // Keep this dismissal for the current visit when storage is unavailable.
    }
  }, []);

  useEffect(() => {
    if (!open) return;

    const previousFocus = document.activeElement instanceof HTMLElement
      ? document.activeElement
      : null;
    const triggerElement = triggerRef.current;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        closeGuide();
        return;
      }
      if (event.key !== "Tab") return;

      const focusable = dialogRef.current?.querySelectorAll<HTMLElement>(
        'button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])',
      );
      if (!focusable?.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
      if (previousFocus?.isConnected && previousFocus !== document.body) previousFocus.focus();
      else triggerElement?.focus();
    };
  }, [open, closeGuide]);

  function openGuide() {
    setStepIndex(0);
    setOpen(true);
  }

  function goToAction() {
    closeGuide();
  }

  if (!ready) return null;

  return (
    <>
      <button
        ref={triggerRef}
        id="member-quick-start"
        type="button"
        onClick={openGuide}
        className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/10 bg-white/[0.035] px-3.5 py-2.5 text-sm font-semibold text-[#E5E8EB] transition-colors hover:border-white/20 hover:bg-white/[0.07] hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D6B46A]"
      >
        <NavIcon name="overview" className="size-4 text-[#D6B46A]" />
        How to use TRADElyx
      </button>

      {open && typeof document !== "undefined" && createPortal(
        <div
          className="guide-overlay-enter fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto overscroll-contain bg-black/80 p-3 backdrop-blur-sm sm:p-6"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeGuide();
          }}
        >
          <section
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="member-guide-title"
            aria-describedby="member-guide-description"
            tabIndex={-1}
            className="my-auto max-h-[calc(100dvh-1.5rem)] w-full max-w-xl overflow-y-auto rounded-[1.6rem] border border-white/12 bg-[#101216] shadow-[0_24px_90px_rgba(0,0,0,0.72)] outline-none sm:max-h-[calc(100dvh-3rem)]"
          >
            <div className="flex items-start justify-between gap-4 border-b border-white/10 px-5 pb-4 pt-5 sm:px-7 sm:pt-6">
              <div className="min-w-0">
                <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#D6B46A]">TRADElyx starter guide</p>
                <h2 id="member-guide-title" className="mt-1 text-xl font-bold text-[#F4F6FA] sm:text-2xl">Your first steps</h2>
                <p id="member-guide-description" className="mt-1 text-sm leading-relaxed text-[#AAB6C7]">A quick tour of signals, charts, membership, and your account.</p>
              </div>
              <button
                ref={closeButtonRef}
                type="button"
                onClick={() => closeGuide()}
                aria-label="Close starter guide"
                title="Close guide"
                className="inline-flex size-10 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/[0.035] text-[#C5CCD5] transition-colors hover:border-white/20 hover:bg-white/[0.09] hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D6B46A]"
              >
                <NavIcon name="close" className="size-5" />
              </button>
            </div>

            <div className="px-5 py-5 sm:px-7 sm:py-6">
              <div className="mb-4 flex items-center justify-between gap-3">
                <span className="text-xs font-semibold tabular-nums text-[#AAB6C7]" aria-live="polite">
                  Step {stepIndex + 1} of {STEPS.length}
                </span>
                <div className="flex gap-1.5" aria-hidden="true">
                  {STEPS.map((item, index) => (
                    <span key={item.title} className={`h-1.5 rounded-full transition-[width,background-color] duration-300 ${index === stepIndex ? "w-6 bg-[#D6B46A]" : index < stepIndex ? "w-2 bg-white/45" : "w-2 bg-white/15"}`} />
                  ))}
                </div>
              </div>

              <article key={step.title} className="guide-step-enter min-h-[245px] rounded-2xl border border-white/10 bg-[#16191D] p-4 sm:min-h-[230px] sm:p-5">
                <div className="flex size-11 items-center justify-center rounded-2xl border border-[#D6B46A]/20 bg-[#D6B46A]/[0.08] text-[#E6C77F]">
                  <NavIcon name={step.icon} className="size-5" />
                </div>
                <h3 className="mt-4 text-lg font-bold text-[#F4F6FA] sm:text-xl">{step.title}</h3>
                <p className="mt-2 text-[15px] leading-6 text-[#D0D5DC]">{step.text}</p>
                <p className="mt-4 rounded-xl border-l-2 border-[#D6B46A]/60 bg-white/[0.025] px-3 py-2.5 text-sm leading-relaxed text-[#AAB6C7]">
                  <span className="font-semibold text-[#E4C77F]">Helpful tip: </span>{step.tip}
                </p>
              </article>

              <div className="mt-4 flex min-h-11 flex-wrap items-center justify-between gap-3">
                {step.action ? (
                  <Link
                    href={step.action.href}
                    onClick={goToAction}
                    className="inline-flex min-h-10 items-center gap-1.5 rounded-lg px-2 py-2 text-sm font-semibold text-[#D6B46A] transition-colors hover:bg-[#D6B46A]/[0.07] hover:text-[#F3D88F] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D6B46A]"
                  >
                    {step.action.label}<NavIcon name="chevron-right" className="size-4" />
                  </Link>
                ) : <span />}
                <div className="ml-auto flex items-center gap-2">
                  <button
                    type="button"
                    disabled={stepIndex === 0}
                    onClick={() => setStepIndex((current) => Math.max(0, current - 1))}
                    className="inline-flex min-h-11 items-center justify-center rounded-xl border border-white/10 px-4 text-sm font-semibold text-[#C5CCD5] transition-colors hover:bg-white/[0.06] hover:text-white disabled:cursor-not-allowed disabled:opacity-35"
                  >
                    Back
                  </button>
                  <button
                    type="button"
                    onClick={() => isLastStep ? closeGuide(true) : setStepIndex((current) => Math.min(STEPS.length - 1, current + 1))}
                    className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#D6B46A] px-4 text-sm font-bold text-[#111214] transition-colors hover:bg-[#E5C77F] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E5C77F]"
                  >
                    {isLastStep ? "Finish" : "Next step"}
                    {!isLastStep && <NavIcon name="chevron-right" className="size-4" />}
                  </button>
                </div>
              </div>
            </div>
          </section>
        </div>,
        document.body,
      )}
    </>
  );
}
