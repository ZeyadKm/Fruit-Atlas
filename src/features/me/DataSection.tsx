import { useRef, useState } from 'react';
import type { Backup, ImportPreview } from '../../db/backup';

const backupModule = () => import('../../db/backup');
import { deriveGameState } from '../../engine';
import { buildInput } from '../../state/game';
import { Sheet } from '../../ui/Sheet';
import { toast } from '../../ui/toast';
import { artifactDownloads } from '../../lib/target';
import { useNavigate } from 'react-router';
import { useSync } from '../../sync/cloud';

async function exportData() {
  const { backupFileName, createBackup } = await backupModule();
  const backup = await createBackup();
  const name = backupFileName();
  const json = JSON.stringify(backup, null, 1);
  // Inside a claude.ai Artifact, files are handed over through the viewer's downloads capability.
  const downloads = await artifactDownloads();
  if (downloads) {
    try {
      await downloads.save({ filename: name, data: json });
      toast({ title: 'Backup saved', body: name });
    } catch (e) {
      const code = (e as { code?: string }).code;
      if (code !== 'declined') toast({ title: 'Couldn’t save the backup', body: 'Saving files isn’t available here. Try opening the app in a browser on a computer.', duration: 6000 });
    }
    return;
  }
  const blob = new Blob([json], { type: 'application/json' });
  const file = new File([blob], name, { type: 'application/json' });
  try {
    if (navigator.canShare?.({ files: [file] })) {
      await navigator.share({ files: [file], title: 'Fruits Atlas backup' });
      return;
    }
  } catch (e) {
    if ((e as Error).name === 'AbortError') return;
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
  toast({ title: 'Backup saved', body: name });
}

export function DataSection() {
  const fileRef = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<{ backup: Backup; preview: ImportPreview } | null>(null);
  const [resetOpen, setResetOpen] = useState(false);

  async function onFile(f: File | undefined) {
    if (!f) return;
    const { parseBackup, previewImport } = await backupModule();
    const parsed = parseBackup(await f.text());
    if (fileRef.current) fileRef.current.value = '';
    if (!parsed.ok) {
      toast({ title: 'Couldn’t import', body: parsed.error, duration: 6000 });
      return;
    }
    const preview = await previewImport(parsed.backup);
    try {
      const b = parsed.backup;
      preview.level = deriveGameState(buildInput(b.logs, b.profile, b.customFruits)).level.level;
    } catch {
      /* preview without a level */
    }
    setPending({ backup: parsed.backup, preview });
  }

  async function confirm(mode: 'replace' | 'merge') {
    if (!pending) return;
    const { applyImport } = await backupModule();
    await applyImport(pending.backup, mode);
    setPending(null);
    toast({ title: 'Backup restored', body: mode === 'replace' ? 'Your Atlas now matches the backup.' : `${pending.preview.newLogs} fruit log${pending.preview.newLogs === 1 ? '' : 's'} added.` });
  }

  return (
    <>
      <button type="button" onClick={() => void exportData()} className="flex min-h-14 w-full items-center justify-between px-4 text-left">
        <span className="font-semibold">Export a backup</span>
        <span className="text-ink-2">JSON file</span>
      </button>
      <button type="button" onClick={() => fileRef.current?.click()} className="flex min-h-14 w-full items-center justify-between px-4 text-left">
        <span className="font-semibold">Restore from a backup</span>
        <span className="text-ink-2">Import</span>
      </button>
      <input ref={fileRef} type="file" accept="application/json,.json" className="sr-only" aria-label="Backup file" onChange={(e) => void onFile(e.target.files?.[0])} />
      <button type="button" onClick={() => setResetOpen(true)} className="flex min-h-14 w-full items-center justify-between px-4 text-left">
        <span className="font-semibold">Start over</span>
        <span className="text-ink-2">Erase this device</span>
      </button>

      <Sheet open={!!pending} onClose={() => setPending(null)} label="Restore backup">
        {pending && (
          <div className="px-4 pt-3 pb-2">
            <h2 className="font-display text-xl font-semibold">Restore this backup?</h2>
            <ul className="mt-3 space-y-1 rounded-2xl bg-surface-2 px-4 py-3 text-sm">
              {pending.preview.nickname && (
                <li>
                  Belongs to <b>{pending.preview.nickname}</b>
                  {pending.preview.level ? <> · Level {pending.preview.level}</> : null}
                </li>
              )}
              <li>
                <b>{pending.preview.logs}</b> fruit logs, <b>{pending.preview.fruits}</b> different fruits
              </li>
              <li>Saved {new Date(pending.preview.exportedAt).toLocaleDateString()}</li>
              <li>{pending.preview.newLogs} of them aren’t on this device yet</li>
            </ul>
            <div className="mt-4 space-y-2">
              <button type="button" onClick={() => void confirm('merge')} className="min-h-14 w-full rounded-2xl bg-primary font-display text-lg font-semibold text-primary-ink">
                Merge with this device
              </button>
              <button type="button" onClick={() => void confirm('replace')} className="min-h-12 w-full rounded-2xl border-2 border-line font-display font-semibold">
                Replace everything on this device
              </button>
              <button type="button" onClick={() => setPending(null)} className="min-h-11 w-full text-sm font-semibold text-ink-2">
                Cancel
              </button>
            </div>
          </div>
        )}
      </Sheet>

      <Sheet open={resetOpen} onClose={() => setResetOpen(false)} label="Start over">
        <ResetConfirm onCancel={() => setResetOpen(false)} />
      </Sheet>
    </>
  );
}

function ResetConfirm({ onCancel }: { onCancel: () => void }) {
  const navigate = useNavigate();
  const synced = useSync((s) => s.status === 'synced' || s.status === 'syncing');
  const [typed, setTyped] = useState('');
  const ready = typed.trim().toUpperCase() === 'RESET';
  return (
    <div className="px-4 pt-3 pb-2">
      <h2 className="font-display text-xl font-semibold">{synced ? 'Erase everything, everywhere?' : 'Erase everything on this device?'}</h2>
      <p className="mt-1 text-ink-2">
        Your logs, Atlas, badges and settings will be deleted{synced ? ' on this device, in your synced copy and on your other signed-in devices' : ''}. This can’t be undone.
      </p>
      <button type="button" onClick={() => void exportData()} className="mt-4 min-h-12 w-full rounded-2xl border-2 border-line font-display font-semibold">
        Export a backup first
      </button>
      <label className="mt-4 block text-sm font-semibold">
        Type RESET to confirm
        <input value={typed} onChange={(e) => setTyped(e.target.value)} autoCapitalize="characters" className="mt-1 min-h-12 w-full rounded-2xl border border-line bg-bg px-4 outline-none focus:border-primary focus-visible:outline-none" />
      </label>
      <button
        type="button"
        disabled={!ready}
        onClick={async () => {
          const { resetAll } = await backupModule();
          await resetAll();
          onCancel();
          navigate('/onboarding', { replace: true });
        }}
        className="mt-3 min-h-14 w-full rounded-2xl bg-danger font-display text-lg font-semibold text-white disabled:opacity-40"
      >
        Erase everything
      </button>
      <button type="button" onClick={onCancel} className="mt-1 min-h-11 w-full text-sm font-semibold text-ink-2">
        Keep my Atlas
      </button>
    </div>
  );
}
