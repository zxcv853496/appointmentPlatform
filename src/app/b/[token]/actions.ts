"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { codeFromError } from "@/lib/messages";
import { notifyProvider } from "@/lib/notify";
import { createClient } from "@/lib/supabase/server";

export async function reportTransfer(formData: FormData) {
  const token = String(formData.get("token"));
  const supabase = await createClient();
  const { error } = await supabase.rpc("report_transfer", {
    p_token: token,
    p_last5: String(formData.get("last5") ?? "").trim(),
  });
  if (error) redirect(`/b/${token}?error=${codeFromError(error)}`);
  after(() => notifyProvider("reported", token));
  // TODO(email): notify provider (SPEC 3.3).
  revalidatePath(`/b/${token}`);
}

export async function cancelByCustomer(formData: FormData) {
  const token = String(formData.get("token"));
  const supabase = await createClient();
  const { error } = await supabase.rpc("cancel_booking_by_customer", { p_token: token });
  if (error) redirect(`/b/${token}?error=${codeFromError(error)}`);
  after(() => notifyProvider("cancelled", token));
  // TODO(email): notify provider (SPEC 3.3).
  revalidatePath(`/b/${token}`);
}
