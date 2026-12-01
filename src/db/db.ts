import Dexie, { type EntityTable } from 'dexie';

export const FORMS = ['fresh', 'dried', 'juice', 'smoothie', 'cooked'] as const;
export type Form = (typeof FORMS)[number];

export const FORM_LABELS: Record<Form, string> = {
  fresh: 'Fresh',
  dried: 'Dried',
  juice: 'Juice',
  smoothie: 'Smoothie',
  cooked: 'Cooked',
};

export interface LogEntry {
  id: string;
  fruitId: string;
  /** 0 for onboarding backfill (a discovery, not a serving). */
  servings: number;
  form: Form;
  /** Local calendar day the fruit was eaten, YYYY-MM-DD. */
  eatenDay: string;
  /** ISO timestamp of when it was eaten (or logged, for backfill). */
  eatenAt: string;
  createdAt: string;
  updatedAt: string;
  source: 'log' | 'backfill';
  rating?: number;
  note?: string;
}

export type Hemisphere = 'north' | 'south';

export interface DateRange {
  /** Inclusive local day keys, YYYY-MM-DD. */
  start: string;
  end: string;
}

export interface GoalChange {
  /** Local day the goal took effect (inclusive). */
  from: string;
  goal: number;
}

export interface Profile {
  id: 'me';
  nickname: string;
  avatar: string;
  hemisphere: Hemisphere;
  /** ISO 3166 country code the person says they're from (optional). */
  country?: string;
  createdAt: string;
  onboardedAt: string;
  /** Fruits hidden from suggestions and completion totals (allergies, dislikes). */
  avoid?: string[];
  /** Daily servings goal history, oldest first. Empty = goal not chosen yet (default 3). */
  goals?: GoalChange[];
  /** Vacation ranges: neutral days for streaks. */
  vacations?: DateRange[];
  /** Fruits the user pinned to try next. */
  tryNext?: string[];
}

export interface CustomFruit {
  /** Always starts with "custom-". */
  id: string;
  name: string;
  colorFamily?: string;
  region?: string;
  createdAt: string;
}

/** Marks a deleted log so sync can tell "deleted here" from "not downloaded yet". */
export interface Tombstone {
  id: string;
  deletedAt: string;
  /** YYYY-MM of the entry's last eaten day (sync groups logs by month). */
  month: string;
}

export type ThemePref = 'system' | 'light' | 'dark';

export interface Settings {
  id: 'app';
  theme: ThemePref;
  reducedMotion: 'system' | 'on' | 'off';
  haptics: boolean;
  persisted: boolean | null;
  sound?: boolean;
  /** One-time tips already shown (e.g. 'juice'). */
  seenTips?: string[];
  /** ISO week key (YYYY-Www) of the last weekly recap shown. */
  lastRecapWeek?: string;
  /** Last streak event acknowledged (e.g. 'freeze:2026-11-24'), so notices show once. */
  lastStreakNotice?: string;
  /** Saved Atlas filters. */
  atlasFilters?: string;
  /** Sync bookkeeping: the profile + custom fruits as last agreed with the cloud copy (canonical JSON). */
  syncBase?: string;
}

export const DEFAULT_SETTINGS: Settings = {
  id: 'app',
  // Light by default, whatever the phone's setting; dark is a choice in Me.
  theme: 'light',
  reducedMotion: 'system',
  haptics: true,
  persisted: null,
};

export class AtlasDB extends Dexie {
  logs!: EntityTable<LogEntry, 'id'>;
  profile!: EntityTable<Profile, 'id'>;
  settings!: EntityTable<Settings, 'id'>;
  customFruits!: EntityTable<CustomFruit, 'id'>;
  tombstones!: EntityTable<Tombstone, 'id'>;

  constructor(name = 'fruits-atlas') {
    super(name);
    this.version(1).stores({
      logs: 'id, fruitId, eatenDay, [fruitId+eatenDay], source, createdAt',
      profile: 'id',
      settings: 'id',
    });
    this.version(2).stores({
      customFruits: 'id, name',
    });
    this.version(3).stores({
      tombstones: 'id, month',
    });
    // Dark mode is no longer on by default: installs still on the old "Auto" default move to Light.
    this.version(4)
      .stores({})
      .upgrade((tx) =>
        tx
          .table('settings')
          .toCollection()
          .modify((s: Settings) => {
            if (s.theme === 'system') s.theme = 'light';
          }),
      );
  }
}

export const db = new AtlasDB();
