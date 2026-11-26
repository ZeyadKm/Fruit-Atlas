# Phase 6: Progress & Insights — Context, Summary & Verification

**Completed:** 2026-11-26 (auto mode) · **Requirements:** PROG-01…06

## Decisions
- **Progress lives at `/progress`**, linked from Today ("More ideas" on the Try Next card) and Me → Your journey, rather than taking a nav slot.
- **Closest to complete** lists categories you've started first, then those with the fewest fruits left.
- **Rainbow wheel** uses labelled segments plus a text list with ✓ (colour is never the only signal); tapping a colour lists in-season fruits of that colour.
- **Region tiles** open the Atlas pre-filtered to that region.
- **Heatmap** shows one month at a time (back through history), shaded by servings, vacation days marked, tap a day to see its logs.
- **Try Next** shows names (with silhouettes) and reasons: on your list, in season, +1 toward a collector badge, the next rarity up.

## Verification
- E2E `progress shows done vs to-discover…`: discovered count, rainbow reflects a red fruit, regions, today's calendar cell, Try Next, colour ideas.
- Accessibility audit (light + dark) passes on Progress, Badges, Today, Atlas, detail pages, History, Me and the log sheet.
