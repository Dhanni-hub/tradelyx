import React from "react";
import Link from "next/link";
import { GlassCard } from "@/components/ui/GlassCard";
import { NavIcon } from "@/components/ui/NavIcon";
import { BreadcrumbStructuredData } from "@/components/seo/StructuredData";
import { createSeoMetadata } from "@/lib/seo/site";

export const metadata = createSeoMetadata("How TRADElyx Works", "See how analysts draft, review, publish, update, and record Forex, crypto, and stock signal setups.", "/how-it-works");

const LIFECYCLE = [
  {
    phase: "1. Draft & Validation",
    detail:
      "Analysts enter instrument, direction (BUY/SELL), entry price or limit range, stop-loss, and staged take-profit targets. Direction-aware validation ensures logical price levels.",
  },
  {
    phase: "2. Setup Illustration & Publish",
    detail:
      "Tradelyx generates a deterministic setup chart directly from the entered values and publishes the signal to eligible Free or Pro members.",
  },
  {
    phase: "3. Revisions & Transparency",
    detail:
      "Material updates to an active signal create an immutable revision snapshot and a visible update notice. Completed or cancelled signals—including losses—remain in history.",
  },
];

export default function HowItWorksPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6 space-y-14">
      <BreadcrumbStructuredData items={[{ name: "Home", path: "/" }, { name: "How It Works", path: "/how-it-works" }]} />
      <div className="text-center space-y-4">
        <div className="flex justify-center mb-4">
          <NavIcon name="signals" className="size-7 text-[#8FC7B8]" />
        </div>
        <h1 className="text-3xl sm:text-5xl font-bold text-[#F4F6FA]">
          How <span className="text-gradient-blue-violet">Tradelyx</span> Works
        </h1>
        <p className="text-base text-[#AAB6C7] max-w-2xl mx-auto">
          From manual analyst curation to transparent outcome tracking—every step
          is designed for clarity and accountability.
        </p>
      </div>

      <div className="space-y-5">
        {LIFECYCLE.map((item) => (
          <GlassCard key={item.phase} level={2} className="p-6 sm:p-8 space-y-2">
            <h2 className="text-xl font-bold text-[#F4F6FA]">{item.phase}</h2>
            <p className="text-sm sm:text-base text-[#AAB6C7] leading-relaxed">
              {item.detail}
            </p>
          </GlassCard>
        ))}
      </div>

      <GlassCard level={1} className="p-6 sm:p-8 flex flex-col sm:flex-row items-center justify-between gap-6">
        <div>
          <h3 className="text-lg font-semibold text-[#F4F6FA]">
            Ready to explore your first setup?
          </h3>
          <p className="text-sm text-[#AAB6C7] mt-1">
            Create a free member account in seconds—no card required.
          </p>
        </div>
        <Link
          href="/register"
          className="glass-btn glass-btn-primary px-6 py-3 rounded-xl text-sm shrink-0"
        >
          Create Free Account
        </Link>
      </GlassCard>
    </div>
  );
}
