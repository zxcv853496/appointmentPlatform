"use client";

import { createClient } from "@/lib/supabase/browser";
import { fitLongEdge, MAX_SOURCE_BYTES, MEDIA_BUCKET } from "@/lib/media";

// Browser side of photo uploads: decode, resize / crop, encode and upload.

export class UploadError extends Error {
  constructor(public code: "tooLarge" | "notImage" | "failed") {
    super(code);
  }
}

export function checkSource(file: File) {
  if (!file.type.startsWith("image/")) throw new UploadError("notImage");
  if (file.size > MAX_SOURCE_BYTES) throw new UploadError("tooLarge");
}

export async function loadImage(file: File): Promise<HTMLImageElement> {
  checkSource(file);
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    return img;
  } catch {
    URL.revokeObjectURL(url);
    throw new UploadError("notImage");
  }
}

/** Draws part of an image onto a canvas of the given size. */
export function drawToCanvas(
  img: HTMLImageElement,
  src: { sx: number; sy: number; sw: number; sh: number },
  width: number,
  height: number,
): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d")!;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, src.sx, src.sy, src.sw, src.sh, 0, 0, width, height);
  return canvas;
}

/** A whole photo scaled to the long edge (service photos are not cropped). */
export function resizeWhole(img: HTMLImageElement): HTMLCanvasElement {
  const { width, height } = fitLongEdge(img.naturalWidth, img.naturalHeight);
  return drawToCanvas(img, { sx: 0, sy: 0, sw: img.naturalWidth, sh: img.naturalHeight }, width, height);
}

function toBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
}

/** WebP where the browser can encode it (Safari can't), JPEG otherwise. */
async function encode(canvas: HTMLCanvasElement): Promise<{ blob: Blob; ext: "webp" | "jpg" }> {
  const webp = await toBlob(canvas, "image/webp", 0.82);
  if (webp && webp.type === "image/webp") return { blob: webp, ext: "webp" };
  const jpeg = await toBlob(canvas, "image/jpeg", 0.85);
  if (!jpeg) throw new UploadError("failed");
  return { blob: jpeg, ext: "jpg" };
}

/** Uploads to "<user id>/<prefix>-<random>.<ext>" and returns the stored path. */
export async function uploadCanvas(canvas: HTMLCanvasElement, prefix: string): Promise<string> {
  const supabase = createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) throw new UploadError("failed");

  const { blob, ext } = await encode(canvas);
  const path = `${userId}/${prefix}-${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from(MEDIA_BUCKET).upload(path, blob, {
    contentType: blob.type,
    cacheControl: "31536000",
    upsert: false,
  });
  if (error) throw new UploadError("failed");
  return path;
}

/** Best effort: removes files uploaded but never saved (dialog cancelled). */
export async function discardUploads(paths: string[]) {
  if (!paths.length) return;
  await createClient().storage.from(MEDIA_BUCKET).remove(paths).catch(() => undefined);
}
