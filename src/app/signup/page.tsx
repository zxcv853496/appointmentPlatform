import MuiLink from "@mui/material/Link";
import Typography from "@mui/material/Typography";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { signup } from "@/app/auth/actions";
import { AuthShell } from "@/components/AuthShell";
import { SubmitButton } from "@/components/form/SubmitButton";
import { FormTextField, ValidatedForm } from "@/components/form/ValidatedForm";
import { Notice } from "@/components/Notice";

export default async function SignupPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  const t = await getTranslations("auth");
  const c = await getTranslations("common");

  return (
    <AuthShell
      title={t("signupTitle")}
      subtitle={t("signupSubtitle")}
      footer={
        <>
          {t("hasAccount")}{" "}
          <MuiLink component={Link} href="/login">
            {c("login")}
          </MuiLink>
        </>
      }
    >
      <Notice code={error} />
      <ValidatedForm action={signup} sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
        <FormTextField
          name="email"
          type="email"
          label={t("email")}
          required
          autoComplete="email"
          autoFocus
          helperText={t("emailHelp")}
        />
        <FormTextField
          name="password"
          type="password"
          label={t("password")}
          required
          autoComplete="new-password"
          helperText={t("passwordHelp")}
          slotProps={{ htmlInput: { minLength: 8 } }}
        />
        <Typography variant="caption" color="text.secondary">
          {t.rich("agree", {
            terms: (chunks) => (
              <MuiLink component={Link} href="/terms" target="_blank">
                {chunks}
              </MuiLink>
            ),
            privacy: (chunks) => (
              <MuiLink component={Link} href="/privacy" target="_blank">
                {chunks}
              </MuiLink>
            ),
          })}
        </Typography>
        <SubmitButton variant="contained" size="large">
          {c("signup")}
        </SubmitButton>
      </ValidatedForm>
    </AuthShell>
  );
}
