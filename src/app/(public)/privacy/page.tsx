import React from "react";
import { GlassCard } from "@/components/ui/GlassCard";
import { createSeoMetadata } from "@/lib/seo/site";

export const metadata = createSeoMetadata("Privacy Policy", "Read how TRADElyx handles account, payment, referral, and Telegram connection information.", "/privacy");

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6 space-y-8">
      <div className="space-y-2">
        <h1 className="text-3xl sm:text-4xl font-bold text-[#F4F6FA]">
          Privacy Policy
        </h1>
        <p className="text-sm text-[#AAB6C7]">Last updated: December 2026</p>
      </div>

      <GlassCard level={1} className="p-6 sm:p-8 space-y-6 text-sm text-[#AAB6C7] leading-relaxed">
        <section className="space-y-2">
          <h2 className="text-lg font-semibold text-[#F4F6FA]">1. Information We Collect</h2>
          <p>
            We collect account registration information (name, email address,
            hashed password), subscription records, Paystack transaction
            references, and security audit logs.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold text-[#F4F6FA]">2. Payment Data</h2>
          <p>
            Tradelyx does not store your card numbers, CVV, or banking
            credentials. All card and bank payments are processed securely by
            Paystack.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold text-[#F4F6FA]">3. Aggregate Site Activity</h2>
          <p>
            We count public page views and Telegram link clicks or completed account links as daily totals to understand
            general site usage. These analytics do not store visitor names, email addresses, page paths, or persistent
            visitor identifiers. Network information may be processed temporarily to limit abuse, but is not included
            in the daily analytics totals.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold text-[#F4F6FA]">4. Security</h2>
          <p>
            Passwords are hashed using bcrypt. Sessions and administrative
            actions are protected with server-side authorization and audit
            logging.
          </p>
        </section>
      </GlassCard>
    </div>
  );
}
