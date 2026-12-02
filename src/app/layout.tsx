import type { Metadata } from "next";
import "./globals.css";
import { validateEnv } from "@/lib/env";
import { ToastProvider } from "@/components/ui/Toast";
import { RouteScrollReset } from "@/components/ui/RouteScrollReset";

validateEnv();

export const metadata: Metadata = {
  title: {
    default: "TRADElyx — See the Signal. Know the Move.",
    template: "%s | TRADElyx",
  },
  description:
    "Trading signals for Forex, Crypto and Stocks. Clear setups for better-informed decisions.",
  keywords: ["trading signals", "forex signals", "crypto signals", "stock signals"],
  metadataBase: new URL(process.env.APP_URL ?? "http://localhost:3000"),
  applicationName: "TRADElyx",
  robots: { index: true, follow: true },
  openGraph: {
    title: "TRADElyx",
    description: "See the Signal. Know the Move.",
    type: "website",
    siteName: "TRADElyx",
  },
  twitter: {
    card: "summary_large_image",
    title: "TRADElyx | Structured Trading Signals",
    description: "Clear Forex, Crypto and Stock setups with defined risk levels.",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body><ToastProvider><RouteScrollReset />{children}</ToastProvider></body>
    </html>
  );
}
