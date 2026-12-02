import Alert from "@mui/material/Alert";
import InputAdornment from "@mui/material/InputAdornment";
import { redirect } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { AuthShell } from "@/components/AuthShell";
import { SubmitButton } from "@/components/form/SubmitButton";
import { FormTextField, ValidatedForm } from "@/components/form/ValidatedForm";
import { Notice } from "@/components/Notice";
import { requireUser } from "@/lib/auth";
import { autoLinkLine } from "@/lib/line-autolink";
import { codeFromError } from "@/lib/messages";
import { profileName } from "@/lib/oauth";
import { randomSlug, SLUG_PATTERN, withSlug } from "@/lib/slug";

async function createProvider(formData: FormData) {
  "use server";
  const { supabase, userId } = await requireUser();
  const displayName = String(formData.get("display_name") ?? "").trim();
  const locale = await getLocale();
  // Empty URL -> random one; never derived from the login email.
  const { error } = await withSlug(String(formData.get("slug") ?? "").trim().toLowerCase(), (slug) =>
    supabase.from("providers").insert({ id: userId, slug, display_name: displayName, locale }),
  );
  if (error) redirect(`/onboarding?error=${codeFromError(error)}`);
  // Signed up with LINE and added the official account on the consent screen: notifications are ready.
  await autoLinkLine(supabase);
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
  // Pre-filled random URL; the provider can keep it or type their own.
  const suggestedSlug = randomSlug();
  // Google / LINE sign-ups: start from their profile name; they can change it.
  const { data: userData } = await supabase.auth.getUser();
  const suggestedName = profileName(userData.user?.user_metadata);

  return (
    <AuthShell title={t("title")} subtitle={t("subtitle")}>
      <Notice code={error} />
      <ValidatedForm
        action={createProvider}
        initialErrors={error === "slug_taken" ? { slug: { key: "slugTaken" } } : {}}
        sx={{ display: "flex", flexDirection: "column", gap: 2.5 }}
      >
        <FormTextField
          name="display_name"
          label={t("displayName")}
          placeholder={t("displayNamePlaceholder")}
          defaultValue={suggestedName}
          required
          autoFocus
          slotProps={{ htmlInput: { maxLength: 50 } }}
        />
        <FormTextField
          name="slug"
          label={t("slug")}
          defaultValue={suggestedSlug}
          placeholder={suggestedSlug}
          helperText={t("slugHelp")}
          patternMessage="slug"
          slotProps={{
            htmlInput: { pattern: SLUG_PATTERN, maxLength: 32, autoCapitalize: "none" },
            input: { startAdornment: <InputAdornment position="start">{host}/</InputAdornment> },
          }}
        />
        <Alert severity="info">{t("note")}</Alert>
        <SubmitButton variant="contained" size="large">
          {t("submit")}
        </SubmitButton>
      </ValidatedForm>
    </AuthShell>
  );
}
