import { regionOfCountry } from '../lib/countries';
import { RARITIES, RARITY_LABELS, type FruitData, type Rarity } from '../catalog/types';
import { isInSeason } from './seasons';
import type { EngineInput } from './types';
import type { GameState } from './derive';

export interface Suggestion {
  fruitId: string;
  score: number;
  /** Why it was suggested (always at least one). */
  reasons: string[];
}

export const SUGGESTION_SCORES = {
  tryNext: 4,
  inSeason: 3,
  achievement: 2,
  rarityStep: 1,
  localRegion: 1,
} as const;

/** Mode of the user's discovered rarities (the more common rarity wins ties), or null. */
function commonestRarity(state: GameState, fruitById: ReadonlyMap<string, FruitData>): Rarity | null {
  const counts = new Map<Rarity, number>();
  for (const id of state.discovered) {
    const f = fruitById.get(id);
    if (f) counts.set(f.rarity, (counts.get(f.rarity) ?? 0) + 1);
  }
  let best: Rarity | null = null;
  let bestN = 0;
  for (const r of RARITIES) {
    const n = counts.get(r) ?? 0;
    if (n > bestN) {
      best = r;
      bestN = n;
    }
  }
  return best;
}

/** The locked colour/region specialist achievement closest to completion (needs some progress). */
function closestSpecialist(state: GameState) {
  let best: GameState['achievements'][number] | undefined;
  for (const a of state.achievements) {
    if (!(a.id.startsWith('color-') || a.id.startsWith('region-'))) continue;
    if (a.tier !== null || a.value <= 0) continue;
    if (!best || a.progress > best.progress) best = a;
  }
  return best;
}

/**
 * Up to `max` undiscovered, non-avoided catalog fruits to try next, best first.
 * Scores: Try Next list +4 · in season today +3 · advances the closest colour/region specialist +2 ·
 * one rarity step above the user's commonest discovered rarity +1. Ties → more popular first.
 */
export function tryNext(state: GameState, input: EngineInput, max = 5): Suggestion[] {
  const fruitById = new Map(input.catalog.map((f) => [f.id, f]));
  const avoided = new Set(input.profile.avoid ?? []);
  const pinned = new Set(input.profile.tryNext ?? []);
  const hemisphere = input.profile.hemisphere;
  const specialist = closestSpecialist(state);
  const commonest = commonestRarity(state, fruitById);
  const stepUp = commonest ? RARITIES[RARITIES.indexOf(commonest) + 1] : undefined;
  const homeRegion = regionOfCountry(input.profile.country);

  const scored: (Suggestion & { popularity: number })[] = [];
  for (const f of input.catalog) {
    if (state.discoveredSet.has(f.id) || avoided.has(f.id)) continue;
    let score = 0;
    const reasons: string[] = [];
    if (pinned.has(f.id)) {
      score += SUGGESTION_SCORES.tryNext;
      reasons.push('On your Try Next list');
    }
    if (isInSeason(f, state.today, hemisphere)) {
      score += SUGGESTION_SCORES.inSeason;
      reasons.push('In season now');
    }
    if (specialist && (specialist.id === `color-${f.colorFamily}` || specialist.id === `region-${f.region}`)) {
      score += SUGGESTION_SCORES.achievement;
      reasons.push(`+1 toward ${specialist.name}`);
    }
    if (stepUp && f.rarity === stepUp) {
      score += SUGGESTION_SCORES.rarityStep;
      reasons.push(`${/^[AEIOU]/.test(RARITY_LABELS[stepUp]) ? 'An' : 'A'} ${RARITY_LABELS[stepUp]} find`);
    }
    if (homeRegion && f.region === homeRegion) {
      score += SUGGESTION_SCORES.localRegion;
      reasons.push('From your part of the world');
    }
    if (reasons.length === 0) reasons.push('Popular and easy to find');
    scored.push({ fruitId: f.id, score, reasons, popularity: f.popularity });
  }
  scored.sort((a, b) => b.score - a.score || a.popularity - b.popularity || (a.fruitId < b.fruitId ? -1 : 1));
  return scored.slice(0, Math.max(0, max)).map(({ fruitId, score, reasons }) => ({ fruitId, score, reasons }));
}
