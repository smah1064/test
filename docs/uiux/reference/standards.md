# Current standards to design to (December 2026)

The baseline every specialist follows; check with web search or Context7 when something may have moved on, and note
here what changed (through the chief of staff).

## Accessibility
- **WCAG 2.2, level AA** (the current W3C standard): including 2.4.11 focus not hidden, 2.5.7 dragging alternatives,
  2.5.8 target size (minimum 24 px; we use 44 px), 3.3.7 redundant entry, 3.3.8 accessible authentication.
- Arabic: correct `dir="rtl"`, `lang="ar"`; mixed Arabic/English and numbers isolated (`<bdi>`, `unicode-bidi: isolate`).

## Phones first
- Design at 360 px first, then grow. Thumb reach: main actions at the bottom on phones; sheets from the bottom.
- Platform guidance as reference for touch, motion and sheets: Apple Human Interface Guidelines, Material Design 3.
- Respect safe areas (`env(safe-area-inset-*)`) and reduced motion. Light only for now (Management, 4 Dec 2026: no dark mode, shop and dashboard; `docs/uiux/work/2026-12-04-owner-questions/owner-decisions.md`, question 3): pages stay light and readable on a phone set to dark.

## CSS (what modern browsers support well; confirm with Context7 / MDN when unsure)
- **Logical properties** (`margin-inline-start`, `inset-inline-end`, `padding-block`) so right to left mirrors itself.
- **Container queries** for components that live in different widths (cards in a list vs a side panel).
- `:has()`, `clamp()` for fluid type, CSS nesting, `color-mix()` and relative colours for tints of tokens,
  `dialog` and the `popover` attribute for overlays, `text-wrap: balance` for headings.
- No new library for a design: the site is plain HTML, CSS and JavaScript.

## Performance (Core Web Vitals)
- LCP under 2.5 s, INP under 200 ms, CLS under 0.1 on a mid-range phone; images sized (`width`/`height`), lazy below
  the fold, WebP; no layout shift when fonts or prices load.

## Patterns
- Clear status over decoration; one main action per screen; progressive disclosure for rare options; undo rather
  than “are you sure?” where the action can be undone; skeletons for loading lists; inline validation with the
  fix, not only the fault.
