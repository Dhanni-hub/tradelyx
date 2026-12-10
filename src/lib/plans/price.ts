export interface PlanPriceInput {
  priceKobo: number;
  promoKobo: number | null;
  promoEndsAt: Date | null;
}

export function getEffectivePlanPrice(plan: PlanPriceInput, now = new Date()) {
  const hasActivePromo = plan.promoKobo !== null
    && plan.promoKobo > 0
    && plan.promoKobo < plan.priceKobo
    && (plan.promoEndsAt === null || plan.promoEndsAt > now);

  return {
    priceKobo: hasActivePromo ? plan.promoKobo! : plan.priceKobo,
    originalPriceKobo: hasActivePromo ? plan.priceKobo : null,
    discountPercent: hasActivePromo ? Math.round((1 - plan.promoKobo! / plan.priceKobo) * 100) : null,
  };
}
