export const LOCALES = ["zh-TW", "en"] as const;
export type AppLocale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: AppLocale = "zh-TW";
export const LOCALE_COOKIE = "NEXT_LOCALE";

/** Labels shown in the language switcher, always in their own language. */
export const LOCALE_LABEL: Record<AppLocale, string> = { "zh-TW": "繁體中文", en: "English" };

export function isLocale(value: unknown): value is AppLocale {
  return typeof value === "string" && (LOCALES as readonly string[]).includes(value);
}

/**
 * 1. Locale the visitor picked (cookie).
 * 2. English when the browser's top preference is English.
 * 3. Otherwise Traditional Chinese.
 */
export function resolveLocale(cookieValue: string | undefined, acceptLanguage: string | null): AppLocale {
  if (isLocale(cookieValue)) return cookieValue;

  const top = (acceptLanguage ?? "")
    .split(",")
    .map((part, index) => {
      const [tag, ...params] = part.trim().split(";");
      const q = params.find((p) => p.trim().startsWith("q="));
      return { tag: tag.toLowerCase(), q: q ? Number(q.trim().slice(2)) || 0 : 1, index };
    })
    .filter((x) => x.tag && x.tag !== "*")
    .sort((a, b) => b.q - a.q || a.index - b.index)[0];

  return top?.tag.startsWith("en") ? "en" : DEFAULT_LOCALE;
}
