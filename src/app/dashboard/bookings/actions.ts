"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireProvider } from "@/lib/auth";
import { codeFromError } from "@/lib/messages";
import type { BookingStatus } from "@/lib/types";

// Provider actions on a booking. The DB trigger enforces the same transitions.
const ACTIONS = {
  confirm_payment: { from: ["pending_payment", "payment_reported"], to: "confirmed" },
  complete: { from: ["confirmed"], to: "completed" },
  no_show: { from: ["confirmed"], to: "no_show" },
  cancel: { from: ["pending_payment", "payment_reported", "confirmed"], to: "cancelled" },
} as const satisfies Record<string, { from: BookingStatus[]; to: BookingStatus }>;

export type BookingAction = keyof typeof ACTIONS;

export async function updateBookingStatus(formData: FormData) {
  const { supabase } = await requireProvider();
  const id = String(formData.get("id"));
  const action = String(formData.get("action")) as BookingAction;
  const rule = ACTIONS[action];
  if (!rule) redirect("/dashboard/bookings?error=invalid_input");

  const { error } = await supabase
    .from("bookings")
    .update({ status: rule.to, cancel_reason: rule.to === "cancelled" ? "provider" : null })
    .eq("id", id)
    .in("status", rule.from);
  if (error) redirect(`/dashboard/bookings?error=${codeFromError(error)}`);

  // TODO(email): notify the customer on confirm_payment / cancel (SPEC 3.3).
  revalidatePath("/dashboard", "layout");
}
