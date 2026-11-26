import { describe, expect, it } from 'vitest';
import type { LogEntry } from '../db/db';
import { CATALOG } from '../catalog';
import { deriveGameState } from './derive';
import { shiftDay } from './days';
import type { EngineInput } from './types';
import { backfill, localIso, mulberry32 } from './testing';

/**
 * PRD §7.2 persona: 3 servings/day of 2–3 fruits, ~1 new fruit per week, onboarding backfill
 * of ~14 common fruits. Day 1 = onboarding day.
 */
function persona(days: number, opts: { backfill: number; seed: number; missRate: number }) {
  const rand = mulberry32(opts.seed);
  const start = '2026-03-02';
  const logs: LogEntry[] = [];
  let seq = 0;
  const id = () => `p${++seq}`;
  const known: string[] = [];
  for (const f of CATALOG.slice(0, opts.backfill)) {
    logs.push({ ...backfill(f.id, start), id: id() });
    known.push(f.id);
  }
  // A user without backfill starts with a few staples they eat daily.
  if (known.length === 0) known.push(...CATALOG.slice(0, 3).map((f) => f.id));
  let nextNew = 0;
  const candidates = CATALOG.filter((f) => !known.includes(f.id));
  for (let i = 0; i < days; i++) {
    const day = shiftDay(start, i);
    if (i > 0 && rand() < opts.missRate) continue;
    const todays: { fruitId: string; servings: number }[] = [];
    if (i % 7 === 3) {
      const f = candidates[nextNew++]!;
      known.push(f.id);
      todays.push({ fruitId: f.id, servings: 1 });
    }
    const n = rand() < 0.5 ? 2 : 3;
    while (todays.length < n) {
      const pick = known[Math.floor(rand() * Math.min(known.length, 14))]!;
      if (!todays.some((t) => t.fruitId === pick)) todays.push({ fruitId: pick, servings: 1 });
    }
    // 3 servings total: 2 fruits → 2+1, 3 fruits → 1+1+1
    if (todays.length === 2) todays[0]!.servings = 2;
    todays.forEach((t, k) => {
      const at = localIso(day, `${String(8 + k * 4).padStart(2, '0')}:00`);
      logs.push({ id: id(), fruitId: t.fruitId, servings: t.servings, form: 'fresh', eatenDay: day, eatenAt: at, createdAt: at, updatedAt: at, source: 'log' });
    });
  }
  return { logs, start };
}

const at = (logs: LogEntry[], start: string, day: number) => {
  const today = shiftDay(start, day - 1);
  const inp: EngineInput = { logs, catalog: CATALOG, today, profile: { hemisphere: 'north', avoid: [], goals: [], vacations: [], tryNext: [] } };
  return deriveGameState(inp);
};

describe('persona simulation (PRD §7.2)', () => {
  const variants = [
    { name: 'typical (14 backfilled, ~5% missed days)', backfill: 14, missRate: 0.05 },
    { name: 'no backfill, never misses', backfill: 0, missRate: 0 },
  ];
  it.each(variants)('$name lands in the PRD ranges', ({ backfill: bf, missRate }) => {
    for (const seed of [1, 2, 3]) {
      const { logs, start } = persona(90, { backfill: bf, seed, missRate });
      const d10 = at(logs, start, 10);
      const d30 = at(logs, start, 30);
      const d90 = at(logs, start, 90);
      console.info(
        `[persona ${bf} backfill, seed ${seed}] day 10: L${d10.level.level} ${d10.level.rank.name} (${d10.xp.total} XP) · ` +
          `day 30: L${d30.level.level} ${d30.level.rank.name} (${d30.xp.total} XP) · ` +
          `day 90: L${d90.level.level} ${d90.level.rank.name} (${d90.xp.total} XP, ${d90.discovered.length} fruits, ` +
          `${d90.achievements.filter((a) => a.tier).length} achievements)`,
      );
      expect(d10.level.level).toBeGreaterThanOrEqual(5); // Sprout by day 10
      expect(d30.level.level).toBeGreaterThanOrEqual(8);
      expect(d30.level.level).toBeLessThanOrEqual(14);
      expect(d90.level.level).toBeGreaterThanOrEqual(13); // Orchard Keeper around 2–3 months
      expect(d90.level.level).toBeLessThanOrEqual(22);
    }
  });
});
