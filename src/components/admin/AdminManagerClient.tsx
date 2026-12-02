"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { GlassCard } from "@/components/ui/GlassCard";
import { GlassInput } from "@/components/ui/FormInputs";
import { GlassButton } from "@/components/ui/GlassButton";

interface AdminRow {
  id: string;
  email: string;
  name: string | null;
  role: string;
  teamRole: string | null;
  isActive: boolean;
  permissions: string[];
}

export function AdminManagerClient({
  admins,
  availablePermissions,
}: {
  admins: AdminRow[];
  availablePermissions: { code: string; description: string }[];
}) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [selected, setSelected] = useState<string[]>(["SIGNALS_READ"]);
  const [teamRole, setTeamRole] = useState("REVIEWER");
  const [msg, setMsg] = useState<{ type: "success" | "error"; message: string } | null>(null);
  const [saving, setSaving] = useState(false);

  function togglePerm(code: string) {
    setSelected((prev) =>
      prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code]
    );
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMsg(null);
    try {
      const res = await fetch("/api/admin/administrators", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          password,
          permissionCodes: selected,
          teamRole,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string; promoted?: boolean };
      if (!res.ok) {
        setMsg({ type: "error", message: data.error ?? "Failed to create administrator." });
        return;
      }
      setName("");
      setEmail("");
      setPassword("");
      setMsg({ type: "success", message: data.promoted ? "Existing member promoted to administrator. Their password is unchanged." : "Delegated administrator created." });
      router.refresh();
    } catch {
      setMsg({ type: "error", message: "Could not reach the server. Try again." });
    } finally {
      setSaving(false);
    }
  }

  async function handleToggle(id: string) {
    await fetch(`/api/admin/administrators/${id}/toggle`, { method: "POST" });
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <GlassCard level={2} className="p-6">
        <h2 className="text-base font-semibold text-[#F4F6FA] mb-4">
          Add or Promote Administrator
        </h2>
        <p className="mb-4 text-xs leading-relaxed text-[#AAB6C7]">
          Enter an existing member email to promote that account without changing its password. Leave name and password blank for existing members. For a new admin account, enter both.
        </p>
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <GlassInput
              label="Name (new account only)"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            <GlassInput
              label="Email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <GlassInput
              label="Initial Password (new account only)"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          <label className="grid max-w-sm gap-1 text-xs text-[#AAB6C7]">Team role<select value={teamRole} onChange={(event) => setTeamRole(event.target.value)} className="rounded-xl border border-white/10 bg-[#111216] px-3 py-2.5 text-sm text-white"><option value="REVIEWER">Reviewer</option><option value="PUBLISHER">Publisher</option></select></label>

          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#AAB6C7] mb-2">
              Least-Privilege Permissions
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {availablePermissions.map((p) => (
                <label
                  key={p.code}
                  className="glass-l1 rounded-xl px-3 py-2 flex items-center gap-2 text-xs text-[#F4F6FA] cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={selected.includes(p.code)}
                    onChange={() => togglePerm(p.code)}
                  />
                  <span>{p.code}</span>
                </label>
              ))}
            </div>
          </div>

          {msg && <p role={msg.type === "error" ? "alert" : "status"} className={`status-${msg.type}`}>{msg.message}</p>}

          <GlassButton type="submit" variant="primary" icon="plus" loading={saving}>
            Add Administrator
          </GlassButton>
        </form>
      </GlassCard>

      <div className="space-y-3">
        {admins.map((a) => (
          <GlassCard
            key={a.id}
            level={1}
            className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div>
              <p className="text-sm font-semibold text-[#F4F6FA]">
                {a.name ?? a.email}{" "}
                <span className="text-xs text-[#D6B46A] ml-2">{a.role === "SUPER_ADMIN" ? "SUPER_ADMIN" : a.teamRole?.replaceAll("_", " ") ?? "ADMIN"}</span>
              </p>
              <p className="text-xs text-[#AAB6C7]">{a.email}</p>
              <p className="text-[11px] text-[#AAB6C7] mt-1">
                {a.role === "SUPER_ADMIN"
                  ? "All permissions (Super Admin)"
                  : a.permissions.join(", ") || "No permissions"}
              </p>
            </div>
            {a.role === "ADMIN" && (
              <GlassButton
                size="sm"
                icon={a.isActive ? "shield" : "check"}
                variant={a.isActive ? "danger" : "secondary"}
                onClick={() => handleToggle(a.id)}
              >
                {a.isActive ? "Deactivate & Revoke" : "Reactivate"}
              </GlassButton>
            )}
          </GlassCard>
        ))}
      </div>
    </div>
  );
}
