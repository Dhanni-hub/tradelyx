import type { Prisma } from "@prisma/client";
import type { AccessTier } from "@/types";

export type SignalAudience = "FREE" | "PRO";

/** Current eligibility is checked on every signal event so expired Pro users stop receiving Pro details. */
export function getSignalTelegramAudienceWhere(
  signalTier: AccessTier,
  audience: SignalAudience,
  now = new Date()
): Prisma.UserWhereInput | null {
  if (signalTier === "PRO" && audience === "FREE") return null;

  const activePro: Prisma.SubscriptionWhereInput = {
    plan: { code: "PRO" },
    status: { in: ["ACTIVE", "COMPLIMENTARY"] },
    expiresAt: { gt: now },
  };
  const base: Prisma.UserWhereInput = {
    isActive: true,
    telegramChatId: { not: null },
  };

  if (audience === "PRO") {
    return {
      ...base,
      OR: [
        { role: { in: ["ADMIN", "SUPER_ADMIN"] } },
        { subscriptions: { some: activePro } },
      ],
    };
  }

  return {
    ...base,
    role: "MEMBER",
    subscriptions: { none: activePro },
  };
}
