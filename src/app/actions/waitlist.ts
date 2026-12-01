"use server";

import { redirect } from "next/navigation";
import { getLocale } from "next-intl/server";
import { codeFromError } from "@/lib/messages";
import { createClient } from "@/lib/supabase/server";

export async function joinWaitlist(formData: FormData) {
  const supabase = await createClient();
  const { error } = await supabase.rpc("join_waitlist", {
    p_email: String(formData.get("email") ?? ""),
    p_ig_handle: String(formData.get("ig_handle") ?? ""),
    p_occupation: String(formData.get("occupation") ?? ""),
    p_early_bird: formData.get("early_bird") === "on",
    p_locale: await getLocale(),
  });

  // Same message whether or not the email was already listed.
  const q = error ? `error=${codeFromError(error)}` : "notice=waitlist_ok";
  redirect(`/?${q}#waitlist`);
}
