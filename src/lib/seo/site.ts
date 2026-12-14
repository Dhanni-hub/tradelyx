import type { Metadata } from "next";

export const SITE_ORIGIN = "https://www.tradelyx.com.ng";
export const SITE_NAME = "TRADElyx";
export const SITE_DESCRIPTION = "Structured Forex, cryptocurrency and stock market analysis with defined levels and transparent signal history.";
export const SOCIAL_IMAGE = `${SITE_ORIGIN}/opengraph-image`;

export function canonicalUrl(path = "/") {
  return new URL(path.startsWith("/") ? path : `/${path}`, SITE_ORIGIN).toString();
}

export function createSeoMetadata(
  title: string,
  description: string,
  path: string,
  options: { noIndex?: boolean; type?: "website" | "article"; image?: string } = {},
): Metadata {
  const url = canonicalUrl(path);
  const image = options.image ?? SOCIAL_IMAGE;
  const brandedTitle = title.toLowerCase().includes("tradelyx") ? title : `${title} | ${SITE_NAME}`;
  return {
    title: { absolute: brandedTitle },
    description,
    alternates: { canonical: url },
    robots: options.noIndex ? { index: false, follow: false } : { index: true, follow: true },
    openGraph: {
      title: brandedTitle,
      description,
      url,
      siteName: SITE_NAME,
      type: options.type ?? "website",
      images: [{ url: image, width: 1200, height: 630, alt: `${SITE_NAME} — Trading Intelligence & Signals` }],
    },
    twitter: {
      card: "summary_large_image",
      title: brandedTitle,
      description,
      images: [{ url: image, alt: `${SITE_NAME} — Trading Intelligence & Signals` }],
    },
  };
}
