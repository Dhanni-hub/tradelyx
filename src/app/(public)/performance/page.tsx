import { GlassCard } from "@/components/ui/GlassCard";
import { RiskDisclosure } from "@/components/ui/RiskDisclosure";
import { BreadcrumbStructuredData } from "@/components/seo/StructuredData";
import { createSeoMetadata } from "@/lib/seo/site";
import Link from "next/link";

export const metadata = createSeoMetadata(
  "Trading Signal Performance & Results Methodology",
  "See how TRADElyx records Forex, crypto, and stock signal outcomes and calculates win rate, average R, cumulative R, and drawdown. Live results appear when real records are available.",
  "/performance",
);

export default function PerformancePage() {
  return (
    <main className="mx-auto max-w-4xl space-y-6 px-4 py-12 pb-24 sm:px-6 lg:px-8">
      <BreadcrumbStructuredData items={[
        { name: "Home", path: "/" },
        { name: "Performance", path: "/performance" },
      ]} />
      <header className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-widest text-[#D6B46A]">
          Results transparency
        </p>
        <h1 className="text-3xl font-bold text-[#F4F6FA] sm:text-4xl">
          Trading signal performance
        </h1>
        <p className="max-w-3xl text-sm leading-relaxed text-[#AAB6C7] sm:text-base">
          Review how TRADElyx records closed signal outcomes across Forex,
          cryptocurrency, and stock markets. Signal results describe the
          published setup history; they are not a personal account return.
        </p>
      </header>

      <GlassCard level={1} className="space-y-2 border border-white/10 p-5 sm:p-7">
        <h2 className="text-lg font-semibold text-[#F4F6FA]">
          Live results are not available yet
        </h2>
        <p className="text-sm leading-relaxed text-[#AAB6C7]">
          We will publish signal outcomes here after live setups have closed and
          their recorded results are ready to review. No demo or sample
          performance figures are displayed.
        </p>
      </GlassCard>

      <section aria-labelledby="performance-method-title" className="space-y-3">
        <h2 id="performance-method-title" className="text-xl font-semibold text-[#F4F6FA]">
          How results will be calculated
        </h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <GlassCard level={1} className="space-y-2 p-5">
            <h3 className="font-semibold text-[#F4F6FA]">Win rate</h3>
            <p className="text-sm leading-relaxed text-[#AAB6C7]">
              Positive-R outcomes divided by all included closed signals.
              Losing and break-even outcomes remain in the total.
            </p>
          </GlassCard>
          <GlassCard level={1} className="space-y-2 p-5">
            <h3 className="font-semibold text-[#F4F6FA]">R-multiple results</h3>
            <p className="text-sm leading-relaxed text-[#AAB6C7]">
              Each result is shown relative to that signal’s initial entry-to-stop
              distance. Average R is the arithmetic mean; cumulative R is the
              sum of recorded results.
            </p>
          </GlassCard>
          <GlassCard level={1} className="space-y-2 p-5">
            <h3 className="font-semibold text-[#F4F6FA]">Drawdown</h3>
            <p className="text-sm leading-relaxed text-[#AAB6C7]">
              Maximum drawdown is measured in R from the prior peak of the
              cumulative results, ordered by signal close time.
            </p>
          </GlassCard>
          <GlassCard level={1} className="space-y-2 p-5">
            <h3 className="font-semibold text-[#F4F6FA]">Included records</h3>
            <p className="text-sm leading-relaxed text-[#AAB6C7]">
              Only closed signals with a recorded result are eligible. Live and
              backtested records are kept distinct, and no demo outcomes are
              presented as actual results.
            </p>
          </GlassCard>
        </div>
      </section>

      <p className="text-sm leading-relaxed text-[#AAB6C7]">
        Signal levels do not prove that a trade was executed or that any account
        achieved the same outcome. Read our <Link href="/risk-management" className="text-[#D6B46A] underline underline-offset-4 hover:text-[#F4F6FA]">risk management guide</Link> for more about interpreting setup levels and reported results.
      </p>

      <RiskDisclosure compact />
    </main>
  );
}
