/* eslint-disable @typescript-eslint/no-this-alias -- the fake store hands `this` to plain-object refs on purpose */
import { afterEach, describe, expect, it } from 'vitest';
import { AtlasDB, type LogEntry, type Profile } from '../db/db';
import { createSync, type RemoteCollection, type RemoteDb, type RemoteDoc, type SyncHandle } from './cloud';

/** In-memory stand-in for the claude.ai `db` capability: docs by path, live snapshots. */
class FakeRemote implements RemoteDb {
  docs = new Map<string, Record<string, unknown>>();
  writes = 0;
  private docListeners = new Map<string, Set<() => void>>();
  private colListeners = new Map<string, Set<() => void>>();

  private notify(path: string) {
    const parent = path.slice(0, path.lastIndexOf('/'));
    setTimeout(() => {
      this.docListeners.get(path)?.forEach((f) => f());
      this.colListeners.get(parent)?.forEach((f) => f());
    }, 0);
  }

  doc(path: string): RemoteDoc {
    const self = this;
    return {
      async set(data) {
        self.writes++;
        self.docs.set(path, structuredClone(data));
        self.notify(path);
      },
      async delete() {
        self.docs.delete(path);
        self.notify(path);
      },
      onSnapshot(next) {
        const fire = () => {
          const d = self.docs.get(path);
          next({ id: path.split('/').pop()!, exists: !!d, data: () => (d ? structuredClone(d) : undefined), metadata: { fromCache: false } });
        };
        const set = self.docListeners.get(path) ?? new Set();
        set.add(fire);
        self.docListeners.set(path, set);
        setTimeout(fire, 0);
        return () => set.delete(fire);
      },
      collection(sub) {
        return self.collection(`${path}/${sub}`);
      },
    };
  }

  collection(path: string): RemoteCollection {
    const self = this;
    return {
      doc: (id) => self.doc(`${path}/${id}`),
      onSnapshot(next) {
        const fire = () => {
          const docs = [...self.docs.entries()]
            .filter(([p]) => p.startsWith(`${path}/`) && !p.slice(path.length + 1).includes('/'))
            .map(([p, d]) => ({ id: p.split('/').pop()!, exists: true, data: () => structuredClone(d), metadata: { fromCache: false } }));
          next({ docs, metadata: { fromCache: false } });
        };
        const set = self.colListeners.get(path) ?? new Set();
        set.add(fire);
        self.colListeners.set(path, set);
        setTimeout(fire, 0);
        return () => set.delete(fire);
      },
    };
  }
}

const settle = () => new Promise((r) => setTimeout(r, 40));
let clock = Date.parse('2026-11-29T10:00:00Z');
const tick = () => new Date((clock += 60_000));
const iso = () => tick().toISOString();

const profile = (nickname: string): Profile => ({ id: 'me', nickname, avatar: 'apple', hemisphere: 'north', createdAt: iso(), onboardedAt: iso() });
const log = (id: string, day: string, extra: Partial<LogEntry> = {}): LogEntry => {
  const t = iso();
  return { id, fruitId: 'apple', servings: 1, form: 'fresh', eatenDay: day, eatenAt: `${day}T12:00:00.000Z`, createdAt: t, updatedAt: t, source: 'log', ...extra };
};

const open: { db: AtlasDB; sync?: SyncHandle }[] = [];
async function device(name: string, remote: FakeRemote) {
  const db = new AtlasDB(`${name}-${Math.random()}`);
  await db.open();
  const sync = createSync(db, remote, 'user-1', { debounceMs: 0, watchLocal: false, now: tick, onStatus: () => undefined });
  open.push({ db, sync });
  await settle();
  return { db, sync, run: async () => { await sync.reconcileNow(); await settle(); await sync.reconcileNow(); await settle(); } };
}

afterEach(async () => {
  for (const d of open.splice(0)) {
    d.sync?.stop();
    d.db.close();
  }
});

describe('cloud sync between two devices', () => {
  it('a new device restores the profile and every log instead of starting over', async () => {
    const remote = new FakeRemote();
    const a = await device('a', remote);
    await a.db.profile.put(profile('Zed'));
    await a.db.logs.bulkPut([log('l1', '2026-11-01'), log('l2', '2026-10-15')]);
    await a.run();

    const b = await device('b', remote);
    await b.run();
    expect((await b.db.profile.get('me'))?.nickname).toBe('Zed');
    expect((await b.db.logs.toArray()).map((l) => l.id).sort()).toEqual(['l1', 'l2']);
    // Grouped by month in the cloud copy.
    expect([...remote.docs.keys()].filter((k) => k.includes('/months/')).sort()).toEqual(['data/users/user-1/sync/months/2026-10', 'data/users/user-1/sync/months/2026-11']);
  });

  it('a delete on one device removes the entry on the other, and does not come back', async () => {
    const remote = new FakeRemote();
    const a = await device('a', remote);
    await a.db.profile.put(profile('Zed'));
    await a.db.logs.bulkPut([log('l1', '2026-11-01'), log('l2', '2026-11-02')]);
    await a.run();
    const b = await device('b', remote);
    await b.run();

    await b.db.logs.delete('l1');
    await b.db.tombstones.put({ id: 'l1', deletedAt: iso(), month: '2026-11' });
    await b.run();
    await a.run();
    expect((await a.db.logs.toArray()).map((l) => l.id)).toEqual(['l2']);
    await a.run();
    await b.run();
    expect((await b.db.logs.toArray()).map((l) => l.id)).toEqual(['l2']);
  });

  it('the newest edit wins on both devices', async () => {
    const remote = new FakeRemote();
    const a = await device('a', remote);
    await a.db.profile.put(profile('Zed'));
    await a.db.logs.put(log('l1', '2026-11-01'));
    await a.run();
    const b = await device('b', remote);
    await b.run();

    await a.db.logs.update('l1', { servings: 2, updatedAt: iso() });
    await b.db.logs.update('l1', { servings: 3, updatedAt: iso() });
    await a.run();
    await b.run();
    await a.run();
    expect((await a.db.logs.get('l1'))?.servings).toBe(3);
    expect((await b.db.logs.get('l1'))?.servings).toBe(3);
  });

  it('moving an entry to another month leaves exactly one copy everywhere', async () => {
    const remote = new FakeRemote();
    const a = await device('a', remote);
    await a.db.profile.put(profile('Zed'));
    await a.db.logs.put(log('l1', '2026-10-31'));
    await a.run();
    await a.db.logs.update('l1', { eatenDay: '2026-11-01', updatedAt: iso() });
    await a.run();
    const b = await device('b', remote);
    await b.run();
    const all = await b.db.logs.toArray();
    expect(all).toHaveLength(1);
    expect(all[0]?.eatenDay).toBe('2026-11-01');
    expect(remote.docs.has('data/users/user-1/sync/months/2026-10')).toBe(false);
  });

  it('"Start over" on one device erases the synced copy and the other device too', async () => {
    const remote = new FakeRemote();
    const a = await device('a', remote);
    await a.db.profile.put(profile('Zed'));
    await a.db.logs.put(log('l1', '2026-11-01'));
    await a.run();
    const b = await device('b', remote);
    await b.run();

    // What resetAll() does on device A: tombstone every log, clear everything but the sync base.
    const settings = await a.db.settings.get('app');
    await a.db.tombstones.put({ id: 'l1', deletedAt: iso(), month: '2026-11' });
    await a.db.logs.clear();
    await a.db.profile.clear();
    await a.db.settings.put({ ...settings!, id: 'app' });
    await a.run();
    await b.run();
    expect(await b.db.profile.get('me')).toBeUndefined();
    expect(await b.db.logs.count()).toBe(0);
  });

  it('stays quiet when nothing changed (no write loops)', async () => {
    const remote = new FakeRemote();
    const a = await device('a', remote);
    await a.db.profile.put(profile('Zed'));
    await a.db.logs.put(log('l1', '2026-11-01'));
    await a.run();
    const writes = remote.writes;
    await a.run();
    await a.run();
    expect(remote.writes).toBe(writes);
  });
});
