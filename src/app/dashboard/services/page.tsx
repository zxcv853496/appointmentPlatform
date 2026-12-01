import DesignServicesIcon from "@mui/icons-material/DesignServices";
import ScheduleIcon from "@mui/icons-material/Schedule";
import Avatar from "@mui/material/Avatar";
import Box from "@mui/material/Box";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Chip from "@mui/material/Chip";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { ServiceForm } from "@/components/dashboard/ServiceForm";
import { SubmitButton } from "@/components/form/SubmitButton";
import { Notice } from "@/components/Notice";
import { EmptyState, PageTitle, SectionTitle } from "@/components/PageTitle";
import { requireProvider } from "@/lib/auth";
import { codeFromError } from "@/lib/messages";
import { upfrontAmount, type PaymentMode, type Service } from "@/lib/types";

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
  redirect("/dashboard/services?notice=saved");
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
  searchParams: Promise<{ error?: string; notice?: string }>;
}) {
  const { error, notice } = await searchParams;
  const { supabase } = await requireProvider();
  const t = await getTranslations();
  const { data: services } = await supabase
    .from("services")
    .select("*")
    .order("created_at")
    .returns<Service[]>();

  return (
    <>
      <PageTitle subtitle={t("services.subtitle")}>{t("services.title")}</PageTitle>
      <Notice code={error} />
      <Notice code={notice} ok />

      <Stack spacing={1.5} sx={{ mb: 4 }}>
        {services?.map((s) => {
          const up = upfrontAmount(s);
          return (
            <Card key={s.id} sx={{ opacity: s.is_active ? 1 : 0.6 }}>
              <CardContent sx={{ display: "flex", alignItems: "center", gap: 2, "&:last-child": { pb: 2 } }}>
                <Avatar sx={{ bgcolor: "#fdf1f5", color: "primary.main", display: { xs: "none", sm: "flex" } }}>
                  <DesignServicesIcon />
                </Avatar>
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
                    <Typography sx={{ fontWeight: 700 }} noWrap>
                      {s.name}
                    </Typography>
                    {!s.is_active && <Chip size="small" label={t("services.inactive")} />}
                  </Stack>
                  <Stack
                    direction="row"
                    spacing={1.5}
                    useFlexGap
                    sx={{ flexWrap: "wrap", color: "text.secondary", mt: 0.25 }}
                  >
                    <Stack direction="row" spacing={0.5} sx={{ alignItems: "center" }}>
                      <ScheduleIcon sx={{ fontSize: 16 }} />
                      <Typography variant="body2">{t("common.minutes", { count: s.duration_minutes })}</Typography>
                    </Stack>
                    <Typography variant="body2">{t("common.price", { amount: s.price })}</Typography>
                    <Typography variant="body2" color={up > 0 ? "primary" : undefined}>
                      {t(`paymentMode.${s.payment_mode}`)}
                      {up > 0 && ` ${t("common.price", { amount: up })}`}
                    </Typography>
                  </Stack>
                </Box>
                <form action={toggleService}>
                  <input type="hidden" name="id" value={s.id} />
                  <input type="hidden" name="is_active" value={String(!s.is_active)} />
                  <SubmitButton variant="outlined" size="small">
                    {s.is_active ? t("services.deactivate") : t("services.activate")}
                  </SubmitButton>
                </form>
              </CardContent>
            </Card>
          );
        })}
        {!services?.length && (
          <EmptyState icon={<DesignServicesIcon />} title={t("services.empty")} body={t("services.emptyHint")} />
        )}
      </Stack>

      <Card>
        <CardContent sx={{ p: { xs: 2, md: 3 } }}>
          <SectionTitle>{t("services.addTitle")}</SectionTitle>
          <ServiceForm action={createService} />
        </CardContent>
      </Card>
    </>
  );
}
