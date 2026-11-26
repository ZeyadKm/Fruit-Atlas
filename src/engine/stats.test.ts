import { beforeEach, describe, expect, it } from 'vitest';
import { deriveGameState } from './derive';
import { weeklyRecap } from './stats';
import { backfill, fruit, input, log, resetSeq } from './testing';

const cat = [
  fruit('apple', { colorFamily: 'red' }),
  fruit('kiwi', { colorFamily: 'green', rarity: 'rare' }),
  fruit('mango', { colorFamily: 'orange', rarity: 'rare' }),
  fruit('lychee', { colorFamily: 'red', rarity: 'uncommon' }),
];

beforeEach(resetSeq);

describe('stats', () => {
  it('totals, top fruits, top rated, rarest found', () => {
    const logs = [
      backfill('lychee', '2026-01-01', { rating: 5 }),
      log('apple', '2026-11-23', { servings: 2, rating: 4 }),
      log('apple', '2026-11-24', { servings: 1, rating: 2 }),
      log('kiwi', '2026-11-24', { servings: 1.5, rating: 5 }),
      log('mango', '2026-11-25', { servings: 1.5 }),
      log('custom-x', '2026-11-25', { servings: 3, rating: 1 }),
    ];
    const s = deriveGameState(input(logs, { catalog: cat, today: '2026-11-26' }));
    expect(s.stats.totalServings).toBe(9);
    expect(s.stats.daysLogged).toBe(3);
    expect(s.stats.topFruits).toEqual([
      { fruitId: 'apple', servings: 3, logs: 2 },
      { fruitId: 'custom-x', servings: 3, logs: 1 },
      { fruitId: 'kiwi', servings: 1.5, logs: 1 },
      { fruitId: 'mango', servings: 1.5, logs: 1 },
    ]);
    expect(s.stats.topRated).toEqual([
      { fruitId: 'kiwi', average: 5, count: 1 },
      { fruitId: 'lychee', average: 5, count: 1 },
      { fruitId: 'apple', average: 3, count: 2 },
      { fruitId: 'custom-x', average: 1, count: 1 },
    ]);
    // kiwi and mango are both rare; kiwi was discovered first
    expect(s.stats.rarestFound).toEqual({ fruitId: 'kiwi', rarity: 'rare', day: '2026-11-24', n: 3 });
  });

  it('empty state', () => {
    const s = deriveGameState(input([], { catalog: cat, today: '2026-11-26' }));
    expect(s.stats).toEqual({ totalServings: 0, daysLogged: 0, topFruits: [], topRated: [], rarestFound: null });
  });
});

describe('weeklyRecap', () => {
  it('summarises one ISO week', () => {
    const logs = [
      log('apple', '2026-11-22'), // Sunday of W47
      log('apple', '2026-11-23', { servings: 2 }), // Monday W48
      log('kiwi', '2026-11-24'),
      log('custom-x', '2026-11-24', { servings: 2 }),
      log('mango', '2026-11-29'), // Sunday W48
      log('lychee', '2026-11-30'), // W49
    ];
    const inp = input(logs, { catalog: cat, today: '2026-11-30' });
    const s = deriveGameState(inp);
    const r = weeklyRecap(s, inp, '2026-W48');
    expect(r.days).toEqual(['2026-11-23', '2026-11-24', '2026-11-25', '2026-11-26', '2026-11-27', '2026-11-28', '2026-11-29']);
    expect(r.servings).toBe(6);
    expect(r.distinctFruits).toBe(4);
    expect(r.newDiscoveries).toEqual(['kiwi', 'mango']);
    expect(r.colors).toEqual(['green', 'orange', 'red']);
    expect(r.bestDay).toEqual({ day: '2026-11-24', servings: 3 });
    const sum = r.days.reduce((n, d) => n + (s.xp.perDay[d] ?? 0), 0);
    expect(r.xp).toBe(sum);
    expect(Object.keys(r.xpByDay)).toEqual(r.days);
    expect(r.xpByDay['2026-11-25']).toBe(0);
  });

  it('empty week', () => {
    const inp = input([], { catalog: cat, today: '2026-11-30' });
    const r = weeklyRecap(deriveGameState(inp), inp, '2026-W40');
    expect(r).toMatchObject({ servings: 0, distinctFruits: 0, newDiscoveries: [], xp: 0, colors: [], bestDay: null });
  });
});
