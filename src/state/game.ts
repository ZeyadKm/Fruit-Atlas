import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useMemo, useState } from 'react';
import { CATALOG } from '../catalog';
import { db, type CustomFruit, type LogEntry, type Profile } from '../db/db';
import { deriveGameState, type EngineInput, type GameState } from '../engine';
import { todayKey } from '../lib/day';
import { useLogs, useProfile } from './hooks';

export type EngineProfile = EngineInput['profile'];

export function buildInput(logs: readonly LogEntry[], profile: EngineProfile | null | undefined, customFruits: readonly CustomFruit[], today: string = todayKey()): EngineInput {
  return {
    logs,
    profile: {
      hemisphere: profile?.hemisphere ?? 'north',
      ...(profile?.country ? { country: profile.country } : {}),
      avoid: profile?.avoid ?? [],
      goals: profile?.goals ?? [],
      vacations: profile?.vacations ?? [],
      tryNext: profile?.tryNext ?? [],
    },
    catalog: CATALOG,
    customFruits,
    today,
  };
}

/** Snapshot the database and derive the game state (used around user actions). */
export async function snapshotGame(overrideLogs?: LogEntry[]): Promise<{ state: GameState; input: EngineInput; logs: LogEntry[]; profile: Profile | undefined }> {
  const [logs, profile, customs] = await Promise.all([overrideLogs ? Promise.resolve(overrideLogs) : db.logs.toArray(), db.profile.get('me'), db.customFruits.toArray()]);
  const input = buildInput(logs, profile, customs);
  return { state: deriveGameState(input), input, logs, profile };
}

/** The current local day, refreshed when the date changes while the app is open. */
export function useToday(): string {
  const [today, setToday] = useState(todayKey);
  useEffect(() => {
    const tick = () => setToday(todayKey());
    const id = setInterval(tick, 60_000);
    document.addEventListener('visibilitychange', tick);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', tick);
    };
  }, []);
  return today;
}

export interface Game {
  state: GameState;
  input: EngineInput;
  profile: Profile;
}

/** Live game state derived from IndexedDB. `undefined` while loading or before onboarding. */
export function useGame(): Game | undefined {
  const logs = useLogs();
  const profile = useProfile();
  const customs = useLiveQuery(() => db.customFruits.toArray(), []);
  const today = useToday();
  return useMemo(() => {
    if (!logs || !profile || !customs) return undefined;
    const input = buildInput(logs, profile, customs, today);
    return { state: deriveGameState(input), input, profile };
  }, [logs, profile, customs, today]);
}
