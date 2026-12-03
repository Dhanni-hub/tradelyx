import Link from "next/link";
import { GlassCard } from "@/components/ui/GlassCard";
import { BreadcrumbStructuredData } from "@/components/seo/StructuredData";
import { createSeoMetadata } from "@/lib/seo/site";

export const metadata = createSeoMetadata(
  "Trading Risk Management",
  "Learn how entry levels, stop losses, position exposure, volatility, and risk-to-reward are represented in TRADElyx signal records.",
  "/risk-management",
);

const principles = [
  { title: "Define invalidation", text: "A stop level identifies where a setup's stated premise is considered invalid. It is a reference level, not a promise that an order will fill there; gaps and slippage can change execution." },
  { title: "Understand exposure", text: "Position size, leverage, fees, and account currency affect how a price move translates into a monetary gain or loss. Signal levels do not account for an individual member's portfolio." },
  { title: "Read R-multiples carefully", text: "TRADElyx records resultR by comparing the recorded exit price movement with the initial entry-to-stop distance, adjusted for direction. It describes the signal record and is not an account return." },
  { title: "Consider market conditions", text: "Forex releases, cryptocurrency liquidity, and stock earnings or overnight gaps can produce fast moves. A setup illustration is not a live market feed." },
];

export default function RiskManagementPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-8 px-4 py-12 sm:px-6 sm:py-16">
      <BreadcrumbStructuredData items={[{ name: "Home", path: "/" }, { name: "Risk Management", path: "/risk-management" }]} />
      <header className="space-y-3">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#D6B46A]">Educational guide</p>
        <h1 className="text-3xl font-bold text-[#F4F6FA] sm:text-5xl">Trading risk management</h1>
        <p className="max-w-3xl text-base leading-relaxed text-[#AAB6C7]">Understand how TRADElyx displays setup risk, price levels, and historical signal outcomes. This guide is general education and does not determine whether a trade is suitable for you.</p>
      </header>

      <section className="grid gap-4 sm:grid-cols-2" aria-label="Risk management principles">
        {principles.map((item, index) => (
          <GlassCard key={item.title} level={1} className="space-y-2 p-5 sm:p-6">
            <p className="text-xs font-semibold text-[#D6B46A]">PRINCIPLE 0{index + 1}</p>
            <h2 className="text-lg font-semibold text-[#F4F6FA]">{item.title}</h2>
            <p className="text-sm leading-relaxed text-[#AAB6C7]">{item.text}</p>
          </GlassCard>
        ))}
      </section>

      <GlassCard level={2} className="space-y-3 p-5 sm:p-6">
        <h2 className="text-lg font-semibold text-[#F4F6FA]">How to read recorded performance</h2>
        <p className="text-sm leading-relaxed text-[#AAB6C7]">The public performance page uses the outcome and R-multiple stored when a signal is closed. It does not include member-specific sizing, transaction costs, funding, or proof of executed trades. Historical signal outcomes are not independently verified trading-account returns.</p>
        <Link href="/performance" className="inline-flex text-sm font-semibold text-[#D6B46A] hover:text-[#F4F6FA]">Review the calculation method <span aria-hidden="true" className="ml-1">→</span></Link>
      </GlassCard>

      <p className="text-xs leading-relaxed text-[#AAB6C7]">Trading Forex, cryptocurrency, and stocks involves risk, and you may lose some or all of your capital. Signals are informational and educational, not personalized financial advice. Read the <Link href="/risk-disclosure" className="underline underline-offset-2">full risk disclosure</Link>.</p>
    </div>
  );
}
