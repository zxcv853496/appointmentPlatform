import { parseHm, taipeiInstant, weekdayOf } from "./time";

export type BusinessHours = { weekday: number; start_time: string; end_time: string };
export type Range = { start: string | Date; end: string | Date };

export type SlotInput = {
  /** Taipei local date, "YYYY-MM-DD". */
  date: string;
  durationMinutes: number;
  bufferMinutes: number;
  hours: BusinessHours[];
  timeOff: Range[];
  /** Occupied ranges from existing bookings, already extended by their buffer. */
  busy: Range[];
  now: Date;
  stepMinutes?: number;
};

const overlaps = (aStart: number, aEnd: number, r: Range) =>
  aStart < new Date(r.end).getTime() && new Date(r.start).getTime() < aEnd;

export type Slot = { start: Date; booked: boolean };

/**
 * Every future start time on the day's grid, marking the ones that collide with
 * an existing booking (so the page can grey them out instead of hiding them).
 * Past times and time off are left out. Mirrors the checks in create_booking();
 * the database stays the source of truth for double booking.
 */
export function computeSlotGrid(input: SlotInput): Slot[] {
  const { date, durationMinutes, bufferMinutes, timeOff, busy, now } = input;
  const step = input.stepMinutes ?? 30;
  const hours = input.hours.find((h) => h.weekday === weekdayOf(date));
  if (!hours) return [];

  const open = parseHm(hours.start_time);
  const close = parseHm(hours.end_time);
  const slots: Slot[] = [];

  for (let m = open; m + durationMinutes <= close; m += step) {
    const start = taipeiInstant(date, m);
    const startMs = start.getTime();
    if (startMs <= now.getTime()) continue;

    const endMs = startMs + durationMinutes * 60_000;
    const blockedMs = endMs + bufferMinutes * 60_000;
    if (timeOff.some((r) => overlaps(startMs, endMs, r))) continue;

    slots.push({ start, booked: busy.some((r) => overlaps(startMs, blockedMs, r)) });
  }

  return slots;
}

/** Bookable start times for one day. */
export function computeSlots(input: SlotInput): Date[] {
  return computeSlotGrid(input)
    .filter((s) => !s.booked)
    .map((s) => s.start);
}
