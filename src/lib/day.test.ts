import { describe, expect, it } from 'vitest';
import { addDays, dayChipLabel, fromDayKey, recentDays, toDayKey, todayKey } from './day';

describe('local day keys', () => {
  it('uses the local calendar day, not UTC', () => {
    const lateNight = new Date(2026, 10, 26, 23, 59);
    expect(todayKey(lateNight)).toBe('2026-11-26');
    const justAfterMidnight = new Date(2026, 10, 27, 0, 1);
    expect(todayKey(justAfterMidnight)).toBe('2026-11-27');
  });

  it('round-trips and crosses month and year boundaries', () => {
    expect(toDayKey(fromDayKey('2026-03-08'))).toBe('2026-03-08');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
  });

  it('handles DST transitions without skipping or repeating days', () => {
    const days = new Set<string>();
    let k = '2026-03-01';
    for (let i = 0; i < 400; i++) {
      days.add(k);
      k = addDays(k, 1);
    }
    expect(days.size).toBe(400);
  });

  it('labels the last week for the day chips', () => {
    const now = new Date(2026, 10, 26, 10);
    const days = recentDays(7, now);
    expect(days).toHaveLength(7);
    expect(dayChipLabel(days[0]!, now)).toBe('Today');
    expect(dayChipLabel(days[1]!, now)).toBe('Yesterday');
    expect(dayChipLabel(days[2]!, now)).toBe('Tue');
  });
});
