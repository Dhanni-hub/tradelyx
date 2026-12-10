"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { GlassCard } from "@/components/ui/GlassCard";
import { GlassInput, GlassTextarea } from "@/components/ui/FormInputs";
import { GlassButton } from "@/components/ui/GlassButton";
import { AccessBadge } from "@/components/ui/Badges";
import { getEffectivePlanPrice } from "@/lib/plans/price";
import { PlanPriceDisplay } from "@/components/plans/PlanPriceDisplay";
import { NavIcon } from "@/components/ui/NavIcon";

interface PlanEditorFormProps {
  initial: {
    displayName: string;
    description: string;
    priceNgn: number;
    durationDays: number;
    promoNgn: number | null;
    promoEndsAt: string | null;
    historyDays: number;
    benefitsText: string;
    isPublished: boolean;
  };
}

export function PlanEditorForm({ initial }: PlanEditorFormProps) {
  const router = useRouter();
  const [displayName, setDisplayName] = useState(initial.displayName);
  const [description, setDescription] = useState(initial.description);
  const [priceNgn, setPriceNgn] = useState(String(initial.priceNgn));
  const [durationDays, setDurationDays] = useState(String(initial.durationDays));
  const [promoNgn, setPromoNgn] = useState(initial.promoNgn ? String(initial.promoNgn) : "");
  const [promoEndsAt, setPromoEndsAt] = useState(() => {
    if (!initial.promoEndsAt) return "";
    const date = new Date(initial.promoEndsAt);
    return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
  });
  const [historyDays, setHistoryDays] = useState(String(initial.historyDays));
  const [benefitsText, setBenefitsText] = useState(initial.benefitsText);
  const [isPublished, setIsPublished] = useState(initial.isPublished);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<{ type: "success" | "error"; message: string } | null>(null);
  const previewPricing = getEffectivePlanPrice({
    priceKobo: Math.round(Number(priceNgn || 0) * 100),
    promoKobo: promoNgn ? Math.round(Number(promoNgn) * 100) : null,
    promoEndsAt: promoEndsAt ? new Date(promoEndsAt) : null,
  });

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (promoNgn && Number(promoNgn) >= Number(priceNgn)) {
      setStatus({ type: "error", message: "The discount price must be lower than the original price." });
      return;
    }
    if (promoEndsAt && Number.isNaN(new Date(promoEndsAt).getTime())) {
      setStatus({ type: "error", message: "Enter a valid discount end date, or leave it empty for no expiry." });
      return;
    }
    if (!window.confirm("Publish new Pro plan version? Existing subscribers keep their original price and expiry.")) {
      return;
    }
    setSaving(true);
    setStatus(null);
    try {
      const benefits = benefitsText
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean);
      const res = await fetch("/api/admin/plans", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          displayName,
          description,
          priceNgn: Number(priceNgn),
          durationDays: Number(durationDays),
          promoNgn: promoNgn ? Number(promoNgn) : null,
          promoEndsAt: promoEndsAt ? new Date(promoEndsAt).toISOString() : null,
          benefits,
          historyDays: Number(historyDays),
          isPublished,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setStatus({ type: "error", message: data.error ?? "Failed to update plan." });
        return;
      }
      setStatus({ type: "success", message: "New Pro plan version saved." });
      router.refresh();
    } catch {
      setStatus({ type: "error", message: "Could not save this plan. Check your connection and try again." });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <GlassCard level={2} className="lg:col-span-7 p-6">
        <form onSubmit={handleSubmit} className="space-y-4">
          <GlassInput
            label="Display Name"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            required
          />
          <GlassTextarea
            label="Description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            required
          />
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <GlassInput
              label="Price (NGN)"
              type="number"
              min={100}
              value={priceNgn}
              onChange={(e) => setPriceNgn(e.target.value)}
              required
            />
            <GlassInput
              label="Duration (Days)"
              type="number"
              min={1}
              value={durationDays}
              onChange={(e) => setDurationDays(e.target.value)}
              required
            />
            <GlassInput
              label="History Days"
              type="number"
              min={1}
              value={historyDays}
              onChange={(e) => setHistoryDays(e.target.value)}
              required
            />
          </div>
          <GlassInput
            label="Discount Price (NGN, optional)"
            type="number"
            min={100}
            max={Math.max(100, Number(priceNgn || 100) - 1)}
            value={promoNgn}
            onChange={(e) => setPromoNgn(e.target.value)}
            hint="Must be lower than the original price. Leave blank to turn off the discount."
          />
          <GlassInput
            label="Discount Ends (optional)"
            type="datetime-local"
            value={promoEndsAt}
            onChange={(e) => setPromoEndsAt(e.target.value)}
            hint="Leave blank for a discount with no scheduled end date."
          />
          <GlassTextarea
            label="Benefits (one per line)"
            value={benefitsText}
            onChange={(e) => setBenefitsText(e.target.value)}
            required
          />
          <label className="flex items-center gap-2 text-sm text-[#F4F6FA] cursor-pointer">
            <input
              type="checkbox"
              checked={isPublished}
              onChange={(e) => setIsPublished(e.target.checked)}
            />
            Plan available for purchase
          </label>
          {status && <p role={status.type === "error" ? "alert" : "status"} className={`status-${status.type}`}>{status.message}</p>}
          <GlassButton type="submit" variant="gold" icon="save" loading={saving}>
            Save New Plan Version
          </GlassButton>
        </form>
      </GlassCard>

      <GlassCard level={2} className="relative isolate overflow-hidden lg:col-span-5 border-[rgba(214,180,106,0.35)] p-6 space-y-4">
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-7 top-0 h-px bg-[#D6B46A]/35" />
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#D6B46A]">Live pricing preview</p>
            <h2 className="mt-1 text-2xl font-bold text-[#F4F6FA]">{displayName}</h2>
          </div>
          <AccessBadge tier="PRO" />
        </div>
        <PlanPriceDisplay
          priceKobo={previewPricing.priceKobo}
          originalPriceKobo={previewPricing.originalPriceKobo}
          durationDays={Number(durationDays) || 0}
        />
        <p className="text-xs text-[#AAB6C7]">One-time Paystack payment. No automatic renewal.</p>
        {previewPricing.originalPriceKobo !== null && (
          <p className="inline-flex items-center gap-2 rounded-full border border-[#53C78C]/20 bg-[#53C78C]/[0.07] px-3 py-1.5 text-xs font-semibold text-[#78D9A6]">
            <NavIcon name="check-circle" className="size-4" /> Discount is active in this preview
          </p>
        )}
        <p className="text-sm leading-relaxed text-[#AAB6C7]">{description}</p>
        <ul className="space-y-2 text-sm text-[#F4F6FA] pt-2 border-t border-white/8">
          {benefitsText
            .split("\n")
            .map((s) => s.trim())
            .filter(Boolean)
            .map((b) => (
              <li key={b} className="flex items-center gap-2">
                <span className="text-[#D6B46A]">★</span> {b}
              </li>
            ))}
        </ul>
      </GlassCard>
    </div>
  );
}
