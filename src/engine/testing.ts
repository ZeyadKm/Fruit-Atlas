/**
 * Test fixtures for the engine (imported only by *.test.ts files).
 */
import type { Form, GoalChange, DateRange, Hemisphere, LogEntry } from '../db/db';
import { COLOR_FAMILIES, REGIONS, type FruitData } from '../catalog/types';
import type { EngineInput } from './types';

let popularity = 1000;

export function fruit(id: string, over: Partial<FruitData> = {}): FruitData {
  return {
    id,
    name: id,
    aliases: [],
    colorFamily: 'red',
    group: 'pome',
    region: 'europe-med',
    seasons: ['year-round'],
    taste: ['sweet'],
    rarity: 'common',
    popularity: popularity++,
    surprise: false,
    facts: [],
    nutrition: [],
    art: { shape: 'round', body: '#f00', accent: '#fff', leaf: false },
    ...over,
  };
}

/** Local ISO timestamp for a day key + local "HH:MM". */
export function localIso(day: string, time = '12:00'): string {
  const [y, m, d] = day.split('-').map(Number);
  const [hh, mm] = time.split(':').map(Number);
  return new Date(y!, m! - 1, d!, hh ?? 12, mm ?? 0).toISOString();
}

let seq = 0;
export function resetSeq() {
  seq = 0;
}

export interface LogOpts {
  servings?: number;
  form?: Form;
  /** Local HH:MM eaten (and created, unless createdAt is given). */
  time?: string;
  createdAt?: string;
  id?: string;
  rating?: number;
  source?: 'log' | 'backfill';
}

export function log(fruitId: string, day: string, o: LogOpts = {}): LogEntry {
  const id = o.id ?? `e${String(++seq).padStart(5, '0')}`;
  const eatenAt = localIso(day, o.time ?? '12:00');
  const createdAt = o.createdAt ?? eatenAt;
  const source = o.source ?? 'log';
  return {
    id,
    fruitId,
    servings: o.servings ?? (source === 'backfill' ? 0 : 1),
    form: o.form ?? 'fresh',
    eatenDay: day,
    eatenAt,
    createdAt,
    updatedAt: createdAt,
    source,
    ...(o.rating !== undefined ? { rating: o.rating } : {}),
  };
}

export function backfill(fruitId: string, day: string, o: LogOpts = {}): LogEntry {
  return log(fruitId, day, { ...o, source: 'backfill', servings: 0 });
}

export interface InputOpts {
  hemisphere?: Hemisphere;
  avoid?: string[];
  goals?: GoalChange[];
  vacations?: DateRange[];
  tryNext?: string[];
  today?: string;
  catalog?: readonly FruitData[];
}

export function input(logs: LogEntry[], o: InputOpts = {}): EngineInput {
  const lastDay = logs.reduce((m, l) => (l.eatenDay > m ? l.eatenDay : m), '2026-01-01');
  return {
    logs,
    catalog: o.catalog ?? FIXTURE,
    today: o.today ?? lastDay,
    profile: {
      hemisphere: o.hemisphere ?? 'north',
      avoid: o.avoid ?? [],
      goals: o.goals ?? [],
      vacations: o.vacations ?? [],
      tryNext: o.tryNext ?? [],
    },
  };
}

/**
 * Fixture catalog:
 * - g000…g104: plain common year-round pome fruits; colour = COLOR_FAMILIES[i % 7], region = REGIONS[⌊i/7⌋ % 7].
 * - berry1…berry6 (purple berries), rare1…rare6, uncommon1, exotic1, legend1, seasonal spring/summer/autumn/winter fruits,
 *   tomato (surprise), durian.
 */
export const GENERIC = Array.from({ length: 105 }, (_, i) =>
  fruit(`g${String(i).padStart(3, '0')}`, {
    colorFamily: COLOR_FAMILIES[i % 7]!,
    region: REGIONS[Math.floor(i / 7) % 7]!,
    popularity: 100 + i,
  }),
);

export const FIXTURE: readonly FruitData[] = [
  ...GENERIC,
  ...Array.from({ length: 6 }, (_, i) => fruit(`berry${i + 1}`, { group: 'berries', colorFamily: 'purple', region: 'americas', popularity: 300 + i })),
  ...Array.from({ length: 6 }, (_, i) => fruit(`rare${i + 1}`, { rarity: 'rare', colorFamily: 'green', region: 'south-asia', popularity: 400 + i })),
  fruit('uncommon1', { rarity: 'uncommon', popularity: 450 }),
  fruit('exotic1', { rarity: 'exotic', colorFamily: 'brown', region: 'oceania', popularity: 500 }),
  fruit('legend1', { rarity: 'legendary', colorFamily: 'yellow', region: 'africa', popularity: 600 }),
  fruit('spr', { seasons: ['spring'], popularity: 50 }),
  fruit('sum', { seasons: ['summer'], popularity: 51 }),
  fruit('aut', { seasons: ['autumn'], popularity: 52 }),
  fruit('win', { seasons: ['winter'], popularity: 53 }),
  fruit('tomato', { surprise: true, popularity: 60 }),
  fruit('durian', { rarity: 'exotic', colorFamily: 'yellow', region: 'east-se-asia', popularity: 700 }),
];

export const genericOf = (pred: (f: FruitData) => boolean, n: number): string[] =>
  GENERIC.filter(pred)
    .slice(0, n)
    .map((f) => f.id);

/** Deterministic PRNG (mulberry32). */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle<T>(arr: readonly T[], rand: () => number): T[] {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}
