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
        body: JSON.stringify({ title, body, targetTier }),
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
      setStatus({ type: "success", message: `Notification sent to ${data.recipientCount ?? 0} members.` });
      router.refresh();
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
        </div>
        <GlassTextarea
          label="Message"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          required
        />
        {status && <p role={status.type === "error" ? "alert" : "status"} className={`status-${status.type}`}>{status.message}</p>}
        <GlassButton type="submit" variant="primary" icon="send" loading={sending}>
          Send Broadcast
        </GlassButton>
      </form>
    </GlassCard>
  );
}
