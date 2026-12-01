"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { GlassCard } from "@/components/ui/GlassCard";
import { GlassInput } from "@/components/ui/FormInputs";
import { GlassButton } from "@/components/ui/GlassButton";

interface SettingItem {
  key: string;
  value: string;
  description: string | null;
}

export function PlatformSettingsForm({ settings }: { settings: SettingItem[] }) {
  const router = useRouter();
  const [values, setValues] = useState<Record<string, string>>(
    Object.fromEntries(settings.map((s) => [s.key, s.value]))
  );
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const [message, setMessage] = useState<{ key: string; text: string; error: boolean } | null>(null);

  async function handleSave(key: string) {
    setSavingKey(key);
    setMessage(null);
    try {
      const response = await fetch("/api/admin/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key, value: values[key] ?? "" }),
      });
      const result = await response.json().catch(() => ({})) as { error?: string };
      if (!response.ok) {
        setMessage({ key, text: result.error ?? "Could not save this setting.", error: true });
        return;
      }
      setMessage({ key, text: "Setting saved.", error: false });
      router.refresh();
    } catch {
      setMessage({ key, text: "Could not save this setting. Try again.", error: true });
    } finally {
      setSavingKey(null);
    }
  }

  return (
    <div className="space-y-3">
      {settings.map((s) => (
        <GlassCard
          key={s.key}
          level={2}
          className="p-4 flex flex-col sm:flex-row sm:items-end gap-3"
        >
          <div className="flex-1">
            <GlassInput
              label={s.key === "SUPPORT_WHATSAPP_NUMBER" ? "WhatsApp support number" : s.key}
              type={s.key === "SUPPORT_WHATSAPP_NUMBER" ? "tel" : "text"}
              placeholder={s.key === "SUPPORT_WHATSAPP_NUMBER" ? "+2348012345678" : undefined}
              hint={s.description ?? undefined}
              value={values[s.key] ?? ""}
              onChange={(e) =>
                setValues((prev) => ({ ...prev, [s.key]: e.target.value }))
              }
            />
          </div>
          <GlassButton
            icon="save"
            size="sm"
            variant="primary"
            onClick={() => handleSave(s.key)}
            loading={savingKey === s.key}
          >
            Save
          </GlassButton>
          {message?.key === s.key && <p role={message.error ? "alert" : "status"} className={`text-xs ${message.error ? "text-[#F08080]" : "text-[#8FC7B8]"}`}>{message.text}</p>}
        </GlassCard>
      ))}
    </div>
  );
}
