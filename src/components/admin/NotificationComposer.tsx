"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { GlassCard } from "@/components/ui/GlassCard";
import {
  GlassInput,
  GlassSelect,
  GlassTextarea,
} from "@/components/ui/FormInputs";
import { GlassButton } from "@/components/ui/GlassButton";

export function NotificationComposer() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [targetTier, setTargetTier] = useState<"ALL" | "FREE" | "PRO">("ALL");
  const [category, setCategory] = useState<"ANNOUNCEMENTS" | "MARKET_NEWS">("ANNOUNCEMENTS");
  const [sourceName, setSourceName] = useState("");
  const [sourceUrl, setSourceUrl] = useState("");
  const [sourcePublishedAt, setSourcePublishedAt] = useState("");
  const [sourceConfirmed, setSourceConfirmed] = useState(false);
  const [sending, setSending] = useState(false);
  const [status, setStatus] = useState<{ type: "success" | "error"; message: string } | null>(null);

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    setSending(true);
    setStatus(null);
    try {
      const res = await fetch("/api/admin/notifications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          body,
          targetTier,
          category,
          ...(category === "MARKET_NEWS" ? {
            sourceName,
            sourceUrl,
            ...(sourcePublishedAt ? { sourcePublishedAt: new Date(sourcePublishedAt).toISOString() } : {}),
            sourceConfirmed,
          } : {}),
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        recipientCount?: number;
        error?: string;
      };
      if (!res.ok) {
        setStatus({ type: "error", message: data.error ?? "Failed to send notification." });
        return;
      }
      setTitle("");
      setBody("");
      setSourceName("");
      setSourceUrl("");
      setSourcePublishedAt("");
      setSourceConfirmed(false);
      setStatus({ type: "success", message: `Notification sent to ${data.recipientCount ?? 0} members.` });
      router.refresh();
    } catch {
      setStatus({ type: "error", message: "The notification could not be sent. Check your connection and try again." });
    } finally {
      setSending(false);
    }
  }

  return (
    <GlassCard level={2} className="p-6">
      <form onSubmit={handleSend} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="sm:col-span-2">
            <GlassInput
              label="Notification Title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </div>
          <GlassSelect
            label="Audience"
            value={targetTier}
            onChange={(e) => setTargetTier(e.target.value as "ALL" | "FREE" | "PRO")}
            options={[
              { value: "ALL", label: "All Active Members" },
              { value: "PRO", label: "Pro Members Only" },
              { value: "FREE", label: "Free Members" },
            ]}
          />
          <GlassSelect
            label="Notification type"
            value={category}
            onChange={(e) => setCategory(e.target.value as "ANNOUNCEMENTS" | "MARKET_NEWS")}
            options={[
              { value: "ANNOUNCEMENTS", label: "Platform announcement" },
              { value: "MARKET_NEWS", label: "Sourced market news" },
            ]}
          />
        </div>
        <GlassTextarea
          label="Message"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          required
        />
        {category === "MARKET_NEWS" && (
          <div className="space-y-4 rounded-2xl border border-white/10 bg-white/[0.025] p-4">
            <p className="text-xs leading-relaxed text-[#AAB6C7]">Market news is sent only after an administrator checks the original source. The server accepts URLs only from configured approved domains.</p>
            <div className="grid gap-4 sm:grid-cols-2">
              <GlassInput label="Source or publisher" value={sourceName} onChange={(event) => setSourceName(event.target.value)} required />
              <GlassInput label="Original HTTPS source URL" type="url" value={sourceUrl} onChange={(event) => setSourceUrl(event.target.value)} required />
              <GlassInput label="Source publication time (optional)" type="datetime-local" value={sourcePublishedAt} onChange={(event) => setSourcePublishedAt(event.target.value)} />
            </div>
            <label className="flex items-start gap-2 text-sm leading-relaxed text-[#D0D5DC]">
              <input type="checkbox" className="mt-1 accent-[#D6B46A]" checked={sourceConfirmed} onChange={(event) => setSourceConfirmed(event.target.checked)} required />
              I reviewed the linked source and confirmed this summary accurately represents it.
            </label>
          </div>
        )}
        {status && <p role={status.type === "error" ? "alert" : "status"} className={`status-${status.type}`}>{status.message}</p>}
        <GlassButton type="submit" variant="primary" icon="send" loading={sending}>
          Send Broadcast
        </GlassButton>
      </form>
    </GlassCard>
  );
}
