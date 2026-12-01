import { describe, expect, it } from 'vitest';
import { FRUITS } from './fruits.data';
import { NUTRITION } from './nutrition.data';

const NUMBER_KEYS = ['kcal', 'carbs', 'sugars', 'fiber', 'protein', 'fat', 'vitC', 'potassium', 'vitA', 'folate'] as const;
const entries = Object.entries(NUTRITION);

describe('nutrition data', () => {
  it('has entries', () => {
    expect(entries.length).toBeGreaterThan(0);
  });

  it('only uses real catalogue fruit ids', () => {
    const ids = new Set(FRUITS.map((f) => f.id));
    for (const [id] of entries) expect(ids.has(id), id).toBe(true);
  });

  it('has no negative or non-finite values', () => {
    for (const [id, n] of entries) {
      for (const k of NUMBER_KEYS) {
        const v = n[k];
        if (v === undefined) continue;
        expect(Number.isFinite(v), `${id}.${k}`).toBe(true);
        expect(v, `${id}.${k}`).toBeGreaterThanOrEqual(0);
      }
    }
  });

  it('keeps sugars and fiber within carbs where both exist', () => {
    for (const [id, n] of entries) {
      if (n.carbs === undefined) continue;
      if (n.sugars !== undefined) expect(n.sugars, `${id} sugars`).toBeLessThanOrEqual(n.carbs);
      if (n.fiber !== undefined) expect(n.fiber, `${id} fiber`).toBeLessThanOrEqual(n.carbs);
    }
  });

  it('keeps energy under 900 kcal per 100 g', () => {
    for (const [id, n] of entries) if (n.kcal !== undefined) expect(n.kcal, id).toBeLessThan(900);
  });

  it('names its source entry', () => {
    for (const [id, n] of entries) {
      expect(n.sourceId.trim(), `${id} sourceId`).not.toBe('');
      expect(n.sourceName.trim(), `${id} sourceName`).not.toBe('');
    }
  });
});
