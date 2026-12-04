"use server";

import { revalidatePath } from "next/cache";
import { requireProvider } from "@/lib/auth";
import { MAX_DESCRIPTION, MEDIA_BUCKET, readImagePaths } from "@/lib/media";
import { codeFromError, type NoticeCode } from "@/lib/messages";
import type { PaymentMode } from "@/lib/types";

// Called from the services dialog; results drive a snackbar instead of a redirect.
export type ServiceActionResult = { ok: true } | { ok: false; code: NoticeCode };

const PAGE = "/dashboard/services";
const MODES: PaymentMode[] = ["none", "deposit", "full"];

function readService(formData: FormData) {
  const mode = String(formData.get("payment_mode")) as PaymentMode;
  return {
    name: String(formData.get("name") ?? "").trim(),
    description: String(formData.get("description") ?? "").trim().slice(0, MAX_DESCRIPTION) || null,
    duration_minutes: Number(formData.get("duration_minutes")),
    price: Number(formData.get("price")),
    payment_mode: MODES.includes(mode) ? mode : "none",
    deposit_amount: mode === "deposit" ? Number(formData.get("deposit_amount")) || null : null,
  };
}

function done(error: { message?: string; code?: string } | null, slug?: string): ServiceActionResult {
  if (error) return { ok: false, code: codeFromError(error) };
  revalidatePath(PAGE);
  if (slug) revalidatePath(`/${slug}`);
  return { ok: true };
}

export async function saveService(formData: FormData): Promise<ServiceActionResult> {
  const { supabase, provider } = await requireProvider();
  const id = String(formData.get("id") ?? "");
  const image_paths = readImagePaths(provider.id, formData.get("image_paths"));
  if (!image_paths) return { ok: false, code: "invalid_input" };
  const values = { ...readService(formData), image_paths };

  // Photos taken off the service are deleted once the new list is saved.
  const before = id ? await imagesOf(supabase, id) : [];

  // RLS limits both statements to the provider's own services.
  const { error } = id
    ? await supabase.from("services").update(values).eq("id", id)
    : await supabase.from("services").insert({ ...values, provider_id: provider.id });
  if (!error) await removeFiles(supabase, before.filter((p) => !image_paths.includes(p)));
  return done(error, provider.slug);
}

export async function deleteService(id: string): Promise<ServiceActionResult> {
  const { supabase, provider } = await requireProvider();
  const images = await imagesOf(supabase, id);
  // Bookings keep their own name / price snapshot; service_id becomes null.
  const { error } = await supabase.from("services").delete().eq("id", id);
  if (!error) await removeFiles(supabase, images);
  return done(error, provider.slug);
}

type Client = Awaited<ReturnType<typeof requireProvider>>["supabase"];

async function imagesOf(supabase: Client, id: string): Promise<string[]> {
  const { data } = await supabase.from("services").select("image_paths").eq("id", id).maybeSingle<{ image_paths: string[] | null }>();
  return data?.image_paths ?? [];
}

/** Storage policies limit this to the provider's own folder. */
async function removeFiles(supabase: Client, paths: string[]) {
  if (paths.length) await supabase.storage.from(MEDIA_BUCKET).remove(paths);
}

export async function setServiceActive(id: string, active: boolean): Promise<ServiceActionResult> {
  const { supabase } = await requireProvider();
  const { error } = await supabase.from("services").update({ is_active: active }).eq("id", id);
  return done(error);
}
