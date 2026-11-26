/** Local calendar day helpers. Days are stored as YYYY-MM-DD in the device's local zone. */

export function toDayKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function todayKey(now: Date = new Date()): string {
  return toDayKey(now);
}

/** Parse a day key as local midnight. */
export function fromDayKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y ?? 1970, (m ?? 1) - 1, d ?? 1);
}

export function addDays(key: string, delta: number): string {
  const d = fromDayKey(key);
  d.setDate(d.getDate() + delta);
  return toDayKey(d);
}

/** The last `count` days ending today, newest first. */
export function recentDays(count: number, now: Date = new Date()): string[] {
  const today = todayKey(now);
  return Array.from({ length: count }, (_, i) => addDays(today, -i));
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "Today", "Yesterday", or a short weekday name for the past week. */
export function dayChipLabel(key: string, now: Date = new Date()): string {
  const today = todayKey(now);
  if (key === today) return 'Today';
  if (key === addDays(today, -1)) return 'Yesterday';
  return WEEKDAYS[fromDayKey(key).getDay()] ?? key;
}

/** "Today", "Yesterday", or "Tue 24 Nov". */
export function dayHeading(key: string, now: Date = new Date()): string {
  const label = dayChipLabel(key, now);
  if (label === 'Today' || label === 'Yesterday') return label;
  const d = fromDayKey(key);
  return `${WEEKDAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}`;
}

/**
 * Timestamp for a log on `dayKey`: now if it's today, otherwise noon that day
 * (so backdated entries sort sensibly within their day).
 */
export function eatenAtFor(dayKey: string, now: Date = new Date()): string {
  if (dayKey === todayKey(now)) return now.toISOString();
  const d = fromDayKey(dayKey);
  d.setHours(12, 0, 0, 0);
  return d.toISOString();
}
