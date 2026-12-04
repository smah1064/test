# Design review checklist

Used by every specialist while working and by the QA reviewer for the verdict. "Squeezed counts as broken."

## Sizes and devices
- Phone **360 px** (and 390, 412), computer **1366 px**; Arabic (right to left) and English. Breakpoints: phone
  ≤ 820 px, desk ≥ 1200 px.
- **Light only for now** (Management's decision, 4 Dec 2026: no dark mode, shop and dashboard;
  `docs/uiux/work/2026-12-04-owner-questions/owner-decisions.md`, question 3). Don't ask for dark values or dark
  pictures. Do check that the page **stays readable on a phone set to dark**: it must stay light, with no part
  turning dark or losing its text.
- **Nothing sideways** at 360 px: no horizontal scroll on the page or inside a card, dialog or table. (A dropdown's
  long option once made the page wider and the phone zoomed out: #250.)
- **Tap targets ≥ 44 × 44 px**, with space between them.
- Text never broken one letter a line, never cut, never on top of other text; a button never narrower than its word.
- The phone's bottom bar never covered; the phone's Back closes the open sheet, dialog or panel first (#141, #244).

## The biggest case (Management, 1 Dec 2026)
Every review includes the largest real data, not a small sample:
- a 32-page booklet × 100 copies, the 13-page calendar, a full kids book, a names list of 100, 10 quantity lines;
- long Arabic and English names and emails, a T-shirt in 5 sizes × colours, an order of 8 different items;
- the dashboard screens the team uses all day: «الإنتاج» job card, the order panel, «المراجعة», the send panel,
  «جمّع واشحن», «اليوم»; and the customer's cart, order page and invoice.
Look for anything squeezed, repeated, cut, endless, or with too many buttons.

## States
Empty, loading, error (each server refusal), success, no permission, offline, partly loaded, and the biggest case.

## Accessibility (WCAG 2.2 AA)
- Contrast: text 4.5:1, large text and icons 3:1; never colour alone for meaning (add a word or icon).
- Every field has a visible label; every icon button has a name (`aria-label`, both languages).
- Visible focus; logical focus order; focus moves into a dialog when it opens and back when it closes; Escape closes.
- Motion is small and respects “reduce motion”.

## After every release
Start each review with the `Live at <commit>` comments since the last one; re-check every screen they changed,
the whole card around each fix, at 1366 and 360 px, Arabic and English, in light (and once with the phone set
to dark, to see the page stays light and readable: decision of 4 Dec 2026, above).
