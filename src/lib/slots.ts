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

/**
 * Bookable start times for one day. Mirrors the checks in create_booking();
 * the database stays the source of truth for double booking.
 */
export function computeSlots(input: SlotInput): Date[] {
  const { date, durationMinutes, bufferMinutes, timeOff, busy, now } = input;
  const step = input.stepMinutes ?? 30;
  const hours = input.hours.find((h) => h.weekday === weekdayOf(date));
  if (!hours) return [];

  const open = parseHm(hours.start_time);
  const close = parseHm(hours.end_time);
  const slots: Date[] = [];

  for (let m = open; m + durationMinutes <= close; m += step) {
    const start = taipeiInstant(date, m);
    const startMs = start.getTime();
    if (startMs <= now.getTime()) continue;

    const endMs = startMs + durationMinutes * 60_000;
    const blockedMs = endMs + bufferMinutes * 60_000;
    if (timeOff.some((r) => overlaps(startMs, endMs, r))) continue;
    if (busy.some((r) => overlaps(startMs, blockedMs, r))) continue;

    slots.push(start);
  }

  return slots;
}
