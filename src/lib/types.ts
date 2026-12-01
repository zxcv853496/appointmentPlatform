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
  plan: "free" | "lite" | "standard" | "unlimited";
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

export const STATUS_LABEL: Record<BookingStatus, string> = {
  pending_payment: "待付款",
  payment_reported: "已回報末五碼",
  confirmed: "已確認",
  completed: "已完成",
  no_show: "放鳥",
  cancelled: "已取消",
};

export const CANCEL_REASON_LABEL: Record<CancelReason, string> = {
  auto: "逾期未付款自動取消",
  customer: "預約者取消",
  provider: "工作者取消",
};

export const PAYMENT_MODE_LABEL: Record<PaymentMode, string> = {
  none: "不收",
  deposit: "收訂金",
  full: "收全額",
};

export const PLAN_LIMIT: Record<Provider["plan"], number | null> = {
  free: 10,
  lite: 30,
  standard: 90,
  unlimited: null,
};
