# Phase 1: First Bite — Summary

**Completed:** 2026-11-26 · **Plans:** 4/4 · **Requirements delivered:** PLAT-01, PLAT-02, ONBD-01, ONBD-02, DATA-01, DATA-02, LOG-01, LOG-02, LOG-03, LOG-04, LOG-05, FEEL-01

## What shipped

| Plan | Delivered |
|------|-----------|
| 01-01 Scaffold | React 19 + TS 6 + Vite 8 PWA (generateSW, update prompt), Tailwind 4 design tokens (warm paper light / plum ink dark), Latin-only bundled fonts (Fredoka + Nunito), Dexie schema v1, app shell with bottom nav, toasts, bottom sheet, generated app icons |
| 01-02 Catalog + art | 130 fruits (`src/catalog/fruits.data.ts`) with all five category axes, rarity, facts, nutrition highlights; Zod schema + coverage tests; procedural SVG art with 16 shape archetypes and silhouette mode; Fuse.js search over names and aliases |
| 01-03 Onboarding | 5 skippable steps: welcome, nickname + 12 fruit buddies, hemisphere (guessed from time zone), backfill picker (top 40 + search, stamp animation), "You've already discovered N fruits!" summary; requests persistent storage |
| 01-04 Today + logging | Today (greeting, Atlas progress, quick-picks, eaten today, recent discoveries, still-to-discover silhouettes), log sheet (search, ½–5 servings, 5 forms, 7 day chips), new-discovery toast, edit/delete with 5 s Undo, History by day, basic Atlas grid (All / Collected / To discover), Me (profile, hemisphere, theme, reduced motion, haptics, install) |

## Catalog at a glance
130 fruits · rarity 37 common / 39 uncommon / 27 rare / 20 exotic / 7 legendary · every colour ≥ 10, every region ≥ 9, every group ≥ 7, every season ≥ 10 · 8 "surprise" fruits (tomato, avocado, cucumber, bell pepper, eggplant, olive, pumpkin, bush tomato).

## Decisions made during execution
- **History tab in the nav** (Today · Atlas · + · History · Me). It holds the Badges slot until Phase 4, when History moves under Me.
- **Atlas taps:** a collected card opens the log sheet for that fruit; an undiscovered card shows its hints as a toast (silhouette kept). The detail page replaces both in Phase 2.
- **Search threshold 0.3** (0.38 matched "dragon" to Longan). Prefix matches rank first.
- **Bush tomato** kept as a surprise fruit (eight, not seven).
- **Fonts:** only Latin + Latin Extended subsets are bundled, cutting the precache from 922 KB to 851 KB.

## Issues found and fixed
- An effect returned `window.scrollTo(...)`'s result, which crashed the redirect to onboarding under mobile emulation. Now a block body.
- Undiscovered-fruit toasts revealed full art; toasts now support silhouettes.
- Pineapple drew a second leaf over its crown; melon stripes used the flesh colour.

## Known gaps / follow-ups
- JS bundle is 653 KB (207 KB gzip) in one chunk; code-splitting is in the Phase 7 performance pass.
- Nutrition highlights for ~8 rare fruits (tejocote, miracle berry, safou, muntries, bush tomato, marang, ackee, Australian natives) are cautious single entries; verify against USDA FoodData Central in Phase 2 when the detail page shows them.
- Some origin regions and seasons for rare fruits are best guesses (listed in the catalog agent's notes); review during the Phase 2 content pass.

## Tests
- Unit (Vitest): 21 tests — catalog schema and coverage, search, seasons, local-day helpers incl. DST, logging, backfill, quick-picks, persistence.
- E2E (Playwright, iPhone 13 viewport): 9 tests — onboarding, skip setup, tap budget, discovery, servings/form/backdate, edit/delete/undo, reload + offline, theme persistence, Atlas views.

Screenshots: `screens/`.
