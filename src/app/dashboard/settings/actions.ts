"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireProvider } from "@/lib/auth";
import { codeFromError } from "@/lib/messages";
import { withSlug } from "@/lib/slug";
import { addDays, taipeiInstant } from "@/lib/time";

const PAGE = "/dashboard/settings";

function done(error: { message?: string; code?: string } | null): never {
  if (error) redirect(`${PAGE}?error=${codeFromError(error)}`);
  revalidatePath(PAGE);
  redirect(`${PAGE}?notice=saved`);
}

const text = (formData: FormData, key: string) => String(formData.get(key) ?? "").trim() || null;

export async function saveProfile(formData: FormData) {
  const { supabase, provider } = await requireProvider();
  const values = {
    display_name: text(formData, "display_name"),
    buffer_minutes: Number(formData.get("buffer_minutes")),
    booking_window_days: Number(formData.get("booking_window_days")),
    min_notice_hours: Number(formData.get("min_notice_hours")),
    payment_deadline_hours: Number(formData.get("payment_deadline_hours")),
    cancel_deadline_hours: Number(formData.get("cancel_deadline_hours")),
    bank_name: text(formData, "bank_name"),
    bank_account: text(formData, "bank_account"),
    account_holder: text(formData, "account_holder"),
  };
  // A cleared booking URL gets a fresh random one instead of failing.
  const { error } = await withSlug(text(formData, "slug")?.toLowerCase() ?? "", (slug) =>
    supabase.from("providers").update({ ...values, slug }).eq("id", provider.id),
  );
  done(error);
}

export async function saveHours(formData: FormData) {
  const { supabase, provider } = await requireProvider();
  const open: { provider_id: string; weekday: number; start_time: string; end_time: string }[] = [];
  const closed: number[] = [];

  for (let weekday = 0; weekday < 7; weekday++) {
    const start = text(formData, `start_${weekday}`);
    const end = text(formData, `end_${weekday}`);
    if (formData.get(`open_${weekday}`) && start && end) {
      open.push({ provider_id: provider.id, weekday, start_time: start, end_time: end });
    } else {
      closed.push(weekday);
    }
  }

  const upsert = open.length
    ? await supabase.from("business_hours").upsert(open, { onConflict: "provider_id,weekday" })
    : { error: null };
  if (upsert.error) done(upsert.error);

  const { error } = await supabase
    .from("business_hours")
    .delete()
    .eq("provider_id", provider.id)
    .in("weekday", closed);
  done(error);
}

/** Whole-day time off, both dates inclusive, Taipei time. */
export async function addTimeOff(formData: FormData) {
  const { supabase, provider } = await requireProvider();
  const from = text(formData, "from");
  const to = text(formData, "to") ?? from;
  if (!from || !to || to < from) redirect(`${PAGE}?error=invalid_input`);

  const { error } = await supabase.from("time_off").insert({
    provider_id: provider.id,
    starts_at: taipeiInstant(from, 0).toISOString(),
    ends_at: taipeiInstant(addDays(to, 1), 0).toISOString(),
    note: text(formData, "note"),
  });
  done(error);
}

export async function deleteTimeOff(formData: FormData) {
  const { supabase } = await requireProvider();
  const { error } = await supabase.from("time_off").delete().eq("id", String(formData.get("id")));
  done(error);
}
