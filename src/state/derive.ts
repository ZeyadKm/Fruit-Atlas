import { CATALOG, getFruit, isCatalogFruit } from '../catalog';
import type { LogEntry } from '../db/db';
import { addDays, todayKey } from '../lib/day';

/** Fruits in the Atlas: any catalog fruit with at least one log or backfill entry. */
export function discoveredIds(logs: LogEntry[]): Set<string> {
  const out = new Set<string>();
  for (const l of logs) if (isCatalogFruit(l.fruitId)) out.add(l.fruitId);
  return out;
}

/** Custom fruits the user has logged. */
export function customIdsLogged(logs: LogEntry[]): Set<string> {
  const out = new Set<string>();
  for (const l of logs) if (!isCatalogFruit(l.fruitId)) out.add(l.fruitId);
  return out;
}

/** Per-fruit personal stats for the detail page. */
export function fruitStats(logs: LogEntry[], fruitId: string) {
  const mine = logs.filter((l) => l.fruitId === fruitId).sort((a, b) => (a.eatenAt < b.eatenAt ? -1 : 1));
  const real = mine.filter((l) => l.source === 'log');
  const rated = real.filter((l) => l.rating);
  const noted = [...real].reverse().find((l) => l.note);
  return {
    firstDay: mine[0]?.eatenDay,
    firstSource: mine[0]?.source,
    timesEaten: real.length,
    servings: real.reduce((n, l) => n + l.servings, 0),
    avgRating: rated.length ? rated.reduce((n, l) => n + (l.rating ?? 0), 0) / rated.length : undefined,
    latestNote: noted?.note,
  };
}

/** Discoveries in order (first time each fruit appeared), newest first. */
export function discoveriesNewestFirst(logs: LogEntry[]): { fruitId: string; at: string }[] {
  const first = new Map<string, string>();
  for (const l of logs) {
    const prev = first.get(l.fruitId);
    if (!prev || l.createdAt < prev) first.set(l.fruitId, l.createdAt);
  }
  return [...first.entries()]
    .filter(([id]) => isCatalogFruit(id))
    .map(([fruitId, at]) => ({ fruitId, at }))
    .sort((a, b) => (a.at < b.at ? 1 : -1));
}

export function logsForDay(logs: LogEntry[], day: string): LogEntry[] {
  return logs
    .filter((l) => l.source === 'log' && l.eatenDay === day)
    .sort((a, b) => (a.eatenAt < b.eatenAt ? 1 : -1));
}

export function servingsOn(logs: LogEntry[], day: string): number {
  return logsForDay(logs, day).reduce((n, l) => n + l.servings, 0);
}

/**
 * Up to `max` one-tap fruits: recently eaten (14 days) first, then most frequent
 * over 30 days, then onboarding backfill, then the most popular fruits overall.
 */
export function quickPicks(logs: LogEntry[], now: Date = new Date(), max = 8): string[] {
  const today = todayKey(now);
  const since14 = addDays(today, -13);
  const since30 = addDays(today, -29);
  const real = logs.filter((l) => l.source === 'log' && getFruit(l.fruitId));

  const recent = real
    .filter((l) => l.eatenDay >= since14)
    .sort((a, b) => (a.eatenAt < b.eatenAt ? 1 : -1))
    .map((l) => l.fruitId);

  const freq = new Map<string, number>();
  for (const l of real) if (l.eatenDay >= since30) freq.set(l.fruitId, (freq.get(l.fruitId) ?? 0) + 1);
  const frequent = [...freq.entries()].sort((a, b) => b[1] - a[1]).map(([id]) => id);

  const backfill = logs
    .filter((l) => l.source === 'backfill')
    .map((l) => l.fruitId)
    .filter((id) => getFruit(id))
    .sort((a, b) => getFruit(a)!.popularity - getFruit(b)!.popularity);

  const popular = CATALOG.map((f) => f.id);

  const out: string[] = [];
  for (const id of [...recent, ...frequent, ...backfill, ...popular]) {
    if (!out.includes(id)) out.push(id);
    if (out.length >= max) break;
  }
  return out;
}

/** History grouped by day, newest day first (real logs only). */
export function historyByDay(logs: LogEntry[]): { day: string; entries: LogEntry[] }[] {
  const days = new Map<string, LogEntry[]>();
  for (const l of logs) {
    if (l.source !== 'log') continue;
    const arr = days.get(l.eatenDay) ?? [];
    arr.push(l);
    days.set(l.eatenDay, arr);
  }
  return [...days.entries()]
    .sort((a, b) => (a[0] < b[0] ? 1 : -1))
    .map(([day, entries]) => ({ day, entries: entries.sort((a, b) => (a.eatenAt < b.eatenAt ? 1 : -1)) }));
}
