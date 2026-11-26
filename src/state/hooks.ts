import { useLiveQuery } from 'dexie-react-hooks';
import { db, DEFAULT_SETTINGS, type LogEntry, type Profile, type Settings } from '../db/db';

/** All log entries, live. `undefined` while loading. */
export function useLogs(): LogEntry[] | undefined {
  return useLiveQuery(() => db.logs.toArray(), []);
}

/** The profile; `null` when onboarding hasn't happened, `undefined` while loading. */
export function useProfile(): Profile | null | undefined {
  return useLiveQuery(async () => (await db.profile.get('me')) ?? null, []);
}

export function useSettings(): Settings {
  return useLiveQuery(async () => (await db.settings.get('app')) ?? DEFAULT_SETTINGS, []) ?? DEFAULT_SETTINGS;
}

export async function updateSettings(patch: Partial<Omit<Settings, 'id'>>) {
  const current = (await db.settings.get('app')) ?? DEFAULT_SETTINGS;
  await db.settings.put({ ...current, ...patch, id: 'app' });
}
