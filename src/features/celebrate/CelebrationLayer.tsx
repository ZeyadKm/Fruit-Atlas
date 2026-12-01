import { AnimatePresence, m, useReducedMotion } from 'motion/react';
import { useCallback, useEffect, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import { FruitArt } from '../../art/FruitArt';
import { fruitNumber, getFruit } from '../../catalog';
import { RARITIES } from '../../catalog/types';
import { getAchievement, RANKS } from '../../engine';
import { haptic } from '../../lib/haptics';
import { playSound } from '../../lib/sound';
import { undoLogs } from '../../state/actions';
import { useCelebrations, type Celebration } from '../../state/celebrations';
import { CheckIcon } from '../../ui/icons';
import { pushLayer } from '../../ui/modalLayer';
import { RarityChip } from '../../ui/RarityChip';
import { Medal } from '../../ui/Medal';

const AUTO_CLOSE_MS = 5000;

/**
 * Plays queued celebrations one at a time, full screen, over the page. Tap anywhere,
 * Escape, or Enter on the dialog continues. Focus moves into the dialog and stays there;
 * once a keyboard user presses Tab, nothing advances on its own.
 */
export function CelebrationLayer() {
  const { queue, next } = useCelebrations();
  const current = queue[0];
  const open = !!current;
  const root = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDivElement | null>(null);
  const held = useRef(false);

  useEffect(() => {
    if (!open || !root.current) return;
    held.current = false;
    const prev = document.activeElement as HTMLElement | null;
    const release = pushLayer(root.current);
    return () => {
      release();
      prev?.focus?.({ preventScroll: true });
    };
  }, [open]);

  useEffect(() => {
    if (!current) return;
    const t = setTimeout(() => !held.current && next(), AUTO_CLOSE_MS);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') next();
      else if ((e.key === 'Enter' || e.key === ' ') && e.target === dialog.current) {
        e.preventDefault();
        next();
      } else if (e.key === 'Tab') held.current = true;
    };
    window.addEventListener('keydown', onKey);
    return () => {
      clearTimeout(t);
      window.removeEventListener('keydown', onKey);
    };
  }, [current, next]);

  // Focus each dialog as it mounts (AnimatePresence swaps them one after another).
  const focusOnMount = useCallback((el: HTMLDivElement | null) => {
    dialog.current = el;
    el?.focus({ preventScroll: true });
  }, []);

  return createPortal(
    <div ref={root}>
      <AnimatePresence mode="wait">
        {current && (
          <m.div
            key={JSON.stringify(current)}
            ref={focusOnMount}
            tabIndex={-1}
            role="alertdialog"
            aria-modal="true"
            aria-label={labelFor(current)}
            className="fixed inset-0 z-[60] flex flex-col items-center justify-center bg-[rgb(20_12_28/0.72)] px-6 outline-none backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            // A fading celebration takes no taps, so a quick double tap can't skip the next one unseen.
            exit={{ opacity: 0, pointerEvents: 'none' }}
            onClick={next}
          >
            {current.kind === 'discovery' && <Discovery c={current} />}
            {current.kind === 'level' && <LevelUp c={current} />}
            {current.kind === 'achievement' && <Achievement c={current} />}
            {current.kind === 'goal' && <Goal c={current} />}
            <p className="absolute bottom-[max(env(safe-area-inset-bottom),1.5rem)] text-sm font-semibold text-white/70">Tap to continue</p>
          </m.div>
        )}
      </AnimatePresence>
    </div>,
    document.body,
  );
}

/** 1st, 2nd, 3rd, 4th … 11th, 12th, 13th … 21st. */
export function ordinal(n: number): string {
  const tens = n % 100;
  const suffix = tens >= 11 && tens <= 13 ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' } as Record<number, string>)[n % 10] ?? 'th';
  return `${n}${suffix}`;
}

function labelFor(c: Celebration): string {
  switch (c.kind) {
    case 'discovery':
      return `New discovery: ${getFruit(c.fruitId)?.name ?? 'a fruit'}, number ${c.n} in your Atlas${c.levelUp ? `, level ${c.levelUp} reached` : ''}`;
    case 'level':
      return `Level up! You reached level ${c.level}${c.rank ? `, rank ${c.rank}` : ''}`;
    case 'achievement':
      return `Achievement unlocked: ${c.ids.map((a) => a.name).join(', ')}`;
    case 'goal':
      return `Daily goal reached: ${c.servings} servings`;
  }
}

function Discovery({ c }: { c: Extract<Celebration, { kind: 'discovery' }> }) {
  const fruit = getFruit(c.fruitId);
  const reduce = useReducedMotion();
  const big = fruit ? RARITIES.indexOf(fruit.rarity) >= 2 : false;
  useEffect(() => {
    haptic(big ? [20, 50, 20, 50, 40] : [18, 40, 18]);
    playSound(big ? 'fanfare' : 'discover');
  }, [big]);
  if (!fruit) return null;
  const glow = `var(--rar-${fruit.rarity})`;
  return (
    <>
      {big && !reduce && <Confetti />}
      <div className="relative z-10 [perspective:900px]">
        <m.div
          className="relative h-72 w-56 [transform-style:preserve-3d]"
          initial={reduce ? { opacity: 0 } : { rotateY: 0, scale: 0.8 }}
          animate={reduce ? { opacity: 1 } : { rotateY: 180, scale: 1 }}
          transition={reduce ? { duration: 0.3 } : { rotateY: { delay: 0.35, duration: 0.7, ease: [0.3, 1.4, 0.5, 1] }, scale: { duration: 0.35 } }}
        >
          {/* back: silhouette */}
          {!reduce && (
            <div className="absolute inset-0 flex flex-col items-center justify-center rounded-3xl border-4 border-line bg-surface p-4 [backface-visibility:hidden]">
              <FruitArt art={fruit.art} silhouette />
              <p className="font-display text-xl font-semibold text-ink-2">???</p>
            </div>
          )}
          {/* front: the fruit */}
          <div
            className="absolute inset-0 flex flex-col items-center justify-center rounded-3xl border-4 bg-surface p-4 [backface-visibility:hidden]"
            style={{ borderColor: glow, boxShadow: `0 0 0 6px color-mix(in srgb, ${glow} 25%, transparent), 0 26px 60px -14px color-mix(in srgb, ${glow} 70%, transparent)`, transform: reduce ? undefined : 'rotateY(180deg)' }}
          >
            {fruitNumber(fruit.id) && <span className="absolute top-3 left-3 rounded-lg bg-surface-2 px-2 py-0.5 text-xs leading-5 font-bold text-ink-2 tabular-nums">{fruitNumber(fruit.id)}</span>}
            <div className="w-40">
              <FruitArt art={fruit.art} title={fruit.name} />
            </div>
            <p className="mt-1 text-center font-display text-2xl font-semibold leading-tight">{fruit.name}</p>
            <div className="mt-1.5">
              <RarityChip rarity={fruit.rarity} />
            </div>
          </div>
        </m.div>
      </div>
      <m.div className="relative z-10 mt-6 max-w-xs text-center" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: reduce ? 0.1 : 1 }}>
        <h2 className="font-display text-xl font-semibold text-white">
          New discovery! Your {ordinal(c.n)}{c.xp ? ` · +${c.xp} XP` : ''}
        </h2>
        {c.levelUp && <p className="mt-2 inline-flex rounded-full bg-gold-soft px-3 py-1 font-display font-semibold text-gold">Level {c.levelUp} reached</p>}
        {fruit.facts[0] && <p className="mt-2 text-white/80">{fruit.facts[0]}</p>}
        {c.undoIds && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              void undoLogs(c.undoIds!);
            }}
            className="mt-4 min-h-11 rounded-full px-4 text-sm font-semibold text-white/85 underline underline-offset-2"
          >
            Logged by mistake? Undo
          </button>
        )}
      </m.div>
    </>
  );
}

function LevelUp({ c }: { c: Extract<Celebration, { kind: 'level' }> }) {
  const reduce = useReducedMotion();
  useEffect(() => {
    haptic([25, 60, 25, 60, 60]);
    playSound('fanfare');
  }, []);
  const nextRank = RANKS.find((r) => r.minLevel > c.level);
  return (
    <>
      {!reduce && <Confetti />}
      <m.div
        className="relative z-10 grid size-44 place-items-center rounded-full border-8 border-[var(--gold)] bg-surface shadow-[0_26px_60px_-14px_color-mix(in_srgb,var(--gold)_70%,transparent)]"
        initial={reduce ? { opacity: 0 } : { scale: 0.3, rotate: -30 }}
        animate={reduce ? { opacity: 1 } : { scale: 1, rotate: 0 }}
        transition={{ type: 'spring', stiffness: 260, damping: 18 }}
      >
        <div className="text-center">
          {c.rankEmoji && <div className="text-4xl" aria-hidden>{c.rankEmoji}</div>}
          <div className="font-display text-6xl font-semibold leading-none">{c.level}</div>
        </div>
      </m.div>
      <h2 className="relative z-10 mt-6 text-center font-display text-2xl font-semibold text-white">
        {c.rank ? `You’re now a ${c.rank}!` : `Level ${c.level}!`}
      </h2>
      <p className="relative z-10 mt-1 text-center text-white/80">
        {nextRank ? `Next rank: ${nextRank.name}, at level ${nextRank.minLevel}.` : 'You’ve reached the top rank. Every new fruit still counts.'}
      </p>
    </>
  );
}

function Achievement({ c }: { c: Extract<Celebration, { kind: 'achievement' }> }) {
  const reduce = useReducedMotion();
  useEffect(() => {
    haptic([20, 40, 60]);
    playSound('fanfare');
  }, []);
  const first = c.ids[0];
  if (!first) return null;
  return (
    <>
      {!reduce && <Confetti />}
      <m.div className="relative z-10" initial={reduce ? { opacity: 0 } : { scale: 0.2, rotate: 20 }} animate={reduce ? { opacity: 1 } : { scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 260, damping: 14 }}>
        <Medal id={first.id} tier={first.tier} size={150} />
      </m.div>
      <h2 className="relative z-10 mt-5 text-center font-display text-2xl font-semibold text-white">Badge unlocked: {first.name}</h2>
      {getAchievement(first.id)?.description && <p className="relative z-10 mt-1 max-w-xs text-center text-white/80">{getAchievement(first.id)!.description}</p>}
      {c.ids.length > 1 && <p className="relative z-10 mt-1 text-center text-white/80">Also: {c.ids.slice(1).map((a) => a.name).join(', ')}</p>}
    </>
  );
}

function Goal({ c }: { c: Extract<Celebration, { kind: 'goal' }> }) {
  useEffect(() => haptic([15, 30, 15]), []);
  return (
    <>
      <div className="grid size-40 place-items-center rounded-full border-8 border-[var(--leaf)] bg-surface text-leaf">
        <CheckIcon className="size-16" />
      </div>
      <p className="mt-5 font-display text-2xl font-semibold text-white">Daily goal reached!</p>
      <p className="mt-1 text-white/80">
        {c.servings} of {c.goal} servings today. Lovely.
      </p>
    </>
  );
}

const CONFETTI_COLORS = ['#e04a3a', '#f2b632', '#4d9a52', '#3b7fd9', '#9b5de5', '#f08a2c', '#ff8fb1'];

function Confetti() {
  const pieces = useMemo(
    () =>
      Array.from({ length: 36 }, (_, i) => {
        // Deterministic spread so the burst looks even.
        const angle = (i / 36) * Math.PI * 2;
        const dist = 140 + ((i * 47) % 110);
        return {
          x: Math.cos(angle) * dist,
          y: Math.sin(angle) * dist * 0.8 - 60,
          r: ((i * 73) % 360) - 180,
          c: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
          w: 6 + (i % 3) * 3,
          delay: (i % 6) * 0.02,
        };
      }),
    [],
  );
  return (
    <div className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden" aria-hidden>
      {pieces.map((p, i) => (
        <m.span
          key={i}
          className="absolute block rounded-sm"
          style={{ width: p.w, height: p.w * 1.6, background: p.c }}
          initial={{ x: 0, y: 0, opacity: 1, rotate: 0 }}
          animate={{ x: p.x, y: [0, p.y, p.y + 260], opacity: [1, 1, 0], rotate: p.r * 3 }}
          transition={{ duration: 1.8, delay: 0.5 + p.delay, ease: 'easeOut' }}
        />
      ))}
    </div>
  );
}
