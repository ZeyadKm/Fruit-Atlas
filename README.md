# Fruits Atlas

[![CI](https://github.com/ZeyadKm/Fruit-Atlas/actions/workflows/ci.yml/badge.svg)](https://github.com/ZeyadKm/Fruit-Atlas/actions/workflows/ci.yml) [![Deploy](https://github.com/ZeyadKm/Fruit-Atlas/actions/workflows/pages.yml/badge.svg)](https://github.com/ZeyadKm/Fruit-Atlas/actions/workflows/pages.yml)

Collect every fruit you eat. Fruits Atlas is a mobile-first, offline-capable web app (PWA) that turns eating fruit into a collecting game: log a fruit in a couple of taps, watch your Atlas fill up, and see which fruits you haven't discovered yet.

All data stays on your device. There are no accounts in v1.

- **Installable web app (offline):** https://zeyadkm.github.io/Fruit-Atlas/ (deployed by GitHub Actions on every push to `main`)
- **claude.ai version:** https://claude.ai/artifact/MrqePFo34t1XHDmF74aPK9 (signed-in viewers' Atlases sync privately across their devices)

## Run it

Requires Node 22+.

```bash
npm install
```

```bash
npm run dev
```

Open the printed URL on your phone (same Wi-Fi) or in a browser's mobile view.

## Scripts

| Command | What it does |
|---------|--------------|
| `npm run dev` | Dev server with hot reload |
| `npm run build` | Type-check and build the PWA into `dist/` |
| `npm run preview` | Serve the production build on port 4173 (service worker enabled) |
| `npm test` | Unit tests (Vitest) |
| `npm run e2e` | End-to-end tests (Playwright, phone viewport; run `npm run build` first) |
| `npm run typecheck` | TypeScript only |
| `npm run lint` | ESLint (TypeScript + React hooks rules) |
| `npm run lighthouse` | Lighthouse mobile audit with a budget (start `npm run preview` first) |
| `npm run build:pages` | Build for GitHub Pages under `/Fruit-Atlas/` (adds the `404.html` deep-link fallback) |
| `npm run build:artifact` | Build the claude.ai Artifact version into `dist-artifact/` |

## Project layout

```
src/
  catalog/     fruit data (130 fruits), types, schema, search
  art/         procedural SVG fruit illustrations
  engine/      pure game engine: XP, levels, badges, streaks, goals, coverage, suggestions, stats
  db/          Dexie (IndexedDB) schema, log operations, backup export/import
  state/       hooks, game state bridge, post-log actions and celebrations
  features/    onboarding, today, log sheet, atlas, fruit pages, badges, progress, history, me
  ui/          shared components and design tokens
  pwa/         install + update handling
  sync/        cloud sync for the claude.ai version (merge rules + engine)
e2e/           Playwright tests
.planning/     product docs: PRD, epics & user stories, requirements, roadmap, phase notes
```

## Deploying

- **GitHub Pages:** `.github/workflows/pages.yml` builds with the repo name as the base path and deploys on every push to `main`. In the repo's Settings → Pages, set Source to "GitHub Actions" once.
- **CI:** `.github/workflows/ci.yml` runs type check, lint, unit tests, end-to-end tests and the Lighthouse budget on every push and pull request.
- **claude.ai Artifact:** `npm run build:artifact`, then publish `dist-artifact/fruits-atlas.html` with the files listed in `dist-artifact/files.json` (capabilities: `downloads`, `db`, `user`).

## Sync (claude.ai version)

`src/sync/` keeps each signed-in viewer's Atlas in their private `data/users/<id>/` space: one profile document plus one document per month of logs, merged newest-edit-wins with deletion markers. The installable version stays fully on-device.

## Data sources

- Nutrition per 100 g (`src/catalog/nutrition.data.ts`) comes from [USDA FoodData Central](https://fdc.nal.usda.gov/) (SR Legacy and Foundation Foods, public domain) and the [Australian Food Composition Database](https://www.foodstandards.gov.au/science-data/food-composition-databases) (Food Standards Australia New Zealand). Each fruit records the exact database entry it uses; fruits without a raw-fruit entry show no numbers rather than estimates. "% of a day" uses US FDA adult Daily Values.

## Product docs

Start with `.planning/PROJECT.md`, then `.planning/PRD.md`, `.planning/EPICS.md` and `.planning/ROADMAP.md`. Each phase's decisions and verification are in `.planning/phases/`. Game rules are tuned in `src/engine/economy.ts`.

## Design

- **Design System** (tokens for both themes, type, components and rules): https://claude.ai/artifact/4UpiJY55dDnBRis5ZTZEQv. Its source of truth is `src/index.css` and the components in `src/ui` and `src/features`.
- **Design directions canvas** from the post-v1 design pass: https://claude.ai/artifact/K9HbEjVKKy6STfhhfmTPur. The critique and decisions are in `.planning/phases/09-design-pass/SUMMARY.md`.
