# Phase 1: First Bite — Context

**Gathered:** 2026-11-26 (auto mode: decisions made by Claude on the owner's standing approval)
**Goal:** A new user can install the app, onboard in under a minute with their fruit history backfilled, and log a fruit in ≤3 taps. Their log persists offline.
**Requirements:** PLAT-01, PLAT-02, ONBD-01, ONBD-02, DATA-01, DATA-02, LOG-01, LOG-02, LOG-03, LOG-04, LOG-05, FEEL-01

## Decisions

### Stack (locked)
- React 19 + TypeScript 6 (strict) + Vite 8, `vite-plugin-pwa` (generateSW, autoUpdate prompt), Tailwind CSS 4 with CSS-variable tokens.
- Dexie 4 + `dexie-react-hooks` for storage; Zustand only for ephemeral UI state (sheet open, toasts).
- Fuse.js for fuzzy search over names + aliases. `motion` for spring animations. Zod for catalog validation in tests.
- Routing: React Router (`/`, `/atlas`, `/me`, `/onboarding`). Hash-free browser routes with SPA fallback.
- Tests: Vitest (unit, jsdom + fake-indexeddb) and Playwright 1.63 (E2E, iPhone-sized viewport).
- TypeScript 6, not 7: the native TS 7 compiler is too new for the plugin ecosystem.

### Navigation in Phase 1
- Bottom tab bar: **Today · Atlas · (+) Log · History · Me**. History holds the Badges slot until Phase 4 (then moves under Me), so no empty "coming soon" screen ships.
- Atlas in Phase 1 is a simple discovered-first grid with completion count (full filters, silhouettes polish and detail pages are Phase 2).

### Art (resolves PRD Q2 for v1)
- Procedural SVG art: each catalog fruit has `art: { shape, body, accent, leaf }`; one renderer draws 16 shape archetypes in a single soft, flat style. Silhouette = same shape, single fill. Zero licensing risk, tiny bundle, consistent look. A human illustrator can replace hero fruits later without changing data.

### Catalog
- ~130 fruits authored as typed data (`src/catalog/fruits.data.ts`), validated by a Zod schema in a unit test (counts, enums, coverage minimums, rarity mix).
- Facts and nutrition highlights are authored now (cheap while writing data) even though the detail page ships in Phase 2.

### Logging
- Half servings allowed (resolves PRD Q4): stepper ½ → 5 in ½ steps, default 1.
- Log sheet defaults: 1 serving, fresh, today → "Add" is always one tap away. Day chips: Today, Yesterday, then 5 weekday chips.
- Quick-picks: up to 8 = recent (last 14 days) first, then most frequent (30 days), then backfilled, then most popular.
- Edit/delete from Today's list and Me → History; delete has a 5 s Undo toast.
- New-fruit feedback in Phase 1 = a "New discovery!" toast with the card art; the full reveal overlay is Phase 2.

### Onboarding
- Steps: Welcome → Nickname + avatar (12 fruit avatars) → Hemisphere (pre-filled from time zone/locale) → Backfill grid (top 40 by popularity + search) → Done summary. Every step skippable.
- `navigator.storage.persist()` requested at the end of onboarding; result stored in settings.

### Data & days
- `eatenDay` = `YYYY-MM-DD` in the device's local zone at log time; stored explicitly. `eatenAt` ISO timestamp kept too.
- Backfill entries are `source: 'backfill'`, `servings: 0`, `eatenDay` = onboarding day; they count as discoveries only (never as servings).
- All IDs are UUIDs (`crypto.randomUUID`).

### Look & feel
- Warm "paper" light theme and a deep plum-ink dark theme, both from CSS variables; follows the system, overridable in Me.
- Fonts bundled locally (offline-safe) via Fontsource: a rounded display face for headings and numbers, a neutral sans for UI.
- Motion respects `prefers-reduced-motion`. Tap targets ≥ 44 px.

## Out of this phase
XP, levels, achievements, streaks, filters/detail pages, export/import (later phases).
