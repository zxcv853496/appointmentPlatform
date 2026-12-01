"use client";

import CheckIcon from "@mui/icons-material/Check";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import TranslateIcon from "@mui/icons-material/Translate";
import Button from "@mui/material/Button";
import CircularProgress from "@mui/material/CircularProgress";
import ListItemIcon from "@mui/material/ListItemIcon";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import { useLocale, useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { setLocale } from "@/app/actions/locale";
import { LOCALE_LABEL, LOCALES } from "@/i18n/config";

/** Soft pill button that opens a language menu. */
export function LocaleSwitcher({ fullWidth = false }: { fullWidth?: boolean }) {
  const locale = useLocale();
  const t = useTranslations("common");
  const [pending, startTransition] = useTransition();
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);

  return (
    <>
      <Button
        color="inherit"
        variant="outlined"
        fullWidth={fullWidth}
        disabled={pending}
        aria-label={t("language")}
        aria-haspopup="menu"
        aria-expanded={!!anchor}
        onClick={(e) => setAnchor(e.currentTarget)}
        startIcon={pending ? <CircularProgress size={16} color="inherit" /> : <TranslateIcon fontSize="small" />}
        endIcon={<ExpandMoreIcon fontSize="small" />}
        sx={{ borderRadius: 999, px: 1.75, fontWeight: 600, justifyContent: fullWidth ? "space-between" : "center" }}
      >
        {LOCALE_LABEL[locale]}
      </Button>
      <Menu
        anchorEl={anchor}
        open={!!anchor}
        onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
        transformOrigin={{ vertical: "top", horizontal: "right" }}
        slotProps={{ paper: { sx: { mt: 0.5, minWidth: 160 } } }}
      >
        {LOCALES.map((l) => (
          <MenuItem
            key={l}
            selected={l === locale}
            onClick={() => {
              setAnchor(null);
              if (l !== locale) startTransition(() => setLocale(l));
            }}
          >
            <ListItemIcon>{l === locale && <CheckIcon fontSize="small" color="primary" />}</ListItemIcon>
            {LOCALE_LABEL[l]}
          </MenuItem>
        ))}
      </Menu>
    </>
  );
}
