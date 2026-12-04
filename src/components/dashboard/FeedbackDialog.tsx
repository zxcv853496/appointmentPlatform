"use client";

import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import useMediaQuery from "@mui/material/useMediaQuery";
import { useTheme } from "@mui/material/styles";
import { useTranslations } from "next-intl";
import { sendFeedback } from "@/app/dashboard/feedback-actions";
import { SubmitButton } from "@/components/form/SubmitButton";
import { FormTextField, ValidatedForm } from "@/components/form/ValidatedForm";
import { useToast } from "@/components/toast/ToastProvider";

/** "意見回饋" form: one text box plus optional contact details. */
export function FeedbackDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const t = useTranslations();
  const theme = useTheme();
  const fullScreen = useMediaQuery(theme.breakpoints.down("sm"));
  const toast = useToast();

  const submit = async (formData: FormData) => {
    const result = await sendFeedback(formData);
    if (result.ok) {
      onClose();
      toast.success(t("feedback.sent"));
    } else {
      toast.error(t(`notices.${result.code}`));
    }
  };

  return (
  <Dialog
      open={open}
      onClose={onClose}
      fullScreen={fullScreen}
      fullWidth
      maxWidth="sm"
    >
      {open && (
        <ValidatedForm action={submit} sx={{ display: "flex", flexDirection: "column", height: "100%" }}>
          <DialogTitle>{t("feedback.title")}</DialogTitle>
          <DialogContent dividers>
            <Stack spacing={2.5}>
              <Typography variant="body2" color="text.secondary">
                {t("feedback.help")}
              </Typography>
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
  );
}
