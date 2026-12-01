import { describe, expect, it } from "vitest";
import { buildIcs, escapeText, foldLine } from "./ics";

describe("buildIcs", () => {
  const ics = buildIcs({
    uid: "abc@booking",
    start: new Date("2026-12-07T10:30:00+08:00"),
    end: new Date("2026-12-07T11:30:00+08:00"),
    summary: "手部凝膠, Amy 美甲",
    description: "Line one\nLine two",
    url: "https://example.com/b/abc",
    stamp: new Date("2026-12-01T00:00:00Z"),
  });

  it("writes UTC times and CRLF line endings", () => {
    expect(ics).toContain("DTSTART:20261207T023000Z\r\n");
    expect(ics).toContain("DTEND:20261207T033000Z\r\n");
    expect(ics).toContain("DTSTAMP:20261201T000000Z\r\n");
    expect(ics.split("\r\n")[0]).toBe("BEGIN:VCALENDAR");
    expect(ics.endsWith("END:VCALENDAR\r\n")).toBe(true);
  });

  it("escapes text values", () => {
    expect(ics).toContain("SUMMARY:手部凝膠\\, Amy 美甲");
    expect(ics).toContain("DESCRIPTION:Line one\\nLine two");
    expect(escapeText("a;b\\c")).toBe("a\\;b\\\\c");
  });
});

describe("foldLine", () => {
  it("keeps every physical line within 75 octets", () => {
    const folded = foldLine(`DESCRIPTION:${"預約".repeat(60)}`);
    for (const line of folded.split("\r\n")) {
      expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75);
    }
    expect(folded.split("\r\n").slice(1).every((l) => l.startsWith(" "))).toBe(true);
  });
});
