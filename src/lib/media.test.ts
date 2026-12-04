import { describe, expect, it } from "vitest";
import { clampOffset, cropRect, fitLongEdge, ownsPath, readImagePaths } from "./media";

const ID = "6b1f6a8e-1234-4cde-9abc-0123456789ab";

describe("ownsPath", () => {
  it("accepts files in the provider's folder", () => {
    expect(ownsPath(ID, `${ID}/services/abc-123.webp`)).toBe(true);
    expect(ownsPath(ID, `${ID}/avatar-abc.jpg`)).toBe(true);
  });
  it("rejects other folders and odd paths", () => {
    expect(ownsPath(ID, `00000000-0000-0000-0000-000000000000/a.webp`)).toBe(false);
    expect(ownsPath(ID, `${ID}/../x/a.webp`)).toBe(false);
    expect(ownsPath(ID, `${ID}/a.svg`)).toBe(false);
    expect(ownsPath(ID, 42)).toBe(false);
  });
});

describe("readImagePaths", () => {
  it("parses up to three owned paths", () => {
    expect(readImagePaths(ID, JSON.stringify([`${ID}/s/a.webp`]))).toEqual([`${ID}/s/a.webp`]);
    expect(readImagePaths(ID, null)).toEqual([]);
  });
  it("rejects too many, foreign or broken input", () => {
    const four = [1, 2, 3, 4].map((n) => `${ID}/s/${n}.webp`);
    expect(readImagePaths(ID, JSON.stringify(four))).toBeNull();
    expect(readImagePaths(ID, JSON.stringify(["x/a.webp"]))).toBeNull();
    expect(readImagePaths(ID, "{")).toBeNull();
  });
});

describe("crop", () => {
  const base = { frameW: 300, frameH: 100, imageW: 1200, imageH: 800, zoom: 1, x: 0, y: 0 };

  it("covers the frame and crops the centre band when centred", () => {
    // Scale 0.25: the image is 300 x 200 on screen; centred means y = -50.
    expect(cropRect({ ...base, y: -50 })).toEqual({ sx: 0, sy: 200, sw: 1200, sh: 400 });
  });

  it("never leaves empty edges", () => {
    expect(clampOffset({ ...base, x: 40, y: -500 })).toEqual({ x: 0, y: -100 });
  });

  it("zooming in narrows the source area", () => {
    const r = cropRect({ ...base, zoom: 2 });
    expect(r.sw).toBe(600);
    expect(r.sh).toBe(200);
  });
});

describe("fitLongEdge", () => {
  it("scales down large photos and leaves small ones", () => {
    expect(fitLongEdge(4000, 3000)).toEqual({ width: 1600, height: 1200 });
    expect(fitLongEdge(800, 600)).toEqual({ width: 800, height: 600 });
  });
});
