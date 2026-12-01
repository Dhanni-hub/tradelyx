"use client";

import { useEffect, useState } from "react";
import { GlassButton } from "@/components/ui/GlassButton";

async function copyText(text: string) {
  if (window.isSecureContext && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return;
    } catch {
      // Try the selection-based fallback for browsers that deny clipboard access.
    }
  }

  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.setAttribute("readonly", "");
  textarea.setAttribute("aria-hidden", "true");
  textarea.style.position = "fixed";
  textarea.style.top = "0";
  textarea.style.left = "-9999px";
  textarea.style.opacity = "0";
  textarea.style.fontSize = "16px";
  document.body.appendChild(textarea);
  textarea.focus();
  textarea.select();
  textarea.setSelectionRange(0, textarea.value.length);

  let copied = false;
  try {
    copied = document.execCommand("copy");
  } finally {
    textarea.remove();
  }

  if (!copied) throw new Error("Clipboard access is unavailable");
}

export function CopySignalButton({ text }: { text: string }) {
  const [status, setStatus] = useState<"idle" | "copied" | "error">("idle");

  useEffect(() => {
    if (status === "idle") return;
    const timer = window.setTimeout(() => setStatus("idle"), 2200);
    return () => window.clearTimeout(timer);
  }, [status]);

  async function copy() {
    try {
      await copyText(text);
      setStatus("copied");
    } catch {
      setStatus("error");
    }
  }

  return (
    <span className="pointer-events-auto relative z-20 inline-flex shrink-0">
      <GlassButton
        type="button"
        variant="secondary"
        size="sm"
        icon={status === "copied" ? "check" : "copy"}
        onClick={copy}
        aria-label={status === "copied" ? "Signal copied" : "Copy signal details"}
        title={status === "copied" ? "Copied" : "Copy signal details"}
        className={`!size-11 !p-0 !rounded-full ${status === "copied" ? "!border-emerald-400/40 !bg-emerald-400/10 !text-emerald-300" : status === "error" ? "!border-rose-400/40 !text-rose-300" : "!border-white/15 !text-[#D9DEE5] hover:!bg-white/10"}`}
      >
        <span className="sr-only">{status === "copied" ? "Copied" : "Copy signal"}</span>
      </GlassButton>
      {status !== "idle" && (
        <span
          role={status === "error" ? "alert" : "status"}
          className={`absolute bottom-[calc(100%+0.5rem)] right-0 whitespace-nowrap rounded-full border px-3 py-1.5 text-xs font-semibold shadow-xl ${status === "copied" ? "border-emerald-400/30 bg-[#10251B] text-emerald-200" : "border-rose-400/30 bg-[#2A1518] text-rose-200"}`}
        >
          {status === "copied" ? "Signal copied" : "Copy unavailable in this browser"}
        </span>
      )}
    </span>
  );
}
