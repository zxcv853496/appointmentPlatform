import { taipeiDateString } from "./time";
import type { BookingStatus } from "./types";

// Dashboard numbers. The platform never handles money, so "revenue" here is the
// service total of bookings the provider marked completed (what they actually earned),
// and "expected" is the total of still-active bookings.

export type StatsBooking = {
  starts_at: string;
  status: BookingStatus;
  service_name: string;
  service_price: number | null;
  amount_due: number;
};

const ACTIVE: BookingStatus[] = ["pending_payment", "payment_reported", "confirmed"];

/** Service total, falling back to the amount due for rows created before the price snapshot. */
const totalOf = (b: StatsBooking) => b.service_price ?? b.amount_due;
const monthOf = (b: StatsBooking) => taipeiDateString(new Date(b.starts_at)).slice(0, 7);

/** "YYYY-MM" for the given month and the `count - 1` months before it, oldest first. */
export function lastMonths(currentMonth: string, count: number): string[] {
  const [y, m] = currentMonth.split("-").map(Number);
  return Array.from({ length: count }, (_, i) => {
    const d = new Date(Date.UTC(y, m - 1 - (count - 1 - i), 1));
    return d.toISOString().slice(0, 7);
  });
}

export type DashboardStats = {
  monthly: { month: string; revenue: number; bookings: number }[];
  revenueThisMonth: number;
  revenueLastMonth: number;
  /** Active bookings later this month, by service total. */
  expectedThisMonth: number;
  /** No-shows / (completed + no-shows) this month; null when nothing has finished yet. */
  noShowRate: number | null;
  topServices: { name: string; revenue: number; count: number }[];
};

export function computeStats(bookings: StatsBooking[], now: Date, months = 6): DashboardStats {
  const currentMonth = taipeiDateString(now).slice(0, 7);
  const monthList = lastMonths(currentMonth, months);
  const byMonth = new Map(monthList.map((m) => [m, { month: m, revenue: 0, bookings: 0 }]));

  let expectedThisMonth = 0;
  let completedThisMonth = 0;
  let noShowsThisMonth = 0;
  const services = new Map<string, { name: string; revenue: number; count: number }>();

  for (const b of bookings) {
    const month = monthOf(b);
    const bucket = byMonth.get(month);
    if (!bucket) continue;

    if (b.status === "completed") {
      bucket.revenue += totalOf(b);
      bucket.bookings += 1;
      const s = services.get(b.service_name) ?? { name: b.service_name, revenue: 0, count: 0 };
      s.revenue += totalOf(b);
      s.count += 1;
      services.set(b.service_name, s);
    }

    if (month === currentMonth) {
      if (b.status === "completed") completedThisMonth += 1;
      if (b.status === "no_show") noShowsThisMonth += 1;
      if (ACTIVE.includes(b.status) && new Date(b.starts_at) >= now) expectedThisMonth += totalOf(b);
    }
  }

  const monthly = monthList.map((m) => byMonth.get(m)!);
  const finished = completedThisMonth + noShowsThisMonth;

  return {
    monthly,
    revenueThisMonth: monthly[monthly.length - 1].revenue,
    revenueLastMonth: monthly.length > 1 ? monthly[monthly.length - 2].revenue : 0,
    expectedThisMonth,
    noShowRate: finished > 0 ? noShowsThisMonth / finished : null,
    topServices: [...services.values()].sort((a, b) => b.revenue - a.revenue).slice(0, 5),
  };
}
