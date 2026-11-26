import { LEVEL_BASE_XP, LEVEL_STEP_XP } from './economy';

export type RankId = 'seedling' | 'sprout' | 'blossom' | 'orchard-keeper' | 'grove-guardian' | 'fruit-sage';

export interface Rank {
  id: RankId;
  name: string;
  emoji: string;
  /** First level of this rank. */
  minLevel: number;
}

/** Ordered lowest → highest (PRD §7.2). */
export const RANKS: readonly Rank[] = [
  { id: 'seedling', name: 'Seedling', emoji: '🌱', minLevel: 1 },
  { id: 'sprout', name: 'Sprout', emoji: '🌿', minLevel: 5 },
  { id: 'blossom', name: 'Blossom', emoji: '🌸', minLevel: 10 },
  { id: 'orchard-keeper', name: 'Orchard Keeper', emoji: '🧺', minLevel: 15 },
  { id: 'grove-guardian', name: 'Grove Guardian', emoji: '🌳', minLevel: 20 },
  { id: 'fruit-sage', name: 'Fruit Sage', emoji: '🍃', minLevel: 30 },
];

export interface LevelInfo {
  level: number;
  rank: Rank;
  totalXp: number;
  /** XP earned since reaching the current level. */
  xpIntoLevel: number;
  /** XP needed to go from this level to the next. */
  xpForLevel: number;
  /** Cumulative XP at which the next level is reached. */
  totalForNext: number;
  /** xpForLevel − xpIntoLevel. */
  xpToNext: number;
  /** 0–1 progress through the current level (for the XP bar). */
  progress: number;
}

/** XP needed to go from `level` to `level + 1`. */
export function xpForLevel(level: number): number {
  return LEVEL_BASE_XP + LEVEL_STEP_XP * (level - 1);
}

/** Cumulative XP needed to reach `level` (level 1 = 0). */
export function xpToReach(level: number): number {
  const k = Math.max(0, Math.floor(level) - 1);
  return LEVEL_BASE_XP * k + (LEVEL_STEP_XP * k * (k - 1)) / 2;
}

export function rankFor(level: number): Rank {
  let out = RANKS[0]!;
  for (const r of RANKS) if (level >= r.minLevel) out = r;
  return out;
}

export function levelFor(totalXp: number): LevelInfo {
  const xp = Math.max(0, Math.floor(totalXp));
  let level = 1;
  while (xpToReach(level + 1) <= xp) level++;
  const start = xpToReach(level);
  const need = xpForLevel(level);
  const into = xp - start;
  return {
    level,
    rank: rankFor(level),
    totalXp: xp,
    xpIntoLevel: into,
    xpForLevel: need,
    totalForNext: start + need,
    xpToNext: need - into,
    progress: into / need,
  };
}
