import type { Metadata } from "next";
import { Inter, Noto_Sans_TC } from "next/font/google";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { Providers } from "@/components/Providers";
import { UrlToast } from "@/components/toast/UrlToast";

// Inter for Latin letters and numbers, Noto Sans TC for Chinese. Both are
// self-hosted by next/font; the Chinese font is split by Google into small
// unicode-range files, so a page only downloads the characters it uses.
const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const notoSansTC = Noto_Sans_TC({
  // Three weights keep the download small; 600 / 800 fall back to the nearest of these.
  weight: ["400", "500", "700"],
  variable: "--font-noto-tc",
  display: "swap",
  // The Chinese glyphs come from unicode-range slices, not a preloadable subset.
  preload: false,
});

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("brand");
  const site = process.env.NEXT_PUBLIC_SITE_URL;
  const title = `${t("name")}｜${t("tagline").replace(/[。.]$/, "")}`;
  return {
    metadataBase: site ? new URL(site) : undefined,
    applicationName: t("name"),
    title: { default: title, template: `%s｜${t("name")}` },
    description: t("tagline"),
    openGraph: { siteName: t("name"), title, description: t("tagline"), type: "website", locale: "zh_TW" },
    twitter: { card: "summary", title, description: t("tagline") },
    // Google Search Console "HTML tag" ownership check; leave the env var empty to skip.
    verification: process.env.GOOGLE_SITE_VERIFICATION ? { google: process.env.GOOGLE_SITE_VERIFICATION } : undefined,
  };
}

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const locale = await getLocale();
  return (
    <html lang={locale} className={`${inter.variable} ${notoSansTC.variable}`}>
      <body>
        <Providers locale={locale}>
          <NextIntlClientProvider>
            {children}
            <Suspense fallback={null}>
              <UrlToast />
            </Suspense>
          </NextIntlClientProvider>
        </Providers>
      </body>
    </html>
  );
}
