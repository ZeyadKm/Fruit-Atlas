# Phase 5: Habits & Streaks — Context, Summary & Verification

**Completed:** 2026-11-26 (auto mode) · **Requirements:** HABT-01…04, ONBD-04, WELL-01, WELL-03

## Decisions
- **Goal prompt appears on Today** the first time (1–7, 3 highlighted) instead of during onboarding, keeping onboarding short. Changing the goal applies from today; past days keep the goal they had (`profile.goals` history).
- **Streak chip** in Today's header (🔥 count, ❄️ per saved freeze, 🏖️ on vacation) opens an explainer.
- **Freeze notice** shows once per used freeze (`settings.lastStreakNotice`).
- **Broken streak** shows "Welcome back! Your best streak is N days" in green. Nothing is ever taken away (WELL-01).
- **Vacation mode** in Me → Preferences: pause for 3, 7, 14 or 30 days; past vacations stay neutral.
- **Weekly recap** on the first open of a new week if last week had logs; "Done" hides it; all past recaps live in Me → Weekly recaps.
- **Streak milestones** (3, 7, 14, 21, 30, 50 … days) get a toast.

## Verification
- Engine: 17 streak patterns (freezes earn/max/spend, vacation, pending today, resets) under four time zones including DST changes; goal history.
- E2E: goal set to 1 → "Daily goal reached!" and ring reads "goal reached"; streak chip shows 1; vacation mode marks the streak; weekly recap appears on Monday (fixed clock) and is archived in Me.
