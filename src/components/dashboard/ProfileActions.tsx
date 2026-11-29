"use client";

import { useRouter } from "next/navigation";
import { NavIcon } from "@/components/ui/NavIcon";
import type { SessionUser } from "@/types";

export function ProfileActions({ user }: { user: SessionUser }) {
  const router = useRouter();

  async function signOut() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  const actions = [
    ...(user.role === "ADMIN" || user.role === "SUPER_ADMIN"
      ? [{ href: "/admin", label: "Admin Panel", icon: "admins" as const }]
      : []),
    { href: "/settings", label: "Settings", icon: "settings" as const },
  ];

  return (
    <div className="flex flex-wrap gap-3 pt-2">
      {actions.map((action) => (
        <a
          key={action.href}
          href={action.href}
          className="glass-btn glass-btn-secondary inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs"
        >
          <NavIcon name={action.icon} className="size-4" />
          {action.label}
        </a>
      ))}
      <button
        type="button"
        onClick={signOut}
        className="glass-btn inline-flex items-center gap-2 rounded-xl border border-white/10 px-4 py-2.5 text-xs text-[#D4A09A] transition-colors hover:border-[#D4A09A]/40 hover:bg-white/5"
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="size-4">
          <path d="M10 17l5-5-5-5M15 12H3" />
          <path d="M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6" />
        </svg>
        Sign out
      </button>
    </div>
  );
}
