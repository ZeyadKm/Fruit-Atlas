import { create } from 'zustand';

export type Celebration =
  | { kind: 'discovery'; fruitId: string; n: number; xp?: number; /** Entries to remove if the user taps Undo on the reveal. */ undoIds?: string[] }
  | { kind: 'level'; level: number; rank?: string; rankEmoji?: string }
  | { kind: 'achievement'; ids: { id: string; tier: string; name: string }[]; big: boolean }
  | { kind: 'goal'; servings: number; goal: number };

interface CelebrationState {
  queue: Celebration[];
  enqueue: (items: Celebration[]) => void;
  next: () => void;
  clear: () => void;
}

export const useCelebrations = create<CelebrationState>((set, get) => ({
  queue: [],
  enqueue: (items) => set({ queue: [...get().queue, ...items] }),
  next: () => set({ queue: get().queue.slice(1) }),
  clear: () => set({ queue: [] }),
}));

export const celebrate = (items: Celebration[]) => useCelebrations.getState().enqueue(items);
