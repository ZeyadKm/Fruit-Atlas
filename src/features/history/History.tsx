import { useMemo } from 'react';
import { FruitArt } from '../../art/FruitArt';
import { getFruit } from '../../catalog';
import { FORM_LABELS } from '../../db/db';
import { dayHeading } from '../../lib/day';
import { historyByDay } from '../../state/derive';
import { useLogs } from '../../state/hooks';
import { useLogSheet } from '../../state/ui';
import { formatServings } from '../log/LogSheet';

export function History() {
  const logs = useLogs();
  const openEdit = useLogSheet((s) => s.openEdit);
  const days = useMemo(() => historyByDay(logs ?? []), [logs]);
  if (!logs) return null;

  return (
    <div>
      <h1 className="pt-2 font-display text-3xl font-semibold">History</h1>
      <p className="mt-1 text-ink-2">Tap any entry to change or remove it.</p>
      {days.length === 0 ? (
        <p className="py-16 text-center text-ink-2">Your logged fruits will show up here.</p>
      ) : (
        <div className="mt-4 space-y-5 pb-4">
          {days.map(({ day, entries }) => {
            const total = entries.reduce((n, e) => n + e.servings, 0);
            return (
              <section key={day} aria-label={dayHeading(day)}>
                <div className="mb-1.5 flex items-baseline justify-between px-1">
                  <h2 className="font-display font-semibold">{dayHeading(day)}</h2>
                  <span className="text-sm text-ink-2">
                    {formatServings(total)} serving{total === 1 ? '' : 's'}
                  </span>
                </div>
                <ul className="overflow-hidden rounded-3xl border border-line bg-surface shadow-card">
                  {entries.map((l, i) => {
                    const f = getFruit(l.fruitId);
                    if (!f) return null;
                    return (
                      <li key={l.id} className={i ? 'border-t border-line' : ''}>
                        <button type="button" onClick={() => openEdit(l)} className="flex min-h-14 w-full items-center gap-3 px-3 py-2 text-left">
                          <span className="sr-only">Edit</span>
                          <div className="size-10 shrink-0">
                            <FruitArt art={f.art} />
                          </div>
                          <span className="min-w-0 flex-1 truncate font-semibold">{f.name}</span>
                          <span className="text-sm text-ink-2">
                            {formatServings(l.servings)} · {FORM_LABELS[l.form].toLowerCase()}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
