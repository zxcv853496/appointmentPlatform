import AccountCircleIcon from "@mui/icons-material/AccountCircle";
import Box from "@mui/material/Box";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Chip from "@mui/material/Chip";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { getTranslations } from "next-intl/server";
import { savePassword } from "@/app/auth/actions";
import { SubmitButton } from "@/components/form/SubmitButton";
import { FormTextField, ValidatedForm } from "@/components/form/ValidatedForm";
import { Notice } from "@/components/Notice";
import { SectionTitle } from "@/components/PageTitle";
import type { LoginMethod } from "@/lib/oauth";

/** Login email, linked login methods, and set / change password. */
export async function AccountCard({
  email,
  methods,
  hasPassword,
  error,
  notice,
}: {
  email: string;
  methods: LoginMethod[];
  hasPassword: boolean;
  error?: string;
  notice?: string;
}) {
  const t = await getTranslations("settings.account");

  return (
    <Card id="account" sx={{ scrollMarginTop: 80 }}>
      <CardContent sx={{ p: { xs: 2, md: 3 } }}>
        <SectionTitle icon={<AccountCircleIcon />} subtitle={t("subtitle")}>
          {t("title")}
        </SectionTitle>

        <Notice code={error} />
        <Notice code={notice} ok />
        <Stack spacing={2}>
          <Box>
            <Typography variant="body2" color="text.secondary">
              {t("email")}
            </Typography>
            <Typography sx={{ fontWeight: 700, wordBreak: "break-all" }}>{email}</Typography>
          </Box>
          <Box>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 0.5 }}>
              {t("methods")}
            </Typography>
            <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: "wrap" }}>
              {methods.map((m) => (
                <Chip key={m} label={t(`method.${m}`)} size="small" />
              ))}
            </Stack>
          </Box>

          <ValidatedForm
            action={savePassword}
            checks={["passwordMatch"]}
            sx={{ display: "flex", flexDirection: "column", gap: 2, maxWidth: 420 }}
          >
            <Typography sx={{ fontWeight: 700 }}>{hasPassword ? t("changeTitle") : t("setTitle")}</Typography>
            {!hasPassword && (
              <Typography variant="body2" color="text.secondary">
                {t("setHelp")}
              </Typography>
            )}
            {hasPassword && (
              <FormTextField
                name="current_password"
                type="password"
                label={t("currentPassword")}
                required
                autoComplete="current-password"
              />
            )}
            <FormTextField
              name="password"
              type="password"
              label={t("newPassword")}
              required
              autoComplete="new-password"
              helperText={t("passwordHelp")}
              slotProps={{ htmlInput: { minLength: 8 } }}
            />
            <FormTextField
              name="password_confirm"
              type="password"
              label={t("confirmPassword")}
              required
              autoComplete="new-password"
            />
            <SubmitButton variant="outlined" sx={{ alignSelf: "flex-start" }}>
              {hasPassword ? t("changeButton") : t("setButton")}
            </SubmitButton>
          </ValidatedForm>
        </Stack>
      </CardContent>
    </Card>
  );
}
