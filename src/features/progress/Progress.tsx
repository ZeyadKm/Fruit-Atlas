import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { FruitArt } from '../../art/FruitArt';
import { CATALOG, getFruit } from '../../catalog';
import { COLOR_FAMILIES, COLOR_LABELS, GROUP_LABELS, REGIONS, REGION_LABELS, RARITY_LABELS, type ColorFamily } from '../../catalog/types';
import { isInSeason, isoWeekKey, isVacationDay, tryNext, weeklyRecap } from '../../engine';
import { addDays, dayHeading, fromDayKey, toDayKey } from '../../lib/day';
import { formatServings } from '../../state/actions';
import { useGame } from '../../state/game';
import { updateSettings, useLogs } from '../../state/hooks';
import { CheckIcon, ChevronIcon, SunIcon } from '../../ui/icons';
import { Medal } from '../../ui/Medal';
import { TryNextCard } from '../today/Today';

const WHEEL: Record<ColorFamily, string> = {
  red: '#e04a3a',
  orange: '#f08a2c',
  yellow: '#f1cf3b',
  green: '#5aa845',
  purple: '#7a4fc4',
  white: '#e6dcc4',
  brown: '#8a5a3a',
};
/** A fruit that stands for each colour family in the legend (drawn, not emoji). */
const COLOR_FRUIT: Record<ColorFamily, string> = { red: 'strawberry', orange: 'orange', yellow: 'lemon', green: 'pear', purple: 'grape', white: 'asian-pear', brown: 'kiwi' };

export function Progress() {
  const game = useGame();
  const logs = useLogs();
  const navigate = useNavigate();
  const [pickedColor, setPickedColor] = useState<ColorFamily | null>(null);

  const view = useMemo(() => {
    if (!game) return undefined;
    const { state, input } = game;
    const cov = state.coverage;
    const axisRows = [
      ...Object.entries(cov.group).map(([k, c]) => ({ key: `group:${k}`, label: GROUP_LABELS[k as keyof typeof GROUP_LABELS], ...c })),
      ...Object.entries(cov.color).map(([k, c]) => ({ key: `color:${k}`, label: `${COLOR_LABELS[k as ColorFamily]} fruits`, ...c })),
      ...Object.entries(cov.region).map(([k, c]) => ({ key: `region:${k}`, label: REGION_LABELS[k as keyof typeof REGION_LABELS], ...c })),
    ];
    const closestCategories = axisRows
      .filter((r) => r.total > 0 && r.discovered < r.total)
      // Started categories first, then fewest left, then highest share done.
      .sort((a, b) => Number(b.discovered > 0) - Number(a.discovered > 0) || a.total - a.discovered - (b.total - b.discovered) || b.discovered / b.total - a.discovered / a.total)
      .slice(0, 5);
    const nearestBadges = state.achievements
      .filter((a) => !a.complete && !(a.secret && !a.tier) && a.value > 0)
      .sort((a, b) => b.progress - a.progress)
      .slice(0, 3);
    const week = weeklyRecap(state, input, isoWeekKey(input.today));
    const avoid = new Set(input.profile.avoid ?? []);
    const seasonalByColor = (c: ColorFamily) =>
      CATALOG.filter((f) => f.colorFamily === c && !avoid.has(f.id) && isInSeason(f, input.today, input.profile.hemisphere)).slice(0, 6);
    return { state, input, cov, closestCategories, nearestBadges, week, seasonalByColor, suggestions: tryNext(state, input, 5) };
  }, [game]);

  if (!game || !view || !logs) return null;
  const { state, cov } = view;
  const pct = cov.overall.total ? cov.overall.discovered / cov.overall.total : 0;

  function openRegion(region: string) {
    void updateSettings({ atlasFilters: JSON.stringify({ color: [], group: [], region: [region], season: [], rarity: [], sort: 'popular' }) }).then(() => navigate('/atlas'));
  }

  return (
    <div className="space-y-7 pb-4">
      <header className="pt-2">
        <h1 className="font-display text-3xl font-semibold">Your progress</h1>
        <p className="mt-1 text-ink-2">What you’ve done, and what’s still out there.</p>
      </header>

      {/* Done vs to discover */}
      <section className="flex items-center gap-5 rounded-3xl border border-line bg-surface p-4 shadow-card" aria-label="Done versus still to discover">
        <Donut value={pct} />
        <div>
          <p className="font-display text-2xl font-semibold leading-tight">{cov.overall.discovered} discovered</p>
          <p className="text-ink-2">{cov.overall.total - cov.overall.discovered} still to discover</p>
          <Link to="/atlas?show=undiscovered" className="mt-1 inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-primary">
            Browse the unknown
            <ChevronIcon className="size-4" />
          </Link>
        </div>
      </section>

      {view.closestCategories.length > 0 && (
        <section aria-labelledby="close-cats">
          <h2 id="close-cats" className="mb-2 font-display text-lg font-semibold">
            Closest to complete
          </h2>
          <ul className="space-y-2">
            {view.closestCategories.map((r) => (
              <li key={r.key} className="rounded-2xl border border-line bg-surface px-4 py-3">
                <div className="flex items-baseline justify-between">
                  <span className="font-semibold">{r.label}</span>
                  <span className="text-sm text-ink-2">
                    {r.total - r.discovered} left · {r.discovered}/{r.total}
                  </span>
                </div>
                <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-surface-2">
                  <div className="h-full rounded-full bg-leaf" style={{ width: `${Math.max((r.discovered / r.total) * 100, 3)}%` }} />
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {view.nearestBadges.length > 0 && (
        <section aria-labelledby="near-badges">
          <div className="mb-2 flex items-baseline justify-between">
            <h2 id="near-badges" className="font-display text-lg font-semibold">
              Badges within reach
            </h2>
            <Link to="/badges" className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-primary">
              All badges
            </Link>
          </div>
          <ul className="space-y-2">
            {view.nearestBadges.map((a) => (
              <li key={a.id} className="flex items-center gap-3 rounded-2xl border border-line bg-surface px-3 py-2.5">
                <Medal id={a.id} track={a.track} tier={a.tier} size={44} />
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{a.name}</p>
                  <p className="truncate text-sm text-ink-2">{a.hint}</p>
                </div>
                <span className="text-sm font-semibold text-ink-2">
                  {a.value}/{a.nextTarget}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Rainbow wheel */}
      <section aria-labelledby="rainbow">
        <h2 id="rainbow" className="font-display text-lg font-semibold">
          This week’s rainbow
        </h2>
        <p className="mb-3 text-sm text-ink-2">
          {view.week.colors.length === 7 ? 'All 7 colours this week. A full rainbow!' : `${view.week.colors.length} of 7 colours this week. Tap a missing one for ideas.`}
        </p>
        <div className="flex items-center gap-4">
          <RainbowWheel have={view.week.colors} onPick={setPickedColor} picked={pickedColor} />
          <ul className="grid flex-1 grid-cols-1 gap-1 text-sm">
            {COLOR_FAMILIES.map((c) => {
              const has = view.week.colors.includes(c);
              return (
                <li key={c}>
                  <button type="button" aria-pressed={pickedColor === c} onClick={() => setPickedColor(pickedColor === c ? null : c)} className={`flex min-h-11 w-full items-center gap-2 rounded-lg px-1.5 text-left ${pickedColor === c ? 'bg-surface-2' : ''}`}>
                    <span className="size-6 shrink-0">{getFruit(COLOR_FRUIT[c]) && <FruitArt art={getFruit(COLOR_FRUIT[c])!.art} silhouette={!has} />}</span>
                    <span className={has ? 'font-semibold' : 'text-ink-2'}>{COLOR_LABELS[c]}</span>
                    {has && <span className="sr-only">(eaten this week)</span>}
                    <span className="ml-auto text-leaf">{has && <CheckIcon />}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
        {pickedColor && (
          <div className="mt-3 rounded-2xl bg-surface-2 p-3">
            <p className="text-sm font-semibold">{COLOR_LABELS[pickedColor]} fruits in season now</p>
            {view.seasonalByColor(pickedColor).length ? (
              <ul className="mt-2 flex flex-wrap gap-1.5">
                {view.seasonalByColor(pickedColor).map((f) => {
                  const known = state.discoveredSet.has(f.id);
                  return (
                    <li key={f.id}>
                      <Link to={`/atlas/${f.id}?seen=1`} className="flex items-center gap-1 rounded-full bg-surface py-0.5 pr-2.5 pl-1 text-sm font-semibold">
                        <span className="size-6">
                          <FruitArt art={f.art} silhouette={!known} />
                        </span>
                        {f.name}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="mt-1 text-sm text-ink-2">Nothing in this colour is at its peak right now. Any {COLOR_LABELS[pickedColor].toLowerCase()} fruit still counts.</p>
            )}
          </div>
        )}
      </section>

      {/* Regions */}
      <section aria-labelledby="regions">
        <h2 id="regions" className="mb-2 font-display text-lg font-semibold">
          Around the world
        </h2>
        <ul className="grid grid-cols-2 gap-2">
          {REGIONS.map((r) => {
            const c = cov.region[r];
            const done = c.total > 0 && c.discovered === c.total;
            return (
              <li key={r}>
                <button type="button" onClick={() => openRegion(r)} className={`flex h-full w-full flex-col rounded-2xl border px-3 py-2.5 text-left ${done ? 'border-leaf bg-leaf-soft' : 'border-line bg-surface'}`}>
                  <span className="text-sm leading-tight font-semibold">{REGION_LABELS[r]}</span>
                  <span className="mt-1 font-display text-xl font-semibold">
                    {c.discovered}
                    <span className="text-sm text-ink-2">/{c.total}</span>
                  </span>
                  <span className="mt-1 h-1.5 overflow-hidden rounded-full bg-surface-2">
                    <span className="block h-full rounded-full bg-leaf" style={{ width: `${c.total ? (c.discovered / c.total) * 100 : 0}%` }} />
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      <Heatmap servingsByDay={state.servingsByDay} today={view.input.today} vacations={view.input.profile.vacations ?? []} logs={logs} />

      {view.suggestions.length > 0 && (
        <section aria-labelledby="ideas">
          <h2 id="ideas" className="mb-2 font-display text-lg font-semibold">
            Try next
          </h2>
          <ul className="space-y-2">
            {view.suggestions.map((s) => (
              <li key={s.fruitId}>
                <TryNextCard fruitId={s.fruitId} reasons={s.reasons} />
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="stats">
        <h2 id="stats" className="mb-2 font-display text-lg font-semibold">
          Your numbers
        </h2>
        <dl className="grid grid-cols-3 gap-2 text-center">
          <Num label="servings" value={formatServings(state.stats.totalServings)} />
          <Num label="fruit days" value={state.stats.daysLogged} />
          <Num label="best streak" value={state.streak.best} />
        </dl>
        {state.stats.rarestFound && (
          <p className="mt-3 rounded-2xl bg-surface-2 px-4 py-3 text-sm">
            Rarest find: <b>{getFruit(state.stats.rarestFound.fruitId)?.name}</b> ({RARITY_LABELS[state.stats.rarestFound.rarity]}, #{state.stats.rarestFound.n})
          </p>
        )}
        {state.stats.topFruits.length > 0 && <FruitList title="Most eaten" items={state.stats.topFruits.map((t) => ({ id: t.fruitId, right: `${formatServings(t.servings)} serving${t.servings === 1 ? '' : 's'}` }))} />}
        {state.stats.topRated.length > 0 && <FruitList title="Your favourites" items={state.stats.topRated.map((t) => ({ id: t.fruitId, right: `${t.average.toFixed(1)}★` }))} />}
      </section>
    </div>
  );
}

function Donut({ value }: { value: number }) {
  const r = 40;
  const c = 2 * Math.PI * r;
  return (
    <svg viewBox="0 0 100 100" className="size-24 shrink-0 -rotate-90" role="img" aria-label={`${Math.round(value * 100)}% of the Atlas discovered`}>
      <circle cx="50" cy="50" r={r} fill="none" stroke="var(--surface-2)" strokeWidth="14" />
      <circle cx="50" cy="50" r={r} fill="none" stroke="var(--leaf)" strokeWidth="14" strokeDasharray={c} strokeDashoffset={c * (1 - value)} strokeLinecap="round" />
      <text x="50" y="50" transform="rotate(90 50 50)" textAnchor="middle" dominantBaseline="central" className="fill-[var(--ink)] font-display text-[20px] font-semibold">
        {Math.round(value * 100)}%
      </text>
    </svg>
  );
}

function RainbowWheel({ have, onPick, picked }: { have: ColorFamily[]; onPick: (c: ColorFamily) => void; picked: ColorFamily | null }) {
  const n = COLOR_FAMILIES.length;
  const seg = (i: number) => {
    const a0 = (i / n) * Math.PI * 2 - Math.PI / 2 + 0.03;
    const a1 = ((i + 1) / n) * Math.PI * 2 - Math.PI / 2 - 0.03;
    const R = 46,
      r = 24;
    const p = (a: number, rad: number) => `${50 + Math.cos(a) * rad} ${50 + Math.sin(a) * rad}`;
    return `M${p(a0, R)} A${R} ${R} 0 0 1 ${p(a1, R)} L${p(a1, r)} A${r} ${r} 0 0 0 ${p(a0, r)}Z`;
  };
  return (
    <svg viewBox="0 0 100 100" className="size-36 shrink-0" role="img" aria-label={`Colours eaten this week: ${have.length ? have.map((c) => COLOR_LABELS[c]).join(', ') : 'none yet'}`}>
      {COLOR_FAMILIES.map((c, i) => (
        <path
          key={c}
          d={seg(i)}
          fill={have.includes(c) ? WHEEL[c] : 'var(--surface-2)'}
          stroke={picked === c ? 'var(--ink)' : have.includes(c) ? 'rgb(0 0 0 / 0.15)' : 'var(--line)'}
          strokeWidth={picked === c ? 1.6 : 0.8}
          onClick={() => onPick(c)}
          className="cursor-pointer"
        />
      ))}
      <text x="50" y="50" textAnchor="middle" dominantBaseline="central" className="fill-[var(--ink)] font-display text-[16px] font-semibold">
        {have.length}/7
      </text>
    </svg>
  );
}

const WEEKDAY_INITIALS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

function Heatmap({ servingsByDay, today, vacations, logs }: { servingsByDay: Record<string, number>; today: string; vacations: { start: string; end: string }[]; logs: import('../../db/db').LogEntry[] }) {
  const [offset, setOffset] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const base = fromDayKey(today);
  const month = new Date(base.getFullYear(), base.getMonth() + offset, 1);
  const first = toDayKey(month);
  const daysInMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const lead = (month.getDay() + 6) % 7; // Monday first
  const cells: (string | null)[] = [...Array<null>(lead).fill(null), ...Array.from({ length: daysInMonth }, (_, i) => addDays(first, i))];
  const shade = (s: number) => (s <= 0 ? 'var(--surface-2)' : s < 1.5 ? 'color-mix(in srgb, var(--leaf) 35%, var(--surface))' : s < 3 ? 'color-mix(in srgb, var(--leaf) 65%, var(--surface))' : 'var(--leaf)');
  const dayLogs = picked ? logs.filter((l) => l.source === 'log' && l.eatenDay === picked) : [];

  return (
    <section aria-labelledby="calendar">
      <div className="mb-2 flex items-center justify-between">
        <h2 id="calendar" className="font-display text-lg font-semibold">
          {MONTH_NAMES[month.getMonth()]} {month.getFullYear()}
        </h2>
        <div className="flex gap-1">
          <button type="button" onClick={() => setOffset(offset - 1)} className="grid size-11 place-items-center rounded-full border border-line" aria-label="Previous month">
            ‹
          </button>
          <button type="button" onClick={() => setOffset(Math.min(0, offset + 1))} disabled={offset === 0} className="grid size-11 place-items-center rounded-full border border-line disabled:opacity-30" aria-label="Next month">
            ›
          </button>
        </div>
      </div>
      <div className="grid grid-cols-7 gap-1.5 text-center text-xs text-ink-2" aria-hidden>
        {WEEKDAY_INITIALS.map((d, i) => (
          <span key={i}>{d}</span>
        ))}
      </div>
      <div className="mt-1 grid grid-cols-7 gap-1.5">
        {cells.map((d, i) => {
          if (!d) return <span key={`x${i}`} />;
          const s = servingsByDay[d] ?? 0;
          const future = d > today;
          const vac = isVacationDay(d, vacations);
          return (
            <button
              key={d}
              type="button"
              disabled={future}
              onClick={() => setPicked(picked === d ? null : d)}
              aria-pressed={picked === d}
              className={`relative grid aspect-square place-items-center rounded-lg text-[12px] font-semibold ${future ? 'opacity-30' : ''} ${d === today ? 'ring-2 ring-primary' : ''} ${picked === d ? 'outline-2 outline-ink' : ''}`}
              style={{ background: shade(s), color: s >= 3 ? 'var(--surface)' : 'var(--ink)' }}
            >
              {fromDayKey(d).getDate()}
              <span className="sr-only">
                ({dayHeading(d)}: {s ? `${formatServings(s)} servings` : 'no fruit logged'}
                {vac ? ', vacation' : ''})
              </span>
              {vac && <span className="absolute -top-1 -right-1 text-gold" aria-hidden><SunIcon className="size-3" /></span>}
            </button>
          );
        })}
      </div>
      {picked && (
        <div className="mt-3 rounded-2xl bg-surface-2 px-4 py-3 text-sm">
          <p className="font-semibold">{dayHeading(picked)}</p>
          {dayLogs.length ? (
            <ul className="mt-1">
              {dayLogs.map((l) => (
                <li key={l.id}>
                  {getFruit(l.fruitId)?.name ?? 'Fruit'} · {formatServings(l.servings)}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-ink-2">No fruit logged.</p>
          )}
        </div>
      )}
    </section>
  );
}

function Num({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-2xl border border-line bg-surface px-2 py-3">
      <dd className="font-display text-2xl font-semibold">{value}</dd>
      <dt className="text-xs text-ink-2">{label}</dt>
    </div>
  );
}

function FruitList({ title, items }: { title: string; items: { id: string; right: string }[] }) {
  return (
    <div className="mt-3">
      <h3 className="mb-1 text-xs font-bold tracking-wide text-ink-2 uppercase">{title}</h3>
      <ul className="overflow-hidden rounded-2xl border border-line bg-surface">
        {items.map((it, i) => {
          const f = getFruit(it.id);
          return (
            <li key={it.id} className={`flex items-center gap-3 px-3 py-2 ${i ? 'border-t border-line' : ''}`}>
              <span className="size-8 shrink-0">{f && <FruitArt art={f.art} />}</span>
              <span className="flex-1 font-semibold">{f?.name ?? 'Fruit'}</span>
              <span className="text-sm text-ink-2">{it.right}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
