import React from "react";
import { GlassCard } from "@/components/ui/GlassCard";
import { createSeoMetadata } from "@/lib/seo/site";

export const metadata = createSeoMetadata("Trading Risk Disclosure", "Read TRADElyx's risk disclosure for Forex, cryptocurrency, and stock analysis and signal information.", "/risk-disclosure");

export default function RiskDisclosurePage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6 space-y-8">
      <div className="space-y-2">
        <h1 className="text-3xl sm:text-4xl font-bold text-[#F4F6FA]">
          Risk Disclosure
        </h1>
        <p className="text-sm text-[#E3A93B]">
          Please read carefully before using any trading signals.
        </p>
      </div>

      <GlassCard level={2} className="p-6 sm:p-8 space-y-6 text-sm text-[#AAB6C7] leading-relaxed border-l-4 border-l-[#E3A93B]">
        <section className="space-y-2">
          <h2 className="text-lg font-semibold text-[#F4F6FA]">High-Risk Warning</h2>
          <p>
            Trading Foreign Exchange (Forex), Cryptocurrencies, and Equities
            carries a high level of risk and may not be suitable for all
            investors. Leverage can work both for and against you, and you may
            lose more than your initial capital depending on your broker.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold text-[#F4F6FA]">Informational Purpose Only</h2>
          <p>
            All signals, analysis notes, and setup illustrations published on
            Tradelyx are for informational and educational purposes only. They do
            not constitute personalized financial, investment, tax, or legal
            advice.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold text-[#F4F6FA]">Setup Illustrations</h2>
          <p>
            Charts displayed on Tradelyx are deterministic setup illustrations
            generated from analyst-entered price levels. They do not represent
            live or historical exchange feeds. Always verify live market pricing
            on your own broker or exchange before placing any order.
          </p>
        </section>
      </GlassCard>
    </div>
  );
}
