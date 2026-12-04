// Tradelyx — Entitlement helpers
// Server-side only. Never call from client components.

import { prisma } from "@/lib/db/client";
import type { AccessTier } from "@/types";

/**
 * Returns true if the user has an active, non-revoked, non-expired Pro subscription.
 * This is the single source of truth for Pro entitlement.
 */
export async function hasProAccess(userId: string): Promise<boolean> {
  const now = new Date();
  const sub = await prisma.subscription.findFirst({
    where: {
      userId,
      // Active subscriptions to Free (or any future non-Pro plan) do not grant
      // access to Pro signal levels.
      plan: { code: "PRO" },
      status: { in: ["ACTIVE", "COMPLIMENTARY"] },
      expiresAt: { gt: now },
    },
    select: { id: true },
  });
  return sub !== null;
}

/**
 * Returns the access tiers a user is entitled to see.
 * Always includes FREE. PRO only if active entitlement.
 */
export async function getAccessibleTiers(
  userId: string | null
): Promise<AccessTier[]> {
  if (!userId) return ["FREE"];
  const isPro = await hasProAccess(userId);
  return isPro ? ["FREE", "PRO"] : ["FREE"];
}

/**
 * Strips protected fields from a Pro signal when user is not entitled.
 * Used to create safe "locked" signal previews.
 */
export function stripProSignalPayload<T extends Record<string, unknown>>(
  signal: T
): Omit<T, "entryPrice" | "entryPriceHigh" | "stopLoss" | "targets" | "analysis" | "latestChartSvg"> {
  const safe = { ...signal };
  delete safe.entryPrice;
  delete safe.entryPriceHigh;
  delete safe.stopLoss;
  delete safe.targets;
  delete safe.analysis;
  delete safe.latestChartSvg;
  return safe as Omit<T, "entryPrice" | "entryPriceHigh" | "stopLoss" | "targets" | "analysis" | "latestChartSvg">;
}
