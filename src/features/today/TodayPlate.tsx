import { m } from 'motion/react';
import { FruitArt } from '../../art/FruitArt';
import { getFruit } from '../../catalog';
import type { LogEntry } from '../../db/db';
import { formatServings } from '../../state/actions';
import { CheckIcon, PlusIcon } from '../../ui/icons';

export interface PlateSlot {
  fruitId?: string;
  /** 0 = empty, 0.5 = half a serving, 1 = full. */
  fill: 0 | 0.5 | 1;
}

/**
 * Lay today's servings onto a plate with one slot per serving of the daily goal,
 * in the order they were eaten, half a serving at a time.
 */
export function plateSlots(todays: Pick<LogEntry, 'fruitId' | 'servings' | 'eatenAt'>[], goal: number): { slots: PlateSlot[]; extra: number } {
  const halves: string[] = [];
  for (const l of [...todays].sort((a, b) => a.eatenAt.localeCompare(b.eatenAt))) {
    for (let i = 0; i < Math.round(l.servings * 2); i++) halves.push(l.fruitId);
  }
  const slots: PlateSlot[] = [];
  for (let i = 0; i < goal; i++) {
    const a = halves[i * 2];
    const b = halves[i * 2 + 1];
    slots.push(a ? { fruitId: a, fill: b ? 1 : 0.5 } : { fill: 0 });
  }
  return { slots, extra: Math.max(0, halves.length - goal * 2) / 2 };
}

const SLOT_SIZE = (goal: number) => (goal <= 3 ? 'size-[88px]' : goal === 4 ? 'size-[70px]' : goal === 5 ? 'size-[56px]' : 'size-[44px]');

interface Props {
  todays: LogEntry[];
  servings: number;
  goal: number;
  met: boolean;
  metDays: number;
  onAdd: () => void;
}

/** Today's goal as a plate: each serving fills a slot with the fruit you ate. */
export function TodayPlate({ todays, servings, goal, met, metDays, onAdd }: Props) {
  const { slots, extra } = plateSlots(todays, goal);
  const firstEmpty = slots.findIndex((s) => s.fill === 0);
  const size = SLOT_SIZE(goal);
  const left = Math.max(goal - servings, 0);
  const caption = met
    ? `Plate full! Goal reached today · ${metDays} full plate${metDays === 1 ? '' : 's'} so far`
    : servings > 0
      ? `${formatServings(left)} more to fill today’s plate${metDays ? ` · ${metDays} full plate${metDays === 1 ? '' : 's'} so far` : ''}`
      : metDays
        ? `Ready for your first fruit? · ${metDays} full plate${metDays === 1 ? '' : 's'} so far`
        : `Ready for your first fruit? Fill ${goal} slot${goal === 1 ? '' : 's'} today.`;

  return (
    <div>
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="font-display text-lg font-semibold">Today’s plate</h2>
        <span className={`text-sm font-bold ${met ? 'text-leaf' : 'text-ink-2'}`}>
          {met && <CheckIcon className="mr-1 inline size-3.5 align-[-2px]" />}
          {formatServings(servings)} of {goal} serving{goal === 1 ? '' : 's'}
        </span>
      </div>
      <div role="group" aria-label={`${formatServings(servings)} of ${goal} servings today${met ? ', goal reached' : ''}`} className="mt-3 flex flex-wrap items-center justify-center gap-2.5">
        {slots.map((s, i) => {
          if (s.fill === 0) {
            return i === firstEmpty ? (
              <button
                key={`empty-${i}`}
                type="button"
                onClick={onAdd}
                aria-label="Add a fruit to today’s plate"
                className={`${size} grid shrink-0 place-items-center rounded-full border-2 border-dashed border-[color:var(--silhouette-2)] text-primary active:scale-95`}
              >
                <PlusIcon className={goal <= 4 ? 'size-7' : 'size-5'} />
              </button>
            ) : (
              <span key={`empty-${i}`} aria-hidden className={`${size} shrink-0 rounded-full border-2 border-dashed border-line`} />
            );
          }
          const f = s.fruitId ? getFruit(s.fruitId) : undefined;
          return (
            <m.span
              key={`${i}-${s.fruitId}-${s.fill}`}
              aria-hidden
              initial={{ scale: 0.6, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 420, damping: 18, delay: i * 0.04 }}
              className={`${size} relative grid shrink-0 place-items-center rounded-full bg-surface-2 shadow-[inset_0_0_0_5px_var(--bg),inset_0_0_0_6px_var(--line)]`}
            >
              {f && (
                <span className="block w-[72%]">
                  <FruitArt art={f.art} />
                </span>
              )}
              {s.fill === 0.5 && <span className="absolute -right-0.5 -bottom-0.5 rounded-full border border-line bg-surface px-1.5 text-xs font-bold">½</span>}
            </m.span>
          );
        })}
        {extra > 0 && <span className="rounded-full bg-leaf-soft px-2.5 py-1 text-sm font-bold text-leaf">+{formatServings(extra)} extra</span>}
      </div>
      <p className="mt-3 text-center text-sm text-ink-2">{caption}</p>
    </div>
  );
}
