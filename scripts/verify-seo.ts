import assert from "node:assert/strict";
import dotenv from "dotenv";
import { renderToStaticMarkup } from "react-dom/server";

dotenv.config({ path: ".env.local" });
dotenv.config({ path: ".env" });

async function main() {
  const [{ default: sitemap, PUBLIC_SITEMAP_PATHS }, { default: robots }, { SiteStructuredData, BreadcrumbStructuredData, FaqStructuredData }] = await Promise.all([
    import("../src/app/sitemap"),
    import("../src/app/robots"),
    import("../src/components/seo/StructuredData"),
  ]);

  const sitemapEntries = await sitemap();
  const urls = sitemapEntries.map((entry) => entry.url);
  assert(urls.every((url) => url.startsWith("https://tradelyx.com.ng/")), "Sitemap URLs must use the canonical production origin");
  assert(PUBLIC_SITEMAP_PATHS.every((path) => urls.includes(`https://tradelyx.com.ng${path || "/"}`)), "Sitemap is missing a declared public page");
  assert(!urls.some((url) => /\/(admin|dashboard|profile|settings|subscription|notifications|login|register|forgot-password)(\/|$)/.test(new URL(url).pathname)), "Sitemap must not include private or account routes");

  const robotsConfig = robots();
  const rules = Array.isArray(robotsConfig.rules) ? robotsConfig.rules : [robotsConfig.rules];
  const disallowed = rules.flatMap((rule) => rule.disallow ?? []);
  for (const path of ["/admin", "/dashboard", "/api/", "/login", "/register", "/subscription"]) {
    assert(disallowed.includes(path), `robots.txt must disallow ${path}`);
  }
  assert.equal(robotsConfig.sitemap, "https://tradelyx.com.ng/sitemap.xml", "robots.txt must reference the canonical sitemap");

  const jsonLdMarkup = renderToStaticMarkup(SiteStructuredData());
  const jsonLdText = jsonLdMarkup.replace(/^<script[^>]*>/, "").replace(/<\/script>$/, "");
  const jsonLd = JSON.parse(jsonLdText) as { "@graph"?: Array<{ "@type"?: string; name?: string; url?: string }> };
  assert(jsonLd["@graph"]?.some((item) => item["@type"] === "Organization" && item.name === "TRADElyx"), "Organization JSON-LD must identify TRADElyx");
  assert(jsonLd["@graph"]?.some((item) => item["@type"] === "WebSite" && item.url === "https://tradelyx.com.ng"), "WebSite JSON-LD must use the canonical origin");
  const breadcrumbMarkup = renderToStaticMarkup(BreadcrumbStructuredData({ items: [{ name: "Home", path: "/" }, { name: "Markets", path: "/markets" }] }));
  const breadcrumbJson = JSON.parse(breadcrumbMarkup.replace(/^<script[^>]*>/, "").replace(/<\/script>$/, "")) as { "@type"?: string; itemListElement?: unknown[] };
  assert.equal(breadcrumbJson["@type"], "BreadcrumbList", "Breadcrumb structured data must use BreadcrumbList");
  assert.equal(breadcrumbJson.itemListElement?.length, 2, "Breadcrumb JSON-LD should include each visible breadcrumb");
  const faqMarkup = renderToStaticMarkup(FaqStructuredData({ items: [{ question: "Are results guaranteed?", answer: "No." }] }));
  const faqJson = JSON.parse(faqMarkup.replace(/^<script[^>]*>/, "").replace(/<\/script>$/, "")) as { "@type"?: string; mainEntity?: unknown[] };
  assert.equal(faqJson["@type"], "FAQPage", "FAQ structured data must use FAQPage");
  assert.equal(faqJson.mainEntity?.length, 1, "FAQ structured data must reflect the displayed FAQ items");

  const metadataModules = await Promise.all([
    import("../src/app/(public)/page"),
    import("../src/app/(public)/about/page"),
    import("../src/app/(public)/markets/page"),
    import("../src/app/(public)/how-it-works/page"),
    import("../src/app/(public)/pricing/page"),
    import("../src/app/(public)/faq/page"),
    import("../src/app/(public)/performance/page"),
    import("../src/app/(public)/contact/layout"),
    import("../src/app/(public)/risk-management/page"),
    import("../src/app/(public)/risk-disclosure/page"),
    import("../src/app/(public)/privacy/page"),
    import("../src/app/(public)/terms/page"),
    import("../src/app/(public)/login/layout"),
    import("../src/app/(public)/register/layout"),
    import("../src/app/(public)/forgot-password/layout"),
  ]);
  const canonicalPaths = ["/", "/about", "/markets", "/how-it-works", "/pricing", "/faq", "/performance", "/contact", "/risk-management", "/risk-disclosure", "/privacy", "/terms", "/login", "/register", "/forgot-password"];
  for (const [index, module] of metadataModules.entries()) {
    const metadata = module.metadata;
    assert.equal(metadata.alternates?.canonical, `https://tradelyx.com.ng${canonicalPaths[index] === "/" ? "/" : canonicalPaths[index]}`, `Canonical mismatch for ${canonicalPaths[index]}`);
    const images = metadata.openGraph?.images;
    assert(Boolean(images && (!Array.isArray(images) || images.length > 0)), `Missing Open Graph image for ${canonicalPaths[index]}`);
  }
  for (const index of [12, 13, 14]) {
    const robotsMetadata = metadataModules[index].metadata.robots;
    assert(robotsMetadata !== null && typeof robotsMetadata === "object" && robotsMetadata.index === false, `Account route ${canonicalPaths[index]} must be noindex`);
  }

  const { generateMetadata: generateMarketMetadata } = await import("../src/app/(public)/markets/[market]/page");
  for (const market of ["forex", "crypto", "stocks"]) {
    const metadata = await generateMarketMetadata({ params: Promise.resolve({ market }) });
    assert.equal(metadata.alternates?.canonical, `https://tradelyx.com.ng/markets/${market}`, `Canonical mismatch for ${market} landing page`);
  }

  console.log(`SEO checks passed: ${PUBLIC_SITEMAP_PATHS.length} static sitemap routes, ${metadataModules.length + 3} canonical metadata routes, robots and JSON-LD. Dynamic historical signals are database-dependent.`);
}

void main().catch((error: unknown) => {
  console.error("SEO verification failed:", error instanceof Error ? error.message : "Unknown error");
  process.exitCode = 1;
});
