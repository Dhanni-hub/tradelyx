"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BrandLogo } from "@/components/brand/BrandLogo";
import type { SessionUser } from "@/types";

const ADMIN_NAV = [
  { href: "/admin", label: "Overview", exact: true },
  { href: "/admin/signals", label: "Signals" },
  { href: "/admin/markets", label: "Markets" },
  { href: "/admin/plans", label: "Plans & Pricing" },
  { href: "/admin/subscribers", label: "Subscribers" },
  { href: "/admin/users", label: "Users" },
  { href: "/admin/payments", label: "Payments" },
  { href: "/admin/notifications", label: "Notifications" },
  { href: "/admin/content", label: "Website Content" },
  { href: "/admin/administrators", label: "Administrators", superOnly: true },
  { href: "/admin/audit-logs", label: "Audit Logs" },
  { href: "/admin/settings", label: "Settings", superOnly: true },
];

export function AdminSidebar({ user }: { user: SessionUser }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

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
                    className={`block px-3.5 py-2 rounded-xl text-sm font-medium transition-colors ${
                      active
                        ? "bg-white/12 text-[#F4F6FA] border border-white/15"
                        : "text-[#AAB6C7] hover:text-[#F4F6FA] hover:bg-white/5"
                    }`}
                  >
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
          </div>
        </div>
      </aside>

      {/* Mobile Header */}
      <header className="lg:hidden sticky top-0 z-30 px-4 pt-3">
        <div className="glass-l2 rounded-2xl px-4 py-2.5 flex items-center justify-between">
          <BrandLogo size="sm" />
          <button
            type="button"
            onClick={() => setMobileOpen((p) => !p)}
            className="glass-l3 rounded-xl px-3 py-1.5 text-xs font-medium text-[#F4F6FA]"
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? "Close" : "Admin Menu"}
          </button>
        </div>
        {mobileOpen && (
          <div className="mt-2 glass-l2 rounded-2xl p-3 grid grid-cols-2 gap-1.5">
            {visibleLinks.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={`px-3 py-2 rounded-xl text-xs font-medium ${
                  (item.exact ? pathname === item.href : pathname.startsWith(item.href))
                    ? "bg-white/12 text-[#F4F6FA]"
                    : "text-[#AAB6C7]"
                }`}
              >
                {item.label}
              </Link>
            ))}
          </div>
        )}
      </header>
    </>
  );
}
