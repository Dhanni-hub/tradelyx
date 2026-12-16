import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { GlassCard } from "@/components/ui/GlassCard";
import { LandingSetupPreview } from "@/components/marketing/LandingSetupPreview";
import { MarketShowcase } from "@/components/marketing/MarketShowcase";
import { RevealOnView } from "@/components/marketing/RevealOnView";
import { FeatureShowcase } from "@/components/marketing/FeatureShowcase";
import { InteractivePricingComparison } from "@/components/plans/InteractivePricingComparison";
import { getPublicProPricing } from "@/lib/plans/public-pricing";
import { formatNgn } from "@/lib/payments/paystack";
import { createSeoMetadata } from "@/lib/seo/site";

export const dynamic = "force-dynamic";
const homeTitle = "TRADElyx – Forex, Crypto & Stock Trading Signals and Market Analysis";
const homeDescription = "Explore structured Forex, cryptocurrency and stock market analysis with TRADElyx. Discover analyst-reviewed trading setups, defined entry levels, stop losses, profit targets and transparent signal history.";
export const metadata: Metadata = {
  ...createSeoMetadata(homeTitle, homeDescription, "/"),
  title: { absolute: homeTitle },
};

const HOME_FAQS = [
  {
    q: "Does Tradelyx execute trades automatically for me?",
    a: "No. Tradelyx is an informational trading-signals platform, not a broker, exchange, or trading bot. You stay in complete control of your own account and execution.",
  },
  {
    q: "Will every signal be profitable?",
    a: "No. Setups can lose, and past results do not predict future outcomes. Review the stop level and manage your own risk.",
  },
  {
    q: "How are results tracked?",
    a: "Closed signals record the exit outcome and result in R-multiples. Wins and losses remain in the public history.",
  },
];

export default async function HomePage() {
  const proPricing = await getPublicProPricing();
  return (
    <div className="pb-12">
      {/* ── 1. HERO ──────────────────────────────────────────────── */}
      <section className="landing-hero relative overflow-hidden pt-8 pb-12 sm:pt-16 sm:pb-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
            {/* Left copy */}
            <div className="space-y-5 text-center lg:col-span-6 lg:space-y-7 lg:text-left">
              <div className="inline-flex items-center gap-2 glass-l1 rounded-full px-4 py-1.5 text-xs font-medium text-[#AAB6C7]">
                <span className="w-2 h-2 rounded-full bg-[#4A9EFF] animate-pulse" />
                <span>Liquid Glass Financial Intelligence</span>
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight leading-[1.08] text-[#F4F6FA]">
                Trading signals.{" "}
                <span className="text-gradient-blue-violet">Clear setups.</span>{" "}
                Better-informed decisions.
              </h1>

              <p className="mx-auto max-w-2xl text-base leading-relaxed text-[#AAB6C7] sm:text-lg lg:mx-0">
                Explore analyst-curated Forex, Crypto, and Stock signal setups in
                one calm, precision-engineered workspace—with transparent levels,
                risk zones, and revision history.
              </p>

              <div className="flex w-full items-center justify-center gap-3 pt-1 lg:justify-start">
                <Link
                  href="/register"
                  className="start-free-cta glass-btn glass-btn-primary inline-flex min-h-12 min-w-0 flex-1 items-center justify-center whitespace-nowrap rounded-2xl px-3 py-3 text-sm font-bold sm:flex-none sm:px-7 sm:text-base"
                >
                  Start free
                </Link>
                <Link
                  href="/signals"
                  className="glass-btn glass-btn-secondary inline-flex min-h-12 min-w-0 flex-1 items-center justify-center whitespace-nowrap rounded-2xl px-3 py-3 text-sm font-semibold sm:flex-none sm:px-7 sm:text-base"
                >
                  View signals
                </Link>
              </div>
            </div>
            <div className="mx-auto w-full max-w-xl lg:col-span-6">
              <LandingSetupPreview />
            </div>
          </div>
        </div>
      </section>

      <section className="py-14 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <RevealOnView><MarketShowcase /></RevealOnView>
        </div>
      </section>

      {/* ── 4. HOW SIGNALS WORK ──────────────────────────────────── */}
      <section className="py-10 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-8 sm:mb-12 space-y-3">
            <span className="text-xs font-semibold uppercase tracking-widest text-[#22D3EE]">
              Inside Tradelyx
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#F4F6FA]">
              Built for clarity, not hype
            </h2>
            <p className="text-sm sm:text-base text-[#AAB6C7]">A closer look at the tools behind each setup.</p>
          </div>

          <RevealOnView>
            <FeatureShowcase />
          </RevealOnView>
        </div>
      </section>

      {/* ── 5. FREE VS PRO COMPARISON ────────────────────────────── */}
      <section className="py-10 sm:py-16">
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-12 space-y-3">
            <span className="text-xs font-semibold uppercase tracking-widest text-[#D6B46A]">
              Membership
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#F4F6FA]">
              Start Free. Upgrade when you need Pro.
            </h2>
            <p className="text-sm sm:text-base text-[#AAB6C7]">
              Transparent NGN pricing with Paystack. No hidden fees or forced
              auto-renewals.
            </p>
          </div>

          <RevealOnView>
            <InteractivePricingComparison pro={proPricing ? {
              price: formatNgn(proPricing.priceKobo),
              originalPrice: proPricing.originalPriceKobo !== null && proPricing.originalPriceKobo > proPricing.priceKobo ? formatNgn(proPricing.originalPriceKobo) : null,
              durationDays: proPricing.durationDays,
              description: proPricing.description,
              benefits: proPricing.benefits,
            } : null} />
          </RevealOnView>
        </div>
      </section>

      {/* ── 6. FAQ PREVIEW ───────────────────────────────────────── */}
      <section className="py-10 sm:py-16">
        <div className="mx-auto max-w-4xl px-4 sm:px-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <span className="text-xs font-semibold uppercase tracking-widest text-[#4A9EFF]">
                Questions
              </span>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#F4F6FA] mt-1">
                Frequently asked
              </h2>
            </div>
            <Link
              href="/faq"
              className="text-sm text-[#4A9EFF] hover:text-[#7B6EF6] transition-colors"
            >
              View all FAQs →
            </Link>
          </div>

          <div className="space-y-4">
            {HOME_FAQS.map((item) => (
              <GlassCard key={item.q} level={1} className="p-5">
                <h3 className="text-base font-semibold text-[#F4F6FA] mb-2">
                  {item.q}
                </h3>
                <p className="text-sm text-[#AAB6C7] leading-relaxed">
                  {item.a}
                </p>
              </GlassCard>
            ))}
          </div>
        </div>
      </section>

      {/* ── 7. FINAL CTA ─────────────────────────────────────────── */}
      <section className="py-10 sm:py-16">
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <GlassCard
            level={2}
            className="p-8 sm:p-12 text-center relative overflow-hidden"
          >
            <h2 className="text-2xl sm:text-4xl font-bold text-[#F4F6FA] mb-3">
              Ready for clearer market setups?
            </h2>
            <p className="text-sm sm:text-base text-[#AAB6C7] max-w-xl mx-auto mb-7">
              Join Tradelyx for free today and inspect structured Forex, Crypto,
              and Stock setups with full transparency.
            </p>
            <div className="flex flex-col sm:flex-row justify-center gap-4">
              <Link
                href="/register"
                className="glass-btn glass-btn-primary px-8 py-3.5 text-sm sm:text-base rounded-2xl"
              >
                Create free account
              </Link>
              <Link
                href="/pricing"
                className="glass-btn glass-btn-secondary px-8 py-3.5 text-sm sm:text-base rounded-2xl"
              >
                Compare Free &amp; Pro
              </Link>
            </div>
          </GlassCard>
        </div>
      </section>
      <p className="mx-auto max-w-3xl px-4 text-center text-xs leading-relaxed text-[#AAB6C7]/70">Trading Forex, cryptocurrency and stocks involves risk, including possible loss of capital. TRADElyx signals are informational and educational, not financial advice.</p>
    </div>
  );
}
