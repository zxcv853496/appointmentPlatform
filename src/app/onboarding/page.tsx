import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import InputAdornment from "@mui/material/InputAdornment";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import { redirect } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { AuthShell } from "@/components/AuthShell";
import { Notice } from "@/components/Notice";
import { requireUser } from "@/lib/auth";
import { codeFromError } from "@/lib/messages";
import { SLUG_PATTERN } from "@/lib/slug";

async function createProvider(formData: FormData) {
  "use server";
  const { supabase, userId } = await requireUser();
  const { error } = await supabase.from("providers").insert({
    id: userId,
    slug: String(formData.get("slug") ?? "").trim().toLowerCase(),
    display_name: String(formData.get("display_name") ?? "").trim(),
    locale: await getLocale(),
  });
  if (error) redirect(`/onboarding?error=${codeFromError(error)}`);
  redirect("/dashboard/services");
}

export default async function OnboardingPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { supabase, userId } = await requireUser();
  const { data: existing } = await supabase.from("providers").select("id").eq("id", userId).maybeSingle();
  if (existing) redirect("/dashboard");

  const { error } = await searchParams;
  const t = await getTranslations("onboarding");
  const host = (process.env.NEXT_PUBLIC_SITE_URL ?? "").replace(/^https?:\/\//, "");

  return (
    <AuthShell title={t("title")} subtitle={t("subtitle")}>
      <Notice code={error} />
      <Stack component="form" action={createProvider} spacing={2.5}>
        <TextField
          name="display_name"
          label={t("displayName")}
          placeholder={t("displayNamePlaceholder")}
          required
          slotProps={{ htmlInput: { maxLength: 50 } }}
        />
        <TextField
          name="slug"
          label={t("slug")}
          placeholder="amy-nail"
          required
          helperText={t("slugHelp")}
          slotProps={{
            htmlInput: { pattern: SLUG_PATTERN, title: t("slugHelp") },
            input: { startAdornment: <InputAdornment position="start">{host}/</InputAdornment> },
          }}
        />
        <Alert severity="info">{t("note")}</Alert>
        <Button type="submit" variant="contained" size="large">
          {t("submit")}
        </Button>
      </Stack>
    </AuthShell>
  );
}
