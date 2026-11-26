# Fruits Atlas

## What This Is

Fruits Atlas is a mobile-first web app that turns eating fruit into a collecting game. Every fruit you eat gets logged into your personal Atlas, a collection of illustrated fruit cards. You earn experience (XP), level up, and unlock achievements based on how many fruits you've eaten and, above all, how many *different* ones. The Atlas always shows what you've already discovered and what you haven't tried yet, so there is always a next fruit to hunt for. It's for everyday people who want eating fruit to feel fun and rewarding rather than like a chore.

## Core Value

**Logging a fruit must feel instant and rewarding: within three taps the user sees their Atlas grow and their XP bar move.** If everything else fails, that loop of eating a fruit, logging it, and feeling progress must work.

## Business Context

- **Customer**: Health-curious adults (18–45) who like collecting/progress games; free consumer app
- **Revenue model**: None in v1. Validate engagement first; options later are a cosmetic premium tier or a family plan
- **Success metric**: Week-4 retention ≥ 25% of onboarded users, with a median of ≥ 8 distinct fruits discovered by day 30
- **Strategy notes**: See `.planning/PRD.md`

## Requirements

### Validated

(None yet — ship to validate)

### Active

- [ ] Fast fruit logging (≤3 taps) with servings, form (fresh/dried/juice…) and backdating
- [ ] Curated catalog of 120+ fruits with original illustrations, categories and rarity tiers
- [ ] Collectible Atlas: discovered cards vs. silhouettes, sortable and filterable by category
- [ ] XP economy that rewards variety over volume, with levels and named ranks
- [ ] Achievement system (30+ badges across 6 categories, tiered, with visible progress)
- [ ] Gentle habit loop: daily goal ring, forgiving streaks with freezes, weekly recap
- [ ] Progress and insights: "done vs. still to discover", color/region coverage, try-next suggestions
- [ ] Onboarding that backfills fruits already eaten, plus an allergy/avoid list
- [ ] Local-first, installable PWA that works offline; data export/import
- [ ] Polished, accessible, delightful UI (motion, haptics, dark mode, WCAG 2.2 AA)

The full list is in `.planning/REQUIREMENTS.md`. Epics and user stories are in `.planning/EPICS.md`.

### Out of Scope

- Calorie, macro, or weight tracking — this is an anti-feature. It turns play into dieting and risks harm to people with disordered eating
- Social feeds and public leaderboards in v1 — comparing users invites cheating and anxiety; v1 validates the solo loop first
- Accounts and cloud sync in v1 — local-first keeps v1 private, free to run and fast; sync is a v2 candidate
- Photo/AI fruit recognition in v1 — high cost and error rate; manual logging is faster with good quick-picks
- Native iOS/Android apps — an installable PWA covers v1; native comes only if push notifications or widgets prove essential
- Recipes, meal planning, grocery integrations — dilutes the collecting focus
- Monetization / in-app purchases — not until retention is proven

## Context

- Greenfield. No existing code, brand, or data.
- The user asked for proper product due diligence: PRD, epics, user stories, and category sorting. These live in `.planning/PRD.md`, `.planning/EPICS.md` and `.planning/REQUIREMENTS.md`.
- Proven gamification patterns to borrow from (mechanics only, no look-alikes): collection "dex" completion, discovery reveals, XP bars, forgiving streaks with freezes, tiered badges with visible progress.
- Fruit is unusually well suited to collecting. There are hundreds of species with natural categories (color, botanical family, origin region, season) and real-world rarity, so the categories double as achievement axes.
- The user said "what we have done so far and what we have not done so far". The undiscovered side of the Atlas is a first-class feature, not an empty state.
- The user said "a good base to work with the user". Onboarding captures preferences (avoid list, daily goal) and the data model supports later personalization.

## Constraints

- **Tech stack**: React + TypeScript + Vite PWA, local-first IndexedDB. One codebase, installable, offline, no backend cost in v1
- **Wellbeing**: No calorie or weight metrics anywhere. Missing a day never removes earned progress. The game must be good *for* the user
- **Content licensing**: Fruit illustrations and fun facts must be original or permissively licensed (nutrition data from USDA FoodData Central, which is public domain). No scraped images
- **Performance**: Cold start < 2s on a mid-range phone; logging animations at 60fps
- **Accessibility**: WCAG 2.2 AA. Color-family categories must never rely on color alone
- **Privacy**: All data stays on the device in v1. No analytics that send personal logs off the device

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Installable PWA, mobile-first | Fastest path to phones without app-store overhead; one codebase | — Pending |
| Local-first (IndexedDB), no accounts in v1 | Privacy, zero infra cost, instant UX; sync deferred | — Pending |
| XP rewards variety over volume (diminishing returns per fruit per day) | Healthy behavior + harder to game; "discover" is the fun | — Pending |
| XP/achievements are *derived* from the log, never stored as mutable counters | Edits, deletes and imports always reconcile; no drift bugs | — Pending |
| Forgiving streaks (≥1 fruit/day counts, freezes, vacation mode) | Avoid streak anxiety and guilt; retention through joy | — Pending |
| Onboarding backfill earns flat, reduced XP | Atlas doesn't start empty, but XP isn't inflated | — Pending |
| Original illustrated fruit art in one consistent style | Collectible feel; avoids licensing risk | — Pending |
| Vertical MVP phases (each phase ships a usable slice) | Validate the core loop early | — Pending |

## Evolution

This document evolves at phase transitions and milestone boundaries.

**After each phase transition** (via `/gsd-transition`):
1. Requirements invalidated? → Move to Out of Scope with reason
2. Requirements validated? → Move to Validated with phase reference
3. New requirements emerged? → Add to Active
4. Decisions to log? → Add to Key Decisions
5. "What This Is" still accurate? → Update if drifted

**After each milestone** (via `/gsd:complete-milestone`):
1. Full review of all sections
2. Core Value check — still the right priority?
3. Audit Out of Scope — reasons still valid?
4. Update Context with current state

---
*Last updated: 2026-11-26 after initialization*
