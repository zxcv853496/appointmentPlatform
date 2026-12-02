import { describe, expect, it } from "vitest";
import { computeSlotGrid, computeSlots, type SlotInput } from "./slots";
import { formatDateTime, formatTime } from "./time";

// 2026-12-07 is a Monday.
const base: SlotInput = {
  date: "2026-12-07",
  durationMinutes: 60,
  bufferMinutes: 0,
  hours: [{ weekday: 1, start_time: "10:00", end_time: "13:00" }],
  timeOff: [],
  busy: [],
  now: new Date("2026-12-01T00:00:00+08:00"),
};

const times = (input: SlotInput) => computeSlots(input).map((d) => formatTime(d));

describe("computeSlots", () => {
  it("cuts slots within business hours on the step grid", () => {
    expect(times(base)).toEqual(["10:00", "10:30", "11:00", "11:30", "12:00"]);
  });

  it("returns nothing on a closed weekday", () => {
    expect(times({ ...base, date: "2026-12-08" })).toEqual([]);
  });

  it("skips slots that are already past", () => {
    expect(times({ ...base, now: new Date("2026-12-07T10:45:00+08:00") })).toEqual([
      "11:00",
      "11:30",
      "12:00",
    ]);
  });

  it("blocks slots overlapping a booking including the new slot's buffer", () => {
    const busy = [{ start: "2026-12-07T11:00:00+08:00", end: "2026-12-07T12:00:00+08:00" }];
    // 10:00–11:00 touches the booking but doesn't overlap it.
    expect(times({ ...base, busy })).toEqual(["10:00", "12:00"]);
    // With a 15 min buffer, 10:00 would be blocked until 11:15.
    expect(times({ ...base, busy, bufferMinutes: 15 })).toEqual(["12:00"]);
    expect(times({ ...base, busy: [{ ...busy[0], start: "2026-12-07T11:15:00+08:00" }], bufferMinutes: 15 }))
      .toEqual(["10:00", "12:00"]);
  });

  it("keeps booked times on the grid, marked as booked", () => {
    const busy = [{ start: "2026-12-07T11:00:00+08:00", end: "2026-12-07T12:00:00+08:00" }];
    const grid = computeSlotGrid({ ...base, busy }).map((s) => `${formatTime(s.start)}${s.booked ? "x" : ""}`);
    expect(grid).toEqual(["10:00", "10:30x", "11:00x", "11:30x", "12:00"]);
  });

  it("blocks time off", () => {
    const timeOff = [{ start: "2026-12-07T00:00:00+08:00", end: "2026-12-07T11:30:00+08:00" }];
    expect(times({ ...base, timeOff })).toEqual(["11:30", "12:00"]);
  });

  it("allows a booking that ends at midnight", () => {
    const hours = [{ weekday: 1, start_time: "22:00", end_time: "24:00" }];
    expect(times({ ...base, hours })).toEqual(["22:00", "22:30", "23:00"]);
  });
});

describe("formatDateTime", () => {
  it("formats in Asia/Taipei", () => {
    expect(formatDateTime("2026-12-07T02:30:00Z", "zh-TW")).toBe("12/7（一） 10:30");
    expect(formatDateTime("2026-12-07T02:30:00Z", "en")).toBe("Mon, Dec 7, 10:30");
  });
});
