import { beforeEach, describe, expect, it } from 'vitest';
import type { Form, LogEntry } from '../db/db';
import { CATALOG } from '../catalog';
import { deriveGameState } from './derive';
import { shiftDay } from './days';
import { backfill, input, localIso, log, mulberry32, resetSeq, shuffle } from './testing';

const FORMS: Form[] = ['fresh', 'fresh', 'fresh', 'juice', 'dried', 'smoothie', 'cooked'];

/** A varied, deterministic history over `days` days ending on `end`. */
function history(days: number, end: string, seed = 7, perDay = [1, 4]): LogEntry[] {
  const rand = mulberry32(seed);
  const pool = CATALOG.slice(0, 40).map((f) => f.id);
  const logs: LogEntry[] = pool.slice(0, 12).map((id) => backfill(id, shiftDay(end, -days - 1)));
  for (let i = days; i >= 0; i--) {
    const d = shiftDay(end, -i);
    if (rand() < 0.08) continue;
    const n = perDay[0]! + Math.floor(rand() * (perDay[1]! - perDay[0]! + 1));
    for (let k = 0; k < n; k++) {
      const r = rand();
      const fruitId = r < 0.05 ? 'custom-mystery' : r < 0.12 ? CATALOG[Math.floor(rand() * CATALOG.length)]!.id : pool[Math.floor(rand() * pool.length)]!;
      const hour = 6 + Math.floor(rand() * 17);
      const time = `${String(hour).padStart(2, '0')}:${String(Math.floor(rand() * 60)).padStart(2, '0')}`;
      const midnight = rand() < 0.01;
      logs.push(
        log(fruitId, d, {
          servings: [0.5, 1, 1, 1, 2][Math.floor(rand() * 5)]!,
          form: FORMS[Math.floor(rand() * FORMS.length)]!,
          time: midnight ? '01:15' : time,
          ...(rand() < 0.2 ? { rating: 1 + Math.floor(rand() * 5) } : {}),
        }),
      );
    }
  }
  return logs;
}

beforeEach(resetSeq);

describe('deriveGameState: order independence', () => {
  it('shuffling the log array (seeded) yields an identical state', () => {
    const logs = history(150, '2026-11-26');
    const opts = {
      catalog: CATALOG,
      today: '2026-11-26',
      goals: [
        { from: '2026-01-01', goal: 2 },
        { from: '2026-09-01', goal: 4 },
      ],
      vacations: [{ start: '2026-08-10', end: '2026-08-20' }],
      avoid: ['durian'],
    };
    const base = deriveGameState(input(logs, opts));
    for (let seed = 1; seed <= 25; seed++) {
      const shuffled = shuffle(logs, mulberry32(seed));
      expect(deriveGameState(input(shuffled, opts))).toEqual(base);
    }
    // reversed and sorted copies too
    expect(deriveGameState(input([...logs].reverse(), opts))).toEqual(base);
  });

  it('identical entries with equal timestamps still order deterministically by id', () => {
    const a = { ...log('g000', '2026-03-01'), id: 'b' };
    const b = { ...a, id: 'a', fruitId: 'g001' };
    const s1 = deriveGameState(input([a, b]));
    const s2 = deriveGameState(input([b, a]));
    expect(s1).toEqual(s2);
    expect(s1.discovered).toEqual(['g001', 'g000']);
  });

  it('is pure: input arrays are not mutated', () => {
    const logs = history(20, '2026-03-01');
    const copy = JSON.parse(JSON.stringify(logs));
    deriveGameState(input(logs, { catalog: CATALOG, today: '2026-03-01' }));
    expect(logs).toEqual(copy);
  });
});

describe('deriveGameState: reconcile after edit / delete / backdate / import', () => {
  const D = '2026-05-04';
  it('editing servings recomputes base XP for that and later logs of the fruit', () => {
    const a = log('g000', D, { time: '08:00', id: 'a' });
    const b = log('g000', D, { time: '09:00', id: 'b' });
    const before = deriveGameState(input([a, b]));
    expect([before.xp.perLog.a!.base, before.xp.perLog.b!.base]).toEqual([10, 5]);
    const after = deriveGameState(input([{ ...a, servings: 2 }, b]));
    expect([after.xp.perLog.a!.base, after.xp.perLog.b!.base]).toEqual([15, 0]);
  });

  it('deleting the discovering log moves the discovery (and its XP) to the next entry', () => {
    const first = log('rare1', '2026-05-01', { id: 'first' });
    const second = log('rare1', D, { id: 'second' });
    const other = log('g000', '2026-05-02', { id: 'other' });
    const before = deriveGameState(input([first, second, other], { today: D }));
    expect(before.discoveryIndex).toEqual({ rare1: 1, g000: 2 });
    const after = deriveGameState(input([second, other], { today: D }));
    expect(after.discoveryIndex).toEqual({ g000: 1, rare1: 2 });
    expect(after.xp.perLog.second!.discovery).toBe(120);
    expect(after.xp.perLog.first).toBeUndefined();
  });

  it('backdating a log before the old discovery makes it the discovery', () => {
    const old = log('g000', '2026-05-03', { id: 'old' });
    const moved = log('g000', D, { id: 'moved' });
    const s = deriveGameState(input([old, { ...moved, eatenDay: '2026-05-01', eatenAt: localIso('2026-05-01') }], { today: D }));
    expect(s.xp.perLog.moved!.discovery).toBe(50);
    expect(s.xp.perLog.old!.discovery).toBe(0);
    expect(s.discoveryDay.g000).toBe('2026-05-01');
  });

  it('importing a backup (union of two devices) equals deriving the merged log in any order', () => {
    const phone = history(40, '2026-04-30', 3);
    resetSeq();
    const tablet = history(40, '2026-04-30', 4).map((l) => ({ ...l, id: `t-${l.id}` }));
    const opts = { catalog: CATALOG, today: '2026-04-30' };
    const merged = deriveGameState(input([...phone, ...tablet], opts));
    expect(deriveGameState(input([...tablet, ...phone], opts))).toEqual(merged);
    const sumLogs = Object.values(merged.xp.perLog).reduce((n, x) => n + x.total, 0);
    expect(merged.xp.total).toBe(sumLogs + merged.xp.achievementXp);
    expect(Object.values(merged.xp.perDay).reduce((a, b) => a + b, 0)).toBe(merged.xp.total);
  });
});

describe('deriveGameState: performance', () => {
  it('derives ~2,000 logs over 2 years quickly', () => {
    const logs = history(730, '2026-11-26', 11, [2, 4]);
    expect(logs.length).toBeGreaterThan(1900);
    const inp = input(logs, { catalog: CATALOG, today: '2026-11-26' });
    deriveGameState(inp); // warm up
    const times: number[] = [];
    for (let i = 0; i < 7; i++) {
      const t0 = performance.now();
      deriveGameState(inp);
      times.push(performance.now() - t0);
    }
    times.sort((a, b) => a - b);
    const median = times[3]!;
    console.info(`[engine perf] deriveGameState: ${logs.length} logs / 730 days → median ${median.toFixed(2)} ms (min ${times[0]!.toFixed(2)}, max ${times[6]!.toFixed(2)})`);
    expect(median).toBeLessThan(200);
  });
});
