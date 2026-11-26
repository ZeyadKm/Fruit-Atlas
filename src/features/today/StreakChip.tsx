import { useState } from 'react';
import { Link } from 'react-router';
import { FREEZE_EVERY_DAYS, MAX_FREEZES, type StreakState } from '../../engine';
import { Sheet } from '../../ui/Sheet';

export function StreakChip({ streak }: { streak: StreakState }) {
  const [open, setOpen] = useState(false);
  const label = `${streak.current}-day streak${streak.freezes ? `, ${streak.freezes} freeze${streak.freezes === 1 ? '' : 's'} saved` : ''}${streak.onVacation ? ', on vacation' : ''}`;
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} aria-label={label} className="flex min-h-11 items-center gap-1.5 rounded-full border border-line bg-surface px-3 shadow-card">
        <span aria-hidden className={streak.current ? '' : 'grayscale'}>
          {streak.onVacation ? '🏖️' : '🔥'}
        </span>
        <span className="font-display font-semibold">{streak.current}</span>
        {streak.freezes > 0 && (
          <span aria-hidden className="text-sm">
            {'❄️'.repeat(streak.freezes)}
          </span>
        )}
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} label="Your streak">
        <div className="px-4 pt-3 pb-4">
          <h2 className="font-display text-xl font-semibold">
            {streak.current ? `${streak.current}-day streak 🔥` : 'Start a streak today 🌱'}
          </h2>
          <p className="mt-1 text-ink-2">Log at least one fruit a day to keep it going. Your best so far: {streak.best} day{streak.best === 1 ? '' : 's'}.</p>
          <ul className="mt-4 space-y-2 text-sm">
            <li className="rounded-2xl bg-surface-2 px-4 py-3">
              <b>❄️ Freezes:</b> every {FREEZE_EVERY_DAYS} days in a row earns one (you can save {MAX_FREEZES}). A missed day uses one automatically. You have {streak.freezes}.
            </li>
            <li className="rounded-2xl bg-surface-2 px-4 py-3">
              <b>🏖️ Vacation mode:</b> going somewhere without fruit? Pause your streak in <Link to="/me" className="font-semibold text-primary underline" onClick={() => setOpen(false)}>Me → Preferences</Link>.
            </li>
            <li className="rounded-2xl bg-surface-2 px-4 py-3">
              <b>No pressure:</b> missing a day never takes away XP, levels or badges.
            </li>
          </ul>
        </div>
      </Sheet>
    </>
  );
}
