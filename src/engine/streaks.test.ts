import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { DateRange } from '../db/db';
import { computeGoal, goalForDay, walkStreak } from './streaks';
import { shiftDay } from './days';
import { deriveGameState } from './derive';
import { backfill, input, log, resetSeq } from './testing';

const START = '2026-03-02'; // a Monday

/**
 * Pattern chars from START: x = counted, . = nothing, v = vacation (no log), V = vacation with a log.
 * The last char is today.
 */
function run(pattern: string, extraVacations: DateRange[] = []) {
  const counted = new Set<string>();
  const vacations: DateRange[] = [...extraVacations];
  [...pattern].forEach((ch, i) => {
    const d = shiftDay(START, i);
    if (ch === 'x' || ch === 'V') counted.add(d);
    if (ch === 'v' || ch === 'V') vacations.push({ start: d, end: d });
  });
  const today = shiftDay(START, pattern.length - 1);
  return { ...walkStreak(counted, vacations, today).state, day: (i: number) => shiftDay(START, i) };
}

const x = (n: number) => 'x'.repeat(n);

describe('streaks', () => {
  it.each([
    ['x', 1, 1, 0, false],
    ['xx.', 2, 2, 0, true],
    ['xx..', 0, 2, 0, true],
    ['xx..x', 1, 2, 0, false],
    [x(7), 7, 7, 1, false],
    [x(7) + '.x', 8, 8, 0, false],
    [x(7) + '..x', 1, 7, 0, false],
    [x(14), 14, 14, 2, false],
    [x(21), 21, 21, 2, false],
    [x(21) + '...x', 1, 21, 0, false],
    [x(21) + '..x', 22, 22, 0, false],
    ['xxvvvx', 3, 3, 0, false],
    ['xxvvv.', 2, 2, 0, true],
    ['Vx', 2, 2, 0, false],
    ['xxxvxxxx', 7, 7, 1, false],
    ['xxxxx.' + x(7), 7, 7, 1, false],
    [x(6) + '.', 6, 6, 0, true],
  ])('%s → current %i, best %i, freezes %i, pending %s', (pattern, current, best, freezes, pending) => {
    const s = run(pattern);
    expect({ current: s.current, best: s.best, freezes: s.freezes, pendingToday: s.pendingToday }).toEqual({
      current,
      best,
      freezes,
      pendingToday: pending,
    });
  });

  it('records the days freezes were spent', () => {
    const s = run(x(14) + '.x.x');
    expect(s.freezesUsed).toEqual([s.day(14), s.day(16)]);
    expect(s.current).toBe(16);
    expect(s.freezes).toBe(0);
  });

  it('counts counted days and the last counted day', () => {
    const s = run('x.x..x.');
    expect(s.countedDays).toBe(3);
    expect(s.lastCountedDay).toBe(s.day(5));
  });

  it('vacation ranges spanning several days are neutral; onVacation reflects today', () => {
    const s = run('xx....', [{ start: shiftDay(START, 2), end: shiftDay(START, 10) }]);
    expect(s.current).toBe(2);
    expect(s.onVacation).toBe(true);
    expect(s.pendingToday).toBe(true);
  });

  it('no counted days → zeros', () => {
    const w = walkStreak(new Set(), [], '2026-03-02');
    expect(w.state).toEqual({
      current: 0,
      best: 0,
      freezes: 0,
      freezesUsed: [],
      countedDays: 0,
      pendingToday: true,
      onVacation: false,
      lastCountedDay: null,
    });
  });

  it('ignores counted days after today', () => {
    const w = walkStreak(new Set(['2026-03-01', '2026-03-05']), [], '2026-03-02');
    expect(w.state.current).toBe(1);
    expect(w.state.countedDays).toBe(1);
  });

  it('bestByDay tracks the best streak as of each counted day', () => {
    const days = ['2026-03-01', '2026-03-02', '2026-03-04'];
    const w = walkStreak(new Set(days), [], '2026-03-04');
    expect([...w.bestByDay]).toEqual([
      ['2026-03-01', 1],
      ['2026-03-02', 2],
      ['2026-03-04', 2],
    ]);
  });

  describe('across DST transitions (America/New_York and Europe/Berlin)', () => {
    const prevTz = process.env.TZ;
    afterEach(() => {
      if (prevTz === undefined) delete process.env.TZ;
      else process.env.TZ = prevTz;
    });
    it.each(['America/New_York', 'Europe/Berlin', 'Australia/Sydney', 'UTC'])('a week of daily logs spanning DST is a 7-day streak (%s)', (tz) => {
      process.env.TZ = tz;
      resetSeq();
      if (tz !== 'UTC') {
        // Sanity: the zone really applies (offsets differ between winter and summer).
        expect(new Date(2026, 0, 15).getTimezoneOffset()).not.toBe(new Date(2026, 6, 15).getTimezoneOffset());
      }
      for (const start of ['2026-03-05', '2026-03-26', '2026-10-22', '2026-10-29', '2026-04-02']) {
        const logs = Array.from({ length: 7 }, (_, i) => log('g000', shiftDay(start, i), { time: '00:30' }));
        const s = deriveGameState(input(logs, { today: shiftDay(start, 7) }));
        expect(s.streak.current).toBe(7);
        expect(s.streak.freezes).toBe(1);
        expect(s.streak.pendingToday).toBe(true);
        expect(s.stats.daysLogged).toBe(7);
      }
    });
  });
});

describe('goals', () => {
  const goals = [
    { from: '2026-03-10', goal: 5 },
    { from: '2026-03-01', goal: 2 },
  ];
  it.each([
    ['2026-02-28', 3],
    ['2026-03-01', 2],
    ['2026-03-09', 2],
    ['2026-03-10', 5],
    ['2027-01-01', 5],
  ])('goal on %s = %i (history unsorted)', (day, goal) => expect(goalForDay(goals, day)).toBe(goal));

  it('defaults to 3 with no history', () => {
    expect(goalForDay(undefined, '2026-01-01')).toBe(3);
    expect(goalForDay([], '2026-01-01')).toBe(3);
  });

  it('later change on the same day wins', () => {
    expect(goalForDay([{ from: '2026-03-01', goal: 2 }, { from: '2026-03-01', goal: 4 }], '2026-03-01')).toBe(4);
  });

  it('metDays applies the goal in effect on each day', () => {
    const g = computeGoal({ '2026-02-28': 3, '2026-03-01': 2, '2026-03-09': 1, '2026-03-10': 4, '2026-03-11': 5 }, goals, '2026-03-11');
    expect(g.metDays).toBe(3);
    expect(g.today).toEqual({ servings: 5, goal: 5, met: true });
  });

  describe('via deriveGameState', () => {
    beforeEach(resetSeq);
    it('counts real-log servings (custom fruits included, backfill excluded)', () => {
      const D = '2026-03-11';
      const s = deriveGameState(
        input([backfill('g001', D), log('g000', D, { servings: 1.5 }), log('custom-a', D, { servings: 1 })], { today: D, goals: [{ from: '2026-01-01', goal: 2.5 }] }),
      );
      expect(s.goal.today).toEqual({ servings: 2.5, goal: 2.5, met: true });
      expect(s.goal.metDays).toBe(1);
      expect(s.servingsByDay).toEqual({ [D]: 2.5 });
    });
    it('today not met while under goal', () => {
      const D = '2026-03-11';
      const s = deriveGameState(input([log('g000', D, { servings: 2 })], { today: D }));
      expect(s.goal.today).toEqual({ servings: 2, goal: 3, met: false });
    });
  });
});
