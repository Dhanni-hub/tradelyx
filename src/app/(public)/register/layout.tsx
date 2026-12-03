import type { Metadata } from "next";
import { createSeoMetadata } from "@/lib/seo/site";

export const metadata: Metadata = createSeoMetadata("Create a Free Account", "Create a TRADElyx account to follow published market analysis and signal history.", "/register", { noIndex: true });

export default function RegisterLayout({ children }: { children: React.ReactNode }) { return children; }
