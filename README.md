# Fruits Atlas

Collect every fruit you eat. Fruits Atlas is a mobile-first, offline-capable web app (PWA) that turns eating fruit into a collecting game: log a fruit in a couple of taps, watch your Atlas fill up, and see which fruits you haven't discovered yet.

All data stays on your device. There are no accounts in v1.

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

## Project layout

```
src/
  catalog/     fruit data (130 fruits), types, schema, search
  art/         procedural SVG fruit illustrations
  db/          Dexie (IndexedDB) schema and log operations
  state/       derived data (discoveries, quick-picks) and hooks
  features/    onboarding, today, log sheet, atlas, history, me
  ui/          shared components and design tokens
  pwa/         install + update handling
e2e/           Playwright tests
.planning/     product docs: PRD, epics & user stories, requirements, roadmap, phase notes
```

## Product docs

Start with `.planning/PROJECT.md`, then `.planning/PRD.md`, `.planning/EPICS.md` and `.planning/ROADMAP.md`.
