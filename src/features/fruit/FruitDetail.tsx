import { useMemo, type ReactNode } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import { FruitArt } from '../../art/FruitArt';
import { fruitNumber, getFruit, seasonsFor } from '../../catalog';
import { COLOR_LABELS, GROUP_LABELS, REGION_LABELS } from '../../catalog/types';
import { setAvoid, setTryNext } from '../../db/logs';
import { isInSeason } from '../../engine';
import { dayHeading, todayKey } from '../../lib/day';
import { discoveredIds, fruitStats } from '../../state/derive';
import { useLogs, useProfile } from '../../state/hooks';
import { useLogSheet } from '../../state/ui';
import { BackIcon, CheckIcon, LeafIcon, PlusIcon, StarIcon } from '../../ui/icons';
import { RarityChip } from '../../ui/RarityChip';
import { formatServings } from '../log/LogSheet';

const SEASON_LABEL: Record<string, string> = { spring: 'Spring', summer: 'Summer', autumn: 'Autumn', winter: 'Winter', 'year-round': 'Year-round' };

export function FruitDetail() {
  const { fruitId = '' } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const logs = useLogs();
  const profile = useProfile();
  const openNew = useLogSheet((s) => s.openNew);
  const fruit = getFruit(fruitId);
  const stats = useMemo(() => fruitStats(logs ?? [], fruitId), [logs, fruitId]);

  if (!logs || !profile) return null;
  if (!fruit) {
    return (
      <div className="py-16 text-center">
        <p className="text-ink-2">We couldn’t find that fruit.</p>
        <Link to="/atlas" className="mt-4 inline-block font-semibold text-primary">
          Back to the Atlas
        </Link>
      </div>
    );
  }

  const discovered = fruit.custom ? stats.timesEaten > 0 : discoveredIds(logs).has(fruit.id);
  const named = discovered || params.get('seen') === '1';
  const avoided = profile.avoid?.includes(fruit.id) ?? false;
  const pinned = profile.tryNext?.includes(fruit.id) ?? false;
  const seasons = seasonsFor(fruit, profile.hemisphere).map((s) => SEASON_LABEL[s]).join(', ');
  const rare = discovered && !fruit.custom && fruit.rarity !== 'common';
  const frame = rare ? `var(--rar-${fruit.rarity})` : 'var(--line)';
  const number = fruitNumber(fruit.id);
  const inSeasonNow = !fruit.custom && isInSeason(fruit, todayKey(), profile.hemisphere);
  const hasStats = discovered && stats.timesEaten + (stats.firstSource === 'backfill' ? 1 : 0) > 0;
  // Plain plurals of the name ("mangoes") aren't worth listing as other names.
  const aliases = fruit.aliases.filter((a) => !a.toLowerCase().startsWith(fruit.name.toLowerCase()) || a.length - fruit.name.length > 3);
  const chip = 'flex items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1.5 text-sm font-semibold';

  return (
    <article className="pb-6">
      <button type="button" onClick={() => (history.length > 1 ? navigate(-1) : navigate('/atlas'))} className="inline-flex min-h-11 items-center gap-1 pr-3 text-sm font-semibold text-ink-2">
        <BackIcon />
        Back
      </button>

      {/* The fruit as a collectible card: number, rarity frame, art, name and your stats. */}
      <div
        className="mt-1 rounded-[28px] border-[3px] bg-surface p-4 shadow-card"
        style={{ borderColor: frame, ...(rare ? { backgroundColor: `color-mix(in srgb, var(--rar-${fruit.rarity}) 6%, var(--surface))` } : {}) }}
      >
        <div className="flex items-start justify-between gap-2">
          {number ? <span className="rounded-lg bg-surface-2 px-2 py-0.5 text-xs leading-5 font-bold text-ink-2 tabular-nums">{number}</span> : <span />}
          <div className="flex flex-wrap justify-end gap-1.5">
            {fruit.custom ? <span className="rounded-full border border-line px-2 text-xs leading-6 font-semibold text-ink-2">Custom fruit</span> : <RarityChip rarity={fruit.rarity} />}
            {!discovered && <span className="rounded-full bg-gold-soft px-2 text-xs leading-6 font-bold text-gold">Not discovered yet</span>}
            {avoided && <span className="rounded-full bg-surface-2 px-2 text-xs leading-6 font-semibold text-ink-2">Hidden by you</span>}
          </div>
        </div>
        <div
          className="mt-3 grid h-44 place-items-center rounded-2xl"
          style={{ backgroundColor: discovered ? `color-mix(in srgb, ${fruit.art.body} 15%, var(--surface))` : 'var(--surface-2)' }}
        >
          <div className={`w-40 ${discovered ? '' : 'shimmer'}`}>
            <FruitArt art={fruit.art} silhouette={!discovered} title={named ? fruit.name : 'Undiscovered fruit'} />
          </div>
        </div>
        <h1 className="mt-3 text-center font-display text-3xl leading-tight font-semibold">{named ? fruit.name : '???'}</h1>
        {named && aliases.length > 0 && <p className="text-center text-sm text-ink-2">Also called {aliases.join(', ')}</p>}
        {hasStats && (
          <dl className="mt-3 grid grid-cols-3 border-t border-line pt-3 text-center" aria-label={`You and ${fruit.name}`}>
            <Stat value={stats.timesEaten} label={stats.timesEaten === 1 ? 'time logged' : 'times logged'} />
            <Stat value={formatServings(stats.servings)} label="servings" divided />
            <Stat
              value={
                stats.avgRating ? (
                  <span className="inline-flex items-center gap-1">
                    {stats.avgRating.toFixed(1)}
                    <StarIcon className="size-5 text-gold" />
                  </span>
                ) : (
                  '–'
                )
              }
              label="your rating"
            />
          </dl>
        )}
      </div>

      {hasStats && stats.firstDay && (
        <p className="mt-2 px-1 text-sm text-ink-2">
          {stats.firstSource === 'backfill' ? 'Already in your Atlas when you joined' : `First discovered ${relativeDay(dayHeading(stats.firstDay))}`}
        </p>
      )}
      {hasStats && stats.latestNote && <blockquote className="mt-2 rounded-2xl bg-surface-2 px-4 py-3 text-sm">“{stats.latestNote}”</blockquote>}

      {!fruit.custom && (
        <ul className="mt-4 flex flex-wrap gap-2" aria-label={`About ${named ? fruit.name : 'this fruit'}`}>
          <li className={chip}>
            <span aria-hidden className="size-2.5 rounded-full" style={{ background: fruit.art.body }} />
            <span className="sr-only">Colour: </span>
            {COLOR_LABELS[fruit.colorFamily]}
          </li>
          <li className={chip}>
            <span className="sr-only">Family: </span>
            {GROUP_LABELS[fruit.group]}
          </li>
          <li className={chip}>From {REGION_LABELS[fruit.region]}</li>
          <li className={inSeasonNow ? `${chip} border-leaf/40 bg-leaf-soft text-leaf` : chip}>
            {inSeasonNow && <LeafIcon />}
            <span className="sr-only">In season: </span>
            {seasons}
            {inSeasonNow && <span> · in season now</span>}
          </li>
          <li className={chip}>
            <span className="sr-only">Tastes: </span>
            <span className="first-letter:uppercase">{fruit.taste.join(' · ')}</span>
          </li>
        </ul>
      )}

      <button type="button" onClick={() => openNew(fruit.id)} className="mt-4 min-h-14 w-full rounded-2xl bg-primary font-display text-lg font-semibold text-primary-ink shadow-card">
        {discovered ? `Log ${fruit.name}` : named ? `I ate ${fruit.name}!` : 'I found it! Log this fruit'}
      </button>

      {fruit.facts.length > 0 && (
        <section className="mt-5" aria-labelledby="facts">
          <h2 id="facts" className="mb-2 font-display text-lg font-semibold">
            Fun facts
          </h2>
          {discovered ? (
            <ul className="space-y-2">
              {fruit.facts.map((f) => (
                <li key={f} className="rounded-2xl border border-line bg-surface px-4 py-3">
                  {f}
                </li>
              ))}
            </ul>
          ) : (
            <p className="rounded-2xl border-2 border-dashed border-line px-4 py-4 text-ink-2">
              Discover this fruit to unlock {fruit.facts.length} fun facts.
            </p>
          )}
        </section>
      )}

      {discovered && fruit.nutrition.length > 0 && (
        <section className="mt-5" aria-labelledby="nutrition">
          <h2 id="nutrition" className="mb-2 font-display text-lg font-semibold">
            Good source of
          </h2>
          <div className="flex flex-wrap gap-2">
            {fruit.nutrition.map((n) => (
              <span key={n} className="rounded-full bg-leaf-soft px-3 py-1.5 text-sm font-semibold text-leaf">
                {n}
              </span>
            ))}
          </div>
        </section>
      )}

      <div className="mt-6 space-y-2">
        {!discovered && !fruit.custom && (
          <button
            type="button"
            aria-pressed={pinned}
            onClick={() => void setTryNext(fruit.id, !pinned)}
            className={`min-h-12 w-full rounded-2xl border-2 font-display font-semibold ${pinned ? 'border-leaf bg-leaf-soft text-leaf' : 'border-line text-ink'}`}
          >
            <span className="inline-flex items-center gap-1.5">
              {pinned ? <CheckIcon /> : <PlusIcon className="size-4" />}
              Try Next list
            </span>
          </button>
        )}
        {!fruit.custom && (
          <button type="button" aria-pressed={avoided} onClick={() => void setAvoid(fruit.id, !avoided)} className="min-h-12 w-full rounded-2xl text-sm font-semibold text-ink-2">
            <span className="inline-flex items-center gap-1.5">
              {avoided && <CheckIcon />}
              Hide from suggestions (I can’t or don’t eat it)
            </span>
          </button>
        )}
      </div>
    </article>
  );
}

/** "today" / "yesterday" read naturally; other days take "on". */
function relativeDay(heading: string): string {
  return heading === 'Today' || heading === 'Yesterday' ? heading.toLowerCase() : `on ${heading}`;
}

function Stat({ value, label, divided }: { value: ReactNode; label: string; divided?: boolean }) {
  return (
    <div className={`flex flex-col-reverse ${divided ? 'border-x border-line' : ''}`}>
      <dt className="text-xs text-ink-2">{label}</dt>
      <dd className="font-display text-2xl font-semibold">{value}</dd>
    </div>
  );
}
