import type { LogEntry } from '../db/db';
import type { FruitData } from '../catalog/types';
import { achievementStatuses, getAchievement, replayAchievements, type AchievementStatus, type Counters } from './achievements';
import { computeCoverage, findDiscoveries, type Coverage } from './coverage';
import type { AchievementTier } from './economy';
import { levelFor, type LevelInfo } from './levels';
import { computeStats, type Stats } from './stats';
import { computeGoal, goalForDay, normalizeGoals, walkStreak, type GoalState, type StreakState } from './streaks';
import { achievementXp, computeEntryXp, ZERO_XP, type XpBreakdown } from './xp';
import { isCountedEntry, isRealLog, type DayBucket, type DiscoveryRecord, type EngineInput } from './types';

export interface UnlockEvent {
  id: string;
  name: string;
  tier: AchievementTier;
  day: string;
  xp: number;
}

export interface GameState {
  today: string;
  xp: {
    total: number;
    base: number;
    discovery: number;
    variety: number;
    achievementXp: number;
    /** Every log id in the input → its XP (zeros for ignored/future entries). */
    perLog: Record<string, XpBreakdown>;
    /** XP gained per local day, achievement XP included (only days with XP appear). */
    perDay: Record<string, number>;
  };
  level: LevelInfo;
  /** Catalog fruit ids in discovery order. */
  discovered: string[];
  discoveredSet: Set<string>;
  /** fruitId → #n (1-based). */
  discoveryIndex: Record<string, number>;
  /** fruitId → day discovered. */
  discoveryDay: Record<string, string>;
  discoveries: DiscoveryRecord[];
  coverage: Coverage;
  streak: StreakState;
  goal: GoalState;
  /** Real-log servings per day (custom fruits included). */
  servingsByDay: Record<string, number>;
  achievements: AchievementStatus[];
  /** Every unlocked tier, chronological (ties in ACHIEVEMENTS order). */
  unlockEvents: UnlockEvent[];
  counters: Counters;
  stats: Stats;
}

/** Chronological order: eatenDay, then eatenAt, then createdAt, then id. */
export function compareEntries(a: LogEntry, b: LogEntry): number {
  if (a.eatenDay !== b.eatenDay) return a.eatenDay < b.eatenDay ? -1 : 1;
  if (a.eatenAt !== b.eatenAt) return a.eatenAt < b.eatenAt ? -1 : 1;
  if (a.createdAt !== b.createdAt) return a.createdAt < b.createdAt ? -1 : 1;
  if (a.id !== b.id) return a.id < b.id ? -1 : 1;
  return 0;
}

/** Counted entries (real logs + backfill) eaten on or before `today`, grouped by day in chronological order. */
export function bucketByDay(logs: readonly LogEntry[], today: string): DayBucket[] {
  const sorted = logs.filter((e) => isCountedEntry(e) && e.eatenDay <= today).sort(compareEntries);
  const out: DayBucket[] = [];
  let cur: DayBucket | undefined;
  for (const e of sorted) {
    if (!cur || cur.day !== e.eatenDay) {
      cur = { day: e.eatenDay, entries: [] };
      out.push(cur);
    }
    cur.entries.push(e);
  }
  return out;
}

export function deriveGameState(input: EngineInput): GameState {
  const { profile, today } = input;
  const fruitById = new Map<string, FruitData>(input.catalog.map((f) => [f.id, f]));
  const days = bucketByDay(input.logs, today);

  // Discoveries
  const discoveries = findDiscoveries(days, fruitById);
  const discoveryByEntry = new Map(discoveries.map((d) => [d.entryId, d]));
  const discovered = discoveries.map((d) => d.fruitId);
  const discoveredSet = new Set(discovered);
  const discoveryIndex: Record<string, number> = {};
  const discoveryDay: Record<string, string> = {};
  for (const d of discoveries) {
    discoveryIndex[d.fruitId] = d.n;
    discoveryDay[d.fruitId] = d.day;
  }

  // Log XP
  const entryXp = computeEntryXp(days, discoveryByEntry, fruitById);
  const perLog: Record<string, XpBreakdown> = {};
  for (const e of input.logs) perLog[e.id] = entryXp.perLog[e.id] ?? { ...ZERO_XP };
  const perDay = entryXp.perDay;

  // Servings, streak, goal
  const servingsByDay: Record<string, number> = {};
  for (const { day, entries } of days) {
    for (const e of entries) if (isRealLog(e)) servingsByDay[day] = (servingsByDay[day] ?? 0) + e.servings;
  }
  const counted = new Set(Object.keys(servingsByDay));
  const walk = walkStreak(counted, profile.vacations, today);
  const goals = normalizeGoals(profile.goals);
  const goal = computeGoal(servingsByDay, goals, today);

  // Achievements
  const replay = replayAchievements(days, {
    fruitById,
    hemisphere: profile.hemisphere,
    discoveryByEntry,
    bestStreakByDay: walk.bestByDay,
    goalForDay: (d) => goalForDay(goals, d, true),
    servingsByDay,
  });
  const achievements = achievementStatuses(replay.counters, replay.unlocks);
  const unlockEvents: UnlockEvent[] = [];
  for (const [id, list] of replay.unlocks) {
    const def = getAchievement(id);
    if (!def) continue;
    for (const u of list) unlockEvents.push({ id, name: def.name, tier: u.tier, day: u.day, xp: achievementXp(u.tier) });
  }
  const order = new Map(achievements.map((a, i) => [a.id, i]));
  const tierRank = (t: AchievementTier) => ['bronze', 'silver', 'gold', 'secret'].indexOf(t);
  unlockEvents.sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0) || tierRank(a.tier) - tierRank(b.tier)));
  let achievementXpTotal = 0;
  for (const u of unlockEvents) {
    achievementXpTotal += u.xp;
    perDay[u.day] = (perDay[u.day] ?? 0) + u.xp;
  }

  const total = entryXp.base + entryXp.discovery + entryXp.variety + achievementXpTotal;

  return {
    today,
    xp: {
      total,
      base: entryXp.base,
      discovery: entryXp.discovery,
      variety: entryXp.variety,
      achievementXp: achievementXpTotal,
      perLog,
      perDay,
    },
    level: levelFor(total),
    discovered,
    discoveredSet,
    discoveryIndex,
    discoveryDay,
    discoveries,
    coverage: computeCoverage(input.catalog, discoveredSet, profile.avoid, profile.hemisphere),
    streak: walk.state,
    goal,
    servingsByDay,
    achievements,
    unlockEvents,
    counters: replay.counters,
    stats: computeStats(days, discoveries, fruitById),
  };
}
