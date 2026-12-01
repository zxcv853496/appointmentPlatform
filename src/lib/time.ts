import type { AppLocale } from "@/i18n/config";

// Asia/Taipei has no DST, so a fixed +08:00 offset is exact.
// Every locale shows Taipei time.
const TAIPEI_OFFSET_MS = 8 * 60 * 60 * 1000;
const ZH_WEEKDAYS = ["日", "一", "二", "三", "四", "五", "六"];
const EN_WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const EN_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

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

/** zh-TW "12/8（一）", en "Mon, Dec 8". */
export function formatDateLabel(dateString: string, locale: AppLocale = "zh-TW"): string {
  const [, m, d] = dateString.split("-").map(Number);
  const weekday = weekdayOf(dateString);
  return locale === "en"
    ? `${EN_WEEKDAYS[weekday]}, ${EN_MONTHS[m - 1]} ${d}`
    : `${m}/${d}（${ZH_WEEKDAYS[weekday]}）`;
}

/** "10:30" in Taipei. */
export function formatTime(instant: Date | string): string {
  return new Date(new Date(instant).getTime() + TAIPEI_OFFSET_MS).toISOString().slice(11, 16);
}

/** zh-TW "12/8（一） 10:30", en "Mon, Dec 8, 10:30", in Taipei. */
export function formatDateTime(instant: Date | string, locale: AppLocale = "zh-TW"): string {
  const date = new Date(instant);
  const label = formatDateLabel(taipeiDateString(date), locale);
  return locale === "en" ? `${label}, ${formatTime(date)}` : `${label} ${formatTime(date)}`;
}
