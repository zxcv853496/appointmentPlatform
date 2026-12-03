import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site-url";

// Served at /robots.txt. Public pages (home, provider booking pages, legal pages)
// stay crawlable; signed-in areas, booker-only links and endpoints do not.
export default function robots(): MetadataRoute.Robots {
  const site = siteUrl();
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/dashboard", "/onboarding", "/b/", "/api/", "/auth/", "/reset-password", "/forgot-password"],
    },
    sitemap: `${site}/sitemap.xml`,
    host: site,
  };
}
