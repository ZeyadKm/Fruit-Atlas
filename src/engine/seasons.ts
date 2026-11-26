import type { Hemisphere } from '../db/db';
import type { FruitData, Season } from '../catalog/types';
import { seasonsFor } from '../catalog';
import { monthOf } from './days';

export type CalendarSeason = Exclude<Season, 'year-round'>;

const NORTH_BY_MONTH: readonly CalendarSeason[] = [
  'winter', // Jan
  'winter', // Feb
  'spring',
  'spring',
  'spring',
  'summer',
  'summer',
  'summer',
  'autumn',
  'autumn',
  'autumn',
  'winter', // Dec
];

const FLIP: Record<CalendarSeason, CalendarSeason> = {
  spring: 'autumn',
  summer: 'winter',
  autumn: 'spring',
  winter: 'summer',
};

/** Calendar season of a day for the user's hemisphere (northern: Mar–May spring … Dec–Feb winter; southern flipped). */
export function seasonOfDay(day: string, hemisphere: Hemisphere): CalendarSeason {
  const north = NORTH_BY_MONTH[monthOf(day) - 1] ?? 'winter';
  return hemisphere === 'north' ? north : FLIP[north];
}

/**
 * True when the fruit's hemisphere-adjusted peak seasons (catalog `seasonsFor`) include the
 * day's season. Year-round fruits are never "in season".
 */
export function isInSeason(fruit: FruitData, day: string, hemisphere: Hemisphere): boolean {
  const s = seasonOfDay(day, hemisphere);
  return seasonsFor(fruit, hemisphere).includes(s);
}
