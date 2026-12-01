"use client";

import { useState } from "react";
import { NavIcon } from "@/components/ui/NavIcon";

export function ShareSignalButton({ title }: { title: string }) {
  const [message, setMessage] = useState("");

  async function share() {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setMessage("Link copied");
      window.setTimeout(() => setMessage(""), 2000);
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      try {
        await navigator.clipboard.writeText(url);
        setMessage("Link copied");
      } catch {
        setMessage("Could not share link");
      }
      window.setTimeout(() => setMessage(""), 2500);
    }
  }

  return (
    <div className="flex items-center gap-2">
      <button type="button" onClick={share} aria-label="Share closed signal" title="Share closed signal" className="glass-btn glass-btn-secondary inline-flex size-10 items-center justify-center rounded-xl border border-white/10 p-0 text-[#E6E8EA]">
        <NavIcon name="share" className="size-4" />
      </button>
      {message && <span role="status" className="text-xs text-[#AAB6C7]">{message}</span>}
    </div>
  );
}
