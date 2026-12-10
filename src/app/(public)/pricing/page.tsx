import React from "react";
import Link from "next/link";
import { GlassCard } from "@/components/ui/GlassCard";
import { AccessBadge } from "@/components/ui/Badges";
import { getPublicProPricing } from "@/lib/plans/public-pricing";
import { PlanPriceDisplay } from "@/components/plans/PlanPriceDisplay";
import { createSeoMetadata } from "@/lib/seo/site";

export const dynamic = "force-dynamic";

export const metadata = createSeoMetadata("TRADElyx Pricing", "Compare Free and Pro access, current NGN plan pricing, payment terms, and signal features before subscribing.", "/pricing");

export default async function PricingPage() {
  const proPricing = await getPublicProPricing();
  return (
    <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6 space-y-14">
      <div className="text-center space-y-3 max-w-2xl mx-auto">
        <span className="text-xs font-semibold uppercase tracking-widest text-[#D6B46A]">
          NGN Membership
        </span>
        <h1 className="text-3xl sm:text-5xl font-bold text-[#F4F6FA]">
          Transparent Pricing
        </h1>
        <p className="text-base text-[#AAB6C7]">
          Paystack NGN one-time payments. No hidden fees, no forced recurring
          auto-debit, and full clarity on what you unlock.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Free Tier */}
        <GlassCard level={1} className="p-8 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-2xl font-bold text-[#F4F6FA]">Free</h2>
              <AccessBadge tier="FREE" />
            </div>
            <p className="text-4xl font-bold text-[#F4F6FA] tabular-nums mb-2">
              ₦0
              <span className="text-sm font-normal text-[#AAB6C7]"> / forever</span>
            </p>
            <p className="text-sm text-[#AAB6C7] mb-6">
              Ideal for exploring Tradelyx signal quality and chart clarity.
            </p>
            <ul className="space-y-3 text-sm text-[#F4F6FA] mb-8">
              <li className="flex items-center gap-2.5">
                <span className="text-[#16A36A]">✓</span> Curated Free signals (Forex, Crypto, Stocks)
              </li>
              <li className="flex items-center gap-2.5">
                <span className="text-[#16A36A]">✓</span> Deterministic setup charts &amp; PNG export
              </li>
              <li className="flex items-center gap-2.5">
                <span className="text-[#16A36A]">✓</span> Standard 7-day signal history
              </li>
              <li className="flex items-center gap-2.5">
                <span className="text-[#16A36A]">✓</span> In-app notifications
              </li>
            </ul>
          </div>
          <Link
            href="/register"
            className="glass-btn glass-btn-secondary w-full py-3 rounded-xl text-sm"
          >
            Get Started Free
          </Link>
        </GlassCard>

        {/* Pro Tier */}
        <GlassCard
          level={2}
          className="relative isolate overflow-hidden p-8 flex flex-col justify-between border-[rgba(214,180,106,0.35)] shadow-[0_18px_70px_rgba(214,180,106,0.08)]"
        >
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-8 top-0 h-px bg-[#D6B46A]/35" />
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-2xl font-bold text-[#F4F6FA]">Pro</h2>
              <AccessBadge tier="PRO" />
            </div>
            {proPricing ? (
              <PlanPriceDisplay
                priceKobo={proPricing.priceKobo}
                originalPriceKobo={proPricing.originalPriceKobo}
                durationDays={proPricing.durationDays}
              />
            ) : <p className="text-2xl font-bold text-[#F4F6FA]">See current pricing</p>}
            <p className="text-sm text-[#AAB6C7] mb-6">
              {proPricing?.description ?? "Review the current Pro features and access terms before subscribing."}
            </p>
            {proPricing?.benefits.length ? (
              <ul className="space-y-3 text-sm text-[#F4F6FA] mb-8">
                {proPricing.benefits.map((benefit) => (
                  <li key={benefit} className="flex items-start gap-2.5">
                    <span aria-hidden="true" className="mt-0.5 inline-flex size-5 shrink-0 items-center justify-center rounded-full bg-[#D6B46A]/10 text-xs text-[#D6B46A]">✓</span>
                    <span>{benefit}</span>
                  </li>
                ))}
              </ul>
            ) : null}
            <ul className={`space-y-3 text-sm text-[#F4F6FA] mb-8 ${proPricing ? "hidden" : ""}`}>
              <li className="flex items-center gap-2.5">
                <span className="text-[#D6B46A]">★</span> Everything in Free
              </li>
              <li className="flex items-center gap-2.5">
                <span className="text-[#D6B46A]">★</span> All Pro signals across Forex, Crypto &amp; Stocks
              </li>
              <li className="flex items-center gap-2.5">
                <span className="text-[#D6B46A]">★</span> Full entry, stop-loss, multi-TP &amp; analyst notes
              </li>
              <li className="flex items-center gap-2.5">
                <span className="text-[#D6B46A]">★</span> Extended 30-day signal history
              </li>
              <li className="flex items-center gap-2.5">
                <span className="text-[#D6B46A]">★</span> Priority notifications &amp; revision alerts
              </li>
            </ul>
          </div>
          <Link
            href="/register"
            className="glass-btn glass-btn-gold w-full py-3 rounded-xl text-sm"
          >
            Sign Up &amp; Upgrade to Pro
          </Link>
        </GlassCard>
      </div>

      <GlassCard level={1} className="p-6 text-sm text-[#AAB6C7] space-y-2">
        <h3 className="text-base font-semibold text-[#F4F6FA]">
          Billing &amp; Price Protection Policy
        </h3>
        <p>
          Payments are processed in Nigerian Naira (NGN) via Paystack. If the
          Super Admin updates the Pro plan price or duration, existing active
          subscriptions keep their original purchase amount and expiry date.
        </p>
      </GlassCard>
    </div>
  );
}
