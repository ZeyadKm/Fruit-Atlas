import { RARITIES, type ColorFamily, type FruitData, type Rarity } from '../catalog/types';
import { isoWeekDays, isoWeekKey } from './days';
import { isRealLog, type DayBucket, type DiscoveryRecord, type EngineInput } from './types';
import type { GameState } from './derive';

export { isoWeekKey, isoWeekDays };

export interface FruitServings {
  fruitId: string;
  servings: number;
  logs: number;
}

export interface FruitRating {
  fruitId: string;
  average: number;
  count: number;
}

export interface RarestFind {
  fruitId: string;
  rarity: Rarity;
  day: string;
  n: number;
}

export interface Stats {
  /** Real-log servings, all fruits (custom included). */
  totalServings: number;
  /** Days with ≥1 real log. */
  daysLogged: number;
  /** Top 5 by servings (custom fruits included). */
  topFruits: FruitServings[];
  /** Top 5 by average rating (≥1 rating). */
  topRated: FruitRating[];
  /** Highest-rarity catalog discovery; the earliest one on ties. */
  rarestFound: RarestFind | null;
}

const TOP_N = 5;

export function computeStats(
  days: readonly DayBucket[],
  discoveries: readonly DiscoveryRecord[],
  fruitById: ReadonlyMap<string, FruitData>,
): Stats {
  let totalServings = 0;
  let daysLogged = 0;
  const servings = new Map<string, FruitServings>();
  const ratings = new Map<string, { sum: number; count: number }>();

  for (const { entries } of days) {
    let real = false;
    for (const e of entries) {
      if (typeof e.rating === 'number' && Number.isFinite(e.rating)) {
        const r = ratings.get(e.fruitId) ?? { sum: 0, count: 0 };
        r.sum += e.rating;
        r.count += 1;
        ratings.set(e.fruitId, r);
      }
      if (!isRealLog(e)) continue;
      real = true;
      totalServings += e.servings;
      const s = servings.get(e.fruitId) ?? { fruitId: e.fruitId, servings: 0, logs: 0 };
      s.servings += e.servings;
      s.logs += 1;
      servings.set(e.fruitId, s);
    }
    if (real) daysLogged++;
  }

  const topFruits = [...servings.values()]
    .sort((a, b) => b.servings - a.servings || b.logs - a.logs || (a.fruitId < b.fruitId ? -1 : 1))
    .slice(0, TOP_N);

  const topRated = [...ratings.entries()]
    .map(([fruitId, r]) => ({ fruitId, average: r.sum / r.count, count: r.count }))
    .sort((a, b) => b.average - a.average || b.count - a.count || (a.fruitId < b.fruitId ? -1 : 1))
    .slice(0, TOP_N);

  let rarestFound: RarestFind | null = null;
  let bestRank = -1;
  for (const d of discoveries) {
    const f = fruitById.get(d.fruitId);
    if (!f) continue;
    const rank = RARITIES.indexOf(f.rarity);
    if (rank > bestRank) {
      bestRank = rank;
      rarestFound = { fruitId: d.fruitId, rarity: f.rarity, day: d.day, n: d.n };
    }
  }

  return { totalServings, daysLogged, topFruits, topRated, rarestFound };
}

export interface WeeklyRecap {
  weekKey: string;
  /** Monday → Sunday. */
  days: string[];
  servings: number;
  /** Distinct fruits with a real log (custom included). */
  distinctFruits: number;
  /** Catalog fruits discovered this week, in discovery order. */
  newDiscoveries: string[];
  /** XP gained this week (logs + achievements). */
  xp: number;
  xpByDay: Record<string, number>;
  /** Colour families with a real log this week (catalog fruits). */
  colors: ColorFamily[];
  /** Day with the most servings (earliest on ties), or null if nothing was logged. */
  bestDay: { day: string; servings: number } | null;
}

/** Summary of one ISO week ("YYYY-Www"). */
export function weeklyRecap(state: GameState, input: EngineInput, weekKey: string): WeeklyRecap {
  const days = isoWeekDays(weekKey);
  const first = days[0]!;
  const last = days[6]!;
  const fruitById = new Map(input.catalog.map((f) => [f.id, f]));
  const fruits = new Set<string>();
  const colors = new Set<ColorFamily>();
  const byDay = new Map<string, number>();
  let servings = 0;
  for (const e of input.logs) {
    if (!isRealLog(e) || e.eatenDay < first || e.eatenDay > last || e.eatenDay > state.today) continue;
    servings += e.servings;
    fruits.add(e.fruitId);
    byDay.set(e.eatenDay, (byDay.get(e.eatenDay) ?? 0) + e.servings);
    const f = fruitById.get(e.fruitId);
    if (f) colors.add(f.colorFamily);
  }
  const xpByDay: Record<string, number> = {};
  let xp = 0;
  let bestDay: WeeklyRecap['bestDay'] = null;
  for (const d of days) {
    const x = state.xp.perDay[d] ?? 0;
    xpByDay[d] = x;
    xp += x;
    const s = byDay.get(d) ?? 0;
    if (s > 0 && (!bestDay || s > bestDay.servings)) bestDay = { day: d, servings: s };
  }
  const newDiscoveries = state.discoveries.filter((d) => d.day >= first && d.day <= last).map((d) => d.fruitId);
  const colorOrder = [...colors].sort();
  return {
    weekKey,
    days,
    servings,
    distinctFruits: fruits.size,
    newDiscoveries,
    xp,
    xpByDay,
    colors: colorOrder,
    bestDay,
  };
}
