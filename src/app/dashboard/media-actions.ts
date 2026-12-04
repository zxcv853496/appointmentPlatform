"use server";

import { revalidatePath } from "next/cache";
import { requireProvider } from "@/lib/auth";
import { MEDIA_BUCKET, ownsPath, type MediaKind } from "@/lib/media";
import { codeFromError, type NoticeCode } from "@/lib/messages";

export type MediaActionResult = { ok: true } | { ok: false; code: NoticeCode };

const COLUMN = { avatar: "avatar_path", cover: "cover_path" } as const;

/** Sets (path) or removes (null) the avatar or cover photo; the old file is deleted. */
export async function setProviderMedia(kind: MediaKind, path: string | null): Promise<MediaActionResult> {
  const { supabase, provider } = await requireProvider();
  if (!(kind in COLUMN) || (path !== null && !ownsPath(provider.id, path))) {
    return { ok: false, code: "invalid_input" };
  }
  const column = COLUMN[kind];
  const old = provider[column];

  const { error } = await supabase.from("providers").update({ [column]: path }).eq("id", provider.id);
  if (error) return { ok: false, code: codeFromError(error) };

  if (old && old !== path) await supabase.storage.from(MEDIA_BUCKET).remove([old]);
  revalidatePath(`/${provider.slug}`);
  revalidatePath("/dashboard/settings");
  return { ok: true };
}
