import { beforeEach, describe, expect, it } from 'vitest';
import { computeCoverage, completion } from './coverage';
import { deriveGameState } from './derive';
import { backfill, fruit, input, log, resetSeq } from './testing';

const cat = [
  fruit('apple', { colorFamily: 'red', group: 'pome', region: 'mideast-central-asia', seasons: ['autumn'] }),
  fruit('cherry', { colorFamily: 'red', group: 'stone', region: 'europe-med', seasons: ['summer'], rarity: 'uncommon' }),
  fruit('banana', { colorFamily: 'yellow', group: 'tropical', region: 'east-se-asia', seasons: ['year-round'] }),
  fruit('kiwi', { colorFamily: 'green', group: 'vines', region: 'east-se-asia', seasons: ['winter', 'spring'], rarity: 'rare' }),
];

beforeEach(resetSeq);

describe('discoveries', () => {
  it('chronological order with 1-based #n, any entry counts, custom fruits never do', () => {
    const s = deriveGameState(
      input(
        [log('kiwi', '2026-02-03'), backfill('banana', '2026-01-01'), log('custom-x', '2026-01-02'), log('apple', '2026-02-03', { time: '08:00' }), log('kiwi', '2026-03-01')],
        { catalog: cat },
      ),
    );
    expect(s.discovered).toEqual(['banana', 'apple', 'kiwi']);
    expect(s.discoveryIndex).toEqual({ banana: 1, apple: 2, kiwi: 3 });
    expect(s.discoveryDay).toEqual({ banana: '2026-01-01', apple: '2026-02-03', kiwi: '2026-02-03' });
    expect([...s.discoveredSet].sort()).toEqual(['apple', 'banana', 'kiwi']);
    expect(s.discoveries.map((d) => d.source)).toEqual(['backfill', 'log', 'log']);
  });

  it('ties within a day break by eatenAt, then createdAt, then id', () => {
    const t = '2026-02-03T10:00:00.000Z';
    const mk = (id: string, fruitId: string, createdAt: string) => ({ ...log(fruitId, '2026-02-03'), id, eatenAt: t, createdAt });
    const s = deriveGameState(input([mk('z', 'apple', '2026-02-03T10:00:01.000Z'), mk('b', 'kiwi', '2026-02-03T10:00:00.000Z'), mk('a', 'banana', '2026-02-03T10:00:00.000Z')], { catalog: cat }));
    expect(s.discovered).toEqual(['banana', 'kiwi', 'apple']);
  });
});

describe('coverage', () => {
  it('per axis with totals; an uneaten hidden fruit leaves numerator and denominator', () => {
    const cov = computeCoverage(cat, new Set(['apple', 'banana']), ['kiwi', 'not-a-fruit'], 'north');
    expect(cov.overall).toEqual({ discovered: 2, total: 3 });
    expect(cov.color.red).toEqual({ discovered: 1, total: 2 });
    expect(cov.color.green).toEqual({ discovered: 0, total: 0 });
    expect(cov.color.purple).toEqual({ discovered: 0, total: 0 });
    expect(cov.group.stone).toEqual({ discovered: 0, total: 1 });
    expect(cov.region['east-se-asia']).toEqual({ discovered: 1, total: 1 });
    expect(cov.rarity.common).toEqual({ discovered: 2, total: 2 });
    expect(cov.rarity.rare).toEqual({ discovered: 0, total: 0 });
    expect(cov.season.autumn).toEqual({ discovered: 1, total: 1 });
    expect(cov.season.winter).toEqual({ discovered: 0, total: 0 });
    expect(cov.season.spring).toEqual({ discovered: 0, total: 0 });
    expect(cov.season['year-round']).toEqual({ discovered: 1, total: 1 });
    expect(completion(cov.overall)).toBeCloseTo(2 / 3);
    expect(completion(cov.color.purple)).toBe(0);
  });

  it('a fruit hidden after it was eaten stays collected, so counts agree with the discovery number', () => {
    const cov = computeCoverage(cat, new Set(['apple', 'cherry']), ['cherry', 'kiwi'], 'north');
    expect(cov.overall).toEqual({ discovered: 2, total: 3 });
    expect(cov.group.stone).toEqual({ discovered: 1, total: 1 });
  });

  it('season axis uses season names, identical in both hemispheres', () => {
    const north = computeCoverage(cat, new Set(['apple']), [], 'north');
    const south = computeCoverage(cat, new Set(['apple']), [], 'south');
    expect(south.season).toEqual(north.season);
    // apple is an autumn fruit
    expect(south.season.autumn.discovered).toBe(1);
  });

  it('deriveGameState uses the profile avoid list; custom fruits never count', () => {
    const s = deriveGameState(input([log('apple', '2026-01-01'), log('custom-1', '2026-01-01')], { catalog: cat, avoid: ['banana'] }));
    expect(s.coverage.overall).toEqual({ discovered: 1, total: 3 });
  });
});
