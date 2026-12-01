import { describe, expect, it } from "vitest";
import { runChecks } from "./validation";

const form = (entries: Record<string, string>) => {
  const fd = new FormData();
  Object.entries(entries).forEach(([k, v]) => fd.append(k, v));
  return fd;
};

describe("deposit check", () => {
  it("requires a deposit only for deposit mode", () => {
    expect(runChecks(form({ payment_mode: "none", price: "100" }), ["deposit"])).toEqual({});
    expect(runChecks(form({ payment_mode: "deposit", price: "100", deposit_amount: "" }), ["deposit"])).toEqual({
      deposit_amount: { key: "depositRequired" },
    });
  });

  it("rejects a deposit above the price", () => {
    expect(runChecks(form({ payment_mode: "deposit", price: "100", deposit_amount: "300" }), ["deposit"])).toEqual({
      deposit_amount: { key: "depositTooHigh" },
    });
    expect(runChecks(form({ payment_mode: "deposit", price: "300", deposit_amount: "300" }), ["deposit"])).toEqual({});
  });
});

describe("hours check", () => {
  it("only checks open days and needs start before end", () => {
    const fd = form({ open_1: "on", start_1: "18:00", end_1: "10:00", start_2: "18:00", end_2: "10:00" });
    expect(runChecks(fd, ["hours"])).toEqual({ end_1: { key: "timeRange" } });
  });
});

describe("dateRange check", () => {
  it("needs a start and an end not before it", () => {
    expect(runChecks(form({ from: "", to: "" }), ["dateRange"])).toEqual({ from: { key: "required" } });
    expect(runChecks(form({ from: "2026-12-10", to: "2026-12-09" }), ["dateRange"])).toEqual({
      to: { key: "dateRange" },
    });
    expect(runChecks(form({ from: "2026-12-10", to: "" }), ["dateRange"])).toEqual({});
  });
});
