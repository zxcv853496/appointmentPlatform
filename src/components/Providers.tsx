"use client";

import "dayjs/locale/zh-tw";
import CssBaseline from "@mui/material/CssBaseline";
import { ThemeProvider } from "@mui/material/styles";
import { AppRouterCacheProvider } from "@mui/material-nextjs/v15-appRouter";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import { enUS, zhTW } from "@mui/x-date-pickers/locales";
import { ToastProvider } from "@/components/toast/ToastProvider";
import type { AppLocale } from "@/i18n/config";
import { theme } from "@/theme";

const PICKER_TEXT = {
  "zh-TW": zhTW.components.MuiLocalizationProvider.defaultProps.localeText,
  en: enUS.components.MuiLocalizationProvider.defaultProps.localeText,
};

export function Providers({ locale, children }: { locale: AppLocale; children: React.ReactNode }) {
  return (
    <AppRouterCacheProvider>
      <ThemeProvider theme={theme}>
        <LocalizationProvider
          dateAdapter={AdapterDayjs}
          adapterLocale={locale === "en" ? "en" : "zh-tw"}
          localeText={PICKER_TEXT[locale]}
        >
          <CssBaseline />
          <ToastProvider>{children}</ToastProvider>
        </LocalizationProvider>
      </ThemeProvider>
    </AppRouterCacheProvider>
  );
}
