/** Fruits Atlas game engine: pure, deterministic derivation of every game number from the log. */
export type { EngineInput, DayBucket, DiscoveryRecord } from './types';
export { isRealLog, isCountedEntry } from './types';

export * from './economy';

export { baseCurve, baseXp, discoveryXp, varietyXp, achievementXp, formMultiplier, xpForLog, ZERO_XP, computeEntryXp } from './xp';
export type { XpBreakdown, EntryXpResult } from './xp';

export { RANKS, levelFor, rankFor, xpForLevel, xpToReach } from './levels';
export type { Rank, RankId, LevelInfo } from './levels';

export { computeCoverage, completion, findDiscoveries } from './coverage';
export type { Coverage, CoverageCell } from './coverage';

export { seasonOfDay, isInSeason } from './seasons';
export type { CalendarSeason } from './seasons';

export { walkStreak, computeStreak, computeGoal, goalForDay, normalizeGoals, isVacationDay } from './streaks';
export type { StreakState, StreakWalk, GoalState } from './streaks';

export {
  ACHIEVEMENTS,
  TRACKS,
  TRACK_LABELS,
  TIER_LABELS,
  TIER_ORDER,
  getAchievement,
  achievementSteps,
  achievementStatuses,
  replayAchievements,
  emptyCounters,
  isMidnightSnack,
} from './achievements';
export type { AchievementDef, AchievementStatus, Counters, Track, Unlock, ReplayContext, ReplayResult } from './achievements';

export { tryNext, SUGGESTION_SCORES } from './suggestions';
export type { Suggestion } from './suggestions';

export { computeStats, weeklyRecap } from './stats';
export type { Stats, WeeklyRecap, FruitServings, FruitRating, RarestFind } from './stats';

export { isoWeekKey, isoWeekDays, dayNumber, dayFromNumber, shiftDay, daysBetween, weekday } from './days';

export { diffStates, revocations, isStreakMilestone } from './diff';
export type { CelebrationEvent, TierRef } from './diff';

export { deriveGameState, bucketByDay, compareEntries } from './derive';
export type { GameState, UnlockEvent } from './derive';
