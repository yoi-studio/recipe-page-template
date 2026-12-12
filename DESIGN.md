# Design: Recipe Page Template

The visual direction and the reasons behind it. Values live in [`assets/style.css`](assets/style.css) (`:root` and its
dark-mode block); this file says why they are what they are.

## Product

- **What and for whom:** a recipe page that doubles as a cooking checklist, for a home cook who opens a shared link on
  a phone with busy hands, and for a developer who wants their own copy.
- **Where it's used:** on a phone propped up in the kitchen, glanced at between steps → large type, whole-row tap
  targets, light and dark both, following the system.

## Direction

- **Character:** calm, warm, exact.
- **World:** paper and ink on a kitchen counter. Warm paper neutrals, ink hairlines, one moss green.
- **Concept:** the page keeps your place, so you can look away.
- **Moment:** after you tick a step, the next one lifts onto a raised tile, so it's easy to find again.

## Tokens

- **Neutrals:** warm paper background, white raised surfaces, three inks (`--ink`, `--ink-2`, `--ink-3`). Hairlines
  and fills are the ink at low alpha (12% lines, 6% and 10% fills, 4% rings), so they stay warm on every surface and in
  both modes.
- **Accent:** moss (`--moss`), used only for the primary action ("Start my checklist"). Ticks, numbers, links and focus
  rings are ink.
- **Type:** the system UI font, so text paints on first render with no web-font wait or layout shift. Headings are
  700 with tight tracking. Five sizes: display, title, body (18px, readable at arm's length), small, caption.
- **Radius family:** pills for every control (buttons and the round tick circles), 26px for cards, 14px for tiles
  (fields, rows, notices).
- **Motion:** 150ms colour and press changes on one ease-out curve; buttons press to 0.97; wide rows change their
  background instead. Nothing animates on load. With reduced motion, nothing scales.

## Rules

1. Moss only on the primary action. Why: one green thing on the screen tells you where to go next.
2. Separate surfaces with hairlines, tone steps and rings, never drop shadows. Why: shadows on every card look like a
   template.
3. The checklist never moves the text: the tick column is reserved in CSS, and the no-JS markers (a dot, a numbered
   circle) sit where the tick circles go. Why: the page has to read the same before and after JavaScript.
4. A ticked item is struck through in `--ink-2` and stays above 4.5:1 contrast. Why: you might need to re-read it.
5. Never change font weight on state changes. Why: it reflows the line.
6. Controls added by JavaScript float or sit below the content; they never push the recipe down. Why: the first screen
   must read the same before and after the script runs. The "Keep screen on" switch is fixed to the bottom corner and
   the page gets extra bottom padding so it never covers the last line.
7. "Keep screen on" is a switch, not a moss button: off is a raised pill, on is an ink pill, like a ticked item. Why: it
   is a setting, not the page's main action, and moss stays on the primary action.
8. On wide screens the ingredients column is sticky and the steps scroll beside it. Why: on a laptop, the cook looks up
   an amount while reading a step without scrolling back.
