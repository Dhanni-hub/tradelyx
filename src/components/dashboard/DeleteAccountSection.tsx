"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { GlassButton } from "@/components/ui/GlassButton";
import { NavIcon } from "@/components/ui/NavIcon";
import { GlassInput } from "@/components/ui/FormInputs";

export function DeleteAccountSection() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function deleteAccount() {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/account/delete", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password, confirmation }),
      });
      const data = await response.json().catch(() => ({})) as { error?: string };
      if (!response.ok) {
        setError(data.error ?? "Could not delete the account. Please try again.");
        setDialogOpen(false);
        return;
      }
      await fetch("/api/auth/logout", { method: "POST" });
      setSuccess("Your account has been permanently deleted. Taking you to the home page…");
      window.setTimeout(() => {
        router.replace("/");
        router.refresh();
      }, 1400);
    } catch {
      setError("Network error. Your account was not deleted.");
      setDialogOpen(false);
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="space-y-4 rounded-2xl border border-[#D45D62]/30 bg-[#111216] p-4 sm:p-5" aria-labelledby="delete-account-title">
      <div>
        <h2 id="delete-account-title" className="flex items-center gap-2 text-base font-semibold text-[#F4F6FA]"><NavIcon name="shield" className="size-5 text-[#D45D62]"/>Delete account</h2>
        <p className="mt-1 text-sm leading-relaxed text-[#AAB6C7]">Permanently removes your login, sessions, subscriptions, and account linked payment records. This cannot be undone.</p>
      </div>
      <GlassInput label="Current password" type="password" autoComplete="current-password" value={password} onChange={(event)=>setPassword(event.target.value)} required />
      <GlassInput label={'Type DELETE to confirm'} value={confirmation} onChange={(event)=>setConfirmation(event.target.value)} required />
      {error && <div role="alert" className="status-error">{error}</div>}
      {success && <div role="status" className="status-success">{success}</div>}
      <GlassButton type="button" variant="danger" icon="trash" disabled={!password || confirmation !== "DELETE" || loading} loading={loading} onClick={()=>setDialogOpen(true)}>
        Permanently delete account
      </GlassButton>
      <ConfirmDialog open={dialogOpen} title="Delete this account permanently?" description="Your account and account-linked records will be deleted. This action cannot be reversed." confirmLabel="Delete account" variant="danger" loading={loading} onCancel={()=>setDialogOpen(false)} onConfirm={deleteAccount}/>
    </section>
  );
}
