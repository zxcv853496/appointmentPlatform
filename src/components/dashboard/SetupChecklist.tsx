"use client";

import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import RadioButtonUncheckedIcon from "@mui/icons-material/RadioButtonUnchecked";
import RocketLaunchIcon from "@mui/icons-material/RocketLaunch";
import Box from "@mui/material/Box";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import LinearProgress from "@mui/material/LinearProgress";
import List from "@mui/material/List";
import ListItemButton from "@mui/material/ListItemButton";
import ListItemIcon from "@mui/material/ListItemIcon";
import ListItemText from "@mui/material/ListItemText";
import Typography from "@mui/material/Typography";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { SectionTitle } from "@/components/PageTitle";
import { SHARED_EVENT, SHARED_KEY } from "./ShareLinkCard";

type StepKey = "service" | "hours" | "bank" | "line" | "share";

/**
 * "Before you take bookings" list on the overview. Steps 1–4 come from the
 * database; "share" is remembered in this browser once the link is copied or
 * the QR downloaded. Hidden once everything is done.
 */
export function SetupChecklist({
  done,
  include,
}: {
  done: Omit<Record<StepKey, boolean>, "share">;
  /** Steps that apply to this provider (bank only with paid services, LINE only when configured). */
  include: Record<"bank" | "line", boolean>;
}) {
  const t = useTranslations("overview.setup");
  const [shared, setShared] = useState(false);

  useEffect(() => {
    const read = () => {
      try {
        setShared(localStorage.getItem(SHARED_KEY) === "1");
      } catch {
        setShared(false);
      }
    };
    read();
    window.addEventListener(SHARED_EVENT, read);
    return () => window.removeEventListener(SHARED_EVENT, read);
  }, []);

  const steps: { key: StepKey; href: string; ok: boolean }[] = [
    { key: "service", href: "/dashboard/services", ok: done.service },
    { key: "hours", href: "/dashboard/settings", ok: done.hours },
    ...(include.bank ? [{ key: "bank" as const, href: "/dashboard/settings", ok: done.bank }] : []),
    ...(include.line ? [{ key: "line" as const, href: "/dashboard/settings", ok: done.line }] : []),
    { key: "share", href: "#share", ok: shared },
  ];
  const completed = steps.filter((s) => s.ok).length;
  if (completed === steps.length) return null;

  return (
    <Card sx={{ mb: 3, borderColor: "primary.light", background: "linear-gradient(135deg, #fdf1f5 0%, #fff 60%)" }}>
      <CardContent sx={{ p: { xs: 2, md: 3 } }}>
        <SectionTitle icon={<RocketLaunchIcon />} subtitle={t("subtitle")}>
          {t("title")}
        </SectionTitle>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, mb: 1 }}>
          <LinearProgress
            variant="determinate"
            value={(completed / steps.length) * 100}
            sx={{ flex: 1, height: 8, borderRadius: 4, bgcolor: "#f5dde6" }}
          />
          <Typography variant="body2" sx={{ fontWeight: 700 }}>
            {completed} / {steps.length}
          </Typography>
        </Box>
        <List disablePadding>
          {steps.map((s) => (
            <ListItemButton
              key={s.key}
              component={Link}
              href={s.href}
              sx={{ borderRadius: 2, opacity: s.ok ? 0.6 : 1 }}
            >
              <ListItemIcon sx={{ minWidth: 36 }}>
                {s.ok ? (
                  <CheckCircleIcon color="success" />
                ) : (
                  <RadioButtonUncheckedIcon sx={{ color: "text.disabled" }} />
                )}
              </ListItemIcon>
              <ListItemText
                primary={t(`steps.${s.key}.title`)}
                secondary={s.ok ? undefined : t(`steps.${s.key}.hint`)}
                slotProps={{
                  primary: { sx: { fontWeight: 700, textDecoration: s.ok ? "line-through" : undefined } },
                }}
              />
              {!s.ok && <ChevronRightIcon sx={{ color: "text.secondary" }} />}
            </ListItemButton>
          ))}
        </List>
      </CardContent>
    </Card>
  );
}
