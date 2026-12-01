"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";
import { NavIcon } from "@/components/ui/NavIcon";
import type { SessionUser } from "@/types";

export function ProfileActions({ user }: { user: SessionUser }) {
  const router = useRouter();

  async function signOut() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="space-y-4 pt-1">
      {(user.role === "ADMIN" || user.role === "SUPER_ADMIN") && (
        <Link href="/admin" className="glass-btn glass-btn-secondary inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-xs">
          <NavIcon name="admins" className="size-4" />Admin Panel
        </Link>
      )}
      <div className="border-t border-white/10 pt-3">
        <button type="button" onClick={signOut} className="glass-btn inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-white/10 px-4 py-2.5 text-xs text-[#D4A09A] transition-colors hover:border-[#D4A09A]/40 hover:bg-white/5">
          <NavIcon name="logout" className="size-4" />Sign out
        </button>
      </div>
    </div>
  );
}
