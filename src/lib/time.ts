// Asia/Taipei has no DST, so a fixed +08:00 offset is exact.
const TAIPEI_OFFSET_MS = 8 * 60 * 60 * 1000;
const WEEKDAYS = ["日", "一", "二", "三", "四", "五", "六"];

/** "YYYY-MM-DD" of the given instant in Taipei. */
export function taipeiDateString(instant: Date): string {
  return new Date(instant.getTime() + TAIPEI_OFFSET_MS).toISOString().slice(0, 10);
}

/** 0 = Sunday ... 6 = Saturday, matching Postgres extract(dow). */
export function weekdayOf(dateString: string): number {
  return new Date(`${dateString}T00:00:00Z`).getUTCDay();
}

/** Instant for a Taipei local date plus minutes after midnight. */
export function taipeiInstant(dateString: string, minutes: number): Date {
  return new Date(Date.parse(`${dateString}T00:00:00+08:00`) + minutes * 60_000);
}

/** "HH:MM" -> minutes after midnight ("24:00" -> 1440). */
export function parseHm(hm: string): number {
  const [h, m] = hm.split(":").map(Number);
  return h * 60 + m;
}

/** Adds days to a "YYYY-MM-DD" string. */
export function addDays(dateString: string, days: number): string {
  const d = new Date(`${dateString}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** "12/8（一）" */
export function formatDateLabel(dateString: string): string {
  const [, m, d] = dateString.split("-").map(Number);
  return `${m}/${d}（${WEEKDAYS[weekdayOf(dateString)]}）`;
}

/** "10:30" in Taipei. */
export function formatTime(instant: Date | string): string {
  return new Date(new Date(instant).getTime() + TAIPEI_OFFSET_MS).toISOString().slice(11, 16);
}

/** "12/8（一）10:30" in Taipei. */
export function formatDateTime(instant: Date | string): string {
  const date = new Date(instant);
  return `${formatDateLabel(taipeiDateString(date))} ${formatTime(date)}`;
}
