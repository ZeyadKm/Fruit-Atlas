# Impeccable pass (post-v1)

A critique with the open-source Impeccable design skill (v0.1.33, github.com/pbakaus/impeccable), then fixes for everything it found.

## How the critique ran

- Two isolated reviewers, as Impeccable's `critique` requires: A scored the app against Impeccable's rubric (Nielsen heuristics, cognitive load, personas); B checked the code and the running app against Impeccable's 62 detector rules.
- Impeccable's own engine binary was blocked by the session's safety check, so B applied the rule catalog by hand, using the thresholds in Impeccable's source. Results are close to, not identical with, the detector's.
- Score before fixes: **28/40 (Good, bottom of the band)**. Not saved to Impeccable's history (needs the blocked engine).

## Fixed

| Finding | Severity | Fix |
|---|---|---|
| Log sheet: Form and When chip rows couldn't scroll; "Cooked", "Wed", "Thu" were off-screen and unreachable; −/+ squeezed to 34px | P1 | `min-w-0` on the fieldsets so the rows scroll; steppers keep 48px |
| Toasts after a log covered Quick log and swallowed the next tap (and its Undo) | P1 | One toast per log (badge, goal and streak become notes on it); taps pass through toasts; tips wait until the log toast has gone |
| A closing sheet swallowed taps for ~300ms (found while testing the toast fix) | P1 | The sheet ignores taps while it animates away |
| Keyboard and screen-reader focus: focus ring reshaped controls; focus lost after picking a fruit; Tab escaped sheets; celebrations never took focus, their Undo unreachable | P1 | Focus ring in the base layer without reshaping; focus moves to the fruit; every sheet, confirm and celebration is a modal layer (page behind is `inert`); celebrations take focus and stop auto-advancing once Tab is used; an Undo toast always follows a celebration |
| Counts disagreed (reveal 23rd vs Atlas 22/129; "Collected · 21" over 22 cards; first-run "+150 XP today") | P2 | One rule everywhere: a hidden fruit you already ate stays collected; hiding only removes uneaten fruit from the total. "XP today" counts today's logs only |
| Atlas didn't read as an album; "???" ×108; region hints cut to "South"/"East" | P2 | All tab is one grid in collector-number order with silhouettes in their slots; undiscovered cards use the hint as their title with short region names ("S. Asia", "E. Asia") |
| Rewards were generic: 35 badges on 7 emoji, a purple-gradient secret medal, emoji legend, level-up without the next rank, badge unlock without the reason | P2 | Medals drawn from the fruit art (colour, region and signature fruits; silhouettes when locked; metal tokens; plum-ink secret medals); drawn colour legend; level-up names the next rank; badge screen says what it was for; a level reached by a discovery rides on the reveal instead of a second screen |
| Minor: touch targets under 44px, grey on gold in dark mode, 10px text, one-word last lines, toggles that renamed themselves, search showing undiscovered fruit in full colour, emoji and text glyphs as icons, missing chevrons on Me, off-token reset red, colour-only "in season", the suggested goal looking selected, celebration halos, eyebrow labels on celebrations | P2–P3 | All addressed: 44px targets; tinted text on gold; 11–12px floor; `text-wrap: pretty`/`balance`; constant toggle labels with `aria-pressed`; silhouettes in search; drawn icon set (`src/ui/icons.tsx`) and rarity shapes; chevrons; `danger` token; visible "in season now" with a leaf; dashed suggestion style; offset soft shadows; headings below the art instead of eyebrows; themed selection, caret and accent colour |
| Copy jargon: "+10 base", "Pome", "tiers", "entries" | P2 | "+10 for the serving · +15 variety bonus", "Apples & pears", "medals", "fruit logs" |

## Light background (decided 1 December)

The cream ground (#f7f1e6) matched Impeccable's "cream palette" rule. Three alternatives went on the design canvas (Plum milk, Morning sky, Orchard leaf) and **Plum milk shipped**: bg #f3eff6, surface #fdfbfe, surface-2 #e9e2ef, line #dbd1e3, silhouettes #dad0e2 / #c8bcd3, plum-tinted shadows and grain, and a new app icon background. It ties the light theme to the dark theme's plum ink. The light primary red moved from #c63f24 to #b9381f so text links pass 4.5:1 on every light surface (axe caught 4.46:1 on the new ground). Dark mode is unchanged.

## Open

- Not done in this pass: scheduling vacation for future dates, a "same as yesterday" quick action, browsing by colour or region in the log sheet, trimming Today (8 sections) and Progress (9 sections), the welcome hero overlap, and the level bar updating a moment before the level-up plays.

## Verification

- Typecheck, lint, 375 unit tests, 34 end-to-end tests (3 new: chip rows reachable on a phone, taps through a toast, focus and Tab inside sheets) including the axe scans: all pass.
- Lighthouse (mobile): 100 / 100 / 100 on repeat runs, LCP 0.8 s.
