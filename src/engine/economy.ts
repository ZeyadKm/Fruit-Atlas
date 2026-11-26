import type { Form } from '../db/db';
import type { Rarity } from '../catalog/types';

/**
 * Every tunable game number, in one place. Source: PRD §7.1 / ENGINE-SPEC.
 */

/** Base XP for the first serving of a fruit on a day. */
export const BASE_FIRST_SERVING_XP = 10;
/** Base XP for the second serving of the same fruit on the same day. Third+ earns 0. */
export const BASE_SECOND_SERVING_XP = 5;
/** Max base XP per fruit per day (before form multipliers). */
export const BASE_DAILY_CAP_XP = BASE_FIRST_SERVING_XP + BASE_SECOND_SERVING_XP;

/** Multiplies base XP only (never discovery). */
export const FORM_MULTIPLIERS: Readonly<Record<Form, number>> = {
  fresh: 1,
  cooked: 0.75,
  dried: 0.75,
  smoothie: 0.75,
  juice: 0.5,
};

/** First Discovery XP for a real log, by rarity. */
export const DISCOVERY_XP: Readonly<Record<Rarity, number>> = {
  common: 50,
  uncommon: 75,
  rare: 120,
  exotic: 200,
  legendary: 300,
};

/** First Discovery XP for an onboarding backfill entry (flat, no rarity bonus). */
export const BACKFILL_DISCOVERY_XP = 20;

/** Variety bonus: distinct fruits with a real log in one day → XP (cumulative). */
export const VARIETY_BONUSES: readonly { readonly distinct: number; readonly xp: number }[] = [
  { distinct: 3, xp: 15 },
  { distinct: 5, xp: 30 },
];

export type AchievementTier = 'bronze' | 'silver' | 'gold' | 'secret';

/** XP paid once per unlocked tier. */
export const ACHIEVEMENT_XP: Readonly<Record<AchievementTier, number>> = {
  bronze: 25,
  silver: 60,
  gold: 150,
  secret: 100,
};

/** XP to go from level L to L+1 = LEVEL_BASE_XP + LEVEL_STEP_XP × (L − 1). */
export const LEVEL_BASE_XP = 100;
export const LEVEL_STEP_XP = 25;

/** Daily servings goal when the user hasn't chosen one. */
export const DEFAULT_DAILY_GOAL = 3;

/** A streak freeze is earned every this many consecutive counted days. */
export const FREEZE_EVERY_DAYS = 7;
/** Max freezes banked at once. */
export const MAX_FREEZES = 2;

/** Streak lengths that trigger a celebration (then every 100 days beyond the last). */
export const STREAK_MILESTONES: readonly number[] = [3, 7, 14, 21, 30, 50, 75, 100, 150, 200, 250, 300, 365];
