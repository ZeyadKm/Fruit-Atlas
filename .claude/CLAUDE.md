# Fruits Atlas: Project Guide

<!-- GSD:project-start -->
## Project

**Fruits Atlas** is a mobile-first, local-first PWA that gamifies eating fruit. Users log the fruits they eat into a collectible Atlas, earn variety-weighted XP and levels, unlock achievements, and see what they've discovered and what they haven't yet.

**Core value:** Logging a fruit must feel instant and rewarding: within three taps the user sees their Atlas grow and their XP bar move.

Read first: `.planning/STATE.md` → `.planning/ROADMAP.md` → `.planning/PROJECT.md`.
Product docs: `.planning/PRD.md` (game economy §7, catalog §8, UX §9) · `.planning/EPICS.md` (user stories + acceptance criteria) · `.planning/REQUIREMENTS.md` (REQ-IDs, Definition of Done).
<!-- GSD:project-end -->

<!-- GSD:stack-start -->
## Stack

React 19 · TypeScript (strict) · Vite + vite-plugin-pwa · Tailwind CSS v4 (design tokens as CSS variables) · Motion · Dexie (IndexedDB) · Zustand (UI state only) · Fuse.js · date-fns · Vitest · Playwright. No backend in v1. See `.planning/research/STACK.md`.
<!-- GSD:stack-end -->

<!-- GSD:conventions-start -->
## Non-negotiables

- **Log is the source of truth.** XP, levels, discoveries, achievements and streaks are *derived* by the pure engine in `src/engine/` (no React, no Dexie imports). Never store mutable counters.
- **Economy constants live in one config file** and must match PRD §7. Any change updates the PRD and the tests.
- **Wellbeing:** no calorie, sugar, macro or weight numbers anywhere; positive copy only; missing a day never removes progress.
- **3-tap logging budget** is enforced by an E2E test. Don't add required fields to the log sheet.
- **Accessibility:** WCAG 2.2 AA; color is never the only signal; every animation respects reduced motion.
- **Content licensing:** original art and facts only; nutrition highlights from USDA FoodData Central.
- **Days are local calendar days** (`eatenDay` stored explicitly). Test time zones, DST and midnight.
- **Catalog fruit `id` slugs are permanent.** When renaming, keep the old name as an alias.
<!-- GSD:conventions-end -->

<!-- GSD:workflow-start -->
## GSD Workflow

Work happens phase by phase: `/gsd:discuss-phase N` → `/gsd:plan-phase N` → `/gsd:execute-phase N` → verify. Make atomic commits per plan, update `STATE.md` after each plan, and keep `REQUIREMENTS.md` traceability current. Don't start work outside the current phase without adding it to the roadmap first.
<!-- GSD:workflow-end -->
