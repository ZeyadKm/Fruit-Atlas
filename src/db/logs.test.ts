import { beforeEach, describe, expect, it } from 'vitest';
import { AtlasDB, db } from './db';
import { addLog, deleteLog, restoreLog, setBackfill, updateLog } from './logs';
import { discoveredIds, historyByDay, logsForDay, quickPicks, servingsOn } from '../state/derive';
import { addDays, todayKey } from '../lib/day';

const NOW = new Date(2026, 10, 26, 9, 30); // 26 Nov 2026, 09:30 local
const TODAY = todayKey(NOW);

beforeEach(async () => {
  await db.delete();
  await db.open();
});

describe('logging', () => {
  it('adds a log and flags the first one as a new discovery', async () => {
    const a = await addLog({ fruitId: 'banana', servings: 1, form: 'fresh', eatenDay: TODAY }, NOW);
    const b = await addLog({ fruitId: 'banana', servings: 2, form: 'fresh', eatenDay: TODAY }, NOW);
    expect(a.isNewDiscovery).toBe(true);
    expect(b.isNewDiscovery).toBe(false);
    const logs = await db.logs.toArray();
    expect(servingsOn(logs, TODAY)).toBe(3);
  });

  it('persists across a fresh database connection (reload)', async () => {
    await addLog({ fruitId: 'apple', servings: 1, form: 'fresh', eatenDay: TODAY }, NOW);
    db.close();
    const reopened = new AtlasDB();
    expect(await reopened.logs.count()).toBe(1);
    reopened.close();
    await db.open();
  });

  it('backdates to a local calendar day and stamps it at noon', async () => {
    const yesterday = addDays(TODAY, -1);
    const { entry } = await addLog({ fruitId: 'kiwi', servings: 0.5, form: 'fresh', eatenDay: yesterday }, NOW);
    expect(entry.eatenDay).toBe(yesterday);
    expect(new Date(entry.eatenAt).getHours()).toBe(12);
    expect(logsForDay(await db.logs.toArray(), yesterday)).toHaveLength(1);
  });

  it('edits and deletes, and undo restores the exact entry', async () => {
    const { entry } = await addLog({ fruitId: 'mango', servings: 1, form: 'fresh', eatenDay: TODAY }, NOW);
    await updateLog(entry.id, { servings: 2, form: 'smoothie' }, NOW);
    expect((await db.logs.get(entry.id))?.form).toBe('smoothie');
    const removed = await deleteLog(entry.id);
    expect(await db.logs.count()).toBe(0);
    await restoreLog(removed!);
    expect((await db.logs.get(entry.id))?.servings).toBe(2);
  });
});

describe('onboarding backfill', () => {
  it('adds discoveries without servings and replaces earlier backfill', async () => {
    await setBackfill(['apple', 'banana', 'orange'], NOW);
    await setBackfill(['apple', 'grape'], NOW);
    const logs = await db.logs.toArray();
    expect([...discoveredIds(logs)].sort()).toEqual(['apple', 'grape']);
    expect(servingsOn(logs, TODAY)).toBe(0);
    expect(historyByDay(logs)).toEqual([]);
  });

  it('a backfilled fruit is not a new discovery when logged later', async () => {
    await setBackfill(['apple'], NOW);
    const r = await addLog({ fruitId: 'apple', servings: 1, form: 'fresh', eatenDay: TODAY }, NOW);
    expect(r.isNewDiscovery).toBe(false);
  });
});

describe('quick picks', () => {
  it('orders recent first, then frequent, then backfill, then popular, max 8', async () => {
    await setBackfill(['pineapple'], NOW);
    await addLog({ fruitId: 'apple', servings: 1, form: 'fresh', eatenDay: addDays(TODAY, -20) }, NOW);
    await addLog({ fruitId: 'apple', servings: 1, form: 'fresh', eatenDay: addDays(TODAY, -21) }, NOW);
    await addLog({ fruitId: 'kiwi', servings: 1, form: 'fresh', eatenDay: addDays(TODAY, -2) }, NOW);
    await addLog({ fruitId: 'mango', servings: 1, form: 'fresh', eatenDay: TODAY }, NOW);
    const picks = quickPicks(await db.logs.toArray(), NOW);
    expect(picks.slice(0, 4)).toEqual(['mango', 'kiwi', 'apple', 'pineapple']);
    expect(picks).toHaveLength(8);
    expect(new Set(picks).size).toBe(8);
  });

  it('gives a brand-new user the most popular fruits', () => {
    const picks = quickPicks([], NOW);
    expect(picks).toHaveLength(8);
    expect(picks[0]).toBeDefined();
  });
});
