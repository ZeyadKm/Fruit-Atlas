import { motion } from 'motion/react';
import { useMemo } from 'react';
import { Link } from 'react-router';
import { FruitArt } from '../../art/FruitArt';
import { CATALOG, CATALOG_SIZE, getFruit } from '../../catalog';
import { COLOR_LABELS, REGION_LABELS } from '../../catalog/types';
import { FORM_LABELS } from '../../db/db';
import { todayKey } from '../../lib/day';
import { discoveredIds, discoveriesNewestFirst, logsForDay, quickPicks, servingsOn } from '../../state/derive';
import { useLogs, useProfile } from '../../state/hooks';
import { useLogSheet } from '../../state/ui';
import { formatServings } from '../log/LogSheet';

function greeting(now = new Date()) {
  const h = now.getHours();
  if (h < 5) return 'Hello, night owl';
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
}

export function Today() {
  const logs = useLogs();
  const profile = useProfile();
  const { openNew, openEdit } = useLogSheet();
  const today = todayKey();

  const data = useMemo(() => {
    const all = logs ?? [];
    const discovered = discoveredIds(all);
    return {
      discovered,
      picks: quickPicks(all),
      todays: logsForDay(all, today),
      servings: servingsOn(all, today),
      recent: discoveriesNewestFirst(all).slice(0, 8),
      waiting: CATALOG.filter((f) => !discovered.has(f.id)).slice(0, 4),
    };
  }, [logs, today]);

  if (!logs || !profile) return null;
  const avatar = getFruit(profile.avatar);
  const pct = Math.round((data.discovered.size / CATALOG_SIZE) * 100);

  return (
    <div className="space-y-6">
      <header className="flex items-center gap-3 pt-2">
        <div className="size-14 shrink-0 rounded-2xl bg-surface p-1.5 shadow-card">{avatar && <FruitArt art={avatar.art} />}</div>
        <div className="min-w-0">
          <p className="text-sm text-ink-2">{greeting()},</p>
          <h1 className="truncate font-display text-2xl font-semibold leading-tight">{profile.nickname}</h1>
        </div>
      </header>

      {/* Atlas progress */}
      <Link to="/atlas" className="block rounded-3xl border border-line bg-surface p-4 shadow-card active:scale-[0.99]">
        <div className="flex items-baseline justify-between">
          <h2 className="font-display text-lg font-semibold">Your Atlas</h2>
          <span className="text-sm font-semibold text-ink-2">{pct}% collected</span>
        </div>
        <p className="mt-1 font-display text-4xl font-semibold">
          {data.discovered.size}
          <span className="text-xl text-ink-2"> / {CATALOG_SIZE} fruits</span>
        </p>
        <div className="mt-3 h-3 overflow-hidden rounded-full bg-surface-2" role="progressbar" aria-valuemin={0} aria-valuemax={CATALOG_SIZE} aria-valuenow={data.discovered.size} aria-label="Fruits discovered">
          <motion.div
            className="h-full rounded-full bg-[linear-gradient(90deg,var(--leaf),var(--gold))]"
            initial={false}
            animate={{ width: `${Math.max(pct, 2)}%` }}
            transition={{ type: 'spring', stiffness: 120, damping: 20 }}
          />
        </div>
      </Link>

      {/* Quick picks */}
      <section aria-labelledby="qp">
        <div className="mb-2 flex items-baseline justify-between">
          <h2 id="qp" className="font-display text-lg font-semibold">
            Quick log
          </h2>
          <span className="text-xs text-ink-2">Tap a fruit, then Add</span>
        </div>
        <ul className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
          {data.picks.map((id) => {
            const f = getFruit(id);
            if (!f) return null;
            return (
              <li key={id} className="shrink-0">
                <button
                  type="button"
                  onClick={() => openNew(id)}
                  aria-label={`Log ${f.name}`}
                  className="flex w-[76px] flex-col items-center rounded-2xl border border-line bg-surface p-2 shadow-card active:scale-95"
                >
                  <div className="size-12">
                    <FruitArt art={f.art} />
                  </div>
                  <span className="mt-1 w-full truncate text-center text-[12px] font-semibold">{f.name}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      {/* Today's fruits */}
      <section aria-labelledby="eaten">
        <div className="mb-2 flex items-baseline justify-between">
          <h2 id="eaten" className="font-display text-lg font-semibold">
            Eaten today
          </h2>
          {data.servings > 0 && (
            <span className="text-sm font-semibold text-leaf">
              {formatServings(data.servings)} serving{data.servings === 1 ? '' : 's'}
            </span>
          )}
        </div>
        {data.todays.length === 0 ? (
          <button
            type="button"
            onClick={() => openNew()}
            className="flex w-full items-center gap-3 rounded-3xl border-2 border-dashed border-line p-4 text-left"
          >
            <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-primary-soft font-display text-2xl text-primary">+</span>
            <span>
              <span className="block font-display font-semibold">Nothing logged yet today</span>
              <span className="text-sm text-ink-2">What’s your first fruit?</span>
            </span>
          </button>
        ) : (
          <ul className="overflow-hidden rounded-3xl border border-line bg-surface shadow-card">
            {data.todays.map((l, i) => {
              const f = getFruit(l.fruitId);
              if (!f) return null;
              return (
                <li key={l.id} className={i ? 'border-t border-line' : ''}>
                  <button type="button" onClick={() => openEdit(l)} className="flex min-h-16 w-full items-center gap-3 px-3 py-2 text-left" aria-label={`Edit ${f.name}`}>
                    <div className="size-11 shrink-0">
                      <FruitArt art={f.art} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold">{f.name}</p>
                      <p className="text-sm text-ink-2">
                        {formatServings(l.servings)} serving{l.servings === 1 ? '' : 's'} · {FORM_LABELS[l.form].toLowerCase()}
                      </p>
                    </div>
                    <span className="text-sm text-ink-2" aria-hidden>
                      Edit
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Recent discoveries */}
      {data.recent.length > 0 && (
        <section aria-labelledby="recent">
          <h2 id="recent" className="mb-2 font-display text-lg font-semibold">
            Recently discovered
          </h2>
          <ul className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
            {data.recent.map(({ fruitId }) => {
              const f = getFruit(fruitId);
              if (!f) return null;
              return (
                <li key={fruitId} className="w-20 shrink-0">
                  <Link to={`/atlas/${fruitId}`} className="block rounded-2xl border-2 bg-surface p-1.5 text-center" style={{ borderColor: f.rarity === 'common' ? 'var(--line)' : `var(--rar-${f.rarity})` }}>
                    <FruitArt art={f.art} />
                    <p className="truncate text-[11px] font-semibold">{f.name}</p>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {/* Still to discover */}
      {data.waiting.length > 0 && (
        <section aria-labelledby="waiting" className="pb-2">
          <div className="mb-2 flex items-baseline justify-between">
            <h2 id="waiting" className="font-display text-lg font-semibold">
              Still to discover
            </h2>
            <Link to="/atlas?show=undiscovered" className="text-sm font-semibold text-primary">
              See all {CATALOG_SIZE - data.discovered.size}
            </Link>
          </div>
          <ul className="grid grid-cols-4 gap-2">
            {data.waiting.map((f) => (
              <li key={f.id}>
                <Link to={`/atlas/${f.id}`} className="block rounded-2xl bg-surface p-1.5 text-center" aria-label={`Undiscovered: ${COLOR_LABELS[f.colorFamily]} fruit from ${REGION_LABELS[f.region]}`}>
                  <div className="shimmer">
                    <FruitArt art={f.art} silhouette />
                  </div>
                  <p className="truncate text-[11px] text-ink-2">{COLOR_LABELS[f.colorFamily]}</p>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
