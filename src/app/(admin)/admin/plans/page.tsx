import React from "react";
import { requireSuperAdmin } from "@/lib/auth/session";
import { prisma } from "@/lib/db/client";
import { PlanEditorForm } from "@/components/admin/PlanEditorForm";

export default async function AdminPlansPage() {
  await requireSuperAdmin();

  const plan = await prisma.plan.findUnique({
    where: { code: "PRO" },
    include: { currentVersion: true },
  });

  const v = plan?.currentVersion;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-[#F4F6FA]">
          Plans &amp; Pricing
        </h1>
        <p className="text-sm text-[#AAB6C7] mt-1">
          Super Admin control over Pro NGN pricing, duration, and benefits.
        </p>
      </div>

      <PlanEditorForm
        initial={{
          displayName: v?.displayName ?? "Pro",
          description: v?.description ?? "Full access to Pro signals.",
          priceNgn: v ? Math.round(v.priceKobo / 100) : 15000,
          durationDays: v?.durationDays ?? 30,
          promoNgn: v?.promoKobo ? Math.round(v.promoKobo / 100) : null,
          promoEndsAt: v?.promoEndsAt?.toISOString() ?? null,
          historyDays: v?.historyDays ?? 30,
          benefitsText: Array.isArray(v?.benefits)
            ? (v.benefits as string[]).join("\n")
            : "All Free signals\nExclusive Pro signals",
          isPublished: v?.isPublished ?? true,
        }}
      />
    </div>
  );
}
