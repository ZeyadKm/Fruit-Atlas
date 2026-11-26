import Fuse from 'fuse.js';
import { CATALOG, type FruitData } from './index';

const fuse = new Fuse(CATALOG as FruitData[], {
  keys: [
    { name: 'name', weight: 2 },
    { name: 'aliases', weight: 1.5 },
  ],
  threshold: 0.3,
  ignoreLocation: true,
  minMatchCharLength: 2,
});

/** Typo-tolerant search over names and aliases. Prefix matches rank first. */
export function searchFruits(query: string, limit = 20): FruitData[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const prefix = CATALOG.filter(
    (f) => f.name.toLowerCase().startsWith(q) || f.aliases.some((a) => a.toLowerCase().startsWith(q)),
  );
  const fuzzy = fuse.search(q, { limit: limit * 2 }).map((r) => r.item);
  const seen = new Set<string>();
  const out: FruitData[] = [];
  for (const f of [...prefix, ...fuzzy]) {
    if (seen.has(f.id)) continue;
    seen.add(f.id);
    out.push(f);
    if (out.length >= limit) break;
  }
  return out;
}
