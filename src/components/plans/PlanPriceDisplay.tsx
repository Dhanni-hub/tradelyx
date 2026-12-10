import { formatNgn } from "@/lib/payments/paystack";

export function PlanPriceDisplay({
  priceKobo,
  originalPriceKobo,
  durationDays,
  compact = false,
}: {
  priceKobo: number;
  originalPriceKobo: number | null;
  durationDays: number;
  compact?: boolean;
}) {
  const discountPercent = originalPriceKobo && originalPriceKobo > priceKobo
    ? Math.round((1 - priceKobo / originalPriceKobo) * 100)
    : null;

  return (
    <div className="space-y-1.5">
      {originalPriceKobo !== null && originalPriceKobo > priceKobo && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="sr-only">Original price</span>
          <s className="text-sm font-medium tabular-nums text-[#AAB6C7]">{formatNgn(originalPriceKobo)}</s>
          {discountPercent !== null && (
            <span className="rounded-full border border-[#53C78C]/25 bg-[#53C78C]/10 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-[#78D9A6]">
              {discountPercent ? `Save ${discountPercent}%` : "Discount"}
            </span>
          )}
        </div>
      )}
      <p className={`flex flex-wrap items-baseline gap-x-2 gap-y-1 font-bold tabular-nums text-gradient-gold ${compact ? "text-2xl" : "text-3xl sm:text-4xl"}`}>
        <span>{formatNgn(priceKobo)}</span>
        <span className="text-xs font-normal text-[#AAB6C7]">/ {durationDays} days · one-time</span>
      </p>
    </div>
  );
}
