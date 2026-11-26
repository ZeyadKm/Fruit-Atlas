import type { CustomFruit, LogEntry, Profile } from '../db/db';
import type { FruitData } from '../catalog/types';

/** Everything the engine needs. The engine never reads the clock: `today` is passed in. */
export interface EngineInput {
  /** All entries, any order. */
  logs: readonly LogEntry[];
  profile: Pick<Profile, 'hemisphere' | 'avoid' | 'goals' | 'vacations' | 'tryNext' | 'country'>;
  /** Pass CATALOG in the app; tests may pass a small fixture. */
  catalog: readonly FruitData[];
  customFruits?: readonly CustomFruit[];
  /** Local day key YYYY-MM-DD. Entries eaten after this day are ignored. */
  today: string;
}

/** Entries of one local day, in chronological order. */
export interface DayBucket {
  day: string;
  entries: LogEntry[];
}

/** The entry that put a catalog fruit into the Atlas. */
export interface DiscoveryRecord {
  fruitId: string;
  entryId: string;
  day: string;
  /** 'backfill' = onboarding "I've eaten this before"; 'log' = a real logged serving. */
  source: 'log' | 'backfill';
  /** 1-based position in the Atlas (#n). */
  n: number;
}

/** A real log: an actual serving the user ate and logged. */
export function isRealLog(e: LogEntry): boolean {
  return e.source === 'log' && e.servings > 0;
}

/** Entries the engine looks at: real logs and onboarding backfill. Zero-serving 'log' rows are ignored. */
export function isCountedEntry(e: LogEntry): boolean {
  return e.source === 'backfill' || isRealLog(e);
}
