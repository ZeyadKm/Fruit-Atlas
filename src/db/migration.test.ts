import Dexie from 'dexie';
import { describe, expect, it } from 'vitest';
import { AtlasDB, DEFAULT_SETTINGS } from './db';

/** Open a database at the version-3 schema (before dark mode stopped being the default). */
async function seedV3(name: string, theme: string) {
  const old = new Dexie(name);
  old.version(3).stores({ logs: 'id, fruitId, eatenDay, [fruitId+eatenDay], source, createdAt', profile: 'id', settings: 'id', customFruits: 'id, name', tombstones: 'id, month' });
  await old.open();
  await old.table('settings').put({ ...DEFAULT_SETTINGS, theme });
  old.close();
}

describe('settings migration', () => {
  it('new installs are light by default', () => {
    expect(DEFAULT_SETTINGS.theme).toBe('light');
  });

  it('moves installs on the old Auto default to Light', async () => {
    await seedV3('mig-auto', 'system');
    const db = new AtlasDB('mig-auto');
    expect((await db.settings.get('app'))?.theme).toBe('light');
    db.close();
  });

  it('keeps a theme someone chose', async () => {
    await seedV3('mig-dark', 'dark');
    const db = new AtlasDB('mig-dark');
    expect((await db.settings.get('app'))?.theme).toBe('dark');
    db.close();
  });
});
