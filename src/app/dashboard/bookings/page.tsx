import EventNoteIcon from "@mui/icons-material/EventNote";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Chip from "@mui/material/Chip";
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
import { ManualBookingButton } from "@/components/dashboard/ManualBookingButton";
import { StatusChip } from "@/components/dashboard/StatusChip";
import { ConfirmSubmitButton, type ConfirmCopy } from "@/components/form/ConfirmDialog";
import { SubmitButton } from "@/components/form/SubmitButton";
import { Notice } from "@/components/Notice";
import { EmptyState, PageTitle } from "@/components/PageTitle";
import type { AppLocale } from "@/i18n/config";
import { requireProvider } from "@/lib/auth";
import { formatDateTime, formatTime, taipeiDateString, taipeiInstant } from "@/lib/time";
import { PriceSummary } from "@/components/PriceSummary";
import { bookingBreakdown, PLAN_LIMIT, type Booking, type BookingStatus, type Service } from "@/lib/types";
import { updateBookingStatus, type BookingAction } from "./actions";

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

async function BookingActions({ booking, locale }: { booking: Booking; locale: AppLocale }) {
  const t = await getTranslations("bookings");
  const c = await getTranslations("common");
  const actions = BUTTONS[booking.status];
  if (!actions) return null;

  // Everything except "completed" can't be undone and may email the customer, so ask first.
  const name = booking.customer_name;
  const time = `${formatDateTime(booking.starts_at, locale)}–${formatTime(booking.ends_at)}`;
  const confirmCopy = (action: BookingAction): ConfirmCopy | null => {
    switch (action) {
      case "confirm_payment":
        return {
          title: t("confirm.payment.title", { name }),
          body: [
            t("confirm.time", { time }),
            t("confirm.amount", { amount: c("price", { amount: booking.amount_due }) }),
            booking.transfer_last5 ? t("confirm.last5", { last5: booking.transfer_last5 }) : null,
            "",
            t("confirm.payment.body"),
          ]
            .filter((line) => line !== null)
            .join("\n"),
          confirmLabel: t("actions.confirm_payment"),
          danger: false,
        };
      case "no_show":
        return {
          title: t("confirm.noShow.title", { name }),
          body: `${t("confirm.time", { time })}\n\n${t("confirm.noShow.body")}`,
          confirmLabel: t("confirm.noShow.button"),
        };
      case "cancel":
        return {
          title: t("confirm.cancel.title", { name }),
          body: `${t("confirm.time", { time })}\n\n${t("confirm.cancel.body")}`,
          confirmLabel: t("confirm.cancel.button"),
        };
      default:
        return null;
    }
  };

  return (
    <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: "wrap" }}>
      {actions.map((action) => {
        const confirm = confirmCopy(action);
        const button = {
          size: "small",
          variant: action === "confirm_payment" ? "contained" : "outlined",
          color: action === "cancel" ? "error" : "primary",
        } as const;
        return (
          <form key={action} action={updateBookingStatus}>
            <input type="hidden" name="id" value={booking.id} />
            <input type="hidden" name="action" value={action} />
            {confirm ? (
              <ConfirmSubmitButton {...button} confirm={confirm}>
                {t(`actions.${action}`)}
              </ConfirmSubmitButton>
            ) : (
              <SubmitButton {...button}>{t(`actions.${action}`)}</SubmitButton>
            )}
          </form>
        );
      })}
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

export default async function BookingsPage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string; error?: string; new?: string }>;
}) {
  // new=1: open the manual booking form right away (LINE menu shortcut).
  const { view, error, new: openNew } = await searchParams;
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
  const [{ data: bookings }, month, { data: services }] = await Promise.all([
    query.returns<Booking[]>(),
    supabase.from("bookings").select("id", { count: "exact", head: true }).gte("created_at", monthStart).neq("status", "cancelled"),
    supabase.from("services").select("*").order("created_at").returns<Service[]>(),
  ]);

  const monthCount = month.count ?? 0;
  const limit = PLAN_LIMIT[provider.plan];
  const quotaReached = limit !== null && monthCount >= limit;
  const when = (b: Booking) => `${formatDateTime(b.starts_at, locale)}–${formatTime(b.ends_at)}`;
  // Total / deposit / balance; older rows without a price snapshot show the amount due only.
  const priceLine = (b: Booking) => {
    const price = bookingBreakdown(b);
    if (price) return <PriceSummary price={price} />;
    return b.amount_due > 0 ? t("amountDue", { amount: b.amount_due }) : null;
  };

  return (
    <>
      <PageTitle
        icon={<EventNoteIcon />}
        subtitle={t("subtitle")}
        action={<ManualBookingButton services={services ?? []} initialOpen={openNew === "1"} />}
      >
        {t("title")}
      </PageTitle>
      <Notice code={error} />

      {quotaReached && (
        <Alert severity="warning" sx={{ mb: 3 }}>
          {t("quotaReached")}
        </Alert>
      )}

      <Stack direction="row" spacing={1} sx={{ mb: 2 }}>
        <Chip
          component={Link}
          href="/dashboard/bookings"
          clickable
          label={t("upcoming")}
          color={showPast ? "default" : "primary"}
          variant={showPast ? "outlined" : "filled"}
        />
        <Chip
          component={Link}
          href="/dashboard/bookings?view=past"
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
                  <Box sx={{ mt: 1.5, p: 1.25, borderRadius: 2, bgcolor: "background.default", border: 1, borderColor: "divider" }}>
                    <Typography variant="body2" sx={{ fontWeight: 600 }}>
                      {b.customer_name}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      <a href={`tel:${b.customer_phone}`} style={{ color: "inherit" }}>
                        {b.customer_phone}
                      </a>{" "}
                      · {b.customer_email}
                    </Typography>
                    {priceLine(b) && (
                      <Typography variant="body2" color="text.secondary">
                        {priceLine(b)}
                      </Typography>
                    )}
                    <StatusDetails booking={b} locale={locale} />
                  </Box>
                  <Box sx={{ mt: 1.5 }}>
                    <BookingActions booking={b} locale={locale} />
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
                  <TableRow key={b.id} hover sx={{ verticalAlign: "top" }}>
                    <TableCell sx={{ whiteSpace: "nowrap", fontWeight: 600 }}>{when(b)}</TableCell>
                    <TableCell>
                      {b.service_name}
                      {priceLine(b) && (
                        <Typography variant="caption" color="text.secondary" sx={{ display: "block" }}>
                          {priceLine(b)}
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
                      <BookingActions booking={b} locale={locale} />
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
