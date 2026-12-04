// Photos on the public booking page: service photos, the provider's avatar and cover.
// Files live in the public "media" bucket under "<provider id>/..." (see the
// booking_page_media migration); the database stores only the path.

export const MEDIA_BUCKET = "media";
export const MAX_SERVICE_IMAGES = 3;
export const MAX_DESCRIPTION = 500;
/** Largest file a provider can pick, before compression. */
export const MAX_SOURCE_BYTES = 10 * 1024 * 1024;

export type MediaKind = "avatar" | "cover";

/** Output size for each kind. Service photos keep their ratio within LONG_EDGE. */
export const MEDIA_SIZE = {
  avatar: { width: 512, height: 512 },
  cover: { width: 1800, height: 600 },
} as const;
export const LONG_EDGE = 1600;

/** Public URL of a stored path. */
export function mediaUrl(path: string): string {
  const base = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").replace(/\/$/, "");
  return `${base}/storage/v1/object/public/${MEDIA_BUCKET}/${path.split("/").map(encodeURIComponent).join("/")}`;
}

/** True when the path sits in this provider's own folder (paths come back from the browser). */
export function ownsPath(providerId: string, path: unknown): path is string {
  return (
    typeof path === "string" &&
    path.length <= 200 &&
    path.startsWith(`${providerId}/`) &&
    !path.includes("..") &&
    /^[0-9a-f-]+\/[a-z0-9/_-]+\.(webp|jpg|png)$/.test(path)
  );
}

/** Reads the image_paths field the service dialog sends (a JSON array). */
export function readImagePaths(providerId: string, raw: FormDataEntryValue | null): string[] | null {
  try {
    const value: unknown = JSON.parse(String(raw ?? "[]"));
    if (!Array.isArray(value) || value.length > MAX_SERVICE_IMAGES) return null;
    if (!value.every((p) => ownsPath(providerId, p))) return null;
    return [...new Set(value as string[])];
  } catch {
    return null;
  }
}

export type CropView = {
  /** Frame size on screen. */
  frameW: number;
  frameH: number;
  /** Natural image size. */
  imageW: number;
  imageH: number;
  /** 1 = the image just covers the frame. */
  zoom: number;
  /** Image top-left corner relative to the frame, in screen pixels. */
  x: number;
  y: number;
};

/** Smallest scale at which the image covers the frame. */
export function coverScale(v: Pick<CropView, "frameW" | "frameH" | "imageW" | "imageH">): number {
  return Math.max(v.frameW / v.imageW, v.frameH / v.imageH);
}

/** Keeps the image covering the frame: no empty edges. */
export function clampOffset(v: CropView): { x: number; y: number } {
  const scale = coverScale(v) * v.zoom;
  const w = v.imageW * scale;
  const h = v.imageH * scale;
  return {
    x: Math.min(0, Math.max(v.frameW - w, v.x)),
    y: Math.min(0, Math.max(v.frameH - h, v.y)),
  };
}

/** Part of the natural image that is inside the frame. */
export function cropRect(v: CropView): { sx: number; sy: number; sw: number; sh: number } {
  const scale = coverScale(v) * v.zoom;
  const { x, y } = clampOffset(v);
  return { sx: (0 - x) / scale, sy: (0 - y) / scale, sw: v.frameW / scale, sh: v.frameH / scale };
}

/** Size that fits within a long edge, never upscaling. */
export function fitLongEdge(w: number, h: number, longEdge = LONG_EDGE): { width: number; height: number } {
  const ratio = Math.min(1, longEdge / Math.max(w, h));
  return { width: Math.round(w * ratio), height: Math.round(h * ratio) };
}
