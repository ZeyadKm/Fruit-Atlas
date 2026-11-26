import { describe, expect, it } from 'vitest';
import { levelFor, rankFor, xpForLevel, xpToReach } from './levels';

describe('levels', () => {
  it.each([
    [1, 100],
    [2, 125],
    [5, 200],
    [10, 325],
  ])('xpForLevel(%i) = %i', (l, xp) => expect(xpForLevel(l)).toBe(xp));

  it.each([
    [1, 0],
    [2, 100],
    [5, 550],
    [10, 1800],
    [15, 3675],
    [20, 6175],
    [30, 13050],
  ])('cumulative XP to reach L%i = %i', (l, xp) => expect(xpToReach(l)).toBe(xp));

  it.each([
    [0, 1, 'Seedling'],
    [99, 1, 'Seedling'],
    [100, 2, 'Seedling'],
    [549, 4, 'Seedling'],
    [550, 5, 'Sprout'],
    [1799, 9, 'Sprout'],
    [1800, 10, 'Blossom'],
    [3675, 15, 'Orchard Keeper'],
    [6174, 19, 'Orchard Keeper'],
    [6175, 20, 'Grove Guardian'],
    [13049, 29, 'Grove Guardian'],
    [13050, 30, 'Fruit Sage'],
    [100000, 87, 'Fruit Sage'],
  ])('levelFor(%i) → L%i %s', (xp, level, rank) => {
    const info = levelFor(xp);
    expect(info.level).toBe(level);
    expect(info.rank.name).toBe(rank);
    expect(info.totalXp).toBe(xp);
    expect(xpToReach(level) + info.xpIntoLevel).toBe(xp);
    expect(info.xpForLevel).toBe(xpForLevel(level));
    expect(info.totalForNext).toBe(xpToReach(level + 1));
    expect(info.xpToNext).toBe(info.totalForNext - xp);
    expect(info.progress).toBeGreaterThanOrEqual(0);
    expect(info.progress).toBeLessThan(1);
  });

  it('clamps negative XP and has rank emoji', () => {
    expect(levelFor(-5).level).toBe(1);
    expect(rankFor(1).emoji).toBe('🌱');
    expect(rankFor(30).emoji).toBe('🍃');
    expect(levelFor(560)).toMatchObject({ level: 5, xpIntoLevel: 10, xpForLevel: 200, totalForNext: 750 });
  });
});
