import { describe, expect, it } from "vitest";
import { randomSlug, SLUG_PATTERN, withSlug } from "./slug";

describe("randomSlug", () => {
  it("always matches the slug rules and varies", () => {
    const re = new RegExp(`^${SLUG_PATTERN}$`);
    const seen = new Set(Array.from({ length: 200 }, () => randomSlug()));
    for (const slug of seen) expect(slug).toMatch(re);
    expect(seen.size).toBeGreaterThan(190);
  });
});

describe("withSlug", () => {
  it("uses what the user typed and does not retry it", async () => {
    const tried: string[] = [];
    const result = await withSlug("amy-nail", async (slug) => {
      tried.push(slug);
      return { error: { code: "23505" } };
    });
    expect(tried).toEqual(["amy-nail"]);
    expect(result.error?.code).toBe("23505");
  });

  it("generates a random slug when empty and retries collisions", async () => {
    const tried: string[] = [];
    const result = await withSlug("", async (slug) => {
      tried.push(slug);
      return { error: tried.length < 2 ? { code: "23505" } : null };
    });
    expect(tried).toHaveLength(2);
    expect(tried.every((s) => s.startsWith("studio-"))).toBe(true);
    expect(result.error).toBeNull();
  });
});
