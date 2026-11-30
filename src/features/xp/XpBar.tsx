import { m } from 'motion/react';
import { useState } from 'react';
import { RARITY_LABELS } from '../../catalog/types';
import { FORM_LABELS, FORMS } from '../../db/db';
import {
  ACHIEVEMENT_XP,
  BACKFILL_DISCOVERY_XP,
  BASE_FIRST_SERVING_XP,
  BASE_SECOND_SERVING_XP,
  DISCOVERY_XP,
  FORM_MULTIPLIERS,
  RANKS,
  VARIETY_BONUSES,
  type LevelInfo,
} from '../../engine';
import { Sheet } from '../../ui/Sheet';

/** Level, rank and progress to the next level. Tap to learn how XP works. */
export function XpBar({ level, compact = false }: { level: LevelInfo; compact?: boolean }) {
  const [open, setOpen] = useState(false);
  const pct = Math.round(level.progress * 100);
  return (
    <>
      {compact ? (
        <button type="button" onClick={() => setOpen(true)} className="flex min-h-11 w-full items-center gap-2.5 text-left">
          <span className="shrink-0 font-display text-sm font-semibold">
            <span aria-hidden>{level.rank.emoji}</span> Level {level.level} · {level.rank.name}
          </span>
          <span className="h-2 min-w-0 flex-1 overflow-hidden rounded-full bg-surface-2">
            <m.span
              className="block h-full rounded-full bg-[linear-gradient(90deg,var(--gold),var(--primary))]"
              initial={false}
              animate={{ width: `${Math.max(pct, 3)}%` }}
              transition={{ type: 'spring', stiffness: 110, damping: 18 }}
            />
          </span>
          <span className="shrink-0 text-xs font-semibold text-ink-2">{level.xpToNext} XP to go</span>
          <span className="sr-only">(How XP works)</span>
        </button>
      ) : (
      <button type="button" onClick={() => setOpen(true)} className="block w-full text-left">
        <div className="flex items-baseline justify-between gap-2">
          <span className="font-display text-sm font-semibold">
            <span aria-hidden>{level.rank.emoji}</span> Level {level.level} · {level.rank.name}
          </span>
          <span className="text-xs font-semibold text-ink-2">
            {level.xpIntoLevel} / {level.xpForLevel} XP
          </span>
          <span className="sr-only">(How XP works)</span>
        </div>
        <div className="mt-1.5 h-3 overflow-hidden rounded-full bg-surface-2">
          <m.div
            className="h-full rounded-full bg-[linear-gradient(90deg,var(--gold),var(--primary))]"
            initial={false}
            animate={{ width: `${Math.max(pct, 3)}%` }}
            transition={{ type: 'spring', stiffness: 110, damping: 18 }}
          />
        </div>
      </button>
      )}
      <Sheet open={open} onClose={() => setOpen(false)} label="How XP works">
        <XpExplainer level={level} />
      </Sheet>
    </>
  );
}

function XpExplainer({ level }: { level: LevelInfo }) {
  const next = RANKS.find((r) => r.minLevel > level.level);
  return (
    <div className="max-h-[82dvh] overflow-y-auto px-4 pt-3 pb-4">
      <h2 className="font-display text-xl font-semibold">How XP works</h2>
      <p className="mt-1 text-ink-2">
        You have <b className="text-ink">{level.totalXp} XP</b>. {level.xpToNext} more reaches level {level.level + 1}
        {next ? `; ${next.name} ${next.emoji} starts at level ${next.minLevel}.` : '.'}
      </p>
      <p className="mt-3 rounded-2xl bg-leaf-soft px-4 py-3 text-sm font-semibold text-leaf">Variety earns the most. New fruits are worth far more than repeats.</p>
      <Table
        title="Every fruit you log"
        rows={[
          ['First serving of a fruit today', `+${BASE_FIRST_SERVING_XP}`],
          ['Second serving of the same fruit', `+${BASE_SECOND_SERVING_XP}`],
          ['Third serving or more', '+0'],
          ...VARIETY_BONUSES.map((v): [string, string] => [`${v.distinct} different fruits in one day`, `+${v.xp}`]),
        ]}
      />
      <Table title="First time you eat a fruit" rows={[...(Object.keys(DISCOVERY_XP) as (keyof typeof DISCOVERY_XP)[]).map((r): [string, string] => [RARITY_LABELS[r], `+${DISCOVERY_XP[r]}`]), ['Fruits you ticked during setup', `+${BACKFILL_DISCOVERY_XP}`]]} />
      <Table title="Form (servings XP only)" rows={FORMS.map((f): [string, string] => [FORM_LABELS[f], `×${FORM_MULTIPLIERS[f]}`])} />
      <Table title="Badges" rows={[['Bronze', `+${ACHIEVEMENT_XP.bronze}`], ['Silver', `+${ACHIEVEMENT_XP.silver}`], ['Gold', `+${ACHIEVEMENT_XP.gold}`], ['Secret', `+${ACHIEVEMENT_XP.secret}`]]} />
      <Table title="Ranks" rows={RANKS.map((r): [string, string] => [`${r.emoji} ${r.name}`, `Level ${r.minLevel}+`])} />
      <p className="mt-4 text-sm text-ink-2">You never lose XP for missing a day.</p>
    </div>
  );
}

function Table({ title, rows }: { title: string; rows: [string, string][] }) {
  return (
    <section className="mt-4">
      <h3 className="mb-1 text-xs font-bold tracking-wide text-ink-2 uppercase">{title}</h3>
      <dl className="overflow-hidden rounded-2xl border border-line">
        {rows.map(([k, v], i) => (
          <div key={k} className={`flex items-center justify-between px-4 py-2.5 ${i ? 'border-t border-line' : ''}`}>
            <dt>{k}</dt>
            <dd className="font-display font-semibold">{v}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
