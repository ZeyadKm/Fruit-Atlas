import { CATALOG_SIZE, getFruit, isCatalogFruit } from '../catalog';
import { db, FORM_LABELS, type LogEntry } from '../db/db';
import { addLog, deleteLog, restoreLog, updateLog, type NewLog } from '../db/logs';
import { dayChipLabel } from '../lib/day';
import { haptic } from '../lib/haptics';
import { playSound } from '../lib/sound';
import { toast } from '../ui/toast';
import { celebrate } from './celebrations';
import { discoveredIds } from './derive';

export function formatServings(n: number): string {
  const whole = Math.floor(n);
  const half = n - whole >= 0.5;
  if (whole === 0) return half ? '½' : '0';
  return `${whole}${half ? '½' : ''}`;
}

const plural = (n: number) => (n === 1 ? '' : 's');

/** Log a fruit, then show the right feedback: a full reveal for a new catalog fruit, a toast otherwise. */
export async function logFruit(input: NewLog): Promise<void> {
  const before = await db.logs.toArray();
  const wasDiscovered = discoveredIds(before).has(input.fruitId);
  await addLog(input);
  const fruit = getFruit(input.fruitId);
  if (!fruit) return;

  if (isCatalogFruit(input.fruitId) && !wasDiscovered) {
    celebrate([{ kind: 'discovery', fruitId: input.fruitId, n: discoveredIds(before).size + 1 }]);
    return;
  }
  haptic(12);
  playSound('add');
  toast({
    title: `${fruit.name} logged`,
    body: `${formatServings(input.servings)} serving${plural(input.servings)} · ${FORM_LABELS[input.form].toLowerCase()} · ${dayChipLabel(input.eatenDay).toLowerCase()}`,
    art: fruit.art,
  });
}

export async function saveLogEdit(entry: LogEntry, patch: Partial<Pick<LogEntry, 'servings' | 'form' | 'eatenDay' | 'rating' | 'note'>>): Promise<boolean> {
  await updateLog(entry.id, patch);
  const fruit = getFruit(entry.fruitId);
  toast({ title: 'Saved', body: fruit ? `${fruit.name} · ${formatServings(patch.servings ?? entry.servings)} serving${plural(patch.servings ?? entry.servings)}` : undefined, art: fruit?.art });
  return true;
}

export async function removeLog(entry: LogEntry): Promise<boolean> {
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

export { CATALOG_SIZE };
