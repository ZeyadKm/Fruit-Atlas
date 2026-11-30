import { describe, expect, it } from 'vitest';
import { ordinal } from '../celebrate/CelebrationLayer';
import { plateSlots } from './TodayPlate';

const log = (fruitId: string, servings: number, hour: number) => ({ fruitId, servings, eatenAt: `2026-11-30T${String(hour).padStart(2, '0')}:00:00.000Z` });

describe('plateSlots', () => {
  it('fills one slot per serving in the order fruit was eaten', () => {
    const { slots, extra } = plateSlots([log('pear', 1, 12), log('apple', 1, 8)], 3);
    expect(slots).toEqual([{ fruitId: 'apple', fill: 1 }, { fruitId: 'pear', fill: 1 }, { fill: 0 }]);
    expect(extra).toBe(0);
  });

  it('spreads two servings over two slots and shows half servings', () => {
    const { slots } = plateSlots([log('mango', 2, 9), log('kiwi', 0.5, 10)], 4);
    expect(slots.map((s) => [s.fruitId, s.fill])).toEqual([
      ['mango', 1],
      ['mango', 1],
      ['kiwi', 0.5],
      [undefined, 0],
    ]);
  });

  it('counts servings past the goal as extra', () => {
    const { slots, extra } = plateSlots([log('grape', 3, 9), log('fig', 1.5, 10)], 2);
    expect(slots.every((s) => s.fill === 1)).toBe(true);
    expect(extra).toBe(2.5);
  });

  it('ignores zero-serving backfill entries', () => {
    expect(plateSlots([log('banana', 0, 7)], 1).slots).toEqual([{ fill: 0 }]);
  });
});

describe('ordinal', () => {
  it.each([
    [1, '1st'],
    [2, '2nd'],
    [3, '3rd'],
    [4, '4th'],
    [11, '11th'],
    [12, '12th'],
    [13, '13th'],
    [21, '21st'],
    [22, '22nd'],
    [103, '103rd'],
    [111, '111th'],
  ])('%i → %s', (n, s) => expect(ordinal(n)).toBe(s));
});
