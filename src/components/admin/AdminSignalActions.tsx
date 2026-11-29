"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { GlassButton } from "@/components/ui/GlassButton";
import type { SignalStatus } from "@/types";

export function AdminSignalActions({
  signalId,
  status,
}: {
  signalId: string;
  status: SignalStatus;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handlePublish() {
    setLoading(true);
    try {
      await fetch(`/api/admin/signals/${signalId}/publish`, { method: "POST" });
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  async function handleComplete(outcome: string) {
    setLoading(true);
    try {
      await fetch(`/api/admin/signals/${signalId}/complete`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ outcome }),
      });
      router.refresh();
    } finally {
      setLoading(false);
    }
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
          <GlassButton
            size="sm"
            variant="secondary"
            onClick={() => handleComplete("TP1")}
            loading={loading}
          >
            Hit TP1
          </GlassButton>
          <GlassButton
            size="sm"
            variant="secondary"
            onClick={() => handleComplete("STOP_LOSS")}
            loading={loading}
          >
            Hit SL
          </GlassButton>
        </>
      )}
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
