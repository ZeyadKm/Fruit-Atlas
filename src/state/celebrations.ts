import { create } from 'zustand';
import { toast, type Toast } from '../ui/toast';

export type Celebration =
  | {
      kind: 'discovery';
      fruitId: string;
      n: number;
      xp?: number;
      /** Entries to remove if the user taps Undo on the reveal. */
      undoIds?: string[];
      /** A level reached by the same log, shown on the reveal instead of its own screen. */
      levelUp?: number;
    }
  | { kind: 'level'; level: number; rank?: string; rankEmoji?: string }
  | { kind: 'achievement'; ids: { id: string; tier: string; name: string }[]; big: boolean }
  | { kind: 'goal'; servings: number; goal: number };

type ToastSpec = Omit<Toast, 'id'>;

interface CelebrationState {
  queue: Celebration[];
  /** Shown once the queue has played out (the log's toast, with Undo). */
  after: ToastSpec | null;
  enqueue: (items: Celebration[], after?: ToastSpec) => void;
  next: () => void;
  /** Drop everything, including the pending toast (used by Undo). */
  clear: () => void;
}

export const useCelebrations = create<CelebrationState>((set, get) => ({
  queue: [],
  after: null,
  enqueue: (items, after) => set({ queue: [...get().queue, ...items], after: after ?? get().after }),
  next: () => {
    const { queue, after } = get();
    const rest = queue.slice(1);
    set({ queue: rest, after: rest.length ? after : null });
    if (!rest.length && after) toast(after);
  },
  clear: () => set({ queue: [], after: null }),
}));

export const celebrate = (items: Celebration[], after?: ToastSpec) => useCelebrations.getState().enqueue(items, after);
