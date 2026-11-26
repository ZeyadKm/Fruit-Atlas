# Phase 1: First Bite — Verification

**Verified:** 2026-11-26 · **Result:** PASSED (5/5 success criteria)

| # | Success criterion (ROADMAP) | Evidence | Result |
|---|------------------------------|----------|--------|
| 1 | Installable PWA; offline reopen shows data and all fruit art | Manifest + 192/512/maskable icons; service worker precaches 19 assets incl. all art (art is code, not image files). E2E `data survives a reload and the app works offline` goes offline, reloads, sees the log and opens the Atlas. Install button / iOS instructions in Me. | ✓ |
| 2 | Onboarding incl. backfill in ≤ 60 s; lands on Today with backfilled quick-picks | E2E `onboarding backfills the Atlas…` completes in ~3 s automated; the flow is 5 screens with at most 1 field. Quick-picks show backfilled fruits (unit `quick picks` + E2E `Log Banana` visible). | ✓ |
| 3 | Logging ≤ 3 taps (E2E-enforced); edit, delete, backdate | E2E counts clicks: 2 from a quick-pick, 3 from the Log button. E2E covers backdate to Yesterday, edit servings, delete + Undo. | ✓ |
| 4 | ≥ 120 schema-valid fruits with art, silhouette, categories, rarity | 130 fruits; `catalog.test.ts` validates schema, uniqueness, coverage minimums and rarity mix. Contact sheet of all 130 illustrations reviewed. | ✓ |
| 5 | Light and dark themes from shared tokens | Tokens in `src/index.css`; theme follows the system with override; E2E `theme choice persists across reloads`. Dark screenshots reviewed. | ✓ |

## Requirement check

| Req | Status | Note |
|-----|--------|------|
| PLAT-01 | Complete | Install prompt is in Me rather than auto-shown after the first log; auto-prompt can follow in Phase 7 |
| PLAT-02 | Complete | IndexedDB via Dexie; `storage.persist()` requested; no network calls with user data |
| ONBD-01 | Complete | All steps skippable; defaults "Fruit Friend", apple buddy, guessed hemisphere |
| ONBD-02 | Complete | Backfill = `source:'backfill'`, 0 servings; not counted in history or servings |
| DATA-01 | Complete | 130 fruits |
| DATA-02 | Complete | Rarity chip uses label + glyph; card frame colour varies by rarity; legendary gets a foil sheen |
| LOG-01 | Complete | Fuzzy search with aliases ("litchi" → Lychee); tap budget asserted |
| LOG-02 | Complete | Up to 8 quick-picks: recent → frequent → backfill → popular |
| LOG-03 | Complete | ½–5 servings, 5 forms |
| LOG-04 | Complete | Today + previous 6 days |
| LOG-05 | Complete | Edit from Today or History; delete with 5 s Undo |
| FEEL-01 | Complete | Auto / Light / Dark |

## Manual checks still worth doing on a real phone
- Install from Safari (Add to Home Screen) and Chrome Android, then airplane mode.
- Haptics on Android (the Vibration API is not available on iOS).
- Screen reader pass (VoiceOver/TalkBack) — automated a11y audit is scheduled for Phase 7.
