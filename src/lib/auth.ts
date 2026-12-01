import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Provider } from "@/lib/types";

export async function requireUser() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) redirect("/login");
  return { supabase, userId: data.claims.sub as string };
}

/** Logged-in user who has finished onboarding (has a providers row). */
export async function requireProvider() {
  const { supabase, userId } = await requireUser();
  const { data: provider } = await supabase
    .from("providers")
    .select("*")
    .eq("id", userId)
    .maybeSingle<Provider>();
  if (!provider) redirect("/onboarding");
  return { supabase, provider };
}
