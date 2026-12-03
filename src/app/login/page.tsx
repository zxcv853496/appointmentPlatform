import Button from "@mui/material/Button";
import MuiLink from "@mui/material/Link";
import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { login } from "@/app/auth/actions";
import { AuthShell } from "@/components/AuthShell";
import { SubmitButton } from "@/components/form/SubmitButton";
import { FormTextField, ValidatedForm } from "@/components/form/ValidatedForm";
import { Notice } from "@/components/Notice";
import { OAuthButtons } from "@/components/OAuthButtons";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("auth");
  return { title: t("loginTitle"), description: t("loginSubtitle"), alternates: { canonical: "/login" } };
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; notice?: string }>;
}) {
  const { error, notice } = await searchParams;
  const t = await getTranslations("auth");
  const c = await getTranslations("common");

  return (
    <AuthShell
      title={t("loginTitle")}
      subtitle={t("loginSubtitle")}
      footer={
        <>
          {t("noAccount")}{" "}
          <MuiLink component={Link} href="/signup">
            {c("signup")}
          </MuiLink>
        </>
      }
    >
      <Notice code={error} />
      {error === "oauth_no_email" && (
        <Button component={Link} href="/signup" variant="outlined" fullWidth sx={{ mt: -1, mb: 2 }}>
          {t("signupWithEmail")}
        </Button>
      )}
      <Notice code={notice} ok />
      <OAuthButtons />
      <ValidatedForm action={login} sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
        <FormTextField name="email" type="email" label={t("email")} required autoComplete="email" autoFocus />
        <FormTextField name="password" type="password" label={t("password")} required autoComplete="current-password" />
        <MuiLink component={Link} href="/forgot-password" variant="body2" sx={{ alignSelf: "flex-end", mt: -1 }}>
          {t("forgotLink")}
        </MuiLink>
        <SubmitButton variant="contained" size="large">
          {c("login")}
        </SubmitButton>
      </ValidatedForm>
    </AuthShell>
  );
}
