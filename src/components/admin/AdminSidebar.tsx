"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { NavIcon, type NavIconName } from "@/components/ui/NavIcon";
import type { SessionUser } from "@/types";

const ADMIN_NAV = [
  { href: "/admin", label: "Overview", icon: "overview", exact: true, permission: "signals.read" },
  { href: "/performance", label: "Performance", icon: "chart", public: true },
  { href: "/admin/signals", label: "Signals", icon: "signals", permission: "signals.read" },
  { href: "/admin/review", label: "Review queue", permission: ["signals.review", "signals.approve", "signals.approve_own"], icon: "signals" },
  { href: "/admin/analysts", label: "Analysts", icon: "users", permission: "analysts.manage" },
  { href: "/admin/markets", label: "Markets", icon: "markets", permission: "CONTENT_MANAGE" },
  { href: "/admin/plans", label: "Plans & Pricing", icon: "plans", superOnly: true },
  { href: "/admin/subscribers", label: "Subscribers", icon: "subscribers", permission: "SUBSCRIPTIONS_READ" },
  { href: "/admin/users", label: "Users", icon: "users", permission: "USERS_READ" },
  { href: "/admin/payments", label: "Payments", icon: "payments", permission: "PAYMENTS_READ" },
  { href: "/admin/notifications", label: "Notifications", icon: "notifications", permission: "NOTIFICATIONS_SEND" },
  { href: "/admin/content", label: "Website Content", icon: "content", permission: "CONTENT_MANAGE" },
  { href: "/admin/administrators", label: "Administrators", icon: "admins", superOnly: true },
  { href: "/admin/audit-logs", label: "Audit Logs", icon: "audit", permission: "audit_logs.view" },
  { href: "/admin/settings", label: "Settings", icon: "settings", superOnly: true },
];

export function AdminSidebar({ user, permissions = [] }: { user: SessionUser; permissions?: string[] }) {
  const pathname = usePathname();
  const router = useRouter();
  const [openForPath, setOpenForPath] = useState<string | null>(null);
  const mobileOpen = openForPath === pathname;
  useEffect(() => {
    if (!mobileOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = previousOverflow; };
  }, [mobileOpen]);

  async function handleSignOut() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  const visibleLinks = ADMIN_NAV.filter(
    (item) => item.public || user.role === "SUPER_ADMIN" || (!item.superOnly && !!item.permission && (Array.isArray(item.permission) ? item.permission.some((code) => permissions.includes(code)) : permissions.includes(item.permission) || (item.permission === "signals.read" && permissions.includes("SIGNALS_READ"))))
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
              <BrandLogo size="default" href="/admin" />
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
              href="/"
              className="flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-medium text-[#AAB6C7] hover:text-[#F4F6FA] hover:bg-white/5 transition-colors"
            >
              <NavIcon name="globe" className="size-4" />
              Go to website
            </Link>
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
      <header className="lg:hidden sticky top-0 z-30 px-3 pt-3 sm:px-4">
        <div className="glass-l2 rounded-2xl px-3 py-2.5 flex items-center justify-between gap-3">
          <BrandLogo size="sm" href="/admin" />
          <button
            type="button"
            onClick={() => setOpenForPath(mobileOpen ? null : pathname)}
            className="glass-l3 inline-flex min-h-10 shrink-0 items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-[#F4F6FA]"
            aria-expanded={mobileOpen}
            aria-controls="admin-mobile-menu"
            aria-label={mobileOpen ? "Close admin menu" : "Open admin menu"}
          >
            <NavIcon name="overview" className="size-4" />{mobileOpen ? "Close" : "Admin menu"}
          </button>
        </div>
        {mobileOpen && (
          <div className="fixed inset-0 z-[100] lg:hidden" role="dialog" aria-modal="true" aria-label="Admin navigation">
            <button aria-label="Close admin menu" onClick={() => setOpenForPath(null)} className="absolute inset-0 h-full w-full bg-black/90" />
            <nav id="admin-mobile-menu" aria-label="Admin navigation" className="absolute inset-x-0 top-0 max-h-dvh overflow-y-auto border-b border-white/10 bg-[#0B0B0D] p-4 pt-[max(1rem,env(safe-area-inset-top))] shadow-2xl">
              <div className="mb-3 flex items-center justify-between">
                <BrandLogo size="sm" href="/admin" />
                <span className="text-xs text-[#AAB6C7]">{user.role === "SUPER_ADMIN" ? "Super Admin" : "Admin"}</span>
              </div>
              <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
            {visibleLinks.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpenForPath(null)}
                className={`flex min-h-11 items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-medium ${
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
              <Link href="/" onClick={() => setOpenForPath(null)} className="mt-3 flex items-center justify-center gap-2 rounded-xl border border-white/10 px-3 py-2 text-xs text-[#AAB6C7]"><NavIcon name="globe" className="size-4" />Go to website</Link>
              <div className="grid grid-cols-2 gap-2 border-t border-white/10 pt-3">
                <Link href="/dashboard" onClick={() => setOpenForPath(null)} className="glass-btn glass-btn-secondary inline-flex items-center gap-2 rounded-xl px-3 py-2 text-xs"><NavIcon name="home" className="size-4" />Member area</Link>
                <button type="button" onClick={handleSignOut} className="glass-btn inline-flex items-center justify-center gap-2 rounded-xl border border-white/10 px-3 py-2 text-xs text-[#D4A09A]"><NavIcon name="profile" className="size-4" />Sign out</button>
              </div>
              <p className="mt-3 truncate text-center text-[11px] text-[#AAB6C7]">{user.email}</p>
            </nav>
          </div>
        )}
      </header>
    </>
  );
}
