import type messages from "../messages/zh-TW.json";
import type { AppLocale } from "@/i18n/config";

// Type-checks translation keys against the zh-TW messages.
declare module "next-intl" {
  interface AppConfig {
    Locale: AppLocale;
    Messages: typeof messages;
  }
}
