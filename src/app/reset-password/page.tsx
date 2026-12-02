import { getTranslations } from "next-intl/server";
import { updatePassword } from "@/app/auth/actions";
import { AuthShell } from "@/components/AuthShell";
import { SubmitButton } from "@/components/form/SubmitButton";
import { FormTextField, ValidatedForm } from "@/components/form/ValidatedForm";
import { Notice } from "@/components/Notice";
import { requireUser } from "@/lib/auth";

// Reached from the reset email through /auth/confirm, which opens a session.
export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  await requireUser();
  const { error } = await searchParams;
  const t = await getTranslations("auth");

  return (
    <AuthShell title={t("resetTitle")} subtitle={t("resetSubtitle")}>
      <Notice code={error} />
      <ValidatedForm
        action={updatePassword}
        checks={["passwordMatch"]}
        sx={{ display: "flex", flexDirection: "column", gap: 2 }}
      >
        <FormTextField
          name="password"
          type="password"
          label={t("newPasswordLabel")}
          required
          autoComplete="new-password"
          autoFocus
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
        <SubmitButton variant="contained" size="large">
          {t("saveNewPassword")}
        </SubmitButton>
      </ValidatedForm>
    </AuthShell>
  );
}
