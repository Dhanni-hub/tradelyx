import type { Metadata, Viewport } from "next";
import "./globals.css";
import { validateEnv } from "@/lib/env";
import { ToastProvider } from "@/components/ui/Toast";
import { RouteScrollReset } from "@/components/ui/RouteScrollReset";
import { ServiceWorkerRegister } from "@/components/pwa/ServiceWorkerRegister";
import { SiteStructuredData } from "@/components/seo/StructuredData";
import { SITE_ORIGIN } from "@/lib/seo/site";
import { InitialLoadingExperience } from "@/components/marketing/InitialLoadingExperience";

validateEnv();

export const metadata: Metadata = {
  title: {
    default: "TRADElyx – Forex, Crypto & Stock Trading Signals and Market Analysis",
    template: "%s | TRADElyx",
  },
  description:
    "Explore structured Forex, cryptocurrency and stock market analysis with TRADElyx. Discover analyst-reviewed trading setups, defined entry levels, stop losses, profit targets and transparent signal history.",
  keywords: ["trading signals", "forex signals", "crypto signals", "stock signals"],
  metadataBase: new URL(SITE_ORIGIN),
  alternates: { canonical: SITE_ORIGIN },
  verification: process.env.GOOGLE_SITE_VERIFICATION
    ? { google: process.env.GOOGLE_SITE_VERIFICATION }
    : undefined,
  applicationName: "TRADElyx",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [{ url: "/icon.svg", type: "image/svg+xml" }, { url: "/icon-192.png", sizes: "192x192", type: "image/png" }],
    apple: [{ url: "/icon-192.png", sizes: "192x192", type: "image/png" }],
  },
  appleWebApp: { capable: true, statusBarStyle: "black-translucent", title: "TRADElyx" },
  robots: { index: true, follow: true },
  openGraph: {
    title: "TRADElyx – Trading Intelligence & Signals",
    description: "Structured Forex, cryptocurrency and stock market analysis with transparent signal history.",
    url: SITE_ORIGIN,
    type: "website",
    siteName: "TRADElyx",
  },
  twitter: {
    card: "summary_large_image",
    title: "TRADElyx | Structured Trading Signals",
    description: "Clear Forex, Crypto and Stock setups with defined risk levels.",
      images: ["/opengraph-image"],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0A0A0C",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body><ToastProvider><SiteStructuredData /><ServiceWorkerRegister /><RouteScrollReset /><InitialLoadingExperience />{children}</ToastProvider></body>
    </html>
  );
}
