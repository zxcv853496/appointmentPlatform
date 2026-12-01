import { describe, expect, it } from "vitest";
import en from "../../messages/en.json";
import zh from "../../messages/zh-TW.json";
import { resolveLocale } from "./config";

describe("resolveLocale", () => {
  it("prefers the cookie", () => {
    expect(resolveLocale("en", "zh-TW,zh;q=0.9")).toBe("en");
    expect(resolveLocale("zh-TW", "en-US")).toBe("zh-TW");
  });

  it("uses English only when it is the top browser preference", () => {
    expect(resolveLocale(undefined, "en-US,en;q=0.9,zh-TW;q=0.8")).toBe("en");
    expect(resolveLocale(undefined, "zh-TW,zh;q=0.9,en;q=0.8")).toBe("zh-TW");
    expect(resolveLocale(undefined, "ja;q=0.5,en;q=0.9")).toBe("en");
  });

  it("falls back to Traditional Chinese", () => {
    expect(resolveLocale(undefined, null)).toBe("zh-TW");
    expect(resolveLocale("fr", "ja-JP")).toBe("zh-TW");
  });
});

const keys = (obj: object, prefix = ""): string[] =>
  Object.entries(obj).flatMap(([k, v]) =>
    v && typeof v === "object" ? keys(v, `${prefix}${k}.`) : [`${prefix}${k}`],
  );

describe("messages", () => {
  it("en and zh-TW have the same keys", () => {
    expect(keys(en).sort()).toEqual(keys(zh).sort());
  });
});
