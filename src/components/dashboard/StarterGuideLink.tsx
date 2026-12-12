import Link from "next/link";
import { NavIcon } from "@/components/ui/NavIcon";

export function StarterGuideLink() {
  return (
    <Link
      href="/dashboard?guide=1"
      className="inline-flex min-h-10 items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-semibold text-[#D6B46A] transition-colors hover:bg-[#D6B46A]/[0.07] hover:text-[#F3D88F] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D6B46A]"
    >
      <NavIcon name="overview" className="size-4" />
      Open starter guide
    </Link>
  );
}
