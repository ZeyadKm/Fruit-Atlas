# Pitfalls Research: Fruits Atlas

**Researched:** 2026-11-26

| # | Pitfall | Impact | Prevention | Phase |
|---|---------|--------|------------|-------|
| 1 | **Logging friction** (search-only, too many fields) | Users stop logging within a week, so the core loop dies | Quick-picks; servings defaults to 1 and form to fresh; 3-tap budget is enforced in an E2E test | 1 |
| 2 | **Empty Atlas on day one** | Demotivating ("0 / 150") | Onboarding backfill picker; frame the remaining fruits as "to discover" | 1–2 |
| 3 | **XP inflation / spam logging** (10 bananas = 10× XP) | Encourages overeating and fake logs; levels lose meaning | Diminishing returns per fruit per day + cap; variety and discovery dominate XP | 3 |
| 4 | **Backfill exploit** (tick all 150 fruits in onboarding) | Instant max level, nothing left to chase | Backfill gives a flat, small XP amount, no rarity bonus and no discovery-tier badges | 1/3 |
| 5 | **Stored counters drift** after edits, deletes or imports | Wrong XP, phantom badges, support pain | Derive all game state from the log; diff to find celebrations | 3 |
| 6 | **Streak anxiety and the punishment spiral** | Quitting after one miss | ≥1 fruit counts; earned freezes; vacation mode; never remove XP | 5 |
| 7 | **Time-zone and midnight bugs** (log at 23:59, travel) | Broken streaks and angry users | Store `eatenDay` local date; table-driven tests across DST and time zones | 1/5 |
| 8 | **Health harm framing** (calories, "bad" fruit, sugar shaming) | Ethical and brand risk | No calorie or weight UI; neutral, positive copy; juice is only gently reduced | All |
| 9 | **Allergy blind spots** (suggesting kiwi to someone allergic to kiwi) | Real harm | Avoid list hides fruits from suggestions and excludes them from the completion denominator | 2/6 |
| 10 | **Image/fact licensing** (scraped photos, copied Wikipedia) | Takedowns, legal risk | Original SVG art; facts written originally; USDA data is public domain | 1–2 |
| 11 | **Browser storage eviction** (iOS Safari can clear data from unused sites) | Total data loss | `storage.persist()`, export prompts, an "Install to home screen" nudge (installed PWAs are not evicted the same way) | 1/7 |
| 12 | **Celebration overload** (5 popups after one log) | Annoying; slows logging | Queue the celebrations, merge minor ones into a single summary toast, always allow tap-to-skip | 3–4 |
| 13 | **Color as the only signal** (color-family badges) | Fails WCAG; excludes color-blind users | Labels and icons always accompany color; check palettes with a color-blindness simulator | 7 |
| 14 | **Regional/seasonal bias** ("in season" for the wrong hemisphere) | Suggestions feel wrong | Ask for the hemisphere in onboarding (inferred from locale, editable) | 1/6 |
| 15 | **Ambiguous fruits** (tomato? avocado? rhubarb?) | Arguments, inconsistent catalog | Clear catalog policy: botanical fruits commonly eaten as fruit. Include tomato and avocado as "Surprise! It's a fruit" secret-achievement bait; exclude rhubarb | 1 |
| 16 | **Web push expectations on iOS** | Reminders don't fire | Don't promise reminders in v1; weekly recap appears in-app on open | 5 |
