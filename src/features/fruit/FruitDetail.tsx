import { useMemo } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import { FruitArt } from '../../art/FruitArt';
import { getFruit, seasonsFor } from '../../catalog';
import { COLOR_LABELS, GROUP_LABELS, REGION_LABELS } from '../../catalog/types';
import { setAvoid, setTryNext } from '../../db/logs';
import { dayHeading } from '../../lib/day';
import { discoveredIds, fruitStats } from '../../state/derive';
import { useLogs, useProfile } from '../../state/hooks';
import { useLogSheet } from '../../state/ui';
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
  const frame = discovered && fruit.rarity !== 'common' ? `var(--rar-${fruit.rarity})` : 'var(--line)';

  return (
    <article className="pb-6">
      <button type="button" onClick={() => (history.length > 1 ? navigate(-1) : navigate('/atlas'))} className="min-h-11 pr-3 text-sm font-semibold text-ink-2">
        ← Back
      </button>

      <div className="mt-1 rounded-[32px] border-4 bg-surface p-5 shadow-card" style={{ borderColor: frame }}>
        <div className={`mx-auto w-52 ${discovered ? '' : 'shimmer'}`}>
          <FruitArt art={fruit.art} silhouette={!discovered} title={named ? fruit.name : 'Undiscovered fruit'} />
        </div>
        <h1 className="mt-2 text-center font-display text-3xl font-semibold">{named ? fruit.name : '???'}</h1>
        {named && fruit.aliases.length > 0 && <p className="text-center text-sm text-ink-2">Also called {fruit.aliases.join(', ')}</p>}
        <div className="mt-2 flex flex-wrap justify-center gap-1.5">
          {fruit.custom ? <span className="rounded-full border border-line px-2 text-xs leading-6 font-semibold text-ink-2">Custom fruit</span> : <RarityChip rarity={fruit.rarity} />}
          {!discovered && <span className="rounded-full bg-gold-soft px-2 text-xs leading-6 font-bold text-gold">Not discovered yet</span>}
          {avoided && <span className="rounded-full bg-surface-2 px-2 text-xs leading-6 font-semibold text-ink-2">Hidden by you</span>}
        </div>
      </div>

      {!fruit.custom && (
        <dl className="mt-4 grid grid-cols-2 gap-2 text-sm">
          <Fact label="Colour" value={COLOR_LABELS[fruit.colorFamily]} />
          <Fact label="Family" value={GROUP_LABELS[fruit.group]} />
          <Fact label="Comes from" value={REGION_LABELS[fruit.region]} />
          <Fact label="In season" value={seasons} />
          <Fact label="Tastes" value={fruit.taste.join(', ')} wide />
        </dl>
      )}

      {discovered && stats.timesEaten + (stats.firstSource === 'backfill' ? 1 : 0) > 0 && (
        <section className="mt-5" aria-labelledby="mine">
          <h2 id="mine" className="mb-2 font-display text-lg font-semibold">
            You and {fruit.name}
          </h2>
          <div className="grid grid-cols-3 gap-2">
            <Stat value={stats.timesEaten} label={stats.timesEaten === 1 ? 'time logged' : 'times logged'} />
            <Stat value={formatServings(stats.servings)} label="servings" />
            <Stat value={stats.avgRating ? `${stats.avgRating.toFixed(1)}★` : '–'} label="your rating" />
          </div>
          {stats.firstDay && (
            <p className="mt-2 text-sm text-ink-2">
              {stats.firstSource === 'backfill' ? 'Already in your Atlas when you joined' : `First discovered ${dayHeading(stats.firstDay).toLowerCase() === 'today' ? 'today' : `on ${dayHeading(stats.firstDay)}`}`}
            </p>
          )}
          {stats.latestNote && <blockquote className="mt-2 rounded-2xl bg-surface-2 px-4 py-3 text-sm">“{stats.latestNote}”</blockquote>}
        </section>
      )}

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
        <button type="button" onClick={() => openNew(fruit.id)} className="min-h-14 w-full rounded-2xl bg-primary font-display text-lg font-semibold text-primary-ink shadow-card">
          {discovered ? `Log ${fruit.name}` : named ? `I ate ${fruit.name}!` : 'I found it! Log this fruit'}
        </button>
        {!discovered && !fruit.custom && (
          <button
            type="button"
            aria-pressed={pinned}
            onClick={() => void setTryNext(fruit.id, !pinned)}
            className={`min-h-12 w-full rounded-2xl border-2 font-display font-semibold ${pinned ? 'border-leaf bg-leaf-soft text-leaf' : 'border-line text-ink'}`}
          >
            {pinned ? '✓ On your Try Next list' : 'Add to Try Next'}
          </button>
        )}
        {!fruit.custom && (
          <button type="button" aria-pressed={avoided} onClick={() => void setAvoid(fruit.id, !avoided)} className="min-h-12 w-full rounded-2xl text-sm font-semibold text-ink-2">
            {avoided ? 'Show this fruit in suggestions again' : 'I can’t or don’t eat this (hide from suggestions)'}
          </button>
        )}
      </div>
    </article>
  );
}

function Fact({ label, value, wide }: { label: string; value: string; wide?: boolean }) {
  return (
    <div className={`rounded-2xl border border-line bg-surface px-3 py-2.5 ${wide ? 'col-span-2' : ''}`}>
      <dt className="text-xs font-bold tracking-wide text-ink-2 uppercase">{label}</dt>
      <dd className="mt-0.5 font-semibold first-letter:uppercase">{value}</dd>
    </div>
  );
}

function Stat({ value, label }: { value: string | number; label: string }) {
  return (
    <div className="rounded-2xl border border-line bg-surface px-2 py-3 text-center">
      <div className="font-display text-2xl font-semibold">{value}</div>
      <div className="text-xs text-ink-2">{label}</div>
    </div>
  );
}
