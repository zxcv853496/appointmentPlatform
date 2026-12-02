import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import { parseLinkCode, verifySignature } from "./line";

describe("verifySignature", () => {
  const secret = "test-secret";
  const body = JSON.stringify({ events: [] });
  const good = createHmac("sha256", secret).update(body).digest("base64");

  it("accepts the right signature", () => {
    expect(verifySignature(body, good, secret)).toBe(true);
  });

  it("rejects a wrong, missing or tampered signature", () => {
    expect(verifySignature(body, null, secret)).toBe(false);
    expect(verifySignature(body, "AAAA", secret)).toBe(false);
    expect(verifySignature(body + " ", good, secret)).toBe(false);
    expect(verifySignature(body, good, "other-secret")).toBe(false);
  });
});

describe("parseLinkCode", () => {
  it("normalises dashes, spaces and case", () => {
    expect(parseLinkCode("myeh-bgx4")).toBe("MYEHBGX4");
    expect(parseLinkCode(" MYEH BGX4 ")).toBe("MYEHBGX4");
  });

  it("ignores ordinary chat text", () => {
    expect(parseLinkCode("你好")).toBeNull();
    expect(parseLinkCode("MYEHBGX")).toBeNull();
    expect(parseLinkCode("MYEHBGX0")).toBeNull(); // 0 is not in the alphabet
  });
});
