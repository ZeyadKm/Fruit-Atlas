# Roadmap: Fruits Atlas

## Overview

Seven vertical-MVP phases. Each one ships a usable slice that can be tested on a phone. Phase 1 proves the core loop (eat → log → see it in your Atlas). Phases 2–5 stack the game layers in dependency order: Atlas → XP → Achievements → Habits. Phase 6 adds insights that read every other layer. Phase 7 hardens the app for public launch: data ownership, accessibility, performance and polish. Closed beta starts after Phase 4.

## Phases

**Phase Numbering:**
- Integer phases (1, 2, 3): Planned milestone work
- Decimal phases (2.1, 2.2): Urgent insertions (marked with INSERTED)

- [x] **Phase 1: First Bite** - PWA shell, design system, catalog, onboarding with backfill, 3-tap logging
- [x] **Phase 2: The Atlas** - Collectible card grid, silhouettes, category filters, fruit detail, discovery reveal
- [x] **Phase 3: Experience & Levels** - Variety-weighted XP engine, XP bar, ranks, level-up celebrations
- [x] **Phase 4: Achievements** - 30+ tiered badges across 6 tracks, gallery with progress, unlock celebrations
- [x] **Phase 5: Habits & Streaks** - Daily goal ring, forgiving streaks with freezes, vacation mode, weekly recap
- [x] **Phase 6: Progress & Insights** - Done vs. To Discover dashboard, rainbow wheel, regions, heatmap, Try Next
- [x] **Phase 7: Launch Polish** - Export/import/reset, motion and haptics spec, WCAG AA, performance, sounds

## Phase Details

### Phase 1: First Bite
**Goal**: A new user can install the app, onboard in under a minute with their fruit history backfilled, and log a fruit in ≤3 taps. Their log persists offline.
**Mode:** mvp
**Depends on**: Nothing (first phase)
**Requirements**: PLAT-01, PLAT-02, ONBD-01, ONBD-02, DATA-01, DATA-02, LOG-01, LOG-02, LOG-03, LOG-04, LOG-05, FEEL-01
**UI hint**: yes
**Success Criteria** (what must be TRUE):
  1. On a phone, the user can install the PWA, go offline, reopen it and still see their data and all fruit art
  2. A first-time user completes onboarding, including backfill, in ≤60s and lands on Today with their backfilled fruits as quick-picks
  3. Logging a fruit from Today takes ≤3 taps (enforced by an E2E test), and the user can edit, delete or backdate it
  4. The catalog has ≥120 schema-valid fruits, each with art, a silhouette, categories and a rarity tier
  5. Light and dark themes both work from shared design tokens
**Plans**: 4 plans

Plans:
- [x] 01-01: Project scaffold: Vite/React/TS, Tailwind tokens (light/dark), PWA manifest + service worker, Dexie schema, test scripts (Vitest, Playwright)
- [x] 01-02: Fruit catalog: Zod schema, ≥120 entries with categories and rarity, art pipeline (SVG + silhouettes), catalog validation test
- [x] 01-03: Onboarding flow: nickname/avatar/hemisphere, backfill picker, storage.persist()
- [x] 01-04: Today screen + logging: quick-picks, fuzzy search, log sheet (servings/form/day), history edit/delete with undo, 3-tap E2E

### Phase 2: The Atlas
**Goal**: The user explores their collection: discovered fruits as full cards, undiscovered ones as enticing silhouettes. They can filter by any category, read about each fruit, and get a reveal moment for every new discovery.
**Mode:** mvp
**Depends on**: Phase 1
**Requirements**: ATLS-01, ATLS-02, ATLS-03, ATLS-04, ATLS-05, ATLS-06, DATA-03, DATA-04, ONBD-03, LOG-06
**UI hint**: yes
**Success Criteria** (what must be TRUE):
  1. The Atlas grid shows every catalog fruit; undiscovered ones are silhouettes with color and region hints, scrolling smoothly
  2. The user can filter by color, botanical group, region, season, rarity and status, and sees per-category completion ("Citrus 6/14")
  3. Logging a never-before-eaten fruit plays a rarity-styled card reveal (cross-fade with reduced motion)
  4. Fruit detail shows facts, nutrition highlights and personal stats, including the user's rating and note
  5. Fruits on the avoid list leave the completion denominators; custom fruits can be logged but don't count toward completion
**Plans**: 3 plans

Plans:
- [x] 02-01: Atlas grid, filter/sort sheet, search, completion counters (engine: coverage.ts)
- [x] 02-02: Fruit detail page + facts/nutrition content pass + rating/note on logs
- [x] 02-03: Celebration queue + discovery reveal overlay; avoid list; custom fruits

### Phase 3: Experience & Levels
**Goal**: Every log earns visible, variety-weighted XP. The user levels up through named ranks, and stats always reconcile after edits.
**Mode:** mvp
**Depends on**: Phase 2
**Requirements**: XP-01, XP-02, XP-03, XP-04, XP-05, XP-06, XP-07, XP-08, WELL-02
**UI hint**: yes
**Success Criteria** (what must be TRUE):
  1. After each log the user sees a +XP breakdown (base, discovery, variety), and the XP bar animates toward the next level
  2. Repeat servings of the same fruit on the same day earn less, then nothing; 3 or 5 distinct fruits in a day earn a bonus
  3. Crossing a level shows a level-up overlay; crossing a rank threshold shows the new rank name and emblem
  4. Editing, deleting, backdating or importing logs produces identical XP to a fresh replay of the history (property tests pass)
  5. A 90-day persona simulation lands within the PRD §7.2 level ranges
**Plans**: 3 plans

Plans:
- [x] 03-01: Engine: xp.ts + levels.ts + derive.ts (pure), economy config, table/property/simulation tests
- [x] 03-02: State diff → celebration events; level-up overlay; merge rules
- [x] 03-03: XP bar header, +XP breakdown toast, "How XP works" explainer, form-multiplier tip copy

### Phase 4: Achievements
**Goal**: The user chases 30+ achievements across Explorer, Rainbow, Globetrotter, Seasonal, Collector and Consistency tracks (plus secrets), with visible progress and rewarding unlocks.
**Mode:** mvp
**Depends on**: Phase 3
**Requirements**: ACHV-01, ACHV-02, ACHV-03, ACHV-04, ACHV-05, ACHV-06
**UI hint**: yes
**Success Criteria** (what must be TRUE):
  1. The Badges tab lists every non-secret achievement grouped by track, and locked ones show progress (for example "7/10") and a hint
  2. Unlocking a badge shows a toast (Bronze/Silver) or overlay (Gold/Secret) and adds its XP, without stacking popups
  3. Tiered badges advance Bronze → Silver → Gold, and secret badges appear only once unlocked
  4. An edit or delete that would revoke a badge asks for confirmation first
**Plans**: 2 plans

Plans:
- [x] 04-01: Achievement definitions as data + evaluators + counters; unit tests per badge; revocation detection
- [x] 04-02: Badges gallery, closest-to-unlock row, unlock toasts/overlays in the celebration queue
**Milestone**: Closed beta (about 20 users) after this phase

### Phase 5: Habits & Streaks
**Goal**: A gentle daily habit: a goal ring, a streak that forgives (freezes, vacation), a weekly recap, and no progress is ever lost.
**Mode:** mvp
**Depends on**: Phase 4
**Requirements**: HABT-01, HABT-02, HABT-03, HABT-04, ONBD-04, WELL-01, WELL-03
**UI hint**: yes
**Success Criteria** (what must be TRUE):
  1. Today shows a goal ring that fills toward the user's chosen goal (1–7) and a streak counter
  2. Missing a day spends a banked freeze automatically and tells the user, and the streak survives
  3. Vacation mode keeps streaks intact over the chosen range; breaking a streak never touches XP or badges
  4. On the first open of a new week, the user sees a weekly recap card
  5. Streak tests pass across time zones, DST and midnight boundaries
**Plans**: 2 plans

Plans:
- [x] 05-01: Engine: streaks.ts (freezes, vacation), goal tracking; time-zone/DST tests; Consistency badges wired to real streaks
- [x] 05-02: Goal ring, streak UI, freeze notice, vacation settings, weekly recap card + archive, daily goal prompt

### Phase 6: Progress & Insights
**Goal**: The user always knows what they've done, what's left, and which fruit to try next.
**Mode:** mvp
**Depends on**: Phase 5
**Requirements**: PROG-01, PROG-02, PROG-03, PROG-04, PROG-05, PROG-06
**UI hint**: yes
**Success Criteria** (what must be TRUE):
  1. The Progress screen shows discovered/total, remaining per category sorted by closest to completion, and the 3 nearest achievements
  2. The user sees this week's rainbow wheel, region coverage tiles and a history heatmap with tappable days
  3. Try Next shows 3–5 undiscovered, in-season suggestions with reasons, never including avoided fruits
  4. Personal stats show totals, top fruits and highest-rated fruits
**Plans**: 2 plans

Plans:
- [x] 06-01: Engine: suggestions.ts (ranking + reasons), stats; tests incl. avoid-list exclusion and hemisphere seasons
- [x] 06-02: Progress screen: dashboard, rainbow wheel, region board, heatmap, stats; Try Next card on Today

### Phase 7: Launch Polish
**Goal**: The app is public-launch ready: users own their data, everyone can use it, and it feels premium and fast.
**Mode:** mvp
**Depends on**: Phase 6
**Requirements**: PLAT-03, PLAT-04, PLAT-05, FEEL-02, FEEL-03, FEEL-04, FEEL-05
**UI hint**: yes
**Success Criteria** (what must be TRUE):
  1. The user can export to JSON, import with a preview (replace or merge) and reset with a double confirmation, with no data loss in round-trip tests
  2. Reduced-motion and haptics settings are respected by every animation and celebration; optional sounds work and are off by default
  3. All core flows pass a screen-reader walkthrough and an axe scan with zero serious violations; color is never the only signal
  4. Cold start < 2s on a mid-range phone; Lighthouse Performance ≥ 90, PWA/Accessibility ≥ 95
  5. v1 release criteria from REQUIREMENTS.md "Definition of Done" are met
**Plans**: 3 plans

Plans:
- [x] 07-01: Data ownership: export/import (validation, preview, merge), reset; round-trip tests
- [x] 07-02: Motion/haptics/sound spec + settings; a11y audit & fixes
- [x] 07-03: Performance pass, Lighthouse budget in CI, launch checklist (Q1/Q3 decisions)

## Progress

**Execution Order:**
Phases execute in numeric order: 1 → 2 → 3 → 4 → 5 → 6 → 7

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 1. First Bite | 4/4 | Complete | 2026-11-26 |
| 2. The Atlas | 3/3 | Complete | 2026-11-26 |
| 3. Experience & Levels | 3/3 | Complete | 2026-11-26 |
| 4. Achievements | 2/2 | Complete | 2026-11-26 |
| 5. Habits & Streaks | 2/2 | Complete | 2026-11-26 |
| 6. Progress & Insights | 2/2 | Complete | 2026-11-26 |
| 7. Launch Polish | 3/3 | Complete | 2026-11-26 |
