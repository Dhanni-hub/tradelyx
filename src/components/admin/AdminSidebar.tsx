"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { NavIcon, type NavIconName } from "@/components/ui/NavIcon";
import type { SessionUser } from "@/types";

const ADMIN_NAV = [
  { href: "/admin", label: "Overview", icon: "overview", exact: true },
  { href: "/admin/signals", label: "Signals", icon: "signals" },
  { href: "/admin/markets", label: "Markets", icon: "markets" },
  { href: "/admin/plans", label: "Plans & Pricing", icon: "plans" },
  { href: "/admin/subscribers", label: "Subscribers", icon: "subscribers" },
  { href: "/admin/users", label: "Users", icon: "users" },
  { href: "/admin/payments", label: "Payments", icon: "payments" },
  { href: "/admin/notifications", label: "Notifications", icon: "notifications" },
  { href: "/admin/content", label: "Website Content", icon: "content" },
  { href: "/admin/administrators", label: "Administrators", icon: "admins", superOnly: true },
  { href: "/admin/audit-logs", label: "Audit Logs", icon: "audit" },
  { href: "/admin/settings", label: "Settings", icon: "settings", superOnly: true },
];

export function AdminSidebar({ user }: { user: SessionUser }) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);

  async function handleSignOut() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  const visibleLinks = ADMIN_NAV.filter(
    (item) => !item.superOnly || user.role === "SUPER_ADMIN"
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        aria-label="Admin navigation"
        className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 p-4 z-30"
      >
        <div className="glass-l2 rounded-2xl flex-1 flex flex-col p-4 justify-between overflow-y-auto">
          <div className="space-y-5">
            <div className="px-2 pt-1 flex items-center justify-between">
              <BrandLogo size="default" />
              <span className="rounded-full px-2 py-0.5 text-[10px] font-bold bg-[rgba(214,180,106,0.18)] text-[#D6B46A] border border-[rgba(214,180,106,0.35)]">
                {user.role === "SUPER_ADMIN" ? "SUPER" : "ADMIN"}
              </span>
            </div>

            <nav className="space-y-1">
              {visibleLinks.map((item) => {
                const active = item.exact
                  ? pathname === item.href
                  : pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                      active
                        ? "bg-white/12 text-[#F4F6FA] border border-white/15"
                        : "text-[#AAB6C7] hover:text-[#F4F6FA] hover:bg-white/5"
                    }`}
                  >
                    <NavIcon name={item.icon as NavIconName} className="size-[17px] shrink-0 opacity-75" />
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="pt-4 border-t border-white/8 space-y-2">
            <Link
              href="/dashboard"
              className="block px-3.5 py-2 rounded-xl text-xs font-medium text-[#4A9EFF] hover:bg-white/5 transition-colors"
            >
              ← Member Dashboard
            </Link>
            <p className="px-3.5 text-[11px] text-[#AAB6C7] truncate">
              {user.email}
            </p>
            <button type="button" onClick={handleSignOut} className="w-full text-left px-3.5 py-2 rounded-xl text-xs font-medium text-[#AAB6C7] hover:text-[#DC6868] hover:bg-white/5 transition-colors">
              Sign out
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Header */}
      <header className="lg:hidden sticky top-0 z-30 px-4 pt-3">
        <div className="glass-l2 rounded-2xl px-4 py-2.5 flex items-center justify-between">
          <div className="flex min-w-0 items-center gap-2">
            <BrandLogo size="sm" />
            {user.role === "SUPER_ADMIN" && (
              <Link
                href="/admin/settings"
                aria-label="Settings"
                className={`flex h-10 items-center gap-2 rounded-xl border px-2.5 text-xs font-semibold transition-colors ${
                  pathname === "/admin/settings"
                    ? "border-[rgba(202,163,106,0.55)] bg-[rgba(202,163,106,0.16)] text-[#E0BD84]"
                    : "border-white/10 text-[#C8C0B3] hover:border-[rgba(202,163,106,0.4)] hover:text-[#E0BD84]"
                }`}
              >
                <NavIcon name="settings" className="size-[18px]" />
                <span>Settings</span>
              </Link>
            )}
          </div>
          <Link href="/dashboard" className="mr-2 whitespace-nowrap text-[11px] font-medium text-[#B8B8B0]">Member area</Link>
          <button
            type="button"
            onClick={() => setMobileOpen((p) => !p)}
            className="glass-l3 rounded-xl px-3 py-2 text-xs font-medium text-[#F4F6FA]"
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? "Close admin menu" : "Open admin menu"}
          >
            {mobileOpen ? "Close" : "Menu"}
          </button>
        </div>
        {mobileOpen && (
          <div className="mt-2 glass-l2 rounded-2xl p-3 grid grid-cols-2 sm:grid-cols-3 gap-1.5 max-h-[min(72dvh,34rem)] overflow-y-auto">
            {visibleLinks.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-medium ${
                  (item.exact ? pathname === item.href : pathname.startsWith(item.href))
                    ? "bg-white/12 text-[#F4F6FA]"
                    : "text-[#AAB6C7]"
                }`}
              >
                <NavIcon name={item.icon as NavIconName} className="size-4 shrink-0 opacity-80" />
                <span>{item.label}</span>
              </Link>
            ))}
          </div>
        )}
        <div className="mt-2 flex items-center justify-between rounded-xl border border-white/10 bg-[#101315] px-3 py-2 lg:hidden">
          <span className="max-w-[65%] truncate text-[11px] text-[#B8B8B0]">{user.email}</span>
          <button type="button" onClick={handleSignOut} className="rounded-lg px-3 py-1.5 text-xs font-semibold text-[#E0BD84] hover:bg-white/5">
            Sign out
          </button>
        </div>
      </header>
    </>
  );
}
