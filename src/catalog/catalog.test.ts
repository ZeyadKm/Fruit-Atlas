import { describe, expect, it } from 'vitest';
import { FRUITS } from './fruits.data';
import { fruitSchema } from './schema';
import { COLOR_FAMILIES, GROUPS, RARITIES, REGIONS, SEASONS } from './types';
import { searchFruits } from './search';
import { seasonsFor, getFruit } from './index';

const countBy = <K extends string>(keys: readonly K[], pick: (f: (typeof FRUITS)[number]) => K[]) => {
  const out = Object.fromEntries(keys.map((k) => [k, 0])) as Record<K, number>;
  for (const f of FRUITS) for (const k of pick(f)) out[k]++;
  return out;
};

describe('fruit catalog', () => {
  it('has at least 120 fruits', () => {
    expect(FRUITS.length).toBeGreaterThanOrEqual(120);
  });

  it('every entry passes the schema', () => {
    for (const f of FRUITS) {
      const r = fruitSchema.safeParse(f);
      expect(r.success, `${f.id}: ${r.success ? '' : JSON.stringify(r.error.issues)}`).toBe(true);
    }
  });

  it('has unique ids, names and popularity ranks', () => {
    expect(new Set(FRUITS.map((f) => f.id)).size).toBe(FRUITS.length);
    expect(new Set(FRUITS.map((f) => f.name.toLowerCase())).size).toBe(FRUITS.length);
    expect(new Set(FRUITS.map((f) => f.popularity)).size).toBe(FRUITS.length);
  });

  it('covers every category axis well enough for achievements', () => {
    for (const [k, n] of Object.entries(countBy(COLOR_FAMILIES, (f) => [f.colorFamily]))) expect(n, `color ${k}`).toBeGreaterThanOrEqual(8);
    for (const [k, n] of Object.entries(countBy(REGIONS, (f) => [f.region]))) expect(n, `region ${k}`).toBeGreaterThanOrEqual(8);
    for (const [k, n] of Object.entries(countBy(GROUPS, (f) => [f.group]))) expect(n, `group ${k}`).toBeGreaterThanOrEqual(6);
    for (const [k, n] of Object.entries(countBy(SEASONS, (f) => f.seasons))) expect(n, `season ${k}`).toBeGreaterThanOrEqual(8);
  });

  it('roughly follows the rarity mix in the PRD', () => {
    const c = countBy(RARITIES, (f) => [f.rarity]);
    const share = (k: (typeof RARITIES)[number]) => c[k] / FRUITS.length;
    expect(share('common')).toBeGreaterThan(0.2);
    expect(share('common')).toBeLessThan(0.4);
    expect(share('legendary')).toBeGreaterThan(0.02);
    expect(share('legendary')).toBeLessThan(0.1);
  });

  it('includes the fruits that secret achievements depend on', () => {
    for (const id of ['tomato', 'avocado', 'durian', 'banana', 'apple', 'dragon-fruit', 'lychee']) {
      expect(getFruit(id), id).toBeDefined();
    }
    expect(FRUITS.filter((f) => f.group === 'berries').length).toBeGreaterThanOrEqual(5);
  });
});

describe('search', () => {
  it('finds fruits by alias and with typos', () => {
    expect(searchFruits('litchi')[0]?.id).toBe('lychee');
    expect(searchFruits('mangoe')[0]?.id).toBe('mango');
    expect(searchFruits('dragon')[0]?.id).toBe('dragon-fruit');
    expect(searchFruits('ban')[0]?.id).toBe('banana');
  });

  it('returns nothing for an empty query', () => {
    expect(searchFruits('  ')).toEqual([]);
  });
});

describe('seasons', () => {
  it('flips seasons for the southern hemisphere', () => {
    const f = { ...FRUITS[0]!, seasons: ['summer', 'autumn'] as const } as (typeof FRUITS)[number];
    expect(seasonsFor(f, 'south')).toEqual(['winter', 'spring']);
    expect(seasonsFor({ ...f, seasons: ['year-round'] }, 'south')).toEqual(['year-round']);
  });
});
