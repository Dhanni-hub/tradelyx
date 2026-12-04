import { GlassCard } from "@/components/ui/GlassCard";
import { RiskDisclosure } from "@/components/ui/RiskDisclosure";
import { createSeoMetadata } from "@/lib/seo/site";

export const metadata = createSeoMetadata(
  "Performance Reporting",
  "TRADElyx performance reporting will be published after live signal outcomes are recorded and reviewed.",
  "/performance",
  { noIndex: true },
);

export default function PerformancePage() {
  return (
    <main className="mx-auto max-w-4xl space-y-6 px-4 py-12 pb-24 sm:px-6 lg:px-8">
      <header className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-widest text-[#D6B46A]">
          Results transparency
        </p>
        <h1 className="text-3xl font-bold text-[#F4F6FA] sm:text-4xl">
          Performance reporting
        </h1>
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

      <RiskDisclosure compact />
    </main>
  );
}
