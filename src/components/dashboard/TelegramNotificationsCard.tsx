"use client";

import { useState } from "react";
import { GlassCard } from "@/components/ui/GlassCard";
import { NavIcon } from "@/components/ui/NavIcon";
import { trackPublicSiteMetric } from "@/lib/analytics/client";

export function TelegramNotificationsCard({ linked }: { linked: boolean }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [isLinked, setIsLinked] = useState(linked);

  async function connect() {
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/telegram/link", { method: "POST" });
      const data = await response.json() as { url?: string; error?: string };
      if (!response.ok || !data.url) throw new Error(data.error ?? "Could not create a Telegram link.");
      trackPublicSiteMetric("telegram_click");
      window.location.assign(data.url);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not connect Telegram.");
      setBusy(false);
    }
  }

  async function disconnect() {
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/telegram/unlink", { method: "POST" });
      const data = await response.json().catch(() => ({})) as { error?: string };
      if (!response.ok) throw new Error(data.error ?? "Could not disconnect Telegram.");
      setIsLinked(false);
      setMessage("Telegram updates disconnected.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not disconnect Telegram.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <GlassCard level={1} className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-sky-300/15 bg-sky-300/[0.07] text-sky-200">
          <NavIcon name="notifications" className="size-5" />
        </span>
        <div>
          <h2 className="text-sm font-semibold text-[#F4F6FA]">Telegram updates</h2>
          <p className="mt-1 text-xs leading-relaxed text-[#AAB6C7]">Get signal releases, results, and site announcements in Telegram.</p>
          {message && <p role="status" className="mt-2 text-xs text-[#AAB6C7]">{message}</p>}
        </div>
      </div>
      {isLinked ? (
        <button type="button" disabled={busy} onClick={disconnect} className="inline-flex min-h-10 shrink-0 items-center justify-center gap-2 rounded-xl border border-white/10 px-3 py-2 text-xs font-semibold text-[#D7DCE2] hover:bg-white/[0.05] disabled:opacity-50">
          <NavIcon name="check-circle" className="size-4 text-[#45C486]" /> Disconnect
        </button>
      ) : (
        <button type="button" disabled={busy} onClick={connect} className="inline-flex min-h-10 shrink-0 items-center justify-center gap-2 rounded-xl bg-[#229ED9] px-4 py-2 text-xs font-bold text-white hover:bg-[#168CC3] disabled:opacity-50">
          <NavIcon name="share" className="size-4" /> {busy ? "Connecting…" : "Activate Telegram"}
        </button>
      )}
    </GlassCard>
  );
}
