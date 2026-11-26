# Phase 3: Experience & Levels — Context, Summary & Verification

**Completed:** 2026-11-26 (auto mode) · **Requirements:** XP-01…08, WELL-02

## Decisions
- **Pure engine** (`src/engine/`, spec in `.planning/ENGINE-SPEC.md`) built in parallel by a delegated agent, then reviewed and integrated. Every number is derived from the log by `deriveGameState()`; constants live in `engine/economy.ts` (PRD §7).
- **Rounding:** base XP rounds per log (`Math.round`), so one juice serving earns 5.
- **Entries dated after today are ignored** (state is "as of today").
- **Feedback:** routine logs show a toast "Banana logged · +10 XP" with the breakdown ("+10 base · +15 variety"); discoveries and level-ups play full screen, in that order. When the daily cap is hit the toast says "try a different fruit for more XP".
- **Juice tip** shows once (stored in `settings.seenTips`), with kind copy.
- **Season fix:** season *names* are the same in both hemispheres; only the months shift (southern users see mangoes as a summer fruit in January). The original catalog helper flipped labels, which cancelled the engine's month flip.

## Delivered
XP bar with level, rank and progress on Today (tap → "How XP works", generated from the live constants) · +XP per entry in Today's list and "+N XP today" · level-up overlay with rank change · deterministic recalculation after edit/delete/backdate/import.

## Verification
- Engine: 340 unit tests (rules, every threshold, order-independence via 25 seeded shuffles, reconcile after edits/imports, 2-year performance 8.9 ms median, persona simulation: level 5–7 on day 10, 10–11 on day 30, 16–17 on day 90).
- E2E `e2e/game.spec.ts`: XP toast and variety bonus, "How XP works", discovery → level-up sequence.
