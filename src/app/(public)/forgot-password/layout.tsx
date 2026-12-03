import type { Metadata } from "next";
import { createSeoMetadata } from "@/lib/seo/site";

export const metadata: Metadata = createSeoMetadata("Reset Your Password", "Request a password reset for your TRADElyx account.", "/forgot-password", { noIndex: true });

export default function ForgotPasswordLayout({ children }: { children: React.ReactNode }) { return children; }
