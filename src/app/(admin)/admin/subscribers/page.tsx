import React from "react";
import { requireAdminPermission } from "@/lib/auth/session";
import { prisma } from "@/lib/db/client";
import { formatNgn } from "@/lib/payments/paystack";
import { formatRegionalDate } from "@/lib/regions";
import { GlassCard } from "@/components/ui/GlassCard";
import {
  GrantComplimentaryForm,
  RevokeSubButton,
} from "@/components/admin/SubscriberActions";

export default async function AdminSubscribersPage() {
  await requireAdminPermission("SUBSCRIPTIONS_READ");

  const subscriptions = await prisma.subscription.findMany({
    include: { user: { select: { email: true, name: true } } },
    orderBy: { createdAt: "desc" },
    take: 50,
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-[#F4F6FA]">
          Subscribers
        </h1>
        <p className="text-sm text-[#AAB6C7] mt-1">
          View active, expired, complimentary, and revoked Pro entitlements.
        </p>
      </div>

      <GrantComplimentaryForm />

      <div className="space-y-3">
        {subscriptions.length === 0 ? (
          <GlassCard level={1} className="p-8 text-center text-sm text-[#AAB6C7]">
            No subscriptions found.
          </GlassCard>
        ) : (
          subscriptions.map((sub) => (
            <GlassCard
              key={sub.id}
              level={1}
              className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm"
            >
              <div>
                <p className="font-semibold text-[#F4F6FA]">
                  {sub.user.email}{" "}
                  <span className="text-xs text-[#D6B46A] ml-2">
                    {sub.status}
                  </span>
                </p>
                <p className="text-xs text-[#AAB6C7]">
                  Locked: {formatNgn(sub.purchasePriceKobo)} · {sub.durationDays}d ·
                  Expires: {formatRegionalDate(sub.expiresAt, { dateStyle: "medium" })}
                </p>
              </div>
              {(sub.status === "ACTIVE" || sub.status === "COMPLIMENTARY") && (
                <RevokeSubButton subId={sub.id} />
              )}
            </GlassCard>
          ))
        )}
      </div>
    </div>
  );
}
