"use client";

import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import Snackbar from "@mui/material/Snackbar";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import useMediaQuery from "@mui/material/useMediaQuery";
import { useTheme } from "@mui/material/styles";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { sendFeedback } from "@/app/dashboard/feedback-actions";
import { SubmitButton } from "@/components/form/SubmitButton";
import { FormTextField, ValidatedForm } from "@/components/form/ValidatedForm";

/** "意見回饋" form: one text box plus optional contact details. */
export function FeedbackDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const t = useTranslations();
  const theme = useTheme();
  const fullScreen = useMediaQuery(theme.breakpoints.down("sm"));
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const submit = async (formData: FormData) => {
    const result = await sendFeedback(formData);
    if (result.ok) {
      setError(null);
      onClose();
      setSent(true);
    } else {
      setError(t(`notices.${result.code}`));
    }
  };

  return (
    <>
      <Dialog
        open={open}
        onClose={onClose}
        fullScreen={fullScreen}
        fullWidth
        maxWidth="sm"
        // A fresh, empty form each time it opens.
        slotProps={{ transition: { onExited: () => setError(null) } }}
      >
        {open && (
          <ValidatedForm action={submit} sx={{ display: "flex", flexDirection: "column", height: "100%" }}>
            <DialogTitle>{t("feedback.title")}</DialogTitle>
            <DialogContent dividers>
              <Stack spacing={2.5}>
                <Typography variant="body2" color="text.secondary">
                  {t("feedback.help")}
                </Typography>
                {error && <Alert severity="error">{error}</Alert>}
                <FormTextField
                  name="message"
                  label={t("feedback.message")}
                  required
                  multiline
                  minRows={5}
                  autoFocus
                  slotProps={{ htmlInput: { maxLength: 2000 } }}
                />
                <FormTextField
                  name="contact"
                  label={t("feedback.contact")}
                  helperText={t("feedback.contactHelp")}
                  slotProps={{ htmlInput: { maxLength: 100 } }}
                />
              </Stack>
            </DialogContent>
            <DialogActions sx={{ px: 3, py: 2, mt: "auto" }}>
              <Box sx={{ flex: 1 }} />
              <Button color="inherit" onClick={onClose}>
                {t("services.cancel")}
              </Button>
              <SubmitButton variant="contained">{t("feedback.submit")}</SubmitButton>
            </DialogActions>
          </ValidatedForm>
        )}
      </Dialog>

      <Snackbar
        open={sent}
        autoHideDuration={4000}
        onClose={() => setSent(false)}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
        sx={{ bottom: { xs: 88, md: 24 } }}
      >
        <Alert severity="success" variant="filled" onClose={() => setSent(false)}>
          {t("feedback.sent")}
        </Alert>
      </Snackbar>
    </>
  );
}
