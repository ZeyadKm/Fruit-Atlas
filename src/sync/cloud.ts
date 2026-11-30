import { liveQuery } from 'dexie';
import { create } from 'zustand';
import { DEFAULT_SETTINGS, type AtlasDB, type CustomFruit, type LogEntry, type Profile } from '../db/db';
import { canonical, decideProfile, mergeLogs, profileState, sameMonth, toMonthDocs, type MonthDoc, type ProfileDoc } from './merge';

/* ---- The slice of the claude.ai `db` capability this module uses (see artifact-capabilities db.d.ts). ---- */
interface RemoteSnapshot {
  id: string;
  exists: boolean;
  data(): Record<string, unknown> | undefined;
  metadata: { fromCache: boolean };
}
interface RemoteQuerySnapshot {
  docs: RemoteSnapshot[];
  metadata: { fromCache: boolean };
}
interface RemoteError {
  code: string;
  message: string;
}
export interface RemoteDoc {
  set(data: Record<string, unknown>): Promise<void>;
  delete(): Promise<void>;
  onSnapshot(next: (s: RemoteSnapshot) => void, error?: (e: RemoteError) => void): () => void;
  collection(path: string): RemoteCollection;
}
export interface RemoteCollection {
  doc(id: string): RemoteDoc;
  onSnapshot(next: (s: RemoteQuerySnapshot) => void, error?: (e: RemoteError) => void): () => void;
}
export interface RemoteDb {
  doc(path: string): RemoteDoc;
}

export type SyncStatus = 'off' | 'connecting' | 'syncing' | 'synced' | 'waiting' | 'error';

interface SyncState {
  status: SyncStatus;
  lastSyncedAt?: string;
  message?: string;
}

export const useSync = create<SyncState>(() => ({ status: 'off' }));

export interface SyncHandle {
  /** Run one reconcile pass now (tests, and after a known change). */
  reconcileNow(): Promise<void>;
  stop(): void;
  /** Resolves when the first reconcile with the cloud copy has finished. */
  ready: Promise<void>;
}

interface Options {
  /** Debounce for local/remote change bursts (ms). */
  debounceMs?: number;
  /** Watch the local database for changes (off in tests that drive reconcileNow by hand). */
  watchLocal?: boolean;
  now?: () => Date;
  onStatus?: (s: SyncState) => void;
}

/** Two-way sync between this device's IndexedDB and the viewer's private cloud copy. */
export function createSync(local: AtlasDB, remote: RemoteDb, uid: string, opts: Options = {}): SyncHandle {
  const debounceMs = opts.debounceMs ?? 800;
  const now = opts.now ?? (() => new Date());
  const setStatus = (s: SyncState) => (opts.onStatus ?? ((x) => useSync.setState(x, true)))(s);

  const profileRef = remote.doc(`data/users/${uid}/sync`);
  const monthsRef = profileRef.collection('months');

  let remoteMonths: Map<string, MonthDoc> | null = null;
  let monthsDefinitive = false;
  let remoteProfile: ProfileDoc | null | undefined;
  let profileDefinitive = false;
  let running = false;
  let again = false;
  let stopped = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let lastSyncedAt: string | undefined;
  let resolveReady!: () => void;
  const ready = new Promise<void>((r) => (resolveReady = r));
  const chains = new Map<string, Promise<unknown>>();

  /** One write at a time per document, as the store asks. */
  const enqueue = (key: string, fn: () => Promise<void>) => {
    const next = (chains.get(key) ?? Promise.resolve()).then(fn);
    chains.set(key, next.catch(() => undefined));
    return next;
  };

  const schedule = () => {
    if (stopped) return;
    clearTimeout(timer);
    timer = setTimeout(() => void reconcileNow(), debounceMs);
  };

  async function reconcileNow(): Promise<void> {
    if (stopped) return;
    if (running) {
      again = true;
      return;
    }
    running = true;
    try {
      await pass();
    } catch (e) {
      const err = e as RemoteError;
      if (err?.code === 'resource_exhausted' || err?.code === 'unavailable') {
        setStatus({ status: 'waiting', lastSyncedAt, message: 'Sync is catching its breath. It will retry shortly.' });
        setTimeout(schedule, 10_000);
      } else if (err?.code === 'quota_exceeded') {
        setStatus({ status: 'error', lastSyncedAt, message: 'Your synced copy is full. Export a backup to keep everything.' });
      } else if (err?.code === 'revoked' || err?.code === 'not_granted') {
        setStatus({ status: 'off', message: 'Sync is off for this view.' });
      } else {
        setStatus({ status: 'error', lastSyncedAt, message: 'Sync hit a problem. Your Atlas is safe on this device.' });
      }
    } finally {
      running = false;
      if (again) {
        again = false;
        schedule();
      }
    }
  }

  async function pass() {
    if (!remoteMonths || remoteProfile === undefined) return;
    setStatus({ status: 'syncing', lastSyncedAt });
    await reconcileProfile();
    await reconcileLogs();
    if (monthsDefinitive && profileDefinitive) {
      lastSyncedAt = now().toISOString();
      setStatus({ status: 'synced', lastSyncedAt });
      resolveReady();
    }
  }

  async function reconcileProfile() {
    const [lp, customs, settings] = await Promise.all([local.profile.get('me'), local.customFruits.toArray(), local.settings.get('app')]);
    const localState = profileState(lp ?? null, customs);
    const rp = remoteProfile ?? null;
    const remoteState = rp ? profileState(rp.profile, rp.customFruits ?? []) : null;
    const decision = decideProfile(localState, remoteState, settings?.syncBase, !!lp);
    const saveBase = async (base: string | undefined) => {
      const s = (await local.settings.get('app')) ?? DEFAULT_SETTINGS;
      if (s.syncBase === base) return;
      const next = { ...s, id: 'app' as const };
      if (base === undefined) delete next.syncBase;
      else next.syncBase = base;
      await local.settings.put(next);
    };
    switch (decision) {
      case 'push': {
        if (!profileDefinitive) return;
        const doc: ProfileDoc = { v: 1, profile: lp ?? null, customFruits: customs, updatedAt: now().toISOString() };
        await enqueue('profile', () => profileRef.set(doc as unknown as Record<string, unknown>));
        remoteProfile = doc;
        await saveBase(localState);
        return;
      }
      case 'pull':
      case 'pull-and-merge': {
        // A plain pull mirrors the cloud copy exactly; when both sides changed, keep every custom fruit.
        const merged = new Map<string, CustomFruit>(decision === 'pull-and-merge' ? customs.map((c) => [c.id, c]) : []);
        for (const c of rp?.customFruits ?? []) merged.set(c.id, c);
        await local.transaction('rw', local.profile, local.customFruits, async () => {
          if (rp?.profile) await local.profile.put(rp.profile as Profile);
          else await local.profile.clear();
          await local.customFruits.clear();
          await local.customFruits.bulkPut([...merged.values()]);
        });
        await saveBase(remoteState ?? undefined);
        return;
      }
      case 'erase-local': {
        await local.transaction('rw', local.profile, local.customFruits, async () => {
          await local.profile.clear();
          await local.customFruits.clear();
        });
        await saveBase(undefined);
        return;
      }
      case 'none':
        if (settings?.syncBase !== localState && remoteState === localState) await saveBase(localState);
    }
  }

  async function reconcileLogs() {
    const months = remoteMonths!;
    const [logs, tombs] = await Promise.all([local.logs.toArray(), local.tombstones.toArray()]);
    const merged = mergeLogs(logs, tombs, months);

    // Bring this device up to date.
    const localById = new Map(logs.map((l) => [l.id, l]));
    const toPut: LogEntry[] = [...merged.logs.values()].filter((l) => canonical(localById.get(l.id)) !== canonical(l));
    const toDelete = logs.filter((l) => !merged.logs.has(l.id)).map((l) => l.id);
    const tombById = new Map(tombs.map((t) => [t.id, t]));
    const tombPut = [...merged.deleted].filter(([id, t]) => tombById.get(id)?.deletedAt !== t.at || tombById.get(id)?.month !== t.month).map(([id, t]) => ({ id, deletedAt: t.at, month: t.month }));
    const tombDelete = tombs.filter((t) => !merged.deleted.has(t.id)).map((t) => t.id);
    if (toPut.length || toDelete.length || tombPut.length || tombDelete.length) {
      await local.transaction('rw', local.logs, local.tombstones, async () => {
        if (toDelete.length) await local.logs.bulkDelete(toDelete);
        if (toPut.length) await local.logs.bulkPut(toPut);
        if (tombDelete.length) await local.tombstones.bulkDelete(tombDelete);
        if (tombPut.length) await local.tombstones.bulkPut(tombPut);
      });
    }

    // Bring the cloud copy up to date (only once we've seen the real, not cached, cloud state).
    if (!monthsDefinitive) return;
    const desired = toMonthDocs(merged);
    for (const m of new Set([...desired.keys(), ...months.keys()])) {
      const want = desired.get(m);
      if (sameMonth(want, months.get(m))) continue;
      const ref = monthsRef.doc(m);
      if (want) {
        await enqueue(`month:${m}`, () => ref.set(want as unknown as Record<string, unknown>));
        months.set(m, want);
      } else {
        await enqueue(`month:${m}`, () => ref.delete());
        months.delete(m);
      }
    }
  }

  const fail = (e: RemoteError) => {
    if (e.code === 'revoked' || e.code === 'not_granted') setStatus({ status: 'off', message: 'Sync is off for this view.' });
    else setStatus({ status: 'error', lastSyncedAt, message: 'Lost the connection to your synced copy. Reopen the app to reconnect.' });
  };

  setStatus({ status: 'connecting' });
  const unsubs: (() => void)[] = [];
  unsubs.push(
    monthsRef.onSnapshot((snap) => {
      remoteMonths = new Map(snap.docs.filter((d) => d.exists).map((d) => [d.id, d.data() as unknown as MonthDoc]));
      monthsDefinitive = monthsDefinitive || !snap.metadata.fromCache;
      schedule();
    }, fail),
  );
  unsubs.push(
    profileRef.onSnapshot((snap) => {
      remoteProfile = snap.exists ? (snap.data() as unknown as ProfileDoc) : null;
      profileDefinitive = profileDefinitive || !snap.metadata.fromCache;
      schedule();
    }, fail),
  );
  if (opts.watchLocal !== false) {
    const sub = liveQuery(async () => {
      const [a, b, c, d] = await Promise.all([local.logs.toArray(), local.tombstones.toArray(), local.profile.toArray(), local.customFruits.toArray()]);
      return a.length + b.length + c.length + d.length + Math.random();
    }).subscribe({ next: schedule });
    unsubs.push(() => sub.unsubscribe());
  }

  return {
    reconcileNow,
    ready,
    stop() {
      stopped = true;
      clearTimeout(timer);
      unsubs.forEach((u) => u());
    },
  };
}
