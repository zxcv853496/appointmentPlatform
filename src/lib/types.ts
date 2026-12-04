import type { AppLocale } from "@/i18n/config";

// Display text for these values lives in messages/*.json
// (status, cancelReason, paymentMode).
// Plan prices (SPEC 2) are kept out of the code until pricing is announced.

export type Plan = "free" | "lite" | "standard" | "unlimited";
export type PaymentMode = "none" | "deposit" | "full";
export type BookingStatus =
  | "pending_payment"
  | "payment_reported"
  | "confirmed"
  | "completed"
  | "no_show"
  | "cancelled";
export type CancelReason = "auto" | "customer" | "provider";

export type Provider = {
  id: string;
  slug: string;
  display_name: string;
  plan: Plan;
  locale: AppLocale;
  payment_deadline_hours: number;
  cancel_deadline_hours: number;
  buffer_minutes: number;
  /** How many days ahead customers can book (7–365). */
  booking_window_days: number;
  /** Minimum hours between booking and start (0–72). */
  min_notice_hours?: number;
  /** Set by the LINE webhook once the provider links their LINE account. */
  line_user_id?: string | null;
  bank_name: string | null;
  bank_account: string | null;
  account_holder: string | null;
  /** Booking page photos in the media bucket; null = default look. */
  avatar_path?: string | null;
  cover_path?: string | null;
};

export type Service = {
  id: string;
  name: string;
  duration_minutes: number;
  price: number;
  payment_mode: PaymentMode;
  deposit_amount: number | null;
  is_active?: boolean;
  /** Plain text shown on the booking page, line breaks kept. */
  description?: string | null;
  /** Up to 3 photos in the media bucket; the first is the cover. */
  image_paths?: string[];
};

export type Booking = {
  id: string;
  service_name: string;
  starts_at: string;
  ends_at: string;
  customer_name: string;
  customer_phone: string;
  customer_email: string;
  status: BookingStatus;
  cancel_reason: CancelReason | null;
  amount_due: number;
  /** Service total at booking time; null only for rows created before it was recorded. */
  service_price: number | null;
  transfer_last5: string | null;
  payment_due_at: string | null;
};

export const PLANS: Plan[] = ["free", "lite", "standard", "unlimited"];

/** Monthly booking limit per plan (SPEC 2); mirrors plan_monthly_limit() in SQL. */
export const PLAN_LIMIT: Record<Plan, number | null> = {
  free: 10,
  lite: 30,
  standard: 90,
  unlimited: null,
};

/** Amount a customer pays up front for a service. */
export function upfrontAmount(s: Pick<Service, "payment_mode" | "price" | "deposit_amount">): number {
  if (s.payment_mode === "deposit") return s.deposit_amount ?? 0;
  if (s.payment_mode === "full") return s.price;
  return 0;
}

/** Total, amount paid up front and the balance paid at the visit. */
export type PriceBreakdown = { mode: PaymentMode; total: number; upfront: number; balance: number };

export function priceBreakdown(s: Pick<Service, "payment_mode" | "price" | "deposit_amount">): PriceBreakdown {
  const upfront = upfrontAmount(s);
  return { mode: s.payment_mode, total: s.price, upfront, balance: Math.max(0, s.price - upfront) };
}

/** Same breakdown for a booking, from its amount due and price snapshot. */
export function bookingBreakdown(b: Pick<Booking, "amount_due" | "service_price">): PriceBreakdown | null {
  // null for old rows; undefined if the column's migration hasn't been applied yet.
  if (b.service_price == null) return null;
  const mode: PaymentMode = b.amount_due === 0 ? "none" : b.amount_due >= b.service_price ? "full" : "deposit";
  return {
    mode,
    total: b.service_price,
    upfront: b.amount_due,
    balance: Math.max(0, b.service_price - b.amount_due),
  };
}
