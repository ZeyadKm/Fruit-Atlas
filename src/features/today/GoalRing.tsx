import { motion } from 'motion/react';
import { formatServings } from '../../state/actions';

/** Daily goal ring: fills toward the goal, turns into a check when met. */
export function GoalRing({ servings, goal, size = 112 }: { servings: number; goal: number; size?: number }) {
  const r = 44;
  const c = 2 * Math.PI * r;
  const frac = Math.min(servings / Math.max(goal, 1), 1);
  const met = servings >= goal && servings > 0;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }} role="img" aria-label={`${formatServings(servings)} of ${goal} servings today${met ? ', goal reached' : ''}`}>
      <svg viewBox="0 0 100 100" width={size} height={size} className="-rotate-90">
        <circle cx="50" cy="50" r={r} fill="none" stroke="var(--surface-2)" strokeWidth="10" />
        <motion.circle
          cx="50"
          cy="50"
          r={r}
          fill="none"
          stroke={met ? 'var(--leaf)' : 'var(--primary)'}
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={c}
          initial={false}
          animate={{ strokeDashoffset: c * (1 - frac) }}
          transition={{ type: 'spring', stiffness: 90, damping: 18 }}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">
        {met ? (
          <motion.div initial={{ scale: 0.4 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 400, damping: 14 }}>
            <div className="font-display text-3xl leading-none text-leaf">✓</div>
            <div className="mt-0.5 text-[11px] font-bold text-leaf">
              {formatServings(servings)}/{goal}
            </div>
          </motion.div>
        ) : (
          <div>
            <div className="font-display text-2xl leading-none font-semibold">
              {formatServings(servings)}
              <span className="text-base text-ink-2">/{goal}</span>
            </div>
            <div className="mt-0.5 text-[11px] font-bold text-ink-2">servings</div>
          </div>
        )}
      </div>
    </div>
  );
}
