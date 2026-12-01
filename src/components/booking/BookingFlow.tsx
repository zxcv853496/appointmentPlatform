"use client";

import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import RadioButtonUncheckedIcon from "@mui/icons-material/RadioButtonUnchecked";
import ScheduleIcon from "@mui/icons-material/Schedule";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardActionArea from "@mui/material/CardActionArea";
import CardContent from "@mui/material/CardContent";
import Divider from "@mui/material/Divider";
import Grid from "@mui/material/Grid";
import LinearProgress from "@mui/material/LinearProgress";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { DateCalendar } from "@mui/x-date-pickers/DateCalendar";
import dayjs, { type Dayjs } from "dayjs";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useTransition } from "react";
import { FormTextField, ValidatedForm } from "@/components/form/ValidatedForm";
import { SubmitButton } from "@/components/form/SubmitButton";
import { formatDateLabel, formatTime } from "@/lib/time";
import { upfrontAmount, type Service } from "@/lib/types";

type Props = {
  slug: string;
  services: Service[];
  serviceId?: string;
  date?: string;
  time?: string;
  /** Dates (YYYY-MM-DD, Taipei) that still have at least one slot for the chosen service. */
  openDates: string[];
  /** ISO start times for the chosen date. */
  slots: string[];
  firstDate: string;
  lastDate: string;
  daysAhead: number;
  action: (formData: FormData) => Promise<void>;
};

const PERIODS = [
  { key: "morning", from: 0, to: 12 },
  { key: "afternoon", from: 12, to: 18 },
  { key: "evening", from: 18, to: 24 },
] as const;

function StepHeading({ n, title, done }: { n: number; title: string; done: boolean }) {
  return (
    <Stack direction="row" spacing={1.25} sx={{ alignItems: "center", mb: 2 }}>
      <Box
        sx={{
          width: 28,
          height: 28,
          borderRadius: "50%",
          display: "grid",
          placeItems: "center",
          fontWeight: 700,
          fontSize: "0.9rem",
          bgcolor: done ? "primary.main" : "#f3e7e2",
          color: done ? "primary.contrastText" : "text.secondary",
        }}
      >
        {n}
      </Box>
      <Typography variant="h4" component="h2">
        {title}
      </Typography>
    </Stack>
  );
}

export function BookingFlow(props: Props) {
  const { slug, services, serviceId, date, time, openDates, slots, action } = props;
  const t = useTranslations();
  const locale = useLocale();
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  const service = services.find((s) => s.id === serviceId);
  const chosen = slots.find((s) => s === time);
  const openSet = new Set(openDates);

  const go = (q: Record<string, string | undefined>) => {
    const params = new URLSearchParams(Object.entries(q).filter((e): e is [string, string] => !!e[1]));
    startTransition(() => router.push(`/${slug}?${params}`, { scroll: false }));
  };

  // After each choice, bring the next step into view (mainly for phones).
  const dateRef = useRef<HTMLDivElement>(null);
  const timeRef = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLDivElement>(null);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const target = chosen ? formRef : date ? timeRef : service ? dateRef : null;
    target?.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [service, date, chosen]);

  const amount = service ? upfrontAmount(service) : 0;

  return (
    <Box sx={{ position: "relative" }}>
      {pending && <LinearProgress sx={{ position: "fixed", top: 0, left: 0, right: 0, zIndex: 2000 }} />}

      <Grid container spacing={{ xs: 4, md: 5 }} sx={{ opacity: pending ? 0.6 : 1, transition: "opacity .2s" }}>
        <Grid size={{ xs: 12, md: 7 }}>
          <Stack spacing={5}>
            {/* 1. Service */}
            <Box>
              <StepHeading n={1} title={t("booking.steps.service")} done={!!service} />
              {services.length === 0 && <Typography color="text.secondary">{t("booking.noServices")}</Typography>}
              <Stack spacing={1.5}>
                {services.map((s) => {
                  const selected = s.id === service?.id;
                  const up = upfrontAmount(s);
                  return (
                    <Card
                      key={s.id}
                      sx={{
                        borderColor: selected ? "primary.main" : undefined,
                        borderWidth: selected ? 2 : 1,
                        bgcolor: selected ? "#fdf1f5" : undefined,
                        transition: "border-color .15s, background-color .15s",
                      }}
                    >
                      <CardActionArea onClick={() => go({ service: s.id })} aria-pressed={selected}>
                        <CardContent sx={{ display: "flex", gap: 1.5, alignItems: "flex-start" }}>
                          {selected ? (
                            <CheckCircleIcon color="primary" sx={{ mt: 0.25 }} />
                          ) : (
                            <RadioButtonUncheckedIcon sx={{ mt: 0.25, color: "text.disabled" }} />
                          )}
                          <Box sx={{ flex: 1 }}>
                            <Stack direction="row" sx={{ justifyContent: "space-between", gap: 1 }}>
                              <Typography sx={{ fontWeight: 700 }}>{s.name}</Typography>
                              <Typography sx={{ fontWeight: 700, whiteSpace: "nowrap" }}>
                                {t("common.price", { amount: s.price })}
                              </Typography>
                            </Stack>
                            <Stack direction="row" spacing={1.5} sx={{ mt: 0.5, color: "text.secondary" }}>
                              <Stack direction="row" spacing={0.5} sx={{ alignItems: "center" }}>
                                <ScheduleIcon sx={{ fontSize: 16 }} />
                                <Typography variant="body2">
                                  {t("common.minutes", { count: s.duration_minutes })}
                                </Typography>
                              </Stack>
                              {up > 0 && (
                                <Typography variant="body2" color="primary">
                                  {s.payment_mode === "deposit"
                                    ? t("booking.deposit", { amount: up })
                                    : t("booking.full", { amount: up })}
                                </Typography>
                              )}
                            </Stack>
                          </Box>
                        </CardContent>
                      </CardActionArea>
                    </Card>
                  );
                })}
              </Stack>
            </Box>

            {/* 2. Date */}
            {service && (
              <Box ref={dateRef} sx={{ scrollMarginTop: 80 }}>
                <StepHeading n={2} title={t("booking.steps.date")} done={!!date} />
                {openDates.length === 0 ? (
                  <Typography color="text.secondary">{t("booking.noDates", { days: props.daysAhead })}</Typography>
                ) : (
                  <Card>
                    <DateCalendar
                      value={date ? dayjs(date) : null}
                      onChange={(value: Dayjs | null) =>
                        value && go({ service: service.id, date: value.format("YYYY-MM-DD") })
                      }
                      minDate={dayjs(props.firstDate)}
                      maxDate={dayjs(props.lastDate)}
                      shouldDisableDate={(d) => !openSet.has(d.format("YYYY-MM-DD"))}
                      disabled={pending}
                      sx={{ width: "100%", maxWidth: 360 }}
                    />
                    <Typography variant="caption" color="text.secondary" sx={{ display: "block", px: 3, pb: 2 }}>
                      {t("booking.calendarHint")}
                    </Typography>
                  </Card>
                )}
              </Box>
            )}

            {/* 3. Time */}
            {service && date && (
              <Box ref={timeRef} sx={{ scrollMarginTop: 80 }}>
                <StepHeading n={3} title={t("booking.steps.time")} done={!!chosen} />
                <Typography color="text.secondary" sx={{ mb: 2 }}>
                  {formatDateLabel(date, locale)}
                </Typography>
                {slots.length === 0 && <Typography color="text.secondary">{t("booking.noSlots")}</Typography>}
                <Stack spacing={2.5}>
                  {PERIODS.map(({ key, from, to }) => {
                    const inPeriod = slots.filter((s) => {
                      const hour = Number(formatTime(s).slice(0, 2));
                      return hour >= from && hour < to;
                    });
                    if (inPeriod.length === 0) return null;
                    return (
                      <Box key={key}>
                        <Typography variant="body2" sx={{ fontWeight: 600, mb: 1 }}>
                          {t(`booking.${key}`)}
                        </Typography>
                        <Grid container spacing={1}>
                          {inPeriod.map((s) => (
                            <Grid key={s} size={{ xs: 4, sm: 3 }}>
                              <Button
                                fullWidth
                                variant={s === chosen ? "contained" : "outlined"}
                                onClick={() => go({ service: service.id, date, time: s })}
                                disabled={pending}
                                aria-pressed={s === chosen}
                              >
                                {formatTime(s)}
                              </Button>
                            </Grid>
                          ))}
                        </Grid>
                      </Box>
                    );
                  })}
                </Stack>
              </Box>
            )}
          </Stack>
        </Grid>

        {/* Summary + 4. Details */}
        <Grid size={{ xs: 12, md: 5 }}>
          <Box ref={formRef} sx={{ position: { md: "sticky" }, top: { md: 88 }, scrollMarginTop: 80 }}>
            <Card sx={{ borderColor: chosen ? "primary.main" : undefined }}>
              <CardContent sx={{ p: { xs: 2.5, sm: 3 } }}>
                <Typography variant="h4" component="h2" sx={{ mb: 2 }}>
                  {t("booking.summaryTitle")}
                </Typography>
                {!service ? (
                  <Typography color="text.secondary">{t("booking.summaryEmpty")}</Typography>
                ) : (
                  <Stack spacing={1}>
                    <Row label={t("booking.steps.service")} value={service.name} />
                    <Row label={t("booking.duration")} value={t("common.minutes", { count: service.duration_minutes })} />
                    <Row label={t("booking.steps.date")} value={date ? formatDateLabel(date, locale) : "—"} />
                    <Row label={t("booking.steps.time")} value={chosen ? formatTime(chosen) : "—"} />
                    <Divider sx={{ my: 1 }} />
                    <Row label={t("booking.priceLabel")} value={t("common.price", { amount: service.price })} />
                    <Row
                      label={t("booking.payNow")}
                      value={amount > 0 ? t("common.price", { amount }) : t("booking.payNone")}
                      strong
                    />
                  </Stack>
                )}

                {service && date && chosen && (
                  <>
                    <Divider sx={{ my: 2.5 }} />
                    <StepHeading n={4} title={t("booking.steps.details")} done={false} />
                    <ValidatedForm action={action} sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
                      <input type="hidden" name="slug" value={slug} />
                      <input type="hidden" name="service_id" value={service.id} />
                      <input type="hidden" name="starts_at" value={chosen} />
                      <input type="hidden" name="date" value={date} />
                      <FormTextField
                        name="name"
                        label={t("booking.name")}
                        required
                        autoComplete="name"
                        slotProps={{ htmlInput: { maxLength: 50 } }}
                      />
                      <FormTextField
                        name="phone"
                        label={t("booking.phone")}
                        required
                        autoComplete="tel"
                        placeholder="0912345678"
                        helperText={t("booking.phoneHelp")}
                        patternMessage="phone"
                        slotProps={{ htmlInput: { inputMode: "tel", pattern: "09[0-9]{8}", maxLength: 10 } }}
                      />
                      <FormTextField
                        name="email"
                        type="email"
                        label={t("booking.email")}
                        required
                        autoComplete="email"
                        helperText={t("booking.emailHelp")}
                      />
                      <SubmitButton variant="contained" size="large">
                        {t("booking.submit")}
                      </SubmitButton>
                    </ValidatedForm>
                  </>
                )}
              </CardContent>
            </Card>
          </Box>
        </Grid>
      </Grid>
    </Box>
  );
}

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <Stack direction="row" sx={{ justifyContent: "space-between", gap: 2 }}>
      <Typography color="text.secondary">{label}</Typography>
      <Typography sx={{ fontWeight: strong ? 800 : 600, color: strong ? "primary.main" : undefined, textAlign: "right" }}>
        {value}
      </Typography>
    </Stack>
  );
}
