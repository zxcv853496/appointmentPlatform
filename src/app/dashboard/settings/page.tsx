import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Checkbox from "@mui/material/Checkbox";
import Divider from "@mui/material/Divider";
import FormControlLabel from "@mui/material/FormControlLabel";
import Grid from "@mui/material/Grid";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { getLocale, getTranslations } from "next-intl/server";
import { logout } from "@/app/auth/actions";
import { LocaleSwitcher } from "@/components/LocaleSwitcher";
import { Notice } from "@/components/Notice";
import { PageTitle, SectionTitle } from "@/components/PageTitle";
import type { AppLocale } from "@/i18n/config";
import { requireProvider } from "@/lib/auth";
import type { BusinessHours } from "@/lib/slots";
import { SLUG_PATTERN } from "@/lib/slug";
import { addDays, formatDateLabel, taipeiDateString } from "@/lib/time";
import { addTimeOff, deleteTimeOff, saveHours, saveProfile } from "./actions";

// Monday first, as people read a week. Numbers follow Postgres dow.
const WEEK = [
  [1, "mon"],
  [2, "tue"],
  [3, "wed"],
  [4, "thu"],
  [5, "fri"],
  [6, "sat"],
  [0, "sun"],
] as const;

type TimeOff = { id: string; starts_at: string; ends_at: string; note: string | null };

function timeOffLabel(t: TimeOff, locale: AppLocale) {
  const from = taipeiDateString(new Date(t.starts_at));
  const to = addDays(taipeiDateString(new Date(t.ends_at)), -1);
  return from === to
    ? formatDateLabel(from, locale)
    : `${formatDateLabel(from, locale)} – ${formatDateLabel(to, locale)}`;
}

export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; notice?: string }>;
}) {
  const { error, notice } = await searchParams;
  const { supabase, provider } = await requireProvider();
  const t = await getTranslations();
  const locale = await getLocale();
  const [{ data: hours }, { data: timeOff }] = await Promise.all([
    supabase.from("business_hours").select("weekday, start_time, end_time").returns<BusinessHours[]>(),
    supabase
      .from("time_off")
      .select("id, starts_at, ends_at, note")
      .gte("ends_at", new Date().toISOString())
      .order("starts_at")
      .returns<TimeOff[]>(),
  ]);
  const byDay = new Map(hours?.map((h) => [h.weekday, h]));

  return (
    <>
      <PageTitle>{t("settings.title")}</PageTitle>
      <Notice code={error} />
      <Notice code={notice} ok />

      <Stack spacing={3}>
        {/* Profile, rules and bank account */}
        <Card>
          <CardContent sx={{ p: { xs: 2, md: 3 } }}>
            <Box component="form" action={saveProfile}>
              <SectionTitle>{t("settings.profileTitle")}</SectionTitle>
              <Grid container spacing={2}>
                <Grid size={{ xs: 12, md: 6 }}>
                  <TextField
                    name="display_name"
                    label={t("settings.displayName")}
                    defaultValue={provider.display_name}
                    required
                    slotProps={{ htmlInput: { maxLength: 50 } }}
                  />
                </Grid>
                <Grid size={{ xs: 12, md: 6 }}>
                  <TextField
                    name="slug"
                    label={t("settings.slug")}
                    defaultValue={provider.slug}
                    required
                    helperText={t("onboarding.slugHelp")}
                    slotProps={{ htmlInput: { pattern: SLUG_PATTERN } }}
                  />
                </Grid>
              </Grid>

              <Divider sx={{ my: 3 }} />
              <SectionTitle>{t("settings.rulesTitle")}</SectionTitle>
              <Grid container spacing={2}>
                <Grid size={{ xs: 12, md: 4 }}>
                  <TextField
                    name="buffer_minutes"
                    type="number"
                    label={t("settings.buffer")}
                    defaultValue={provider.buffer_minutes}
                    slotProps={{ htmlInput: { min: 0, max: 240, step: 5 } }}
                  />
                </Grid>
                <Grid size={{ xs: 12, md: 4 }}>
                  <TextField
                    name="payment_deadline_hours"
                    type="number"
                    label={t("settings.paymentDeadline")}
                    defaultValue={provider.payment_deadline_hours}
                    slotProps={{ htmlInput: { min: 1, max: 168 } }}
                  />
                </Grid>
                <Grid size={{ xs: 12, md: 4 }}>
                  <TextField
                    name="cancel_deadline_hours"
                    type="number"
                    label={t("settings.cancelDeadline")}
                    defaultValue={provider.cancel_deadline_hours}
                    slotProps={{ htmlInput: { min: 0, max: 336 } }}
                  />
                </Grid>
              </Grid>

              <Divider sx={{ my: 3 }} />
              <SectionTitle>{t("settings.bankTitle")}</SectionTitle>
              <Typography variant="body2" color="text.secondary" sx={{ mt: -1, mb: 2 }}>
                {t("settings.bankHelp")}
              </Typography>
              <Grid container spacing={2}>
                <Grid size={{ xs: 12, md: 4 }}>
                  <TextField
                    name="bank_name"
                    label={t("settings.bankName")}
                    placeholder={t("settings.bankNamePlaceholder")}
                    defaultValue={provider.bank_name ?? ""}
                    slotProps={{ htmlInput: { maxLength: 50 } }}
                  />
                </Grid>
                <Grid size={{ xs: 12, md: 4 }}>
                  <TextField
                    name="bank_account"
                    label={t("settings.bankAccount")}
                    defaultValue={provider.bank_account ?? ""}
                    slotProps={{ htmlInput: { maxLength: 30, inputMode: "numeric" } }}
                  />
                </Grid>
                <Grid size={{ xs: 12, md: 4 }}>
                  <TextField
                    name="account_holder"
                    label={t("settings.accountHolder")}
                    defaultValue={provider.account_holder ?? ""}
                    slotProps={{ htmlInput: { maxLength: 50 } }}
                  />
                </Grid>
              </Grid>
              <Button type="submit" variant="contained" sx={{ mt: 3 }}>
                {t("common.save")}
              </Button>
            </Box>
          </CardContent>
        </Card>

        {/* Business hours */}
        <Card>
          <CardContent sx={{ p: { xs: 2, md: 3 } }}>
            <SectionTitle>{t("settings.hoursTitle")}</SectionTitle>
            <Stack component="form" action={saveHours} spacing={1.5}>
              {WEEK.map(([d, key]) => {
                const h = byDay.get(d);
                return (
                  <Stack key={d} direction="row" spacing={1.5} sx={{ alignItems: "center" }}>
                    <FormControlLabel
                      control={<Checkbox name={`open_${d}`} defaultChecked={!!h} />}
                      label={t(`settings.weekdays.${key}`)}
                      sx={{ width: { xs: 88, sm: 110 }, mr: 0 }}
                    />
                    <TextField
                      type="time"
                      name={`start_${d}`}
                      defaultValue={h?.start_time.slice(0, 5) ?? "10:00"}
                      sx={{ maxWidth: 140 }}
                      slotProps={{ htmlInput: { "aria-label": `${t(`settings.weekdays.${key}`)} start` } }}
                    />
                    <Typography color="text.secondary">–</Typography>
                    <TextField
                      type="time"
                      name={`end_${d}`}
                      defaultValue={h?.end_time.slice(0, 5) ?? "19:00"}
                      sx={{ maxWidth: 140 }}
                      slotProps={{ htmlInput: { "aria-label": `${t(`settings.weekdays.${key}`)} end` } }}
                    />
                  </Stack>
                );
              })}
              <Typography variant="body2" color="text.secondary">
                {t("settings.hoursHelp")}
              </Typography>
              <Box>
                <Button type="submit" variant="contained">
                  {t("settings.saveHours")}
                </Button>
              </Box>
            </Stack>
          </CardContent>
        </Card>

        {/* Time off */}
        <Card>
          <CardContent sx={{ p: { xs: 2, md: 3 } }}>
            <SectionTitle>{t("settings.timeOffTitle")}</SectionTitle>
            <Stack spacing={1} sx={{ mb: 3 }}>
              {timeOff?.map((item) => (
                <Stack
                  key={item.id}
                  direction="row"
                  spacing={2}
                  sx={{ alignItems: "center", p: 1.5, borderRadius: 2, bgcolor: "background.default" }}
                >
                  <Typography sx={{ flex: 1 }}>
                    {timeOffLabel(item, locale)}
                    {item.note && (
                      <Typography component="span" color="text.secondary">
                        {" "}
                        · {item.note}
                      </Typography>
                    )}
                  </Typography>
                  <form action={deleteTimeOff}>
                    <input type="hidden" name="id" value={item.id} />
                    <Button type="submit" size="small" color="error">
                      {t("common.delete")}
                    </Button>
                  </form>
                </Stack>
              ))}
              {!timeOff?.length && (
                <Typography variant="body2" color="text.secondary">
                  {t("settings.timeOffEmpty")}
                </Typography>
              )}
            </Stack>
            <Box component="form" action={addTimeOff}>
              <Grid container spacing={2}>
                <Grid size={{ xs: 6, md: 3 }}>
                  <TextField
                    type="date"
                    name="from"
                    label={t("settings.from")}
                    required
                    slotProps={{ inputLabel: { shrink: true } }}
                  />
                </Grid>
                <Grid size={{ xs: 6, md: 3 }}>
                  <TextField type="date" name="to" label={t("settings.to")} slotProps={{ inputLabel: { shrink: true } }} />
                </Grid>
                <Grid size={{ xs: 12, md: 4 }}>
                  <TextField
                    name="note"
                    label={t("settings.note")}
                    placeholder={t("settings.notePlaceholder")}
                    slotProps={{ htmlInput: { maxLength: 100 } }}
                  />
                </Grid>
                <Grid size={{ xs: 12, md: 2 }}>
                  <Button type="submit" variant="outlined" fullWidth sx={{ height: 40 }}>
                    {t("settings.addTimeOff")}
                  </Button>
                </Grid>
              </Grid>
            </Box>
          </CardContent>
        </Card>

        {/* Mobile only: language and logout live in the drawer on desktop. */}
        <Card sx={{ display: { md: "none" } }}>
          <CardContent>
            <Stack spacing={2}>
              <LocaleSwitcher fullWidth />
              <form action={logout}>
                <Button type="submit" fullWidth variant="outlined" color="inherit">
                  {t("common.logout")}
                </Button>
              </form>
            </Stack>
          </CardContent>
        </Card>
      </Stack>
    </>
  );
}
