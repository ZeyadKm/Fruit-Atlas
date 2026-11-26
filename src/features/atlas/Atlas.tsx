import { useMemo } from 'react';
import { useSearchParams } from 'react-router';
import { CATALOG, CATALOG_SIZE } from '../../catalog';
import { COLOR_LABELS, REGION_LABELS } from '../../catalog/types';
import { discoveredIds } from '../../state/derive';
import { useLogs } from '../../state/hooks';
import { useLogSheet } from '../../state/ui';
import { FruitCard } from '../../ui/FruitCard';
import { toast } from '../../ui/toast';

const VIEWS = [
  { v: 'all', label: 'All' },
  { v: 'discovered', label: 'Collected' },
  { v: 'undiscovered', label: 'To discover' },
] as const;
type View = (typeof VIEWS)[number]['v'];

export function Atlas() {
  const logs = useLogs();
  const openNew = useLogSheet((s) => s.openNew);
  const [params, setParams] = useSearchParams();
  const view = (VIEWS.some((x) => x.v === params.get('show')) ? params.get('show') : 'all') as View;

  const discovered = useMemo(() => discoveredIds(logs ?? []), [logs]);
  const fruits = useMemo(() => {
    const list = [...CATALOG].sort((a, b) => Number(discovered.has(b.id)) - Number(discovered.has(a.id)) || a.popularity - b.popularity);
    if (view === 'discovered') return list.filter((f) => discovered.has(f.id));
    if (view === 'undiscovered') return list.filter((f) => !discovered.has(f.id));
    return list;
  }, [discovered, view]);

  if (!logs) return null;
  const pct = Math.round((discovered.size / CATALOG_SIZE) * 100);

  return (
    <div>
      <header className="pt-2">
        <h1 className="font-display text-3xl font-semibold">Your Atlas</h1>
        <p className="mt-1 text-ink-2">
          <span className="font-semibold text-ink">{discovered.size}</span> of {CATALOG_SIZE} discovered ({pct}%)
        </p>
        <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-surface-2" role="progressbar" aria-valuemin={0} aria-valuemax={CATALOG_SIZE} aria-valuenow={discovered.size} aria-label="Atlas completion">
          <div className="h-full rounded-full bg-[linear-gradient(90deg,var(--leaf),var(--gold))]" style={{ width: `${Math.max(pct, 1.5)}%` }} />
        </div>
      </header>

      <div className="sticky top-0 z-10 -mx-4 mt-4 bg-bg/90 px-4 py-2 backdrop-blur" role="tablist" aria-label="Show">
        <div className="flex rounded-2xl bg-surface-2 p-1">
          {VIEWS.map((x) => (
            <button
              key={x.v}
              type="button"
              role="tab"
              aria-selected={view === x.v}
              onClick={() => setParams(x.v === 'all' ? {} : { show: x.v }, { replace: true })}
              className={`min-h-10 flex-1 rounded-xl text-sm font-bold transition-colors ${view === x.v ? 'bg-surface text-ink shadow-card' : 'text-ink-2'}`}
            >
              {x.label}
            </button>
          ))}
        </div>
      </div>

      {fruits.length === 0 ? (
        <p className="py-16 text-center text-ink-2">
          {view === 'discovered' ? 'Nothing collected yet. Log a fruit to add your first card.' : 'You’ve found them all. Incredible.'}
        </p>
      ) : (
        <ul className="mt-2 grid grid-cols-3 gap-2.5 pb-4 sm:grid-cols-4">
          {fruits.map((f) => {
            const has = discovered.has(f.id);
            return (
              <li key={f.id}>
                <FruitCard
                  fruit={f}
                  discovered={has}
                  onClick={
                    has
                      ? () => openNew(f.id)
                      : () =>
                          toast({
                            title: 'Still a mystery',
                            body: `A ${COLOR_LABELS[f.colorFamily].toLowerCase()} fruit from ${REGION_LABELS[f.region]}. Log it when you find it!`,
                            art: f.art,
                            silhouette: true,
                          })
                  }
                />
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
