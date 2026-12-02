"use client";

import AddIcon from "@mui/icons-material/Add";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import Grid from "@mui/material/Grid";
import MenuItem from "@mui/material/MenuItem";
import Snackbar from "@mui/material/Snackbar";
import Stack from "@mui/material/Stack";
import useMediaQuery from "@mui/material/useMediaQuery";
import { useTheme } from "@mui/material/styles";
import { DatePicker } from "@mui/x-date-pickers/DatePicker";
import { TimePicker } from "@mui/x-date-pickers/TimePicker";
import dayjs, { type Dayjs } from "dayjs";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { createManualBooking } from "@/app/dashboard/bookings/actions";
import { SubmitButton } from "@/components/form/SubmitButton";
import { FormTextField, useFieldError, ValidatedForm } from "@/components/form/ValidatedForm";
import type { Service } from "@/lib/types";

/** Picker that also submits its value through a hidden input, with the form's error under it. */
function PickerField({
  name,
  value,
  format,
  children,
}: {
  name: string;
  value: Dayjs | null;
  format: string;
  children: (error?: string) => React.ReactNode;
}) {
  const error = useFieldError(name);
  return (
    <>
      {children(error)}
      <input type="hidden" name={name} value={value?.isValid() ? value.format(format) : ""} />
    </>
  );
}

export function ManualBookingButton({ services }: { services: Service[] }) {
  const t = useTranslations();
  const theme = useTheme();
  const fullScreen = useMediaQuery(theme.breakpoints.down("sm"));
  const [open, setOpen] = useState(false);
  const [formKey, setFormKey] = useState(0);
  const [date, setDate] = useState<Dayjs | null>(dayjs());
  const [time, setTime] = useState<Dayjs | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const openDialog = () => {
    setFormKey((k) => k + 1);
    setDate(dayjs());
    setTime(null);
    setError(null);
    setOpen(true);
  };

  const submit = async (formData: FormData) => {
    const result = await createManualBooking(formData);
    if (result.ok) {
      setOpen(false);
      setDone(true);
    } else {
      setError(t(`notices.${result.code}`));
    }
  };

  return (
    <>
      <Button variant="contained" startIcon={<AddIcon />} onClick={openDialog} disabled={services.length === 0}>
        {t("manual.button")}
      </Button>

      <Dialog open={open} onClose={() => setOpen(false)} fullScreen={fullScreen} fullWidth maxWidth="sm">
        <ValidatedForm
          key={formKey}
          action={submit}
          checks={["manualBooking"]}
          sx={{ display: "flex", flexDirection: "column", height: "100%" }}
        >
          <DialogTitle>{t("manual.title")}</DialogTitle>
          <DialogContent dividers>
            <Stack spacing={2.5}>
              <Alert severity="info" icon={false}>
                {t("manual.help")}
              </Alert>
              {error && <Alert severity="error">{error}</Alert>}
              <FormTextField
                name="service_id"
                select
                label={t("manual.service")}
                defaultValue={services.find((s) => s.is_active)?.id ?? services[0]?.id ?? ""}
                required
              >
                {services.map((s) => (
                  <MenuItem key={s.id} value={s.id}>
                    {s.name}（{t("common.minutes", { count: s.duration_minutes })}）
                  </MenuItem>
                ))}
              </FormTextField>
              <Grid container spacing={2}>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <PickerField name="date" value={date} format="YYYY-MM-DD">
                    {(err) => (
                      <DatePicker
                        label={t("manual.date")}
                        value={date}
                        onChange={setDate}
                        format="YYYY/MM/DD"
                        slotProps={{ textField: { fullWidth: true, size: "small", error: !!err, helperText: err } }}
                      />
                    )}
                  </PickerField>
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <PickerField name="time" value={time} format="HH:mm">
                    {(err) => (
                      <TimePicker
                        label={t("manual.time")}
                        value={time}
                        onChange={setTime}
                        ampm={false}
                        minutesStep={5}
                        slotProps={{ textField: { fullWidth: true, size: "small", error: !!err, helperText: err } }}
                      />
                    )}
                  </PickerField>
                </Grid>
              </Grid>
              <FormTextField
                name="name"
                label={t("booking.name")}
                required
                slotProps={{ htmlInput: { maxLength: 50 } }}
              />
              <FormTextField
                name="phone"
                label={t("booking.phone")}
                required
                placeholder="0912345678"
                helperText={t("booking.phoneHelp")}
                patternMessage="phone"
                slotProps={{ htmlInput: { inputMode: "tel", pattern: "09[0-9]{8}", maxLength: 10 } }}
              />
              <FormTextField name="email" type="email" label={t("manual.email")} helperText={t("manual.emailHelp")} />
            </Stack>
          </DialogContent>
          <DialogActions sx={{ px: 3, py: 2, mt: "auto" }}>
            <Box sx={{ flex: 1 }} />
            <Button color="inherit" onClick={() => setOpen(false)}>
              {t("services.cancel")}
            </Button>
            <SubmitButton variant="contained">{t("manual.submit")}</SubmitButton>
          </DialogActions>
        </ValidatedForm>
      </Dialog>

      <Snackbar
        open={done}
        autoHideDuration={3000}
        onClose={() => setDone(false)}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
        sx={{ bottom: { xs: 88, md: 24 } }}
      >
        <Alert severity="success" variant="filled" onClose={() => setDone(false)}>
          {t("manual.created")}
        </Alert>
      </Snackbar>
    </>
  );
}
