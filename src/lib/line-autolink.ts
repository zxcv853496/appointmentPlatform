import type { SupabaseClient } from "@supabase/supabase-js";
import { isFriend, lineConfigured } from "@/lib/line";
import { lineUserIdOf } from "@/lib/oauth";

/**
 * After a LINE sign-in or onboarding: link LINE notifications if the provider signed in
 * with LINE and already has the official account as a friend. Never throws; the
 * webhook's follow event covers people who add the friend later.
 */
export async function autoLinkLine(supabase: SupabaseClient): Promise<void> {
  if (!lineConfigured()) return;
  try {
    const { data } = await supabase.auth.getUser();
    const lineUserId = lineUserIdOf(data.user?.identities);
    if (!lineUserId || !(await isFriend(lineUserId))) return;
    const { error } = await supabase.rpc("link_line_from_login");
    if (error) console.error("[line autolink]", error.code, error.message);
  } catch (error) {
    console.error("[line autolink]", error instanceof Error ? error.message : error);
  }
}
