import Button from "@mui/material/Button";
import MuiLink from "@mui/material/Link";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { login } from "@/app/auth/actions";
import { AuthShell } from "@/components/AuthShell";
import { Notice } from "@/components/Notice";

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
      <Notice code={notice} ok />
      <Stack component="form" action={login} spacing={2}>
        <TextField name="email" type="email" label={t("email")} required autoComplete="email" />
        <TextField name="password" type="password" label={t("password")} required autoComplete="current-password" />
        <Button type="submit" variant="contained" size="large">
          {c("login")}
        </Button>
      </Stack>
    </AuthShell>
  );
}
