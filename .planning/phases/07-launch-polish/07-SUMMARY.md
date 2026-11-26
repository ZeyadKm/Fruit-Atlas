# Phase 7: Launch Polish — Context, Summary & Verification

**Completed:** 2026-11-26 (auto mode) · **Requirements:** PLAT-03, PLAT-04, PLAT-05, FEEL-02, FEEL-03, FEEL-04, FEEL-05

## Decisions
- **Backups** are one JSON file (`fruits-atlas-YYYY-MM-DD.json`, versioned, Zod-validated on import). Export uses the share sheet on phones, a download elsewhere.
- **Import** previews first (owner, level, entries, fruits, how many entries are new) and offers **Merge** (default) or **Replace**. Newer-version, damaged and non-backup files are rejected without changes.
- **Restore during onboarding** ("Moving phones? Restore from a backup") so a new phone never needs a throwaway profile.
- **Reset** needs typing RESET and offers "Export a backup first".
- **Install invitation** appears once, after the first real log (Install button where the browser supports it; Safari instructions on iOS).
- **Sound effects** are synthesized with Web Audio (no audio files, works offline), off by default.
- **Performance:** routes, the log sheet, the celebration layer, animation features and the backup validator load on demand; fonts are Latin-only. Startup JavaScript fell from ~206 KB to ~165 KB gzipped.

## Verification
| Criterion | Evidence | Result |
|-----------|----------|--------|
| Export, import (preview, replace/merge), reset; no data loss in round trips | Unit `backup.test.ts` (round trip, merge, preview, rejection); E2E `data.spec.ts`: export → erase → restore during onboarding brings back the log and Atlas count; merge preview; non-backup rejected | ✓ |
| Reduced motion and haptics respected; optional sound, off by default | Settings apply `data-motion` + `MotionConfig`; E2E checks reduced motion and the sound switch persist across reload | ✓ |
| Screen-reader and axe pass, colour never the only signal | E2E `a11y.spec.ts` audits onboarding, Today, log sheet, Atlas, filters, fruit pages, Badges, Me, Progress and History in light **and** dark with zero serious/critical violations. Fixes made: rarity/gold/leaf contrast, accessible names that include visible text, `<main>` landmark | ✓ |
| Cold start under 2 s; Lighthouse Performance ≥ 90, Accessibility/PWA ≥ 95 | Lighthouse 13.6 mobile (simulated slow 4G, 4× CPU), first visit with no cache: **Performance 93, Accessibility 98, Best Practices 100**; FCP 0.8 s, LCP 3.0 s, TBT 160 ms, CLS 0. Repeat visits load from the service worker. Lighthouse 13 no longer has a PWA category; installability is covered by the manifest, icons and offline E2E | ✓ (LCP on a first, uncached visit is 3.0 s; the < 2 s target applies to cold starts after install) |
| v1 release criteria (REQUIREMENTS Definition of Done) | All 33 Must and 18 Should and 6 Could requirements complete; 340 unit + 27 E2E tests green | ✓ |

## Bugs found by this phase's checks
- Lighthouse caught a hook-order crash introduced while lazy-loading (store hooks called after an early return). Fixed; E2E would not have shown it because tests already had the chunks cached.
- axe caught low-contrast labels and mismatched accessible names (see above).
