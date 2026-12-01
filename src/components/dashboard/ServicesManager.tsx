"use client";

import AddIcon from "@mui/icons-material/Add";
import DesignServicesIcon from "@mui/icons-material/DesignServices";
import DeleteOutlinedIcon from "@mui/icons-material/DeleteOutlined";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import ScheduleIcon from "@mui/icons-material/Schedule";
import Alert from "@mui/material/Alert";
import Avatar from "@mui/material/Avatar";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardActionArea from "@mui/material/CardActionArea";
import Chip from "@mui/material/Chip";
import FormControlLabel from "@mui/material/FormControlLabel";
import IconButton from "@mui/material/IconButton";
import Tooltip from "@mui/material/Tooltip";
import Snackbar from "@mui/material/Snackbar";
import Stack from "@mui/material/Stack";
import Switch from "@mui/material/Switch";
import Typography from "@mui/material/Typography";
import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { setServiceActive, type ServiceActionResult } from "@/app/dashboard/services/actions";
import { PriceSummary } from "@/components/PriceSummary";
import { priceBreakdown, type Service } from "@/lib/types";
import { PageTitle } from "@/components/PageTitle";
import { DeleteServiceDialog, ServiceDialog, type ServiceToast } from "./ServiceDialog";

type Toast = { key: number; severity: "success" | "error"; message: string };

export function ServicesManager({ services }: { services: Service[] }) {
  const t = useTranslations();
  const [dialog, setDialog] = useState<{ key: number; service?: Service } | null>(null);
  const [deleting, setDeleting] = useState<Service | null>(null);
  const [toast, setToast] = useState<Toast | null>(null);
  // Optimistic on/off state while a switch request is in flight.
  const [activeOverride, setActiveOverride] = useState<Record<string, boolean>>({});
  const [, startToggle] = useTransition();

  const show = (severity: Toast["severity"], message: string) => setToast({ key: Date.now(), severity, message });
  const showError = (result: ServiceActionResult) =>
    show("error", t(`notices.${result.ok ? "unknown" : result.code}`));

  const openDialog = (service?: Service) => setDialog({ key: Date.now(), service });

  const toggle = (service: Service, active: boolean) => {
    setActiveOverride((o) => ({ ...o, [service.id]: active }));
    startToggle(async () => {
      const result = await setServiceActive(service.id, active);
      setActiveOverride((o) => {
        const next = { ...o };
        delete next[service.id];
        return next;
      });
      if (result.ok) show("success", t(active ? "services.toast.shown" : "services.toast.hidden"));
      else showError(result);
    });
  };

  return (
    <>
      <PageTitle
        icon={<DesignServicesIcon />}
        subtitle={t("services.subtitle")}
        action={
          <Button variant="contained" startIcon={<AddIcon />} onClick={() => openDialog()}>
            {t("services.addButton")}
          </Button>
        }
      >
        {t("services.title")}
      </PageTitle>
      {services.length > 0 && (
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          {t("services.editHint")}
        </Typography>
      )}

      {services.length === 0 ? (
        <Stack
          spacing={1.5}
          sx={{
            alignItems: "center",
            textAlign: "center",
            py: 6,
            px: 2,
            border: 1,
            borderStyle: "dashed",
            borderColor: "divider",
            borderRadius: 3,
          }}
        >
          <DesignServicesIcon sx={{ fontSize: 44, color: "primary.light" }} />
          <Typography sx={{ fontWeight: 700 }}>{t("services.empty")}</Typography>
          <Typography variant="body2" color="text.secondary">
            {t("services.emptyHint")}
          </Typography>
          <Button variant="outlined" color="primary" startIcon={<AddIcon />} onClick={() => openDialog()}>
            {t("services.addButton")}
          </Button>
        </Stack>
      ) : (
        <Stack spacing={1.5}>
          {services.map((s) => {
            const active = activeOverride[s.id] ?? !!s.is_active;
            return (
              <Card key={s.id} sx={{ display: "flex", alignItems: "stretch", opacity: active ? 1 : 0.6, transition: "opacity .2s" }}>
                <CardActionArea onClick={() => openDialog(s)} sx={{ flex: 1, p: 2, display: "flex", gap: 2, justifyContent: "flex-start" }}>
                  <Avatar sx={{ bgcolor: "#fdf1f5", color: "primary.main", display: { xs: "none", sm: "flex" } }}>
                    <DesignServicesIcon />
                  </Avatar>
                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
                      <Typography sx={{ fontWeight: 700 }} noWrap>
                        {s.name}
                      </Typography>
                      {!active && <Chip size="small" variant="outlined" label={t("services.inactive")} />}
                    </Stack>
                    <Stack direction="row" spacing={0.5} sx={{ alignItems: "center", color: "text.secondary", mt: 0.25 }}>
                      <ScheduleIcon sx={{ fontSize: 16 }} />
                      <Typography variant="body2">{t("common.minutes", { count: s.duration_minutes })}</Typography>
                    </Stack>
                    <Typography variant="body2" sx={{ mt: 0.25 }}>
                      <PriceSummary price={priceBreakdown(s)} />
                    </Typography>
                  </Box>
                </CardActionArea>
                {/* Edit and delete sit side by side, then the visibility switch. */}
                <Stack direction="row" spacing={0.5} sx={{ alignItems: "center", px: 0.5 }}>
                  <Tooltip title={t("services.edit")}>
                    <IconButton onClick={() => openDialog(s)} aria-label={`${t("services.edit")} ${s.name}`}>
                      <EditOutlinedIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                  <Tooltip title={t("services.delete")}>
                    <IconButton
                      color="error"
                      onClick={() => setDeleting(s)}
                      aria-label={`${t("services.delete")} ${s.name}`}
                    >
                      <DeleteOutlinedIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                </Stack>
                <Box sx={{ display: "flex", alignItems: "center", pr: 1.5, pl: 1, borderLeft: 1, borderColor: "divider" }}>
                  <FormControlLabel
                    labelPlacement="bottom"
                    control={
                      <Switch
                        checked={active}
                        onChange={(e) => toggle(s, e.target.checked)}
                        slotProps={{ input: { "aria-label": `${s.name} ${t("services.activeLabel")}` } }}
                      />
                    }
                    label={
                      <Typography variant="caption" color="text.secondary">
                        {active ? t("services.activeLabel") : t("services.inactive")}
                      </Typography>
                    }
                    sx={{ m: 0 }}
                  />
                </Box>
              </Card>
            );
          })}
        </Stack>
      )}

      {deleting && (
        <DeleteServiceDialog
          service={deleting}
          onClose={() => setDeleting(null)}
          onDone={() => show("success", t("services.toast.deleted"))}
          onError={showError}
        />
      )}

      {dialog && (
        <ServiceDialog
          key={dialog.key}
          open
          service={dialog.service}
          onClose={() => setDialog(null)}
          onDone={(kind: ServiceToast) => {
            setDialog(null);
            show("success", t(`services.toast.${kind}`));
          }}
          onError={showError}
        />
      )}

      <Snackbar
        key={toast?.key}
        open={!!toast}
        autoHideDuration={3000}
        onClose={(_, reason) => reason !== "clickaway" && setToast(null)}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
        sx={{ bottom: { xs: 88, md: 24 } }}
      >
        <Alert severity={toast?.severity ?? "success"} variant="filled" onClose={() => setToast(null)} sx={{ width: "100%" }}>
          {toast?.message}
        </Alert>
      </Snackbar>
    </>
  );
}
