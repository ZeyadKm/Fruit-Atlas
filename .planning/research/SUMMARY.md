# Project Research Summary

**Project:** Fruits Atlas
**Researched:** 2026-11-26
**Inputs:** STACK.md · FEATURES.md · ARCHITECTURE.md · PITFALLS.md

## Key Findings

**Stack:** A React 19 + TypeScript + Vite PWA. Dexie (IndexedDB) for local-first storage, Tailwind v4 design tokens, Motion for spring animations, Fuse.js search, Vitest + Playwright. No backend in v1.

**Architecture:** An append-only log of fruit entries is the single source of truth. A pure `deriveGameState()` engine computes XP, levels, achievements, streaks, coverage and suggestions. Diffing the previous and next state produces the celebration events. The fruit catalog is static, typed, schema-validated content.

**Table stakes:** 3-tap logging, a collection grid with a completion %, an XP bar and levels, badges, a streak, dark mode, offline use, edit/delete.

**Differentiators:**
1. Silhouettes of undiscovered fruits plus per-category completion (the "not done yet" half of the Atlas)
2. Variety-weighted XP with rarity-scaled discovery bonuses
3. Catalog categories (color, family, region, season, rarity) used as both filters *and* achievement tracks
4. Onboarding backfill so progress starts above zero
5. Forgiving streaks (freezes, vacation mode) and a no-punishment design
6. Try Next suggestions (in season, closest to unlocking a badge, excluding the avoid list)

**Watch out for:** logging friction, XP inflation and the backfill exploit, stored counters drifting out of sync, time-zone and streak bugs, health-harm framing, allergies, licensing of art and facts, iOS storage eviction, too many celebrations at once.

## Implications for Roadmap

1. **Phase 1 must ship the core loop end to end** (catalog → onboarding → log → see it in the Atlas) to test the core value early.
2. **Build the engine as a pure module with table-driven tests from day one.** XP, achievements and streaks all plug into it.
3. **Write the catalog content alongside the code.** Art and facts are the long pole. Ship a 120-fruit catalog with art in Phase 1 (facts can arrive in Phase 2).
4. **Order the game layers XP → Achievements → Habits.** Each layer depends on the counters from the one before.
5. **Treat insights and suggestions as a late layer.** They read everything else.
6. **Put polish, a11y, export/import and launch hardening in the final phase**, but design tokens, reduced motion and a11y basics are built from Phase 1.

## Confidence

| Area | Confidence | Notes |
|------|------------|-------|
| Stack | High | Mainstream, well-documented tools |
| Features | High | Mechanics proven across collecting and habit games |
| Architecture | High | Event-sourced derivation is a good fit for the small data volume |
| XP balance numbers | Medium | Starting values in PRD §7; tune with real usage |
| Content effort | Medium | 120+ original illustrations is the biggest effort; consider a phased art drop |

## Sources

- Internal domain knowledge of gamified habit and collection product patterns (streak freezes, collection completion, tiered badges, discovery reveals)
- USDA FoodData Central licensing (public domain US Government data)
- Web platform: PWA install and Web Push on iOS 16.4+ for home-screen apps; the StorageManager `persist()` API
- No live web research was run in this session; recheck library versions at Phase 1 planning
