# Features Research: Fruits Atlas

**Researched:** 2026-11-26
**Domain:** Gamified habit and collection apps (food logging × collecting games)

## Feature categories

The categories below are the backbone of REQUIREMENTS.md and EPICS.md. Each one has a short code used in requirement IDs.

### 1. Platform & Data Ownership (`PLAT`)
**Table stakes:** installable, works offline, data persists, fast launch.
**Differentiators:** one-tap JSON export/import ("your Atlas is yours"), reset.
**Notes:** Local-first users expect *no* sign-up wall. Export is the trust signal that replaces accounts.

### 2. Onboarding & Profile (`ONBD`)
**Table stakes:** under 60s to the first value, a nickname and avatar, skippable steps.
**Differentiators:** a **backfill picker** ("tap every fruit you've eaten before") so the Atlas starts at 15–30% instead of 0%. Starting with some progress already filled in makes people more likely to keep going. Also an allergy/avoid list.
**Notes:** Asking for a daily goal *before* the first log adds friction, so ask for it later (once the habit loop starts).

### 3. Fruit Catalog Content (`DATA`)
**Table stakes:** recognizable names, aliases (lychee/litchi, kiwi/kiwifruit), images.
**Differentiators:** rarity tiers, fun facts, origin region, peak season, taste profile.
**Natural category axes** (each one is also a filter *and* an achievement track):
- **Color family**: red, orange, yellow, green, blue/purple, white/tan, brown
- **Botanical family/type**: citrus, berries, stone fruit, pome, tropical, melons, figs and others
- **Origin region**: Americas, Europe & Mediterranean, Africa, Middle East & Central Asia, South Asia, East & Southeast Asia, Oceania
- **Season**: spring, summer, autumn, winter, year-round (adjust for the northern or southern hemisphere)
- **Rarity**: Common → Uncommon → Rare → Exotic → Legendary, based on global supermarket availability

### 4. Fruit Logging (`LOG`)
**Table stakes:** search, quick-picks (recents and favorites), edit/delete, quantity.
**Differentiators:** form (fresh / dried / juice / smoothie / cooked), backdating up to 7 days, optional taste rating and note.
**Notes:** The number one complaint in logging apps is friction. Target **3 taps**: open, tap a quick-pick or search, confirm.

### 5. Atlas & Discovery (`ATLS`)
**Table stakes:** a collection grid, a detail page, a completion %.
**Differentiators:** silhouettes for undiscovered fruits (the "what we haven't done yet" half), a discovery-reveal animation, filters by every category, per-category completion.
**Notes:** Silhouettes plus hints create curiosity gaps, which is the main driver in collection games.

### 6. Experience & Levels (`XP`)
**Table stakes:** an XP bar, levels, a level-up moment.
**Differentiators:** **variety-weighted XP** (a discovery bonus scaled by rarity, diminishing returns for repeats), named ranks, a +XP breakdown after each log.
**Notes:** Pure volume-based XP pushes people to overeat or log fake entries. Weighting toward variety keeps the incentive healthy and makes faking it less useful.

### 7. Achievements (`ACHV`)
**Table stakes:** badges, a gallery, unlock notifications.
**Differentiators:** tiered badges (Bronze/Silver/Gold), visible progress on locked badges (7/10), secret achievements, category tracks that line up with the catalog axes.
**Notes:** Visible progress on locked badges motivates more than a hidden list, because people push harder as they get close to finishing.

### 8. Habits & Streaks (`HABT`)
**Table stakes:** a daily goal, a streak counter.
**Differentiators:** **forgiving streaks** (≥1 fruit keeps the streak, freezes are earned, vacation mode), a goal ring, a weekly recap.
**Notes:** Strict streaks cause guilt and quitting after one miss. Freezes are a well-proven pattern for keeping people engaged.

### 9. Progress & Insights (`PROG`)
**Table stakes:** history, totals.
**Differentiators:** a "Done vs. To Discover" dashboard, a rainbow wheel (color variety this week), region coverage, a calendar heatmap, **Try Next** suggestions (in season, closest to unlocking an achievement, excluding the avoid list).

### 10. Delight & Accessibility (`FEEL`)
**Table stakes:** dark mode, readable type, large tap targets.
**Differentiators:** haptics, spring motion, optional sounds, a reduced-motion mode, screen-reader-friendly cards.

### 11. Wellbeing (`WELL`)
**Table stakes for this product:** no calorie or weight metrics, nothing is lost when you miss a day.
**Differentiators:** reduced XP for juice and dried fruit (a gentle nudge toward whole fruit, with no shaming), vacation mode.

## Anti-features (explicitly avoid)

| Anti-feature | Why |
|--------------|-----|
| Calorie/macro counters | Turns play into dieting; risk for people with disordered eating |
| Losing XP or levels | Punishment drives people away; progress should only go up |
| Public leaderboards | Encourage fake logs and comparison anxiety |
| Volume-maximizing XP | Encourages overeating and spam logging |
| Ads | Break the cozy, collectible feel |

## Deferred differentiators (v2 candidates)

Friends and shareable Atlas cards, cloud sync, push reminders, an interactive world map, weekly quests and seasonal events, family profiles (kids), photo recognition, localized fruit names.
