import { useMemo, useState } from 'react';
import { ACHIEVEMENT_XP, achievementSteps, getAchievement, TIER_LABELS, TRACK_LABELS, TRACKS, type AchievementStatus } from '../../engine';
import { dayHeading } from '../../lib/day';
import { useGame } from '../../state/game';
import { Medal } from '../../ui/Medal';
import { Sheet } from '../../ui/Sheet';

/** Tier to show on the medal: the highest unlocked one, or null (locked outline). */
const medalTier = (a: AchievementStatus) => a.tier;

function displayName(a: AchievementStatus) {
  return a.secret && !a.tier ? '???' : a.name;
}

/** "7/10" style progress toward the next tier. */
function progressText(a: AchievementStatus) {
  if (a.complete) return 'Complete';
  if (a.secret && !a.tier) return 'Secret';
  return `${Math.min(a.value, a.nextTarget ?? a.value)}/${a.nextTarget}`;
}

export function Badges() {
  const game = useGame();
  const [open, setOpen] = useState<AchievementStatus | null>(null);

  const view = useMemo(() => {
    if (!game) return undefined;
    const all = game.state.achievements;
    const earnedTiers = all.reduce((n, a) => n + a.unlocked.length, 0);
    const totalTiers = all.reduce((n, a) => n + a.targets.length, 0);
    const closest = all
      .filter((a) => !a.complete && !(a.secret && !a.tier) && a.value > 0)
      .sort((a, b) => b.progress - a.progress || (a.nextTarget ?? 0) - a.value - ((b.nextTarget ?? 0) - b.value))
      .slice(0, 3);
    const byTrack = TRACKS.map((t) => ({ track: t, items: all.filter((a) => a.track === t) }));
    return { all, earnedTiers, totalTiers, closest, byTrack, unlockedCount: all.filter((a) => a.tier).length };
  }, [game]);

  if (!game || !view) return null;

  return (
    <div className="pb-4">
      <header className="pt-2">
        <h1 className="font-display text-3xl font-semibold">Badges</h1>
        <p className="mt-1 text-ink-2">
          <span className="font-semibold text-ink">{view.unlockedCount}</span> of {view.all.length} badges · {view.earnedTiers} of {view.totalTiers} tiers earned
        </p>
      </header>

      {view.closest.length > 0 && (
        <section className="mt-5" aria-labelledby="closest">
          <h2 id="closest" className="mb-2 font-display text-lg font-semibold">
            Closest to unlocking
          </h2>
          <ul className="space-y-2">
            {view.closest.map((a) => (
              <li key={a.id}>
                <button type="button" onClick={() => setOpen(a)} className="flex w-full items-center gap-3 rounded-3xl border border-line bg-surface p-3 text-left shadow-card">
                  <Medal id={a.id} track={a.track} tier={medalTier(a)} size={52} />
                  <div className="min-w-0 flex-1">
                    <p className="font-display font-semibold">
                      {a.name}
                      {a.nextTier && a.tiered ? <span className="text-ink-2"> · {TIER_LABELS[a.nextTier]}</span> : null}
                    </p>
                    <p className="truncate text-sm text-ink-2">{a.hint}</p>
                    <ProgressBar value={a.progress} label={progressText(a)} />
                  </div>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {view.byTrack.map(({ track, items }) => (
        <section key={track} className="mt-6" aria-labelledby={`t-${track}`}>
          <div className="mb-2 flex items-baseline justify-between">
            <h2 id={`t-${track}`} className="font-display text-lg font-semibold">
              {TRACK_LABELS[track]}
            </h2>
            <span className="text-sm text-ink-2">
              {items.filter((a) => a.tier).length}/{items.length}
            </span>
          </div>
          <ul className="grid grid-cols-3 gap-2.5">
            {items.map((a) => (
              <li key={a.id}>
                <button
                  type="button"
                  onClick={() => setOpen(a)}
                  className={`flex h-full w-full flex-col items-center rounded-2xl border bg-surface px-1.5 pt-3 pb-2.5 text-center shadow-card ${a.tier ? 'border-line' : 'border-dashed border-line'}`}
                >
                  <Medal id={a.id} track={a.track} tier={medalTier(a)} size={56} />
                  <span className="mt-1.5 line-clamp-2 text-[13px] leading-tight font-semibold">{displayName(a)}</span>
                  {a.tiered && <TierPips a={a} />}
                  <span className="mt-1 text-[11px] text-ink-2">{progressText(a)}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}

      <Sheet open={!!open} onClose={() => setOpen(null)} label={open ? displayName(open) : 'Badge'}>
        {open && <BadgeDetail a={open} />}
      </Sheet>
    </div>
  );
}

function TierPips({ a }: { a: AchievementStatus }) {
  const have = new Set(a.unlocked.map((u) => u.tier));
  return (
    <span className="mt-1 flex gap-1" aria-hidden>
      {(['bronze', 'silver', 'gold'] as const).map((t) => (
        <span key={t} className="size-2 rounded-full" style={{ background: have.has(t) ? { bronze: '#c98a4b', silver: '#a9b0ba', gold: '#e0b030' }[t] : 'var(--surface-2)', outline: '1px solid var(--line)' }} />
      ))}
    </span>
  );
}

function ProgressBar({ value, label }: { value: number; label: string }) {
  return (
    <div className="mt-1.5 flex items-center gap-2">
      <div className="h-2 flex-1 overflow-hidden rounded-full bg-surface-2">
        <div className="h-full rounded-full bg-[var(--gold)]" style={{ width: `${Math.round(Math.max(value, 0.04) * 100)}%` }} />
      </div>
      <span className="text-xs font-semibold text-ink-2">{label}</span>
    </div>
  );
}

function BadgeDetail({ a }: { a: AchievementStatus }) {
  const def = getAchievement(a.id);
  const steps = def ? achievementSteps(def) : [];
  const unlocked = new Map(a.unlocked.map((u) => [u.tier, u.day]));
  const hidden = a.secret && !a.tier;
  return (
    <div className="px-4 pt-3 pb-4 text-center">
      <div className="mx-auto w-fit">
        <Medal id={a.id} track={a.track} tier={a.tier} size={110} />
      </div>
      <p className="mt-3 text-xs font-bold tracking-wide text-ink-2 uppercase">{TRACK_LABELS[a.track]}</p>
      <h2 className="font-display text-2xl font-semibold">{displayName(a)}</h2>
      <p className="mt-1 text-ink-2">{hidden ? 'A secret badge. Keep exploring to find out what it is.' : a.tier ? a.description : a.hint}</p>
      {!hidden && (
        <ul className="mt-4 space-y-2 text-left">
          {steps.map((s) => {
            const day = unlocked.get(s.tier);
            return (
              <li key={s.tier} className={`flex items-center justify-between rounded-2xl px-4 py-3 ${day ? 'bg-leaf-soft' : 'bg-surface-2'}`}>
                <span className="font-semibold">
                  {TIER_LABELS[s.tier]}
                  {steps.length > 1 || s.target > 1 ? ` · ${s.target}` : ''}
                </span>
                <span className="text-sm text-ink-2">{day ? `Earned ${dayHeading(day).toLowerCase() === 'today' ? 'today' : dayHeading(day)} · +${ACHIEVEMENT_XP[s.tier]} XP` : `+${ACHIEVEMENT_XP[s.tier]} XP`}</span>
              </li>
            );
          })}
        </ul>
      )}
      {!a.complete && !hidden && a.nextTarget !== null && (
        <p className="mt-3 text-sm text-ink-2">
          Progress: {Math.min(a.value, a.nextTarget)} of {a.nextTarget}
        </p>
      )}
    </div>
  );
}
