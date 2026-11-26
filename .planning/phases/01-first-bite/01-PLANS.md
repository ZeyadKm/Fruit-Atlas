# Phase 1: First Bite — Plans

Four plans. 01-01 runs first; 01-02 (catalog data) ran in parallel with it; 01-03 and 01-04 follow.

---

## 01-01 — Scaffold, design system, storage, CI scripts
**Requirements:** PLAT-01, PLAT-02, FEEL-01
**Tasks**
1. `package.json`, Vite + React + TS config, Tailwind 4 via `@tailwindcss/vite`, Fontsource fonts.
2. Design tokens (`src/ui/tokens.css`): colors, radii, shadows, rarity colors; light + dark; `data-theme` override.
3. PWA: manifest (name, icons generated from the procedural art), `generateSW` precaching all assets, update-available toast.
4. Dexie schema v1: `logs`, `profile`, `settings`, `meta` (+ indexes `fruitId`, `eatenDay`, `[fruitId+eatenDay]`).
5. App shell: router, bottom tab bar, toast system, theme provider.
6. Scripts: `dev`, `build`, `preview`, `test` (Vitest), `e2e` (Playwright), `typecheck`, `lint`.
**Done when:** `npm run build` succeeds, the app installs as a PWA, and data survives reload (unit test with fake-indexeddb).

## 01-02 — Fruit catalog + procedural art
**Requirements:** DATA-01, DATA-02
**Tasks**
1. `src/catalog/types.ts` (types + enums + labels), `fruits.data.ts` (~130 entries).
2. `src/catalog/schema.ts` (Zod) + `catalog.test.ts` (count ≥120, unique ids, coverage per axis, rarity mix, no calorie words).
3. `src/art/FruitArt.tsx`: 16 shape archetypes, discovered + silhouette modes, rarity frame.
4. `src/catalog/search.ts`: Fuse index over name + aliases; tests for "litchi" → lychee and "mangoe" → mango.
**Done when:** catalog test passes and every fruit renders in both modes.

## 01-03 — Onboarding with backfill
**Requirements:** ONBD-01, ONBD-02, PLAT-02
**Tasks**
1. Onboarding route with 5 skippable steps; avatar picker; hemisphere guess.
2. Backfill grid (top 40 + search) with stamp animation and haptic tick; writes `source:'backfill'` logs.
3. Done screen ("You've already discovered N fruits!"), `storage.persist()` request.
4. Redirect to onboarding when no profile exists.
**Done when:** a new user finishes onboarding in under a minute and lands on Today with backfilled quick-picks.

## 01-04 — Today screen and logging
**Requirements:** LOG-01, LOG-02, LOG-03, LOG-04, LOG-05
**Tasks**
1. Today: greeting, discovered progress, quick-pick row, "Today's fruits" list, recent discoveries.
2. Log sheet: search (fuzzy, aliases), servings stepper (½ steps), form chips, day chips; Add.
3. Edit/delete (sheet reuse) with Undo toast; Me → History list grouped by day.
4. New-discovery toast with art; Atlas grid (discovered first) with completion count.
5. Playwright E2E: onboarding, 3-tap budget, backdate, edit/delete, offline reload.
**Done when:** E2E passes and the tap budget is asserted.
