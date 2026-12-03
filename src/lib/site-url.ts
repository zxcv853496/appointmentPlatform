// The public origin of the site, without a trailing slash. Used for absolute
// URLs that search engines read (sitemap, robots.txt).
export function siteUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/+$/, "");
}
