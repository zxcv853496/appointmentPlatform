import { getTranslations } from "next-intl/server";
import { DEFAULT_LOCALE, isLocale, type AppLocale } from "@/i18n/config";
import { emailConfigured, renderEmail, sendEmail } from "@/lib/email";
import { lineConfigured, pushMessage } from "@/lib/line";
import { adminConfigured, createAdminClient } from "@/lib/supabase/admin";
import { formatDateTime, formatTime, taipeiDateString } from "@/lib/time";
import { bookingBreakdown } from "@/lib/types";

// Notifications are best effort: call these via `after()` so a customer's
// request never waits on, or fails because of, LINE or email.

export type ProviderEvent = "created" | "reported" | "cancelled" | "expired";

type Row = {
  provider_id: string;
  starts_at: string;
  ends_at: string;
  service_name: string;
  service_price: number | null;
  customer_name: string;
  customer_email: string | null;
  amount_due: number;
  transfer_last5: string | null;
  payment_due_at: string | null;
  status: string;
  locale: string;
  provider: {
    display_name: string;
    line_user_id: string | null;
    locale: string;
    bank_name: string | null;
    bank_account: string | null;
    account_holder: string | null;
  } | null;
};

const site = () => process.env.NEXT_PUBLIC_SITE_URL ?? "";
const localeOf = (value: unknown): AppLocale => (isLocale(value) ? value : DEFAULT_LOCALE);

async function loadBooking(accessToken: string): Promise<Row | null> {
  const { data } = await createAdminClient()
    .from("bookings")
    .select(
      "provider_id, starts_at, ends_at, service_name, service_price, customer_name, customer_email, amount_due, transfer_last5, payment_due_at, status, locale, provider:providers(display_name, line_user_id, locale, bank_name, bank_account, account_holder)",
    )
    .eq("access_token", accessToken)
    .maybeSingle<Row>();
  return data;
}

const logError = (what: string, error: unknown) =>
  console.error(`[notify] ${what}:`, error instanceof Error ? error.message : error);

// ---------------------------------------------------------------------------
// LINE to the provider
// ---------------------------------------------------------------------------

async function lineToProvider(event: ProviderEvent, b: Row): Promise<void> {
  const to = b.provider?.line_user_id;
  if (!lineConfigured() || !to) return;

  const locale = localeOf(b.provider?.locale);
  const t = await getTranslations({ locale, namespace: "line" });
  const c = await getTranslations({ locale, namespace: "common" });
  const today = taipeiDateString(new Date(b.starts_at)) === taipeiDateString(new Date());
  const when = `${formatDateTime(b.starts_at, locale)}–${formatTime(b.ends_at)}${today ? t("today") : ""}`;

  const lines =
    event === "created"
      ? [
          t("created.title"),
          when,
          `${b.customer_name}・${b.service_name}`,
          b.amount_due > 0
            ? t("created.awaitingPayment", {
                amount: c("price", { amount: b.amount_due }),
                due: b.payment_due_at ? formatDateTime(b.payment_due_at, locale) : "—",
              })
            : t("created.confirmed"),
        ]
      : event === "reported"
        ? [
            t("reported.title", { name: b.customer_name, last5: b.transfer_last5 ?? "" }),
            `${when}・${b.service_name}`,
            t("reported.action"),
          ]
        : event === "expired"
          ? [t("expired.title", { name: b.customer_name }), `${when}・${b.service_name}`]
          : [t("cancelled.title", { name: b.customer_name }), `${when}・${b.service_name}`];

  await pushMessage(to, [{ type: "text", text: [...lines, "", `${site()}/dashboard/bookings`].join("\n") }]);
}

/** LINE message to the provider about a booking event. */
export async function notifyProvider(event: ProviderEvent, accessToken: string): Promise<void> {
  if (!adminConfigured() || !lineConfigured()) return;
  try {
    const booking = await loadBooking(accessToken);
    if (booking) await lineToProvider(event, booking);
  } catch (error) {
    logError(`line ${event}`, error);
  }
}

// ---------------------------------------------------------------------------
// New booking: LINE + email to the provider, confirmation email to the customer
// ---------------------------------------------------------------------------

async function emailToCustomer(b: Row, accessToken: string): Promise<void> {
  if (!b.customer_email) return;
  const locale = localeOf(b.locale);
  const t = await getTranslations({ locale, namespace: "email" });
  const c = await getTranslations({ locale, namespace: "common" });
  const brand = (await getTranslations({ locale, namespace: "brand" }))("name");
  const studio = b.provider?.display_name ?? "";
  const when = `${formatDateTime(b.starts_at, locale)}–${formatTime(b.ends_at)}`;
  const price = bookingBreakdown(b);
  const unpaid = b.status === "pending_payment" && b.amount_due > 0;

  const rows: [string, string][] = [
    [t("studio"), studio],
    [t("service"), b.service_name],
    [t("time"), when],
  ];
  if (price) rows.push([t("total"), c("price", { amount: price.total })]);
  if (unpaid) {
    rows.push([t("payNow"), c("price", { amount: b.amount_due })]);
    if (b.payment_due_at) rows.push([t("payBy"), formatDateTime(b.payment_due_at, locale)]);
    if (b.provider?.bank_account) {
      rows.push([
        t("bank"),
        [b.provider.bank_name, b.provider.bank_account, b.provider.account_holder].filter(Boolean).join("\n"),
      ]);
    }
  }

  const { html, text } = renderEmail({
    brand,
    title: unpaid ? t("customer.titleUnpaid") : t("customer.titleConfirmed"),
    intro: t("customer.intro", { name: b.customer_name, studio }),
    rows,
    note: unpaid ? t("customer.noteUnpaid") : t("customer.noteContact"),
    button: { label: t("customer.button"), url: `${site()}/b/${accessToken}` },
    footer: t("footer", { brand }),
  });
  await sendEmail({
    to: b.customer_email,
    subject: t("customer.subject", { studio, time: formatDateTime(b.starts_at, locale) }),
    html,
    text,
  });
}

async function emailToProvider(b: Row): Promise<void> {
  const { data } = await createAdminClient().auth.admin.getUserById(b.provider_id);
  const to = data.user?.email;
  if (!to) return;

  const locale = localeOf(b.provider?.locale);
  const t = await getTranslations({ locale, namespace: "email" });
  const c = await getTranslations({ locale, namespace: "common" });
  const brand = (await getTranslations({ locale, namespace: "brand" }))("name");
  const when = `${formatDateTime(b.starts_at, locale)}–${formatTime(b.ends_at)}`;

  const rows: [string, string][] = [
    [t("customerName"), b.customer_name],
    [t("service"), b.service_name],
    [t("time"), when],
    [
      t("payment"),
      b.amount_due > 0
        ? t("provider.awaiting", { amount: c("price", { amount: b.amount_due }) })
        : t("provider.noPayment"),
    ],
  ];

  const { html, text } = renderEmail({
    brand,
    title: t("provider.title"),
    intro: t("provider.intro"),
    rows,
    button: { label: t("provider.button"), url: `${site()}/dashboard/bookings` },
    footer: t("footer", { brand }),
  });
  await sendEmail({ to, subject: t("provider.subject", { name: b.customer_name, time: when }), html, text });
}

export async function onBookingCreated(accessToken: string): Promise<void> {
  if (!adminConfigured()) return;
  let booking: Row | null;
  try {
    booking = await loadBooking(accessToken);
  } catch (error) {
    logError("load booking", error);
    return;
  }
  if (!booking) return;

  // Each channel independently, so one failure doesn't stop the others.
  await Promise.all([
    lineToProvider("created", booking).catch((e) => logError("line created", e)),
    emailConfigured() ? emailToCustomer(booking, accessToken).catch((e) => logError("email customer", e)) : null,
    emailConfigured() ? emailToProvider(booking).catch((e) => logError("email provider", e)) : null,
  ]);
}

/** Cancels the provider's overdue unpaid bookings (service role) and tells them on LINE. */
export async function expireUnpaidForProvider(providerId: string): Promise<string[]> {
  if (!adminConfigured()) return [];
  const { data, error } = await createAdminClient().rpc("expire_unpaid_for_provider", { p_provider_id: providerId });
  if (error) {
    logError("expire", error.message);
    return [];
  }
  return (data as string[] | null) ?? [];
}
