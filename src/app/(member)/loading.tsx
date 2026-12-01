export default function MemberLoading() {
  return (
    <main aria-label="Loading page" aria-busy="true" className="space-y-6 pb-28">
      <div className="animate-pulse border-b border-white/10 pb-5">
        <div className="h-7 w-52 rounded-lg bg-white/10" />
        <div className="mt-3 h-4 w-64 max-w-full rounded bg-white/[0.07]" />
      </div>
      <div className="grid grid-cols-3 gap-2 rounded-2xl border border-white/10 bg-[#111216] p-4">
        {Array.from({ length: 3 }, (_, i) => <div key={i} className="animate-pulse space-y-3"><div className="h-3 w-16 rounded bg-white/[0.08]" /><div className="h-7 w-10 rounded bg-white/10" /></div>)}
      </div>
      <div className="space-y-3" aria-hidden="true">
        {Array.from({ length: 4 }, (_, i) => <div key={i} className="h-24 animate-pulse rounded-xl border border-white/10 bg-[#111216]" />)}
      </div>
    </main>
  );
}
