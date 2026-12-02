"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { GlassCard } from "@/components/ui/GlassCard";
import { GlassInput, GlassTextarea } from "@/components/ui/FormInputs";
import { GlassButton } from "@/components/ui/GlassButton";
import { AccessBadge } from "@/components/ui/Badges";
import { formatMajorCurrency } from "@/lib/regions";

interface PlanEditorFormProps {
  initial: {
    displayName: string;
    description: string;
    priceNgn: number;
    durationDays: number;
    promoNgn: number | null;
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
  const [historyDays, setHistoryDays] = useState(String(initial.historyDays));
  const [benefitsText, setBenefitsText] = useState(initial.benefitsText);
  const [isPublished, setIsPublished] = useState(initial.isPublished);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<{ type: "success" | "error"; message: string } | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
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
            label="Promo Price (NGN, optional)"
            type="number"
            min={100}
            value={promoNgn}
            onChange={(e) => setPromoNgn(e.target.value)}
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

      <GlassCard level={2} className="lg:col-span-5 p-6 space-y-4 border-[rgba(214,180,106,0.35)]">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-[#F4F6FA]">{displayName}</h2>
          <AccessBadge tier="PRO" />
        </div>
        <p className="text-3xl font-bold text-gradient-gold tabular-nums">
          {formatMajorCurrency(Number(promoNgn || priceNgn || 0), "NGN", "en-NG")}
          <span className="text-sm font-normal text-[#AAB6C7]">
            {" "}/ {durationDays} days
          </span>
        </p>
        <p className="text-sm text-[#AAB6C7]">{description}</p>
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
