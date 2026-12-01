"use client";

import Collapse from "@mui/material/Collapse";
import Grid from "@mui/material/Grid";
import InputAdornment from "@mui/material/InputAdornment";
import MenuItem from "@mui/material/MenuItem";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { SubmitButton } from "@/components/form/SubmitButton";
import { FormTextField, ValidatedForm } from "@/components/form/ValidatedForm";
import type { PaymentMode } from "@/lib/types";

const PAYMENT_MODES: PaymentMode[] = ["none", "deposit", "full"];

export function ServiceForm({ action }: { action: (formData: FormData) => Promise<void> }) {
  const t = useTranslations();
  const [mode, setMode] = useState<PaymentMode>("deposit");

  return (
    <ValidatedForm action={action} checks={["deposit"]}>
      <Grid container spacing={2}>
        <Grid size={12}>
          <FormTextField
            name="name"
            label={t("services.name")}
            placeholder={t("services.namePlaceholder")}
            required
            slotProps={{ htmlInput: { maxLength: 50 } }}
          />
        </Grid>
        <Grid size={{ xs: 6, md: 4 }}>
          <FormTextField
            name="duration_minutes"
            type="number"
            label={t("services.duration")}
            defaultValue={60}
            required
            helperText={t("services.durationHelp")}
            slotProps={{
              htmlInput: { min: 5, max: 720, step: 5 },
              input: { endAdornment: <InputAdornment position="end">{t("services.minutesUnit")}</InputAdornment> },
            }}
          />
        </Grid>
        <Grid size={{ xs: 6, md: 4 }}>
          <FormTextField
            name="price"
            type="number"
            label={t("services.price")}
            required
            slotProps={{
              htmlInput: { min: 0, step: 1 },
              input: { startAdornment: <InputAdornment position="start">NT$</InputAdornment> },
            }}
          />
        </Grid>
        <Grid size={{ xs: 12, md: 4 }}>
          <FormTextField
            name="payment_mode"
            select
            label={t("services.paymentMode")}
            value={mode}
            onChange={(e) => setMode(e.target.value as PaymentMode)}
            helperText={t(`services.paymentModeHelp.${mode}`)}
          >
            {PAYMENT_MODES.map((m) => (
              <MenuItem key={m} value={m}>
                {t(`paymentMode.${m}`)}
              </MenuItem>
            ))}
          </FormTextField>
        </Grid>
        <Grid size={{ xs: 12, md: 4 }}>
          <Collapse in={mode === "deposit"} unmountOnExit>
            <FormTextField
              name="deposit_amount"
              type="number"
              label={t("services.deposit")}
              required
              helperText={t("services.depositHelp")}
              slotProps={{
                htmlInput: { min: 1, step: 1 },
                input: { startAdornment: <InputAdornment position="start">NT$</InputAdornment> },
              }}
            />
          </Collapse>
        </Grid>
        <Grid size={12}>
          <SubmitButton variant="contained">{t("services.add")}</SubmitButton>
        </Grid>
      </Grid>
    </ValidatedForm>
  );
}
