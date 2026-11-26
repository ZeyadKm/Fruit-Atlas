# Game Engine Spec (Phases 3–6)

The engine is **pure TypeScript** in `src/engine/`: no React, no Dexie, no `Date.now()` (today is passed in). Every game number (XP, level, discoveries, achievements, streaks, goals, coverage, suggestions, stats, weekly recap) is derived from the log by `deriveGameState()`. Same input → same output, always.

Source of truth for numbers: `PRD.md` §7. This file pins down the edge cases.

## Inputs

```ts
import type { LogEntry, Profile, CustomFruit } from '../db/db';
import type { FruitData } from '../catalog/types';

interface EngineInput {
  logs: LogEntry[];                 // all entries, any order
  profile: Pick<Profile, 'hemisphere' | 'avoid' | 'goals' | 'vacations' | 'tryNext'>;
  catalog: readonly FruitData[];    // pass CATALOG; tests may pass a small fixture
  customFruits?: CustomFruit[];
  today: string;                    // local day key YYYY-MM-DD
  /** Local hour (0–23) of each log's createdAt, needed for Midnight Snack. Use new Date(createdAt).getHours() — the engine may call this on ISO strings (that is deterministic per environment TZ). */
}
```

Definitions:
- **Real log** = `source === 'log' && servings > 0`.
- **Catalog fruit** = id found in `catalog`. Custom fruits (id starts `custom-`) earn base XP only and count for nothing else except streaks/goals/servings.
- Process logs in chronological order: sort by `eatenAt`, then `createdAt`, then `id`.
- Days are local day keys; never convert them through UTC.

## XP (`xp.ts`)

Per log, an `XpBreakdown { base, discovery, variety, achievement, total }`.

1. **Base XP** per (day, fruit): servings accumulate in chronological order. Cumulative function `f(s) = 10·min(s,1) + 5·clamp(s−1, 0, 1)` (max 15 per fruit per day). A log adding servings from `a` to `b` earns `(f(b) − f(a)) × formMultiplier`, rounded to the nearest integer at the end of the per-log sum.
   - Form multipliers: fresh 1, cooked 0.75, dried 0.75, smoothie 0.75, juice 0.5.
   - Backfill entries earn no base XP.
2. **Discovery XP** (catalog fruits only): the chronologically first entry for a fruit.
   - If it is a backfill entry: 20 flat.
   - If it is a real log: by rarity common 50, uncommon 75, rare 120, exotic 200, legendary 300.
   - Never multiplied by form.
3. **Variety XP** per day: count distinct fruits (catalog or custom) with a real log that day. 3+ → +15; 5+ → a further +30. Awarded to the log that made the count reach 3 (and 5).
4. **Achievement XP** per unlock: bronze 25, silver 60, gold 150, secret 100. Credited to the day the unlock happened (not to a log).

`totalXp = Σ base + discovery + variety + achievement`.

## Levels (`levels.ts`)

- XP to go from level L to L+1: `100 + 25·(L−1)`. Level 1 at 0 XP.
- Ranks: 1–4 Seedling 🌱, 5–9 Sprout 🌿, 10–14 Blossom 🌸, 15–19 Orchard Keeper 🧺, 20–29 Grove Guardian 🌳, 30+ Fruit Sage 🍃.
- `levelFor(totalXp) → { level, rank, xpIntoLevel, xpForLevel, totalForNext }`.
- Checks: cumulative XP to reach L5 = 550, L10 = 1800, L15 = 3675, L20 = 6175, L30 = 13050.

## Discoveries & coverage (`coverage.ts`)

- `discovered`: catalog fruit ids with any entry (log or backfill). Order of discovery = chronological.
- Coverage per axis value (color, group, region, rarity, season for the user's hemisphere): `{ discovered, total }`, where **total excludes avoided fruits** and custom fruits never count. Overall completion uses the same denominator.

## Streaks & goals (`streaks.ts`)

- A **counted day** has ≥1 real log.
- Walk days from the first real-log day to `today`:
  - counted → streak +1; every 7th consecutive counted day earns a freeze (max 2 banked).
  - vacation day (inside any `vacations` range) and not counted → neutral (streak unchanged, no break).
  - `today` and not counted → pending (no break).
  - otherwise a miss: if a freeze is banked, spend it (record the day in `freezesUsed`), streak unchanged; else the streak resets to 0.
- Output `{ current, best, freezes, freezesUsed: string[], countedDays: number, pendingToday: boolean, onVacation: boolean }`.
- **Goal**: goal for a day = the latest `goals[i].goal` with `from ≤ day`, default 3. `servingsOn(day)` = sum of real-log servings. A day is **goal met** if servings ≥ goal for that day. Output `{ today: { servings, goal }, metDays }`.

## Achievements (`achievements.ts`)

Defined as data: `{ id, track, name, description, hint, tier?: 'bronze'|'silver'|'gold', tiers?: [b, s, g], secret?: boolean, measure: (c: Counters) => number }`. Single achievements have a fixed `tier` and a target (default 1). Tiered achievements unlock bronze/silver/gold separately (each pays its own XP).

Unlock day = the first day the measure reached the target when replaying days in order (needed for XP-by-day and "unlocked on" dates). Simplest correct approach: replay day by day, recompute counters cumulatively, record first day each threshold is crossed. Performance budget: 2 years of daily logs (≈2,000 entries) in < 50 ms.

Counters are computed from catalog fruits only. Backfill counts toward discovery-based measures (Explorer, color/region specialists, Taste the Rainbow, Passport, World Tour) but **not** toward Collector or Rare/Exotic/Legend (logged discoveries only).

| id | track | name | measure | target / tiers | tier |
|----|-------|------|---------|----------------|------|
| first-bite | explorer | First Bite | discovered count | 1 | bronze |
| explorer | explorer | Explorer | discovered count | 10 / 30 / 60 | tiered |
| centurion | explorer | Centurion | discovered count | 100 | gold |
| taste-the-rainbow | rainbow | Taste the Rainbow | distinct colour families discovered | 7 | silver |
| rainbow-day | rainbow | Rainbow Day | max colour families with real logs in one day | 5 | silver |
| rainbow-week | rainbow | Rainbow Week | max colour families with real logs in one ISO week | 4 / 5 / 7 | tiered |
| color-{c} ×7 | rainbow | {Colour} Collector (e.g. "Red Collector") | discovered fruits of colour c | 5 | bronze |
| passport | globetrotter | Passport | distinct regions discovered | 3 | bronze |
| world-tour | globetrotter | World Tour | distinct regions discovered | 7 | gold |
| region-{r} ×7 | globetrotter | {Region} Master | discovered fruits of region r | 5 | bronze |
| in-season | seasonal | In Season | real logs whose fruit is in season on that day (hemisphere-adjusted; exclude year-round fruits) | 10 / 30 / 75 | tiered |
| four-seasons | seasonal | Four Seasons | distinct seasons with ≥1 in-season real log | 4 | silver |
| rare-find | collector | Rare Find | logged discoveries with rarity ≥ rare | 1 | bronze |
| exotic-hunter | collector | Exotic Hunter | logged discoveries with rarity ≥ exotic | 1 | silver |
| legend | collector | Legend | logged discoveries with rarity legendary | 1 | gold |
| collector | collector | Collector | logged discoveries with rarity ≥ rare | 5 / 15 / 30 | tiered |
| streak | consistency | On a Roll | best streak | 7 / 30 / 100 | tiered |
| goal-getter | consistency | Goal Getter | goal-met days | 10 / 50 / 150 | tiered |
| weekend-warrior | consistency | Weekend Warrior | weekends (Sat+Sun pairs) with real logs on both days | 4 | silver |
| surprise-fruit | secret | Surprise, It's a Fruit! | real logs of a `surprise` fruit | 1 | secret |
| brave-nose | secret | Brave Nose | real logs of durian | 1 | secret |
| midnight-snack | secret | Midnight Snack | real logs created between 00:00 and 03:59 local, for the same day | 1 | secret |
| berry-bonanza | secret | Berry Bonanza | max distinct `berries`-group fruits with real logs in one day | 5 | secret |

Seasons by month (northern): Mar–May spring, Jun–Aug summer, Sep–Nov autumn, Dec–Feb winter. Southern = flipped (catalog `seasonsFor`).

Output per achievement: `{ id, track, name, description, hint, secret, tier (current unlocked tier or null), nextTarget, progress, unlocked: [{ tier, day }] }`.

## Suggestions (`suggestions.ts`)

`tryNext(state, input, max = 5)` over undiscovered catalog fruits that are not avoided:
- +4 if in `profile.tryNext` (reason "On your Try Next list")
- +3 if in season today (reason "In season now")
- +2 if it advances the locked achievement closest to completion among colour/region specialists (reason "+1 toward {Achievement name}")
- +1 if its rarity is one step above the most common rarity among the user's discoveries (reason "A {Rarity} find")
- tie-break by popularity (lower first). Each suggestion returns `{ fruitId, score, reasons: string[] }` (at least one reason; fallback "Popular and easy to find").

## Stats & recap (`stats.ts`)

- `stats`: totalServings, daysLogged, topFruits (by servings, top 5), topRated (avg rating, ≥1 rating, top 5), rarestFound (highest rarity, earliest discovered).
- `weeklyRecap(weekKey)`: for an ISO week `YYYY-Www`: servings, distinct fruits, new discoveries, XP gained (by day), colours covered, best day (most servings).
- `isoWeekKey(day)` helper.

## Diffs (`diff.ts`)

`diffStates(before, after) → CelebrationEvent[]`, ordered: discoveries (with `#n`), level-ups (merge several into one with the final level; flag a rank change), achievement unlocks (each tier), goal reached today, streak milestone. Used after a user action to queue celebrations; `revocations(before, after)` lists unlocked tiers that would be lost (for the ACHV-06 warning).

## Tests (Vitest, `src/engine/*.test.ts`)

Table-driven cases for every rule above, including: diminishing returns with half servings; juice multiplier; discovery via backfill vs. log; variety bonus at 3 and 5; level thresholds; every achievement locked/partial/unlocked; streak freezes, vacation, pending today, DST weeks; goal history; avoid list excluded from coverage and suggestions; edit/delete/import reconcile (property test: shuffle the log array → identical state); a 90-day persona simulation lands in PRD §7.2 ranges (typical user: 3 servings/day of 2–3 fruits, ~1 new fruit per week → reaches Sprout (level 5) by day 10 and is at level 8–14 on day 30; tune the assertion only if the PRD numbers prove unreachable, and report it).
