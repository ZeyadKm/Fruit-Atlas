# Stack Research: Fruits Atlas

**Researched:** 2026-11-26
**Context:** Greenfield, mobile-first, local-first, gamified consumer app. Solo/small team.

## Recommendation

| Layer | Choice | Why | Confidence |
|-------|--------|-----|------------|
| Language | TypeScript (strict) | The XP/achievement rules are logic-heavy; types catch mistakes in the economy | High |
| UI framework | React 19 | Biggest ecosystem for animation and PWA tooling | High |
| Build | Vite + `vite-plugin-pwa` (Workbox) | Fast dev loop; generates the manifest and service worker; offline precache | High |
| Styling | Tailwind CSS v4 + CSS variables for design tokens | Fast iteration; tokens make light/dark themes and the rarity palettes easy | High |
| Motion | Motion (formerly Framer Motion) | Spring physics for card flips, XP bar fills and level-up bursts; supports `prefers-reduced-motion` | High |
| Celebration FX | `canvas-confetti` (small, MIT) | Cheap, GPU-friendly bursts for level-ups and discoveries | Medium |
| Local DB | Dexie (IndexedDB wrapper) + `dexie-react-hooks` `useLiveQuery` | Reactive queries, schema versioning/migrations, works offline | High |
| App state | Zustand (UI state only) | Tiny; game state is *derived* from Dexie, so no big global store is needed | High |
| Routing | React Router (data router) or TanStack Router | Either works; pick TanStack Router for type-safe params on `/atlas/:fruitId` | Medium |
| Search | `fuse.js` fuzzy search over ~150 items, in memory | Instant typo-tolerant search ("mangoe", "lychee/litchi" aliases) | High |
| Dates | `date-fns` (+ `date-fns-tz`) | Streaks depend on the *local* calendar day; needs careful time-zone handling | High |
| Testing | Vitest (unit, economy rules), Playwright (E2E, mobile viewport) | The economy needs table-driven tests; E2E covers the 3-tap log | High |
| Lint/format | ESLint + Prettier (or Biome) | Standard | High |
| Hosting | Any static host (Cloudflare Pages / Netlify / Vercel) | No backend in v1 | High |

## Content pipeline

- **Fruit catalog**: a typed `fruits.ts` / `fruits.json` in the repo (about 120–150 entries), validated by a Zod schema at build time. It's version-controlled so content changes are reviewable.
- **Nutrition highlights**: USDA FoodData Central (public domain, US Government work). Store only the highlights (for example "high in vitamin C", "good fiber source"), not full macros. This matches the no-calorie principle.
- **Fun facts**: written originally by the team. Don't copy Wikipedia verbatim (it's CC BY-SA and would need attribution and share-alike).
- **Illustrations**: one consistent original SVG style (flat, soft shading, rounded). Generate one silhouette per fruit from the same path (a single fill color) for undiscovered cards. Keep each SVG under 6 KB and lazy-load them per grid page.

## v2-ready choices (don't build now)

- **Sync**: Dexie Cloud or Supabase (Postgres + auth). The local-first schema with UUIDs and `updatedAt` makes this a drop-in later.
- **Push reminders**: Web Push needs a server (VAPID). iOS supports it only for installed PWAs (iOS 16.4+). Deferred to v2.
- **Native shell**: Capacitor can wrap the same PWA if widgets or reliable notifications become essential.

## Rejected

| Option | Why not |
|--------|---------|
| React Native / Expo | App-store overhead; v1 doesn't need native APIs |
| Next.js | SSR adds nothing for an offline local-first app |
| Redux | Overkill; derived state from Dexie is simpler |
| localStorage | 5 MB cap, synchronous, no indexes. Fine for UI prefs only |
| Game engines (Phaser, Pixi) | The UI is cards and bars, not a canvas game; DOM + Motion is enough |
