"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { GlassCard } from "@/components/ui/GlassCard";
import { GlassInput } from "@/components/ui/FormInputs";
import { GlassButton } from "@/components/ui/GlassButton";

export function GrantComplimentaryForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [durationDays, setDurationDays] = useState("30");
  const [reason, setReason] = useState("");
  const [msg, setMsg] = useState<{ type: "success" | "error"; message: string } | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleGrant(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMsg(null);
    try {
      const res = await fetch("/api/admin/subscribers/grant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          durationDays: Number(durationDays),
          reason,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setMsg({ type: "error", message: data.error ?? "Failed to grant subscription." });
        return;
      }
      setEmail("");
      setReason("");
      setMsg({ type: "success", message: "Complimentary Pro access granted." });
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <GlassCard level={2} className="p-5">
      <h2 className="text-sm font-semibold text-[#F4F6FA] mb-3">
        Grant Complimentary Pro Access
      </h2>
      <form onSubmit={handleGrant} className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
        <GlassInput
          label="Member Email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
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
          label="Audit Reason"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="e.g. Support compensation"
          required
        />
        <GlassButton type="submit" variant="gold" icon="plus" loading={loading}>
          Grant Pro
        </GlassButton>
      </form>
      {msg && <p role={msg.type === "error" ? "alert" : "status"} className={`status-${msg.type} mt-3`}>{msg.message}</p>}
    </GlassCard>
  );
}

export function RevokeSubButton({ subId }: { subId: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleRevoke() {
    const reason = window.prompt("Enter revocation reason:");
    if (!reason) return;
    setLoading(true);
    try {
      await fetch(`/api/admin/subscribers/${subId}/revoke`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason }),
      });
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <GlassButton size="sm" variant="danger" icon="trash" onClick={handleRevoke} loading={loading}>
      Revoke
    </GlassButton>
  );
}
