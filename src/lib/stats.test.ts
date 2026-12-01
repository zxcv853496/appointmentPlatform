import { describe, expect, it } from "vitest";
import { computeStats, lastMonths, type StatsBooking } from "./stats";

const b = (starts_at: string, status: StatsBooking["status"], price: number | null, name = "凝膠"): StatsBooking => ({
  starts_at,
  status,
  service_name: name,
  service_price: price,
  amount_due: price === null ? 300 : 0,
});

describe("lastMonths", () => {
  it("lists months oldest first across a year boundary", () => {
    expect(lastMonths("2026-02", 4)).toEqual(["2025-11", "2025-12", "2026-01", "2026-02"]);
  });
});

describe("computeStats", () => {
  const now = new Date("2026-12-15T12:00:00+08:00");

  it("counts revenue only from completed bookings, by Taipei month", () => {
    const stats = computeStats(
      [
        b("2026-12-01T10:00:00+08:00", "completed", 1200),
        // 2026-11-30 23:30 Taipei, still November there.
        b("2026-11-30T15:30:00Z", "completed", 800),
        b("2026-12-02T10:00:00+08:00", "cancelled", 999),
        b("2026-12-03T10:00:00+08:00", "no_show", 500),
        b("2026-12-04T10:00:00+08:00", "completed", null), // old row: falls back to amount_due
      ],
      now,
    );
    expect(stats.revenueThisMonth).toBe(1500);
    expect(stats.revenueLastMonth).toBe(800);
    expect(stats.monthly.map((m) => m.month)).toEqual([
      "2026-07",
      "2026-08",
      "2026-09",
      "2026-10",
      "2026-11",
      "2026-12",
    ]);
    expect(stats.noShowRate).toBeCloseTo(1 / 3);
  });

  it("sums expected revenue from active bookings later this month", () => {
    const stats = computeStats(
      [
        b("2026-12-20T10:00:00+08:00", "confirmed", 1000),
        b("2026-12-21T10:00:00+08:00", "pending_payment", 600),
        b("2026-12-10T10:00:00+08:00", "confirmed", 700), // already past
        b("2027-01-05T10:00:00+08:00", "confirmed", 900), // next month
      ],
      now,
    );
    expect(stats.expectedThisMonth).toBe(1600);
    expect(stats.noShowRate).toBeNull();
  });

  it("ranks services by completed revenue", () => {
    const stats = computeStats(
      [
        b("2026-12-01T10:00:00+08:00", "completed", 500, "A"),
        b("2026-12-02T10:00:00+08:00", "completed", 500, "A"),
        b("2026-12-03T10:00:00+08:00", "completed", 1200, "B"),
      ],
      now,
    );
    expect(stats.topServices).toEqual([
      { name: "B", revenue: 1200, count: 1 },
      { name: "A", revenue: 1000, count: 2 },
    ]);
  });
});
