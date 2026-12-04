import { createBrowserClient } from "@supabase/ssr";

/** Supabase client for Client Components (photo uploads go straight to Storage). */
export function createClient() {
  return createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
}
