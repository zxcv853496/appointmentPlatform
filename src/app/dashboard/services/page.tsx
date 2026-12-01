import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Chip from "@mui/material/Chip";
import Grid from "@mui/material/Grid";
import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Notice } from "@/components/Notice";
import { PageTitle, SectionTitle } from "@/components/PageTitle";
import { requireProvider } from "@/lib/auth";
import { codeFromError } from "@/lib/messages";
import type { PaymentMode, Service } from "@/lib/types";

const PAYMENT_MODES: PaymentMode[] = ["none", "deposit", "full"];

async function createService(formData: FormData) {
  "use server";
  const { supabase, provider } = await requireProvider();
  const mode = String(formData.get("payment_mode")) as PaymentMode;
  const { error } = await supabase.from("services").insert({
    provider_id: provider.id,
    name: String(formData.get("name") ?? "").trim(),
    duration_minutes: Number(formData.get("duration_minutes")),
    price: Number(formData.get("price")),
    payment_mode: mode,
    deposit_amount: mode === "deposit" ? Number(formData.get("deposit_amount")) || null : null,
  });
  if (error) redirect(`/dashboard/services?error=${codeFromError(error)}`);
  revalidatePath("/dashboard/services");
}

async function toggleService(formData: FormData) {
  "use server";
  const { supabase } = await requireProvider();
  await supabase
    .from("services")
    .update({ is_active: formData.get("is_active") === "true" })
    .eq("id", String(formData.get("id")));
  revalidatePath("/dashboard/services");
}

export default async function ServicesPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  const { supabase } = await requireProvider();
  const t = await getTranslations();
  const { data: services } = await supabase
    .from("services")
    .select("*")
    .order("created_at")
    .returns<Service[]>();

  return (
    <>
      <PageTitle>{t("services.title")}</PageTitle>
      <Notice code={error} />

      <Stack spacing={1.5} sx={{ mb: 4 }}>
        {services?.map((s) => (
          <Card key={s.id} sx={{ opacity: s.is_active ? 1 : 0.65 }}>
            <CardContent sx={{ display: "flex", alignItems: "center", gap: 2, "&:last-child": { pb: 2 } }}>
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
                  <Typography sx={{ fontWeight: 700 }}>{s.name}</Typography>
                  {!s.is_active && <Chip size="small" label={t("services.inactive")} />}
                </Stack>
                <Typography variant="body2" color="text.secondary">
                  {t("common.minutes", { count: s.duration_minutes })} · {t("common.price", { amount: s.price })} ·{" "}
                  {t(`paymentMode.${s.payment_mode}`)}
                  {s.payment_mode === "deposit" && ` ${t("common.price", { amount: s.deposit_amount ?? 0 })}`}
                </Typography>
              </Box>
              <form action={toggleService}>
                <input type="hidden" name="id" value={s.id} />
                <input type="hidden" name="is_active" value={String(!s.is_active)} />
                <Button type="submit" variant="outlined" size="small">
                  {s.is_active ? t("services.deactivate") : t("services.activate")}
                </Button>
              </form>
            </CardContent>
          </Card>
        ))}
        {!services?.length && <Typography color="text.secondary">{t("services.empty")}</Typography>}
      </Stack>

      <Card>
        <CardContent sx={{ p: { xs: 2, md: 3 } }}>
          <SectionTitle>{t("services.addTitle")}</SectionTitle>
          <Box component="form" action={createService}>
            <Grid container spacing={2}>
              <Grid size={12}>
                <TextField
                  name="name"
                  label={t("services.name")}
                  placeholder={t("services.namePlaceholder")}
                  required
                  slotProps={{ htmlInput: { maxLength: 50 } }}
                />
              </Grid>
              <Grid size={{ xs: 6, md: 3 }}>
                <TextField
                  name="duration_minutes"
                  type="number"
                  label={t("services.duration")}
                  defaultValue={60}
                  required
                  slotProps={{ htmlInput: { min: 5, max: 720, step: 5 } }}
                />
              </Grid>
              <Grid size={{ xs: 6, md: 3 }}>
                <TextField
                  name="price"
                  type="number"
                  label={t("services.price")}
                  defaultValue={0}
                  required
                  slotProps={{ htmlInput: { min: 0 } }}
                />
              </Grid>
              <Grid size={{ xs: 6, md: 3 }}>
                <TextField name="payment_mode" select label={t("services.paymentMode")} defaultValue="deposit">
                  {PAYMENT_MODES.map((m) => (
                    <MenuItem key={m} value={m}>
                      {t(`paymentMode.${m}`)}
                    </MenuItem>
                  ))}
                </TextField>
              </Grid>
              <Grid size={{ xs: 6, md: 3 }}>
                <TextField
                  name="deposit_amount"
                  type="number"
                  label={t("services.deposit")}
                  helperText={t("services.depositHelp")}
                  slotProps={{ htmlInput: { min: 1 } }}
                />
              </Grid>
              <Grid size={12}>
                <Button type="submit" variant="contained">
                  {t("services.add")}
                </Button>
              </Grid>
            </Grid>
          </Box>
        </CardContent>
      </Card>
    </>
  );
}
