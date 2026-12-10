import React from "react";
import Link from "next/link";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { RiskDisclosure } from "@/components/ui/RiskDisclosure";
import { WhatsAppSupportLink } from "@/components/public/WhatsAppSupportLink";

export function PublicFooter({ isAuthenticated = false }: { isAuthenticated?: boolean }) {
  return (
    <footer className="mt-24 border-t border-white/8 bg-black/20 backdrop-blur-xl">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="mb-10">
          <RiskDisclosure />
        </div>

        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-4">
            <BrandLogo size="default" href={isAuthenticated ? "/dashboard" : "/"} />
            <p className="text-sm text-[#AAB6C7] leading-relaxed max-w-xs">
              See the Signal. Know the Move. Structured Forex, Crypto, and Stock
              signal setups designed for clarity and disciplined decision-making.
            </p>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#F4F6FA] mb-4">
              Platform
            </h3>
            <ul className="space-y-2.5 text-sm text-[#AAB6C7]">
              <li>
                <Link href="/trading-signals" className="hover:text-[#F4F6FA] transition-colors">
                  Trading Signals
                </Link>
              </li>
              <li>
                <Link href="/markets" className="hover:text-[#F4F6FA] transition-colors">
                  Supported Markets
                </Link>
              </li>
              <li>
                <Link href="/how-it-works" className="hover:text-[#F4F6FA] transition-colors">
                  How It Works
                </Link>
              </li>
              <li>
                <Link href="/pricing" className="hover:text-[#F4F6FA] transition-colors">
                  Free &amp; Pro Pricing
                </Link>
              </li>
              <li>
                <Link href="/performance" className="hover:text-[#F4F6FA] transition-colors">
                  Performance &amp; Results
                </Link>
              </li>
              <li>
                <Link href="/faq" className="hover:text-[#F4F6FA] transition-colors">
                  FAQ
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#F4F6FA] mb-4">
              Company
            </h3>
            <ul className="space-y-2.5 text-sm text-[#AAB6C7]">
              <li>
                <Link href="/about" className="hover:text-[#F4F6FA] transition-colors">
                  About TRADElyx
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-[#F4F6FA] transition-colors">
                  Contact Support
                </Link>
              </li>
              <li><WhatsAppSupportLink /></li>
              <li>
                <Link href="/login" className="hover:text-[#F4F6FA] transition-colors">
                  Member Login
                </Link>
              </li>
              <li>
                <Link href="/register" className="hover:text-[#F4F6FA] transition-colors">
                  Create Free Account
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#F4F6FA] mb-4">
              Legal &amp; Risk
            </h3>
            <ul className="space-y-2.5 text-sm text-[#AAB6C7]">
              <li>
                <Link href="/terms" className="hover:text-[#F4F6FA] transition-colors">
                  Terms &amp; Conditions
                </Link>
              </li>
              <li>
                <Link href="/privacy" className="hover:text-[#F4F6FA] transition-colors">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/risk-management" className="hover:text-[#F4F6FA] transition-colors">
                  Risk Management Guide
                </Link>
              </li>
              <li>
                <Link href="/risk-disclosure" className="hover:text-[#F4F6FA] transition-colors">
                  Risk Disclosure
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <hr className="divider-glass my-8" />

        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#AAB6C7]">
          <p>© 2026 TRADElyx. All rights reserved.</p>
          <p>
            TRADElyx is an informational trading-signals platform, not a broker,
            exchange, or financial advisor.
          </p>
        </div>
      </div>
    </footer>
  );
}
