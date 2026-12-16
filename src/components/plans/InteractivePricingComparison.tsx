"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { GlassCard } from "@/components/ui/GlassCard";
import { AccessBadge } from "@/components/ui/Badges";

interface InteractivePricingComparisonProps {
  pro: null | {
    price: string;
    originalPrice: string | null;
    durationDays: number;
    description: string;
    benefits: string[];
  };
}

const comparison = [
  ["Signal access", "Published Free signals", "Published Free and Pro signals"],
  ["Setup details", "Free setup levels", "Full levels and notes on Pro setups"],
  ["Market coverage", "Forex, Crypto and Stocks", "Forex, Crypto and Stocks"],
  ["Plan terms", "Free access", "Admin-configured price and duration"],
] as const;

export function InteractivePricingComparison({ pro }: InteractivePricingComparisonProps) {
  const [selected, setSelected] = useState<"FREE" | "PRO">("PRO");
  const cardsRef = useRef<HTMLDivElement>(null);

  function selectPlan(plan: "FREE" | "PRO") {
    setSelected(plan);
    const card = cardsRef.current?.querySelector<HTMLElement>(`[data-plan="${plan}"]`);
    card?.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
  }

  return (
    <div className="space-y-7">
      <div className="relative mx-auto flex w-fit items-center gap-1 rounded-full border border-white/10 bg-[#10131A] p-1.5" role="group" aria-label="Choose a plan to focus">
        {(["FREE", "PRO"] as const).map((plan) => (
          <button
            key={plan}
            type="button"
            aria-pressed={selected === plan}
            onClick={() => selectPlan(plan)}
            className={`pricing-switch-option ${selected === plan ? "is-selected" : ""}`}
          >
            {plan === "FREE" ? "Free" : "Pro"}
          </button>
        ))}
        <span aria-hidden="true" className={`pricing-switch-indicator ${selected === "PRO" ? "is-pro" : ""}`} />
      </div>

      <div ref={cardsRef} className="pricing-cards-scroll grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5" onScroll={(event) => {
        const element = event.currentTarget;
        if (element.scrollWidth > element.clientWidth) {
          const cards = [...element.querySelectorAll<HTMLElement>("[data-plan]")];
          const center = element.scrollLeft + element.clientWidth / 2;
          const closest = cards.reduce((best, card) => {
            const distance = Math.abs(card.offsetLeft + card.offsetWidth / 2 - center);
            return distance < best.distance ? { plan: card.dataset.plan as "FREE" | "PRO", distance } : best;
          }, { plan: "FREE" as "FREE" | "PRO", distance: Number.POSITIVE_INFINITY });
          setSelected(closest.plan);
        }
      }}>
        <article data-plan="FREE" aria-current={selected === "FREE" ? "true" : undefined} className={`pricing-plan-card min-w-0 ${selected === "FREE" ? "is-focused" : ""}`}>
        <GlassCard level={1} className="h-full p-5 sm:p-7">
          <div className="flex h-full flex-col">
            <div className="mb-5 flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#8FB9D8]">Start exploring</p>
                <h2 className="mt-1 text-2xl font-bold text-[#F4F6FA]">Free</h2>
              </div>
              <AccessBadge tier="FREE" />
            </div>
            <p className="mb-1 text-4xl font-bold tabular-nums text-white">₦0</p>
            <p className="mb-5 text-sm text-[#AAB6C7]">No payment required</p>
            <p className="mb-6 min-h-10 text-sm leading-relaxed text-[#B9C4D1]">Explore Tradelyx with curated Free signals and setup charts.</p>
            <Link href="/register" className="glass-btn glass-btn-secondary mt-auto w-full rounded-xl py-3 text-center text-sm font-semibold">Create a Free account</Link>
          </div>
        </GlassCard>
        </article>

        <article data-plan="PRO" aria-current={selected === "PRO" ? "true" : undefined} className={`pricing-plan-card min-w-0 ${selected === "PRO" ? "is-focused" : ""}`}>
        <GlassCard level={2} className="h-full p-5 sm:p-7">
          <div className="flex h-full flex-col">
            <div className="mb-5 flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#56C7E9]">More detail, more context</p>
                <h2 className="mt-1 text-2xl font-bold text-[#F4F6FA]">Pro</h2>
              </div>
              <AccessBadge tier="PRO" />
            </div>
            {pro ? (
              <>
                <div className="mb-1 flex flex-wrap items-baseline gap-x-2">
                  {pro.originalPrice && <s className="text-sm text-[#AAB6C7]">{pro.originalPrice}</s>}
                  <p className="text-4xl font-bold tabular-nums text-[#E5C77F]">{pro.price}</p>
                </div>
                <p className="mb-5 text-sm text-[#AAB6C7]">{pro.durationDays} days · one-time payment</p>
                <p className="mb-5 min-h-10 text-sm leading-relaxed text-[#B9C4D1]">{pro.description}</p>
                {pro.benefits.length > 0 && <ul className="mb-6 space-y-2.5 text-sm text-[#E9EDF2]">{pro.benefits.map((benefit) => <li key={benefit} className="flex gap-2"><span aria-hidden="true" className="text-[#59D5EE]">✓</span><span>{benefit}</span></li>)}</ul>}
              </>
            ) : (
              <>
                <p className="mb-1 text-2xl font-bold text-[#F4F6FA]">See current pricing</p>
                <p className="mb-5 text-sm text-[#AAB6C7]">Price and duration are not currently published.</p>
                <p className="mb-5 min-h-10 text-sm leading-relaxed text-[#B9C4D1]">Review the current Pro features and access terms before subscribing.</p>
              </>
            )}
            <Link href="/register" className="glass-btn glass-btn-gold mt-auto w-full rounded-xl py-3 text-center text-sm font-semibold shadow-[0_8px_28px_rgba(78,194,224,0.12)]">Continue to Pro</Link>
          </div>
        </GlassCard>
        </article>
      </div>

      <section aria-labelledby="plan-comparison" className="overflow-hidden rounded-2xl border border-white/10 bg-[#0D1016]/90">
        <div className="border-b border-white/10 px-4 py-4 sm:px-6">
          <h2 id="plan-comparison" className="text-base font-semibold text-[#F4F6FA]">Compare access</h2>
          <p className="mt-1 text-xs text-[#AAB6C7]">See what comes with each membership.</p>
        </div>
        <div className="divide-y divide-white/[0.07]">
          {comparison.map(([feature, free, proValue], index) => (
            <div key={feature} className="pricing-feature-row grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-3 px-4 py-3.5 sm:grid-cols-[1.2fr_1fr_1fr] sm:px-6" style={{ animationDelay: `${index * 35}ms` }}>
              <p className="col-span-2 text-xs font-semibold text-[#BBC5D0] sm:col-span-1 sm:text-sm">{feature}</p>
              <p className="text-xs leading-relaxed text-[#AAB6C7] sm:text-sm"><span className="mb-1 block text-[10px] uppercase tracking-wider text-[#78899A] sm:hidden">Free</span>{free}</p>
              <p className="text-xs leading-relaxed text-[#E2EAF0] sm:text-sm"><span className="mb-1 block text-[10px] uppercase tracking-wider text-[#55C8E7] sm:hidden">Pro</span>{proValue}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
