import React from "react";
import { requireAuth } from "@/lib/auth/session";
import { hasProAccess } from "@/lib/auth/entitlement";
import { prisma } from "@/lib/db/client";
import { formatNgn } from "@/lib/payments/paystack";
import { formatRegionalDate } from "@/lib/regions";
import { GlassCard, GlassPanel } from "@/components/ui/GlassCard";
import { AccessBadge } from "@/components/ui/Badges";
import { UpgradeProButton } from "@/components/dashboard/UpgradeProButton";

export default async function SubscriptionPage() {
  const user = await requireAuth();
  const [isPro, activeSub, proPlan, payments] = await Promise.all([
    hasProAccess(user.id),
    prisma.subscription.findFirst({
      where: {
        userId: user.id,
        status: { in: ["ACTIVE", "COMPLIMENTARY"] },
        expiresAt: { gt: new Date() },
      },
      orderBy: { expiresAt: "desc" },
    }),
    prisma.plan.findUnique({
      where: { code: "PRO" },
      include: { currentVersion: true },
    }),
    prisma.payment.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: 10,
    }),
  ]);

  const version = proPlan?.currentVersion;
  const effectivePriceKobo =
    version?.promoKobo && version.promoEndsAt && version.promoEndsAt > new Date()
      ? version.promoKobo
      : version?.priceKobo ?? 1500000;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-[#F4F6FA]">
          Pro &amp; Subscription
        </h1>
        <p className="text-sm text-[#AAB6C7] mt-1">
          Manage your membership tier and view NGN payment receipts.
        </p>
      </div>

      {/* Current Status */}
      <GlassCard level={2} className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <h2 className="text-lg font-bold text-[#F4F6FA]">
              Current Plan: {isPro ? "Pro" : "Free"}
            </h2>
            <AccessBadge tier={isPro ? "PRO" : "FREE"} />
          </div>
          {activeSub ? (
            <p className="text-sm text-[#AAB6C7]">
              Active until{" "}
              <strong className="text-[#F4F6FA]">
                {formatRegionalDate(activeSub.expiresAt, {
                  dateStyle: "long",
                })}
              </strong>{" "}
              (locked at {formatNgn(activeSub.purchasePriceKobo)})
            </p>
          ) : (
            <p className="text-sm text-[#AAB6C7]">
              Upgrade to Pro for full access to all Pro signals and extended history.
            </p>
          )}
        </div>

        {!isPro && version && (
          <UpgradeProButton
            label={`Upgrade for ${formatNgn(effectivePriceKobo)} / ${version.durationDays}d`}
          />
        )}
      </GlassCard>

      {/* Pro Plan Details */}
      {version && (
        <GlassPanel title={version.displayName}>
          <p className="text-sm text-[#AAB6C7] mb-4">{version.description}</p>
          <div className="flex items-baseline gap-2 mb-4">
            <span className="text-3xl font-bold text-gradient-gold tabular-nums">
              {formatNgn(effectivePriceKobo)}
            </span>
            <span className="text-xs text-[#AAB6C7]">
              / {version.durationDays} days · One-time Paystack NGN payment
            </span>
          </div>
          {Array.isArray(version.benefits) && (
            <ul className="space-y-2 text-sm text-[#F4F6FA]">
              {(version.benefits as string[]).map((b) => (
                <li key={b} className="flex items-center gap-2">
                  <span className="text-[#D6B46A]">★</span>
                  {b}
                </li>
              ))}
            </ul>
          )}
        </GlassPanel>
      )}

      {/* Payment History */}
      <GlassPanel title="Payment History">
        {payments.length === 0 ? (
          <p className="text-sm text-[#AAB6C7]">No payments recorded yet.</p>
        ) : (
          <div className="space-y-2">
            {payments.map((p) => (
              <div
                key={p.id}
                className="glass-l1 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-sm"
              >
                <div>
                  <p className="font-mono text-xs text-[#F4F6FA]">
                    {p.paystackReference}
                  </p>
                  <p className="text-xs text-[#AAB6C7]">
                    {formatRegionalDate(p.createdAt, { dateStyle: "medium", timeStyle: "short" })}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-semibold tabular-nums text-[#F4F6FA]">
                    {formatNgn(p.amountKobo)}
                  </p>
                  <p className="text-xs text-[#AAB6C7]">{p.status}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </GlassPanel>
    </div>
  );
}
