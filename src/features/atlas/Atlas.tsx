import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { CATALOG, customFruitList, seasonsFor, type FruitData } from '../../catalog';
import { searchFruits } from '../../catalog/search';
import {
  COLOR_FAMILIES,
  COLOR_LABELS,
  GROUPS,
  GROUP_LABELS,
  RARITIES,
  RARITY_LABELS,
  REGIONS,
  REGION_LABELS,
  SEASONS,
} from '../../catalog/types';
import type { Hemisphere } from '../../db/db';
import { customIdsLogged, discoveredIds, discoveriesNewestFirst } from '../../state/derive';
import { updateSettings, useLogs, useProfile, useSettings } from '../../state/hooks';
import { FruitCard } from '../../ui/FruitCard';
import { SearchIcon } from '../../ui/icons';
import { Sheet } from '../../ui/Sheet';

type Status = 'all' | 'discovered' | 'undiscovered';
type Sort = 'popular' | 'az' | 'rarity' | 'recent' | 'most';

interface Filters {
  color: string[];
  group: string[];
  region: string[];
  season: string[];
  rarity: string[];
  sort: Sort;
}

const EMPTY: Filters = { color: [], group: [], region: [], season: [], rarity: [], sort: 'popular' };

const SEASON_LABELS: Record<string, string> = { spring: 'Spring', summer: 'Summer', autumn: 'Autumn', winter: 'Winter', 'year-round': 'Year-round' };
const SORT_LABELS: Record<Sort, string> = { popular: 'Most common first', az: 'A–Z', rarity: 'Rarest first', recent: 'Recently discovered', most: 'Most eaten' };

type Axis = Exclude<keyof Filters, 'sort'>;
const AXES: { key: Axis; title: string; values: readonly string[]; label: (v: string) => string }[] = [
  { key: 'group', title: 'Family', values: GROUPS, label: (v) => GROUP_LABELS[v as keyof typeof GROUP_LABELS] },
  { key: 'color', title: 'Colour', values: COLOR_FAMILIES, label: (v) => COLOR_LABELS[v as keyof typeof COLOR_LABELS] },
  { key: 'region', title: 'Comes from', values: REGIONS, label: (v) => REGION_LABELS[v as keyof typeof REGION_LABELS] },
  { key: 'season', title: 'In season', values: SEASONS, label: (v) => SEASON_LABELS[v] ?? v },
  { key: 'rarity', title: 'Rarity', values: RARITIES, label: (v) => RARITY_LABELS[v as keyof typeof RARITY_LABELS] },
];

function axisValues(f: FruitData, axis: Axis, hemisphere: Hemisphere): string[] {
  switch (axis) {
    case 'color':
      return [f.colorFamily];
    case 'group':
      return [f.group];
    case 'region':
      return [f.region];
    case 'rarity':
      return [f.rarity];
    case 'season':
      return seasonsFor(f, hemisphere);
  }
}

function parseFilters(raw?: string): Filters {
  try {
    return raw ? { ...EMPTY, ...(JSON.parse(raw) as Partial<Filters>) } : EMPTY;
  } catch {
    return EMPTY;
  }
}

export function Atlas() {
  const logs = useLogs();
  const profile = useProfile();
  const settings = useSettings();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const status = (['discovered', 'undiscovered'].includes(params.get('show') ?? '') ? params.get('show') : 'all') as Status;
  const [filters, setFilters] = useState<Filters>(() => parseFilters(settings.atlasFilters));
  const [q, setQ] = useState('');
  const [sheet, setSheet] = useState(false);

  // Saved filters load asynchronously from IndexedDB.
  const savedRaw = settings.atlasFilters;
  useEffect(() => setFilters(parseFilters(savedRaw)), [savedRaw]);
  const save = (f: Filters) => {
    setFilters(f);
    void updateSettings({ atlasFilters: JSON.stringify(f) });
  };

  const hemisphere = profile?.hemisphere ?? 'north';
  const avoid = useMemo(() => new Set(profile?.avoid ?? []), [profile]);
  const discovered = useMemo(() => discoveredIds(logs ?? []), [logs]);
  const order = useMemo(() => {
    const m = new Map<string, number>();
    discoveriesNewestFirst(logs ?? []).forEach((d, i) => m.set(d.fruitId, i));
    return m;
  }, [logs]);
  const servings = useMemo(() => {
    const m = new Map<string, number>();
    for (const l of logs ?? []) if (l.source === 'log') m.set(l.fruitId, (m.get(l.fruitId) ?? 0) + l.servings);
    return m;
  }, [logs]);

  const counted = CATALOG.filter((f) => !avoid.has(f.id));
  const total = counted.length;
  const found = counted.filter((f) => discovered.has(f.id)).length;
  const pct = total ? Math.round((found / total) * 100) : 0;

  const searchHits = useMemo(() => (q.trim() ? new Set(searchFruits(q, 200).map((f) => f.id)) : null), [q]);

  const fruits = useMemo(() => {
    let list = CATALOG.filter((f) => {
      if (searchHits && !searchHits.has(f.id)) return false;
      if (status === 'discovered' && !discovered.has(f.id)) return false;
      if (status === 'undiscovered' && discovered.has(f.id)) return false;
      for (const a of AXES) {
        const sel = filters[a.key];
        if (sel.length && !axisValues(f, a.key, hemisphere).some((v) => sel.includes(v))) return false;
      }
      return true;
    });
    const rank = (f: FruitData) => RARITIES.indexOf(f.rarity);
    const byDisc = (a: FruitData, b: FruitData) => Number(discovered.has(b.id)) - Number(discovered.has(a.id));
    switch (filters.sort) {
      case 'az':
        list = [...list].sort((a, b) => a.name.localeCompare(b.name));
        break;
      case 'rarity':
        list = [...list].sort((a, b) => rank(b) - rank(a) || a.popularity - b.popularity);
        break;
      case 'recent':
        list = [...list].sort((a, b) => (order.get(a.id) ?? 1e9) - (order.get(b.id) ?? 1e9) || a.popularity - b.popularity);
        break;
      case 'most':
        list = [...list].sort((a, b) => (servings.get(b.id) ?? 0) - (servings.get(a.id) ?? 0) || byDisc(a, b) || a.popularity - b.popularity);
        break;
      default:
        list = [...list].sort((a, b) => byDisc(a, b) || a.popularity - b.popularity);
    }
    // Avoided fruits sink to the end.
    return [...list.filter((f) => !avoid.has(f.id)), ...list.filter((f) => avoid.has(f.id))];
  }, [searchHits, status, filters, hemisphere, discovered, order, servings, avoid]);

  const customs = useMemo(() => {
    const logged = customIdsLogged(logs ?? []);
    return customFruitList().filter((f) => logged.has(f.id) && (!searchHits || f.name.toLowerCase().includes(q.trim().toLowerCase())));
  }, [logs, searchHits, q]);

  if (!logs || !profile) return null;

  const active = AXES.flatMap((a) => filters[a.key].map((v) => ({ axis: a.key, v, label: a.label(v) })));
  const filtering = active.length > 0;
  const shownFound = fruits.filter((f) => discovered.has(f.id) && !avoid.has(f.id)).length;
  const shownTotal = fruits.filter((f) => !avoid.has(f.id)).length;

  return (
    <div>
      <header className="pt-2">
        <h1 className="font-display text-3xl font-semibold">Your Atlas</h1>
        <p className="mt-1 text-ink-2">
          <span className="font-semibold text-ink">{found}</span> of {total} discovered ({pct}%)
        </p>
        <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-surface-2" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={found} aria-label="Atlas completion">
          <div className="h-full rounded-full bg-[linear-gradient(90deg,var(--leaf),var(--gold))]" style={{ width: `${Math.max(pct, 1.5)}%` }} />
        </div>
      </header>

      <div className="sticky top-0 z-10 -mx-4 mt-3 space-y-2 bg-bg/92 px-4 py-2 backdrop-blur">
        <div className="flex gap-2">
          <label className="flex min-w-0 flex-1 items-center gap-2 rounded-2xl border border-line bg-surface px-3 focus-within:border-primary">
            <span className="text-ink-2">
              <SearchIcon />
            </span>
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search the Atlas"
              aria-label="Search the Atlas"
              className="min-h-11 w-full bg-transparent outline-none placeholder:text-ink-2 focus-visible:outline-none"
            />
          </label>
          <button
            type="button"
            onClick={() => setSheet(true)}
            className={`min-h-11 shrink-0 rounded-2xl border px-4 text-sm font-bold ${filtering || filters.sort !== 'popular' ? 'border-primary bg-primary-soft' : 'border-line bg-surface'}`}
          >
            Filter{filtering ? ` · ${active.length}` : ''}
          </button>
        </div>
        <div className="flex rounded-2xl bg-surface-2 p-1" role="tablist" aria-label="Show">
          {(['all', 'discovered', 'undiscovered'] as Status[]).map((s) => (
            <button
              key={s}
              type="button"
              role="tab"
              aria-selected={status === s}
              onClick={() => setParams(s === 'all' ? {} : { show: s }, { replace: true })}
              className={`min-h-10 flex-1 rounded-xl text-sm font-bold transition-colors ${status === s ? 'bg-surface text-ink shadow-card' : 'text-ink-2'}`}
            >
              {s === 'all' ? 'All' : s === 'discovered' ? 'Collected' : 'To discover'}
            </button>
          ))}
        </div>
        {filtering && (
          <div className="-mx-4 flex gap-1.5 overflow-x-auto px-4" aria-label="Active filters">
            {active.map((a) => (
              <button
                key={`${a.axis}-${a.v}`}
                type="button"
                onClick={() => save({ ...filters, [a.axis]: filters[a.axis].filter((x) => x !== a.v) })}
                className="min-h-9 shrink-0 rounded-full border border-primary bg-primary-soft px-3 text-sm font-semibold"
                aria-label={`Remove filter ${a.label}`}
              >
                {a.label} ✕
              </button>
            ))}
            <button type="button" onClick={() => save({ ...EMPTY, sort: filters.sort })} className="min-h-9 shrink-0 px-2 text-sm font-semibold text-ink-2">
              Clear all
            </button>
          </div>
        )}
      </div>

      {(filtering || searchHits) && (
        <p className="mt-2 text-sm text-ink-2" aria-live="polite">
          {shownFound} of {shownTotal} discovered in this view
        </p>
      )}

      {fruits.length === 0 && customs.length === 0 ? (
        <p className="py-16 text-center text-ink-2">
          {status === 'discovered' && !filtering && !searchHits ? 'Nothing collected yet. Log a fruit to add your first card.' : status === 'undiscovered' && !filtering && !searchHits ? 'You’ve found them all. Incredible.' : 'No fruits match. Try removing a filter.'}
        </p>
      ) : (
        (status === 'all' && !searchHits
          ? [
              { key: 'have', title: 'Collected', list: fruits.filter((f) => discovered.has(f.id)) },
              { key: 'todo', title: 'Still to discover', list: fruits.filter((f) => !discovered.has(f.id)) },
            ]
          : [{ key: 'one', title: '', list: fruits }]
        )
          .filter((g) => g.list.length > 0)
          .map((g) => (
            <section key={g.key}>
              {g.title && (
                <h2 className="mt-3 mb-2 text-xs font-bold tracking-wide text-ink-2 uppercase">
                  {g.title} · {g.list.filter((f) => !avoid.has(f.id)).length}
                </h2>
              )}
              <ul className={`${g.title ? '' : 'mt-2 '}grid grid-cols-3 gap-2.5 pb-4 sm:grid-cols-4`}>
                {g.list.map((f) => (
                  <li key={f.id} className={avoid.has(f.id) ? 'opacity-45' : ''}>
                    <FruitCard fruit={f} discovered={discovered.has(f.id)} named={!!searchHits} avoided={avoid.has(f.id)} onClick={() => navigate(`/atlas/${f.id}${searchHits ? '?seen=1' : ''}`)} />
                  </li>
                ))}
              </ul>
            </section>
          ))
      )}

      {customs.length > 0 && status !== 'undiscovered' && (
        <section className="pb-4" aria-labelledby="custom">
          <h2 id="custom" className="mb-2 font-display text-lg font-semibold">
            Your own fruits
          </h2>
          <p className="mb-2 text-sm text-ink-2">Fruits you added yourself. They don’t count toward completion.</p>
          <ul className="grid grid-cols-3 gap-2.5 sm:grid-cols-4">
            {customs.map((f) => (
              <li key={f.id}>
                <FruitCard fruit={f} discovered onClick={() => navigate(`/atlas/${f.id}`)} />
              </li>
            ))}
          </ul>
        </section>
      )}

      <Sheet open={sheet} onClose={() => setSheet(false)} label="Filter and sort">
        <div className="overflow-y-auto px-4 pt-3 pb-2">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-semibold">Filter and sort</h2>
            <button type="button" onClick={() => save(EMPTY)} className="min-h-11 px-2 text-sm font-semibold text-ink-2">
              Reset
            </button>
          </div>
          <fieldset className="mt-3">
            <legend className="text-xs font-bold tracking-wide text-ink-2 uppercase">Sort</legend>
            <div className="mt-2 flex flex-wrap gap-2" role="radiogroup" aria-label="Sort">
              {(Object.keys(SORT_LABELS) as Sort[]).map((s) => (
                <button key={s} type="button" role="radio" aria-checked={filters.sort === s} onClick={() => save({ ...filters, sort: s })} className={`min-h-10 rounded-full border px-3 text-sm font-semibold ${filters.sort === s ? 'border-primary bg-primary-soft' : 'border-line bg-bg text-ink-2'}`}>
                  {SORT_LABELS[s]}
                </button>
              ))}
            </div>
          </fieldset>
          {AXES.map((a) => (
            <fieldset key={a.key} className="mt-4">
              <legend className="text-xs font-bold tracking-wide text-ink-2 uppercase">{a.title}</legend>
              <div className="mt-2 flex flex-wrap gap-2">
                {a.values.map((v) => {
                  const inValue = counted.filter((f) => axisValues(f, a.key, hemisphere).includes(v));
                  const have = inValue.filter((f) => discovered.has(f.id)).length;
                  const on = filters[a.key].includes(v);
                  const complete = inValue.length > 0 && have === inValue.length;
                  return (
                    <button
                      key={v}
                      type="button"
                      aria-pressed={on}
                      onClick={() => save({ ...filters, [a.key]: on ? filters[a.key].filter((x) => x !== v) : [...filters[a.key], v] })}
                      className={`min-h-10 rounded-full border px-3 text-sm font-semibold ${on ? 'border-primary bg-primary-soft' : 'border-line bg-bg'}`}
                    >
                      {a.label(v)}{' '}
                      <span className={complete ? 'text-leaf' : 'text-ink-2'}>
                        {complete ? '✓ ' : ''}
                        {have}/{inValue.length}
                      </span>
                      <span className="sr-only"> discovered</span>
                    </button>
                  );
                })}
              </div>
            </fieldset>
          ))}
          <button type="button" onClick={() => setSheet(false)} className="mt-5 mb-2 min-h-13 w-full rounded-2xl bg-primary py-3 font-display text-lg font-semibold text-primary-ink">
            Show {fruits.length} fruit{fruits.length === 1 ? '' : 's'}
          </button>
        </div>
      </Sheet>
    </div>
  );
}
