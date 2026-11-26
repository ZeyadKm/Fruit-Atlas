import { describe, expect, it } from 'vitest';
import { addDays } from '../lib/day';
import { dayFromNumber, dayNumber, daysBetween, isoWeekDays, isoWeekKey, shiftDay, weekday } from './days';

describe('day arithmetic', () => {
  it.each([
    ['2026-01-01', 0, '2026-01-01'],
    ['2026-01-31', 1, '2026-02-01'],
    ['2024-02-28', 1, '2024-02-29'],
    ['2026-03-08', 1, '2026-03-09'], // US DST start
    ['2026-03-29', 1, '2026-03-30'], // EU DST start
    ['2026-11-01', -1, '2026-10-31'], // US DST end
    ['2026-12-31', 1, '2027-01-01'],
    ['2026-03-01', -365, '2025-03-01'],
  ])('shiftDay(%s, %i) = %s and matches lib addDays', (day, delta, want) => {
    expect(shiftDay(day, delta)).toBe(want);
    expect(addDays(day, delta)).toBe(want);
  });

  it('round-trips day numbers', () => {
    for (let n = dayNumber('2023-12-25'); n < dayNumber('2027-01-10'); n++) expect(dayNumber(dayFromNumber(n))).toBe(n);
    expect(daysBetween('2026-01-01', '2027-01-01')).toBe(365);
  });

  it.each([
    ['2026-11-26', 4], // Thursday
    ['2026-11-28', 6],
    ['2026-11-29', 0],
    ['1970-01-01', 4],
  ])('weekday(%s) = %i', (d, w) => expect(weekday(d)).toBe(w));

  it.each([
    ['2026-01-01', '2026-W01'],
    ['2025-12-29', '2026-W01'],
    ['2025-12-28', '2025-W52'],
    ['2027-01-01', '2026-W53'],
    ['2027-01-03', '2026-W53'],
    ['2027-01-04', '2027-W01'],
    ['2021-01-03', '2020-W53'],
    ['2024-12-30', '2025-W01'],
    ['2026-11-26', '2026-W48'],
  ])('isoWeekKey(%s) = %s', (d, k) => expect(isoWeekKey(d)).toBe(k));

  it('isoWeekDays lists Monday→Sunday and round-trips', () => {
    expect(isoWeekDays('2026-W01')).toEqual(['2025-12-29', '2025-12-30', '2025-12-31', '2026-01-01', '2026-01-02', '2026-01-03', '2026-01-04']);
    expect(isoWeekDays('2026-W53'.replace('2026', '2026'))[0]).toBe('2026-12-28');
    for (const k of ['2020-W53', '2026-W10', '2026-W48']) for (const d of isoWeekDays(k)) expect(isoWeekKey(d)).toBe(k);
    expect(() => isoWeekDays('2026-48')).toThrow();
  });
});
