# Architecture Research: Fruits Atlas

**Researched:** 2026-11-26

## Shape

```
┌──────────────────────────── PWA (React + Vite) ─────────────────────────────┐
│  Screens: Today · Atlas · Fruit Detail · Achievements · Progress · Settings │
│        │                    ▲                                                │
│        ▼ actions            │ live queries (useLiveQuery)                     │
│  ┌──────────────┐    ┌──────────────────────────────┐                        │
│  │ Log service  │───▶│ Dexie (IndexedDB)            │                        │
│  └──────────────┘    │  logs · profile · settings   │                        │
│                      └──────────────┬───────────────┘                        │
│                                     ▼                                        │
│              ┌────────────── Game Engine (pure TS) ─────────────┐            │
│  catalog ───▶│ deriveGameState(logs, profile, catalog, today)   │            │
│  (static)    │  → xp, level, rank, discoveries, achievements,   │            │
│              │    streak, freezes, coverage, suggestions        │            │
│              └──────────────────────────────────────────────────┘            │
│                    ▲ diff(prev, next) → events → celebrations UI             │
└──────────────────────────────────────────────────────────────────────────────┘
```

## Key principle: the event log is the source of truth

- Store only **facts**: `LogEntry { id, fruitId, servings, form, eatenAt (local date + tz), createdAt, updatedAt, rating?, note?, source: 'log' | 'backfill' }`.
- Compute **everything else** (XP, level, badges, streaks) with one pure, deterministic function, `deriveGameState()`.
- **Celebrations** come from diffing the previous and next derived state: newly discovered fruits, a level-up, badge unlocks, a streak milestone. These are queued and shown in sequence.
- Benefits: edits, deletes, backdating and import "just work". The economy can be rebalanced later without migrating data. It's trivially unit-testable.
- Performance: about 3 logs/day × 365 days is roughly 1,100 entries/year. Full recompute takes well under 5 ms. Memoize by log-table version. Only add incremental computation if profiling says so.

## Data model (Dexie v1 schema)

| Table | Key | Indexes | Notes |
|-------|-----|---------|-------|
| `logs` | `id` (UUID) | `fruitId`, `eatenDay`, `[fruitId+eatenDay]` | `eatenDay` = `YYYY-MM-DD` in the user's local zone at the time of logging |
| `profile` | `'me'` | — | nickname, avatar, hemisphere, dailyGoal, avoidList[], vacation ranges |
| `settings` | `'app'` | — | theme, sound, haptics, reducedMotion override |
| `customFruits` | `id` | `name` | user-added fruits (excluded from official completion) |
| `meta` | key | — | schemaVersion, lastSeenState snapshot (for celebration diffing), lastRecapWeek |

The catalog is **static code**, not stored in the DB. Each fruit has a stable `id` slug (`dragon-fruit`) that never changes. When a fruit is renamed, the old name becomes an alias.

## Module boundaries

```
src/
  catalog/        fruits.ts (data), schema.ts (zod), art/ (svg)
  engine/         xp.ts, levels.ts, achievements/ (defs + evaluators), streaks.ts,
                  coverage.ts, suggestions.ts, derive.ts, diff.ts  ← NO React, NO Dexie
  db/             dexie.ts, migrations, export-import.ts
  features/       today/, atlas/, fruit/, achievements/, progress/, onboarding/, settings/
  ui/             design-system: Card, ProgressBar, Ring, Sheet, Toast, Badge, tokens.css
  celebrations/   queue + overlays (discovery reveal, level-up, badge unlock)
```

The engine is isolated so it can later run on a server (for sync or anti-cheat) unchanged.

## Achievement definitions as data

```ts
type AchievementDef = {
  id: string; category: 'explorer'|'rainbow'|'globetrotter'|'seasonal'|'collector'|'consistency';
  tiers?: { bronze: number; silver: number; gold: number };
  secret?: boolean;
  evaluate: (s: DerivedCounters) => { progress: number; target: number };
};
```

Adding a badge means adding a definition. The evaluators read pre-computed counters (distinct fruits, by color, by region, and so on), so they stay O(1).

## Time and streaks

- A "day" is the user's **local calendar day** at the moment of eating. Store `eatenDay` explicitly so that traveling across time zones doesn't rewrite history.
- Freezes are *derived*: walk the days in order, earn 1 freeze per 7 consecutive days (max 2 banked), and spend one automatically on a missed day. Vacation ranges count as neutral days.

## Offline/PWA

- Precache the app shell and all fruit SVGs (about 150 × 6 KB ≈ 1 MB) for a fully offline Atlas.
- Show an "Update available" toast when a new service worker is waiting. Never force a reload mid-log.
- Call `navigator.storage.persist()` after onboarding to reduce the chance the browser evicts the data. Remind the user about export if persistence is denied.
