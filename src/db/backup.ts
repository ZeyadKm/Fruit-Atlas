import { z } from 'zod';
import { db, DEFAULT_SETTINGS, FORMS, type CustomFruit, type LogEntry, type Profile, type Settings } from './db';

export const BACKUP_VERSION = 2;

const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

const logSchema = z.object({
  id: z.string().min(1),
  fruitId: z.string().min(1),
  servings: z.number().min(0).max(50),
  form: z.enum(FORMS),
  eatenDay: day,
  eatenAt: z.string(),
  createdAt: z.string(),
  updatedAt: z.string(),
  source: z.enum(['log', 'backfill']),
  rating: z.number().int().min(1).max(5).optional(),
  note: z.string().max(500).optional(),
});

const backupSchema = z.object({
  app: z.literal('fruits-atlas'),
  version: z.number().int().positive(),
  exportedAt: z.string(),
  profile: z
    .object({
      id: z.literal('me'),
      nickname: z.string(),
      avatar: z.string(),
      hemisphere: z.enum(['north', 'south']),
      country: z.string().length(2).optional(),
      createdAt: z.string(),
      onboardedAt: z.string(),
      avoid: z.array(z.string()).optional(),
      goals: z.array(z.object({ from: day, goal: z.number().int().min(1).max(20) })).optional(),
      vacations: z.array(z.object({ start: day, end: day })).optional(),
      tryNext: z.array(z.string()).optional(),
    })
    .nullable(),
  settings: z.record(z.string(), z.unknown()).nullable(),
  logs: z.array(logSchema),
  customFruits: z.array(z.object({ id: z.string().startsWith('custom-'), name: z.string().min(1), colorFamily: z.string().optional(), region: z.string().optional(), createdAt: z.string() })),
});

export type Backup = z.infer<typeof backupSchema>;

export async function createBackup(now: Date = new Date()): Promise<Backup> {
  const [profile, settings, logs, customFruits] = await Promise.all([db.profile.get('me'), db.settings.get('app'), db.logs.toArray(), db.customFruits.toArray()]);
  return {
    app: 'fruits-atlas',
    version: BACKUP_VERSION,
    exportedAt: now.toISOString(),
    profile: profile ?? null,
    settings: (settings as unknown as Record<string, unknown>) ?? null,
    logs,
    customFruits,
  };
}

export function backupFileName(now: Date = new Date()): string {
  const d = now.toISOString().slice(0, 10);
  return `fruits-atlas-${d}.json`;
}

export type ParseResult = { ok: true; backup: Backup } | { ok: false; error: string };

export function parseBackup(text: string): ParseResult {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, error: 'This file isn’t a Fruits Atlas backup (it isn’t valid JSON).' };
  }
  const app = (raw as { app?: unknown })?.app;
  if (app !== 'fruits-atlas') return { ok: false, error: 'This file isn’t a Fruits Atlas backup.' };
  const version = (raw as { version?: unknown }).version;
  if (typeof version === 'number' && version > BACKUP_VERSION) {
    return { ok: false, error: 'This backup comes from a newer version of Fruits Atlas. Update the app, then try again.' };
  }
  const r = backupSchema.safeParse(raw);
  if (!r.success) return { ok: false, error: 'This backup looks damaged, so nothing was changed.' };
  return { ok: true, backup: r.data };
}

export interface ImportPreview {
  /** Level the backup's log implies (computed by the caller with the engine). */
  level?: number;
  logs: number;
  newLogs: number;
  fruits: number;
  nickname?: string;
  exportedAt: string;
}

export async function previewImport(b: Backup): Promise<ImportPreview> {
  const existing = new Set(await db.logs.toCollection().primaryKeys());
  return {
    logs: b.logs.filter((l) => l.source === 'log').length,
    newLogs: b.logs.filter((l) => !existing.has(l.id)).length,
    fruits: new Set(b.logs.map((l) => l.fruitId)).size,
    nickname: b.profile?.nickname,
    exportedAt: b.exportedAt,
  };
}

const union = (a?: string[], b?: string[]) => [...new Set([...(a ?? []), ...(b ?? [])])];

/** Replace wipes local data first; Merge keeps local data and adds entries it doesn't have yet (by id). */
export async function applyImport(b: Backup, mode: 'replace' | 'merge'): Promise<void> {
  await db.transaction('rw', [db.logs, db.profile, db.settings, db.customFruits, db.tombstones], async () => {
    if (mode === 'replace') {
      const incoming = new Set(b.logs.map((l) => l.id));
      const at = new Date().toISOString();
      const gone = (await db.logs.toArray()).filter((l) => !incoming.has(l.id));
      await db.tombstones.bulkPut(gone.map((l) => ({ id: l.id, deletedAt: at, month: l.eatenDay.slice(0, 7) })));
      await db.tombstones.bulkDelete([...incoming]);
      await Promise.all([db.logs.clear(), db.profile.clear(), db.customFruits.clear()]);
      if (b.profile) await db.profile.put(b.profile as Profile);
      if (b.settings) await db.settings.put({ ...(b.settings as unknown as Settings), id: 'app' });
      await db.logs.bulkPut(b.logs as LogEntry[]);
      await db.customFruits.bulkPut(b.customFruits as CustomFruit[]);
      return;
    }
    const existing = new Set(await db.logs.toCollection().primaryKeys());
    await db.logs.bulkAdd((b.logs as LogEntry[]).filter((l) => !existing.has(l.id)));
    const customs = new Set(await db.customFruits.toCollection().primaryKeys());
    await db.customFruits.bulkAdd((b.customFruits as CustomFruit[]).filter((c) => !customs.has(c.id)));
    const local = await db.profile.get('me');
    if (!local && b.profile) await db.profile.put(b.profile as Profile);
    else if (local && b.profile) {
      await db.profile.put({
        ...local,
        avoid: union(local.avoid, b.profile.avoid),
        tryNext: union(local.tryNext, b.profile.tryNext),
        vacations: [...(local.vacations ?? []), ...(b.profile.vacations ?? []).filter((v) => !(local.vacations ?? []).some((x) => x.start === v.start && x.end === v.end))],
      });
    }
  });
}

/** Erase everything. Tombstones are kept so a synced copy is erased too instead of restoring the logs. */
export async function resetAll(): Promise<void> {
  await db.transaction('rw', [db.logs, db.profile, db.settings, db.customFruits, db.tombstones], async () => {
    const at = new Date().toISOString();
    const all = await db.logs.toArray();
    await db.tombstones.bulkPut(all.map((l) => ({ id: l.id, deletedAt: at, month: l.eatenDay.slice(0, 7) })));
    const settings = await db.settings.get('app');
    await Promise.all([db.logs.clear(), db.profile.clear(), db.settings.clear(), db.customFruits.clear()]);
    // Keep the sync base so the next sync knows the cloud profile should be erased, not restored.
    if (settings?.syncBase) await db.settings.put({ ...DEFAULT_SETTINGS, syncBase: settings.syncBase });
  });
}
