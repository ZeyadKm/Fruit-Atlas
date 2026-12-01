import { AnimatePresence, m } from 'motion/react';
import { useEffect, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { isTopLayer, pushLayer } from './modalLayer';

interface Props {
  open: boolean;
  onClose: () => void;
  label: string;
  children: ReactNode;
}

/** Bottom sheet dialog. Escape and backdrop tap close it; focus moves inside on open and stays there. */
export function Sheet({ open, onClose, label, children }: Props) {
  const panel = useRef<HTMLDivElement>(null);
  const layer = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  });

  useEffect(() => {
    if (!open || !layer.current) return;
    const el = layer.current;
    const release = pushLayer(el);
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && isTopLayer(el) && closeRef.current();
    window.addEventListener('keydown', onKey);
    const prev = document.activeElement as HTMLElement | null;
    requestAnimationFrame(() => (panel.current?.querySelector<HTMLElement>('[data-autofocus]') ?? panel.current)?.focus({ preventScroll: true }));
    return () => {
      window.removeEventListener('keydown', onKey);
      release();
      prev?.focus?.({ preventScroll: true });
    };
  }, [open]);

  return createPortal(
    <AnimatePresence>
      {open && (
        // pointer-events-none on the wrapper: while the sheet animates away, taps reach the page.
        <div ref={layer} className="pointer-events-none fixed inset-0 z-40 flex items-end justify-center">
          <m.button
            type="button"
            aria-label="Close"
            className="pointer-events-auto absolute inset-0 bg-black/35"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, pointerEvents: 'none' }}
            onClick={onClose}
          />
          <m.div
            ref={panel}
            role="dialog"
            aria-modal="true"
            aria-label={label}
            tabIndex={-1}
            className="safe-bottom pointer-events-auto relative flex max-h-[92dvh] w-full max-w-lg flex-col rounded-t-[28px] border border-line bg-surface shadow-card outline-none"
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%', pointerEvents: 'none' }}
            transition={{ type: 'spring', stiffness: 380, damping: 36 }}
          >
            <div className="mx-auto mt-2.5 h-1.5 w-10 rounded-full bg-line" aria-hidden />
            {children}
          </m.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
