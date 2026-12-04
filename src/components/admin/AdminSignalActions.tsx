"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { GlassButton } from "@/components/ui/GlassButton";
import type { SignalStatus } from "@/types";

export function AdminSignalActions({
  signalId,
  status,
  targetLevels,
  requiresActualEntryPrice = false,
  telegramRetryEvents = [],
  reviewPermissions,
}: {
  signalId: string;
  status: SignalStatus;
  targetLevels: number[];
  requiresActualEntryPrice?: boolean;
  telegramRetryEvents?: string[];
  reviewPermissions?: { canReview: boolean; canApprove: boolean };
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handlePublish() {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`/api/admin/signals/${signalId}/publish`, { method: "POST" });
      const result = await response.json().catch(() => ({})) as { error?: string };
      if (!response.ok) { setError(result.error ?? "Could not publish signal."); return; }
      router.refresh();
    } catch { setError("Network error while publishing signal.");
    } finally {
      setLoading(false);
    }
  }

  async function workflowAction(action: "SUBMIT" | "APPROVE" | "REJECT" | "RETURN") {
    const reason = action === "REJECT" || action === "RETURN" ? window.prompt("Enter the reason (recorded in signal history):") : undefined;
    if ((action === "REJECT" || action === "RETURN") && !reason?.trim()) return;
    setLoading(true); setError(null);
    try {
      const response = await fetch(`/api/admin/signals/${signalId}/review`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action, ...(reason ? { reason } : {}) }) });
      const result = await response.json().catch(() => ({})) as { error?: string };
      if (!response.ok) { setError(result.error ?? "Could not update review status."); return; }
      router.refresh();
    } catch { setError("Network error while updating signal review."); }
    finally { setLoading(false); }
  }

  async function handleComplete(outcome: string, exitPrice?: number, actualEntryPrice?: number) {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`/api/admin/signals/${signalId}/complete`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ outcome, ...(exitPrice === undefined ? {} : { exitPrice }), ...(actualEntryPrice === undefined ? {} : { actualEntryPrice }) }),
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

  function askActualEntryPrice(): number | null | undefined {
    if (!requiresActualEntryPrice) return undefined;
    const value = window.prompt("Enter the actual LIMIT fill price:");
    if (value === null) return null;
    const actualEntryPrice = Number(value);
    if (!Number.isFinite(actualEntryPrice) || actualEntryPrice <= 0) {
      setError("Enter a valid positive actual fill price.");
      return null;
    }
    return actualEntryPrice;
  }

  function closeAtOutcome(outcome: string) {
    const actualEntryPrice = askActualEntryPrice();
    if (actualEntryPrice === null) return;
    void handleComplete(outcome, undefined, actualEntryPrice);
  }

  function closeManually() {
    const actualEntryPrice = askActualEntryPrice();
    if (actualEntryPrice === null) return;
    const value = window.prompt("Enter the actual exit price:");
    if (value === null) return;
    const exitPrice = Number(value);
    if (!Number.isFinite(exitPrice) || exitPrice <= 0) {
      setError("Enter a valid positive exit price.");
      return;
    }
    void handleComplete("MANUALLY_CLOSED", exitPrice, actualEntryPrice);
  }

  async function handleCancel() {
    const reason = window.prompt("Enter cancellation reason (recorded in history):");
    if (!reason?.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`/api/admin/signals/${signalId}/cancel`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cancelReason: reason }),
      });
      const result = await response.json().catch(() => ({})) as { error?: string };
      if (!response.ok) {
        setError(result.error ?? "Could not cancel signal.");
        return;
      }
      router.refresh();
    } catch {
      setError("Network error while cancelling signal. Check the current signal state before retrying.");
    } finally {
      setLoading(false);
    }
  }

  async function retryTelegram(event: string) {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`/api/admin/signals/${signalId}/retry-telegram`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ event }),
      });
      const result = await response.json().catch(() => ({})) as { error?: string };
      if (!response.ok) {
        setError(result.error ?? "Could not retry Telegram delivery.");
        return;
      }
      router.refresh();
    } catch {
      setError(`Network error while retrying Telegram ${event.toLowerCase()} delivery.`);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-wrap gap-1.5">
      {(status === "DRAFT" || status === "RETURNED_FOR_CORRECTION") && (
        <GlassButton
          size="sm"
          variant="secondary"
          onClick={() => workflowAction("SUBMIT")}
          loading={loading}
        >
          Submit for review
        </GlassButton>
      )}
      {status === "SUBMITTED_FOR_REVIEW" && <>
        {reviewPermissions?.canReview !== false && <>
          <GlassButton size="sm" variant="secondary" onClick={() => workflowAction("RETURN")} loading={loading}>Return</GlassButton>
          <GlassButton size="sm" variant="danger" onClick={() => workflowAction("REJECT")} loading={loading}>Reject</GlassButton>
        </>}
        {reviewPermissions?.canApprove !== false && <GlassButton size="sm" variant="primary" onClick={() => workflowAction("APPROVE")} loading={loading}>Approve</GlassButton>}
      </>}
      {status === "APPROVED" && <GlassButton size="sm" variant="primary" onClick={handlePublish} loading={loading}>Publish approved</GlassButton>}
      {status === "ACTIVE" && (
        <>
          {targetLevels.map((level) => <GlassButton key={level} size="sm" variant="secondary" onClick={() => closeAtOutcome(`TP${level}`)} loading={loading}>Hit TP{level}</GlassButton>)}
          <GlassButton
            size="sm"
            variant="secondary"
            onClick={() => closeAtOutcome("STOP_LOSS")}
            loading={loading}
          >
            Hit SL
          </GlassButton>
          <GlassButton size="sm" variant="secondary" onClick={() => closeAtOutcome("BREAKEVEN")} loading={loading}>Breakeven</GlassButton>
          <GlassButton size="sm" variant="secondary" onClick={closeManually} loading={loading}>Close at price</GlassButton>
        </>
      )}
      {error && <p role="alert" className="basis-full text-xs text-[#F08080]">{error}</p>}
      {(["DRAFT", "RETURNED_FOR_CORRECTION", "SUBMITTED_FOR_REVIEW", "APPROVED", "ACTIVE"] as SignalStatus[]).includes(status) && (
        <GlassButton
          size="sm"
          variant="danger"
          onClick={handleCancel}
          loading={loading}
        >
          Cancel
        </GlassButton>
      )}
      {telegramRetryEvents.map((event) => (
        <GlassButton key={event} size="sm" variant="secondary" onClick={() => retryTelegram(event)} loading={loading}>
          Retry Telegram {event.toLowerCase()}
        </GlassButton>
      ))}
    </div>
  );
}
