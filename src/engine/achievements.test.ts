import { beforeEach, describe, expect, it } from 'vitest';
import type { LogEntry } from '../db/db';
import { COLOR_FAMILIES, REGIONS } from '../catalog/types';
import { ACHIEVEMENTS, TRACK_LABELS, TRACKS, achievementSteps, getAchievement, isMidnightSnack } from './achievements';
import { deriveGameState } from './derive';
import { shiftDay } from './days';
import { ACHIEVEMENT_XP } from './economy';
import { backfill, genericOf, input, localIso, log, resetSeq, type InputOpts } from './testing';

const MON = '2026-07-06'; // Monday in July (northern summer)
const day = (i: number) => shiftDay(MON, i);
const hhmm = (i: number) => `${String(6 + Math.floor(i / 60)).padStart(2, '0')}:${String(i % 60).padStart(2, '0')}`;
const reals = (ids: string[], d = MON, servings = 1) => ids.map((id, i) => log(id, d, { time: hhmm(i), servings }));
const bf = (ids: string[], d = MON) => ids.map((id) => backfill(id, d));
const g = (from: number, n: number, step = 1) => Array.from({ length: n }, (_, i) => `g${String(from + i * step).padStart(3, '0')}`);
const daily = (n: number, servings = 1, fruitId = 'g000') => Array.from({ length: n }, (_, i) => log(fruitId, day(i), { servings }));
const multi = (perDay: number, n: number, fruitId: string) =>
  Array.from({ length: n }, (_, i) => Array.from({ length: perDay }, (_, k) => log(fruitId, day(i), { time: hhmm(k) }))).flat();
const weekends = (n: number) => Array.from({ length: n }, (_, w) => [log('g000', day(7 * w + 5)), log('g000', day(7 * w + 6))]).flat();

const derive = (logs: LogEntry[], o: InputOpts = {}) => deriveGameState(input(logs, o));
const status = (logs: LogEntry[], id: string, o: InputOpts = {}) => {
  const s = derive(logs, o);
  const a = s.achievements.find((x) => x.id === id);
  if (!a) throw new Error(`no status for ${id}`);
  return a;
};

interface Row {
  id: string;
  partial?: () => LogEntry[];
  full: () => LogEntry[];
  tier: string;
}

const rows: Row[] = [
  { id: 'first-bite', full: () => bf(['g000']), tier: 'bronze' },
  { id: 'explorer', partial: () => bf(g(0, 5)), full: () => bf(g(0, 10)), tier: 'bronze' },
  { id: 'explorer', partial: () => bf(g(0, 45)), full: () => bf(g(0, 60)), tier: 'gold' },
  { id: 'centurion', partial: () => bf(g(0, 50)), full: () => bf(g(0, 100)), tier: 'gold' },
  { id: 'taste-the-rainbow', partial: () => bf(g(0, 3)), full: () => bf(g(0, 7)), tier: 'silver' },
  { id: 'rainbow-day', partial: () => reals(g(0, 3)), full: () => reals(g(0, 5)), tier: 'silver' },
  { id: 'rainbow-week', partial: () => [...reals(g(0, 2)), ...reals(g(2, 1), day(1))], full: () => g(0, 4).flatMap((id, i) => reals([id], day(i))), tier: 'bronze' },
  { id: 'rainbow-week', partial: () => g(0, 5).flatMap((id, i) => reals([id], day(i))), full: () => g(0, 7).flatMap((id, i) => reals([id], day(i))), tier: 'gold' },
  ...COLOR_FAMILIES.map((c) => ({
    id: `color-${c}`,
    partial: () => bf(genericOf((f) => f.colorFamily === c, 3)),
    full: () => bf(genericOf((f) => f.colorFamily === c, 5)),
    tier: 'bronze',
  })),
  { id: 'passport', partial: () => bf(g(0, 2, 7)), full: () => bf(g(0, 3, 7)), tier: 'bronze' },
  { id: 'world-tour', partial: () => bf(g(0, 4, 7)), full: () => bf(g(0, 7, 7)), tier: 'gold' },
  ...REGIONS.map((r) => ({
    id: `region-${r}`,
    partial: () => bf(genericOf((f) => f.region === r, 3)),
    full: () => bf(genericOf((f) => f.region === r, 5)),
    tier: 'bronze',
  })),
  { id: 'in-season', partial: () => daily(5, 1, 'sum'), full: () => daily(10, 1, 'sum'), tier: 'bronze' },
  { id: 'in-season', partial: () => multi(2, 25, 'sum'), full: () => multi(3, 25, 'sum'), tier: 'gold' },
  {
    id: 'four-seasons',
    partial: () => [log('sum', '2026-07-01'), log('win', '2027-01-10')],
    full: () => [log('sum', '2026-07-01'), log('aut', '2026-10-01'), log('win', '2027-01-10'), log('spr', '2027-04-02')],
    tier: 'silver',
  },
  { id: 'rare-find', full: () => reals(['rare1']), tier: 'bronze' },
  { id: 'exotic-hunter', full: () => reals(['exotic1']), tier: 'silver' },
  { id: 'legend', full: () => reals(['legend1']), tier: 'gold' },
  { id: 'collector', partial: () => reals(['rare1', 'rare2', 'rare3']), full: () => reals(['rare1', 'rare2', 'rare3', 'rare4', 'exotic1']), tier: 'bronze' },
  { id: 'streak', partial: () => daily(4), full: () => daily(7), tier: 'bronze' },
  { id: 'streak', partial: () => daily(80), full: () => daily(100), tier: 'gold' },
  { id: 'goal-getter', partial: () => daily(5, 3), full: () => daily(10, 3), tier: 'bronze' },
  { id: 'weekend-warrior', partial: () => weekends(2), full: () => weekends(4), tier: 'silver' },
  { id: 'surprise-fruit', full: () => reals(['tomato']), tier: 'secret' },
  { id: 'brave-nose', full: () => reals(['durian']), tier: 'secret' },
  { id: 'midnight-snack', full: () => [log('g000', MON, { time: '01:30' })], tier: 'secret' },
  { id: 'berry-bonanza', partial: () => reals(['berry1', 'berry2', 'berry3']), full: () => reals(['berry1', 'berry2', 'berry3', 'berry4', 'berry5']), tier: 'secret' },
];

beforeEach(resetSeq);

describe('achievement definitions', () => {
  it('has 30+ achievements with unique ids across all tracks', () => {
    expect(ACHIEVEMENTS.length).toBeGreaterThanOrEqual(30);
    expect(new Set(ACHIEVEMENTS.map((a) => a.id)).size).toBe(ACHIEVEMENTS.length);
    for (const t of TRACKS) {
      expect(TRACK_LABELS[t]).toBeTruthy();
      expect(ACHIEVEMENTS.some((a) => a.track === t)).toBe(true);
    }
  });

  it('every achievement has a row in the locked/partial/unlocked table', () => {
    const covered = new Set(rows.map((r) => r.id));
    expect(ACHIEVEMENTS.filter((a) => !covered.has(a.id)).map((a) => a.id)).toEqual([]);
  });

  it('secrets have hint "???" and tier "secret"; others have real hints and names', () => {
    for (const a of ACHIEVEMENTS) {
      expect(a.name).toBeTruthy();
      expect(a.description).toBeTruthy();
      if (a.secret) {
        expect(a.hint).toBe('???');
        expect(a.tier).toBe('secret');
        expect(a.track).toBe('secret');
      } else expect(a.hint).not.toBe('???');
      expect(Boolean(a.tiers) !== Boolean(a.tier)).toBe(true);
    }
    expect(getAchievement('color-red')!.name).toBe('Red Collector');
    expect(getAchievement('region-americas')!.name).toBe('Americas Master');
    expect(getAchievement('surprise-fruit')!.name).toBe('Surprise, It’s a Fruit!');
  });

  it.each([
    ['explorer', [10, 30, 60]],
    ['rainbow-week', [4, 5, 7]],
    ['in-season', [10, 30, 75]],
    ['collector', [5, 15, 30]],
    ['streak', [7, 30, 100]],
    ['goal-getter', [10, 50, 150]],
    ['centurion', [100]],
    ['taste-the-rainbow', [7]],
    ['weekend-warrior', [4]],
    ['berry-bonanza', [5]],
  ])('%s targets = %j', (id, targets) => {
    expect(achievementSteps(getAchievement(id)!).map((s) => s.target)).toEqual(targets);
  });
});

describe('every achievement: locked / partial / unlocked', () => {
  const empty = derive([], { today: MON });
  it.each(ACHIEVEMENTS.map((a) => a.id))('%s is locked with no logs', (id) => {
    const a = empty.achievements.find((x) => x.id === id)!;
    expect(a).toMatchObject({ tier: null, value: 0, progress: 0, unlocked: [], complete: false });
    expect(a.nextTarget).toBe(achievementSteps(getAchievement(id)!)[0]!.target);
    expect(a.hint).not.toContain('{n}');
  });

  it.each(rows.filter((r) => r.partial).map((r) => [`${r.id} (${r.tier})`, r] as const))('%s partial', (_, r) => {
    const a = status(r.partial!(), r.id);
    const steps = achievementSteps(getAchievement(r.id)!);
    const idx = steps.findIndex((s) => s.tier === r.tier);
    const target = steps[idx]!.target;
    expect(a.value).toBeGreaterThan(0);
    expect(a.value).toBeLessThan(target);
    expect(a.unlocked.length).toBe(idx);
    expect(a.progress).toBeGreaterThan(0);
    expect(a.progress).toBeLessThan(1);
  });

  it.each(rows.map((r) => [`${r.id} (${r.tier})`, r] as const))('%s unlocked', (_, r) => {
    const logs = r.full();
    const a = status(logs, r.id);
    expect(a.tier).toBe(r.tier);
    expect(a.unlocked.at(-1)!.tier).toBe(r.tier);
    const lastDay = logs.reduce((m, l) => (l.eatenDay > m ? l.eatenDay : m), '');
    expect(a.unlocked.at(-1)!.day <= lastDay).toBe(true);
    expect(a.description).not.toContain('{n}');
  });
});

describe('achievement rules', () => {
  it('backfill counts for discovery measures but not Collector / Rare / Exotic / Legend', () => {
    const logs = bf(['rare1', 'rare2', 'rare3', 'rare4', 'rare5', 'exotic1', 'legend1', 'g000', 'g001']);
    const s = derive(logs);
    const by = (id: string) => s.achievements.find((a) => a.id === id)!;
    expect(by('explorer').value).toBe(9);
    expect(by('rare-find').tier).toBeNull();
    expect(by('exotic-hunter').tier).toBeNull();
    expect(by('legend').tier).toBeNull();
    expect(by('collector').value).toBe(0);
    expect(by('color-green').tier).toBe('bronze'); // rare1–5 are green
    // later logging a backfilled fruit is not a "logged discovery"
    expect(status([...logs, log('rare1', day(1))], 'rare-find').tier).toBeNull();
  });

  it('rarity thresholds: rare ≥ rare, exotic ≥ exotic', () => {
    const s = derive(reals(['legend1']));
    const tiers = Object.fromEntries(s.achievements.map((a) => [a.id, a.tier]));
    expect(tiers['rare-find']).toBe('bronze');
    expect(tiers['exotic-hunter']).toBe('silver');
    expect(tiers.legend).toBe('gold');
    expect(status(reals(['rare1']), 'exotic-hunter').tier).toBeNull();
  });

  it('in-season excludes year-round fruits and backfill', () => {
    expect(status(daily(10, 1, 'g000'), 'in-season').value).toBe(0);
    expect(status(daily(3, 1, 'sum'), 'in-season').value).toBe(3); // July, north
    expect(status([log('sum', '2026-01-05')], 'in-season').value).toBe(0);
    expect(status(bf(['sum']), 'in-season').value).toBe(0);
  });

  it('southern hemisphere: season names stay, the calendar shifts six months', () => {
    // January is summer in the south, so a summer fruit is in season.
    expect(status([log('sum', '2027-01-05')], 'in-season', { hemisphere: 'south' }).value).toBe(1);
    // ...and a winter fruit is not.
    expect(status([log('win', '2027-01-05')], 'in-season', { hemisphere: 'south' }).value).toBe(0);
    // Four Seasons counts southern season names (Jul = winter, Oct = spring, Jan = summer, Apr = autumn).
    const four = [log('win', '2026-07-01'), log('spr', '2026-10-01'), log('sum', '2027-01-10'), log('aut', '2027-04-02')];
    expect(status(four, 'four-seasons', { hemisphere: 'south' }).value).toBe(4);
  });

  it('four seasons counts distinct seasons with an in-season log', () => {
    expect(status([log('sum', '2026-07-01'), log('sum', '2026-08-01'), log('g000', '2026-12-01')], 'four-seasons').value).toBe(1);
  });

  it('rainbow day needs the colours on one day; rainbow week within one ISO week', () => {
    const split = [...reals(g(0, 3), day(0)), ...reals(g(3, 2), day(1))];
    expect(status(split, 'rainbow-day').value).toBe(3);
    expect(status(split, 'rainbow-week').value).toBe(5);
    const acrossWeeks = [...reals(g(0, 3), day(6)), ...reals(g(3, 3), day(7))]; // Sun | Mon
    expect(status(acrossWeeks, 'rainbow-week').value).toBe(3);
    expect(status(bf(g(0, 7)), 'rainbow-week').value).toBe(0);
  });

  it('weekend warrior needs Saturday and the following Sunday', () => {
    expect(status([log('g000', day(5))], 'weekend-warrior').value).toBe(0);
    expect(status([log('g000', day(6)), log('g000', day(7))], 'weekend-warrior').value).toBe(0); // Sun + Mon
    expect(status([log('g000', day(5)), log('g000', day(6))], 'weekend-warrior').value).toBe(1);
    expect(status([log('custom-x', day(5)), log('custom-x', day(6))], 'weekend-warrior').value).toBe(1);
  });

  it.each([
    ['00:00', 0, true],
    ['01:30', 0, true],
    ['03:59', 0, true],
    ['04:00', 0, false],
    ['23:30', 0, false],
    ['01:30', 1, false], // created after midnight for the previous day
  ])('midnight snack: created %s local (+%i day) → %s', (time, offset, want) => {
    const createdAt = localIso(day(offset), time);
    const entry = log('g000', MON, { createdAt });
    expect(isMidnightSnack(entry)).toBe(want);
    expect(status([entry], 'midnight-snack').value).toBe(want ? 1 : 0);
  });

  it('surprise / durian / berries need real logs', () => {
    expect(status(bf(['tomato']), 'surprise-fruit').tier).toBeNull();
    expect(status(bf(['durian']), 'brave-nose').tier).toBeNull();
    expect(status([...reals(['berry1', 'berry2', 'berry3']), ...reals(['berry4', 'berry5'], day(1))], 'berry-bonanza').value).toBe(3);
  });

  it('streak uses the best streak (kept after a break) and records the unlock day', () => {
    const logs = [...daily(7), log('g000', day(20))];
    const a = status(logs, 'streak', { today: day(20) });
    expect(a.tier).toBe('bronze');
    expect(a.unlocked).toEqual([{ tier: 'bronze', day: day(6) }]);
    expect(a.value).toBe(7);
  });

  it('goal getter respects goal history', () => {
    const logs = daily(10, 2);
    expect(status(logs, 'goal-getter').value).toBe(0);
    expect(status(logs, 'goal-getter', { goals: [{ from: day(5), goal: 2 }] }).value).toBe(5);
    expect(status(logs, 'goal-getter', { goals: [{ from: day(0), goal: 2 }] }).tier).toBe('bronze');
  });

  it('unlock day = first day the threshold was crossed; XP credited to that day', () => {
    const logs = [...bf(g(0, 6), day(0)), ...reals(g(6, 4), day(3))];
    const s = derive(logs);
    const ex = s.achievements.find((a) => a.id === 'explorer')!;
    expect(ex.unlocked).toEqual([{ tier: 'bronze', day: day(3) }]);
    const ev = s.unlockEvents.filter((u) => u.day === day(3));
    expect(ev.map((u) => u.id)).toContain('explorer');
    const logXpDay3 = s.discoveries.filter((d) => d.day === day(3)).length * 50 + 4 * 10 + 15;
    expect(s.xp.perDay[day(3)]).toBe(logXpDay3 + ev.reduce((n, u) => n + u.xp, 0));
  });

  it('tiered achievements pay each tier; several tiers can unlock the same day', () => {
    const s = derive(bf(g(0, 30)));
    const ex = s.achievements.find((a) => a.id === 'explorer')!;
    expect(ex.unlocked).toEqual([
      { tier: 'bronze', day: MON },
      { tier: 'silver', day: MON },
    ]);
    expect(ex.tier).toBe('silver');
    expect(ex.nextTier).toBe('gold');
    expect(ex.nextTarget).toBe(60);
    expect(ex.description).toBe('Discovered 30 different fruits.');
    expect(ex.hint).toBe('Discover 60 different fruits.');
    expect(ex.progress).toBeCloseTo(0.5);
    const explorerXp = s.unlockEvents.filter((u) => u.id === 'explorer').reduce((n, u) => n + u.xp, 0);
    expect(explorerXp).toBe(ACHIEVEMENT_XP.bronze + ACHIEVEMENT_XP.silver);
    const expected = s.unlockEvents.reduce((n, u) => n + ACHIEVEMENT_XP[u.tier], 0);
    expect(s.xp.achievementXp).toBe(expected);
  });

  it('secret unlock pays 100 XP; complete achievements report progress 1 and no next target', () => {
    const s = derive(reals(['durian']));
    const a = s.achievements.find((x) => x.id === 'brave-nose')!;
    expect(a).toMatchObject({ tier: 'secret', complete: true, progress: 1, nextTarget: null, nextTier: null, secret: true, hint: '???' });
    expect(s.unlockEvents.find((u) => u.id === 'brave-nose')!.xp).toBe(100);
  });

  it('custom fruits never count toward catalog-based achievements', () => {
    const s = derive(reals(['custom-a', 'custom-b', 'custom-c', 'custom-d', 'custom-e']));
    const by = (id: string) => s.achievements.find((a) => a.id === id)!;
    expect(by('first-bite').tier).toBeNull();
    expect(by('rainbow-day').value).toBe(0);
  });
});
