import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site-url";

// Served at /sitemap.xml. Only the platform's own public pages: provider booking
// pages are found through the links providers share, not listed here.
export default function sitemap(): MetadataRoute.Sitemap {
  const site = siteUrl();
  return [
    { url: `${site}/`, changeFrequency: "weekly", priority: 1 },
    { url: `${site}/signup`, changeFrequency: "monthly", priority: 0.8 },
    { url: `${site}/login`, changeFrequency: "yearly", priority: 0.3 },
    { url: `${site}/privacy`, changeFrequency: "yearly", priority: 0.2 },
    { url: `${site}/terms`, changeFrequency: "yearly", priority: 0.2 },
  ];
}
