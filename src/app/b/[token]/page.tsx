import CancelIcon from "@mui/icons-material/Cancel";
import HourglassTopIcon from "@mui/icons-material/HourglassTop";
import PaymentsIcon from "@mui/icons-material/Payments";
import ScheduleIcon from "@mui/icons-material/Schedule";
import TaskAltIcon from "@mui/icons-material/TaskAlt";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Container from "@mui/material/Container";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { CopyButton } from "@/components/CopyButton";
import { StatusChip } from "@/components/dashboard/StatusChip";
import { SubmitButton } from "@/components/form/SubmitButton";
import { FormTextField, ValidatedForm } from "@/components/form/ValidatedForm";
import { Notice } from "@/components/Notice";
import { SectionTitle } from "@/components/PageTitle";
import { SiteHeader } from "@/components/SiteHeader";
import { createClient } from "@/lib/supabase/server";
import { formatDateTime, formatTime } from "@/lib/time";
import type { BookingStatus, CancelReason } from "@/lib/types";
import { cancelByCustomer, reportTransfer } from "./actions";

type BookingDetail = {
  service_name: string;
  starts_at: string;
  ends_at: string;
  customer_name: string;
  status: BookingStatus;
  cancel_reason: CancelReason | null;
  amount_due: number;
  transfer_last5: string | null;
  payment_due_at: string | null;
  cancel_deadline: string;
  provider: { display_name: string; slug: string };
  bank: { bank_name: string | null; bank_account: string | null; account_holder: string | null } | null;
};

// The token is the only credential: keep it out of search engines and referrers.
export const metadata: Metadata = { robots: { index: false, follow: false }, referrer: "no-referrer" };
export const dynamic = "force-dynamic";

const BANNER: Record<BookingStatus, { icon: React.ReactNode; bg: string; fg: string }> = {
  pending_payment: { icon: <PaymentsIcon />, bg: "#fff4e5", fg: "#b45309" },
  payment_reported: { icon: <HourglassTopIcon />, bg: "#e8f2fd", fg: "#1d5fa8" },
  confirmed: { icon: <TaskAltIcon />, bg: "#e7f6ee", fg: "#067647" },
  completed: { icon: <TaskAltIcon />, bg: "#f3eeeb", fg: "#6f625d" },
  no_show: { icon: <CancelIcon />, bg: "#fdecec", fg: "#b42318" },
  cancelled: { icon: <CancelIcon />, bg: "#f3eeeb", fg: "#6f625d" },
};

function Row({ label, value, copy }: { label: string; value: string | null; copy?: boolean }) {
  return (
    <Stack direction="row" spacing={2} sx={{ alignItems: "center" }}>
      <Typography color="text.secondary" sx={{ width: 110, flexShrink: 0 }}>
        {label}
      </Typography>
      <Typography sx={{ fontWeight: 700, wordBreak: "break-all", flex: 1 }}>{value}</Typography>
      {copy && value && <CopyButton value={value} />}
    </Stack>
  );
}

export default async function CustomerBookingPage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const { token } = await params;
  const { error } = await searchParams;
  const supabase = await createClient();
  const { data } = await supabase.rpc("get_booking_by_token", { p_token: token });
  const b = data as BookingDetail | null;
  if (!b) notFound();

  const t = await getTranslations();
  const locale = await getLocale();
  const active = ["pending_payment", "payment_reported", "confirmed"].includes(b.status);
  const canCancel = active && new Date() <= new Date(b.cancel_deadline);
  const awaitingPayment = b.status === "pending_payment" || b.status === "payment_reported";
  const banner = BANNER[b.status];

  return (
    <>
      <SiteHeader />
      <Container component="main" maxWidth="sm" sx={{ py: { xs: 3, sm: 5 } }}>
        <Notice code={error} />

        {/* Status banner */}
        <Stack
          direction="row"
          spacing={1.5}
          sx={{ p: 2.5, mb: 3, borderRadius: 3, bgcolor: banner.bg, color: banner.fg, alignItems: "center" }}
        >
          <Box sx={{ "& svg": { fontSize: 32 } }}>{banner.icon}</Box>
          <Box>
            <Typography variant="h4" component="h1" sx={{ color: "inherit" }}>
              {t(`customer.headline.${b.status}`)}
            </Typography>
            <Typography variant="body2" sx={{ color: "inherit", opacity: 0.85 }}>
              {t("customer.bookmark")}
            </Typography>
          </Box>
        </Stack>

        <Stack spacing={3}>
          <Card>
            <CardContent sx={{ p: 3 }}>
              <Stack direction="row" spacing={2} sx={{ justifyContent: "space-between", alignItems: "flex-start" }}>
                <Box>
                  <Typography variant="body2" color="text.secondary">
                    {b.provider.display_name}
                  </Typography>
                  <Typography variant="h4" component="p">
                    {b.service_name}
                  </Typography>
                  <Stack direction="row" spacing={0.75} sx={{ mt: 0.75, alignItems: "center" }}>
                    <ScheduleIcon fontSize="small" color="primary" />
                    <Typography>
                      {formatDateTime(b.starts_at, locale)}–{formatTime(b.ends_at)}
                    </Typography>
                  </Stack>
                </Box>
                <StatusChip status={b.status} />
              </Stack>
              {b.cancel_reason && (
                <Typography variant="body2" color="text.secondary" sx={{ mt: 1.5 }}>
                  {t(`cancelReason.${b.cancel_reason}`)}
                </Typography>
              )}
            </CardContent>
          </Card>

          {awaitingPayment && b.amount_due > 0 && (
            <Card>
              <CardContent sx={{ p: 3 }}>
                <SectionTitle>{t("customer.paymentTitle")}</SectionTitle>
                <Typography variant="h3" component="p" color="primary">
                  {t("customer.payAmount", { amount: b.amount_due })}
                </Typography>
                {b.payment_due_at && (
                  <Typography sx={{ mt: 0.5 }}>
                    {t("customer.payDeadline", { time: formatDateTime(b.payment_due_at, locale) })}
                  </Typography>
                )}
                {b.status === "pending_payment" && (
                  <Alert severity="warning" sx={{ mt: 2 }}>
                    {t("customer.autoCancelWarning")}
                  </Alert>
                )}

                <Box sx={{ mt: 2.5, p: 2, borderRadius: 2, bgcolor: "background.default" }}>
                  {b.bank?.bank_account ? (
                    <Stack spacing={1}>
                      <Row label={t("customer.bankName")} value={b.bank.bank_name} />
                      <Row label={t("customer.bankAccount")} value={b.bank.bank_account} copy />
                      <Row label={t("customer.accountHolder")} value={b.bank.account_holder} />
                    </Stack>
                  ) : (
                    <Typography color="text.secondary">{t("customer.noBank")}</Typography>
                  )}
                </Box>

                <Typography sx={{ fontWeight: 700, mt: 3 }}>{t("customer.reportTitle")}</Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
                  {t("customer.reportHelp")}
                </Typography>
                <ValidatedForm action={reportTransfer} sx={{ display: "flex", gap: 1.5, alignItems: "flex-start" }}>
                  <input type="hidden" name="token" value={token} />
                  <FormTextField
                    name="last5"
                    label={t("customer.reportLabel")}
                    required
                    placeholder="12345"
                    defaultValue={b.transfer_last5 ?? ""}
                    patternMessage="last5"
                    slotProps={{ htmlInput: { inputMode: "numeric", pattern: "[0-9]{5}", maxLength: 5 } }}
                  />
                  <SubmitButton variant="contained" sx={{ flexShrink: 0, height: 40 }}>
                    {b.transfer_last5 ? t("customer.update") : t("customer.report")}
                  </SubmitButton>
                </ValidatedForm>
                {b.status === "payment_reported" && (
                  <Alert severity="info" sx={{ mt: 2 }}>
                    {t("customer.reported")}
                  </Alert>
                )}
              </CardContent>
            </Card>
          )}

          {active && (
            <Card>
              <CardContent sx={{ p: 3 }}>
                <SectionTitle>{t("customer.cancelTitle")}</SectionTitle>
                {canCancel ? (
                  <Stack component="form" action={cancelByCustomer} spacing={2}>
                    <input type="hidden" name="token" value={token} />
                    <Typography color="text.secondary">
                      {t("customer.cancelUntil", { time: formatDateTime(b.cancel_deadline, locale) })}
                    </Typography>
                    <Box>
                      <SubmitButton variant="outlined" color="error">
                        {t("customer.cancelButton")}
                      </SubmitButton>
                    </Box>
                  </Stack>
                ) : (
                  <Typography color="text.secondary">{t("customer.cancelClosed")}</Typography>
                )}
              </CardContent>
            </Card>
          )}

          <Box>
            <Button component={Link} href={`/${b.provider.slug}`}>
              {t("customer.bookAgain")}
            </Button>
          </Box>
        </Stack>
      </Container>
    </>
  );
}
