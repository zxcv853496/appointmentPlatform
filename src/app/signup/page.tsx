import Button from "@mui/material/Button";
import MuiLink from "@mui/material/Link";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { signup } from "@/app/auth/actions";
import { AuthShell } from "@/components/AuthShell";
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
      <Stack component="form" action={signup} spacing={2}>
        <TextField name="email" type="email" label={t("email")} required autoComplete="email" />
        <TextField
          name="password"
          type="password"
          label={t("newPassword")}
          required
          autoComplete="new-password"
          slotProps={{ htmlInput: { minLength: 8 } }}
        />
        <Button type="submit" variant="contained" size="large">
          {c("signup")}
        </Button>
      </Stack>
    </AuthShell>
  );
}
