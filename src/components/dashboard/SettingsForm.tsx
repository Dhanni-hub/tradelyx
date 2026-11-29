"use client";

import React, { useState } from "react";
import { GlassCard } from "@/components/ui/GlassCard";
import { GlassInput } from "@/components/ui/FormInputs";
import { GlassButton } from "@/components/ui/GlassButton";

export function SettingsForm({
  initialName,
  email,
}: {
  initialName: string;
  email: string;
}) {
  const [name, setName] = useState(initialName);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [status, setStatus] = useState<{ type: "ok" | "err"; msg: string } | null>(null);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus(null);
    setSaving(true);
    try {
      const res = await fetch("/api/account/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          ...(newPassword ? { currentPassword, newPassword } : {}),
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setStatus({ type: "err", msg: data.error ?? "Failed to update settings." });
        return;
      }
      setCurrentPassword("");
      setNewPassword("");
      setStatus({ type: "ok", msg: "Account settings saved." });
    } catch {
      setStatus({ type: "err", msg: "Network error while saving." });
    } finally {
      setSaving(false);
    }
  }

  return (
    <GlassCard level={2} className="p-6">
      <form onSubmit={handleSubmit} className="space-y-5">
        <GlassInput label="Email" value={email} disabled />
        <GlassInput
          label="Display Name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />

        <hr className="divider-glass" />
        <p className="text-xs font-semibold uppercase tracking-wider text-[#AAB6C7]">
          Change Password (optional)
        </p>

        <GlassInput
          label="Current Password"
          type="password"
          value={currentPassword}
          onChange={(e) => setCurrentPassword(e.target.value)}
        />
        <GlassInput
          label="New Password"
          type="password"
          minLength={8}
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
        />

        {status && (
          <p
            role="alert"
            className={`text-xs ${
              status.type === "ok" ? "text-[#16A36A]" : "text-[#DC6868]"
            }`}
          >
            {status.msg}
          </p>
        )}

        <GlassButton type="submit" variant="primary" icon="save" loading={saving}>
          Save Changes
        </GlassButton>
      </form>
    </GlassCard>
  );
}
