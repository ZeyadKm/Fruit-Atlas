import { db } from '../db/db';
import { createSync, useSync, type RemoteDb, type SyncHandle } from './cloud';

let handle: SyncHandle | null = null;

/**
 * Start syncing with the viewer's private cloud copy (claude.ai Artifact build only).
 * Signed-out viewers, public-link visitors and views without the db capability simply
 * keep the on-device Atlas: sync stays "off" and nothing else changes.
 */
export async function startCloudSync(): Promise<void> {
  if (handle) return;
  useSync.setState({ status: 'connecting' }, true);
  const claude = (window as unknown as { claude?: { use?: (name: string) => Promise<unknown> } }).claude;
  const giveUp = setTimeout(() => {
    if (useSync.getState().status === 'connecting') useSync.setState({ status: 'waiting', message: 'Can’t reach your synced copy yet. Your Atlas works on this device in the meantime.' }, true);
  }, 8000);
  try {
    if (!claude?.use) throw new Error('no runtime');
    const [remote, user] = (await Promise.all([claude.use('db'), claude.use('user')])) as [RemoteDb | null, { id(): Promise<string | null> } | null];
    const uid = remote && user ? await user.id() : null;
    if (!remote || !uid) {
      clearTimeout(giveUp);
      useSync.setState({ status: 'off', message: 'Sign in to claude.ai to keep your Atlas in sync across devices.' }, true);
      return;
    }
    handle = createSync(db, remote, uid);
    void handle.ready.then(() => clearTimeout(giveUp));
  } catch {
    clearTimeout(giveUp);
    useSync.setState({ status: 'off', message: 'Sync isn’t available here. Your Atlas is saved on this device.' }, true);
  }
}
