import { db, type Form, type LogEntry, type Profile } from './db';
import { eatenAtFor, todayKey } from '../lib/day';

export interface NewLog {
  fruitId: string;
  servings: number;
  form: Form;
  eatenDay: string;
  rating?: number;
  note?: string;
}

export interface AddLogResult {
  entry: LogEntry;
  /** True when this is the first time the fruit enters the Atlas. */
  isNewDiscovery: boolean;
}

function uuid(): string {
  return crypto.randomUUID();
}

export async function addLog(input: NewLog, now: Date = new Date()): Promise<AddLogResult> {
  const stamp = now.toISOString();
  const entry: LogEntry = {
    id: uuid(),
    fruitId: input.fruitId,
    servings: input.servings,
    form: input.form,
    eatenDay: input.eatenDay,
    eatenAt: eatenAtFor(input.eatenDay, now),
    createdAt: stamp,
    updatedAt: stamp,
    source: 'log',
    ...(input.rating ? { rating: input.rating } : {}),
    ...(input.note ? { note: input.note } : {}),
  };
  return db.transaction('rw', db.logs, async () => {
    const already = await db.logs.where('fruitId').equals(input.fruitId).count();
    await db.logs.add(entry);
    return { entry, isNewDiscovery: already === 0 };
  });
}

export async function updateLog(id: string, patch: Partial<Omit<LogEntry, 'id' | 'createdAt' | 'source'>>, now: Date = new Date()) {
  const existing = await db.logs.get(id);
  if (!existing) return;
  const next: LogEntry = { ...existing, ...patch, updatedAt: now.toISOString() };
  if (patch.eatenDay && patch.eatenDay !== existing.eatenDay) {
    next.eatenAt = eatenAtFor(patch.eatenDay, now);
  }
  await db.logs.put(next);
}

export async function deleteLog(id: string): Promise<LogEntry | undefined> {
  const existing = await db.logs.get(id);
  if (existing) await db.logs.delete(id);
  return existing;
}

export async function restoreLog(entry: LogEntry): Promise<void> {
  await db.logs.put(entry);
}

/** Replace all backfill entries with the given fruit set (onboarding). Fruits already logged for real are skipped. */
export async function setBackfill(fruitIds: string[], now: Date = new Date()): Promise<number> {
  const stamp = now.toISOString();
  const day = todayKey(now);
  return db.transaction('rw', db.logs, async () => {
    await db.logs.where('source').equals('backfill').delete();
    const logged = new Set((await db.logs.toArray()).map((l) => l.fruitId));
    const entries: LogEntry[] = [...new Set(fruitIds)]
      .filter((id) => !logged.has(id))
      .map((fruitId) => ({
        id: uuid(),
        fruitId,
        servings: 0,
        form: 'fresh',
        eatenDay: day,
        eatenAt: stamp,
        createdAt: stamp,
        updatedAt: stamp,
        source: 'backfill',
      }));
    await db.logs.bulkAdd(entries);
    return entries.length;
  });
}

export async function saveProfile(p: Omit<Profile, 'id' | 'createdAt' | 'onboardedAt'>, now: Date = new Date()) {
  const existing = await db.profile.get('me');
  const stamp = now.toISOString();
  await db.profile.put({
    id: 'me',
    createdAt: existing?.createdAt ?? stamp,
    onboardedAt: stamp,
    ...p,
  });
}
