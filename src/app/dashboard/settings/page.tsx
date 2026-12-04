import AccountBalanceIcon from "@mui/icons-material/AccountBalance";
import BeachAccessIcon from "@mui/icons-material/BeachAccess";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import OpenInNewIcon from "@mui/icons-material/OpenInNew";
import PhotoLibraryOutlinedIcon from "@mui/icons-material/PhotoLibraryOutlined";
import RuleIcon from "@mui/icons-material/Rule";
import ScheduleIcon from "@mui/icons-material/Schedule";
import SettingsIcon from "@mui/icons-material/Settings";
import StorefrontIcon from "@mui/icons-material/Storefront";
import Accordion from "@mui/material/Accordion";
import Avatar from "@mui/material/Avatar";
import Button from "@mui/material/Button";
import AccordionDetails from "@mui/material/AccordionDetails";
import AccordionSummary from "@mui/material/AccordionSummary";
import Box from "@mui/material/Box";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Checkbox from "@mui/material/Checkbox";
import Divider from "@mui/material/Divider";
import FormControlLabel from "@mui/material/FormControlLabel";
import Grid from "@mui/material/Grid";
import InputAdornment from "@mui/material/InputAdornment";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { getLocale, getTranslations } from "next-intl/server";
import { LineConnectCard } from "@/components/dashboard/LineConnectCard";
import { ProviderMediaControl } from "@/components/media/ProviderMediaControl";
import { TimeOffForm } from "@/components/dashboard/TimeOffForm";
import { SubmitButton } from "@/components/form/SubmitButton";
import { FormTextField, ValidatedForm } from "@/components/form/ValidatedForm";
import { PageTitle, SectionTitle } from "@/components/PageTitle";
import type { AppLocale } from "@/i18n/config";
import { requireProvider } from "@/lib/auth";
import { addFriendUrl, lineConfigured } from "@/lib/line";
import { mediaUrl } from "@/lib/media";
import { lineUserIdOf } from "@/lib/oauth";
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

function timeOffLabel(item: TimeOff, locale: AppLocale) {
  const from = taipeiDateString(new Date(item.starts_at));
  const to = addDays(taipeiDateString(new Date(item.ends_at)), -1);
  return from === to
    ? formatDateLabel(from, locale)
    : `${formatDateLabel(from, locale)} – ${formatDateLabel(to, locale)}`;
}

function Heading({ icon, title, subtitle }: { icon: React.ReactNode; title: string; subtitle?: string }) {
  return (
    <SectionTitle icon={icon} subtitle={subtitle}>
      {title}
    </SectionTitle>
  );
}

export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  const { supabase, provider } = await requireProvider();
  const t = await getTranslations();
  const locale = await getLocale();
  const [{ data: userData }, { data: hours }, { data: timeOff }] = await Promise.all([
    supabase.auth.getUser(),
    supabase.from("business_hours").select("weekday, start_time, end_time").returns<BusinessHours[]>(),
    supabase
      .from("time_off")
      .select("id, starts_at, ends_at, note")
      .gte("ends_at", new Date().toISOString())
      .order("starts_at")
      .returns<TimeOff[]>(),
  ]);
  // New providers get Mon–Sun 10:00–19:00 from the database, so an empty map means every day was closed.
  const byDay = new Map(hours?.map((h) => [h.weekday, h]));
  const host = (process.env.NEXT_PUBLIC_SITE_URL ?? "").replace(/^https?:\/\//, "");
  const user = userData.user;
  const lineLoginId = lineUserIdOf(user);

  return (
    <>
      <PageTitle icon={<SettingsIcon />} subtitle={t("settings.subtitle")}>{t("settings.title")}</PageTitle>

      <Stack spacing={3}>
        {/* Booking page look: avatar and cover photo (also editable on the booking page itself) */}
        <Card>
          <CardContent sx={{ p: { xs: 2, md: 3 } }}>
            <Heading icon={<PhotoLibraryOutlinedIcon />} title={t("media.settingsTitle")} subtitle={t("media.settingsHelp")} />
            <Stack direction={{ xs: "column", sm: "row" }} spacing={3}>
              <Stack spacing={1.5} sx={{ alignItems: "center" }}>
                <Typography variant="body2" sx={{ fontWeight: 600, alignSelf: "flex-start" }}>
                  {t("media.avatar")}
                </Typography>
                <Avatar
                  src={provider.avatar_path ? mediaUrl(provider.avatar_path) : undefined}
                  alt=""
                  sx={{
                    width: 88,
                    height: 88,
                    fontSize: "2.2rem",
                    fontWeight: 800,
                    color: "#fff",
                    background: "linear-gradient(135deg, #e0799b 0%, #a8325a 100%)",
                  }}
                >
                  {provider.display_name.slice(0, 1)}
                </Avatar>
                <ProviderMediaControl kind="avatar" hasImage={!!provider.avatar_path} look="button" />
              </Stack>
              <Stack spacing={1.5} sx={{ flex: 1, minWidth: 0 }}>
                <Typography variant="body2" sx={{ fontWeight: 600 }}>
                  {t("media.coverPhoto")}
                </Typography>
                <Box
                  sx={{
                    aspectRatio: "3 / 1",
                    borderRadius: 2,
                    border: 1,
                    borderColor: "divider",
                    background: provider.cover_path
                      ? `url("${mediaUrl(provider.cover_path)}") center / cover no-repeat`
                      : "linear-gradient(180deg, #f8e9ef 0%, #fbf7f5 100%)",
                  }}
                />
                <Box>
                  <ProviderMediaControl kind="cover" hasImage={!!provider.cover_path} look="button" />
                </Box>
              </Stack>
            </Stack>
            <Button
              href={`/${provider.slug}`}
              target="_blank"
              size="small"
              endIcon={<OpenInNewIcon />}
              sx={{ mt: 2 }}
            >
              {t("media.viewPage")}
            </Button>
          </CardContent>
        </Card>

        {/* Profile, rules and bank account */}
        <Card>
          <CardContent sx={{ p: { xs: 2, md: 3 } }}>
            <ValidatedForm
              action={saveProfile}
              initialErrors={error === "slug_taken" ? { slug: { key: "slugTaken" } } : {}}
              confirmChange={{
                field: "slug",
                initial: provider.slug,
                copy: {
                  title: t("settings.slugConfirm.title"),
                  body: t("settings.slugConfirm.body", { url: `${host}/${provider.slug}` }),
                  confirmLabel: t("settings.slugConfirm.button"),
                  danger: false,
                },
              }}
            >
              <Heading icon={<StorefrontIcon />} title={t("settings.profileTitle")} />
              <Grid container spacing={2}>
                <Grid size={{ xs: 12, md: 6 }}>
                  <FormTextField
                    name="display_name"
                    label={t("settings.displayName")}
                    defaultValue={provider.display_name}
                    required
                    helperText={t("settings.displayNameHelp")}
                    slotProps={{ htmlInput: { maxLength: 50 } }}
                  />
                </Grid>
                <Grid size={{ xs: 12, md: 6 }}>
                  <FormTextField
                    name="slug"
                    label={t("settings.slug")}
                    defaultValue={provider.slug}
                    helperText={t("settings.slugHelp")}
                    patternMessage="slug"
                    slotProps={{
                      htmlInput: { pattern: SLUG_PATTERN, maxLength: 32 },
                      input: { startAdornment: <InputAdornment position="start">{host}/</InputAdornment> },
                    }}
                  />
                </Grid>
              </Grid>

              <Divider sx={{ my: 3 }} />
              <Heading icon={<AccountBalanceIcon />} title={t("settings.bankTitle")} subtitle={t("settings.bankHelp")} />
              <Grid container spacing={2}>
                <Grid size={{ xs: 12, md: 4 }}>
                  <FormTextField
                    name="bank_name"
                    label={t("settings.bankName")}
                    placeholder={t("settings.bankNamePlaceholder")}
                    defaultValue={provider.bank_name ?? ""}
                    slotProps={{ htmlInput: { maxLength: 50 } }}
                  />
                </Grid>
                <Grid size={{ xs: 12, md: 4 }}>
                  <FormTextField
                    name="bank_account"
                    label={t("settings.bankAccount")}
                    defaultValue={provider.bank_account ?? ""}
                    helperText={t("settings.bankAccountHelp")}
                    patternMessage="bankAccount"
                    slotProps={{ htmlInput: { maxLength: 30, inputMode: "numeric", pattern: "[0-9\\-]{6,30}" } }}
                  />
                </Grid>
                <Grid size={{ xs: 12, md: 4 }}>
                  <FormTextField
                    name="account_holder"
                    label={t("settings.accountHolder")}
                    defaultValue={provider.account_holder ?? ""}
                    slotProps={{ htmlInput: { maxLength: 50 } }}
                  />
                </Grid>
              </Grid>

              {/* Advanced rules: sensible defaults, collapsed so new providers are not overwhelmed.
                  Kept mounted while collapsed so the values are still submitted. */}
              <Accordion
                disableGutters
                elevation={0}
                sx={{ mt: 3, border: 1, borderColor: "divider", borderRadius: 2, "&::before": { display: "none" } }}
              >
                <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                  <Stack direction="row" spacing={1.5} sx={{ alignItems: "center" }}>
                    <RuleIcon color="primary" />
                    <Box>
                      <Typography sx={{ fontWeight: 700 }}>{t("settings.advancedTitle")}</Typography>
                      <Typography variant="body2" color="text.secondary">
                        {t("settings.advancedHelp")}
                      </Typography>
                    </Box>
                  </Stack>
                </AccordionSummary>
                <AccordionDetails sx={{ pt: 1 }}>
              <Grid container spacing={2}>
                <Grid size={{ xs: 12, md: 6 }}>
                  <FormTextField
                    name="buffer_minutes"
                    type="number"
                    label={t("settings.buffer")}
                    defaultValue={provider.buffer_minutes}
                    required
                    helperText={t("settings.bufferHelp")}
                    slotProps={{
                      htmlInput: { min: 0, max: 240, step: 5 },
                      input: { endAdornment: <InputAdornment position="end">{t("services.minutesUnit")}</InputAdornment> },
                    }}
                  />
                </Grid>
                <Grid size={{ xs: 12, md: 6 }}>
                  <FormTextField
                    name="payment_deadline_hours"
                    type="number"
                    label={t("settings.paymentDeadline")}
                    defaultValue={provider.payment_deadline_hours}
                    required
                    helperText={t("settings.paymentDeadlineHelp")}
                    slotProps={{
                      htmlInput: { min: 1, max: 168 },
                      input: { endAdornment: <InputAdornment position="end">{t("settings.hoursUnit")}</InputAdornment> },
                    }}
                  />
                </Grid>
                <Grid size={{ xs: 12, md: 6 }}>
                  <FormTextField
                    name="cancel_deadline_hours"
                    type="number"
                    label={t("settings.cancelDeadline")}
                    defaultValue={provider.cancel_deadline_hours}
                    required
                    helperText={t("settings.cancelDeadlineHelp")}
                    slotProps={{
                      htmlInput: { min: 0, max: 336 },
                      input: { endAdornment: <InputAdornment position="end">{t("settings.hoursUnit")}</InputAdornment> },
                    }}
                  />
                </Grid>
                <Grid size={{ xs: 12, md: 6 }}>
                  <FormTextField
                    name="booking_window_days"
                    type="number"
                    label={t("settings.bookingWindow")}
                    defaultValue={provider.booking_window_days ?? 90}
                    required
                    helperText={t("settings.bookingWindowHelp")}
                    slotProps={{
                      htmlInput: { min: 7, max: 365 },
                      input: { endAdornment: <InputAdornment position="end">{t("settings.daysUnit")}</InputAdornment> },
                    }}
                  />
                </Grid>
                <Grid size={{ xs: 12, md: 6 }}>
                  <FormTextField
                    name="min_notice_hours"
                    type="number"
                    label={t("settings.minNotice")}
                    defaultValue={provider.min_notice_hours ?? 2}
                    required
                    helperText={t("settings.minNoticeHelp")}
                    slotProps={{
                      htmlInput: { min: 0, max: 72 },
                      input: { endAdornment: <InputAdornment position="end">{t("settings.hoursUnit")}</InputAdornment> },
                    }}
                  />
                </Grid>
              </Grid>
                </AccordionDetails>
              </Accordion>
              <SubmitButton variant="contained" sx={{ mt: 3 }}>
                {t("common.save")}
              </SubmitButton>
            </ValidatedForm>
          </CardContent>
        </Card>

        {/* LINE notifications */}
        <LineConnectCard
          configured={lineConfigured()}
          linked={!!provider.line_user_id}
          autoLinked={!!lineLoginId && provider.line_user_id === lineLoginId}
          hasLineLogin={!!lineLoginId}
          addFriendUrl={addFriendUrl()}
        />

        {/* Business hours */}
        <Card>
          <CardContent sx={{ p: { xs: 2, md: 3 } }}>
            <Heading icon={<ScheduleIcon />} title={t("settings.hoursTitle")} subtitle={t("settings.hoursHelp")} />
            <ValidatedForm action={saveHours} checks={["hours"]}>
              <Stack spacing={1.5}>
                {WEEK.map(([d, key]) => {
                  const h = byDay.get(d);
                  const day = t(`settings.weekdays.${key}`);
                  return (
                    <Stack key={d} direction="row" spacing={1.5} sx={{ alignItems: "flex-start" }}>
                      <FormControlLabel
                        control={<Checkbox name={`open_${d}`} defaultChecked={!!h} />}
                        label={day}
                        sx={{ width: { xs: 84, sm: 110 }, mr: 0, mt: -0.25 }}
                      />
                      <FormTextField
                        type="time"
                        name={`start_${d}`}
                        defaultValue={h?.start_time.slice(0, 5) ?? "10:00"}
                        sx={{ maxWidth: 150 }}
                        slotProps={{ htmlInput: { "aria-label": `${day} ${t("settings.open")}`, step: 300 } }}
                      />
                      <Typography color="text.secondary" sx={{ pt: 1 }}>
                        –
                      </Typography>
                      <FormTextField
                        type="time"
                        name={`end_${d}`}
                        defaultValue={h?.end_time.slice(0, 5) ?? "19:00"}
                        sx={{ maxWidth: 150 }}
                        slotProps={{ htmlInput: { "aria-label": `${day} ${t("settings.close")}`, step: 300 } }}
                      />
                    </Stack>
                  );
                })}
                <Box>
                  <SubmitButton variant="contained">{t("settings.saveHours")}</SubmitButton>
                </Box>
              </Stack>
            </ValidatedForm>
          </CardContent>
        </Card>

        {/* Time off */}
        <Card>
          <CardContent sx={{ p: { xs: 2, md: 3 } }}>
            <Heading icon={<BeachAccessIcon />} title={t("settings.timeOffTitle")} subtitle={t("settings.timeOffHelp")} />
            <Stack spacing={1} sx={{ mb: 3 }}>
              {timeOff?.map((item) => (
                <Stack
                  key={item.id}
                  direction="row"
                  spacing={2}
                  sx={{ alignItems: "center", p: 1.5, borderRadius: 2, bgcolor: "background.default", border: 1, borderColor: "divider" }}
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
                    <SubmitButton size="small" color="error">
                      {t("common.delete")}
                    </SubmitButton>
                  </form>
                </Stack>
              ))}
              {!timeOff?.length && (
                <Typography variant="body2" color="text.secondary">
                  {t("settings.timeOffEmpty")}
                </Typography>
              )}
            </Stack>
            <TimeOffForm action={addTimeOff} />
          </CardContent>
        </Card>
      </Stack>
    </>
  );
}
