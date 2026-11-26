# Epics & User Stories: Fruits Atlas v1

**Defined:** 2026-11-26 · **Source:** `PRD.md`, `REQUIREMENTS.md`

**Structure:** 10 epics (one per requirement category; Wellbeing is cross-cutting, so its stories sit in E6 and E8). There is one story per v1 requirement, and each story ID matches its requirement ID. Acceptance criteria use Given/When/Then.
**Priority:** M = Must · S = Should · C = Could. **Size:** S / M / L (relative effort).
**Personas:** Maya (Curious Snacker), Sam (Habit Builder), Leo (Completionist). See PRD §4.

## Epic overview

| Epic | Name | Category | Phase | Stories | Outcome |
|------|------|----------|-------|---------|---------|
| E1 | Platform & Data Ownership | PLAT | 1, 7 | 5 | Installable, offline, and the data belongs to the user |
| E2 | Onboarding & Profile | ONBD | 1, 2, 5 | 4 | Value in under 60s, and the Atlas never starts empty |
| E3 | Fruit Catalog Content | DATA | 1, 2 | 4 | A rich, sortable, collectible catalog |
| E4 | Fruit Logging | LOG | 1, 2 | 6 | 3-tap logging that's accurate and editable |
| E5 | Atlas & Discovery | ATLS | 2 | 6 | Done vs. not-done, made exciting |
| E6 | Experience & Levels | XP + WELL-02 | 3 | 9 | Variety-weighted progress you can feel |
| E7 | Achievements | ACHV | 4 | 6 | Goals worth chasing across every category |
| E8 | Habits & Streaks | HABT + WELL-01/03 + ONBD-04 | 5 | 6 | A gentle, guilt-free daily habit |
| E9 | Progress & Insights | PROG | 6 | 6 | Know where you stand and what to try next |
| E10 | Delight & Accessibility | FEEL | 1, 7 | 5 | Polished, inclusive, fast |

---

## E1 · Platform & Data Ownership

**Epic goal:** Users can rely on the app like a native one, and they own their data.

**PLAT-01 · Install & offline** (M, M)
*As Sam, I want to install Fruits Atlas on my home screen and use it offline, so that logging works anywhere, like on a train or at a market.*
- Given a supported mobile browser, when I open the site, then I'm offered an install prompt (or iOS "Add to Home Screen" instructions) after my first log.
- Given the app is installed and I'm offline, when I open it, then the Today, Atlas and Fruit Detail screens and all art load fully.
- Given a new version is deployed, when I next open the app, then I see an "Update available" toast and the app never reloads in the middle of a log.

**PLAT-02 · Local persistence** (M, M)
*As Sam, I want my logs saved automatically without an account, so that I can start immediately and keep my progress private.*
- Given I logged fruits, when I close and reopen the app (or it updates), then all logs, profile and settings are intact.
- Given onboarding has finished, when the browser supports it, then persistent storage is requested; if it's denied, I'm shown a one-time tip to export backups.
- No personal data leaves the device (checked by reviewing network calls in an E2E test).

**PLAT-03 · Export** (S, S)
*As Leo, I want to export my whole Atlas, so that I never lose a 100-day collection.*
- Given Settings → Data, when I tap Export, then a dated `fruits-atlas-YYYY-MM-DD.json` file downloads (or the share sheet opens on mobile).
- The file contains its schema version, profile, settings, logs and custom fruits.

**PLAT-04 · Import / restore** (S, M)
*As Leo, I want to import a backup on a new phone, so that my progress follows me.*
- Given a valid export file, when I import it, then I see a preview ("142 logs, 37 fruits, Level 12") and can choose Replace or Merge (de-duplicated by log ID).
- Given an invalid or newer-version file, when I import it, then I see a clear error and nothing changes.
- After import, XP and achievements recalculate (see XP-07) and no celebration storm plays; I get one summary toast instead.

**PLAT-05 · Reset** (C, S)
*As a user, I want to start over, so that I can reset after testing or hand the phone to someone else.*
- Given Settings → Data → Reset, when I confirm twice (including typing "RESET"), then all local data is cleared and onboarding restarts.
- Before the final confirmation, an "Export first?" shortcut is offered.

## E2 · Onboarding & Profile

**Epic goal:** The first minute feels like opening a gift, and the profile captures what we need to personalize later.

**ONBD-01 · 60-second onboarding** (M, M)
*As Sam, I want a quick, friendly setup, so that I can get to logging without filling in forms.*
- The flow is Welcome → nickname + avatar (12 fruit-character options) → hemisphere (pre-filled from locale) → backfill → Today.
- Every step has Skip; the defaults are "Fruit Friend", a random avatar and the locale's hemisphere.
- Median completion time in usability testing is ≤ 60s.

**ONBD-02 · Backfill "already eaten"** (M, M)
*As Maya, I want to tick fruits I've eaten before, so that my Atlas reflects my real history from day one.*
- Given the backfill step, I see a grid of the 40 most common fruits with a search field to add others.
- When I tap a fruit, then it's stamped "collected" with a haptic tick; tapping again undoes it.
- When I finish, then I see "You've already discovered N fruits!" and they appear in the Atlas as discovered (`source: backfill`).
- Backfilled fruits award flat XP (PRD §7.1) and don't trigger individual reveal animations.

**ONBD-03 · Avoid list** (S, S)
*As a user with a kiwi allergy, I want to hide fruits I can't eat, so that I'm never nudged toward them and my completion is still achievable.*
- Given Me → Preferences, I can add or remove fruits on an avoid list (also offered as an optional onboarding step).
- Avoided fruits never appear in Try Next and are excluded from completion denominators. They appear dimmed in the Atlas with a "hidden by you" label.
- If I log an avoided fruit anyway, the log still counts (no judgment).

**ONBD-04 · Daily goal** (S, S) *(delivered in Phase 5 with the habit loop)*
*As Sam, I want to choose my own daily goal, so that it fits my life.*
- Given the first time the goal ring appears, I'm asked "How many servings a day feels right?" (1–7, default 3) and can change it anytime in Preferences.
- Changing the goal never changes past "goal met" days retroactively.

## E3 · Fruit Catalog Content

**Epic goal:** A beautiful, trustworthy catalog with categories that power filters and achievements.

**DATA-01 · Curated catalog** (M, L)
*As Maya, I want a big, well-organized catalog, so that there's always something new to find.*
- ≥120 fruits ship. Each has all the required fields (PRD §8) and passes schema validation at build time.
- Every fruit has original art and a matching silhouette.
- Each fruit is assigned to exactly one color family, botanical group and origin region.

**DATA-02 · Rarity tiers** (M, S)
*As Leo, I want to see how rare a fruit is, so that finding a Legendary feels special.*
- Each fruit shows a rarity chip (with label and icon, not just color). Card frames vary by rarity (none → gold foil).
- The rarity mix roughly matches PRD §8. Rarity reflects global availability, not price.

**DATA-03 · Facts & nutrition highlights** (S, M)
*As Maya, I want fun facts about each fruit, so that I learn something every time I collect one.*
- Each fruit detail shows 2–3 original fun facts and 1–3 nutrition highlights (for example "Rich in vitamin C").
- No calorie, sugar or macro numbers appear anywhere.

**DATA-04 · Custom fruits** (C, S)
*As Maya, I want to add a local fruit the app doesn't know, so that my log is complete.*
- Given search returns no result, I see "Add '{query}' as a custom fruit" with an optional color and region.
- Custom fruits can be logged, appear in the Atlas with a "custom" badge and a generic art placeholder, earn base XP only, and don't count toward official completion or achievements.

## E4 · Fruit Logging

**Epic goal:** Logging is the heartbeat: fast, forgiving and accurate.

**LOG-01 · 3-tap log** (M, M)
*As Sam, I want to log a fruit in three taps, so that it's easier than not logging.*
- Given the Today screen, when I tap a quick-pick, the sheet opens with defaults; when I tap Add, the log is saved. That's 2 taps from Today, or 3 from anywhere using the center ➕ tab.
- Search is fuzzy and matches aliases ("litchi" finds Lychee, "mangoe" finds Mango) with results in under 50ms.
- An automated E2E test asserts the tap budget.

**LOG-02 · Quick-picks** (M, S)
*As Sam, I want my usual fruits one tap away, so that daily logging is instant.*
- The Today screen shows up to 8 quick-picks: the most recent first, then the most frequent over the last 30 days.
- A brand-new user sees the backfilled fruits, or the 8 most common fruits if there are none.

**LOG-03 · Servings & form** (M, S)
*As Sam, I want to note how much and in what form I ate, so that my record is accurate.*
- The sheet offers a servings stepper (½ to 5, default 1) and form chips (fresh, dried, juice, smoothie, cooked; default fresh).
- The sheet shows helper text: "1 serving ≈ 1 medium fruit or a handful of berries".

**LOG-04 · Backdate** (S, S)
*As Sam, I want to log yesterday's fruit, so that I don't lose credit when I forget.*
- The sheet has a day selector (Today, Yesterday, and 5 earlier days).
- Backdated logs count toward that day's streak, goal and variety bonus.

**LOG-05 · Edit / delete** (M, S)
*As a user, I want to fix mistakes, so that my Atlas stays honest.*
- Given Today's list or Me → History, I can swipe or tap to edit servings, form, day, rating or note, or delete the entry with Undo for 5s.
- All derived stats update immediately (see XP-07, ACHV-06).

**LOG-06 · Rating & note** (C, S)
*As Maya, I want to rate how a fruit tasted, so that I remember favorites and duds.*
- The sheet has optional 1–5 stars and a note (≤140 characters).
- Fruit detail shows my average rating and latest note.

## E5 · Atlas & Discovery

**Epic goal:** Make "what I've done" satisfying and "what I haven't done yet" irresistible.

**ATLS-01 · Card grid with silhouettes** (M, M)
*As Leo, I want to see every fruit card and which ones I'm missing, so that I'm motivated to complete my collection.*
- The grid has 3 columns on phones and 5+ on tablets. Discovered cards show art, name and a rarity frame.
- Undiscovered cards show the silhouette, "???" and 2 hint chips (color, region), with a subtle shimmer (static when reduced motion is on).
- The grid scrolls at 60fps with 150 cards (virtualized if needed).

**ATLS-02 · Category filters & sorting** (M, M)
*As Leo, I want to filter by category, so that I can focus on finishing berries or tropical fruits.*
- The filter sheet has multi-select for color family, botanical group, origin region, season (for my hemisphere), rarity, and status (all / discovered / undiscovered).
- Sort options: A–Z, rarity, recently discovered, most eaten.
- Active filters show as removable chips, and the selection persists between visits.

**ATLS-03 · Atlas search** (S, S)
*As Maya, I want to search the Atlas, so that I can jump to a fruit I just heard about.*
- Search shares the LOG-01 engine. Undiscovered matches reveal the name (I searched for it), but the art stays a silhouette until I log it.

**ATLS-04 · Fruit detail page** (M, M)
*As Maya, I want a page for each fruit, so that I can learn about it and see my history with it.*
- It shows art (large), name, aliases, rarity, categories, season, taste tags, facts, nutrition highlights, and **My stats** (first eaten, times eaten, total servings, average rating).
- Undiscovered fruits show the silhouette, hints, facts and a "Add to Try Next" button.
- The page has a Log this fruit button.

**ATLS-05 · Completion progress** (M, S)
*As Leo, I want completion percentages, so that I always know how close I am.*
- The Atlas header shows overall "37 / 148 discovered (25%)" with a progress bar.
- Each filter group shows per-value progress (for example "Citrus 6/14"). Denominators exclude avoided fruits and custom fruits.

**ATLS-06 · Discovery reveal** (M, M)
*As Maya, I want a special moment when I log a brand-new fruit, so that discovery feels like a reward.*
- Given I log a fruit for the first time, a full-screen card flip plays: silhouette → art, with a rarity-colored glow, confetti for Rare and above, and a haptic.
- The reveal shows "New discovery! #38" with rarity and a fun fact; tapping anywhere continues.
- Reduced motion replaces the animation with a cross-fade. It never blocks for more than 2.5s.

## E6 · Experience & Levels

**Epic goal:** Every log moves a bar, and variety moves it more.

**XP-01 · Base XP** (M, S)
*As Sam, I want XP for each fruit I log, so that each log feels worthwhile.*
- Servings earn XP per PRD §7.1. The values live in one config file covered by unit tests.

**XP-02 · Discovery bonus** (M, S)
*As Maya, I want big bonuses for new fruits, especially rare ones, so that exploring pays off.*
- The first-ever log of a catalog fruit awards the bonus for its rarity tier (50–300).
- Backfilled fruits earn the flat 20 XP instead.

**XP-03 · Diminishing returns** (M, S)
*As the product, we want XP to favor variety, so that the game encourages healthy eating and can't be farmed.*
- Same fruit, same day: the 1st serving earns 10, the 2nd earns 5, the 3rd and later earn 0.
- The sheet shows a gentle hint when the cap is reached: "Try a different fruit for more XP 🍇".

**XP-04 · Variety bonus** (S, S)
*As Sam, I want a bonus for mixing it up, so that I'm nudged toward 3+ different fruits a day.*
- 3 distinct fruits in a day earns +15; 5 distinct earns a further +30. Each is awarded once per day and shown as a toast.

**XP-05 · XP bar** (M, S)
*As Leo, I want my level always visible, so that I can track progress at a glance.*
- The Today header shows the avatar, level, rank name and an XP bar ("340 / 425 XP to Level 6").
- The bar animates smoothly when XP is gained.

**XP-06 · Level-up celebration** (M, M)
*As Sam, I want a celebration when I level up, so that milestones feel earned.*
- When a log crosses a level threshold, the level-up overlay shows after any discovery reveal: the new level and confetti. At rank thresholds it also shows the rank emblem and name ("You're now a Blossom 🌸").
- Several level-ups at once (for example after an import) merge into one overlay.

**XP-07 · Deterministic recalculation** (M, M)
*As a user, I want my stats to stay correct when I fix mistakes, so that I can trust the numbers.*
- XP, level, discoveries and achievements are computed from the log history by a pure function.
- Editing, deleting, backdating or importing produces exactly the same result as if the history had always been that way (property-based and table-driven tests).
- A 90-day simulation test for each persona keeps XP within the PRD §7.2 ranges.

**XP-08 · +XP breakdown** (S, S)
*As Leo, I want to see where my XP came from, so that I understand how to earn more.*
- After a log, a floating toast shows "+10 base · +200 discovery · +15 variety = +225 XP". Tapping it opens a "How XP works" explainer.

**WELL-02 · Form multipliers** (S, S)
*As Sam, I want honest but kind feedback on juice versus whole fruit, so that I learn without feeling judged.*
- Multipliers follow PRD §7.1. Discovery XP is never reduced.
- The first time I log juice, I see a one-time tip: "Whole fruit keeps the fiber, so it earns a bit more XP. Juice still counts! 🧃"

## E7 · Achievements

**Epic goal:** Turn the catalog's categories into a constellation of goals.

**ACHV-01 · Achievement tracks** (M, L)
*As Leo, I want lots of achievements across different themes, so that there's always a goal that suits my mood.*
- ≥30 achievements across 6 tracks plus secrets, as in PRD §7.3. They're defined as data with evaluators that read derived counters.
- Each evaluator has unit tests for locked, partial and unlocked cases.

**ACHV-02 · Tiers** (S, S)
*As Leo, I want Bronze, Silver and Gold tiers, so that I can keep progressing on my favorite tracks.*
- Tiered achievements show the current tier medal and the next tier's target, and each tier unlocks separately with its own XP.

**ACHV-03 · Gallery with progress** (M, M)
*As Leo, I want to see locked achievements with my progress, so that I know what to go for next.*
- The Badges tab is grouped by track and shows unlocked badges in color with their date.
- Locked badges are shown as outlines with a progress bar ("7/10") and a hint. Secret badges show "???" with no hint.
- A "Closest to unlocking" row sits at the top.

**ACHV-04 · Unlock celebration** (M, S)
*As Sam, I want to know immediately when I unlock something, so that the moment feels rewarding.*
- When unlocked: a toast for Bronze and Silver, a full overlay for Gold and secret badges. The XP reward is applied and shown.
- Celebrations queue after the discovery reveal and level-up, and multiple unlocks merge into one ("3 badges unlocked!").

**ACHV-05 · Secret achievements** (C, S)
*As Maya, I want surprise achievements, so that playing feels playful and unpredictable.*
- ≥4 secrets ship (PRD §7.3). They're hidden until unlocked, then shown with a "Secret" ribbon.

**ACHV-06 · Revocation warning** (S, S)
*As a user, I want a warning before an edit removes a badge, so that I'm not surprised.*
- Given an edit or delete would make an unlocked achievement no longer qualify, a confirmation shows: "This will remove 'Rare Find'. Continue?"
- If I confirm, the badge and its XP are removed. If I cancel, nothing changes.

## E8 · Habits & Streaks

**Epic goal:** Build the daily habit through encouragement, never guilt.

**HABT-01 · Daily goal ring** (M, S)
*As Sam, I want a ring that fills as I eat fruit today, so that I have a simple daily target.*
- The Today screen shows a ring with "2 / 3 servings". Reaching the goal plays a subtle completion animation and a haptic.

**ONBD-04 · Daily goal setting.** See E2 (built in this phase).

**HABT-02 · Day streak** (M, S)
*As Sam, I want a streak for logging every day, so that I feel momentum.*
- ≥1 fruit logged on a local calendar day counts. The Today screen shows the streak flame and count, and Me shows the best streak.
- The streak logic is tested across time zones, DST and midnight boundaries.

**HABT-03 · Streak freezes** (S, S)
*As Sam, I want a safety net for a missed day, so that one busy day doesn't wipe out weeks of effort.*
- I earn 1 freeze for every 7 consecutive days (max 2 banked), shown as ❄️ icons. A freeze is used automatically on a missed day.
- On my next open, I see "Your freeze saved your 12-day streak ❄️".

**HABT-04 · Weekly recap** (S, M)
*As Sam, I want a weekly summary, so that I can see my progress and feel good about it.*
- On the first open of each ISO week, a recap card shows: fruits eaten, new discoveries, XP gained, colors covered, best day, and one Try Next suggestion. It can be dismissed and is kept in Me → Recaps.

**WELL-01 · No punishment** (M, S)
*As Sam, I want to never lose progress for missing days, so that coming back always feels welcoming.*
- No mechanic decreases XP, level or badges except a user's own edit or delete (ACHV-06).
- A broken streak shows "Welcome back! Your best streak is 21 days. Start a new one today 🌱". No red warnings and no loss language (checked against the copy checklist).

**WELL-03 · Vacation mode** (S, S)
*As Maya, I want to pause my streak while traveling without fruit access, so that I don't feel forced to log.*
- Me → Preferences → Vacation lets me set a start date and an end date (≤30 days). Days in the range are neutral, and a 🏖️ badge shows on the streak while it's active.

## E9 · Progress & Insights

**Epic goal:** Show users where they stand and give them a clear, exciting next step.

**PROG-01 · Done vs. To Discover** (M, M)
*As Leo, I want one place that shows what I've done and what's left, so that I can plan my next discoveries.*
- Me → Progress shows the discovered/total ring, per-category remaining counts (sorted by closest to completion) and the 3 achievements closest to unlocking with their progress.

**PROG-02 · Rainbow wheel** (S, S)
*As Sam, I want to see which colors I ate this week, so that I aim for a rainbow.*
- The wheel has 7 segments that fill for each color family eaten this week, each labeled with its name and icon (accessible). Tapping an empty segment shows in-season fruits of that color.

**PROG-03 · History heatmap** (S, S)
*As Sam, I want a calendar of my fruit days, so that I can see my consistency.*
- The month grid is shaded by servings, with vacation days marked. Tapping a day shows that day's logs.

**PROG-04 · Try Next suggestions** (M, M)
*As Maya, I want suggestions for what to try next, so that I always know my next discovery.*
- Shows 3–5 undiscovered fruits ranked by in-season for my hemisphere, progress toward my nearest achievement, a rarity one step above my usual, and fruits I added to Try Next.
- Never includes fruits on the avoid list. Each suggestion gives a reason ("In season now · +1 toward Citrus Master").
- It appears on Today (1 card) and in Progress (full list).

**PROG-05 · Region coverage** (S, S)
*As Maya, I want to see which regions' fruits I've tried, so that I can travel the world by taste.*
- A 7-region board (stylized tiles, not a map) shows discovered/total per region. Tapping a region filters the Atlas.

**PROG-06 · Personal stats** (C, S)
*As Leo, I want fun personal stats, so that I can reflect on my habits.*
- Shows total servings, total days logged, top 5 fruits, highest-rated fruits, and the rarest fruit found.

## E10 · Delight & Accessibility

**Epic goal:** Make it feel premium and work for everyone.

**FEEL-01 · Themes** (M, S) *(Phase 1: design tokens)*
*As a user, I want light and dark modes, so that the app is comfortable day and night.*
- It follows the system by default with an override in Settings. All tokens are defined for both themes and contrast passes AA in each.

**FEEL-02 · Motion & haptics** (M, M)
*As a user, I want satisfying feedback, and the option to tone it down, so that the app feels good without being overwhelming.*
- There's a shared motion spec (spring presets, durations) and haptics on add, discovery, level-up and goal met (where the Vibration API is supported).
- Settings: Reduced motion (defaults to the OS setting) and Haptics on/off. All celebrations respect them.

**FEEL-03 · Accessibility AA** (M, M)
*As a screen-reader or color-blind user, I want full access to core flows, so that I can play too.*
- Core flows (onboard, log, Atlas, detail, badges) are operable with a screen reader and keyboard, with descriptive labels on cards.
- Tap targets are ≥44px, the axe scan shows zero serious violations, and color categories always carry a text label and an icon.

**FEEL-04 · Sound effects** (C, S)
*As Leo, I want optional sounds, so that collecting feels even more like a game.*
- Short, soft sounds play for add, discovery and level-up. They're off by default, toggled in Settings, and respect the device's silent mode where detectable.

**FEEL-05 · Performance** (M, M)
*As Sam, I want the app to open instantly, so that logging never feels slow.*
- Cold start is < 2s on a mid-range Android device (Moto G-class, 4G throttled, after the service worker is installed). Interactions take < 100ms, and animations run at 60fps.
- Lighthouse Performance is ≥ 90 and PWA/Accessibility ≥ 95.

---
*Epics & stories defined: 2026-11-26 · 57 stories ↔ 57 v1 requirements*
