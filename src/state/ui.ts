import { create } from 'zustand';
import type { LogEntry } from '../db/db';

interface LogSheetState {
  open: boolean;
  /** Pre-selected fruit (quick-pick) — skips straight to the details step. */
  fruitId: string | null;
  /** Existing entry being edited. */
  editing: LogEntry | null;
  openNew: (fruitId?: string) => void;
  openEdit: (entry: LogEntry) => void;
  close: () => void;
}

export const useLogSheet = create<LogSheetState>((set) => ({
  open: false,
  fruitId: null,
  editing: null,
  openNew: (fruitId) => set({ open: true, fruitId: fruitId ?? null, editing: null }),
  openEdit: (entry) => set({ open: true, fruitId: entry.fruitId, editing: entry }),
  close: () => set({ open: false }),
}));
