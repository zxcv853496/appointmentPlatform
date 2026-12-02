import { createClient } from "@supabase/supabase-js";

export function adminConfigured(): boolean {
  return !!process.env.SUPABASE_SERVICE_ROLE_KEY;
}

/** Service role client. Bypasses RLS: only for cron jobs and notifications, never with user input. */
export function createAdminClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
}
