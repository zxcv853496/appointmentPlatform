"use client";

import TranslateIcon from "@mui/icons-material/Translate";
import MenuItem from "@mui/material/MenuItem";
import TextField from "@mui/material/TextField";
import InputAdornment from "@mui/material/InputAdornment";
import { useLocale, useTranslations } from "next-intl";
import { useTransition } from "react";
import { setLocale } from "@/app/actions/locale";
import { LOCALE_LABEL, LOCALES } from "@/i18n/config";

export function LocaleSwitcher({ fullWidth = false }: { fullWidth?: boolean }) {
  const locale = useLocale();
  const t = useTranslations("common");
  const [pending, startTransition] = useTransition();

  return (
    <TextField
      select
      size="small"
      fullWidth={fullWidth}
      value={locale}
      disabled={pending}
      onChange={(e) => startTransition(() => setLocale(e.target.value))}
      sx={fullWidth ? undefined : { width: 150 }}
      slotProps={{
        htmlInput: { "aria-label": t("language") },
        input: {
          startAdornment: (
            <InputAdornment position="start">
              <TranslateIcon fontSize="small" />
            </InputAdornment>
          ),
        },
      }}
    >
      {LOCALES.map((l) => (
        <MenuItem key={l} value={l}>
          {LOCALE_LABEL[l]}
        </MenuItem>
      ))}
    </TextField>
  );
}
