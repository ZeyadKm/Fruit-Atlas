import { getFruit } from '../catalog';
import { db, FORM_LABELS, type LogEntry } from '../db/db';
import { addLog, deleteLog, deleteLogs, restoreLog, updateLog, type NewLog } from '../db/logs';
import { diffStates, revocations, TIER_LABELS, type CelebrationEvent, type GameState, type TierRef } from '../engine';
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

/**
 * Turn engine events into feedback. Big moments (discovery, level-up, gold/secret badges)
 * play full screen one after another; smaller ones become toasts so logging stays quick.
 */
function present(events: CelebrationEvent[], after: GameState, logXp?: { base: number; discovery: number; variety: number; total: number }, undoIds?: string[]) {
  const layer: Celebration[] = [];
  const smallBadges: { name: string; tier: string }[] = [];
  const bigBadges: { id: string; tier: string; name: string }[] = [];
  for (const e of events) {
    switch (e.kind) {
      case 'discovery':
        layer.push({ kind: 'discovery', fruitId: e.fruitId, n: e.n, xp: events.filter((x) => x.kind === 'discovery').length === 1 ? logXp?.discovery : undefined, ...(undoIds ? { undoIds } : {}) });
        break;
      case 'level':
        layer.push({ kind: 'level', level: e.level, ...(e.rankChanged ? { rank: e.rank, rankEmoji: e.rankEmoji } : {}) });
        break;
      case 'achievement':
        if (e.tier === 'gold' || e.tier === 'secret') bigBadges.push({ id: e.id, tier: e.tier, name: e.name });
        else smallBadges.push({ name: e.name, tier: TIER_LABELS[e.tier] });
        break;
      case 'goal':
        toast({ title: 'Daily goal reached! 🎯', body: `${formatServings(e.servings)} of ${e.goal} servings today. Lovely.`, tone: 'discovery' });
        haptic([15, 30, 15]);
        break;
      case 'streak':
        toast({ title: `🔥 ${e.days}-day streak!`, body: 'You’ve logged fruit every day. Keep it going.', tone: 'discovery' });
        break;
    }
  }
  if (bigBadges.length) layer.push({ kind: 'achievement', ids: bigBadges, big: true });
  if (smallBadges.length) {
    toast({
      title: smallBadges.length === 1 ? `Badge unlocked: ${smallBadges[0]!.name}` : `${smallBadges.length} badges unlocked!`,
      body: smallBadges.map((b) => `${b.name} (${b.tier})`).join(' · '),
      tone: 'discovery',
      duration: 4500,
    });
  }
  if (layer.length) celebrate(layer);
  void after;
}

function xpLine(x: { base: number; discovery: number; variety: number; total: number }): string {
  const parts = [x.base && `+${x.base} base`, x.discovery && `+${x.discovery} discovery`, x.variety && `+${x.variety} variety`].filter(Boolean);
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
  const discovered = events.some((e) => e.kind === 'discovery');
  const undo = { label: 'Undo', run: () => void undoLogs(ids) };

  if (!discovered) {
    haptic(12);
    playSound('add');
    if (inputs.length === 1) {
      const input = inputs[0]!;
      const fruit = getFruit(input.fruitId);
      toast({
        title: `${fruit?.name ?? 'Fruit'} logged${xp.total ? ` · +${xp.total} XP` : ''}`,
        body: xp.total
          ? xpLine(xp)
          : `${formatServings(input.servings)} serving${plural(input.servings)} · ${FORM_LABELS[input.form].toLowerCase()} · ${dayChipLabel(input.eatenDay).toLowerCase()}${fruit?.custom ? '' : ' · try a different fruit for more XP'}`,
        art: fruit?.art,
        duration: 5000,
        action: undo,
      });
    } else {
      toast({
        title: `${inputs.length} fruits logged${xp.total ? ` · +${xp.total} XP` : ''}`,
        body: inputs.map((i) => getFruit(i.fruitId)?.name ?? 'Fruit').join(', '),
        art: getFruit(inputs[0]!.fruitId)?.art,
        duration: 5000,
        action: undo,
      });
    }
  }
  present(events, after.state, xp, ids);

  // After the very first real log, invite the user to install (once).
  const firstRealLog = !before.logs.some((l) => l.source === 'log' && l.servings > 0);
  const install = useInstall.getState();
  if (firstRealLog && !install.installed && !settings?.seenTips?.includes('install')) {
    await updateSettings({ seenTips: [...(settings?.seenTips ?? []), 'install'] });
    if (install.deferred) {
      toast({ title: 'Keep your Atlas one tap away', body: 'Install Fruits Atlas on your home screen. It works offline.', duration: 9000, action: { label: 'Install', run: () => void install.install() } });
    } else if (isIOS()) {
      toast({ title: 'Keep your Atlas one tap away', body: 'In Safari, tap Share, then “Add to Home Screen”.', duration: 9000 });
    }
  }

  // One-time, kind tip about juice (no shaming): whole fruit keeps the fiber.
  if (inputs.some((i) => i.form === 'juice') && !settings?.seenTips?.includes('juice')) {
    const latest = await db.settings.get('app');
    await updateSettings({ seenTips: [...(latest?.seenTips ?? []), 'juice'] });
    toast({ title: 'Juice still counts! 🧃', body: 'Whole fruit keeps the fiber, so it earns a bit more XP.', duration: 6000 });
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
