import { FRUITS } from './fruits.data';
import type { FruitData, Season } from './types';
import type { Hemisphere } from '../db/db';

export type { FruitData } from './types';

/** All catalog fruits, most popular first. */
export const CATALOG: readonly FruitData[] = [...FRUITS].sort((a, b) => a.popularity - b.popularity);

const BY_ID = new Map(CATALOG.map((f) => [f.id, f]));

export function getFruit(id: string): FruitData | undefined {
  return BY_ID.get(id);
}

export const CATALOG_SIZE = CATALOG.length;

const FLIP: Record<Exclude<Season, 'year-round'>, Season> = {
  spring: 'autumn',
  summer: 'winter',
  autumn: 'spring',
  winter: 'summer',
};

/** Peak seasons for the user's hemisphere (catalog stores northern seasons). */
export function seasonsFor(fruit: FruitData, hemisphere: Hemisphere): Season[] {
  if (hemisphere === 'north') return fruit.seasons;
  return fruit.seasons.map((s) => (s === 'year-round' ? s : FLIP[s]));
}

