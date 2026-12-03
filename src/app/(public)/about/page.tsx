import React from "react";
import { GlassCard } from "@/components/ui/GlassCard";
import { NavIcon } from "@/components/ui/NavIcon";
import { createSeoMetadata } from "@/lib/seo/site";

export const metadata = createSeoMetadata("About TRADElyx", "Learn about TRADElyx, our signal research process, transparency practices, and platform limits.", "/about");

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6 space-y-10">
      <div className="text-center space-y-4">
        <div className="flex justify-center">
          <NavIcon name="overview" className="size-7 text-[#8FC7B8]" />
        </div>
        <h1 className="text-3xl sm:text-5xl font-bold text-[#F4F6FA]">
          About <span className="text-gradient-blue-violet">Tradelyx</span>
        </h1>
        <p className="text-base text-[#AAB6C7] max-w-2xl mx-auto">
          Built to replace noisy chat-group calls with a calm, accountable,
          Apple-inspired financial intelligence workspace.
        </p>
      </div>

      <GlassCard level={2} className="p-7 sm:p-9 space-y-4">
        <h2 className="text-xl font-bold text-[#F4F6FA]">Our Philosophy</h2>
        <p className="text-sm sm:text-base text-[#AAB6C7] leading-relaxed">
          Markets reward discipline, clear invalidation levels, and honest
          record-keeping. Tradelyx gives traders structured signal setups with
          explicit entry, stop-loss, and take-profit zones—backed by immutable
          revision logs so nothing is ever quietly erased.
        </p>
      </GlassCard>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <GlassCard level={1} className="p-6 space-y-2">
          <h3 className="text-base font-semibold text-[#16A36A]">
            What Tradelyx Is
          </h3>
          <ul className="space-y-2 text-sm text-[#AAB6C7]">
            <li>• Manually curated Forex, Crypto, and Stock signals</li>
            <li>• Deterministic setup illustrations &amp; R:R clarity</li>
            <li>• Honest outcome &amp; revision history</li>
            <li>• NGN-native Pro access via Paystack</li>
          </ul>
        </GlassCard>

        <GlassCard level={1} className="p-6 space-y-2">
          <h3 className="text-base font-semibold text-[#DC6868]">
            What Tradelyx Is Not
          </h3>
          <ul className="space-y-2 text-sm text-[#AAB6C7]">
            <li>• Not a broker, exchange, or custodian</li>
            <li>• Not an automated trading bot or copy-trader</li>
            <li>• Not personalized financial or investment advice</li>
            <li>• Never a guarantee of trading profits</li>
          </ul>
        </GlassCard>
      </div>
    </div>
  );
}
