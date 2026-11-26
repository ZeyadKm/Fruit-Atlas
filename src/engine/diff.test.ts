import { beforeEach, describe, expect, it } from 'vitest';
import type { LogEntry } from '../db/db';
import { deriveGameState } from './derive';
import { diffStates, isStreakMilestone, revocations } from './diff';
import { shiftDay } from './days';
import { backfill, input, log, resetSeq } from './testing';

const D = '2026-07-06';
const derive = (logs: LogEntry[], today = D) => deriveGameState(input(logs, { today }));

beforeEach(resetSeq);

describe('diffStates', () => {
  it('orders discoveries, one merged level-up, achievements, goal, streak', () => {
    const history = Array.from({ length: 6 }, (_, i) => log('g000', shiftDay(D, i - 6)));
    const before = derive([...history, ...[1, 2, 3, 4, 5, 6, 7, 8].map((i) => backfill(`g00${i}`, '2026-06-01'))]);
    const today = [log('g009', D, { servings: 1 }), log('rare1', D, { servings: 2, time: '13:00' }), log('legend1', D, { time: '14:00' })];
    const after = derive([...history, ...[1, 2, 3, 4, 5, 6, 7, 8].map((i) => backfill(`g00${i}`, '2026-06-01')), ...today]);
    const ev = diffStates(before, after);
    const kinds = ev.map((e) => e.kind);
    expect(kinds.filter((k) => k === 'level')).toHaveLength(1);
    // ordering
    const order = ['discovery', 'level', 'achievement', 'goal', 'streak'];
    const idx = kinds.map((k) => order.indexOf(k));
    expect([...idx].sort((a, b) => a - b)).toEqual(idx);
    expect(ev.filter((e) => e.kind === 'discovery')).toEqual([
      { kind: 'discovery', fruitId: 'g009', n: 10 },
      { kind: 'discovery', fruitId: 'rare1', n: 11 },
      { kind: 'discovery', fruitId: 'legend1', n: 12 },
    ]);
    const lvl = ev.find((e) => e.kind === 'level');
    expect(lvl).toMatchObject({ fromLevel: before.level.level, level: after.level.level });
    expect(after.level.level - before.level.level).toBeGreaterThan(1);
    const ach = ev.filter((e) => e.kind === 'achievement').map((e) => (e.kind === 'achievement' ? `${e.id}:${e.tier}` : ''));
    expect(ach).toEqual(expect.arrayContaining(['explorer:bronze', 'rare-find:bronze', 'exotic-hunter:silver', 'legend:gold', 'streak:bronze']));
    expect(ev).toContainEqual({ kind: 'goal', servings: 4, goal: 3 });
    expect(ev.at(-1)).toEqual({ kind: 'streak', days: 7 });
  });

  it('flags a rank change', () => {
    const before = derive([]);
    const after = derive(['legend1', 'exotic1', 'durian'].map((id) => log(id, D)));
    const lvl = diffStates(before, after).find((e) => e.kind === 'level');
    expect(lvl).toMatchObject({ kind: 'level', fromLevel: 1, rankChanged: true, rank: 'Sprout', rankEmoji: '🌿' });
  });

  it('no events when nothing changed; goal only once', () => {
    const a = derive([log('g000', D, { servings: 3 })]);
    const b = derive([log('g000', D, { servings: 3 }), log('g001', D, { time: '14:00' })]);
    expect(diffStates(a, a)).toEqual([]);
    expect(diffStates(a, b).some((e) => e.kind === 'goal')).toBe(false);
  });

  it.each([
    [3, true],
    [4, false],
    [7, true],
    [365, true],
    [400, true],
    [450, false],
    [500, true],
  ])('isStreakMilestone(%i) = %s', (n, want) => expect(isStreakMilestone(n)).toBe(want));
});

describe('revocations', () => {
  it('lists tiers that a delete would revoke', () => {
    const tomato = log('tomato', D);
    const logs = [...Array.from({ length: 10 }, (_, i) => backfill(`g00${i}`.replace('g0010', 'g010'), D)), tomato];
    const before = derive(logs);
    const after = derive(logs.filter((l) => l !== tomato && l.fruitId !== 'g009'));
    const lost = revocations(before, after).map((t) => `${t.id}:${t.tier}`);
    expect(lost).toEqual(expect.arrayContaining(['explorer:bronze', 'surprise-fruit:secret']));
    expect(lost).not.toContain('first-bite:bronze');
    expect(revocations(after, before)).toEqual([]);
  });
});
