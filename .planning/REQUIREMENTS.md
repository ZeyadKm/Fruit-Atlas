# Requirements: Fruits Atlas

**Defined:** 2026-11-26
**Core Value:** Logging a fruit must feel instant and rewarding: within three taps the user sees their Atlas grow and their XP bar move.

Requirements are sorted into **11 categories** (see `research/FEATURES.md`). Each requirement is user-centric, testable and atomic. Priority uses MoSCoW: **M** = Must, **S** = Should, **C** = Could. User stories with acceptance criteria for each requirement live in `EPICS.md` (one epic per category).

## v1 Requirements

### Platform & Data Ownership (PLAT) — Epic E1

- [x] **PLAT-01** (M): User can install the app to their phone's home screen and open it fully offline, including all fruit art
- [x] **PLAT-02** (M): User's profile, logs and settings persist on the device across sessions and app updates without creating an account
- [x] **PLAT-03** (S): User can export all their data to a single JSON file
- [x] **PLAT-04** (S): User can import a previously exported file to restore their Atlas on a new device or browser, previewing what will change before confirming
- [x] **PLAT-05** (C): User can reset all progress after an explicit two-step confirmation

### Onboarding & Profile (ONBD) — Epic E2

- [x] **ONBD-01** (M): User can finish onboarding (nickname, avatar, hemisphere) in under 60 seconds, with every step skippable
- [x] **ONBD-02** (M): User can backfill fruits they've eaten before from a visual picker, so their Atlas doesn't start empty
- [x] **ONBD-03** (S): User can maintain an avoid list (allergies or dislikes). Fruits on it are hidden from suggestions and excluded from completion totals
- [x] **ONBD-04** (S): User can set and change a daily fruit goal (1–7 servings, default 3)

### Fruit Catalog Content (DATA) — Epic E3

- [x] **DATA-01** (M): User can browse a curated catalog of ≥120 fruits. Each has a name, aliases, an original illustration, color family, botanical family, origin region, peak season and taste profile
- [x] **DATA-02** (M): User sees a rarity tier on every fruit (Common, Uncommon, Rare, Exotic, Legendary)
- [x] **DATA-03** (S): User can read 2–3 fun facts and nutrition highlights (key vitamins and minerals, fiber; never calories) for each fruit
- [x] **DATA-04** (C): User can add a custom fruit missing from the catalog. It can be logged and appears in the Atlas flagged as "custom", but doesn't count toward official completion

### Fruit Logging (LOG) — Epic E4

- [x] **LOG-01** (M): User can log a fruit in ≤3 taps from the Today screen via quick-picks or fuzzy search (including aliases and typos)
- [x] **LOG-02** (M): User sees a quick-pick row of recent and most-logged fruits on the Today screen
- [x] **LOG-03** (M): User can set servings (½–5, default 1) and form (fresh, dried, juice, smoothie, cooked; default fresh) while logging
- [x] **LOG-04** (S): User can backdate a log to any of the previous 7 days
- [x] **LOG-05** (M): User can edit or delete any log entry from their history
- [x] **LOG-06** (C): User can add an optional 1–5 star taste rating and a short note to a log

### Atlas & Discovery (ATLS) — Epic E5

- [x] **ATLS-01** (M): User sees their Atlas as a grid of collectible cards. Discovered fruits show full art; undiscovered fruits show a silhouette, a "?" name and a hint (color, region)
- [x] **ATLS-02** (M): User can filter and sort the Atlas by category: color family, botanical family, origin region, season, rarity, and discovered vs. undiscovered
- [x] **ATLS-03** (S): User can search the Atlas by name or alias
- [x] **ATLS-04** (M): User can open a fruit detail page with art, facts, rarity and personal stats (first eaten, times eaten, average rating)
- [x] **ATLS-05** (M): User sees overall completion % and per-category completion (for example "Citrus 6/14")
- [x] **ATLS-06** (M): User sees a card-reveal celebration the first time they log a new fruit

### Experience & Levels (XP) — Epic E6

- [x] **XP-01** (M): User earns base XP for each logged serving, as defined in PRD §7
- [x] **XP-02** (M): User earns a First Discovery bonus scaled by rarity the first time they log a fruit
- [x] **XP-03** (M): User earns less XP for repeat servings of the same fruit on the same day, capped per fruit per day (variety beats volume)
- [x] **XP-04** (S): User earns a variety bonus for 3 and for 5 distinct fruits in a single day
- [x] **XP-05** (M): User always sees an XP bar showing level, rank and progress to the next level
- [x] **XP-06** (M): User sees a level-up celebration showing the new level and, at rank thresholds, the new rank name
- [x] **XP-07** (M): User's XP, level and discoveries recalculate correctly after any edit, delete, backdate or import
- [x] **XP-08** (S): User sees a "+XP" breakdown (base, discovery, variety) right after each log

### Achievements (ACHV) — Epic E7

- [x] **ACHV-01** (M): User can earn ≥30 achievements across 6 tracks: Explorer (distinct fruits), Rainbow (color families), Globetrotter (regions), Seasonal (in-season fruits), Collector (rarity), Consistency (streaks and days logged)
- [x] **ACHV-02** (S): User can progress through Bronze, Silver and Gold tiers on tiered achievements
- [x] **ACHV-03** (M): User sees an achievement gallery where locked achievements show progress (for example "7/10") and a hint
- [x] **ACHV-04** (M): User sees an unlock celebration and receives the achievement's XP reward
- [x] **ACHV-05** (C): User can discover secret achievements (for example "Surprise, it's a fruit!" for tomato or avocado) that are revealed only on unlock
- [x] **ACHV-06** (S): User is warned before a delete or edit would revoke an earned achievement

### Habits & Streaks (HABT) — Epic E8

- [x] **HABT-01** (M): User sees a daily goal ring on the Today screen that fills toward their daily goal
- [x] **HABT-02** (M): User builds a day streak by logging ≥1 fruit per local calendar day
- [x] **HABT-03** (S): User earns streak freezes (1 per 7 consecutive days, max 2 banked) that are spent automatically on a missed day
- [x] **HABT-04** (S): User sees an in-app weekly recap on the first open of each week (fruits eaten, new discoveries, XP gained, colors covered)

### Wellbeing (WELL) — cross-cutting, stories in Epics E6 & E8

- [x] **WELL-01** (M): User never loses XP, levels or achievements by missing days
- [x] **WELL-02** (S): User earns slightly less XP for juice, smoothie, dried and cooked forms, with friendly copy (no shaming)
- [x] **WELL-03** (S): User can turn on vacation mode, which pauses their streak for a chosen date range

### Progress & Insights (PROG) — Epic E9

- [x] **PROG-01** (M): User sees a "Done vs. To Discover" dashboard: discovered count, remaining per category, and the 3 achievements closest to unlocking
- [x] **PROG-02** (S): User sees a rainbow wheel of the color families they've eaten this week
- [x] **PROG-03** (S): User sees a calendar heatmap of their logging history
- [x] **PROG-04** (M): User gets 3–5 "Try Next" suggestions ranked by in-season fit, the next rarity tier and the nearest achievement unlock, excluding the avoid list
- [x] **PROG-05** (S): User sees region coverage (fruits discovered per origin region)
- [x] **PROG-06** (C): User sees personal stats: total servings, top fruits and highest-rated fruits

### Delight & Accessibility (FEEL) — Epic E10

- [x] **FEEL-01** (M): User can use light or dark theme (follows the system by default, can be overridden)
- [x] **FEEL-02** (M): User feels consistent motion and haptic feedback on key actions, and can turn on reduced motion and turn off haptics
- [x] **FEEL-03** (M): User with assistive tech can complete all core flows. The app meets WCAG 2.2 AA (contrast, labels, 44px targets, color never the only signal)
- [x] **FEEL-04** (C): User can turn on optional sound effects (off by default)
- [x] **FEEL-05** (M): User experiences a cold start under 2s and smooth (60fps) logging and celebration animations on a mid-range phone

## v2 Requirements

Deferred. Tracked but not in the current roadmap.

### Social (SOCL)
- **SOCL-01**: User can share an Atlas or achievement card as an image
- **SOCL-02**: User can add friends and see their discovery counts (no leaderboards)
- **SOCL-03**: User can create family profiles on one device (kids mode)

### Sync (SYNC)
- **SYNC-01**: User can create an optional account and sync their Atlas across devices
- **SYNC-02**: Sync merges offline edits from multiple devices without losing logs

### Notifications (NOTF)
- **NOTF-01**: User can opt in to a daily reminder at a chosen time (Web Push)
- **NOTF-02**: User receives a "streak at risk" nudge (opt-in only)

### Events (EVNT)
- **EVNT-01**: User can take on weekly quests (for example "Eat 3 berries")
- **EVNT-02**: User can join seasonal events with limited-time badges (for example "Summer Stone Fruit Fest")

### Expansion (EXPN)
- **EXPN-01**: User can view an interactive world map of fruit origins
- **EXPN-02**: User can log by photo with AI recognition
- **EXPN-03**: User sees fruit names in their own language
- **EXPN-04**: User can unlock cosmetic card frames and avatar items with XP

## Out of Scope

| Feature | Reason |
|---------|--------|
| Calorie, macro, sugar or weight tracking | Anti-feature: turns play into dieting; harm risk for people with disordered eating |
| Public leaderboards | Encourage fake logging and comparison anxiety |
| Losing XP/levels as a penalty | Punishment drives users away; progress only goes up |
| Ads | Break the collectible, cozy feel; not needed with no infra cost |
| In-app purchases (v1) | Validate retention first |
| Recipes, meal plans, grocery/shopping integrations | Dilutes the collecting focus |
| Vegetables, nuts, other foods | Keep the collection finite and themed; possible future "Atlas expansions" |
| Native iOS/Android apps (v1) | The PWA covers v1; revisit with Capacitor if widgets or push are needed |

## Definition of Done

A requirement is **Complete** when:
1. Its user story acceptance criteria in `EPICS.md` pass
2. Engine logic has unit tests (Vitest); user-facing flows have an E2E check (Playwright, 390×844 viewport)
3. It works offline and in both themes, and passes an automated a11y scan (axe) with no serious violations
4. The copy follows the wellbeing principles: no calories, no shaming, no punishment
5. It's committed and listed in a phase SUMMARY

**Release criteria for v1:** all **M** requirements Complete; ≥80% of **S** Complete; Lighthouse PWA and Accessibility ≥ 95; the 3-tap logging E2E test passes; zero data-loss bugs open.

## Traceability

| Requirement | Phase | Status |
|-------------|-------|--------|
| PLAT-01 | Phase 1 | Complete |
| PLAT-02 | Phase 1 | Complete |
| ONBD-01 | Phase 1 | Complete |
| ONBD-02 | Phase 1 | Complete |
| DATA-01 | Phase 1 | Complete |
| DATA-02 | Phase 1 | Complete |
| LOG-01 | Phase 1 | Complete |
| LOG-02 | Phase 1 | Complete |
| LOG-03 | Phase 1 | Complete |
| LOG-04 | Phase 1 | Complete |
| LOG-05 | Phase 1 | Complete |
| FEEL-01 | Phase 1 | Complete |
| ATLS-01 | Phase 2 | Complete |
| ATLS-02 | Phase 2 | Complete |
| ATLS-03 | Phase 2 | Complete |
| ATLS-04 | Phase 2 | Complete |
| ATLS-05 | Phase 2 | Complete |
| ATLS-06 | Phase 2 | Complete |
| DATA-03 | Phase 2 | Complete |
| DATA-04 | Phase 2 | Complete |
| ONBD-03 | Phase 2 | Complete |
| LOG-06 | Phase 2 | Complete |
| XP-01 | Phase 3 | Complete |
| XP-02 | Phase 3 | Complete |
| XP-03 | Phase 3 | Complete |
| XP-04 | Phase 3 | Complete |
| XP-05 | Phase 3 | Complete |
| XP-06 | Phase 3 | Complete |
| XP-07 | Phase 3 | Complete |
| XP-08 | Phase 3 | Complete |
| WELL-02 | Phase 3 | Complete |
| ACHV-01 | Phase 4 | Complete |
| ACHV-02 | Phase 4 | Complete |
| ACHV-03 | Phase 4 | Complete |
| ACHV-04 | Phase 4 | Complete |
| ACHV-05 | Phase 4 | Complete |
| ACHV-06 | Phase 4 | Complete |
| HABT-01 | Phase 5 | Complete |
| HABT-02 | Phase 5 | Complete |
| HABT-03 | Phase 5 | Complete |
| HABT-04 | Phase 5 | Complete |
| ONBD-04 | Phase 5 | Complete |
| WELL-01 | Phase 5 | Complete |
| WELL-03 | Phase 5 | Complete |
| PROG-01 | Phase 6 | Complete |
| PROG-02 | Phase 6 | Complete |
| PROG-03 | Phase 6 | Complete |
| PROG-04 | Phase 6 | Complete |
| PROG-05 | Phase 6 | Complete |
| PROG-06 | Phase 6 | Complete |
| PLAT-03 | Phase 7 | Complete |
| PLAT-04 | Phase 7 | Complete |
| PLAT-05 | Phase 7 | Complete |
| FEEL-02 | Phase 7 | Complete |
| FEEL-03 | Phase 7 | Complete |
| FEEL-04 | Phase 7 | Complete |
| FEEL-05 | Phase 7 | Complete |

**Coverage:**
- v1 requirements: 57 total (M: 33 · S: 18 · C: 6)
- Mapped to phases: 57
- Unmapped: 0 ✓

---
*Requirements defined: 2026-11-26*
*Last updated: 2026-11-26 after Phase 7*
