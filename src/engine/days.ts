/**
 * Pure calendar arithmetic on local day keys (YYYY-MM-DD).
 *
 * Day keys are already local calendar days, so we only need civil-calendar maths on them.
 * `Date.UTC` is used purely as a calendar calculator (no time zone is involved), which makes
 * every helper here immune to DST transitions and to the environment's time zone.
 */

const MS_PER_DAY = 86_400_000;

const numberCache = new Map<string, number>();

/** Days since 1970-01-01 for a day key. */
export function dayNumber(key: string): number {
  const hit = numberCache.get(key);
  if (hit !== undefined) return hit;
  const y = Number(key.slice(0, 4));
  const m = Number(key.slice(5, 7));
  const d = Number(key.slice(8, 10));
  const n = Math.round(Date.UTC(y, m - 1, d) / MS_PER_DAY);
  if (numberCache.size > 20_000) numberCache.clear();
  numberCache.set(key, n);
  return n;
}

const pad = (n: number, w = 2) => String(n).padStart(w, '0');

/** Inverse of `dayNumber`. */
export function dayFromNumber(n: number): string {
  const d = new Date(n * MS_PER_DAY);
  return `${pad(d.getUTCFullYear(), 4)}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}

export function shiftDay(key: string, delta: number): string {
  return dayFromNumber(dayNumber(key) + delta);
}

/** Number of days from `a` to `b` (b − a). */
export function daysBetween(a: string, b: string): number {
  return dayNumber(b) - dayNumber(a);
}

/** 0 = Sunday … 6 = Saturday. */
export function weekday(key: string): number {
  // 1970-01-01 was a Thursday (4).
  return (((dayNumber(key) + 4) % 7) + 7) % 7;
}

/** 1–12. */
export function monthOf(key: string): number {
  return Number(key.slice(5, 7));
}

/** ISO-8601 week key, e.g. "2026-W48". Weeks start on Monday; week 1 contains the year's first Thursday. */
export function isoWeekKey(day: string): string {
  const n = dayNumber(day);
  const isoWd = ((weekday(day) + 6) % 7) + 1; // Mon=1 … Sun=7
  const thursday = n + (4 - isoWd);
  const year = Number(dayFromNumber(thursday).slice(0, 4));
  const jan1 = dayNumber(`${pad(year, 4)}-01-01`);
  const week = Math.floor((thursday - jan1) / 7) + 1;
  return `${pad(year, 4)}-W${pad(week)}`;
}

/** The seven day keys (Monday first) of an ISO week key "YYYY-Www". */
export function isoWeekDays(weekKey: string): string[] {
  const m = /^(\d{4})-W(\d{2})$/.exec(weekKey);
  if (!m) throw new Error(`Invalid ISO week key: ${weekKey}`);
  const year = Number(m[1]);
  const week = Number(m[2]);
  const jan4Key = `${pad(year, 4)}-01-04`;
  const jan4 = dayNumber(jan4Key);
  const jan4IsoWd = ((weekday(jan4Key) + 6) % 7) + 1;
  const monday = jan4 - (jan4IsoWd - 1) + (week - 1) * 7;
  return Array.from({ length: 7 }, (_, i) => dayFromNumber(monday + i));
}
