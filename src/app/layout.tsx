import type { Metadata } from "next";
import "./globals.css";
import { validateEnv } from "@/lib/env";

validateEnv();

export const metadata: Metadata = {
  title: {
    default: "Tradelyx — See the Signal. Know the Move.",
    template: "%s | Tradelyx",
  },
  description:
    "Trading signals for Forex, Crypto and Stocks. Clear setups for better-informed decisions.",
  keywords: ["trading signals", "forex signals", "crypto signals", "stock signals"],
  metadataBase: new URL(process.env.APP_URL ?? "http://localhost:3000"),
  openGraph: {
    title: "Tradelyx",
    description: "See the Signal. Know the Move.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
