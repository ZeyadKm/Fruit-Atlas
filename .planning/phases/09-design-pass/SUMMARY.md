# Design pass (post-v1)

A critique of every screen from phone screenshots (light and dark, a realistic 3-week profile), two mocked directions on a design canvas, and the chosen direction built into the app.

- Design canvas (before, Direction A "Tidy shelf", Direction B "Collector's album"): https://claude.ai/artifact/K9HbEjVKKy6STfhhfmTPur
- Design System (tokens, type, components, rules): https://claude.ai/artifact/4UpiJY55dDnBRis5ZTZEQv

## Critique, ranked

| # | Finding | Severity | Fix shipped |
|---|---------|----------|-------------|
| 1 | Today: Quick log (the 2-tap path) fell below the fold whenever the weekly recap showed | High | Recap is now a slim banner under Quick log; the full recap opens in a sheet |
| 2 | Atlas: 107 identical beige silhouettes; no numbers, rarity or grouping, so it didn't feel like a collection | High | Collector numbers (#001 = most popular), rarity frame and tint, dashed undiscovered cards, silhouettes washed with the fruit's colour, "Collected" and "Still to discover" sections |
| 3 | Fruit page: oversized hero, five equal fact tiles, your own stats below the fold | Medium | Trading card: number, rarity, art on a tinted panel, name, your stats on the card; facts as chips (season turns green when in season); Log button right under them |
| 4 | Totals disagreed: "130+", "129", "110+", "#23 of 130" | Medium | Search placeholder uses the real count; welcome copy says "130 fruits"; the reveal says "Your 23rd discovery" and shows the collector number |
| 5 | Two toasts stacked over the header after a restore or log | Medium | Toasts sit at the bottom above the nav, where Undo is in thumb reach |
| 6 | "Pick several" renamed itself to "Picking several" when pressed | Medium (a11y) | Label stays "Pick several"; the pressed state shows a tick |
| 7 | Level-up confetti covered the LEVEL UP label and the number | Low | Text and medal sit above the confetti |
| 8 | Chip rows clipped with no cue; search icon was a text glyph | Low | Trailing-edge fade on scrolling rows; stroke search icon |
| 9 | Fun facts used straight quotes; "First discovered on Yesterday" | Low | Typographic quotes; "first discovered yesterday" |

Also: today's goal is now a plate with one slot per serving that fills with the fruit you ate (half servings and extras shown), and the level bar is a slim row under the greeting.

## Decision

Direction B for Today (the plate) and the fruit page (trading card); Direction A's grid for the Atlas, wearing B's card styling. B's set shelves were left out: a big restructure of filters and search for a gain the Progress page's family bars already give.

## Verification

- Typecheck, lint, 374 unit tests, 31 end-to-end tests including the axe scans: all pass
- Lighthouse (mobile): performance 100, accessibility 100, best practices 100; LCP 0.8 s

Before / after: `before-today.png`, `after-today.png`, `after-atlas.png`, `after-fruit.png`.
