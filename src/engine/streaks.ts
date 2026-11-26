import type { DateRange, GoalChange } from '../db/db';
import { DEFAULT_DAILY_GOAL, FREEZE_EVERY_DAYS, MAX_FREEZES } from './economy';
import { dayFromNumber, dayNumber } from './days';

export interface StreakState {
  /** Current streak in counted days. */
  current: number;
  best: number;
  /** Freezes banked now (0–MAX_FREEZES). */
  freezes: number;
  /** Days on which a freeze was spent automatically, oldest first. */
  freezesUsed: string[];
  /** Days with ≥1 real log, up to today. */
  countedDays: number;
  /** Today has no real log yet (it doesn't break the streak until it's over). */
  pendingToday: boolean;
  /** Today is inside a vacation range. */
  onVacation: boolean;
  /** Most recent counted day, or null. */
  lastCountedDay: string | null;
}

export interface StreakWalk {
  state: StreakState;
  /** Best streak as of the end of each counted day. */
  bestByDay: Map<string, number>;
}

export function isVacationDay(day: string, vacations: readonly DateRange[] | undefined): boolean {
  if (!vacations) return false;
  for (const v of vacations) if (v.start <= day && day <= v.end) return true;
  return false;
}

/**
 * Walk every day from the first counted day to `today`.
 * counted → +1 (every 7th consecutive counted day of the streak banks a freeze, max 2);
 * vacation → neutral; today uncounted → pending; any other miss spends a freeze or resets the streak.
 */
export function walkStreak(
  countedDays: ReadonlySet<string>,
  vacations: readonly DateRange[] | undefined,
  today: string,
): StreakWalk {
  const bestByDay = new Map<string, number>();
  const days = [...countedDays].filter((d) => d <= today).sort();
  const state: StreakState = {
    current: 0,
    best: 0,
    freezes: 0,
    freezesUsed: [],
    countedDays: days.length,
    pendingToday: !countedDays.has(today),
    onVacation: isVacationDay(today, vacations),
    lastCountedDay: days[days.length - 1] ?? null,
  };
  const first = days[0];
  if (first === undefined) return { state, bestByDay };

  const end = dayNumber(today);
  for (let n = dayNumber(first); n <= end; n++) {
    const day = dayFromNumber(n);
    if (countedDays.has(day)) {
      state.current += 1;
      if (state.current > state.best) state.best = state.current;
      if (state.current % FREEZE_EVERY_DAYS === 0 && state.freezes < MAX_FREEZES) state.freezes += 1;
      bestByDay.set(day, state.best);
    } else if (isVacationDay(day, vacations) || day === today) {
      // neutral / pending
    } else if (state.freezes > 0) {
      state.freezes -= 1;
      state.freezesUsed.push(day);
    } else {
      state.current = 0;
    }
  }
  return { state, bestByDay };
}

export function computeStreak(
  countedDays: ReadonlySet<string>,
  vacations: readonly DateRange[] | undefined,
  today: string,
): StreakState {
  return walkStreak(countedDays, vacations, today).state;
}

/** Sorted copy of the goal history (oldest first; stable for equal `from`, later entries win). */
export function normalizeGoals(goals: readonly GoalChange[] | undefined): GoalChange[] {
  return (goals ?? []).map((g, i) => ({ g, i })).sort((a, b) => (a.g.from < b.g.from ? -1 : a.g.from > b.g.from ? 1 : a.i - b.i)).map((x) => x.g);
}

/** The goal in effect on `day`: the latest change with `from ≤ day`, else DEFAULT_DAILY_GOAL. */
export function goalForDay(goals: readonly GoalChange[] | undefined, day: string, presorted = false): number {
  const list = presorted ? (goals ?? []) : normalizeGoals(goals);
  let goal = DEFAULT_DAILY_GOAL;
  for (const g of list) {
    if (g.from <= day) goal = g.goal;
    else break;
  }
  return goal;
}

export interface GoalState {
  today: { servings: number; goal: number; met: boolean };
  /** Days (up to today) where real-log servings ≥ that day's goal. */
  metDays: number;
}

export function computeGoal(
  servingsByDay: Readonly<Record<string, number>>,
  goals: readonly GoalChange[] | undefined,
  today: string,
): GoalState {
  const sorted = normalizeGoals(goals);
  let metDays = 0;
  for (const [day, servings] of Object.entries(servingsByDay)) {
    if (day <= today && servings >= goalForDay(sorted, day, true)) metDays++;
  }
  const servings = servingsByDay[today] ?? 0;
  const goal = goalForDay(sorted, today, true);
  return { today: { servings, goal, met: servings >= goal && servings > 0 }, metDays };
}
