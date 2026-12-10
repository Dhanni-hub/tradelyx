import { prisma } from "@/lib/db/client";
import { getEffectivePlanPrice } from "@/lib/plans/price";

export async function getPublicProPricing() {
  try {
    const plan = await prisma.plan.findUnique({ where: { code: "PRO" }, include: { currentVersion: true } });
    const version = plan?.currentVersion;
    if (!version || !version.isPublished) return null;
    const pricing = getEffectivePlanPrice(version);
    return {
      ...pricing,
      durationDays: version.durationDays,
      displayName: version.displayName,
      description: version.description,
      benefits: Array.isArray(version.benefits)
        ? version.benefits.filter((benefit): benefit is string => typeof benefit === "string")
        : [],
    };
  } catch {
    return null;
  }
}
