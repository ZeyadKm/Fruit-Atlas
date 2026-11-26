import { describe, expect, it } from 'vitest';
import { isInSeason, seasonOfDay } from './seasons';
import { fruit } from './testing';

describe('seasons', () => {
  it.each([
    ['2026-01-15', 'winter', 'summer'],
    ['2026-02-28', 'winter', 'summer'],
    ['2026-03-01', 'spring', 'autumn'],
    ['2026-05-31', 'spring', 'autumn'],
    ['2026-06-01', 'summer', 'winter'],
    ['2026-08-31', 'summer', 'winter'],
    ['2026-09-01', 'autumn', 'spring'],
    ['2026-11-30', 'autumn', 'spring'],
    ['2026-12-01', 'winter', 'summer'],
  ])('%s is %s in the north, %s in the south', (d, north, south) => {
    expect(seasonOfDay(d, 'north')).toBe(north);
    expect(seasonOfDay(d, 'south')).toBe(south);
  });

  it('isInSeason uses hemisphere-adjusted fruit seasons and never matches year-round', () => {
    const summer = fruit('s', { seasons: ['summer', 'autumn'] });
    expect(isInSeason(summer, '2026-07-01', 'north')).toBe(true);
    expect(isInSeason(summer, '2026-10-01', 'north')).toBe(true);
    expect(isInSeason(summer, '2026-01-01', 'north')).toBe(false);
    expect(isInSeason(fruit('y', { seasons: ['year-round'] }), '2026-07-01', 'north')).toBe(false);
    // south: same season names, months shifted six months
    expect(isInSeason(summer, '2026-01-01', 'south')).toBe(true); // January = southern summer
    expect(isInSeason(summer, '2026-04-01', 'south')).toBe(true); // April = southern autumn
    expect(isInSeason(summer, '2026-07-01', 'south')).toBe(false); // July = southern winter
  });
});
