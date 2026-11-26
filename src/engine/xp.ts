import type { Form, LogEntry } from '../db/db';
import type { FruitData } from '../catalog/types';
import {
  ACHIEVEMENT_XP,
  BACKFILL_DISCOVERY_XP,
  BASE_FIRST_SERVING_XP,
  BASE_SECOND_SERVING_XP,
  DISCOVERY_XP,
  FORM_MULTIPLIERS,
  VARIETY_BONUSES,
  type AchievementTier,
} from './economy';
import { isRealLog, type DayBucket, type DiscoveryRecord } from './types';

/** XP earned by one entry. `achievement` is always 0 for a log (achievement XP is credited to a day). */
export interface XpBreakdown {
  base: number;
  discovery: number;
  variety: number;
  achievement: number;
  total: number;
}

export const ZERO_XP: Readonly<XpBreakdown> = Object.freeze({ base: 0, discovery: 0, variety: 0, achievement: 0, total: 0 });

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Cumulative base XP for `s` servings of one fruit on one day: f(s) = 10·min(s,1) + 5·clamp(s−1,0,1). */
export function baseCurve(servings: number): number {
  const s = Math.max(0, servings);
  return BASE_FIRST_SERVING_XP * Math.min(s, 1) + BASE_SECOND_SERVING_XP * clamp(s - 1, 0, 1);
}

export function formMultiplier(form: Form): number {
  return FORM_MULTIPLIERS[form] ?? 1;
}

/** Base XP for a log that takes the day's servings of a fruit from `from` to `to`. */
export function baseXp(form: Form, from: number, to: number): number {
  return Math.round((baseCurve(to) - baseCurve(from)) * formMultiplier(form));
}

/** Discovery XP for the entry that discovered `fruit`. Never multiplied by form. */
export function discoveryXp(source: 'log' | 'backfill', fruit: Pick<FruitData, 'rarity'>): number {
  return source === 'backfill' ? BACKFILL_DISCOVERY_XP : DISCOVERY_XP[fruit.rarity];
}

/** Variety XP for a log that takes the day's distinct-fruit count from `before` to `after`. */
export function varietyXp(before: number, after: number): number {
  let xp = 0;
  for (const b of VARIETY_BONUSES) if (before < b.distinct && after >= b.distinct) xp += b.xp;
  return xp;
}

export function achievementXp(tier: AchievementTier): number {
  return ACHIEVEMENT_XP[tier];
}

export interface EntryXpResult {
  perLog: Record<string, XpBreakdown>;
  /** Log XP per day (achievement XP is added by deriveGameState). */
  perDay: Record<string, number>;
  base: number;
  discovery: number;
  variety: number;
}

/**
 * Base, discovery and variety XP for every entry.
 * `days` must be in chronological order with entries sorted within each day.
 */
export function computeEntryXp(
  days: readonly DayBucket[],
  discoveryByEntry: ReadonlyMap<string, DiscoveryRecord>,
  fruitById: ReadonlyMap<string, FruitData>,
): EntryXpResult {
  const perLog: Record<string, XpBreakdown> = {};
  const perDay: Record<string, number> = {};
  let baseSum = 0;
  let discSum = 0;
  let varSum = 0;

  for (const { day, entries } of days) {
    const servingsByFruit = new Map<string, number>();
    let dayTotal = 0;
    for (const e of entries) {
      let base = 0;
      let variety = 0;
      if (isRealLog(e)) {
        const before = servingsByFruit.get(e.fruitId);
        const from = before ?? 0;
        const to = from + e.servings;
        servingsByFruit.set(e.fruitId, to);
        base = baseXp(e.form, from, to);
        if (before === undefined) variety = varietyXp(servingsByFruit.size - 1, servingsByFruit.size);
      }
      const disc = discoveryByEntry.get(e.id);
      const fruit = disc ? fruitById.get(disc.fruitId) : undefined;
      const discovery = disc && fruit ? discoveryXp(disc.source, fruit) : 0;
      const total = base + discovery + variety;
      perLog[e.id] = { base, discovery, variety, achievement: 0, total };
      baseSum += base;
      discSum += discovery;
      varSum += variety;
      dayTotal += total;
    }
    if (dayTotal !== 0) perDay[day] = (perDay[day] ?? 0) + dayTotal;
  }
  return { perLog, perDay, base: baseSum, discovery: discSum, variety: varSum };
}

/** Helper for UI: the XP breakdown for a log id, or zeros. */
export function xpForLog(perLog: Readonly<Record<string, XpBreakdown>>, entry: Pick<LogEntry, 'id'>): XpBreakdown {
  return perLog[entry.id] ?? ZERO_XP;
}
