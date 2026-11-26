# Phase 4: Achievements — Context, Summary & Verification

**Completed:** 2026-11-26 (auto mode) · **Requirements:** ACHV-01…06

## Decisions
- **35 achievements** as data (`engine/achievements.ts`), 47 tiers in total, across Explorer, Rainbow, Globetrotter, Seasonal, Collector, Consistency and Secret.
- **Rainbow Week** = most colour families in a single ISO week (4 / 5 / 7). The PRD's "weeks with all colours" wording was ambiguous; this version rewards a full rainbow week at Gold.
- **Collector track counts logged discoveries only** (stricter than the PRD's "not above Bronze" for backfill) so ticking fruits during setup can't hand out rarity badges.
- **Celebrations:** Bronze and Silver unlocks are a toast (merged when several unlock at once); Gold and Secret unlocks play full screen.
- **Badges tab replaces History in the nav**; History moved to Me → Your journey.
- **Revocation warning (ACHV-06):** edits and deletes are simulated first; if a tier would be lost, a confirm sheet defaults to keeping things as they were.

## Delivered
Badges gallery grouped by track with medals (tier colour + track emoji), tier pips, progress ("7/10"), secrets shown as "???", "Closest to unlocking" row, detail sheet with every tier, its XP and the day it was earned.

## Verification
- Engine tests cover every achievement locked / partial / unlocked.
- E2E: First Bite unlocks and shows "Earned today · +25 XP"; deleting the entry that earned it asks first, and "Keep it as it was" leaves the log in place.
