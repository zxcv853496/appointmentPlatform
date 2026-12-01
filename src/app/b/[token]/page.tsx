import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Container from "@mui/material/Container";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { StatusChip } from "@/components/dashboard/StatusChip";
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

function Row({ label, value }: { label: string; value: string | null }) {
  return (
    <Stack direction="row" spacing={2}>
      <Typography color="text.secondary" sx={{ width: 120, flexShrink: 0 }}>
        {label}
      </Typography>
      <Typography sx={{ fontWeight: 600, wordBreak: "break-all" }}>{value}</Typography>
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

  return (
    <>
      <SiteHeader />
      <Container component="main" maxWidth="sm" sx={{ py: { xs: 3, sm: 5 } }}>
        <Typography variant="h2" component="h1" sx={{ mb: 1 }}>
          {t("customer.title")}
        </Typography>
        <Typography color="text.secondary" sx={{ mb: 3 }}>
          {t("customer.bookmark")}
        </Typography>
        <Notice code={error} />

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
                  <Typography sx={{ mt: 0.5 }}>
                    {formatDateTime(b.starts_at, locale)}–{formatTime(b.ends_at)}
                  </Typography>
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
                      <Row label={t("customer.bankAccount")} value={b.bank.bank_account} />
                      <Row label={t("customer.accountHolder")} value={b.bank.account_holder} />
                    </Stack>
                  ) : (
                    <Typography color="text.secondary">{t("customer.noBank")}</Typography>
                  )}
                </Box>

                <Typography sx={{ fontWeight: 700, mt: 3, mb: 1.5 }}>{t("customer.reportTitle")}</Typography>
                <Stack component="form" action={reportTransfer} direction="row" spacing={1.5}>
                  <input type="hidden" name="token" value={token} />
                  <TextField
                    name="last5"
                    label={t("customer.reportLabel")}
                    required
                    placeholder="12345"
                    defaultValue={b.transfer_last5 ?? ""}
                    slotProps={{ htmlInput: { inputMode: "numeric", pattern: "[0-9]{5}", maxLength: 5 } }}
                  />
                  <Button type="submit" variant="contained" sx={{ flexShrink: 0 }}>
                    {b.transfer_last5 ? t("customer.update") : t("customer.report")}
                  </Button>
                </Stack>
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
                      <Button type="submit" variant="outlined" color="error">
                        {t("customer.cancelButton")}
                      </Button>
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
