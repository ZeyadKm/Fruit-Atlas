import { beforeEach, describe, expect, it } from 'vitest';
import { applyImport, createBackup, parseBackup, previewImport, resetAll } from './backup';
import { db } from './db';
import { addCustomFruit, addLog, saveProfile, setAvoid, setBackfill } from './logs';

const NOW = new Date(2026, 10, 26, 10);
const TODAY = '2026-11-26';

beforeEach(async () => {
  await db.delete();
  await db.open();
  await saveProfile({ nickname: 'Zed', avatar: 'apple', hemisphere: 'north' }, NOW);
  await setBackfill(['apple', 'banana'], NOW);
  await addLog({ fruitId: 'mango', servings: 1, form: 'fresh', eatenDay: TODAY, rating: 5, note: 'yum' }, NOW);
  const c = await addCustomFruit('Grandma plum', 'purple', NOW);
  await addLog({ fruitId: c.id, servings: 2, form: 'fresh', eatenDay: TODAY }, NOW);
  await setAvoid('kiwi', true);
});

describe('backup', () => {
  it('round-trips everything through JSON (replace)', async () => {
    const backup = await createBackup(NOW);
    const text = JSON.stringify(backup);
    const before = (await db.logs.toArray()).sort((a, b) => a.id.localeCompare(b.id));
    await resetAll();
    expect(await db.logs.count()).toBe(0);

    const parsed = parseBackup(text);
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    await applyImport(parsed.backup, 'replace');
    const after = (await db.logs.toArray()).sort((a, b) => a.id.localeCompare(b.id));
    expect(after).toEqual(before);
    expect((await db.profile.get('me'))?.avoid).toEqual(['kiwi']);
    expect(await db.customFruits.count()).toBe(1);
  });

  it('merge adds only entries this device does not have', async () => {
    const backup = await createBackup(NOW);
    await addLog({ fruitId: 'pear', servings: 1, form: 'fresh', eatenDay: TODAY }, NOW);
    const preview = await previewImport(backup);
    expect(preview.newLogs).toBe(0);
    await applyImport(backup, 'merge');
    expect(await db.logs.count()).toBe(backup.logs.length + 1);
  });

  it('previews counts before importing on a fresh device', async () => {
    const backup = await createBackup(NOW);
    await resetAll();
    const p = await previewImport(backup);
    expect(p).toMatchObject({ logs: 2, newLogs: 4, fruits: 4, nickname: 'Zed' });
  });

  it('rejects files that are not backups, are damaged, or come from a newer version', () => {
    expect(parseBackup('not json')).toMatchObject({ ok: false });
    expect(parseBackup('{"hello":1}')).toMatchObject({ ok: false, error: expect.stringContaining('isn’t a Fruits Atlas backup') });
    expect(parseBackup('{"app":"fruits-atlas","version":99}')).toMatchObject({ ok: false, error: expect.stringContaining('newer version') });
    expect(parseBackup('{"app":"fruits-atlas","version":2,"logs":"nope"}')).toMatchObject({ ok: false, error: expect.stringContaining('damaged') });
  });
});
