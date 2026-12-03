import type { Metadata } from "next";
import { createSeoMetadata } from "@/lib/seo/site";

export const metadata: Metadata = createSeoMetadata("Sign In", "Sign in to your TRADElyx account.", "/login", { noIndex: true });

export default function LoginLayout({ children }: { children: React.ReactNode }) { return children; }
