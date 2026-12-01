import { prisma } from "@/lib/db/client";

export async function getPublicProPricing() {
  try {
    const plan = await prisma.plan.findUnique({ where: { code: "PRO" }, include: { currentVersion: true } });
    const version = plan?.currentVersion;
    if (!version || !version.isPublished) return null;
    const now = new Date();
    const hasPromo = version.promoKobo !== null && version.promoEndsAt !== null && version.promoEndsAt > now;
    return {
      priceKobo: hasPromo ? version.promoKobo! : version.priceKobo,
      durationDays: version.durationDays,
    };
  } catch {
    return null;
  }
}
