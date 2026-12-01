"use client";

import Grid from "@mui/material/Grid";
import { DatePicker } from "@mui/x-date-pickers/DatePicker";
import dayjs, { type Dayjs } from "dayjs";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { SubmitButton } from "@/components/form/SubmitButton";
import { FormTextField, useFieldError, ValidatedForm } from "@/components/form/ValidatedForm";

function DateField({
  name,
  label,
  value,
  onChange,
  minDate,
  helperText,
}: {
  name: string;
  label: string;
  value: Dayjs | null;
  onChange: (value: Dayjs | null) => void;
  minDate?: Dayjs;
  helperText?: string;
}) {
  const error = useFieldError(name);
  return (
    <>
      <DatePicker
        label={label}
        value={value}
        onChange={onChange}
        minDate={minDate}
        format="YYYY/MM/DD"
        slotProps={{
          textField: { fullWidth: true, size: "small", error: !!error, helperText: error ?? helperText },
          field: { clearable: true },
        }}
      />
      {/* The picker's own input holds formatted text; submit a plain YYYY-MM-DD value. */}
      <input type="hidden" name={name} value={value?.isValid() ? value.format("YYYY-MM-DD") : ""} />
    </>
  );
}

export function TimeOffForm({ action }: { action: (formData: FormData) => Promise<void> }) {
  const t = useTranslations("settings");
  const [from, setFrom] = useState<Dayjs | null>(null);
  const [to, setTo] = useState<Dayjs | null>(null);
  const today = dayjs().startOf("day");

  return (
    <ValidatedForm action={action} checks={["dateRange"]}>
      <Grid container spacing={2}>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <DateField name="from" label={t("from")} value={from} onChange={setFrom} minDate={today} />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <DateField
            name="to"
            label={t("to")}
            value={to}
            onChange={setTo}
            minDate={from ?? today}
            helperText={t("toHelp")}
          />
        </Grid>
        <Grid size={{ xs: 12, md: 4 }}>
          <FormTextField
            name="note"
            label={t("note")}
            placeholder={t("notePlaceholder")}
            slotProps={{ htmlInput: { maxLength: 100 } }}
          />
        </Grid>
        <Grid size={{ xs: 12, md: 2 }}>
          <SubmitButton variant="outlined" fullWidth sx={{ height: 40 }}>
            {t("addTimeOff")}
          </SubmitButton>
        </Grid>
      </Grid>
    </ValidatedForm>
  );
}
