import type { Metadata } from "next";
import { createSeoMetadata } from "@/lib/seo/site";

export const metadata: Metadata = createSeoMetadata("Referral Link", "Continue to TRADElyx account registration.", "/r", { noIndex: true });

export default function ReferralLayout({ children }: { children: React.ReactNode }) { return children; }
