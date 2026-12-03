import type { MetadataRoute } from "next";
import { SITE_ORIGIN } from "@/lib/seo/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{
      userAgent: "*",
      allow: "/",
      disallow: [
        "/admin",
        "/dashboard",
        "/profile",
        "/settings",
        "/subscription",
        "/notifications",
        "/login",
        "/register",
        "/forgot-password",
        "/reset-password",
        "/api/",
        "/r/",
        "/signals$",
      ],
    }],
    sitemap: `${SITE_ORIGIN}/sitemap.xml`,
  };
}
