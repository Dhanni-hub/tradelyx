"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { GlassButton } from "@/components/ui/GlassButton";

export function RetryPushButton({ notificationId, failedCount }: { notificationId: string; failedCount: number }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function retry() {
    setBusy(true);
    setMessage(null);
    try {
      const response = await fetch(`/api/admin/notifications/${notificationId}/retry-push`, { method: "POST" });
      const data = await response.json().catch(() => ({})) as { error?: string; eligibleFailures?: number; sent?: number };
      if (!response.ok) throw new Error(data.error ?? "Could not retry push delivery.");
      setMessage(`Retried ${data.eligibleFailures ?? 0} failed device${data.eligibleFailures === 1 ? "" : "s"}; ${data.sent ?? 0} sent.`);
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not retry push delivery.");
    } finally {
      setBusy(false);
    }
  }

  if (!failedCount) return null;
  return (
    <div className="flex flex-wrap items-center gap-2 pt-1">
      <GlassButton type="button" variant="secondary" size="sm" icon="refresh" loading={busy} onClick={retry}>
        Retry failed pushes ({failedCount})
      </GlassButton>
      {message && <span role="status" className="text-xs text-[#AAB6C7]">{message}</span>}
    </div>
  );
}
