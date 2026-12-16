import { InteractivePricingComparison } from "@/components/plans/InteractivePricingComparison";
import { GlassCard } from "@/components/ui/GlassCard";
import { getPublicProPricing } from "@/lib/plans/public-pricing";
import { formatNgn } from "@/lib/payments/paystack";
import { createSeoMetadata } from "@/lib/seo/site";

export const dynamic = "force-dynamic";

export const metadata = createSeoMetadata("TRADElyx Pricing", "Compare Free and Pro access, current NGN plan pricing, payment terms, and signal features before subscribing.", "/pricing");

export default async function PricingPage() {
  const pricing = await getPublicProPricing();
  return (
    <div className="mx-auto max-w-5xl space-y-10 px-4 py-12 sm:px-6 sm:py-16">
      <header className="mx-auto max-w-2xl space-y-3 text-center">
        <span className="inline-flex items-center gap-2 rounded-full border border-[#51C9E8]/20 bg-[#51C9E8]/[0.07] px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.15em] text-[#72D8F0]">
          <span className="size-1.5 rounded-full bg-[#65D7EF]" /> NGN Membership
        </span>
        <h1 className="text-3xl font-bold tracking-tight text-[#F4F6FA] sm:text-5xl">Choose your market view</h1>
        <p className="text-sm leading-relaxed text-[#AAB6C7] sm:text-base">
          Compare Free and Pro access. Pro pricing and benefits reflect the current plan published by Tradelyx administrators.
        </p>
      </header>

      <InteractivePricingComparison pro={pricing ? {
        price: formatNgn(pricing.priceKobo),
        originalPrice: pricing.originalPriceKobo !== null && pricing.originalPriceKobo > pricing.priceKobo ? formatNgn(pricing.originalPriceKobo) : null,
        durationDays: pricing.durationDays,
        description: pricing.description,
        benefits: pricing.benefits,
      } : null} />

      <GlassCard level={1} className="space-y-2 border border-white/10 p-5 sm:p-6">
        <h2 className="text-base font-semibold text-[#F4F6FA]">Billing and price protection</h2>
        <p className="text-sm leading-relaxed text-[#AAB6C7]">
          Paystack processes payments in Nigerian Naira. Pro access is a one-time payment for the displayed duration. If the Pro price or duration changes, existing active subscriptions keep their original purchase amount and expiry date.
        </p>
      </GlassCard>
    </div>
  );
}
