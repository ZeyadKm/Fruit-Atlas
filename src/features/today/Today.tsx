import { m } from 'motion/react';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router';
import { FruitArt } from '../../art/FruitArt';
import { CATALOG, getFruit } from '../../catalog';
import { COLOR_LABELS, REGION_LABELS } from '../../catalog/types';
import { FORM_LABELS } from '../../db/db';
import { setDailyGoal } from '../../db/logs';
import { isoWeekKey, shiftDay, tryNext, weeklyRecap, type WeeklyRecap } from '../../engine';
import { formatServings } from '../../state/actions';
import { logsForDay, quickPicks } from '../../state/derive';
import { useGame } from '../../state/game';
import { updateSettings, useLogs, useSettings } from '../../state/hooks';
import { useLogSheet } from '../../state/ui';
import { CalendarIcon, ChevronIcon, CloseIcon } from '../../ui/icons';
import { Sheet } from '../../ui/Sheet';
import { toast } from '../../ui/toast';
import { RecapView, weekRangeLabel } from '../recap/Recap';
import { XpBar } from '../xp/XpBar';
import { StreakChip } from './StreakChip';
import { TodayPlate } from './TodayPlate';

function greeting(now = new Date()) {
  const h = now.getHours();
  if (h < 5) return 'Hello, night owl';
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
}

export function Today() {
  const game = useGame();
  const logs = useLogs();
  const settings = useSettings();
  const { openNew, openEdit } = useLogSheet();

  const view = useMemo(() => {
    if (!game || !logs) return undefined;
    const { state, input } = game;
    const today = input.today;
    const currentWeek = isoWeekKey(today);
    const lastWeek = weeklyRecap(state, input, isoWeekKey(shiftDay(today, -7)));
    return {
      picks: quickPicks(logs),
      todays: logsForDay(logs, today),
      recent: [...state.discovered].reverse().slice(0, 8),
      waiting: CATALOG.filter((f) => !state.discoveredSet.has(f.id) && !(input.profile.avoid ?? []).includes(f.id)).slice(0, 4),
      suggestion: tryNext(state, input, 1)[0],
      currentWeek,
      lastWeek,
    };
  }, [game, logs]);

  // A freeze saved the streak since the last visit: say so once.
  const lastFreeze = game?.state.streak.freezesUsed.at(-1);
  useEffect(() => {
    if (!game || !lastFreeze || settings.lastStreakNotice === `freeze:${lastFreeze}`) return;
    void updateSettings({ lastStreakNotice: `freeze:${lastFreeze}` });
    toast({ title: 'A freeze saved your streak', body: `Your ${game.state.streak.current}-day streak is safe.`, duration: 5000 });
  }, [game, lastFreeze, settings.lastStreakNotice]);

  if (!game || !view) return null;
  const { state, profile, input } = game;
  const avatar = getFruit(profile.avatar);
  const pct = state.coverage.overall.total ? Math.round((state.coverage.overall.discovered / state.coverage.overall.total) * 100) : 0;
  const goalChosen = (profile.goals?.length ?? 0) > 0;
  const showRecap = view.lastWeek.servings > 0 && settings.lastRecapWeek !== view.currentWeek;
  const yesterday = shiftDay(input.today, -1);
  // Only what you logged today: setup (backfill) XP isn't today's.
  const xpToday = view.todays.reduce((n, l) => n + (state.xp.perLog[l.id]?.total ?? 0), 0);
  const welcomeBack = state.streak.current === 0 && state.streak.best > 0 && state.streak.lastCountedDay && state.streak.lastCountedDay < yesterday;

  return (
    <div className="space-y-5">
      <header className="flex items-center gap-3 pt-2">
        <Link to="/me" className="size-14 shrink-0 rounded-2xl bg-surface p-1.5 shadow-card" aria-label="Your profile">
          {avatar && <FruitArt art={avatar.art} />}
        </Link>
        <div className="min-w-0 flex-1">
          <p className="text-sm text-ink-2">{greeting()},</p>
          <h1 className="truncate font-display text-2xl font-semibold leading-tight">{profile.nickname}</h1>
        </div>
        <StreakChip streak={state.streak} />
      </header>

      <div className="-mt-3">
        <XpBar level={state.level} compact />
      </div>

      <section className="rounded-3xl border border-line bg-surface p-4 shadow-card" aria-label="Today’s progress">
        {goalChosen ? (
          <TodayPlate todays={view.todays} servings={state.goal.today.servings} goal={state.goal.today.goal} met={state.goal.today.met} metDays={state.goal.metDays} onAdd={() => openNew()} />
        ) : (
          <GoalPrompt today={input.today} />
        )}
      </section>

      {welcomeBack && (
        <p className="rounded-3xl bg-leaf-soft px-4 py-3 text-sm font-semibold text-leaf">
          Welcome back! Your best streak is {state.streak.best} days. Start a new one today.
        </p>
      )}

      <section aria-labelledby="qp">
        <div className="mb-2 flex items-baseline justify-between">
          <h2 id="qp" className="font-display text-lg font-semibold">
            Quick log
          </h2>
          <span className="text-xs text-ink-2">Tap a fruit, then Add</span>
        </div>
        <ul className="scroll-fade-x -mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
          {view.picks.map((id) => {
            const f = getFruit(id);
            if (!f) return null;
            return (
              <li key={id} className="shrink-0">
                <button type="button" onClick={() => openNew(id)} aria-label={`Log ${f.name}`} className="flex w-[76px] flex-col items-center rounded-2xl border border-line bg-surface p-2 shadow-card active:scale-95">
                  <div className="size-12">
                    <FruitArt art={f.art} />
                  </div>
                  <span className="mt-1 line-clamp-2 w-full text-center text-[12px] leading-tight font-semibold">{f.name}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      {showRecap && <RecapBanner recap={view.lastWeek} onDone={() => void updateSettings({ lastRecapWeek: view.currentWeek })} />}

      <section aria-labelledby="eaten">
        <div className="mb-2 flex items-baseline justify-between">
          <h2 id="eaten" className="font-display text-lg font-semibold">
            Eaten today
          </h2>
          {xpToday ? <span className="text-sm font-semibold text-gold">+{xpToday} XP today</span> : null}
        </div>
        {view.todays.length === 0 ? (
          <button type="button" onClick={() => openNew()} className="flex w-full items-center gap-3 rounded-3xl border-2 border-dashed border-line p-4 text-left">
            <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-primary-soft font-display text-2xl text-primary">+</span>
            <span>
              <span className="block font-display font-semibold">Nothing logged yet today</span>
              <span className="text-sm text-ink-2">What’s your first fruit?</span>
            </span>
          </button>
        ) : (
          <ul className="overflow-hidden rounded-3xl border border-line bg-surface shadow-card">
            {view.todays.map((l, i) => {
              const f = getFruit(l.fruitId);
              if (!f) return null;
              const xp = state.xp.perLog[l.id]?.total ?? 0;
              return (
                <li key={l.id} className={i ? 'border-t border-line' : ''}>
                  <button type="button" onClick={() => openEdit(l)} className="flex min-h-16 w-full items-center gap-3 px-3 py-2 text-left">
                    <span className="sr-only">Edit</span>
                    <div className="size-11 shrink-0">
                      <FruitArt art={f.art} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold">{f.name}</p>
                      <p className="text-sm text-ink-2">
                        {formatServings(l.servings)} serving{l.servings === 1 ? '' : 's'} · {FORM_LABELS[l.form].toLowerCase()}
                      </p>
                    </div>
                    <span className="text-sm font-semibold text-gold">{xp ? `+${xp}` : ''}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {view.suggestion && (
        <section aria-labelledby="trynext">
          <div className="mb-2 flex items-baseline justify-between">
            <h2 id="trynext" className="font-display text-lg font-semibold">
              Try next
            </h2>
            <Link to="/progress" className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-primary">
              More ideas
            </Link>
          </div>
          <TryNextCard fruitId={view.suggestion.fruitId} reasons={view.suggestion.reasons} />
        </section>
      )}

      <Link to="/atlas" className="block rounded-3xl border border-line bg-surface p-4 shadow-card active:scale-[0.99]">
        <div className="flex items-baseline justify-between">
          <h2 className="font-display text-lg font-semibold">Your Atlas</h2>
          <span className="text-sm font-semibold text-ink-2">{pct}% collected</span>
        </div>
        <p className="mt-1 font-display text-3xl font-semibold">
          {state.coverage.overall.discovered}
          <span className="text-lg text-ink-2"> / {state.coverage.overall.total} fruits</span>
        </p>
        <div className="mt-2 h-3 overflow-hidden rounded-full bg-surface-2" role="progressbar" aria-valuemin={0} aria-valuemax={state.coverage.overall.total} aria-valuenow={state.coverage.overall.discovered} aria-label="Fruits discovered">
          <m.div className="h-full rounded-full bg-[linear-gradient(90deg,var(--leaf),var(--gold))]" initial={false} animate={{ width: `${Math.max(pct, 2)}%` }} transition={{ type: 'spring', stiffness: 120, damping: 20 }} />
        </div>
      </Link>

      {view.recent.length > 0 && (
        <section aria-labelledby="recent">
          <h2 id="recent" className="mb-2 font-display text-lg font-semibold">
            Recently discovered
          </h2>
          <ul className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
            {view.recent.map((fruitId) => {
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

      {view.waiting.length > 0 && (
        <section aria-labelledby="waiting" className="pb-2">
          <div className="mb-2 flex items-baseline justify-between">
            <h2 id="waiting" className="font-display text-lg font-semibold">
              Still to discover
            </h2>
            <Link to="/atlas?show=undiscovered" className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-primary">
              See all {state.coverage.overall.total - state.coverage.overall.discovered}
            </Link>
          </div>
          <ul className="grid grid-cols-4 gap-2">
            {view.waiting.map((f) => (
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

function GoalPrompt({ today }: { today: string }) {
  return (
    <div>
      <h2 className="font-display text-lg font-semibold leading-tight">How many servings a day feels right?</h2>
      <div className="mt-2 flex flex-wrap gap-1.5" role="group" aria-label="Daily goal">
        {[1, 2, 3, 4, 5, 6, 7].map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => void setDailyGoal(n, today)}
            aria-label={`${n} serving${n === 1 ? '' : 's'} a day`}
            className={`grid size-11 place-items-center rounded-full border-2 font-display font-semibold ${n === 3 ? 'border-dashed border-primary' : 'border-line bg-bg'}`}
          >
            {n}
          </button>
        ))}
      </div>
      <p className="mt-1 text-xs text-ink-2">3 is a good start. You can change it any time.</p>
    </div>
  );
}

/** Last week's recap as a slim banner; the full recap opens in a sheet. */
function RecapBanner({ recap, onDone }: { recap: WeeklyRecap; onDone: () => void }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <section aria-labelledby="recap" className="flex items-center gap-2.5 rounded-2xl border border-gold/30 bg-gold-soft py-2 pr-0.5 pl-3.5">
        <span className="text-gold">
          <CalendarIcon />
        </span>
        <div className="min-w-0 flex-1">
          <h2 id="recap" className="font-display leading-tight font-semibold">
            Your week, {weekRangeLabel(recap)}
          </h2>
          <p className="text-sm text-ink-2">
            {formatServings(recap.servings)} servings · {recap.distinctFruits} fruit{recap.distinctFruits === 1 ? '' : 's'} · +{recap.xp} XP
          </p>
        </div>
        <button type="button" onClick={() => setOpen(true)} aria-label="See recap" className="grid size-11 shrink-0 place-items-center rounded-xl text-gold">
          <ChevronIcon />
        </button>
        <button type="button" onClick={onDone} aria-label="Dismiss weekly recap" className="grid size-11 shrink-0 place-items-center rounded-xl text-ink-2">
          <CloseIcon />
        </button>
      </section>
      <Sheet open={open} onClose={() => setOpen(false)} label="Your week">
        <div className="overflow-y-auto px-4 pt-3 pb-4">
          <p className="text-xs font-bold tracking-wide text-ink-2 uppercase">Your week</p>
          <h2 className="font-display text-xl font-semibold">{weekRangeLabel(recap)}</h2>
          <div className="mt-3">
            <RecapView recap={recap} />
          </div>
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              onDone();
            }}
            className="mt-5 min-h-13 w-full rounded-2xl bg-primary py-3 font-display text-lg font-semibold text-primary-ink"
          >
            Done
          </button>
        </div>
      </Sheet>
    </>
  );
}

export function TryNextCard({ fruitId, reasons }: { fruitId: string; reasons: string[] }) {
  const f = getFruit(fruitId);
  if (!f) return null;
  return (
    <Link to={`/atlas/${f.id}?seen=1`} className="flex items-center gap-3 rounded-3xl border border-line bg-surface p-3 shadow-card active:scale-[0.99]">
      <div className="size-16 shrink-0">
        <FruitArt art={f.art} silhouette />
      </div>
      <div className="min-w-0">
        <p className="font-display text-lg font-semibold">{f.name}</p>
        <p className="text-sm text-ink-2">{reasons.join(' · ')}</p>
      </div>
    </Link>
  );
}
