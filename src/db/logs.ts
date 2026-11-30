import { db, type CustomFruit, type DateRange, type Form, type LogEntry, type Profile } from './db';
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

/** Delete entries and leave tombstones so a synced copy doesn't bring them back. */
export async function deleteLogs(ids: string[], now: Date = new Date()): Promise<LogEntry[]> {
  return db.transaction('rw', db.logs, db.tombstones, async () => {
    const existing = (await db.logs.bulkGet(ids)).filter((l): l is LogEntry => !!l);
    const at = now.toISOString();
    await db.tombstones.bulkPut(existing.map((l) => ({ id: l.id, deletedAt: at, month: l.eatenDay.slice(0, 7) })));
    await db.logs.bulkDelete(existing.map((l) => l.id));
    return existing;
  });
}

export async function deleteLog(id: string, now: Date = new Date()): Promise<LogEntry | undefined> {
  return (await deleteLogs([id], now))[0];
}

/** Undo a delete: the entry comes back as a fresh edit (newer than its tombstone). */
export async function restoreLog(entry: LogEntry, now: Date = new Date()): Promise<void> {
  await db.transaction('rw', db.logs, db.tombstones, async () => {
    await db.tombstones.delete(entry.id);
    await db.logs.put({ ...entry, updatedAt: now.toISOString() });
  });
}

/** Replace all backfill entries with the given fruit set (onboarding). Fruits already logged for real are skipped. */
export async function setBackfill(fruitIds: string[], now: Date = new Date()): Promise<number> {
  const stamp = now.toISOString();
  const day = todayKey(now);
  return db.transaction('rw', db.logs, db.tombstones, async () => {
    const oldBackfill = await db.logs.where('source').equals('backfill').toArray();
    await db.tombstones.bulkPut(oldBackfill.map((l) => ({ id: l.id, deletedAt: stamp, month: l.eatenDay.slice(0, 7) })));
    await db.logs.bulkDelete(oldBackfill.map((l) => l.id));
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

/* ---------------- Profile preferences ---------------- */

async function patchProfile(fn: (p: Profile) => Partial<Profile>) {
  await db.transaction('rw', db.profile, async () => {
    const p = await db.profile.get('me');
    if (!p) return;
    await db.profile.put({ ...p, ...fn(p) });
  });
}

function toggleIn(list: string[] | undefined, id: string, on: boolean): string[] {
  const set = new Set(list ?? []);
  if (on) set.add(id);
  else set.delete(id);
  return [...set];
}

export const setAvoid = (fruitId: string, avoid: boolean) => patchProfile((p) => ({ avoid: toggleIn(p.avoid, fruitId, avoid) }));

export const setTryNext = (fruitId: string, on: boolean) => patchProfile((p) => ({ tryNext: toggleIn(p.tryNext, fruitId, on) }));

/** Set the daily goal from `today` onward; past days keep the goal they had. */
export const setDailyGoal = (goal: number, today: string = todayKey()) =>
  patchProfile((p) => {
    const goals = (p.goals ?? []).filter((g) => g.from < today);
    goals.push({ from: today, goal });
    return { goals };
  });

export const setVacation = (range: DateRange | null, today: string = todayKey()) =>
  patchProfile((p) => {
    // Keep finished vacations (they still neutralise those past days); replace any current/future one.
    const past = (p.vacations ?? []).filter((v) => v.end < today);
    return { vacations: range ? [...past, range] : past };
  });

/* ---------------- Custom fruits ---------------- */

export async function addCustomFruit(name: string, colorFamily?: string, now: Date = new Date()): Promise<CustomFruit> {
  const clean = name.trim().replace(/\s+/g, ' ').slice(0, 40);
  const existing = await db.customFruits.where('name').equalsIgnoreCase(clean).first();
  if (existing) return existing;
  const fruit: CustomFruit = {
    id: `custom-${uuid()}`,
    name: clean.charAt(0).toUpperCase() + clean.slice(1),
    ...(colorFamily ? { colorFamily } : {}),
    createdAt: now.toISOString(),
  };
  await db.customFruits.add(fruit);
  return fruit;
}
