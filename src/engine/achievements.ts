import type { Hemisphere } from '../db/db';
import {
  COLOR_FAMILIES,
  COLOR_LABELS,
  RARITIES,
  REGIONS,
  REGION_LABELS,
  type ColorFamily,
  type FruitData,
  type Region,
} from '../catalog/types';
import type { AchievementTier } from './economy';
import { isoWeekKey, shiftDay, weekday } from './days';
import { isInSeason, seasonOfDay, type CalendarSeason } from './seasons';
import { isRealLog, type DayBucket, type DiscoveryRecord } from './types';
import { toDayKey } from '../lib/day';

export type Track = 'explorer' | 'rainbow' | 'globetrotter' | 'seasonal' | 'collector' | 'consistency' | 'secret';

export const TRACKS: readonly Track[] = ['explorer', 'rainbow', 'globetrotter', 'seasonal', 'collector', 'consistency', 'secret'];

export const TRACK_LABELS: Readonly<Record<Track, string>> = {
  explorer: 'Explorer',
  rainbow: 'Rainbow',
  globetrotter: 'Globetrotter',
  seasonal: 'Seasonal',
  collector: 'Collector',
  consistency: 'Consistency',
  secret: 'Secret',
};

export const TIER_LABELS: Readonly<Record<AchievementTier, string>> = {
  bronze: 'Bronze',
  silver: 'Silver',
  gold: 'Gold',
  secret: 'Secret',
};

export const TIER_ORDER: readonly ('bronze' | 'silver' | 'gold')[] = ['bronze', 'silver', 'gold'];

/** Cumulative counters, recomputed as days are replayed. Catalog fruits only (streak/goal include custom). */
export interface Counters {
  /** Distinct catalog fruits discovered (log or backfill). */
  discovered: number;
  discoveredByColor: Record<ColorFamily, number>;
  discoveredByRegion: Record<Region, number>;
  /** Distinct colour families discovered. */
  colors: number;
  /** Distinct regions discovered. */
  regions: number;
  /** Max colour families with real logs on a single day. */
  maxColorsInDay: number;
  /** Max colour families with real logs in a single ISO week. */
  maxColorsInWeek: number;
  /** Real logs whose fruit was in season that day. */
  inSeasonLogs: number;
  /** Distinct calendar seasons with ≥1 in-season real log. */
  inSeasonSeasons: number;
  /** Discoveries made by a real log (not backfill), by rarity threshold. */
  loggedRarePlus: number;
  loggedExoticPlus: number;
  loggedLegendary: number;
  bestStreak: number;
  goalMetDays: number;
  /** Sat+Sun pairs with real logs on both days. */
  weekends: number;
  surpriseLogs: number;
  durianLogs: number;
  midnightLogs: number;
  /** Max distinct berries-group fruits with real logs on a single day. */
  maxBerriesInDay: number;
}

export function emptyCounters(): Counters {
  const byColor = {} as Record<ColorFamily, number>;
  for (const c of COLOR_FAMILIES) byColor[c] = 0;
  const byRegion = {} as Record<Region, number>;
  for (const r of REGIONS) byRegion[r] = 0;
  return {
    discovered: 0,
    discoveredByColor: byColor,
    discoveredByRegion: byRegion,
    colors: 0,
    regions: 0,
    maxColorsInDay: 0,
    maxColorsInWeek: 0,
    inSeasonLogs: 0,
    inSeasonSeasons: 0,
    loggedRarePlus: 0,
    loggedExoticPlus: 0,
    loggedLegendary: 0,
    bestStreak: 0,
    goalMetDays: 0,
    weekends: 0,
    surpriseLogs: 0,
    durianLogs: 0,
    midnightLogs: 0,
    maxBerriesInDay: 0,
  };
}

/**
 * An achievement definition. Text fields may contain `{n}`, replaced by the relevant tier target.
 * - `description`: what you did (shown once unlocked).
 * - `hint`: how to get it (shown while locked). Secrets use "???".
 * Single achievements have a fixed `tier` and `target` (default 1); tiered ones have `tiers` [bronze, silver, gold].
 */
export interface AchievementDef {
  id: string;
  track: Track;
  name: string;
  description: string;
  hint: string;
  secret: boolean;
  tier?: AchievementTier;
  target?: number;
  tiers?: readonly [number, number, number];
  measure: (c: Counters) => number;
}

const single = (
  id: string,
  track: Track,
  name: string,
  tier: AchievementTier,
  target: number,
  description: string,
  hint: string,
  measure: (c: Counters) => number,
): AchievementDef => ({ id, track, name, tier, target, description, hint, secret: tier === 'secret', measure });

const tiered = (
  id: string,
  track: Track,
  name: string,
  tiers: readonly [number, number, number],
  description: string,
  hint: string,
  measure: (c: Counters) => number,
): AchievementDef => ({ id, track, name, tiers, description, hint, secret: false, measure });

const colorName = (c: ColorFamily) => COLOR_LABELS[c];

export const ACHIEVEMENTS: readonly AchievementDef[] = [
  // Explorer
  single('first-bite', 'explorer', 'First Bite', 'bronze', 1, 'Added your first fruit to the Atlas.', 'Log any fruit.', (c) => c.discovered),
  tiered('explorer', 'explorer', 'Explorer', [10, 30, 60], 'Discovered {n} different fruits.', 'Discover {n} different fruits.', (c) => c.discovered),
  single('centurion', 'explorer', 'Centurion', 'gold', 100, 'Discovered 100 different fruits.', 'Discover 100 different fruits.', (c) => c.discovered),
  // Rainbow
  single(
    'taste-the-rainbow',
    'rainbow',
    'Taste the Rainbow',
    'silver',
    7,
    'Discovered fruits in all 7 colour families.',
    'Discover a fruit from every colour family.',
    (c) => c.colors,
  ),
  single('rainbow-day', 'rainbow', 'Rainbow Day', 'silver', 5, 'Ate 5 colour families in a single day.', 'Eat fruits of 5 different colours in one day.', (c) => c.maxColorsInDay),
  tiered(
    'rainbow-week',
    'rainbow',
    'Rainbow Week',
    [4, 5, 7],
    'Ate {n} colour families in a single week.',
    'Eat fruits of {n} different colours in one week (Monday to Sunday).',
    (c) => c.maxColorsInWeek,
  ),
  ...COLOR_FAMILIES.map((col) =>
    single(
      `color-${col}`,
      'rainbow',
      `${colorName(col)} Collector`,
      'bronze',
      5,
      `Discovered 5 ${colorName(col).toLowerCase()} fruits.`,
      `Discover 5 ${colorName(col).toLowerCase()} fruits.`,
      (c) => c.discoveredByColor[col],
    ),
  ),
  // Globetrotter
  single('passport', 'globetrotter', 'Passport', 'bronze', 3, 'Discovered fruits from 3 regions of the world.', 'Discover fruits from 3 different regions.', (c) => c.regions),
  single('world-tour', 'globetrotter', 'World Tour', 'gold', 7, 'Discovered fruits from all 7 regions of the world.', 'Discover a fruit from every region.', (c) => c.regions),
  ...REGIONS.map((r) =>
    single(
      `region-${r}`,
      'globetrotter',
      `${REGION_LABELS[r]} Master`,
      'bronze',
      5,
      `Discovered 5 fruits from ${REGION_LABELS[r]}.`,
      `Discover 5 fruits from ${REGION_LABELS[r]}.`,
      (c) => c.discoveredByRegion[r],
    ),
  ),
  // Seasonal
  tiered('in-season', 'seasonal', 'In Season', [10, 30, 75], 'Logged {n} fruits while they were in season.', 'Log {n} fruits while they’re in season.', (c) => c.inSeasonLogs),
  single(
    'four-seasons',
    'seasonal',
    'Four Seasons',
    'silver',
    4,
    'Ate an in-season fruit in every season.',
    'Eat an in-season fruit in spring, summer, autumn and winter.',
    (c) => c.inSeasonSeasons,
  ),
  // Collector
  single('rare-find', 'collector', 'Rare Find', 'bronze', 1, 'Discovered your first Rare fruit.', 'Log a Rare (or rarer) fruit you haven’t had before.', (c) => c.loggedRarePlus),
  single('exotic-hunter', 'collector', 'Exotic Hunter', 'silver', 1, 'Discovered your first Exotic fruit.', 'Log an Exotic (or rarer) fruit you haven’t had before.', (c) => c.loggedExoticPlus),
  single('legend', 'collector', 'Legend', 'gold', 1, 'Discovered a Legendary fruit.', 'Log a Legendary fruit you haven’t had before.', (c) => c.loggedLegendary),
  tiered(
    'collector',
    'collector',
    'Collector',
    [5, 15, 30],
    'Discovered {n} Rare-or-better fruits by logging them.',
    'Log {n} Rare-or-better fruits you haven’t had before.',
    (c) => c.loggedRarePlus,
  ),
  // Consistency
  tiered('streak', 'consistency', 'On a Roll', [7, 30, 100], 'Kept a {n}-day streak.', 'Log fruit {n} days in a row.', (c) => c.bestStreak),
  tiered('goal-getter', 'consistency', 'Goal Getter', [10, 50, 150], 'Hit your daily goal on {n} days.', 'Hit your daily goal on {n} days.', (c) => c.goalMetDays),
  single(
    'weekend-warrior',
    'consistency',
    'Weekend Warrior',
    'silver',
    4,
    'Logged fruit on both days of 4 weekends.',
    'Log fruit on both Saturday and Sunday, 4 weekends.',
    (c) => c.weekends,
  ),
  // Secret
  single('surprise-fruit', 'secret', 'Surprise, It’s a Fruit!', 'secret', 1, 'Logged a fruit most people call a vegetable.', '???', (c) => c.surpriseLogs),
  single('brave-nose', 'secret', 'Brave Nose', 'secret', 1, 'Logged durian, the famously smelly king of fruits.', '???', (c) => c.durianLogs),
  single('midnight-snack', 'secret', 'Midnight Snack', 'secret', 1, 'Logged fruit between midnight and 4 a.m.', '???', (c) => c.midnightLogs),
  single('berry-bonanza', 'secret', 'Berry Bonanza', 'secret', 5, 'Ate 5 different berries in one day.', '???', (c) => c.maxBerriesInDay),
];

const BY_ID = new Map(ACHIEVEMENTS.map((a) => [a.id, a]));

export function getAchievement(id: string): AchievementDef | undefined {
  return BY_ID.get(id);
}

/** [tier, target] steps of an achievement, lowest first. */
export function achievementSteps(def: AchievementDef): { tier: AchievementTier; target: number }[] {
  if (def.tiers) return def.tiers.map((target, i) => ({ tier: TIER_ORDER[i]!, target }));
  return [{ tier: def.tier ?? 'bronze', target: def.target ?? 1 }];
}

export interface Unlock {
  tier: AchievementTier;
  /** Local day the threshold was first crossed. */
  day: string;
}

export interface ReplayContext {
  fruitById: ReadonlyMap<string, FruitData>;
  hemisphere: Hemisphere;
  discoveryByEntry: ReadonlyMap<string, DiscoveryRecord>;
  /** Best streak as of each counted day (from walkStreak). */
  bestStreakByDay: ReadonlyMap<string, number>;
  /** Goal for a day. */
  goalForDay: (day: string) => number;
  /** Real-log servings per day (all fruits, including custom). */
  servingsByDay: Readonly<Record<string, number>>;
}

export interface ReplayResult {
  counters: Counters;
  /** Unlocks per achievement id, lowest tier first. Only achievements with ≥1 unlock appear. */
  unlocks: Map<string, Unlock[]>;
}

const RARE = RARITIES.indexOf('rare');
const EXOTIC = RARITIES.indexOf('exotic');
const LEGENDARY = RARITIES.indexOf('legendary');

/** Local hour-of-creation test for Midnight Snack: created 00:00–03:59 local, on the day it was eaten. */
export function isMidnightSnack(entry: { createdAt: string; eatenDay: string }): boolean {
  const created = new Date(entry.createdAt);
  if (Number.isNaN(created.getTime())) return false;
  return created.getHours() < 4 && toDayKey(created) === entry.eatenDay;
}

/**
 * Replay days in order, updating counters cumulatively and recording the first day each
 * achievement threshold is crossed.
 */
export function replayAchievements(days: readonly DayBucket[], ctx: ReplayContext): ReplayResult {
  const c = emptyCounters();
  const unlocks = new Map<string, Unlock[]>();
  const colorsSeen = new Set<ColorFamily>();
  const regionsSeen = new Set<Region>();
  const seasonsSeen = new Set<CalendarSeason>();
  const realDays = new Set<string>();
  let weekKey = '';
  let weekColors = new Set<ColorFamily>();
  const steps = ACHIEVEMENTS.map((def) => ({ def, steps: achievementSteps(def) }));

  for (const { day, entries } of days) {
    const dayColors = new Set<ColorFamily>();
    const dayBerries = new Set<string>();
    let hasReal = false;
    const wk = isoWeekKey(day);
    if (wk !== weekKey) {
      weekKey = wk;
      weekColors = new Set();
    }

    for (const e of entries) {
      const real = isRealLog(e);
      if (real) hasReal = true;
      const fruit = ctx.fruitById.get(e.fruitId);
      if (!fruit) continue;

      const disc = ctx.discoveryByEntry.get(e.id);
      if (disc) {
        c.discovered++;
        c.discoveredByColor[fruit.colorFamily]++;
        c.discoveredByRegion[fruit.region]++;
        colorsSeen.add(fruit.colorFamily);
        regionsSeen.add(fruit.region);
        if (disc.source === 'log') {
          const r = RARITIES.indexOf(fruit.rarity);
          if (r >= RARE) c.loggedRarePlus++;
          if (r >= EXOTIC) c.loggedExoticPlus++;
          if (r >= LEGENDARY) c.loggedLegendary++;
        }
      }

      if (!real) continue;
      dayColors.add(fruit.colorFamily);
      weekColors.add(fruit.colorFamily);
      if (fruit.group === 'berries') dayBerries.add(fruit.id);
      if (isInSeason(fruit, day, ctx.hemisphere)) {
        c.inSeasonLogs++;
        seasonsSeen.add(seasonOfDay(day, ctx.hemisphere));
      }
      if (fruit.surprise) c.surpriseLogs++;
      if (fruit.id === 'durian') c.durianLogs++;
      if (isMidnightSnack(e)) c.midnightLogs++;
    }

    c.colors = colorsSeen.size;
    c.regions = regionsSeen.size;
    c.inSeasonSeasons = seasonsSeen.size;
    c.maxColorsInDay = Math.max(c.maxColorsInDay, dayColors.size);
    c.maxColorsInWeek = Math.max(c.maxColorsInWeek, weekColors.size);
    c.maxBerriesInDay = Math.max(c.maxBerriesInDay, dayBerries.size);
    if (hasReal) {
      realDays.add(day);
      if ((ctx.servingsByDay[day] ?? 0) >= ctx.goalForDay(day)) c.goalMetDays++;
      if (weekday(day) === 0 && realDays.has(shiftDay(day, -1))) c.weekends++;
    }
    const best = ctx.bestStreakByDay.get(day);
    if (best !== undefined && best > c.bestStreak) c.bestStreak = best;

    for (const { def, steps: st } of steps) {
      const got = unlocks.get(def.id);
      if (got && got.length === st.length) continue;
      const value = def.measure(c);
      for (let i = got?.length ?? 0; i < st.length; i++) {
        const s = st[i]!;
        if (value < s.target) break;
        const list = unlocks.get(def.id) ?? [];
        list.push({ tier: s.tier, day });
        unlocks.set(def.id, list);
      }
    }
  }
  return { counters: c, unlocks };
}

export interface AchievementStatus {
  id: string;
  track: Track;
  name: string;
  /** What you did, resolved for the highest unlocked tier (or the first tier while locked). */
  description: string;
  /** How to get the next tier ("???" for secrets). */
  hint: string;
  secret: boolean;
  tiered: boolean;
  /** Highest unlocked tier, or null while locked. */
  tier: AchievementTier | null;
  /** Next tier to unlock, or null when complete. */
  nextTier: AchievementTier | null;
  /** Target for the next tier, or null when complete. */
  nextTarget: number | null;
  /** Current measure value (e.g. 7 of "7/10"). */
  value: number;
  /** 0–1 toward the next tier (1 when complete). */
  progress: number;
  /** Every tier's target, lowest first. */
  targets: number[];
  /** Unlocked tiers with the day each was earned, lowest first. */
  unlocked: Unlock[];
  complete: boolean;
}

const fill = (text: string, n: number) => text.replaceAll('{n}', String(n));

export function achievementStatuses(counters: Counters, unlocks: ReadonlyMap<string, readonly Unlock[]>): AchievementStatus[] {
  return ACHIEVEMENTS.map((def) => {
    const st = achievementSteps(def);
    const got = [...(unlocks.get(def.id) ?? [])];
    const value = def.measure(counters);
    const last = got.length > 0 ? st[got.length - 1]! : undefined;
    const next = st[got.length];
    const descTarget = (last ?? st[0]!).target;
    const hintTarget = (next ?? st[st.length - 1]!).target;
    return {
      id: def.id,
      track: def.track,
      name: def.name,
      description: fill(def.description, descTarget),
      hint: fill(def.hint, hintTarget),
      secret: def.secret,
      tiered: def.tiers !== undefined,
      tier: last?.tier ?? null,
      nextTier: next?.tier ?? null,
      nextTarget: next?.target ?? null,
      value,
      progress: next ? Math.min(1, Math.max(0, value / next.target)) : 1,
      targets: st.map((s) => s.target),
      unlocked: got,
      complete: next === undefined,
    };
  });
}
