import React from "react";
import { GlassCard } from "@/components/ui/GlassCard";
import { FaqStructuredData } from "@/components/seo/StructuredData";
import { createSeoMetadata } from "@/lib/seo/site";

export const metadata = createSeoMetadata("TRADElyx FAQ", "Answers about signal access, Free and Pro membership, payment terms, charts, and recorded outcomes.", "/faq");

const FAQS = [
  {
    q: "What is Tradelyx?",
    a: "Tradelyx is a trading-signals intelligence platform. Our administrators manually research and publish Forex, Cryptocurrency, and Stock setups with entry prices, stop-losses, take-profit targets, and visual setup illustrations.",
  },
  {
    q: "Is Tradelyx a broker or automated trading bot?",
    a: "No. Tradelyx does not hold funds, execute trades, connect to your brokerage account, or run automated trading bots. All trading decisions and executions remain strictly yours.",
  },
  {
    q: "What is the difference between Free and Pro?",
    a: "Free members receive curated Free signals across supported markets, generated setup charts, and standard history. Pro members unlock all Pro-tier signals, full analysis notes, extended history, and priority notifications.",
  },
  {
    q: "How do I pay for Pro, and is it recurring?",
    a: "Pro is paid in Nigerian Naira (NGN) via Paystack as a one-time payment for the plan duration. We do not auto-debit your card when your period expires.",
  },
  {
    q: "Are the charts live market prices?",
    a: "No. Charts shown in this version are deterministic setup illustrations rendered from the analyst's entered levels and labeled 'Setup illustration — not live market data'.",
  },
  {
    q: "Do you hide losing signals?",
    a: "Never. All published signals—whether they reach take-profit, stop-loss, breakeven, or are cancelled—remain recorded in signal history with immutable revision logs.",
  },
];

export default function FaqPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6 space-y-10">
      <FaqStructuredData items={FAQS.map(({ q, a }) => ({ question: q, answer: a }))} />
      <div className="text-center space-y-3">
        <span className="text-xs font-semibold uppercase tracking-widest text-[#4A9EFF]">
          Support
        </span>
        <h1 className="text-3xl sm:text-5xl font-bold text-[#F4F6FA]">
          Frequently Asked Questions
        </h1>
        <p className="text-base text-[#AAB6C7]">
          Clear answers on how Tradelyx operates, memberships, and risk boundaries.
        </p>
      </div>

      <div className="space-y-4">
        {FAQS.map((item) => (
          <GlassCard key={item.q} level={1} className="p-6">
            <h2 className="text-base sm:text-lg font-semibold text-[#F4F6FA] mb-2">
              {item.q}
            </h2>
            <p className="text-sm text-[#AAB6C7] leading-relaxed">{item.a}</p>
          </GlassCard>
        ))}
      </div>
    </div>
  );
}
