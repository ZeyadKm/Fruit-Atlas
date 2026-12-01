import { getFruit } from '../catalog';
import { db, FORM_LABELS, type LogEntry } from '../db/db';
import { addLog, deleteLog, deleteLogs, restoreLog, updateLog, type NewLog } from '../db/logs';
import { diffStates, revocations, TIER_LABELS, type CelebrationEvent, type TierRef } from '../engine';
import { dayChipLabel } from '../lib/day';
import { haptic } from '../lib/haptics';
import { playSound } from '../lib/sound';
import { isIOS, useInstall } from '../pwa/install';
import { confirm } from '../ui/confirm';
import { toast } from '../ui/toast';
import { celebrate, useCelebrations, type Celebration } from './celebrations';
import { snapshotGame } from './game';
import { updateSettings } from './hooks';

export function formatServings(n: number): string {
  const whole = Math.floor(n);
  const half = n - whole >= 0.5;
  if (whole === 0) return half ? '½' : '0';
  return `${whole}${half ? '½' : ''}`;
}

const plural = (n: number) => (n === 1 ? '' : 's');

/** Show a tip after the log toast (5s) has gone. */
const later = (fn: () => void) => setTimeout(fn, 5400);

/**
 * Turn engine events into feedback. Big moments (a discovery, a new rank, gold and secret
 * badges) play full screen; a level reached by a discovery rides on that reveal instead of
 * taking its own screen. Everything else becomes a short note on the single log toast,
 * so logging never stacks toasts over Quick log.
 */
function present(events: CelebrationEvent[], logXp?: { discovery: number }, undoIds?: string[]): { layer: Celebration[]; notes: string[] } {
  const layer: Celebration[] = [];
  const notes: string[] = [];
  const smallBadges: { name: string; tier: string }[] = [];
  const bigBadges: { id: string; tier: string; name: string }[] = [];
  let level: Extract<CelebrationEvent, { kind: 'level' }> | undefined;
  const discoveries = events.filter((x) => x.kind === 'discovery').length;
  for (const e of events) {
    switch (e.kind) {
      case 'discovery':
        layer.push({ kind: 'discovery', fruitId: e.fruitId, n: e.n, xp: discoveries === 1 ? logXp?.discovery : undefined, ...(undoIds ? { undoIds } : {}) });
        break;
      case 'level':
        level = e;
        break;
      case 'achievement':
        if (e.tier === 'gold' || e.tier === 'secret') bigBadges.push({ id: e.id, tier: e.tier, name: e.name });
        else smallBadges.push({ name: e.name, tier: TIER_LABELS[e.tier] });
        break;
      case 'goal':
        notes.push(`Daily goal reached: ${formatServings(e.servings)} of ${e.goal}`);
        haptic([15, 30, 15]);
        break;
      case 'streak':
        notes.push(`${e.days}-day streak`);
        break;
    }
  }
  if (level) {
    const reveal = layer.find((c): c is Extract<Celebration, { kind: 'discovery' }> => c.kind === 'discovery');
    if (reveal && !level.rankChanged) reveal.levelUp = level.level;
    else layer.push({ kind: 'level', level: level.level, ...(level.rankChanged ? { rank: level.rank, rankEmoji: level.rankEmoji } : {}) });
  }
  if (bigBadges.length) layer.push({ kind: 'achievement', ids: bigBadges, big: true });
  if (smallBadges.length) notes.unshift(smallBadges.length === 1 ? `Badge: ${smallBadges[0]!.name} (${smallBadges[0]!.tier})` : `${smallBadges.length} new badges`);
  return { layer, notes };
}

/** "+10 for the serving · +40 variety bonus": what the XP was for, in plain words. */
function xpLine(x: { base: number; discovery: number; variety: number }): string {
  const parts = [x.base && `+${x.base} for the serving`, x.discovery && `+${x.discovery} new fruit`, x.variety && `+${x.variety} variety bonus`].filter(Boolean);
  return parts.join(' · ');
}

/** Log a fruit, then celebrate whatever it unlocked. */
/** Remove entries that were just logged (undo). No badge warning: it puts things back exactly as before. */
export async function undoLogs(ids: string[]): Promise<void> {
  await deleteLogs(ids);
  useCelebrations.getState().clear();
  toast({ title: ids.length === 1 ? 'Log undone' : `${ids.length} logs undone`, duration: 2500 });
}

/** Log a fruit, then celebrate whatever it unlocked. */
export async function logFruit(input: NewLog): Promise<void> {
  return logFruits([input]);
}

/** Log one or more fruits in one go, with one round of feedback and one Undo. */
export async function logFruits(inputs: NewLog[]): Promise<void> {
  if (!inputs.length) return;
  // Save first, so nothing is lost if the app closes right after tapping Add;
  // the "before" state is the saved list without the new entries.
  const entries: LogEntry[] = [];
  for (const input of inputs) entries.push((await addLog(input)).entry);
  const ids = entries.map((e) => e.id);
  const fresh = new Set(ids);
  const after = await snapshotGame();
  const before = await snapshotGame(after.logs.filter((l) => !fresh.has(l.id)));
  const settings = await db.settings.get('app');
  const zero = { base: 0, discovery: 0, variety: 0, achievement: 0, total: 0 };
  const xp = entries.reduce(
    (acc, e) => {
      const x = after.state.xp.perLog[e.id] ?? zero;
      return { base: acc.base + x.base, discovery: acc.discovery + x.discovery, variety: acc.variety + x.variety, achievement: 0, total: acc.total + x.total };
    },
    { ...zero },
  );
  const events = diffStates(before.state, after.state);
  const { layer, notes } = present(events, xp, ids);
  const undo = { label: 'Undo', run: () => void undoLogs(ids) };

  const single = inputs.length === 1 ? inputs[0]! : undefined;
  const fruit = single ? getFruit(single.fruitId) : undefined;
  const title = single
    ? `${fruit?.name ?? 'Fruit'} logged${xp.total ? ` · +${xp.total} XP` : ''}`
    : `${inputs.length} fruits logged${xp.total ? ` · +${xp.total} XP` : ''}`;
  const plainBody = single
    ? xp.total
      ? xpLine(xp)
      : `${formatServings(single.servings)} serving${plural(single.servings)} · ${FORM_LABELS[single.form].toLowerCase()} · ${dayChipLabel(single.eatenDay).toLowerCase()}${fruit?.custom ? '' : ' · a different fruit earns more XP'}`
    : inputs.map((i) => getFruit(i.fruitId)?.name ?? 'Fruit').join(', ');
  const logToast = {
    title,
    // Notes (a badge, the goal, a streak) lead; the XP breakdown follows.
    body: [...notes, plainBody].filter(Boolean).join(' · '),
    art: (fruit ?? getFruit(inputs[0]!.fruitId))?.art,
    tone: notes.length ? ('discovery' as const) : ('default' as const),
    duration: 5000,
    action: undo,
  };

  if (layer.length) {
    // The reveal plays first; the toast (with Undo) follows once every celebration is done.
    celebrate(layer, logToast);
  } else {
    haptic(12);
    playSound('add');
    toast(logToast);
  }

  // After the very first real log, invite the user to install (once).
  const firstRealLog = !before.logs.some((l) => l.source === 'log' && l.servings > 0);
  const install = useInstall.getState();
  if (firstRealLog && !install.installed && !settings?.seenTips?.includes('install')) {
    await updateSettings({ seenTips: [...(settings?.seenTips ?? []), 'install'] });
    // Wait for the log toast to go, so this tip never replaces its Undo.
    if (install.deferred) {
      later(() => toast({ title: 'Keep your Atlas one tap away', body: 'Install Fruits Atlas on your home screen. It works offline.', duration: 9000, action: { label: 'Install', run: () => void install.install() } }));
    } else if (isIOS()) {
      later(() => toast({ title: 'Keep your Atlas one tap away', body: 'In Safari, tap Share, then “Add to Home Screen”.', duration: 9000 }));
    }
  }

  // One-time, kind tip about juice (no shaming): whole fruit keeps the fiber.
  if (inputs.some((i) => i.form === 'juice') && !settings?.seenTips?.includes('juice')) {
    const latest = await db.settings.get('app');
    await updateSettings({ seenTips: [...(latest?.seenTips ?? []), 'juice'] });
    later(() => toast({ title: 'Juice still counts!', body: 'Whole fruit keeps the fiber, so it earns a bit more XP.', duration: 6000 }));
  }
}

function describeLoss(lost: TierRef[]): string {
  const names = lost.map((t) => (t.tier === 'secret' ? t.name : `${t.name} (${TIER_LABELS[t.tier]})`));
  return names.length === 1 ? `This will remove the “${names[0]}” badge.` : `This will remove ${names.length} badges: ${names.join(', ')}.`;
}

/** Ask before a change takes away badges (ACHV-06). Returns false if the user backs out. */
async function guardRevocations(nextLogs: LogEntry[]): Promise<boolean> {
  const before = await snapshotGame();
  const after = await snapshotGame(nextLogs);
  const lost = revocations(before.state, after.state);
  if (!lost.length) return true;
  return confirm({ title: 'Remove a badge?', body: `${describeLoss(lost)} Continue?`, confirmLabel: 'Yes, change it', cancelLabel: 'Keep it as it was' });
}

export async function saveLogEdit(entry: LogEntry, patch: Partial<Pick<LogEntry, 'servings' | 'form' | 'eatenDay' | 'rating' | 'note'>>): Promise<boolean> {
  const logs = await db.logs.toArray();
  const next = logs.map((l) => (l.id === entry.id ? { ...l, ...patch } : l));
  if (!(await guardRevocations(next))) return false;
  await updateLog(entry.id, patch);
  const fruit = getFruit(entry.fruitId);
  toast({ title: 'Saved', body: fruit ? `${fruit.name} · ${formatServings(patch.servings ?? entry.servings)} serving${plural(patch.servings ?? entry.servings)}` : undefined, art: fruit?.art });
  return true;
}

export async function removeLog(entry: LogEntry): Promise<boolean> {
  const logs = await db.logs.toArray();
  if (!(await guardRevocations(logs.filter((l) => l.id !== entry.id)))) return false;
  const removed = await deleteLog(entry.id);
  const fruit = getFruit(entry.fruitId);
  if (removed) {
    toast({
      title: `${fruit?.name ?? 'Entry'} removed`,
      art: fruit?.art,
      duration: 5000,
      action: { label: 'Undo', run: () => void restoreLog(removed) },
    });
  }
  return true;
}
