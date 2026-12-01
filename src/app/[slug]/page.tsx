import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardActionArea from "@mui/material/CardActionArea";
import CardContent from "@mui/material/CardContent";
import Chip from "@mui/material/Chip";
import Container from "@mui/material/Container";
import MuiLink from "@mui/material/Link";
import Stack from "@mui/material/Stack";
import Step from "@mui/material/Step";
import StepLabel from "@mui/material/StepLabel";
import Stepper from "@mui/material/Stepper";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { Notice } from "@/components/Notice";
import { SectionTitle } from "@/components/PageTitle";
import { SiteHeader } from "@/components/SiteHeader";
import { computeSlots, type BusinessHours, type Range } from "@/lib/slots";
import { createClient } from "@/lib/supabase/server";
import { addDays, formatDateLabel, formatDateTime, formatTime, taipeiDateString } from "@/lib/time";
import { upfrontAmount, type Service } from "@/lib/types";
import { createBooking } from "./actions";

const DAYS_AHEAD = 30;
const STEP_KEYS = ["service", "date", "time", "details"] as const;

type BookingPage = {
  provider: { display_name: string; slug: string; buffer_minutes: number; show_branding: boolean; accepting: boolean };
  services: Service[];
  business_hours: BusinessHours[];
  time_off: Range[];
  busy: Range[];
};

export const dynamic = "force-dynamic";

export default async function PublicBookingPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ service?: string; date?: string; time?: string; error?: string }>;
}) {
  const { slug } = await params;
  const sp = await searchParams;
  const supabase = await createClient();
  const { data } = await supabase.rpc("get_booking_page", { p_slug: slug, p_days: DAYS_AHEAD });
  const page = data as BookingPage | null;
  if (!page) notFound();

  const t = await getTranslations();
  const locale = await getLocale();
  const { provider, services } = page;
  const service = services.find((s) => s.id === sp.service);
  const now = new Date();
  const today = taipeiDateString(now);
  const dates = Array.from({ length: DAYS_AHEAD }, (_, i) => addDays(today, i));
  const date = sp.date && dates.includes(sp.date) ? sp.date : undefined;

  const slotsFor = (d: string) =>
    service
      ? computeSlots({
          date: d,
          durationMinutes: service.duration_minutes,
          bufferMinutes: provider.buffer_minutes,
          hours: page.business_hours,
          timeOff: page.time_off,
          busy: page.busy,
          now,
        })
      : [];
  const openDates = service ? dates.filter((d) => slotsFor(d).length > 0) : [];
  const slots = date ? slotsFor(date) : [];
  const chosen = slots.find((s) => s.toISOString() === sp.time);
  const activeStep = !service ? 0 : !date ? 1 : !chosen ? 2 : 3;

  const href = (q: Record<string, string | undefined>) =>
    `/${provider.slug}?${new URLSearchParams(Object.entries(q).filter((e): e is [string, string] => !!e[1]))}`;

  const payLabel = (s: Service) =>
    s.payment_mode === "deposit"
      ? t("booking.deposit", { amount: upfrontAmount(s) })
      : s.payment_mode === "full"
        ? t("booking.full", { amount: upfrontAmount(s) })
        : null;

  return (
    <>
      <SiteHeader />
      <Container component="main" maxWidth="sm" sx={{ py: { xs: 3, sm: 5 } }}>
        <Typography variant="h2" component="h1" sx={{ mb: 3 }}>
          {provider.display_name}
        </Typography>
        <Notice code={sp.error} />

        {!provider.accepting ? (
          <Alert severity="info">{t("booking.paused")}</Alert>
        ) : (
          <Stack spacing={4}>
            <Stepper activeStep={activeStep} alternativeLabel>
              {STEP_KEYS.map((key) => (
                <Step key={key}>
                  <StepLabel>{t(`booking.steps.${key}`)}</StepLabel>
                </Step>
              ))}
            </Stepper>

            <Box>
              <SectionTitle>1. {t("booking.steps.service")}</SectionTitle>
              {services.length === 0 && <Typography color="text.secondary">{t("booking.noServices")}</Typography>}
              <Stack spacing={1.5}>
                {services.map((s) => {
                  const selected = s.id === service?.id;
                  return (
                    <Card
                      key={s.id}
                      sx={{
                        borderColor: selected ? "primary.main" : undefined,
                        borderWidth: selected ? 2 : 1,
                        bgcolor: selected ? "#fdf1f5" : undefined,
                      }}
                    >
                      <CardActionArea component={Link} href={href({ service: s.id })} scroll={false}>
                        <CardContent>
                          <Typography sx={{ fontWeight: 700 }}>{s.name}</Typography>
                          <Typography variant="body2" color="text.secondary">
                            {t("common.minutes", { count: s.duration_minutes })} ·{" "}
                            {t("common.price", { amount: s.price })}
                            {payLabel(s) && ` · ${payLabel(s)}`}
                          </Typography>
                        </CardContent>
                      </CardActionArea>
                    </Card>
                  );
                })}
              </Stack>
            </Box>

            {service && (
              <Box>
                <SectionTitle>2. {t("booking.steps.date")}</SectionTitle>
                {openDates.length === 0 ? (
                  <Typography color="text.secondary">{t("booking.noDates", { days: DAYS_AHEAD })}</Typography>
                ) : (
                  <Stack direction="row" useFlexGap spacing={1} sx={{ flexWrap: "wrap" }}>
                    {openDates.map((d) => (
                      <Chip
                        key={d}
                        component={Link}
                        href={href({ service: service.id, date: d })}
                        scroll={false}
                        clickable
                        label={formatDateLabel(d, locale)}
                        color={d === date ? "primary" : "default"}
                        variant={d === date ? "filled" : "outlined"}
                      />
                    ))}
                  </Stack>
                )}
              </Box>
            )}

            {service && date && (
              <Box>
                <SectionTitle>3. {t("booking.steps.time")}</SectionTitle>
                <Stack direction="row" useFlexGap spacing={1} sx={{ flexWrap: "wrap" }}>
                  {slots.map((s) => {
                    const selected = s.getTime() === chosen?.getTime();
                    return (
                      <Chip
                        key={s.toISOString()}
                        component={Link}
                        href={href({ service: service.id, date, time: s.toISOString() })}
                        scroll={false}
                        clickable
                        label={formatTime(s)}
                        color={selected ? "primary" : "default"}
                        variant={selected ? "filled" : "outlined"}
                        sx={{ minWidth: 72 }}
                      />
                    );
                  })}
                </Stack>
              </Box>
            )}

            {service && chosen && (
              <Box>
                <SectionTitle>4. {t("booking.steps.details")}</SectionTitle>
                <Card>
                  <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
                    <Alert severity="info" icon={false} sx={{ mb: 2.5 }}>
                      <strong>{service.name}</strong> · {formatDateTime(chosen, locale)}
                      {payLabel(service) && ` · ${payLabel(service)}`}
                    </Alert>
                    <Stack component="form" action={createBooking} spacing={2}>
                      <input type="hidden" name="slug" value={provider.slug} />
                      <input type="hidden" name="service_id" value={service.id} />
                      <input type="hidden" name="starts_at" value={chosen.toISOString()} />
                      <input type="hidden" name="date" value={date} />
                      <TextField
                        name="name"
                        label={t("booking.name")}
                        required
                        autoComplete="name"
                        slotProps={{ htmlInput: { maxLength: 50 } }}
                      />
                      <TextField
                        name="phone"
                        label={t("booking.phone")}
                        required
                        autoComplete="tel"
                        helperText={t("booking.phoneHelp")}
                        placeholder="0912345678"
                        slotProps={{
                          htmlInput: { inputMode: "tel", pattern: "09[0-9]{8}", title: t("booking.phoneHelp") },
                        }}
                      />
                      <TextField
                        name="email"
                        type="email"
                        label={t("booking.email")}
                        required
                        autoComplete="email"
                        helperText={t("booking.emailHelp")}
                      />
                      <Button type="submit" variant="contained" size="large">
                        {t("booking.submit")}
                      </Button>
                    </Stack>
                  </CardContent>
                </Card>
              </Box>
            )}
          </Stack>
        )}

        {provider.show_branding && (
          <Typography variant="body2" color="text.secondary" sx={{ textAlign: "center", mt: 6 }}>
            <MuiLink component={Link} href="/" color="inherit">
              {t("brand.poweredBy", { name: t("brand.name") })}
            </MuiLink>
          </Typography>
        )}
      </Container>
    </>
  );
}
