"use client";

import React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { AccessBadge } from "@/components/ui/Badges";
import { NavIcon, type NavIconName } from "@/components/ui/NavIcon";
import type { SessionUser } from "@/types";

interface MemberShellProps {
  user: SessionUser;
  isPro: boolean;
  unreadNotifications: number;
  children: React.ReactNode;
}

const DESKTOP_NAV = [
  { href: "/dashboard", label: "Overview", icon: "overview" },
  { href: "/signals", label: "Signals", icon: "signals" },
  { href: "/subscription", label: "Pro & Billing", icon: "plans" },
  { href: "/notifications", label: "Notifications", icon: "notifications" },
  { href: "/profile", label: "Profile", icon: "profile" },
  { href: "/settings", label: "Settings", icon: "settings" },
];

const MOBILE_BOTTOM_NAV = [
  { href: "/dashboard", label: "Home", icon: "home" },
  { href: "/signals", label: "Signals", icon: "signals" },
  { href: "/subscription", label: "Pro", icon: "plans" },
  { href: "/profile", label: "Profile", icon: "profile" },
];

export function MemberShell({
  user,
  isPro,
  unreadNotifications,
  children,
}: MemberShellProps) {
  const pathname = usePathname();
  const router = useRouter();

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="atmo-bg min-h-dvh flex flex-col md:flex-row">
      {/* Desktop Floating Glass Sidebar */}
      <aside
        aria-label="Member navigation"
        className="hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0 p-4 z-30"
      >
        <div className="glass-l2 rounded-2xl flex-1 flex flex-col p-4 justify-between">
          <div className="space-y-6">
            <div className="px-2 pt-1 flex items-center justify-between">
              <BrandLogo size="default" />
              <AccessBadge tier={isPro ? "PRO" : "FREE"} />
            </div>

            <nav className="space-y-1">
              {DESKTOP_NAV.map((item) => {
                const active =
                  pathname === item.href ||
                  (item.href !== "/dashboard" && pathname.startsWith(item.href));
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                      active
                        ? "bg-white/12 text-[#F4F6FA] border border-white/15"
                        : "text-[#AAB6C7] hover:text-[#F4F6FA] hover:bg-white/5"
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <NavIcon name={item.icon as NavIconName} className="size-[17px] opacity-75" />
                      {item.label}
                    </span>
                    {item.href === "/notifications" && unreadNotifications > 0 && (
                      <span className="rounded-full bg-[#4A9EFF] px-2 py-0.5 text-[10px] font-bold text-white tabular-nums">
                        {unreadNotifications}
                      </span>
                    )}
                  </Link>
                );
              })}

              {(user.role === "ADMIN" || user.role === "SUPER_ADMIN") && (
                <Link
                  href="/admin"
                  className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-[#D6B46A] hover:bg-[rgba(214,180,106,0.1)] transition-colors mt-3 border border-[rgba(214,180,106,0.2)]"
                >
                  <NavIcon name="admins" className="size-[17px]" />
                  Admin Panel
                </Link>
              )}
            </nav>
          </div>

          <div className="space-y-3 pt-4 border-t border-white/8">
            <div className="px-2">
              <p className="text-xs font-semibold text-[#F4F6FA] truncate">
                {user.name ?? "Member"}
              </p>
              <p className="text-[11px] text-[#AAB6C7] truncate">{user.email}</p>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="w-full text-left px-3.5 py-2 rounded-xl text-xs font-medium text-[#AAB6C7] hover:text-[#DC6868] hover:bg-white/5 transition-colors cursor-pointer"
            >
              Sign out
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Compact Header */}
      <header className="md:hidden sticky top-0 z-30 px-4 pt-3">
        <div className="glass-l2 rounded-2xl px-4 py-2.5 flex items-center justify-between">
          <BrandLogo size="sm" />
          <div className="flex items-center gap-2.5">
            <Link
              href="/notifications"
              className="relative p-1.5 text-[#AAB6C7] hover:text-[#F4F6FA]"
              aria-label="Notifications"
            >
              <NavIcon name="notifications" className="size-[19px]" />
              {unreadNotifications > 0 && (
                <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-[#4A9EFF]" />
              )}
            </Link>
            <AccessBadge tier={isPro ? "PRO" : "FREE"} />
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="atmo-content flex-1 md:pl-64 pb-24 md:pb-10">
        <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </div>
      </main>

      {/* Mobile Fixed Bottom Navigation (Home, Signals, Pro, Profile) */}
      <nav
        aria-label="Mobile bottom navigation"
        className="md:hidden fixed bottom-3 inset-x-3 z-40 glass-l2 rounded-2xl px-2 py-2 flex items-center justify-around"
      >
        {MOBILE_BOTTOM_NAV.map((item) => {
          const active =
            pathname === item.href ||
            (item.href !== "/dashboard" && pathname.startsWith(item.href));
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center gap-0.5 px-4 py-1.5 rounded-xl text-[11px] font-medium transition-colors ${
                active
                  ? "text-[#F4F6FA] bg-white/10"
                  : "text-[#AAB6C7] hover:text-[#F4F6FA]"
              }`}
            >
              <NavIcon name={item.icon as NavIconName} className="size-[18px]" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
