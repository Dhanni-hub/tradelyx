import React from "react";
import { requireAdminPermission } from "@/lib/auth/session";
import { prisma } from "@/lib/db/client";
import { formatNgn } from "@/lib/payments/paystack";
import { formatRegionalDate } from "@/lib/regions";
import { GlassCard } from "@/components/ui/GlassCard";

export default async function AdminPaymentsPage() {
  await requireAdminPermission("PAYMENTS_READ");

  const payments = await prisma.payment.findMany({
    include: { user: { select: { email: true } } },
    orderBy: { createdAt: "desc" },
    take: 50,
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-[#F4F6FA]">
          Paystack NGN Payments
        </h1>
        <p className="text-sm text-[#AAB6C7] mt-1">
          Server-verified payment transactions and webhook states.
        </p>
      </div>

      <GlassCard level={2} className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-white/8 text-left text-xs uppercase text-[#AAB6C7]">
              <th className="px-4 py-3">Reference</th>
              <th className="px-4 py-3">Member</th>
              <th className="px-4 py-3">Amount</th>
              <th className="px-4 py-3">Mode</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Date</th>
            </tr>
          </thead>
          <tbody>
            {payments.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-[#AAB6C7]">
                  No payments recorded yet.
                </td>
              </tr>
            ) : (
              payments.map((p) => (
                <tr key={p.id} className="border-b border-white/5">
                  <td className="px-4 py-3 font-mono text-xs text-[#F4F6FA]">
                    {p.paystackReference}
                  </td>
                  <td className="px-4 py-3 text-xs text-[#AAB6C7]">
                    {p.user.email}
                  </td>
                  <td className="px-4 py-3 font-semibold tabular-nums text-[#F4F6FA]">
                    {formatNgn(p.amountKobo)}
                  </td>
                  <td className="px-4 py-3 text-xs text-[#AAB6C7]">
                    {p.isTest === true ? "Test" : p.isTest === false ? "Live" : "Unclassified"}
                  </td>
                  <td className="px-4 py-3 text-xs text-[#F4F6FA]">{p.status}</td>
                  <td className="px-4 py-3 text-xs text-[#AAB6C7]">
                    {formatRegionalDate(p.createdAt, { dateStyle: "medium", timeStyle: "short" })}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </GlassCard>
    </div>
  );
}
