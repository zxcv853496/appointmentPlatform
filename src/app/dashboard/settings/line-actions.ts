"use server";

import { revalidatePath } from "next/cache";
import { getTranslations } from "next-intl/server";
import { requireProvider } from "@/lib/auth";
import { lineConfigured, pushMessage } from "@/lib/line";

export type LineCodeResult = { ok: true; code: string; expiresAt: string } | { ok: false };

/** New 8-character link code, valid for 15 minutes. */
export async function createLineCode(): Promise<LineCodeResult> {
  const { supabase } = await requireProvider();
  const { data, error } = await supabase.rpc("create_line_link_code");
  if (error || !data) return { ok: false };
  const { code, expires_at } = data as { code: string; expires_at: string };
  return { ok: true, code, expiresAt: expires_at };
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
