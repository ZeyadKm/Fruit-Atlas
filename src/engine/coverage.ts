import type { Hemisphere } from '../db/db';
import {
  COLOR_FAMILIES,
  GROUPS,
  RARITIES,
  REGIONS,
  SEASONS,
  type ColorFamily,
  type FruitData,
  type Group,
  type Rarity,
  type Region,
  type Season,
} from '../catalog/types';
import { seasonsFor } from '../catalog';
import type { DayBucket, DiscoveryRecord } from './types';

/**
 * Discoveries in chronological order: the first counted entry (real log or backfill) of each catalog fruit.
 * Custom and unknown fruits are never discoveries.
 */
export function findDiscoveries(days: readonly DayBucket[], fruitById: ReadonlyMap<string, FruitData>): DiscoveryRecord[] {
  const seen = new Set<string>();
  const out: DiscoveryRecord[] = [];
  for (const { day, entries } of days) {
    for (const e of entries) {
      if (seen.has(e.fruitId) || !fruitById.has(e.fruitId)) continue;
      seen.add(e.fruitId);
      out.push({ fruitId: e.fruitId, entryId: e.id, day, source: e.source, n: out.length + 1 });
    }
  }
  return out;
}

export interface CoverageCell {
  discovered: number;
  /** Catalog fruits in this bucket, excluding avoided fruits. */
  total: number;
}

export interface Coverage {
  /** Whole-catalog completion. Hidden (avoided) fruits leave the total only while uneaten: one you already ate stays collected. */
  overall: CoverageCell;
  color: Record<ColorFamily, CoverageCell>;
  group: Record<Group, CoverageCell>;
  region: Record<Region, CoverageCell>;
  rarity: Record<Rarity, CoverageCell>;
  /** Hemisphere-adjusted peak seasons; a fruit with several seasons counts in each. */
  season: Record<Season, CoverageCell>;
}

function cells<K extends string>(keys: readonly K[]): Record<K, CoverageCell> {
  const out = {} as Record<K, CoverageCell>;
  for (const k of keys) out[k] = { discovered: 0, total: 0 };
  return out;
}

export function computeCoverage(
  catalog: readonly FruitData[],
  discovered: ReadonlySet<string>,
  avoid: readonly string[] | undefined,
  hemisphere: Hemisphere,
): Coverage {
  const avoided = new Set(avoid ?? []);
  const cov: Coverage = {
    overall: { discovered: 0, total: 0 },
    color: cells(COLOR_FAMILIES),
    group: cells(GROUPS),
    region: cells(REGIONS),
    rarity: cells(RARITIES),
    season: cells(SEASONS),
  };
  for (const f of catalog) {
    const d = discovered.has(f.id) ? 1 : 0;
    if (avoided.has(f.id) && !d) continue;
    const bump = (c: CoverageCell | undefined) => {
      if (!c) return;
      c.total += 1;
      c.discovered += d;
    };
    bump(cov.overall);
    bump(cov.color[f.colorFamily]);
    bump(cov.group[f.group]);
    bump(cov.region[f.region]);
    bump(cov.rarity[f.rarity]);
    for (const s of new Set(seasonsFor(f, hemisphere))) bump(cov.season[s]);
  }
  return cov;
}

/** 0–1 completion of a cell (0 when the bucket is empty). */
export function completion(cell: CoverageCell): number {
  return cell.total === 0 ? 0 : cell.discovered / cell.total;
}
