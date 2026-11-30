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
    >
      <AnimatePresence initial={false}>
        {toasts.map((t) => (
          <m.div
            key={t.id}
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.96, pointerEvents: 'none' }}
            transition={{ type: 'spring', stiffness: 420, damping: 32 }}
            className={`pointer-events-auto flex w-full max-w-sm items-center gap-3 rounded-2xl border px-3 py-2.5 shadow-card ${
              t.tone === 'discovery' ? 'border-gold bg-gold-soft' : 'border-line bg-surface'
            }`}
          >
            {t.art && (
              <div className="size-11 shrink-0">
                <FruitArt art={t.art} silhouette={t.silhouette} />
              </div>
            )}
            <button type="button" className="min-w-0 flex-1 text-left" onClick={() => dismiss(t.id)}>
              <p className="font-display text-[15px] font-semibold leading-tight">{t.title}</p>
              {t.body && <p className="line-clamp-2 text-sm text-ink-2">{t.body}</p>}
            </button>
            {t.action && (
              <button
                type="button"
                className="min-h-11 shrink-0 rounded-xl px-3 font-display text-sm font-semibold text-primary"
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
