import { hasPermission, requireAdmin } from "@/lib/auth/session";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db/client";
import { GlassCard } from "@/components/ui/GlassCard";
import { AdminSignalActions } from "@/components/admin/AdminSignalActions";
import { AccessBadge, DirectionBadge, MarketBadge, SignalStatusBadge } from "@/components/ui/Badges";
import { formatRegionalDate } from "@/lib/regions";

export default async function SignalReviewQueuePage() {
  const user = await requireAdmin();
  const [canReview, canApprove, canApproveOwn] = await Promise.all([
    hasPermission(user.id, "signals.review"),
    hasPermission(user.id, "signals.approve"),
    hasPermission(user.id, "signals.approve_own"),
  ]);
  if (!canReview && !canApprove && !canApproveOwn) redirect("/dashboard");
  const signals = await prisma.signal.findMany({
    where: { status: "SUBMITTED_FOR_REVIEW", ...(!canReview && !canApprove ? { authorId: user.id } : {}) },
    include: { market: { select: { code: true } }, instrument: { select: { symbol: true } }, targets: { select: { level: true }, orderBy: { level: "asc" } }, revisions: { orderBy: { revisionNum: "desc" }, take: 1 } },
    orderBy: { updatedAt: "asc" }, take: 100,
  });
  const authors = await prisma.user.findMany({ where: { id: { in: [...new Set(signals.map((signal) => signal.authorId))] } }, select: { id: true, name: true, analystProfile: { select: { displayName: true } } } });
  return <section className="space-y-5">
    <header><h1 className="text-2xl font-bold text-[#F4F6FA]">Signal review queue</h1><p className="mt-1 text-sm text-[#AAB6C7]">Review decisions are attributed and kept in each signal’s revision history.</p></header>
    {!signals.length ? <GlassCard level={1} className="p-7 text-sm text-[#AAB6C7]">No signals are waiting for review.</GlassCard> : signals.map((signal) => <GlassCard key={signal.id} level={2} className="space-y-3 p-4 sm:p-5">
      <div className="flex flex-wrap items-center gap-2"><strong className="text-[#F4F6FA]">{signal.instrument.symbol}</strong><MarketBadge market={signal.market.code} /><DirectionBadge direction={signal.direction} /><AccessBadge tier={signal.accessTier} /><SignalStatusBadge status={signal.status} /></div>
      <p className="text-xs text-[#AAB6C7]">Submitted {formatRegionalDate(signal.updatedAt, { dateStyle: "medium", timeStyle: "short" })} · {signal.timeframe} · By {authors.find((author) => author.id === signal.authorId)?.analystProfile?.displayName ?? authors.find((author) => author.id === signal.authorId)?.name ?? "Unknown user"}</p>
      {signal.reason && <p className="text-sm text-[#D0D5DB]">{signal.reason}</p>}
      {signal.revisions[0]?.changeNote && <p className="text-xs text-[#AAB6C7]">Latest change: {signal.revisions[0].changeNote}</p>}
      <AdminSignalActions
        signalId={signal.id}
        status={signal.status}
        targetLevels={signal.targets.map((target) => target.level)}
        reviewPermissions={{
          canReview,
          canApprove: signal.authorId === user.id ? canApproveOwn : canApprove,
        }}
      />
    </GlassCard>)}
  </section>;
}
