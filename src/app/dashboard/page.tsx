import EventNoteIcon from "@mui/icons-material/EventNote";
import PendingActionsIcon from "@mui/icons-material/PendingActions";
import TodayIcon from "@mui/icons-material/Today";
import TrendingUpIcon from "@mui/icons-material/TrendingUp";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Chip from "@mui/material/Chip";
import Grid from "@mui/material/Grid";
import LinearProgress from "@mui/material/LinearProgress";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import Typography from "@mui/material/Typography";
import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { StatusChip } from "@/components/dashboard/StatusChip";
import { SubmitButton } from "@/components/form/SubmitButton";
import { Notice } from "@/components/Notice";
import { EmptyState, PageTitle } from "@/components/PageTitle";
import type { AppLocale } from "@/i18n/config";
import { requireProvider } from "@/lib/auth";
import { addDays, formatDateTime, formatTime, taipeiDateString, taipeiInstant } from "@/lib/time";
import { PLAN_LIMIT, type Booking, type BookingStatus } from "@/lib/types";
import { updateBookingStatus, type BookingAction } from "./actions";

const ACTIVE: BookingStatus[] = ["pending_payment", "payment_reported", "confirmed"];

const BUTTONS: Partial<Record<BookingStatus, BookingAction[]>> = {
  pending_payment: ["confirm_payment", "cancel"],
  payment_reported: ["confirm_payment", "cancel"],
  confirmed: ["complete", "no_show", "cancel"],
};

const ACCENT: Record<BookingStatus, string> = {
  pending_payment: "warning.main",
  payment_reported: "info.main",
  confirmed: "success.main",
  completed: "divider",
  no_show: "error.main",
  cancelled: "divider",
};

async function BookingActions({ booking }: { booking: Booking }) {
  const t = await getTranslations("bookings.actions");
  const actions = BUTTONS[booking.status];
  if (!actions) return null;
  return (
    <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: "wrap" }}>
      {actions.map((action) => (
        <form key={action} action={updateBookingStatus}>
          <input type="hidden" name="id" value={booking.id} />
          <input type="hidden" name="action" value={action} />
          <SubmitButton
            size="small"
            variant={action === "confirm_payment" ? "contained" : "outlined"}
            color={action === "cancel" ? "error" : "primary"}
          >
            {t(action)}
          </SubmitButton>
        </form>
      ))}
    </Stack>
  );
}

async function StatusDetails({ booking, locale }: { booking: Booking; locale: AppLocale }) {
  const t = await getTranslations();
  const lines = [
    booking.transfer_last5 && t("bookings.last5", { value: booking.transfer_last5 }),
    booking.status === "pending_payment" &&
      booking.payment_due_at &&
      t("bookings.paymentDue", { time: formatDateTime(booking.payment_due_at, locale) }),
    booking.cancel_reason && t(`cancelReason.${booking.cancel_reason}`),
  ].filter(Boolean);
  return (
    <>
      {lines.map((line) => (
        <Typography key={String(line)} variant="caption" color="text.secondary" sx={{ display: "block", mt: 0.5 }}>
          {line}
        </Typography>
      ))}
    </>
  );
}

function StatCard({
  icon,
  label,
  value,
  children,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  children?: React.ReactNode;
}) {
  return (
    <Card sx={{ height: "100%" }}>
      <CardContent>
        <Stack direction="row" spacing={1.5} sx={{ alignItems: "center" }}>
          <Box
            sx={{
              width: 40,
              height: 40,
              borderRadius: 2,
              bgcolor: "#fdf1f5",
              color: "primary.main",
              display: "grid",
              placeItems: "center",
            }}
          >
            {icon}
          </Box>
          <Box>
            <Typography variant="body2" color="text.secondary">
              {label}
            </Typography>
            <Typography variant="h3" component="p">
              {value}
            </Typography>
          </Box>
        </Stack>
        {children}
      </CardContent>
    </Card>
  );
}

export default async function BookingsPage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string; error?: string }>;
}) {
  const { view, error } = await searchParams;
  const showPast = view === "past";
  const { supabase, provider } = await requireProvider();
  const t = await getTranslations("bookings");
  const locale = await getLocale();

  const now = new Date();
  const today = taipeiDateString(now);
  const todayStart = taipeiInstant(today, 0).toISOString();
  const tomorrowStart = taipeiInstant(addDays(today, 1), 0).toISOString();
  const monthStart = taipeiInstant(`${today.slice(0, 8)}01`, 0).toISOString();

  let query = supabase.from("bookings").select("*");
  query = showPast
    ? query.lt("starts_at", todayStart).order("starts_at", { ascending: false }).limit(100)
    : query.gte("starts_at", todayStart).order("starts_at", { ascending: true });
  const count = () => supabase.from("bookings").select("id", { count: "exact", head: true });

  const [{ data: bookings }, month, todays, awaiting] = await Promise.all([
    query.returns<Booking[]>(),
    count().gte("created_at", monthStart),
    count().gte("starts_at", todayStart).lt("starts_at", tomorrowStart).in("status", ACTIVE),
    count().gte("starts_at", now.toISOString()).in("status", ["pending_payment", "payment_reported"]),
  ]);

  const monthCount = month.count ?? 0;
  const limit = PLAN_LIMIT[provider.plan];
  const quotaReached = limit !== null && monthCount >= limit;
  const when = (b: Booking) => `${formatDateTime(b.starts_at, locale)}–${formatTime(b.ends_at)}`;

  return (
    <>
      <PageTitle subtitle={t("subtitle")}>{t("title")}</PageTitle>
      <Notice code={error} />

      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid size={{ xs: 6, md: 4 }}>
          <StatCard icon={<TodayIcon />} label={t("statToday")} value={String(todays.count ?? 0)} />
        </Grid>
        <Grid size={{ xs: 6, md: 4 }}>
          <StatCard icon={<PendingActionsIcon />} label={t("statAwaiting")} value={String(awaiting.count ?? 0)} />
        </Grid>
        <Grid size={{ xs: 12, md: 4 }}>
          <StatCard
            icon={<TrendingUpIcon />}
            label={t("statMonth")}
            value={limit === null ? String(monthCount) : `${monthCount} / ${limit}`}
          >
            {limit !== null && (
              <LinearProgress
                variant="determinate"
                value={Math.min(100, (monthCount / limit) * 100)}
                color={quotaReached ? "error" : "primary"}
                sx={{ height: 6, borderRadius: 3, mt: 1.5 }}
              />
            )}
          </StatCard>
        </Grid>
      </Grid>
      {quotaReached && (
        <Alert severity="warning" sx={{ mb: 3 }}>
          {t("quotaReached")}
        </Alert>
      )}

      <Stack direction="row" spacing={1} sx={{ mb: 2 }}>
        <Chip
          component={Link}
          href="/dashboard"
          clickable
          label={t("upcoming")}
          color={showPast ? "default" : "primary"}
          variant={showPast ? "outlined" : "filled"}
        />
        <Chip
          component={Link}
          href="/dashboard?view=past"
          clickable
          label={t("past")}
          color={showPast ? "primary" : "default"}
          variant={showPast ? "filled" : "outlined"}
        />
      </Stack>

      {!bookings?.length ? (
        <EmptyState icon={<EventNoteIcon />} title={t("empty")} body={showPast ? undefined : t("emptyHint")} />
      ) : (
        <>
          {/* Mobile: cards */}
          <Stack spacing={1.5} sx={{ display: { xs: "flex", md: "none" } }}>
            {bookings.map((b) => (
              <Card key={b.id} sx={{ borderLeft: 4, borderLeftColor: ACCENT[b.status] }}>
                <CardContent>
                  <Stack direction="row" spacing={1} sx={{ justifyContent: "space-between", alignItems: "flex-start" }}>
                    <Box>
                      <Typography sx={{ fontWeight: 700 }}>{when(b)}</Typography>
                      <Typography variant="body2">{b.service_name}</Typography>
                    </Box>
                    <StatusChip status={b.status} />
                  </Stack>
                  <Box sx={{ mt: 1.5, p: 1.25, borderRadius: 2, bgcolor: "background.default" }}>
                    <Typography variant="body2" sx={{ fontWeight: 600 }}>
                      {b.customer_name}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      <a href={`tel:${b.customer_phone}`} style={{ color: "inherit" }}>
                        {b.customer_phone}
                      </a>{" "}
                      · {b.customer_email}
                    </Typography>
                    {b.amount_due > 0 && (
                      <Typography variant="body2" color="text.secondary">
                        {t("amountDue", { amount: b.amount_due })}
                      </Typography>
                    )}
                    <StatusDetails booking={b} locale={locale} />
                  </Box>
                  <Box sx={{ mt: 1.5 }}>
                    <BookingActions booking={b} />
                  </Box>
                </CardContent>
              </Card>
            ))}
          </Stack>

          {/* Desktop: table */}
          <TableContainer component={Paper} variant="outlined" sx={{ display: { xs: "none", md: "block" } }}>
            <Table>
              <TableHead sx={{ bgcolor: "background.default" }}>
                <TableRow>
                  <TableCell>{t("colTime")}</TableCell>
                  <TableCell>{t("colService")}</TableCell>
                  <TableCell>{t("colCustomer")}</TableCell>
                  <TableCell>{t("colStatus")}</TableCell>
                  <TableCell>{t("colActions")}</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {bookings.map((b) => (
                  <TableRow key={b.id} hover sx={{ verticalAlign: "top" }}>
                    <TableCell sx={{ whiteSpace: "nowrap", fontWeight: 600 }}>{when(b)}</TableCell>
                    <TableCell>
                      {b.service_name}
                      {b.amount_due > 0 && (
                        <Typography variant="caption" color="text.secondary" sx={{ display: "block" }}>
                          {t("amountDue", { amount: b.amount_due })}
                        </Typography>
                      )}
                    </TableCell>
                    <TableCell>
                      {b.customer_name}
                      <Typography variant="caption" color="text.secondary" sx={{ display: "block" }}>
                        {b.customer_phone}
                      </Typography>
                      <Typography variant="caption" color="text.secondary" sx={{ display: "block" }}>
                        {b.customer_email}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <StatusChip status={b.status} />
                      <StatusDetails booking={b} locale={locale} />
                    </TableCell>
                    <TableCell>
                      <BookingActions booking={b} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </>
      )}
    </>
  );
}
