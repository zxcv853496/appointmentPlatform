import MuiLink from "@mui/material/Link";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { requestPasswordReset } from "@/app/auth/actions";
import { AuthShell } from "@/components/AuthShell";
import { SubmitButton } from "@/components/form/SubmitButton";
import { FormTextField, ValidatedForm } from "@/components/form/ValidatedForm";
import { Notice } from "@/components/Notice";

export default async function ForgotPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ notice?: string }>;
}) {
  const { notice } = await searchParams;
  const t = await getTranslations("auth");

  return (
    <AuthShell
      title={t("forgotTitle")}
      subtitle={t("forgotSubtitle")}
      footer={
        <MuiLink component={Link} href="/login">
          {t("backToLogin")}
        </MuiLink>
      }
    >
      <Notice code={notice} ok />
      <ValidatedForm action={requestPasswordReset} sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
        <FormTextField name="email" type="email" label={t("email")} required autoComplete="email" autoFocus />
        <SubmitButton variant="contained" size="large">
          {t("sendReset")}
        </SubmitButton>
      </ValidatedForm>
    </AuthShell>
  );
}
