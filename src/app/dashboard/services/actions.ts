"use server";

import { revalidatePath } from "next/cache";
import { requireProvider } from "@/lib/auth";
import { codeFromError, type NoticeCode } from "@/lib/messages";
import type { PaymentMode } from "@/lib/types";

// Called from the services dialog; results drive a snackbar instead of a redirect.
export type ServiceActionResult = { ok: true } | { ok: false; code: NoticeCode };

const PAGE = "/dashboard/services";
const MODES: PaymentMode[] = ["none", "deposit", "full"];

function readService(formData: FormData) {
  const mode = String(formData.get("payment_mode")) as PaymentMode;
  return {
    name: String(formData.get("name") ?? "").trim(),
    duration_minutes: Number(formData.get("duration_minutes")),
    price: Number(formData.get("price")),
    payment_mode: MODES.includes(mode) ? mode : "none",
    deposit_amount: mode === "deposit" ? Number(formData.get("deposit_amount")) || null : null,
  };
}

function done(error: { message?: string; code?: string } | null): ServiceActionResult {
  if (error) return { ok: false, code: codeFromError(error) };
  revalidatePath(PAGE);
  return { ok: true };
}

export async function saveService(formData: FormData): Promise<ServiceActionResult> {
  const { supabase, provider } = await requireProvider();
  const id = String(formData.get("id") ?? "");
  const values = readService(formData);

  // RLS limits both statements to the provider's own services.
  const { error } = id
    ? await supabase.from("services").update(values).eq("id", id)
    : await supabase.from("services").insert({ ...values, provider_id: provider.id });
  return done(error);
}

export async function deleteService(id: string): Promise<ServiceActionResult> {
  const { supabase } = await requireProvider();
  // Bookings keep their own name / price snapshot; service_id becomes null.
  const { error } = await supabase.from("services").delete().eq("id", id);
  return done(error);
}

export async function setServiceActive(id: string, active: boolean): Promise<ServiceActionResult> {
  const { supabase } = await requireProvider();
  const { error } = await supabase.from("services").update({ is_active: active }).eq("id", id);
  return done(error);
}
