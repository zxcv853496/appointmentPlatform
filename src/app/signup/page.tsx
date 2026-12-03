import MuiLink from "@mui/material/Link";
import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { signup } from "@/app/auth/actions";
import { AuthShell } from "@/components/AuthShell";
import { SubmitButton } from "@/components/form/SubmitButton";
import { FormTextField, ValidatedForm } from "@/components/form/ValidatedForm";
import { Notice } from "@/components/Notice";
import { OAuthButtons } from "@/components/OAuthButtons";
import { TermsNote } from "@/components/TermsNote";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("auth");
  return { title: t("signupTitle"), description: t("signupSubtitle"), alternates: { canonical: "/signup" } };
}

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
      <OAuthButtons />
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
        <TermsNote messageKey="agree" />
        <SubmitButton variant="contained" size="large">
          {c("signup")}
        </SubmitButton>
      </ValidatedForm>
    </AuthShell>
  );
}
