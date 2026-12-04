"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { after } from "next/server";
import { redirect } from "next/navigation";
import { requireProvider } from "@/lib/auth";
import { codeFromError, type NoticeCode } from "@/lib/messages";
import { notifyCustomer } from "@/lib/notify";
import type { BookingStatus } from "@/lib/types";

// Provider actions on a booking. The DB trigger enforces the same transitions.
const ACTIONS = {
  confirm_payment: { from: ["pending_payment", "payment_reported"], to: "confirmed" },
  complete: { from: ["confirmed"], to: "completed" },
  no_show: { from: ["confirmed"], to: "no_show" },
  cancel: { from: ["pending_payment", "payment_reported", "confirmed"], to: "cancelled" },
} as const satisfies Record<string, { from: BookingStatus[]; to: BookingStatus }>;

export type BookingAction = keyof typeof ACTIONS;

const SUCCESS = {
  confirm_payment: "booking_confirmed",
  complete: "booking_completed",
  no_show: "booking_no_show",
  cancel: "booking_cancelled",
} as const satisfies Record<BookingAction, NoticeCode>;

const PAGE = "/dashboard/bookings";

/** Back to the bookings list the provider was on (same tab / view), with a toast code. */
async function back(kind: "error" | "notice", code: NoticeCode): Promise<never> {
  const url = new URL(PAGE, "http://local");
  const referer = (await headers()).get("referer");
  if (referer) {
    try {
      const from = new URL(referer);
      if (from.pathname === PAGE) url.search = from.search;
    } catch {
      // Unreadable referer: plain list.
    }
  }
  url.searchParams.delete("error");
  url.searchParams.delete("notice");
  url.searchParams.delete("new");
  url.searchParams.set(kind, code);
  redirect(`${url.pathname}${url.search}`);
}

export async function updateBookingStatus(formData: FormData) {
  const { supabase } = await requireProvider();
  const id = String(formData.get("id"));
  const action = String(formData.get("action")) as BookingAction;
  const rule = ACTIONS[action];
  if (!rule) return back("error", "invalid_input");

  const { data, error } = await supabase
    .from("bookings")
    .update({ status: rule.to, cancel_reason: rule.to === "cancelled" ? "provider" : null })
    .eq("id", id)
    .in("status", rule.from)
    .select("access_token")
    .maybeSingle<{ access_token: string }>();
  if (error) return back("error", codeFromError(error));
  // Nothing updated: someone (or the customer) changed this booking in the meantime.
  if (!data) {
    revalidatePath("/dashboard", "layout");
    return back("error", "booking_stale");
  }

  // Let the customer know when their booking is confirmed or cancelled by the provider.
  const token = data?.access_token;
  const event = action === "confirm_payment" ? "confirmed" : action === "cancel" ? "cancelled" : null;
  if (token && event) after(() => notifyCustomer(event, token));

  revalidatePath("/dashboard", "layout");
  return back("notice", SUCCESS[action]);
}

export type ManualBookingResult = { ok: true; accessToken: string | null } | { ok: false; code: NoticeCode };

/** Booking added by the provider (walk-in, IG DM): confirmed, no payment step. */
export async function createManualBooking(formData: FormData): Promise<ManualBookingResult> {
  const { supabase } = await requireProvider();
  const get = (key: string) => String(formData.get(key) ?? "").trim();
  const date = get("date");
  const time = get("time");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(time)) return { ok: false, code: "invalid_input" };

  const { data: id, error } = await supabase.rpc("create_manual_booking", {
    p_service_id: get("service_id"),
    // Entered as Taipei local time.
    p_starts_at: `${date}T${time}:00+08:00`,
    p_customer_name: get("name"),
    p_customer_phone: get("phone").replace(/[\s-]/g, ""),
    p_customer_email: get("email") || null,
  });
  if (error) return { ok: false, code: codeFromError(error) };

  // The customer's own link, for the provider to send them (no email goes out without an address).
  const { data: booking } = await supabase
    .from("bookings")
    .select("access_token")
    .eq("id", id as string)
    .maybeSingle<{ access_token: string }>();

  revalidatePath("/dashboard", "layout");
  return { ok: true, accessToken: booking?.access_token ?? null };
}
