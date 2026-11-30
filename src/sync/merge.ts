import type { CustomFruit, LogEntry, Profile, Tombstone } from '../db/db';

/**
 * Sync data model (claude.ai Artifact build, per signed-in viewer):
 *   data/users/<uid>/sync                 → ProfileDoc
 *   data/users/<uid>/sync/months/<YYYY-MM> → MonthDoc
 * Logs are grouped by the month they were eaten so a heavy user stays far below
 * the store's 256 KiB-per-document and 25,000-documents limits.
 */
export interface MonthDoc {
  v: 1;
  logs: Record<string, LogEntry>;
  /** id → deletedAt (ISO). */
  deleted: Record<string, string>;
}

export interface ProfileDoc {
  v: 1;
  profile: Profile | null;
  customFruits: CustomFruit[];
  updatedAt: string;
}

export const monthOf = (day: string) => day.slice(0, 7);

/** Stable JSON (sorted keys) so equal data always compares equal. */
export function canonical(value: unknown): string {
  return JSON.stringify(sortKeys(value));
}
function sortKeys(v: unknown): unknown {
  if (Array.isArray(v)) return v.map(sortKeys);
  if (v && typeof v === 'object') {
    return Object.fromEntries(
      Object.keys(v as Record<string, unknown>)
        .filter((k) => (v as Record<string, unknown>)[k] !== undefined)
        .sort()
        .map((k) => [k, sortKeys((v as Record<string, unknown>)[k])]),
    );
  }
  return v;
}

export interface MergedLogs {
  logs: Map<string, LogEntry>;
  deleted: Map<string, { at: string; month: string }>;
}

/**
 * Merge every copy of every log: local entries, local tombstones and all remote months.
 * The newest change wins per id; a deletion newer than the latest edit wins over it.
 */
export function mergeLogs(localLogs: readonly LogEntry[], localTombs: readonly Tombstone[], remote: ReadonlyMap<string, MonthDoc>): MergedLogs {
  const logs = new Map<string, LogEntry>();
  const deleted = new Map<string, { at: string; month: string }>();
  const offerLog = (l: LogEntry) => {
    const cur = logs.get(l.id);
    if (!cur || l.updatedAt > cur.updatedAt || (l.updatedAt === cur.updatedAt && canonical(l) > canonical(cur))) logs.set(l.id, l);
  };
  const offerTomb = (id: string, at: string, month: string) => {
    const cur = deleted.get(id);
    if (!cur || at > cur.at) deleted.set(id, { at, month });
  };
  for (const l of localLogs) offerLog(l);
  for (const t of localTombs) offerTomb(t.id, t.deletedAt, t.month);
  for (const [month, doc] of remote) {
    for (const l of Object.values(doc.logs ?? {})) offerLog(l);
    for (const [id, at] of Object.entries(doc.deleted ?? {})) offerTomb(id, at, month);
  }
  for (const [id, t] of deleted) {
    const l = logs.get(id);
    if (!l) continue;
    if (t.at >= l.updatedAt) logs.delete(id);
    else deleted.delete(id); // edited (or restored) after it was deleted
  }
  return { logs, deleted };
}

/** The month documents the merged state should produce (only months that have anything). */
export function toMonthDocs(merged: MergedLogs): Map<string, MonthDoc> {
  const out = new Map<string, MonthDoc>();
  const get = (m: string) => {
    let d = out.get(m);
    if (!d) out.set(m, (d = { v: 1, logs: {}, deleted: {} }));
    return d;
  };
  for (const l of merged.logs.values()) get(monthOf(l.eatenDay)).logs[l.id] = l;
  for (const [id, t] of merged.deleted) get(t.month).deleted[id] = t.at;
  return out;
}

export const sameMonth = (a: MonthDoc | undefined, b: MonthDoc | undefined) =>
  canonical(a ? { logs: a.logs, deleted: a.deleted } : null) === canonical(b ? { logs: b.logs, deleted: b.deleted } : null);

/** What the profile document holds, comparable across devices. */
export function profileState(profile: Profile | null | undefined, customFruits: readonly CustomFruit[]): string {
  return canonical({ profile: profile ?? null, customFruits: [...customFruits].sort((a, b) => a.id.localeCompare(b.id)) });
}

export type ProfileDecision = 'none' | 'push' | 'pull' | 'erase-local' | 'pull-and-merge';

/**
 * Decide how to reconcile the profile, given the last state both sides agreed on (`base`).
 * - remote missing: first sync → push; previously synced → it was erased elsewhere (unless edited here).
 * - one side changed since base → that side wins; both changed → take remote, keep the union of custom fruits.
 */
export function decideProfile(local: string, remote: string | null, base: string | undefined, hasLocalProfile: boolean): ProfileDecision {
  if (remote === local) return 'none';
  if (remote === null) {
    if (!hasLocalProfile) return 'none';
    if (base === undefined) return 'push';
    return local === base ? 'erase-local' : 'push';
  }
  if (!hasLocalProfile && base === undefined) return 'pull';
  const localDirty = local !== base;
  const remoteDirty = remote !== base;
  if (localDirty && !remoteDirty) return 'push';
  if (remoteDirty && !localDirty) return 'pull';
  return 'pull-and-merge';
}
