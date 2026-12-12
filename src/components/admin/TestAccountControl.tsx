"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { NavIcon } from "@/components/ui/NavIcon";

export function TestAccountControl({
  userId,
  isTestAccount,
}: {
  userId: string;
  isTestAccount: boolean;
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function setTestAccount(nextValue: boolean) {
    setPending(true);
    setMessage(null);
    try {
      const response = await fetch(`/api/admin/users/${userId}/test-account`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isTestAccount: nextValue }),
      });
      const result = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) {
        setMessage(result.error ?? "Could not update this account.");
        return;
      }
      router.refresh();
    } catch {
      setMessage("Could not reach the server. Try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="min-w-36">
      {isTestAccount ? (
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-full border border-[#D6B46A]/25 bg-[#D6B46A]/[0.08] px-2.5 py-1 text-[11px] font-medium text-[#D6B46A]">
            <NavIcon name="shield" className="size-3.5" /> Internal / test
          </span>
          <button
            type="button"
            disabled={pending}
            onClick={() => void setTestAccount(false)}
            className="text-xs text-[#AAB6C7] underline decoration-white/20 underline-offset-4 hover:text-white disabled:opacity-50"
          >
            {pending ? "Saving…" : "Unmark"}
          </button>
        </div>
      ) : (
        <button
          type="button"
          disabled={pending}
          onClick={() => void setTestAccount(true)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 px-2.5 py-1.5 text-xs text-[#C8D0DB] hover:border-[#D6B46A]/30 hover:text-[#D6B46A] disabled:opacity-50"
        >
          <NavIcon name="shield" className="size-3.5" />
          {pending ? "Saving…" : "Mark internal"}
        </button>
      )}
      {message && <p role="alert" className="mt-1 max-w-44 text-[11px] text-[#F08080]">{message}</p>}
    </div>
  );
}
