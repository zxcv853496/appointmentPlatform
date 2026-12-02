"use server";

import { redirect } from "next/navigation";
import { after } from "next/server";
import { getLocale } from "next-intl/server";
import { codeFromError } from "@/lib/messages";
import { onBookingCreated } from "@/lib/notify";
import { createClient } from "@/lib/supabase/server";

export async function createBooking(formData: FormData) {
  const get = (key: string) => String(formData.get(key) ?? "").trim();
  const slug = get("slug");
  const supabase = await createClient();

  const { data: token, error } = await supabase.rpc("create_booking", {
    p_slug: slug,
    p_service_id: get("service_id"),
    p_starts_at: get("starts_at"),
    p_customer_name: get("name"),
    p_customer_phone: get("phone").replace(/[\s-]/g, ""),
    p_customer_email: get("email"),
    // Remember the customer's language for future emails.
    p_locale: await getLocale(),
  });

  if (error || !token) {
    const q = new URLSearchParams({ service: get("service_id"), date: get("date"), error: codeFromError(error) });
    redirect(`/${encodeURIComponent(slug)}?${q}`);
  }

  // LINE + email to the provider and a confirmation email to the customer,
  // after the response is sent.
  after(() => onBookingCreated(token as string));
  redirect(`/b/${token}`);
}
