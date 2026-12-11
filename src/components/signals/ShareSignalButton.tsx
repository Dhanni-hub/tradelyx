"use client";

import { useState } from "react";
import { NavIcon } from "@/components/ui/NavIcon";

export function ShareSignalButton({
  title,
  text,
  url,
}: {
  title: string;
  text: string;
  url: string;
}) {
  const [message, setMessage] = useState("");

  async function share() {
    try {
      if (navigator.share) {
        await navigator.share({ title, text, url });
        return;
      }
      await navigator.clipboard.writeText(`${text}\n${url}`);
      setMessage("Signal link copied");
      window.setTimeout(() => setMessage(""), 2000);
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      try {
        await navigator.clipboard.writeText(`${text}\n${url}`);
        setMessage("Signal link copied");
      } catch {
        setMessage("Sharing is unavailable in this browser");
      }
      window.setTimeout(() => setMessage(""), 2500);
    }
  }

  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(`${text}\n${url}`)}`;

  return (
    <div className="flex items-center gap-2">
      <button type="button" onClick={share} aria-label="Share signal using another app" title="Share using another app" className="glass-btn glass-btn-secondary inline-flex size-10 items-center justify-center rounded-xl border border-white/10 p-0 text-[#E6E8EA]">
        <NavIcon name="share" className="size-4" />
      </button>
      <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" aria-label="Share signal on WhatsApp" title="Share on WhatsApp" className="inline-flex size-10 items-center justify-center rounded-xl border border-[#25D366]/25 bg-[#25D366]/[0.08] text-[#62E68D] transition-colors hover:bg-[#25D366]/[0.16] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#62E68D]">
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="size-[18px]" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M20.2 11.7a8.2 8.2 0 0 1-12.1 7.2L4 20l1.1-4A8.2 8.2 0 1 1 20.2 11.7Z" />
          <path d="M9 8.2c.2-.4.4-.4.7-.4h.5c.2 0 .4.1.5.4l.7 1.6c.1.2 0 .4-.1.6l-.5.6c-.2.2-.2.3 0 .6.5.9 1.2 1.6 2.1 2.1.2.1.4.1.6-.1l.7-.8c.2-.2.4-.2.6-.1l1.5.7c.3.1.4.3.4.5 0 .5-.2 1-.6 1.3-.5.5-1.2.7-2 .5-1.1-.2-2.3-.8-3.4-1.7-1.3-1-2.3-2.4-2.7-3.6-.3-.9-.1-1.7.4-2.2.2-.2.4-.4.6-.5Z" />
        </svg>
      </a>
      {message && <span role="status" className="text-xs text-[#AAB6C7]">{message}</span>}
    </div>
  );
}
