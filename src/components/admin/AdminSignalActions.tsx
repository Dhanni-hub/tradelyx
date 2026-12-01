"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { GlassButton } from "@/components/ui/GlassButton";
import type { SignalStatus } from "@/types";

export function AdminSignalActions({
  signalId,
  status,
  targetLevels,
}: {
  signalId: string;
  status: SignalStatus;
  targetLevels: number[];
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handlePublish() {
    setLoading(true);
    try {
      await fetch(`/api/admin/signals/${signalId}/publish`, { method: "POST" });
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  async function handleComplete(outcome: string, exitPrice?: number) {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`/api/admin/signals/${signalId}/complete`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ outcome, ...(exitPrice === undefined ? {} : { exitPrice }) }),
      });
      const result = await response.json().catch(() => ({})) as { error?: string };
      if (!response.ok) {
        setError(result.error ?? "Could not close signal.");
        return;
      }
      router.refresh();
    } catch {
      setError("Network error while closing signal. Check the current signal state before retrying.");
    } finally {
      setLoading(false);
    }
  }

  function closeManually() {
    const value = window.prompt("Enter the actual exit price:");
    if (value === null) return;
    const exitPrice = Number(value);
    if (!Number.isFinite(exitPrice) || exitPrice <= 0) {
      setError("Enter a valid positive exit price.");
      return;
    }
    void handleComplete("MANUALLY_CLOSED", exitPrice);
  }

  async function handleCancel() {
    const reason = window.prompt("Enter cancellation reason (recorded in history):");
    if (!reason) return;
    setLoading(true);
    try {
      await fetch(`/api/admin/signals/${signalId}/cancel`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cancelReason: reason }),
      });
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-wrap gap-1.5">
      {status === "DRAFT" && (
        <GlassButton
          size="sm"
          variant="primary"
          onClick={handlePublish}
          loading={loading}
        >
          Publish
        </GlassButton>
      )}
      {status === "ACTIVE" && (
        <>
          {targetLevels.map((level) => <GlassButton key={level} size="sm" variant="secondary" onClick={() => handleComplete(`TP${level}`)} loading={loading}>Hit TP{level}</GlassButton>)}
          <GlassButton
            size="sm"
            variant="secondary"
            onClick={() => handleComplete("STOP_LOSS")}
            loading={loading}
          >
            Hit SL
          </GlassButton>
          <GlassButton size="sm" variant="secondary" onClick={closeManually} loading={loading}>Close at price</GlassButton>
        </>
      )}
      {error && <p role="alert" className="basis-full text-xs text-[#F08080]">{error}</p>}
      {(status === "DRAFT" || status === "ACTIVE") && (
        <GlassButton
          size="sm"
          variant="danger"
          onClick={handleCancel}
          loading={loading}
        >
          Cancel
        </GlassButton>
      )}
    </div>
  );
}
