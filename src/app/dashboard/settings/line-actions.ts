"use server";

import { revalidatePath } from "next/cache";
import { getTranslations } from "next-intl/server";
import { requireProvider } from "@/lib/auth";
import { isFriend, lineConfigured, pushMessage } from "@/lib/line";
import { lineUserIdOf } from "@/lib/oauth";

export type LineCodeResult = { ok: true; code: string; expiresAt: string } | { ok: false };

/** New 8-character link code, valid for 15 minutes. */
export async function createLineCode(): Promise<LineCodeResult> {
  const { supabase } = await requireProvider();
  const { data, error } = await supabase.rpc("create_line_link_code");
  if (error || !data) return { ok: false };
  const { code, expires_at } = data as { code: string; expires_at: string };
  return { ok: true, code, expiresAt: expires_at };
}

export type LineLoginLinkResult = "linked" | "not_friend" | "no_login" | "taken" | "failed";

/** One-button link for providers who sign in with LINE: uses their sign-in LINE id. */
export async function linkLineFromLogin(): Promise<LineLoginLinkResult> {
  const { supabase } = await requireProvider();
  if (!lineConfigured()) return "failed";
  const { data } = await supabase.auth.getUser();
  const lineUserId = lineUserIdOf(data.user);
  if (!lineUserId) return "no_login";
  try {
    if (!(await isFriend(lineUserId))) return "not_friend";
  } catch (error) {
    console.error("[line link button]", error instanceof Error ? error.message : error);
    return "failed";
  }
  const { data: status, error } = await supabase.rpc("link_line_from_login_button");
  if (error) {
    console.error("[line link button]", error.code, error.message);
    return "failed";
  }
  revalidatePath("/dashboard/settings");
  return status === "linked" || status === "taken" || status === "no_login" ? status : "failed";
}

export async function unlinkLine(): Promise<{ ok: boolean }> {
  const { supabase } = await requireProvider();
  const { error } = await supabase.rpc("unlink_line");
  revalidatePath("/dashboard/settings");
  return { ok: !error };
}

export async function sendLineTest(): Promise<{ ok: boolean }> {
  const { provider } = await requireProvider();
  if (!lineConfigured() || !provider.line_user_id) return { ok: false };
  const t = await getTranslations({ locale: provider.locale, namespace: "line" });
  try {
    await pushMessage(provider.line_user_id, [{ type: "text", text: t("test", { name: provider.display_name }) }]);
    return { ok: true };
  } catch (error) {
    console.error("[line test]", error instanceof Error ? error.message : error);
    return { ok: false };
  }
}
