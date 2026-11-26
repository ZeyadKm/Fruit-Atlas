import { create } from 'zustand';
import { Sheet } from './Sheet';

interface ConfirmRequest {
  title: string;
  body: string;
  confirmLabel: string;
  cancelLabel: string;
  resolve: (ok: boolean) => void;
}

const useConfirmStore = create<{ req: ConfirmRequest | null; set: (r: ConfirmRequest | null) => void }>((set) => ({
  req: null,
  set: (req) => set({ req }),
}));

/** Promise-based confirmation sheet. */
export function confirm(opts: { title: string; body: string; confirmLabel?: string; cancelLabel?: string }): Promise<boolean> {
  return new Promise((resolve) =>
    useConfirmStore.getState().set({ confirmLabel: 'Continue', cancelLabel: 'Cancel', ...opts, resolve }),
  );
}

export function ConfirmHost() {
  const { req, set } = useConfirmStore();
  const done = (ok: boolean) => {
    req?.resolve(ok);
    set(null);
  };
  return (
    <Sheet open={!!req} onClose={() => done(false)} label={req?.title ?? 'Confirm'}>
      {req && (
        <div className="px-4 pt-3 pb-2">
          <h2 className="font-display text-xl font-semibold">{req.title}</h2>
          <p className="mt-1 text-ink-2">{req.body}</p>
          <div className="mt-5 space-y-2">
            <button type="button" data-autofocus onClick={() => done(false)} className="min-h-14 w-full rounded-2xl bg-primary font-display text-lg font-semibold text-primary-ink">
              {req.cancelLabel}
            </button>
            <button type="button" onClick={() => done(true)} className="min-h-12 w-full rounded-2xl border-2 border-line font-display font-semibold">
              {req.confirmLabel}
            </button>
          </div>
        </div>
      )}
    </Sheet>
  );
}
