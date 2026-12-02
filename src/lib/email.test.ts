import { describe, expect, it } from "vitest";
import { renderEmail } from "./email";

describe("renderEmail", () => {
  const { html, text } = renderEmail({
    brand: "約好",
    title: "預約成功",
    intro: "Hi <script>",
    rows: [["服務", "凝膠 & 保養"]],
    button: { label: "查看預約", url: "https://example.com/b/abc?x=1&y=2" },
    footer: "footer",
  });

  it("escapes user text in HTML", () => {
    expect(html).toContain("Hi &lt;script&gt;");
    expect(html).toContain("凝膠 &amp; 保養");
    expect(html).not.toContain("<script>");
  });

  it("includes a plain-text version with the link", () => {
    expect(text).toContain("服務：凝膠 & 保養");
    expect(text).toContain("查看預約：https://example.com/b/abc?x=1&y=2");
  });
});
