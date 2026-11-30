import { FRUITS } from './fruits.data';
import type { ColorFamily, FruitData, Region, Season } from './types';
import { COLOR_FAMILIES, REGIONS } from './types';
import type { CustomFruit, Hemisphere } from '../db/db';

export type { FruitData } from './types';

/** All catalog fruits, most popular first. */
export const CATALOG: readonly FruitData[] = [...FRUITS].sort((a, b) => a.popularity - b.popularity);

const BY_ID = new Map(CATALOG.map((f) => [f.id, f]));
const NUMBER = new Map(CATALOG.map((f, i) => [f.id, i + 1]));

/** Collector number shown on cards ("#008"); #001 is the most popular fruit. Custom fruits have none. */
export function fruitNumber(id: string): string | undefined {
  const n = NUMBER.get(id);
  return n ? `#${String(n).padStart(3, '0')}` : undefined;
}

/** Catalog fruits only (counts toward completion and achievements). */
export function getCatalogFruit(id: string): FruitData | undefined {
  return BY_ID.get(id);
}

export function isCatalogFruit(id: string): boolean {
  return BY_ID.has(id);
}

/* ---- User-added custom fruits: kept in a small in-memory registry fed from IndexedDB. ---- */

const CUSTOM_BODY: Record<ColorFamily, string> = {
  red: '#d9473b',
  orange: '#f08a2c',
  yellow: '#f1cf3b',
  green: '#6aab45',
  purple: '#6b3f8f',
  white: '#e6dcc4',
  brown: '#8a5a3a',
};

const CUSTOM = new Map<string, FruitData>();

export function customToFruit(c: CustomFruit): FruitData {
  const color = (COLOR_FAMILIES as readonly string[]).includes(c.colorFamily ?? '') ? (c.colorFamily as ColorFamily) : 'green';
  const region = (REGIONS as readonly string[]).includes(c.region ?? '') ? (c.region as Region) : 'americas';
  return {
    id: c.id,
    name: c.name,
    aliases: [],
    colorFamily: color,
    group: 'exotic',
    region,
    seasons: ['year-round'],
    taste: ['sweet'],
    rarity: 'common',
    popularity: 10_000,
    surprise: false,
    facts: [],
    nutrition: [],
    art: { shape: 'round', body: CUSTOM_BODY[color], accent: '#ffffff', leaf: true },
    custom: true,
  };
}

export function setCustomFruits(list: CustomFruit[]) {
  CUSTOM.clear();
  for (const c of list) CUSTOM.set(c.id, customToFruit(c));
}

export function customFruitList(): FruitData[] {
  return [...CUSTOM.values()];
}

/** Any fruit the user can log: catalog first, then custom. */
export function getFruit(id: string): FruitData | undefined {
  return BY_ID.get(id) ?? CUSTOM.get(id);
}

export const CATALOG_SIZE = CATALOG.length;

/**
 * Peak seasons by name. A summer fruit is a summer fruit everywhere; only the months differ
 * by hemisphere (the engine maps today's date to a season per hemisphere).
 */
export function seasonsFor(fruit: FruitData, _hemisphere: Hemisphere): Season[] {
  return fruit.seasons;
}

