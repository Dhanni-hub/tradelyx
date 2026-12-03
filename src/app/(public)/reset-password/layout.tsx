import type { Metadata } from "next";
import type { ReactNode } from "react";
import { createSeoMetadata } from "@/lib/seo/site";

export const metadata: Metadata = {
  ...createSeoMetadata("Reset Your Password", "Choose a new password for your TRADElyx account.", "/reset-password", { noIndex: true }),
  referrer: "no-referrer",
};

export default function ResetPasswordLayout({ children }: Readonly<{ children: ReactNode }>) {
  return children;
}
