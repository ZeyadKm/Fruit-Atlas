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

export interface Profile {
  id: 'me';
  nickname: string;
  avatar: string;
  hemisphere: Hemisphere;
  createdAt: string;
  onboardedAt: string;
}

export type ThemePref = 'system' | 'light' | 'dark';

export interface Settings {
  id: 'app';
  theme: ThemePref;
  reducedMotion: 'system' | 'on' | 'off';
  haptics: boolean;
  persisted: boolean | null;
}

export const DEFAULT_SETTINGS: Settings = {
  id: 'app',
  theme: 'system',
  reducedMotion: 'system',
  haptics: true,
  persisted: null,
};

export class AtlasDB extends Dexie {
  logs!: EntityTable<LogEntry, 'id'>;
  profile!: EntityTable<Profile, 'id'>;
  settings!: EntityTable<Settings, 'id'>;

  constructor(name = 'fruits-atlas') {
    super(name);
    this.version(1).stores({
      logs: 'id, fruitId, eatenDay, [fruitId+eatenDay], source, createdAt',
      profile: 'id',
      settings: 'id',
    });
  }
}

export const db = new AtlasDB();
