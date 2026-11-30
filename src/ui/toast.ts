import { create } from 'zustand';
import type { FruitArtSpec } from '../catalog/types';

export interface Toast {
  id: number;
  title: string;
  body?: string;
  art?: FruitArtSpec;
  /** Show the art as a silhouette (undiscovered fruit). */
  silhouette?: boolean;
  tone?: 'default' | 'discovery';
  action?: { label: string; run: () => void };
  /** ms; 0 = sticky until dismissed */
  duration?: number;
}

interface ToastState {
  toasts: Toast[];
  push: (t: Omit<Toast, 'id'>) => number;
  dismiss: (id: number) => void;
}

let next = 1;

export const useToasts = create<ToastState>((set, get) => ({
  toasts: [],
  push: (t) => {
    const id = next++;
    // Only the latest action (e.g. Undo) is meaningful: drop older toasts that offer one.
    const kept = t.action ? get().toasts.filter((x) => !x.action) : get().toasts;
    // Keep the stack short: newest three.
    set({ toasts: [...kept, { ...t, id }].slice(-3) });
    const duration = t.duration ?? 3200;
    if (duration > 0) setTimeout(() => get().dismiss(id), duration);
    return id;
  },
  dismiss: (id) => set({ toasts: get().toasts.filter((t) => t.id !== id) }),
}));

export const toast = (t: Omit<Toast, 'id'>) => useToasts.getState().push(t);
