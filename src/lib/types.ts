import type { AppLocale } from "@/i18n/config";

// Display text for these values lives in messages/*.json
// (status, cancelReason, paymentMode, home.pricing).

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
  bank_name: string | null;
  bank_account: string | null;
  account_holder: string | null;
};

export type Service = {
  id: string;
  name: string;
  duration_minutes: number;
  price: number;
  payment_mode: PaymentMode;
  deposit_amount: number | null;
  is_active?: boolean;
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

/** Monthly price in NT$ (SPEC 2). */
export const PLAN_PRICE: Record<Plan, number> = { free: 0, lite: 60, standard: 150, unlimited: 299 };

/** Amount a customer pays up front for a service. */
export function upfrontAmount(s: Pick<Service, "payment_mode" | "price" | "deposit_amount">): number {
  if (s.payment_mode === "deposit") return s.deposit_amount ?? 0;
  if (s.payment_mode === "full") return s.price;
  return 0;
}
