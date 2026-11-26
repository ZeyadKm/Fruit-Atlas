import type { AchievementTier } from './economy';
import { STREAK_MILESTONES } from './economy';
import type { Track } from './achievements';
import type { GameState } from './derive';

export type CelebrationEvent =
  | { kind: 'discovery'; fruitId: string; n: number }
  | {
      kind: 'level';
      fromLevel: number;
      level: number;
      rank: string;
      rankEmoji: string;
      /** True when the level-up crossed into a new rank. */
      rankChanged: boolean;
    }
  | { kind: 'achievement'; id: string; tier: AchievementTier; name: string; track: Track }
  | { kind: 'goal'; servings: number; goal: number }
  | { kind: 'streak'; days: number };

export interface TierRef {
  id: string;
  tier: AchievementTier;
  name: string;
}

/** Is `n` a streak milestone? (listed milestones, then every 100 days beyond the last). */
export function isStreakMilestone(n: number): boolean {
  if (STREAK_MILESTONES.includes(n)) return true;
  const last = STREAK_MILESTONES[STREAK_MILESTONES.length - 1] ?? 0;
  return n > last && n % 100 === 0;
}

function unlockedTiers(state: GameState): TierRef[] {
  const out: TierRef[] = [];
  for (const a of state.achievements) for (const u of a.unlocked) out.push({ id: a.id, tier: u.tier, name: a.name });
  return out;
}

/**
 * Celebrations to queue after a user action, in order: discoveries (#n), one merged level-up,
 * achievement unlocks (each tier), goal reached today, streak milestone.
 */
export function diffStates(before: GameState, after: GameState): CelebrationEvent[] {
  const events: CelebrationEvent[] = [];

  const fresh = after.discovered.filter((id) => !before.discoveredSet.has(id));
  for (const id of fresh) events.push({ kind: 'discovery', fruitId: id, n: after.discoveryIndex[id] ?? 0 });

  if (after.level.level > before.level.level) {
    events.push({
      kind: 'level',
      fromLevel: before.level.level,
      level: after.level.level,
      rank: after.level.rank.name,
      rankEmoji: after.level.rank.emoji,
      rankChanged: after.level.rank.id !== before.level.rank.id,
    });
  }

  const had = new Set(unlockedTiers(before).map((t) => `${t.id}:${t.tier}`));
  for (const a of after.achievements) {
    for (const u of a.unlocked) {
      if (!had.has(`${a.id}:${u.tier}`)) events.push({ kind: 'achievement', id: a.id, tier: u.tier, name: a.name, track: a.track });
    }
  }

  if (after.goal.today.met && !before.goal.today.met) {
    events.push({ kind: 'goal', servings: after.goal.today.servings, goal: after.goal.today.goal });
  }

  if (after.streak.current > before.streak.current) {
    let hit = 0;
    for (let n = before.streak.current + 1; n <= after.streak.current; n++) if (isStreakMilestone(n)) hit = n;
    if (hit > 0) events.push({ kind: 'streak', days: hit });
  }

  return events;
}

/** Achievement tiers unlocked in `before` that `after` would lose (warn before an edit/delete, ACHV-06). */
export function revocations(before: GameState, after: GameState): TierRef[] {
  const keep = new Set(unlockedTiers(after).map((t) => `${t.id}:${t.tier}`));
  return unlockedTiers(before).filter((t) => !keep.has(`${t.id}:${t.tier}`));
}
