import type messages from "../../messages/zh-TW.json";

// Codes raised by the database functions / server actions and passed in ?error= / ?notice=.
// Their text lives in messages/*.json under "notices".
export type NoticeCode = keyof (typeof messages)["notices"];

const CODES = [
  "provider_not_found",
  "quota_reached",
  "service_not_found",
  "slot_in_past",
  "outside_business_hours",
  "time_off",
  "slot_taken",
  "invalid_last5",
  "not_reportable",
  "not_cancellable",
  "invalid_input",
  "slug_taken",
  "outside_booking_window",
  "too_soon",
  "reset_sent",
  "reset_failed",
  "password_updated",
  "link_expired",
  "oauth_failed",
  "oauth_cancelled",
  "oauth_no_email",
  "current_password_wrong",
  "same_password",
  "password_failed",
  "line_login_linked",
  "line_login_unlinked",
  "google_login_linked",
  "google_login_unlinked",
  "google_taken",
  "only_login_method",
  "login_failed",
  "signup_failed",
  "check_email",
  "saved",
  "waitlist_ok",
  "booking_confirmed",
  "booking_completed",
  "booking_no_show",
  "booking_cancelled",
  "booking_stale",
  "transfer_reported",
  "cancelled_by_customer",
  "unknown",
] as const satisfies readonly NoticeCode[];

/** Unknown codes from the URL fall back to "unknown". */
export function toNoticeCode(code: string | undefined | null): NoticeCode | null {
  if (!code) return null;
  return (CODES as readonly string[]).includes(code) ? (code as NoticeCode) : "unknown";
}

/** Picks a known code out of a Postgres / PostgREST error. */
export function codeFromError(error: { message?: string; code?: string } | null): NoticeCode {
  if (!error) return "unknown";
  if (error.code === "23505") return "slug_taken";
  if (error.code === "23514" || error.code === "22P02") return "invalid_input";
  return CODES.find((c) => error.message?.includes(c)) ?? "unknown";
}
