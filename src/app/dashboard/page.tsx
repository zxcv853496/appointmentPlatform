import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Chip from "@mui/material/Chip";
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
import { Notice } from "@/components/Notice";
import { PageTitle } from "@/components/PageTitle";
import type { AppLocale } from "@/i18n/config";
import { requireProvider } from "@/lib/auth";
import { formatDateTime, formatTime, taipeiDateString, taipeiInstant } from "@/lib/time";
import { PLAN_LIMIT, type Booking, type BookingStatus } from "@/lib/types";
import { updateBookingStatus, type BookingAction } from "./actions";

const BUTTONS: Partial<Record<BookingStatus, BookingAction[]>> = {
  pending_payment: ["confirm_payment", "cancel"],
  payment_reported: ["confirm_payment", "cancel"],
  confirmed: ["complete", "no_show", "cancel"],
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
          <Button
            type="submit"
            size="small"
            variant={action === "confirm_payment" ? "contained" : "outlined"}
            color={action === "cancel" ? "error" : "primary"}
          >
            {t(action)}
          </Button>
        </form>
      ))}
    </Stack>
  );
}

async function StatusDetails({ booking, locale }: { booking: Booking; locale: AppLocale }) {
  const t = await getTranslations();
  return (
    <>
      {booking.transfer_last5 && (
        <Typography variant="caption" color="text.secondary" sx={{ display: "block" }}>
          {t("bookings.last5", { value: booking.transfer_last5 })}
        </Typography>
      )}
      {booking.status === "pending_payment" && booking.payment_due_at && (
        <Typography variant="caption" color="text.secondary" sx={{ display: "block" }}>
          {t("bookings.paymentDue", { time: formatDateTime(booking.payment_due_at, locale) })}
        </Typography>
      )}
      {booking.cancel_reason && (
        <Typography variant="caption" color="text.secondary" sx={{ display: "block" }}>
          {t(`cancelReason.${booking.cancel_reason}`)}
        </Typography>
      )}
    </>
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

  const today = taipeiDateString(new Date());
  const todayStart = taipeiInstant(today, 0).toISOString();
  const monthStart = taipeiInstant(`${today.slice(0, 8)}01`, 0).toISOString();

  let query = supabase.from("bookings").select("*");
  query = showPast
    ? query.lt("starts_at", todayStart).order("starts_at", { ascending: false }).limit(100)
    : query.gte("starts_at", todayStart).order("starts_at", { ascending: true });
  const [{ data: bookings }, { count }] = await Promise.all([
    query.returns<Booking[]>(),
    supabase.from("bookings").select("id", { count: "exact", head: true }).gte("created_at", monthStart),
  ]);

  const monthCount = count ?? 0;
  const limit = PLAN_LIMIT[provider.plan];
  const quotaReached = limit !== null && monthCount >= limit;
  const when = (b: Booking) => `${formatDateTime(b.starts_at, locale)}–${formatTime(b.ends_at)}`;

  return (
    <>
      <PageTitle>{t("title")}</PageTitle>
      <Notice code={error} />

      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Typography variant="body2" sx={{ fontWeight: 600, mb: limit === null ? 0 : 1 }}>
            {limit === null ? t("quotaUnlimited", { count: monthCount }) : t("quota", { count: monthCount, limit })}
          </Typography>
          {limit !== null && (
            <LinearProgress
              variant="determinate"
              value={Math.min(100, (monthCount / limit) * 100)}
              color={quotaReached ? "error" : "primary"}
              sx={{ height: 8, borderRadius: 4 }}
            />
          )}
          {quotaReached && (
            <Alert severity="warning" sx={{ mt: 2 }}>
              {t("quotaReached")}
            </Alert>
          )}
        </CardContent>
      </Card>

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
        <Typography color="text.secondary" sx={{ py: 6, textAlign: "center" }}>
          {t("empty")}
        </Typography>
      ) : (
        <>
          {/* Mobile: cards */}
          <Stack spacing={1.5} sx={{ display: { xs: "flex", md: "none" } }}>
            {bookings.map((b) => (
              <Card key={b.id}>
                <CardContent>
                  <Stack direction="row" spacing={1} sx={{ justifyContent: "space-between", alignItems: "flex-start" }}>
                    <Box>
                      <Typography sx={{ fontWeight: 700 }}>{when(b)}</Typography>
                      <Typography variant="body2">{b.service_name}</Typography>
                    </Box>
                    <StatusChip status={b.status} />
                  </Stack>
                  <Typography variant="body2" sx={{ mt: 1.5 }}>
                    {b.customer_name} · {b.customer_phone}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {b.customer_email}
                  </Typography>
                  {b.amount_due > 0 && (
                    <Typography variant="body2" color="text.secondary">
                      {t("amountDue", { amount: b.amount_due })}
                    </Typography>
                  )}
                  <StatusDetails booking={b} locale={locale} />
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
              <TableHead>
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
                  <TableRow key={b.id} sx={{ verticalAlign: "top" }}>
                    <TableCell sx={{ whiteSpace: "nowrap" }}>{when(b)}</TableCell>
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
