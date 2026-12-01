"use client";

import { useState } from "react";
import { GlassCard } from "@/components/ui/GlassCard";
import { NavIcon } from "@/components/ui/NavIcon";

export function InviteFriendsCard({ referralLink, referralCount }: { referralLink: string; referralCount: number }) {
  const [message, setMessage] = useState("");
  async function copyLink() {
    try {
      await navigator.clipboard.writeText(referralLink);
      setMessage("Invite link copied");
    } catch {
      setMessage("Could not copy invite link");
    }
    window.setTimeout(() => setMessage(""), 2500);
  }
  const shareText = encodeURIComponent(`Join me on TRADElyx for structured market analysis: ${referralLink}`);

  return <GlassCard level={1} className="space-y-4 p-4 sm:p-5">
    <div className="flex items-center justify-between gap-3">
      <div><h2 className="font-semibold text-[#F4F6FA]">Invite friends</h2><p className="text-xs text-[#AAB6C7]">Your link has brought {referralCount} {referralCount === 1 ? "member" : "members"}.</p></div>
      <NavIcon name="users" className="size-5 text-[#D6B46A]" />
    </div>
    <p className="break-all rounded-xl border border-white/10 bg-black/20 px-3 py-2 text-xs text-[#C7CFD1]">{referralLink}</p>
    <div className="grid grid-cols-2 gap-3">
      <button type="button" onClick={copyLink} className="glass-btn glass-btn-secondary inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-3 text-xs font-medium"><NavIcon name="copy" className="size-4" />Copy link</button>
      <a href={`https://wa.me/?text=${shareText}`} target="_blank" rel="noreferrer" className="glass-btn glass-btn-secondary inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-3 text-xs font-medium"><NavIcon name="share" className="size-4" />WhatsApp</a>
    </div>
    {message && <p role="status" className="text-xs text-[#AAB6C7]">{message}</p>}
  </GlassCard>;
}
