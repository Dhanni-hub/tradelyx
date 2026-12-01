import type { ReactNode } from "react";

function S({ className = "" }: { className?: string }) {
  return <div aria-hidden="true" className={`animate-pulse rounded-lg bg-white/[0.08] ${className}`} />;
}
function Shell({ children }: { children: ReactNode }) {
  return <main aria-label="Loading page" aria-busy="true" className="space-y-5 pb-28">{children}</main>;
}

export function DashboardSkeleton() {
  return <Shell><div className="space-y-3 border-b border-white/10 pb-5"><S className="h-7 w-56"/><S className="h-4 w-64"/></div><div className="grid grid-cols-3 gap-3 rounded-2xl border border-white/10 bg-[#111216] p-4">{[0,1,2].map(i=><div key={i} className="space-y-2"><S className="h-3 w-16"/><S className="h-7 w-10"/></div>)}</div><div className="flex gap-2">{[0,1,2,3].map(i=><S key={i} className="h-8 w-20 rounded-full"/>)}</div><S className="h-5 w-36"/>{[0,1,2].map(i=><S key={i} className="h-24 rounded-xl border border-white/10 bg-[#111216]"/>)}</Shell>;
}
export function SignalsSkeleton() {
  return <Shell><S className="h-8 w-32"/><S className="h-4 w-64"/><div className="space-y-3 rounded-2xl border border-white/10 bg-[#111216] p-3"><div className="flex gap-2">{[0,1,2,3].map(i=><S key={i} className="h-9 w-24 shrink-0"/>)}</div><div className="flex gap-2">{[0,1,2].map(i=><S key={i} className="h-7 w-20"/>)}</div></div><div className="divide-y divide-white/10 overflow-hidden rounded-2xl border border-white/10">{[0,1,2,3,4].map(i=><div key={i} className="space-y-3 bg-[#111216] p-4"><div className="flex justify-between"><S className="h-5 w-24"/><S className="h-5 w-28"/></div><S className="h-16"/><S className="h-4 w-full"/></div>)}</div></Shell>;
}
export function ProfileSkeleton() {
  return <Shell><S className="h-8 w-28"/><S className="h-4 w-52"/><section className="space-y-5 rounded-2xl border border-white/10 bg-[#111216] p-5"><div className="flex justify-between"><div className="space-y-2"><S className="h-5 w-36"/><S className="h-4 w-48"/></div><S className="h-6 w-16 rounded-full"/></div><div className="grid grid-cols-2 gap-4 border-t border-white/10 pt-4"><S className="h-12"/><S className="h-12"/></div><S className="h-12"/><div className="grid grid-cols-2 gap-3"><S className="h-12"/><S className="h-12"/></div></section></Shell>;
}
export function SettingsSkeleton() {
  return <Shell><S className="h-8 w-40"/><S className="h-4 w-64"/><section className="space-y-5 rounded-2xl border border-white/10 bg-[#111216] p-5"><S className="h-5 w-40"/>{[0,1,2].map(i=><div key={i} className="space-y-2"><S className="h-3 w-28"/><S className="h-11 w-full"/></div>)}<S className="h-11 w-36"/></section><section className="space-y-4 rounded-2xl border border-red-500/20 bg-[#111216] p-5"><S className="h-5 w-40"/><S className="h-4 w-full"/><S className="h-11 w-full"/></section></Shell>;
}
export function SubscriptionSkeleton() {
  return <Shell><S className="h-8 w-44"/><S className="h-4 w-60"/><div className="grid gap-4 sm:grid-cols-2">{[0,1].map(i=><section key={i} className="space-y-5 rounded-2xl border border-white/10 bg-[#111216] p-5"><S className="h-6 w-24"/><S className="h-10 w-40"/>{[0,1,2,3].map(j=><S key={j} className="h-4 w-4/5"/>)}<S className="h-11 w-full"/></section>)}</div></Shell>;
}
export function NotificationsSkeleton() {
  return <Shell><S className="h-8 w-40"/><S className="h-4 w-64"/>{[0,1,2,3].map(i=><div key={i} className="flex gap-3 rounded-xl border border-white/10 bg-[#111216] p-4"><S className="size-9 shrink-0 rounded-full"/><div className="flex-1 space-y-2"><S className="h-4 w-2/3"/><S className="h-4 w-full"/><S className="h-3 w-24"/></div></div>)}</Shell>;
}
export function SignalDetailSkeleton() {
  return <Shell><S className="h-4 w-32"/><section className="space-y-4 rounded-2xl border border-white/10 bg-[#111216] p-5"><div className="flex justify-between"><S className="h-8 w-36"/><S className="h-7 w-24 rounded-full"/></div><S className="h-4 w-48"/></section><S className="h-56 rounded-2xl border border-white/10 bg-[#111216] sm:h-72"/><div className="grid gap-4 sm:grid-cols-2"><S className="h-44 rounded-2xl border border-white/10 bg-[#111216]"/><S className="h-44 rounded-2xl border border-white/10 bg-[#111216]"/></div></Shell>;
}
