import { beforeEach, describe, expect, it } from 'vitest';
import type { Form } from '../db/db';
import { baseCurve, baseXp, discoveryXp, varietyXp } from './xp';
import { deriveGameState } from './derive';
import { ACHIEVEMENT_XP, DISCOVERY_XP, FORM_MULTIPLIERS } from './economy';
import { backfill, fruit, input, log, resetSeq } from './testing';

const D = '2026-05-04';
const cat = [
  fruit('a'),
  fruit('b', { rarity: 'uncommon' }),
  fruit('c', { rarity: 'rare' }),
  fruit('d', { rarity: 'exotic' }),
  fruit('e', { rarity: 'legendary' }),
  fruit('f'),
];

/** Derive with only achievement XP removed so log XP rules can be asserted precisely. */
const derive = (logs: ReturnType<typeof log>[], extra: Parameters<typeof input>[1] = {}) =>
  deriveGameState(input(logs, { catalog: cat, today: D, ...extra }));

beforeEach(resetSeq);

describe('base XP curve', () => {
  it.each([
    [0, 0],
    [0.5, 5],
    [1, 10],
    [1.5, 12.5],
    [2, 15],
    [3, 15],
    [5, 15],
  ])('f(%f) = %f', (s, xp) => expect(baseCurve(s)).toBe(xp));

  it.each<[Form, number, number, number]>([
    ['fresh', 0, 1, 10],
    ['fresh', 1, 2, 5],
    ['fresh', 2, 3, 0],
    ['fresh', 0, 5, 15],
    ['fresh', 0, 0.5, 5],
    ['fresh', 0.5, 1, 5],
    ['fresh', 1, 1.5, 3], // 2.5 rounds half up
    ['juice', 0, 1, 5],
    ['juice', 0, 2, 8], // 7.5 → 8
    ['juice', 0, 0.5, 3], // 2.5 → 3
    ['cooked', 0, 1, 8], // 7.5 → 8
    ['dried', 0, 2, 11], // 11.25 → 11
    ['smoothie', 1, 2, 4], // 3.75 → 4
  ])('%s %f→%f servings = %i XP', (form, a, b, xp) => expect(baseXp(form, a, b)).toBe(xp));

  it('form multipliers match PRD', () => {
    expect(FORM_MULTIPLIERS).toEqual({ fresh: 1, cooked: 0.75, dried: 0.75, smoothie: 0.75, juice: 0.5 });
  });
});

describe('per-log XP', () => {
  it('diminishing returns with half servings accumulate across logs', () => {
    const s = derive([
      backfill('a', '2026-01-01'),
      log('a', D, { servings: 0.5, time: '08:00' }),
      log('a', D, { servings: 0.5, time: '09:00' }),
      log('a', D, { servings: 0.5, time: '10:00' }),
      log('a', D, { servings: 0.5, time: '11:00' }),
      log('a', D, { servings: 1, time: '12:00' }),
    ]);
    const bases = Object.values(s.xp.perLog).map((x) => x.base);
    expect(bases).toEqual([0, 5, 5, 3, 3, 0]);
  });

  it('caps at 15 per fruit per day, resets the next day', () => {
    const s = derive([log('a', '2026-05-03', { servings: 5 }), log('a', D, { servings: 1 }), log('a', D, { servings: 1, time: '13:00' })]);
    const xp = Object.values(s.xp.perLog);
    expect(xp.map((x) => x.base)).toEqual([15, 10, 5]);
  });

  it('juice halves base XP but never discovery', () => {
    const s = derive([log('c', D, { form: 'juice' })]);
    const [x] = Object.values(s.xp.perLog);
    expect(x).toEqual({ base: 5, discovery: DISCOVERY_XP.rare, variety: 0, achievement: 0, total: 5 + 120 });
  });

  it('mixed forms: fresh then juice of the same fruit', () => {
    const s = derive([log('a', D, { time: '08:00' }), log('a', D, { form: 'juice', time: '09:00' })]);
    expect(Object.values(s.xp.perLog).map((x) => x.base)).toEqual([10, 3]);
  });

  it.each([
    ['a', 50],
    ['b', 75],
    ['c', 120],
    ['d', 200],
    ['e', 300],
  ])('logged discovery of %s pays %i by rarity', (id, xp) => {
    const s = derive([log(id, D)]);
    expect(Object.values(s.xp.perLog)[0]!.discovery).toBe(xp);
    expect(discoveryXp('log', cat.find((f) => f.id === id)!)).toBe(xp);
  });

  it('backfill discovery pays 20 flat, no base, and blocks a later logged discovery bonus', () => {
    const s = derive([backfill('e', '2026-01-01'), log('e', D)]);
    const [bf, lg] = Object.values(s.xp.perLog);
    expect(bf).toEqual({ base: 0, discovery: 20, variety: 0, achievement: 0, total: 20 });
    expect(lg).toEqual({ base: 10, discovery: 0, variety: 0, achievement: 0, total: 10 });
  });

  it('only the chronologically first entry discovers, regardless of array order', () => {
    const later = log('c', D, { time: '18:00', id: 'late' });
    const earlier = log('c', D, { time: '07:00', id: 'early' });
    const s = derive([later, earlier]);
    expect(s.xp.perLog.early!.discovery).toBe(120);
    expect(s.xp.perLog.late!.discovery).toBe(0);
  });

  it('custom fruits earn base XP only', () => {
    const s = derive([log('custom-x', D, { servings: 2 }), log('custom-y', D), log('custom-z', D)]);
    const xp = Object.values(s.xp.perLog);
    expect(xp.map((x) => x.base)).toEqual([15, 10, 10]);
    expect(xp.every((x) => x.discovery === 0)).toBe(true);
    expect(s.discovered).toEqual([]);
  });

  it.each([
    [0, 1, 0],
    [1, 2, 0],
    [2, 3, 15],
    [3, 4, 0],
    [4, 5, 30],
    [5, 6, 0],
    [0, 5, 45],
  ])('varietyXp(%i→%i) = %i', (a, b, xp) => expect(varietyXp(a, b)).toBe(xp));

  it('variety bonus goes to the logs that reach 3 and 5 distinct fruits (custom included)', () => {
    const ids = ['a', 'a', 'b', 'custom-q', 'c', 'd', 'f'];
    const logs = ids.map((id, i) => log(id, D, { time: `0${i + 1}:30`, id: `v${i}`, createdAt: '2026-01-01T00:00:00.000Z' }));
    const s = derive(logs);
    expect(logs.map((l) => s.xp.perLog[l.id]!.variety)).toEqual([0, 0, 0, 15, 0, 30, 0]);
  });

  it('variety needs real logs: backfill does not count', () => {
    const s = derive([backfill('a', D), backfill('b', D), log('c', D)]);
    expect(Object.values(s.xp.perLog).reduce((n, x) => n + x.variety, 0)).toBe(0);
  });

  it('totals add up, achievement XP is credited to the unlock day', () => {
    const s = derive([log('a', '2026-05-03'), log('b', D)]);
    const logXp = 10 + 50 + 10 + 75;
    // first-bite (bronze) unlocks on 05-03
    expect(s.xp.achievementXp).toBe(ACHIEVEMENT_XP.bronze);
    expect(s.xp.total).toBe(logXp + 25);
    expect(s.xp.perDay).toEqual({ '2026-05-03': 60 + 25, [D]: 85 });
    expect(s.xp.total).toBe(Object.values(s.xp.perDay).reduce((a, b) => a + b, 0));
    expect(s.xp.base + s.xp.discovery + s.xp.variety + s.xp.achievementXp).toBe(s.xp.total);
  });

  it('ignores zero-serving logs and entries after today, but lists them in perLog with zeros', () => {
    const s = derive([log('a', D, { servings: 0, id: 'zero' }), log('b', '2026-05-05', { id: 'future' })]);
    expect(s.xp.perLog.zero).toEqual({ base: 0, discovery: 0, variety: 0, achievement: 0, total: 0 });
    expect(s.xp.perLog.future!.total).toBe(0);
    expect(s.xp.total).toBe(0);
    expect(s.discovered).toEqual([]);
  });
});
