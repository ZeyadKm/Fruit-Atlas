# Phase 2: The Atlas — Context, Summary & Verification

**Completed:** 2026-11-26 (auto mode) · **Requirements:** ATLS-01…06, DATA-03, DATA-04, ONBD-03, LOG-06

## Decisions (made during discuss/plan)
- **Facts unlock on discovery.** Undiscovered fruit pages show hints (colour, family, region, season, taste) and "Discover this fruit to unlock N fun facts" instead of the facts, because most facts name the fruit. Deviation from the EPICS wording, chosen to keep the mystery.
- **Search reveals names, never art.** Atlas search results and pages opened from search (`?seen=1`) show the name; the art stays a silhouette until logged (ATLS-03).
- **Avoid list lives in Me → Preferences and on every fruit page.** It is not an onboarding step, to keep onboarding under 60 s.
- **Custom fruits** are created from an empty log search ("Add “X” as your own fruit?", optional colour). They live in a `customFruits` table (schema v2), get generic art in their colour, and appear in a separate "Your own fruits" section. They never count toward completion.
- **Rating and note** sit behind "+ Rate it or add a note" so the default log is still 2–3 taps.
- **Celebration queue** (`state/celebrations.ts` + `features/celebrate/CelebrationLayer.tsx`) plays full-screen moments one at a time; built with level-up, badge and goal variants ready for Phases 3–5. Confetti for Rare and above. Synthesized sound effects (Web Audio, off by default) added early because the layer needed them.
- **Post-log effects centralised** in `state/actions.ts` (log, edit, delete) so later phases add XP, badges and warnings in one place.
- **Schema v2:** profile gains `avoid`, `goals`, `vacations`, `tryNext`; settings gains `sound`, `seenTips`, `lastRecapWeek`, `lastStreakNotice`, `atlasFilters`.

## Delivered
| Req | How |
|-----|-----|
| ATLS-01 | Card grid, silhouettes with colour + region hints and shimmer, rarity frames, legendary foil |
| ATLS-02 | Filter sheet: family, colour, region, season (hemisphere-aware), rarity; 5 sorts; removable chips; saved to settings |
| ATLS-03 | Atlas search (shared fuzzy engine) |
| ATLS-04 | `/atlas/:fruitId` with art, names, rarity, five attributes, your stats (times, servings, rating, first discovered, latest note), Log button |
| ATLS-05 | Overall and per-value completion ("Citrus 6/14", ✓ when complete), avoid-aware |
| ATLS-06 | Full-screen card flip with rarity glow, confetti for Rare+, haptic, #n, a fun fact; cross-fade under reduced motion; tap/Escape to continue, auto-advances after 5 s |
| DATA-03 | Facts + "Good source of" chips on the detail page (no calorie or sugar numbers) |
| DATA-04 | Custom fruits |
| ONBD-03 | Avoid list: hidden from completion, dimmed "Hidden by you", sinks to the end of the grid |
| LOG-06 | 1–5 stars and a 140-character note; detail page shows average rating and latest note |

## Bugs found and fixed
- Sheets opened inside a page rendered beneath the bottom nav (stacking context). Sheets now render in a portal.
- Two E2E tests had timing assumptions (navigating before the save finished; going offline before the service worker controlled the page). Fixed in the tests.

## Verification
- Success criteria 1–5 (ROADMAP) all observed in E2E or screenshots: `e2e/atlas.spec.ts` (6 tests) + updated discovery test in `e2e/core.spec.ts`. Full E2E suite: 15/15 passing.
- Screens: `reveal.png`, `detail.png`, `detail-undiscovered.png`, `filters.png`.
