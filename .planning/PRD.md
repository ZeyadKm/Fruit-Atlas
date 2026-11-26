# PRD: Fruits Atlas v1

| | |
|---|---|
| **Status** | Draft v1.0, ready for Phase 1 planning |
| **Date** | 2026-11-26 |
| **Owner** | Product (project owner) |
| **Related** | `PROJECT.md` · `REQUIREMENTS.md` · `EPICS.md` · `ROADMAP.md` · `research/` |

---

## 1. Problem

Most people know they should eat more fruit, and in more variety, but it rarely feels exciting. They fall back on the same three fruits (banana, apple, grapes) and never try the 100+ others. Existing food trackers make it worse: they're built around calories and restriction, they feel like homework, and they punish missed days.

## 2. Vision

> **Turn every fruit you eat into a discovery.** Fruits Atlas is a collectible field guide you fill in by eating. It shows you what you've found, what's still out there, and makes every new fruit feel like a small win.

## 3. Goals and non-goals

**Goals (v1)**
1. Make logging a fruit faster and more satisfying than *not* logging it (3 taps, instant feedback)
2. Increase the **variety** of fruits users eat, measured by distinct fruits discovered
3. Build a gentle daily habit without guilt
4. Lay a clean, privacy-respecting data foundation for future personalization, sync and social features

**Non-goals (v1)**
- Nutrition or calorie management, diet coaching, weight goals
- Social competition and leaderboards
- Monetization
- Native apps

## 4. Target users and personas

| Persona | Snapshot | Needs | What wins them |
|---------|----------|-------|----------------|
| **Maya, the Curious Snacker** (28) | Foodie, travels, likes trying new things | A record of what she's tried; ideas for what to try next | Silhouettes of the undiscovered fruits, rarity, Try Next, Globetrotter badges |
| **Sam, the Habit Builder** (35) | Wants to eat healthier and has bounced off calorie apps | Low friction, encouragement, no guilt | 3-tap log, goal ring, forgiving streaks, weekly recap |
| **Leo, the Completionist** (22) | Plays collection games, loves 100% runs | Clear progress, a hard-to-finish collection | Completion % per category, tiered badges, secret achievements |
| **Priya, the Parent** (40), *v2 focus* | Wants kids to try new fruits | Family profiles, a kid-friendly UI | Noted for v2 (SOCL-03); v1 copy and art stay kid-safe |

## 5. Core loop

```
   Eat fruit ──▶ Log it (≤3 taps) ──▶ Instant reward
       ▲                                  │  +XP · card reveal · badge progress
       │                                  ▼
   Try Next  ◀── See what's missing ◀── Atlas grows
 (suggestion)   (silhouettes, categories)
```

**Session types**
- **Micro (5–10s):** open → quick-pick → done (+XP toast). This is most sessions.
- **Browse (1–3 min):** explore the Atlas, filter by category, read fun facts, check close badges.
- **Weekly (30s):** weekly recap card on the first open of the week.

## 6. Key user journeys

1. **First run (≤60s):** Welcome → nickname + avatar → where you're from (country, pre-filled from the browser language; sets the hemisphere) → "Which of these have you eaten?" backfill grid (the 40 most common fruits; tap to collect, with a satisfying stamp animation) → Atlas reveals "You've already discovered 14 fruits!" → Today screen with "Log your first fruit today".
2. **Daily log:** Today → tap the "Banana" quick-pick → bottom sheet (servings 1, fresh, today) → **Add** → +10 XP float, XP bar fills, goal ring advances.
3. **New discovery:** Search "dragon" → Dragon Fruit (silhouette in the results) → Add → full-screen card flip reveal with a rarity glow (Exotic, purple) → "+200 Discovery XP" → if a level is crossed, the level-up follows → badge progress toast ("Globetrotter: Southeast Asia 3/5").
4. **Chasing completion:** Atlas → filter "Citrus" → 6/14 → tap a silhouette → hint card "Green · Southeast Asia · Winter" → "Add to Try Next".
5. **Missed day:** User skips Tuesday. On Wednesday: "Your streak freeze kept your 12-day streak safe ❄️". No red, no loss.

## 7. Game design: XP economy (starting values, tune after beta)

### 7.1 XP sources

| Source | XP | Rule |
|--------|----|------|
| Serving logged (1st of that fruit today) | **10** per serving | Servings can be ½–5 |
| 2nd serving of the same fruit, same day | **5** | Diminishing return |
| 3rd+ serving of the same fruit, same day | **0** | Cap: max 15 base XP per fruit per day |
| First Discovery: Common / Uncommon / Rare / Exotic / Legendary | **50 / 75 / 120 / 200 / 300** | Once per fruit, ever |
| Backfilled discovery (onboarding) | **20** flat | No rarity bonus; doesn't count toward the Collector track (logged discoveries only) |
| Variety bonus: 3 distinct fruits in a day | **+15** | Once per day |
| Variety bonus: 5 distinct fruits in a day | **+30** (on top) | Once per day |
| Achievement unlock: Bronze / Silver / Gold / Secret | **25 / 60 / 150 / 100** | Once each |
| Form multiplier: fresh 1.0 · cooked 0.75 · dried 0.75 · smoothie 0.75 · juice 0.5 | × base XP only | Discovery is never reduced |
| Custom fruits | base XP only | No discovery bonus |

### 7.2 Levels and ranks

XP needed to go from level L to L+1 = **100 + 25 × (L − 1)**. Cumulative XP: L5 = 550 · L10 = 1,800 · L15 = 3,675 · L20 = 6,175 · L30 = 13,050.

| Levels | Rank | Badge color |
|--------|------|-------------|
| 1–4 | 🌱 Seedling | leaf green |
| 5–9 | 🌿 Sprout | fresh green |
| 10–14 | 🌸 Blossom | pink |
| 15–19 | 🧺 Orchard Keeper | amber |
| 20–29 | 🌳 Grove Guardian | deep green |
| 30+ | 🍃 Fruit Sage | gold |

*Sanity check:* a typical user (3 servings/day of 2–3 fruits, plus a variety bonus most days) earns about 40–50 XP/day, plus discoveries. They reach Sprout in about a week, Blossom in about a month and Orchard Keeper in about 2–3 months. There's always a next rank within sight.

### 7.3 Achievement catalog (v1, 30+)

| Track | Achievements (tiers B/S/G where shown) |
|-------|----------------------------------------|
| **Explorer** (distinct fruits) | First Bite (1) · Explorer B/S/G (10 / 30 / 60) · Centurion (100) |
| **Rainbow** (color families) | Taste the Rainbow (all 7 colors ever) · Rainbow Day (5 colors in 1 day) · Rainbow Week B/S/G (4 / 5 / 7 colors within one week) · Color specialist ×7 (5 fruits of each color) |
| **Globetrotter** (regions) | Passport (fruits from 3 regions) · World Tour (all 7) · Region Master ×7 (5 fruits from each region) |
| **Seasonal** | In Season B/S/G (10 / 30 / 75 in-season logs) · Four Seasons (in-season fruit in each season) |
| **Collector** (rarity) | Rare Find (first Rare) · Exotic Hunter (first Exotic) · Legend (first Legendary) · Collector B/S/G (5 / 15 / 30 Rare-or-better) |
| **Consistency** | Streak B/S/G (7 / 30 / 100 days) · Goal Getter B/S/G (goal met 10 / 50 / 150 days) · Weekend Warrior (both weekend days, 4 weeks) |
| **Secret** | Surprise, It's a Fruit! (tomato or avocado) · Brave Nose (durian) · Midnight Snack (log between 00:00 and 04:00) · Berry Bonanza (5 berries in 1 day) |

### 7.4 Streak rules

- A day counts if ≥1 fruit was logged on that **local calendar day** (not the full goal, which keeps it gentle).
- Freezes: earn 1 for every 7 consecutive counted days, bank up to 2, and one is spent automatically on a missed day.
- Vacation mode: the chosen date range counts as neutral (it neither breaks nor extends the streak).
- Breaking a streak shows an encouraging message and your *best* streak. XP and badges are never affected.

## 8. Content: the catalog

- **Size:** ≥120 fruits at launch (target 150). Rough rarity mix: Common 30%, Uncommon 30%, Rare 20%, Exotic 15%, Legendary 5%.
- **Fields:** `id`, `name`, `aliases[]`, `colorFamily`, `botanicalGroup`, `originRegion`, `seasons{north,south}`, `taste[]` (sweet, tart, creamy, juicy, floral…), `rarity`, `facts[2–3]`, `nutritionHighlights[]`, `art`, `silhouette`.
- **Category sorting.** These are the 5 axes used across filters, completion counts and achievements:

| Axis | Values |
|------|--------|
| Color family | Red · Orange · Yellow · Green · Blue/Purple · White/Tan · Brown |
| Botanical group | Citrus · Berries · Stone fruit · Pome · Tropical · Melons · Grapes & vines · Figs & mulberries · Other exotics |
| Origin region | Americas · Europe & Mediterranean · Africa · Middle East & Central Asia · South Asia · East & Southeast Asia · Oceania |
| Season | Spring · Summer · Autumn · Winter · Year-round (per hemisphere) |
| Rarity | Common · Uncommon · Rare · Exotic · Legendary |

- **Inclusion policy:** botanical fruits commonly eaten as fruit. Culinary edge cases (tomato, avocado, cucumber) are included as "Surprise!" fruits. Rhubarb, nuts and vegetables are excluded.
- **Licensing:** original SVG art; facts written originally; nutrition highlights from USDA FoodData Central (public domain).

## 9. UX and visual principles

1. **Three taps or fewer** to log, measured and enforced in E2E tests.
2. **Celebrate discoveries loudly and routine logs quietly.** Full-screen reveals only for new fruits, level-ups and Gold badges. Everything else gets a toast. Celebrations queue, merge, and can be skipped with a tap.
3. **The unknown is inviting.** Silhouettes have a soft shimmer and hint chips, never a gray "locked" padlock.
4. **Cozy collectible aesthetic.** Cream "paper" backgrounds, rounded cards, a soft-shadowed illustration style, a rarity glow (Common none → Legendary animated gold foil), and a friendly rounded display font paired with a neutral UI font.
5. **Tactile.** Spring physics, haptics on add and level-up, a satisfying "stamp" when collecting.
6. **Positive language only.** "Discover", "collect", "try". Never "bad", "fail" or "lost".
7. **Accessible by default.** Labels plus icons alongside color, reduced motion, screen-reader card descriptions ("Dragon fruit, Exotic, discovered 3 March").

**Navigation (bottom tab bar):** Today · Atlas · ➕ (center, log) · Badges · Me (progress, settings).

## 10. Success metrics

| Metric | Target (first 90 days) | Why |
|--------|------------------------|-----|
| Onboarding completion | ≥ 85% | Friction check |
| Time to first log | median < 90s from first open | Core value |
| D1 / D7 / D28 retention | 45% / 30% / 25% | Habit formation |
| Logs per active day | ≥ 2 | Engagement |
| Distinct fruits discovered by day 30 (excluding backfill) | median ≥ 8 | **North-star: variety** |
| Days with ≥3 distinct fruits | ≥ 30% of active days | Healthy variety |
| Median log flow duration | < 6s | Core value |

*Measurement:* v1 is local-first with no tracking. Metrics come from an opt-in, anonymous, aggregate-only beta telemetry build, or from user interviews and exported-data studies. This is decided in Phase 7 (see open question Q3).

## 11. Risks and mitigations

See `research/PITFALLS.md` for the full list. The top 5:

| Risk | Likelihood | Impact | Mitigation |
|------|-----------|--------|------------|
| Logging friction kills retention | Med | High | Quick-picks, defaults, 3-tap E2E gate |
| Art production bottleneck (120+ illustrations) | High | Med | Lock the style early; ship Common/Uncommon art first; placeholder silhouettes are acceptable for Exotic/Legendary until Phase 2 |
| XP economy feels grindy or too easy | Med | Med | Config-driven constants; simulation test of a 90-day persona; beta tuning |
| Data loss from browser eviction | Low–Med | High | `storage.persist()`, install nudge, export reminders |
| Health-harm perception | Low | High | No calories, positive copy, avoid list, review the copy checklist each phase |

## 12. Release plan

The 7 phases (see `ROADMAP.md`) each ship a usable vertical slice. Phase 1 is an internal alpha; after Phase 4 comes a closed beta (friends and family, about 20 people); after Phase 7 comes the public v1.

## 13. Open questions

| # | Question | Proposed default | Decide by |
|---|----------|------------------|-----------|
| Q1 | App name final? "Fruits Atlas" vs. "Fruit Atlas" | Keep "Fruits Atlas" as the working name | Phase 7 |
| Q2 | Art: in-house illustrator vs. AI-assisted with human cleanup | One illustrator sets the style + 20 hero fruits; the rest is assisted, then cleaned up by hand | Phase 1 planning |
| Q3 | Beta telemetry: opt-in anonymous aggregates, or none? | Opt-in, aggregate counters only, no fruit-level logs | Phase 7 |
| Q4 | Half servings: allow ½ or only whole numbers? | Allow ½ (small fruits like a kiwi) | Phase 1 |

## 14. Decisions taken during the build (v1)

| Topic | Decision |
|-------|----------|
| Fun facts | Unlock when a fruit is discovered; undiscovered pages show hints instead (most facts name the fruit) |
| Seasons | Season names are the same in both hemispheres; only the months shift |
| Art (Q2) | Procedural SVG art from 16 shapes for v1; hero fruits can be hand-illustrated later |
| Half servings (Q4) | Allowed |
| Daily goal | Asked on Today the first time (keeps onboarding under 60 s) |
| Restore | Available on the welcome screen, so a new phone can restore before onboarding |
| Where you're from | Onboarding asks for your country (flag picker, pre-filled from the browser language). It sets the hemisphere (with a choice for countries near the equator) and adds "From your part of the world" to Try Next |
| Measurement (Q3) | Still open: no telemetry ships in v1 |

---
*PRD v1.1 · 2026-11-26 (v1.0 + build decisions)*
