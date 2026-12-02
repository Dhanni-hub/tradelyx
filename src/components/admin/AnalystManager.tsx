"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { GlassCard } from "@/components/ui/GlassCard";
import { GlassButton } from "@/components/ui/GlassButton";

type Analyst = { id: string; email: string; displayName: string; profileImageUrl: string | null; biography: string | null; specialisation: string; markets: string[]; isActive: boolean; teamRole: "ANALYST" | "SENIOR_ANALYST" };
type ProfileForm = { email: string; displayName: string; profileImageUrl: string; biography: string; specialisation: string; markets: string[]; teamRole: "ANALYST" | "SENIOR_ANALYST"; isActive: boolean };
const blank: ProfileForm = { email: "", displayName: "", profileImageUrl: "", biography: "", specialisation: "", markets: ["FOREX"], teamRole: "ANALYST", isActive: true };

export function AnalystManager({ analysts }: { analysts: Analyst[] }) {
  const router = useRouter();
  const [form, setForm] = useState(blank);
  const [editing, setEditing] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  function beginEdit(row: Analyst) { setEditing(row.id); setForm({ email: row.email, displayName: row.displayName, profileImageUrl: row.profileImageUrl ?? "", biography: row.biography ?? "", specialisation: row.specialisation, markets: row.markets, teamRole: row.teamRole, isActive: row.isActive }); setMessage(""); }
  function change<K extends keyof ProfileForm>(key: K, value: ProfileForm[K]) { setForm((prev) => ({ ...prev, [key]: value })); }
  async function save(event: React.FormEvent) {
    event.preventDefault(); setBusy(true); setMessage("");
    try {
      const payload = editing ? { displayName: form.displayName, profileImageUrl: form.profileImageUrl, biography: form.biography, specialisation: form.specialisation, markets: form.markets, teamRole: form.teamRole, isActive: form.isActive } : form;
      const response = await fetch(editing ? `/api/admin/analysts/${editing}` : "/api/admin/analysts", { method: editing ? "PATCH" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      const result = await response.json().catch(() => ({})) as { error?: string };
      if (!response.ok) { setMessage(result.error ?? "Could not save analyst."); return; }
      setForm(blank); setEditing(null); setMessage("Analyst profile saved."); router.refresh();
    } catch { setMessage("Could not reach the server."); }
    finally { setBusy(false); }
  }
  async function toggle(row: Analyst) {
    setBusy(true); setMessage("");
    try {
      const response = await fetch(`/api/admin/analysts/${row.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ displayName: row.displayName, profileImageUrl: row.profileImageUrl ?? "", biography: row.biography ?? "", specialisation: row.specialisation, markets: row.markets, teamRole: row.teamRole, isActive: !row.isActive }) });
      const result = await response.json().catch(() => ({})) as { error?: string };
      if (!response.ok) { setMessage(result.error ?? "Could not update analyst status."); return; }
      setMessage(row.isActive ? "Analyst access deactivated." : "Analyst access restored with baseline permissions."); router.refresh();
    } catch { setMessage("Could not reach the server."); }
    finally { setBusy(false); }
  }
  return <div className="space-y-5">
    <GlassCard level={2} className="p-4 sm:p-6">
      <h2 className="mb-1 text-base font-semibold text-[#F4F6FA]">{editing ? "Edit analyst profile" : "Add analyst"}</h2>
      <p className="mb-4 text-xs text-[#AAB6C7]">Attach a profile to an existing TRADElyx account by its email. Accounts and passwords are not created or changed here.</p>
      <form onSubmit={save} className="grid gap-3 sm:grid-cols-2">
        {!editing && <Field label="Member email" value={form.email} onChange={(v) => change("email", v)} type="email" />}
        <Field label="Public display name" value={form.displayName} onChange={(v) => change("displayName", v)} />
        <Field label="Specialisation" value={form.specialisation} onChange={(v) => change("specialisation", v)} />
        <Field label="Profile image URL" value={form.profileImageUrl} onChange={(v) => change("profileImageUrl", v)} type="url" />
        <label className="grid gap-1 text-xs text-[#AAB6C7]">Team role<select value={form.teamRole} onChange={(e) => change("teamRole", e.target.value as typeof form.teamRole)} className="rounded-xl border border-white/10 bg-[#111216] px-3 py-2 text-sm text-white"><option value="ANALYST">Analyst</option><option value="SENIOR_ANALYST">Senior Analyst</option></select></label>
        <label className="grid gap-1 text-xs text-[#AAB6C7]">Markets covered<div className="flex flex-wrap gap-3 rounded-xl border border-white/10 p-3">{["FOREX", "CRYPTO", "STOCKS"].map((market) => <label key={market} className="flex items-center gap-1.5 text-xs text-white"><input type="checkbox" checked={form.markets.includes(market)} onChange={(e) => change("markets", e.target.checked ? [...form.markets, market] : form.markets.filter((item) => item !== market))} />{market}</label>)}</div></label>
        <label className="grid gap-1 text-xs text-[#AAB6C7] sm:col-span-2">Biography<textarea maxLength={1000} value={form.biography} onChange={(e) => change("biography", e.target.value)} className="min-h-20 rounded-xl border border-white/10 bg-[#111216] p-3 text-sm text-white" /></label>
        {message && <p role="status" className="text-sm text-[#AAB6C7] sm:col-span-2">{message}</p>}
        <div className="flex gap-2 sm:col-span-2"><GlassButton type="submit" variant="primary" loading={busy}>{editing ? "Save profile" : "Add analyst"}</GlassButton>{editing && <GlassButton type="button" variant="secondary" onClick={() => { setEditing(null); setForm(blank); }}>Cancel</GlassButton>}</div>
      </form>
    </GlassCard>
    <div className="space-y-3">{analysts.map((row) => <GlassCard key={row.id} level={1} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"><div><p className="font-semibold text-[#F4F6FA]">{row.displayName} <span className="ml-2 text-xs text-[#D6B46A]">{row.teamRole === "SENIOR_ANALYST" ? "Senior Analyst" : "Analyst"}</span>{!row.isActive && <span className="ml-2 text-xs text-[#DC6868]">Inactive</span>}</p><p className="text-xs text-[#AAB6C7]">{row.email} · {row.specialisation} · {row.markets.join(", ")}</p></div><div className="flex gap-2"><GlassButton size="sm" variant="secondary" onClick={() => beginEdit(row)}>Edit</GlassButton><GlassButton size="sm" variant={row.isActive ? "danger" : "secondary"} loading={busy} onClick={() => void toggle(row)}>{row.isActive ? "Deactivate" : "Reactivate"}</GlassButton></div></GlassCard>)}</div>
  </div>;
}

function Field({ label, value, onChange, type = "text" }: { label: string; value: string; onChange: (value: string) => void; type?: string }) { return <label className="grid gap-1 text-xs text-[#AAB6C7]">{label}<input type={type} value={value} onChange={(event) => onChange(event.target.value)} required={label !== "Profile image URL"} className="rounded-xl border border-white/10 bg-[#111216] px-3 py-2.5 text-sm text-white" /></label>; }
