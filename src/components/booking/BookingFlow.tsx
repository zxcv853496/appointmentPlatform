"use client";

import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import EventBusyOutlinedIcon from "@mui/icons-material/EventBusyOutlined";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import MailOutlinedIcon from "@mui/icons-material/MailOutlined";
import NightsStayIcon from "@mui/icons-material/NightsStay";
import PersonOutlinedIcon from "@mui/icons-material/PersonOutlined";
import PhoneIphoneIcon from "@mui/icons-material/PhoneIphone";
import ScheduleIcon from "@mui/icons-material/Schedule";
import WbSunnyIcon from "@mui/icons-material/WbSunny";
import WbTwilightIcon from "@mui/icons-material/WbTwilight";
import Avatar from "@mui/material/Avatar";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardActionArea from "@mui/material/CardActionArea";
import CardContent from "@mui/material/CardContent";
import Chip from "@mui/material/Chip";
import Fade from "@mui/material/Fade";
import Grid from "@mui/material/Grid";
import InputAdornment from "@mui/material/InputAdornment";
import LinearProgress from "@mui/material/LinearProgress";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import Zoom from "@mui/material/Zoom";
import type { SxProps, Theme } from "@mui/material/styles";
import { DateCalendar } from "@mui/x-date-pickers/DateCalendar";
import { PickerDay, type PickerDayProps } from "@mui/x-date-pickers/PickerDay";
import dayjs, { type Dayjs } from "dayjs";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { createContext, useContext, useEffect, useRef, useState, useTransition } from "react";
import { ServiceDetailsDialog } from "@/components/booking/ServiceDetailsDialog";
import { SubmitButton } from "@/components/form/SubmitButton";
import { FormTextField, ValidatedForm } from "@/components/form/ValidatedForm";
import { PriceSummary } from "@/components/PriceSummary";
import { mediaUrl } from "@/lib/media";
import { formatDateLabel, formatDateTime, formatTime } from "@/lib/time";
import { priceBreakdown, upfrontAmount, type Service } from "@/lib/types";

type Props = {
  slug: string;
  services: Service[];
  serviceId?: string;
  date?: string;
  time?: string;
  /** Dates (YYYY-MM-DD, Taipei) that still have at least one slot for the chosen service. */
  openDates: string[];
  /** Start times (ISO) for the chosen date; booked ones are shown greyed out. */
  slots: { start: string; booked: boolean }[];
  firstDate: string;
  lastDate: string;
  daysAhead: number;
  /** Customers can cancel until this many hours before the start (undefined: not known). */
  cancelDeadlineHours?: number;
  action: (formData: FormData) => Promise<void>;
  /** The provider looking at their own page: shows "Edit" links on the services. */
  ownerView?: boolean;
};

const PERIODS = [
  { key: "morning", from: 0, to: 12, Icon: WbSunnyIcon },
  { key: "afternoon", from: 12, to: 18, Icon: WbTwilightIcon },
  { key: "evening", from: 18, to: 24, Icon: NightsStayIcon },
] as const;

const ROSE_TINT = "#fdf1f5";

// ---------------------------------------------------------------------------
// Calendar day with a small dot under dates that still have open times.
// ---------------------------------------------------------------------------

const OpenDatesContext = createContext<Set<string>>(new Set());

function AvailableDay(props: PickerDayProps) {
  const open = useContext(OpenDatesContext);
  const day = props.day as Dayjs;
  const available = !props.outsideCurrentMonth && open.has(day.format("YYYY-MM-DD"));
  return (
    <PickerDay
      {...props}
      sx={{
        position: "relative",
        fontWeight: available ? 600 : undefined,
        ...(available &&
          !props.selected && {
            "&::after": {
              content: '""',
              position: "absolute",
              bottom: 3,
              left: "50%",
              transform: "translateX(-50%)",
              width: 5,
              height: 5,
              borderRadius: "50%",
              bgcolor: "primary.main",
            },
          }),
      }}
    />
  );
}

// ---------------------------------------------------------------------------

function StepHeading({ n, title, done }: { n: number; title: string; done: boolean }) {
  return (
    <Stack direction="row" spacing={1.25} sx={{ alignItems: "center", mb: 2 }}>
      <Box
        sx={{
          width: 30,
          height: 30,
          borderRadius: "50%",
          display: "grid",
          placeItems: "center",
          fontWeight: 700,
          fontSize: "0.9rem",
          bgcolor: done ? "primary.main" : "#fff",
          color: done ? "primary.contrastText" : "text.secondary",
          border: 1,
          borderColor: done ? "primary.main" : "#d9c5bd",
          transition: "all .2s",
        }}
      >
        {done ? <CheckCircleIcon sx={{ fontSize: 18 }} /> : n}
      </Box>
      <Typography variant="h4" component="h2">
        {title}
      </Typography>
    </Stack>
  );
}

/** A section that fades in when it first appears. */
function Reveal({ children, innerRef }: { children: React.ReactNode; innerRef?: React.Ref<HTMLDivElement> }) {
  return (
    <Fade in appear timeout={450}>
      <Box ref={innerRef} sx={{ scrollMarginTop: 88 }}>
        {children}
      </Box>
    </Fade>
  );
}

export function BookingFlow(props: Props) {
  const { slug, services, serviceId, date, time, openDates, slots, action } = props;
  const t = useTranslations();
  const locale = useLocale();
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [details, setDetails] = useState<Service | null>(null);

  const service = services.find((s) => s.id === serviceId);
  // Only an open slot can be the chosen one, even if the URL names a booked time.
  const chosen = slots.find((s) => s.start === time && !s.booked)?.start;
  const openCount = slots.filter((s) => !s.booked).length;

  const go = (q: Record<string, string | undefined>) => {
    const params = new URLSearchParams(Object.entries(q).filter((e): e is [string, string] => !!e[1]));
    startTransition(() => router.push(`/${slug}?${params}`, { scroll: false }));
  };

  // After each choice, bring the next step into view (mainly for phones).
  const dateRef = useRef<HTMLDivElement>(null);
  const timeRef = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLDivElement>(null);
  const nextRef = chosen ? formRef : date ? timeRef : service ? dateRef : null;
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    nextRef?.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [service, date, chosen]);

  const price = priceBreakdown(service ?? { payment_mode: "none", price: 0, deposit_amount: null });
  const nextLabel = chosen ? t("booking.next.details") : date ? t("booking.next.time") : t("booking.next.date");

  return (
    <OpenDatesContext.Provider value={new Set(openDates)}>
      <Box sx={{ position: "relative", pb: { xs: service ? 10 : 0, md: 0 } }}>
        {pending && <LinearProgress sx={{ position: "fixed", top: 0, left: 0, right: 0, zIndex: 2000 }} />}
        {details && (
          <ServiceDetailsDialog
            service={details}
            onClose={() => setDetails(null)}
            onChoose={() => {
              setDetails(null);
              go({ service: details.id });
            }}
          />
        )}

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
                    const cover = s.image_paths?.[0];
                    const hasDetails = !!s.description || !!s.image_paths?.length;
                    return (
                      <Card
                        key={s.id}
                        sx={{
                          borderColor: selected ? "primary.main" : undefined,
                          borderWidth: selected ? 2 : 1,
                          bgcolor: selected ? ROSE_TINT : "background.paper",
                          transition: "transform .18s ease, box-shadow .18s ease, border-color .18s",
                          "&:hover": {
                            transform: "translateY(-2px)",
                            boxShadow: "0 10px 24px -16px rgba(150, 42, 80, 0.45)",
                          },
                        }}
                      >
                        <CardActionArea onClick={() => go({ service: s.id })} aria-pressed={selected}>
                          <CardContent sx={{ display: "flex", gap: 2, alignItems: "center" }}>
                            <Avatar
                              src={cover ? mediaUrl(cover) : undefined}
                              alt=""
                              variant={cover ? "rounded" : "circular"}
                              sx={{
                                width: cover ? 64 : 44,
                                height: cover ? 64 : 44,
                                borderRadius: cover ? 2 : undefined,
                                fontWeight: 800,
                                bgcolor: selected ? "primary.main" : ROSE_TINT,
                                color: selected ? "#fff" : "primary.main",
                                border: 1,
                                borderColor: selected ? "primary.main" : "#f5d3df",
                                transition: "all .2s",
                              }}
                            >
                              {s.name.slice(0, 1)}
                            </Avatar>
                            <Box sx={{ flex: 1, minWidth: 0 }}>
                              <Typography sx={{ fontWeight: 700 }}>{s.name}</Typography>
                              <Stack direction="row" spacing={0.5} sx={{ mt: 0.25, color: "text.secondary", alignItems: "center" }}>
                                <ScheduleIcon sx={{ fontSize: 16 }} />
                                <Typography variant="body2">{t("common.minutes", { count: s.duration_minutes })}</Typography>
                              </Stack>
                              <Typography
                                variant="body2"
                                color={upfrontAmount(s) > 0 ? "primary" : "text.secondary"}
                                sx={{ mt: 0.25 }}
                              >
                                <PriceSummary price={priceBreakdown(s)} />
                              </Typography>
                              {s.description && (
                                <Typography
                                  variant="body2"
                                  color="text.secondary"
                                  sx={{
                                    mt: 0.5,
                                    display: "-webkit-box",
                                    WebkitLineClamp: 2,
                                    WebkitBoxOrient: "vertical",
                                    overflow: "hidden",
                                    whiteSpace: "pre-line",
                                    overflowWrap: "anywhere",
                                  }}
                                >
                                  {s.description}
                                </Typography>
                              )}
                            </Box>
                            <Zoom in={selected}>
                              <CheckCircleIcon color="primary" />
                            </Zoom>
                          </CardContent>
                        </CardActionArea>
                        {(hasDetails || props.ownerView) && (
                          <Stack direction="row" spacing={1} sx={{ px: 1.5, pb: 1, mt: -1, justifyContent: "flex-end" }}>
                            {hasDetails && (
                              <Button size="small" startIcon={<InfoOutlinedIcon />} onClick={() => setDetails(s)}>
                                {t("booking.details.open")}
                              </Button>
                            )}
                            {props.ownerView && (
                              <Button
                                size="small"
                                color="inherit"
                                startIcon={<EditOutlinedIcon />}
                                component={Link}
                                href={`/dashboard/services?edit=${s.id}`}
                              >
                                {t("services.edit")}
                              </Button>
                            )}
                          </Stack>
                        )}
                      </Card>
                    );
                  })}
                </Stack>
              </Box>

              {/* 2. Date */}
              {service && (
                <Reveal innerRef={dateRef}>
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
                        shouldDisableDate={(d) => !openDates.includes(d.format("YYYY-MM-DD"))}
                        disabled={pending}
                        slots={{ day: AvailableDay }}
                        sx={{ width: "100%", maxWidth: 380 }}
                      />
                      <Stack
                        direction="row"
                        spacing={1}
                        sx={{ alignItems: "center", px: 3, pb: 2, color: "text.secondary" }}
                      >
                        <Box sx={{ width: 6, height: 6, borderRadius: "50%", bgcolor: "primary.main" }} />
                        <Typography variant="caption">{t("booking.calendarHint")}</Typography>
                      </Stack>
                    </Card>
                  )}
                </Reveal>
              )}

              {/* 3. Time */}
              {service && date && (
                <Reveal innerRef={timeRef} key={date}>
                  <StepHeading n={3} title={t("booking.steps.time")} done={!!chosen} />
                  <Typography color="text.secondary" sx={{ mb: 2 }}>
                    {formatDateLabel(date, locale)}
                  </Typography>
                  {openCount === 0 && <Typography color="text.secondary">{t("booking.noSlots")}</Typography>}
                  {openCount > 0 && <CancelPolicy hours={props.cancelDeadlineHours} sx={{ mb: 2 }} />}
                  <Stack spacing={2.5}>
                    {PERIODS.map(({ key, from, to, Icon }) => {
                      const inPeriod = slots.filter((s) => {
                        const hour = Number(formatTime(s.start).slice(0, 2));
                        return hour >= from && hour < to;
                      });
                      if (inPeriod.length === 0) return null;
                      const left = inPeriod.filter((s) => !s.booked).length;
                      return (
                        <Box key={key}>
                          <Stack direction="row" spacing={1} sx={{ alignItems: "center", mb: 1 }}>
                            <Icon sx={{ fontSize: 18, color: "#d08a5a" }} />
                            <Typography variant="body2" sx={{ fontWeight: 700 }}>
                              {t(`booking.${key}`)}
                            </Typography>
                            <Chip
                              size="small"
                              variant="outlined"
                              label={left > 0 ? t("booking.slotsLeft", { count: left }) : t("booking.periodFull")}
                              sx={{ height: 22, fontSize: "0.75rem" }}
                            />
                          </Stack>
                          <Grid container spacing={1}>
                            {inPeriod.map((s) => (
                              <Grid key={s.start} size={{ xs: 4, sm: 3 }}>
                                {s.booked ? (
                                  // Taken: greyed out and not clickable, with a short label.
                                  <Button
                                    fullWidth
                                    variant="outlined"
                                    disabled
                                    aria-label={`${formatTime(s.start)} ${t("booking.slotBooked")}`}
                                    sx={{
                                      flexDirection: "column",
                                      lineHeight: 1.2,
                                      minHeight: 52,
                                      "&.Mui-disabled": {
                                        color: "text.disabled",
                                        bgcolor: "#f3efed",
                                        borderColor: "#e6dedb",
                                      },
                                    }}
                                  >
                                    <Box component="span" sx={{ textDecoration: "line-through" }}>
                                      {formatTime(s.start)}
                                    </Box>
                                    <Box component="span" sx={{ fontSize: "0.7rem", fontWeight: 500 }}>
                                      {t("booking.slotBooked")}
                                    </Box>
                                  </Button>
                                ) : (
                                  <Button
                                    fullWidth
                                    variant={s.start === chosen ? "contained" : "outlined"}
                                    onClick={() => go({ service: service.id, date, time: s.start })}
                                    disabled={pending}
                                    aria-pressed={s.start === chosen}
                                    sx={{ minHeight: 52 }}
                                  >
                                    {formatTime(s.start)}
                                  </Button>
                                )}
                              </Grid>
                            ))}
                          </Grid>
                        </Box>
                      );
                    })}
                  </Stack>
                </Reveal>
              )}
            </Stack>
          </Grid>

          {/* Ticket summary + 4. Details */}
          <Grid size={{ xs: 12, md: 5 }}>
            <Stack spacing={2.5} sx={{ position: { md: "sticky" }, top: { md: 88 } }}>
              <Ticket
                service={service}
                date={date}
                chosen={chosen}
                locale={locale}
                total={price.total}
                upfront={price.upfront}
                balance={price.balance}
              />

              {service && date && chosen && (
                <Reveal innerRef={formRef}>
                  <Card>
                    <CardContent sx={{ p: { xs: 2.5, sm: 3 } }}>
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
                          slotProps={{
                            htmlInput: { maxLength: 50 },
                            input: { startAdornment: <FieldIcon><PersonOutlinedIcon /></FieldIcon> },
                          }}
                        />
                        <FormTextField
                          name="phone"
                          label={t("booking.phone")}
                          required
                          autoComplete="tel"
                          placeholder="0912345678"
                          helperText={t("booking.phoneHelp")}
                          patternMessage="phone"
                          slotProps={{
                            htmlInput: { inputMode: "tel", pattern: "09[0-9]{8}", maxLength: 10 },
                            input: { startAdornment: <FieldIcon><PhoneIphoneIcon /></FieldIcon> },
                          }}
                        />
                        <FormTextField
                          name="email"
                          type="email"
                          label={t("booking.email")}
                          required
                          autoComplete="email"
                          helperText={t("booking.emailHelp")}
                          slotProps={{ input: { startAdornment: <FieldIcon><MailOutlinedIcon /></FieldIcon> } }}
                        />
                        <CancelPolicy hours={props.cancelDeadlineHours} start={chosen} />
                        <Stack direction="row" spacing={1} sx={{ alignItems: "flex-start", color: "text.secondary" }}>
                          <LockOutlinedIcon sx={{ fontSize: 16, mt: 0.25 }} />
                          <Typography variant="caption">{t("booking.privacy")}</Typography>
                        </Stack>
                        <SubmitButton variant="contained" size="large">
                          {t("booking.submit")}
                        </SubmitButton>
                      </ValidatedForm>
                    </CardContent>
                  </Card>
                </Reveal>
              )}
            </Stack>
          </Grid>
        </Grid>

        {/* Phone: what's selected so far + jump to the next step */}
        {service && (
          <Paper
            elevation={0}
            sx={{
              display: { xs: "flex", md: "none" },
              position: "fixed",
              left: 0,
              right: 0,
              bottom: 0,
              zIndex: 1100,
              px: 2,
              py: 1.5,
              gap: 1.5,
              alignItems: "center",
              borderTop: 1,
              borderColor: "divider",
              bgcolor: "rgba(255, 255, 255, 0.96)",
              backdropFilter: "blur(8px)",
            }}
          >
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography sx={{ fontWeight: 700 }} noWrap>
                {service.name}
              </Typography>
              <Typography variant="body2" color="text.secondary" noWrap>
                {date ? formatDateLabel(date, locale) : t("booking.next.pickDate")}
                {chosen && ` ${formatTime(chosen)}`}
              </Typography>
            </Box>
            <Button
              variant="contained"
              endIcon={<ArrowForwardIcon />}
              onClick={() => nextRef?.current?.scrollIntoView({ behavior: "smooth", block: "start" })}
              sx={{ flexShrink: 0 }}
            >
              {nextLabel}
            </Button>
          </Paper>
        )}
      </Box>
    </OpenDatesContext.Provider>
  );
}

/**
 * How long the customer can cancel themselves, and that rescheduling means cancelling first.
 * With start: the actual deadline for that time; without: the rule in hours.
 */
function CancelPolicy({ hours, start, sx }: { hours?: number; start?: string; sx?: SxProps<Theme> }) {
  const t = useTranslations("booking.cancelPolicy");
  const locale = useLocale();
  if (hours === undefined) return null;
  const rule = start
    ? t("until", { time: formatDateTime(new Date(new Date(start).getTime() - hours * 3600_000), locale as "zh-TW" | "en") })
    : hours === 0
      ? t("ruleAnytime")
      : t("rule", { hours });
  return (
    <Stack
      direction="row"
      spacing={1}
      sx={[
        { alignItems: "flex-start", p: 1.5, borderRadius: 2, bgcolor: ROSE_TINT, border: 1, borderColor: "#f5d3df" },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
    >
      <EventBusyOutlinedIcon sx={{ fontSize: 18, mt: 0.25, color: "primary.main" }} />
      <Box>
        <Typography variant="body2" sx={{ fontWeight: 600 }}>
          {rule}
        </Typography>
        <Typography variant="caption" color="text.secondary">
          {t("rebook")}
        </Typography>
      </Box>
    </Stack>
  );
}

function FieldIcon({ children }: { children: React.ReactNode }) {
  return (
    <InputAdornment position="start" sx={{ color: "text.secondary", "& svg": { fontSize: 20 } }}>
      {children}
    </InputAdornment>
  );
}

/** Summary styled as a ticket: details on top, a perforated tear line, amounts below. */
function Ticket({
  service,
  date,
  chosen,
  locale,
  total,
  upfront,
  balance,
}: {
  service?: Service;
  date?: string;
  chosen?: string;
  locale: string;
  total: number;
  upfront: number;
  balance: number;
}) {
  const t = useTranslations();
  const notch = { content: '""', position: "absolute", top: -11, width: 22, height: 22, borderRadius: "50%", bgcolor: "background.default", border: 1, borderColor: "divider" };

  return (
    <Card sx={{ overflow: "visible", borderColor: chosen ? "primary.main" : undefined }}>
      <Box sx={{ p: { xs: 2.5, sm: 3 }, background: `linear-gradient(135deg, ${ROSE_TINT} 0%, #fff 70%)`, borderRadius: "12px 12px 0 0" }}>
        <Typography variant="overline" sx={{ color: "primary.main", fontWeight: 700, letterSpacing: "0.08em" }}>
          {t("booking.summaryTitle")}
        </Typography>
        {!service ? (
          <Typography color="text.secondary">{t("booking.summaryEmpty")}</Typography>
        ) : (
          <>
            <Typography variant="h4" component="p" sx={{ mt: 0.5 }}>
              {service.name}
            </Typography>
            <Stack direction="row" spacing={3} sx={{ mt: 1.5 }}>
              <TicketField label={t("booking.steps.date")} value={date ? formatDateLabel(date, locale as "zh-TW" | "en") : "—"} />
              <TicketField label={t("booking.steps.time")} value={chosen ? formatTime(chosen) : "—"} />
              <TicketField label={t("booking.duration")} value={t("common.minutes", { count: service.duration_minutes })} />
            </Stack>
          </>
        )}
      </Box>

      {service && (
        <>
          {/* Perforation */}
          <Box
            aria-hidden
            sx={{
              position: "relative",
              height: 0,
              borderTop: "2px dashed",
              borderColor: "divider",
              mx: 2,
              "&::before": { ...notch, left: -28, clipPath: "inset(0 0 0 50%)" },
              "&::after": { ...notch, right: -28, clipPath: "inset(0 50% 0 0)" },
            }}
          />
          <Stack spacing={1} sx={{ p: { xs: 2.5, sm: 3 } }}>
            <AmountRow label={t("booking.priceLabel")} value={t("common.price", { amount: total })} />
            <AmountRow
              label={t("booking.payNow")}
              value={upfront > 0 ? t("common.price", { amount: upfront }) : t("booking.payNone")}
              strong
            />
            {upfront > 0 && balance > 0 && (
              <AmountRow label={t("booking.balanceLabel")} value={t("common.price", { amount: balance })} />
            )}
          </Stack>
        </>
      )}
    </Card>
  );
}

function TicketField({ label, value }: { label: string; value: string }) {
  return (
    <Box>
      <Typography variant="caption" color="text.secondary">
        {label}
      </Typography>
      <Typography sx={{ fontWeight: 700 }}>{value}</Typography>
    </Box>
  );
}

function AmountRow({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <Stack direction="row" sx={{ justifyContent: "space-between", gap: 2 }}>
      <Typography color="text.secondary">{label}</Typography>
      <Typography
        sx={{ fontWeight: strong ? 800 : 600, color: strong ? "primary.main" : undefined, textAlign: "right" }}
      >
        {value}
      </Typography>
    </Stack>
  );
}
