"use client";

import DeleteOutlinedIcon from "@mui/icons-material/DeleteOutlined";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import CircularProgress from "@mui/material/CircularProgress";
import Collapse from "@mui/material/Collapse";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogContentText from "@mui/material/DialogContentText";
import DialogTitle from "@mui/material/DialogTitle";
import FormHelperText from "@mui/material/FormHelperText";
import FormLabel from "@mui/material/FormLabel";
import InputAdornment from "@mui/material/InputAdornment";
import Stack from "@mui/material/Stack";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import useMediaQuery from "@mui/material/useMediaQuery";
import { useTheme } from "@mui/material/styles";
import { useTranslations } from "next-intl";
import { useRef, useState, useTransition } from "react";
import { deleteService, saveService, type ServiceActionResult } from "@/app/dashboard/services/actions";
import { ServiceImagesField } from "@/components/dashboard/ServiceImagesField";
import { SubmitButton } from "@/components/form/SubmitButton";
import { FormTextField, ValidatedForm } from "@/components/form/ValidatedForm";
import { PriceSummary } from "@/components/PriceSummary";
import { discardUploads } from "@/lib/image-upload";
import { MAX_DESCRIPTION } from "@/lib/media";
import { priceBreakdown, type PaymentMode, type Service } from "@/lib/types";

const DURATIONS = [30, 45, 60, 90, 120];
const MODES: PaymentMode[] = ["none", "deposit", "full"];

export type ServiceToast = "created" | "updated" | "deleted";

export function ServiceDialog({
  open,
  service,
  onClose,
  onDone,
  onError,
}: {
  open: boolean;
  /** Present when editing. */
  service?: Service;
  onClose: () => void;
  onDone: (toast: ServiceToast) => void;
  onError: (result: ServiceActionResult) => void;
}) {
  const t = useTranslations();
  const theme = useTheme();
  const fullScreen = useMediaQuery(theme.breakpoints.down("sm"));

  const initialDuration = service?.duration_minutes ?? 60;
  const [duration, setDuration] = useState<number | "custom">(
    DURATIONS.includes(initialDuration) ? initialDuration : "custom",
  );
  const [mode, setMode] = useState<PaymentMode>(service?.payment_mode ?? "deposit");
  const [price, setPrice] = useState(service ? String(service.price) : "");
  const [deposit, setDeposit] = useState(service?.deposit_amount ? String(service.deposit_amount) : "");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [description, setDescription] = useState(service?.description ?? "");
  const [images, setImages] = useState<string[]>(service?.image_paths ?? []);
  // Photos uploaded in this dialog and not saved yet; removed again if it's cancelled.
  const fresh = useRef(new Set<string>());

  const cancel = () => {
    void discardUploads([...fresh.current]);
    fresh.current.clear();
    onClose();
  };

  const breakdown = priceBreakdown({
    payment_mode: mode,
    price: Number(price) || 0,
    deposit_amount: Number(deposit) || 0,
  });

  const submit = async (formData: FormData) => {
    const result = await saveService(formData);
    if (result.ok) {
      fresh.current.clear();
      onDone(service ? "updated" : "created");
    }
    else onError(result);
  };

  return (
    <Dialog open={open} onClose={cancel} fullScreen={fullScreen} fullWidth maxWidth="sm">
      <ValidatedForm action={submit} checks={["deposit"]} sx={{ display: "flex", flexDirection: "column", height: "100%" }}>
        <DialogTitle>{service ? t("services.dialogEditTitle") : t("services.dialogAddTitle")}</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={3}>
            {service && <input type="hidden" name="id" value={service.id} />}
            <FormTextField
              name="name"
              label={t("services.name")}
              placeholder={t("services.namePlaceholder")}
              defaultValue={service?.name ?? ""}
              required
              autoFocus={!service}
              slotProps={{ htmlInput: { maxLength: 50 } }}
            />

            <FormTextField
              name="description"
              label={t("services.description")}
              placeholder={t("services.descriptionPlaceholder")}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              multiline
              minRows={3}
              maxRows={10}
              helperText={t("services.descriptionHelp", { count: description.length, max: MAX_DESCRIPTION })}
              slotProps={{ htmlInput: { maxLength: MAX_DESCRIPTION } }}
            />

            <ServiceImagesField paths={images} onChange={setImages} fresh={fresh} />

            {/* Duration: presets plus custom */}
            <Box>
              <FormLabel sx={{ display: "block", mb: 1, fontSize: "0.9rem" }}>{t("services.duration")}</FormLabel>
              <ToggleButtonGroup
                exclusive
                size="small"
                color="primary"
                value={duration}
                onChange={(_, v) => v !== null && setDuration(v)}
                sx={{ flexWrap: "wrap" }}
              >
                {DURATIONS.map((d) => (
                  <ToggleButton key={d} value={d} sx={{ px: 1.75 }}>
                    {t("common.minutes", { count: d })}
                  </ToggleButton>
                ))}
                <ToggleButton value="custom" sx={{ px: 1.75 }}>
                  {t("services.durationCustom")}
                </ToggleButton>
              </ToggleButtonGroup>
              {duration === "custom" ? (
                <FormTextField
                  name="duration_minutes"
                  type="number"
                  label={t("services.durationCustomLabel")}
                  defaultValue={initialDuration}
                  required
                  helperText={t("services.durationHelp")}
                  sx={{ mt: 1.5, maxWidth: 220 }}
                  slotProps={{
                    htmlInput: { min: 5, max: 720, step: 5 },
                    input: { endAdornment: <InputAdornment position="end">{t("services.minutesUnit")}</InputAdornment> },
                  }}
                />
              ) : (
                <input type="hidden" name="duration_minutes" value={duration} />
              )}
            </Box>

            <FormTextField
              name="price"
              type="number"
              label={t("services.total")}
              helperText={t("services.totalHelp")}
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              required
              slotProps={{
                htmlInput: { min: 0, step: 1, inputMode: "numeric" },
                input: { startAdornment: <InputAdornment position="start">NT$</InputAdornment> },
              }}
            />

            {/* Payment mode */}
            <Box>
              <FormLabel sx={{ display: "block", mb: 1, fontSize: "0.9rem" }}>{t("services.paymentMode")}</FormLabel>
              <ToggleButtonGroup
                exclusive
                fullWidth
                size="small"
                color="primary"
                value={mode}
                onChange={(_, v) => v && setMode(v)}
              >
                {MODES.map((m) => (
                  <ToggleButton key={m} value={m}>
                    {t(`paymentMode.${m}`)}
                  </ToggleButton>
                ))}
              </ToggleButtonGroup>
              <input type="hidden" name="payment_mode" value={mode} />
              <FormHelperText>{t(`services.paymentModeHelp.${mode}`)}</FormHelperText>

              <Collapse in={mode === "deposit"} unmountOnExit>
                <FormTextField
                  name="deposit_amount"
                  type="number"
                  label={t("services.deposit")}
                  value={deposit}
                  onChange={(e) => setDeposit(e.target.value)}
                  required
                  helperText={t("services.depositHelp")}
                  sx={{ mt: 2 }}
                  slotProps={{
                    htmlInput: { min: 1, step: 1, inputMode: "numeric" },
                    input: { startAdornment: <InputAdornment position="start">NT$</InputAdornment> },
                  }}
                />
              </Collapse>
            </Box>

            {price !== "" && (
              <Alert severity="info" icon={false} sx={{ fontWeight: 600 }}>
                <PriceSummary price={breakdown} />
              </Alert>
            )}
          </Stack>
        </DialogContent>

        <DialogActions sx={{ px: 3, py: 2, mt: "auto" }}>
          {service && (
            <Button color="error" startIcon={<DeleteOutlinedIcon />} onClick={() => setConfirmDelete(true)}>
              {t("services.delete")}
            </Button>
          )}
          <Box sx={{ flex: 1 }} />
          <Button color="inherit" onClick={cancel}>
            {t("services.cancel")}
          </Button>
          <SubmitButton variant="contained">{service ? t("common.save") : t("services.add")}</SubmitButton>
        </DialogActions>
      </ValidatedForm>

      {service && confirmDelete && (
        <DeleteServiceDialog
          service={service}
          onClose={() => setConfirmDelete(false)}
          onDone={() => {
            void discardUploads([...fresh.current]);
            onDone("deleted");
          }}
          onError={onError}
        />
      )}
    </Dialog>
  );
}

/** "Delete this service?" confirmation, used from the card and from the edit dialog. */
export function DeleteServiceDialog({
  service,
  onClose,
  onDone,
  onError,
}: {
  service: Service;
  onClose: () => void;
  onDone: () => void;
  onError: (result: ServiceActionResult) => void;
}) {
  const t = useTranslations("services");
  const [deleting, startDelete] = useTransition();

  return (
    <Dialog open onClose={() => !deleting && onClose()} maxWidth="xs">
      <DialogTitle>{t("deleteConfirmTitle", { name: service.name })}</DialogTitle>
      <DialogContent>
        <DialogContentText>{t("deleteConfirmBody")}</DialogContentText>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button color="inherit" disabled={deleting} onClick={onClose}>
          {t("cancel")}
        </Button>
        <Button
          color="error"
          variant="contained"
          disabled={deleting}
          startIcon={deleting ? <CircularProgress size={16} color="inherit" /> : <DeleteOutlinedIcon />}
          onClick={() =>
            startDelete(async () => {
              const result = await deleteService(service.id);
              onClose();
              if (result.ok) onDone();
              else onError(result);
            })
          }
        >
          {t("delete")}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
