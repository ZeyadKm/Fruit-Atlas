import { describe, expect, it } from 'vitest';
import type { LogEntry } from '../db/db';
import { canonical, decideProfile, mergeLogs, toMonthDocs, type MonthDoc } from './merge';

const log = (id: string, day: string, updatedAt: string, extra: Partial<LogEntry> = {}): LogEntry => ({
  id,
  fruitId: 'apple',
  servings: 1,
  form: 'fresh',
  eatenDay: day,
  eatenAt: `${day}T12:00:00.000Z`,
  createdAt: updatedAt,
  updatedAt,
  source: 'log',
  ...extra,
});
const month = (logs: LogEntry[], deleted: Record<string, string> = {}): MonthDoc => ({ v: 1, logs: Object.fromEntries(logs.map((l) => [l.id, l])), deleted });

describe('mergeLogs', () => {
  it('unions logs from both sides', () => {
    const m = mergeLogs([log('a', '2026-11-01', 't1')], [], new Map([['2026-11', month([log('b', '2026-11-02', 't1')])]]));
    expect([...m.logs.keys()].sort()).toEqual(['a', 'b']);
  });

  it('keeps the newest edit', () => {
    const m = mergeLogs([log('a', '2026-11-01', '2026-11-02T10:00Z', { servings: 2 })], [], new Map([['2026-11', month([log('a', '2026-11-01', '2026-11-01T10:00Z')])]]));
    expect(m.logs.get('a')?.servings).toBe(2);
  });

  it('a newer deletion beats an older copy, from either side', () => {
    const remote = new Map([['2026-11', month([log('a', '2026-11-01', '2026-11-01T10:00Z')])]]);
    const m = mergeLogs([], [{ id: 'a', deletedAt: '2026-11-03T00:00Z', month: '2026-11' }], remote);
    expect(m.logs.has('a')).toBe(false);
    expect(m.deleted.get('a')?.at).toBe('2026-11-03T00:00Z');
    const m2 = mergeLogs([log('a', '2026-11-01', '2026-11-01T10:00Z')], [], new Map([['2026-11', month([], { a: '2026-11-03T00:00Z' })]]));
    expect(m2.logs.has('a')).toBe(false);
  });

  it('an edit or undo after the deletion brings the entry back', () => {
    const m = mergeLogs([log('a', '2026-11-01', '2026-11-05T00:00Z')], [], new Map([['2026-11', month([], { a: '2026-11-03T00:00Z' })]]));
    expect(m.logs.has('a')).toBe(true);
    expect(m.deleted.has('a')).toBe(false);
  });

  it('moving an entry to another month keeps one copy, in the new month', () => {
    const remote = new Map([['2026-10', month([log('a', '2026-10-31', '2026-11-01T00:00Z')])]]);
    const m = mergeLogs([log('a', '2026-11-01', '2026-11-02T00:00Z')], [], remote);
    const docs = toMonthDocs(m);
    expect(Object.keys(docs.get('2026-11')!.logs)).toEqual(['a']);
    expect(docs.has('2026-10')).toBe(false);
  });

  it('is the same whichever side merges first (commutative)', () => {
    const a = [log('a', '2026-11-01', '2026-11-02T00:00Z'), log('b', '2026-11-04', '2026-11-04T00:00Z')];
    const b = [log('a', '2026-11-01', '2026-11-03T00:00Z', { servings: 3 }), log('c', '2026-11-05', '2026-11-05T00:00Z')];
    const one = mergeLogs(a, [], new Map([['2026-11', month(b)]]));
    const two = mergeLogs(b, [], new Map([['2026-11', month(a)]]));
    expect(canonical(Object.fromEntries(one.logs))).toBe(canonical(Object.fromEntries(two.logs)));
  });
});

describe('decideProfile', () => {
  it('handles first sync, new devices, one-sided and two-sided changes, and erasure', () => {
    expect(decideProfile('L', null, undefined, true)).toBe('push');
    expect(decideProfile('L', 'R', undefined, false)).toBe('pull');
    expect(decideProfile('L', 'L', 'X', true)).toBe('none');
    expect(decideProfile('L2', 'B', 'B', true)).toBe('push');
    expect(decideProfile('B', 'R2', 'B', true)).toBe('pull');
    expect(decideProfile('L2', 'R2', 'B', true)).toBe('pull-and-merge');
    expect(decideProfile('B', null, 'B', true)).toBe('erase-local');
    expect(decideProfile('L2', null, 'B', true)).toBe('push');
  });
});
