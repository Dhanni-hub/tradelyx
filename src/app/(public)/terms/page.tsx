import React from "react";
import { GlassCard } from "@/components/ui/GlassCard";
import { createSeoMetadata } from "@/lib/seo/site";

export const metadata = createSeoMetadata("Terms of Service", "Review the terms for using the TRADElyx signal research and membership platform.", "/terms");

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6 space-y-8">
      <div className="space-y-2">
        <h1 className="text-3xl sm:text-4xl font-bold text-[#F4F6FA]">
          Terms &amp; Conditions
        </h1>
        <p className="text-sm text-[#AAB6C7]">Last updated: November 2026</p>
      </div>

      <GlassCard level={1} className="p-6 sm:p-8 space-y-6 text-sm text-[#AAB6C7] leading-relaxed">
        <section className="space-y-2">
          <h2 className="text-lg font-semibold text-[#F4F6FA]">1. Platform Scope</h2>
          <p>
            Tradelyx provides informational trading signals and setup illustrations
            for Forex, Cryptocurrency, and Stock markets. Tradelyx is not a
            licensed broker, exchange, portfolio manager, or financial advisor.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold text-[#F4F6FA]">2. Accounts &amp; Eligibility</h2>
          <p>
            You must provide accurate registration details and keep your login
            credentials confidential. Sharing Pro account credentials or
            redistributing Pro signal payloads is strictly prohibited and may
            result in subscription revocation.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold text-[#F4F6FA]">3. NGN Subscriptions &amp; Payments</h2>
          <p>
            Pro memberships are billed in Nigerian Naira (NGN) via Paystack as
            one-time fixed-duration passes. Access is granted only after
            server-side payment verification and expires automatically at the end
            of the purchased duration.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold text-[#F4F6FA]">4. No Profit Guarantees</h2>
          <p>
            Trading financial instruments involves substantial risk. Tradelyx
            makes no guarantees of profit or specific trading outcomes.
          </p>
        </section>
      </GlassCard>
    </div>
  );
}
