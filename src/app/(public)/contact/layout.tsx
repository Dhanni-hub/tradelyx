import type { Metadata } from "next";
import { createSeoMetadata } from "@/lib/seo/site";

export const metadata: Metadata = createSeoMetadata("Contact TRADElyx Support", "Contact the TRADElyx support team about accounts, membership payments, or platform access.", "/contact");

export default function ContactLayout({ children }: { children: React.ReactNode }) {
  return children;
}
