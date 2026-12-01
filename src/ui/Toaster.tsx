import { AnimatePresence, m } from 'motion/react';
import { FruitArt } from '../art/FruitArt';
import { useToasts } from './toast';

export function Toaster() {
  const { toasts, dismiss } = useToasts();
  return (
    <div
      className="pointer-events-none fixed inset-x-0 bottom-0 z-50 flex flex-col items-center gap-2 px-4 pb-[calc(env(safe-area-inset-bottom)+104px)]"
      aria-live="polite"
      role="status"
      aria-label="Notifications"
    >
      <AnimatePresence initial={false}>
        {toasts.map((t) => (
          <m.div
            key={t.id}
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.96, pointerEvents: 'none' }}
            transition={{ type: 'spring', stiffness: 420, damping: 32 }}
            // Taps pass through the toast to the app beneath; only its action catches them.
            className={`pointer-events-none flex w-full max-w-sm items-center gap-3 rounded-2xl border px-3 py-2.5 shadow-card ${
              t.tone === 'discovery' ? 'border-gold/50 bg-gold-soft' : 'border-line bg-surface'
            }`}
          >
            {t.art && (
              <div className="size-11 shrink-0">
                <FruitArt art={t.art} silhouette={t.silhouette} />
              </div>
            )}
            <div className="min-w-0 flex-1">
              <p className="font-display text-[15px] font-semibold leading-tight text-pretty">{t.title}</p>
              {t.body && <p className={`line-clamp-2 text-sm text-pretty ${t.tone === 'discovery' ? 'text-ink/75' : 'text-ink-2'}`}>{t.body}</p>}
            </div>
            {t.action && (
              <button
                type="button"
                className="pointer-events-auto min-h-11 shrink-0 rounded-xl px-3 font-display text-sm font-semibold text-primary"
                onClick={() => {
                  t.action?.run();
                  dismiss(t.id);
                }}
              >
                {t.action.label}
              </button>
            )}
          </m.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
