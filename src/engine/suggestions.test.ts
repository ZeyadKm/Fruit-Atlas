import { beforeEach, describe, expect, it } from 'vitest';
import type { LogEntry } from '../db/db';
import { deriveGameState } from './derive';
import { tryNext } from './suggestions';
import { backfill, fruit, input, resetSeq, type InputOpts } from './testing';

const cat = [
  fruit('apple', { popularity: 1, colorFamily: 'red', region: 'europe-med' }),
  fruit('banana', { popularity: 2, colorFamily: 'yellow', region: 'east-se-asia' }),
  fruit('cherry', { popularity: 3, colorFamily: 'red', region: 'europe-med', seasons: ['summer'], rarity: 'uncommon' }),
  fruit('date', { popularity: 4, colorFamily: 'brown', region: 'mideast-central-asia', rarity: 'uncommon' }),
  fruit('elder', { popularity: 5, colorFamily: 'purple', region: 'europe-med', seasons: ['autumn'] }),
  fruit('fig', { popularity: 6, colorFamily: 'purple', region: 'mideast-central-asia', seasons: ['summer'] }),
  fruit('guava', { popularity: 7, colorFamily: 'green', region: 'americas', rarity: 'rare' }),
  fruit('red2', { popularity: 8, colorFamily: 'red', region: 'americas' }),
  fruit('red3', { popularity: 9, colorFamily: 'red', region: 'americas' }),
];

const JULY = '2026-07-10';
const run = (logs: LogEntry[], o: InputOpts = {}, max?: number) => {
  const inp = input(logs, { catalog: cat, today: JULY, ...o });
  return tryNext(deriveGameState(inp), inp, max);
};

beforeEach(resetSeq);

describe('tryNext', () => {
  it('falls back to popularity with a default reason for a new user', () => {
    const out = run([], { today: '2026-04-10' });
    expect(out.map((s) => s.fruitId)).toEqual(['apple', 'banana', 'cherry', 'date', 'elder']);
    expect(out.every((s) => s.score === 0 && s.reasons[0] === 'Popular and easy to find')).toBe(true);
  });

  it('respects max', () => {
    expect(run([], {}, 2)).toHaveLength(2);
    expect(run([], {}, 0)).toHaveLength(0);
  });

  it('excludes discovered and avoided fruits', () => {
    const out = run([backfill('apple', '2026-01-01')], { avoid: ['banana'] }, 20);
    const ids = out.map((s) => s.fruitId);
    expect(ids).not.toContain('apple');
    expect(ids).not.toContain('banana');
    expect(ids).toHaveLength(cat.length - 2);
  });

  it('scores Try Next list (+4), in season (+3)', () => {
    const out = run([], { tryNext: ['guava', 'nope'] }, 20);
    const by = Object.fromEntries(out.map((s) => [s.fruitId, s]));
    expect(by.guava).toMatchObject({ score: 4, reasons: ['On your Try Next list'] });
    expect(by.cherry).toMatchObject({ score: 3, reasons: ['In season now'] });
    expect(by.fig!.score).toBe(3);
    expect(by.banana!.score).toBe(0); // year-round is not "in season now"
    expect(out[0]!.fruitId).toBe('guava');
    expect(out.slice(1, 3).map((s) => s.fruitId)).toEqual(['cherry', 'fig']); // tie → popularity
  });

  it('+2 for the locked colour/region specialist closest to completion', () => {
    // 1 red discovered → Red Collector at 1/5; Europe & Med at 1/5 too, but colour comes first in ACHIEVEMENTS order.
    const out = run([backfill('apple', '2026-01-01')], { today: '2026-04-10' }, 20);
    const by = Object.fromEntries(out.map((s) => [s.fruitId, s]));
    expect(by.red2).toMatchObject({ score: 2, reasons: ['+1 toward Red Collector'] });
    expect(by.cherry!.reasons).toContain('+1 toward Red Collector');
    expect(by.elder!.reasons).not.toContain('+1 toward Red Collector');
    // two europe-med fruits → Europe & Mediterranean Master (2/5) beats Red Collector (1/5... red2 is americas)
    const out2 = run([backfill('elder', '2026-01-01'), backfill('apple', '2026-01-01')], { today: '2026-04-10' }, 20);
    const cherry = out2.find((s) => s.fruitId === 'cherry')!;
    expect(cherry.reasons).toContain('+1 toward Europe & Mediterranean Master');
  });

  it('+1 for a rarity one step above the most common discovered rarity', () => {
    const out = run([backfill('apple', '2026-01-01'), backfill('banana', '2026-01-01')], { today: '2026-04-10' }, 20);
    const by = Object.fromEntries(out.map((s) => [s.fruitId, s]));
    expect(by.date!.reasons).toContain('An Uncommon find');
    expect(by.date!.score).toBe(1);
    expect(by.guava!.score).toBe(0);
  });

  it('combines scores and reasons', () => {
    const out = run([backfill('apple', '2026-01-01')], { tryNext: ['cherry'] });
    expect(out[0]).toEqual({
      fruitId: 'cherry',
      score: 4 + 3 + 2 + 1,
      reasons: ['On your Try Next list', 'In season now', '+1 toward Red Collector', 'An Uncommon find'],
    });
  });
});

import { describe as describe2, expect as expect2, it as it2 } from 'vitest';
import { CATALOG as CAT } from '../catalog';
import { deriveGameState as derive2 } from './derive';
import { tryNext as tryNext2 } from './suggestions';

describe2('tryNext with a home country', () => {
  it2('adds "From your part of the world" for fruits from the person’s region', () => {
    const input = { logs: [], profile: { hemisphere: 'north' as const, country: 'IN' }, catalog: CAT, today: '2026-11-26' };
    const state = derive2(input);
    const all = tryNext2(state, input, CAT.length);
    const local = all.filter((s) => s.reasons.includes('From your part of the world'));
    expect2(local.length).toBeGreaterThan(0);
    for (const s of local) expect2(CAT.find((f) => f.id === s.fruitId)?.region).toBe('south-asia');
    const without = tryNext2(derive2({ ...input, profile: { hemisphere: 'north' as const } }), { ...input, profile: { hemisphere: 'north' as const } }, CAT.length);
    expect2(without.some((s) => s.reasons.includes('From your part of the world'))).toBe(false);
  });
});
