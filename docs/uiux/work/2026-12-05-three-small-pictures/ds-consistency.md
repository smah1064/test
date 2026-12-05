# Design-system consistency check: three small pictures (5 Dec 2026)

Checked: the "after" frames (Arabic 1366 and 360 first; English 360 for q3a), `mock/t-p1.js`, `mock/t-p23.js`, `notes.md`, against `ds-check.md` and the CSS. q3a-before ignored. Nothing in src/ or public/ touched.

Verdict: parts are right and nothing is invented. Two real defects (1 and 2, both opacity), one layout choice to decide (3), two small ones.

## Findings

1. HIGH. q3a-after-focus-ar-360 (and -1366, -en): the focus ring on the greyed «ابعتهم مع بعض» is faded.
   - Expected: 2 px `--accent` ring, offset 2, readable (non-text 3:1 against `--bg-admin` #f6f7f9).
   - Seen: the ring is on the same element as `opacity: .5` (mock CSS `.btn[aria-disabled="true"]{opacity:.5}` plus `.kf`), so the ring is faded too: about 2.1:1, pale pink, hard to tell from the button's own edge.
   - Fix: the ring must not be dimmed. Build rule below (rule B): at focus the element returns to `opacity .75` (the value `help.css:152` already uses for `aria-disabled`); the ring is then about 3.2:1. Redraw the focus frames with it.
2. HIGH. q3b-after (all four): the reason «(واحدة واحدة بس)» inside the greyed chip is about 2.2:1, not the 4:1 I wrote in ds-check.
   - Cause: the `.muted` span (`--ink-3`) sits inside `label.chip-radio.is-off` (`opacity .55`), so the two fades multiply. Seen as very light grey, and the radio dot is almost gone.
   - Expected: the reason readable. Fix, markup only, no new class: put the `<span class="muted">` after the `</label>` (outside it), so only the chip is dimmed and the reason is `--ink-3` at full strength (about 5.2:1). The sentence under the chips (`.muted.small`) is fine and stays. The same defect already exists for `houses.noEmail` in today's code (`admin.js:1423`); leave that as is and say so; do not touch it in this picture.
3. MEDIUM. q3a-after-ar-360 and -en-360: the bar is three rows (sentence box, count + «شيل العلامات», «ابعتهم مع بعض» alone). Measured on the frame: about 161 px of a 780 px screen (about 20%), about 108 px today. The list above is left with about two rows.
   - Acceptable, but a tidier arrangement with existing parts saves about 45 px (about 115 px total, two rows): row 1 = count (`.q-pick-n`) with the sentence under it as plain `.muted.small` text (no box); row 2 = «شيل العلامات» and «ابعتهم مع بعض» side by side at equal width (`flex: 1 1 0`, the pattern of `admin-finance.css:355`; both fit in 328 px, about 160 each, both 44 px high). The sentence stays information, `--ink-3` 5.2:1, not dimmed. Recommended: draw this as the 360 frame, keep the boxed `.na-note` version for 1366 where there is room (the 1366 frame is fine: two rows). The designer decides; if the boxed sentence stays, three rows is accepted.
4. MEDIUM. q2b-after-ar-360 (and -en): the note box does not span the panel. Seen: box from x 82 to 331 (at 1x) and its text edge does not line up with the lines below («يتعاد: رجع فيه مشكلة», the description), which run to x 347. Expected: full width of the panel's text column, edges aligned with them. Fix: `margin: 10px 16px 0` in the mock gives a narrow shrink-wrapped box; use `display: block` and the same inline padding the head text uses (`margin-inline: 16px`, no `width: auto` shrink). Visual only; the part (`.na-note`) is correct.
5. LOW. ds-check said `.notice` or `.na-note`. Correction: `.notice` is tinted (`--accent-soft`, text `#8a2b12`, `styles.css:279`), it reads as a warning in the dashboard. `.na-note` with no tone (neutral grey, `admin-shell.css:167`) is the right one and is what was drawn. Use it only.

## Checks that passed
- Tile (q1b-after-ar-1366/360): same `.stat` pill, 44 px at 360 (36 at 1366), accent count via `.has`, order right after «مستني الدفع» (in the Arabic frame it sits to the left of it, correct), no colour of its own, no new class. Row scrolls sideways at 360; the new tile is off the first screen (known gap, stated in notes.md).
- Split line (q1b-after): `.muted.small`, `--ink-3`, same Arabic digits, Arabic comma; matches the group's help line. Note: the real split line puts transfers first (`admin.js:3393`); the frames follow the spec's order (waiting first); the build must reorder, say so in the handoff.
- Disabled button (q3a): same `.btn.btn-primary` with the `.btn:disabled` values (opacity .5). White on faded accent is under 4.5:1, which WCAG exempts for disabled controls; the sentence carries the meaning at full contrast. Height 44 px.
- q3b chips: no line-through, WhatsApp checked state is the existing one, chips 44 px at 360, sentence `.muted.small`.
- Mirroring: bar and chips mirror with the page; sentences align to the start in both languages; no sideways scroll except the tile row.

## CSS the build must add (exactly two rules)
```css
/* A: the disabled look for a button kept focusable (aria-disabled): same values as .btn:disabled (styles.css:102) */
.btn[aria-disabled="true"] { opacity: .5; cursor: not-allowed; }
/* B: keep the focus ring readable on it */
.btn[aria-disabled="true"]:focus-visible { opacity: .75; outline: 2px solid var(--accent); outline-offset: 2px; }
```
Not CSS but needed: `flex-wrap: wrap` on `.q-pickbar` (the mock injects it; the real bar is `.na-savebar`, `display: flex`, no wrap at `admin-shell.css:179`), so add `.q-pickbar { flex-wrap: wrap; }` in `admin-orders.css` next to `:511` (a third line, one property). The sentence element is `flex: 1 1 100%`. The press handler must do nothing while `aria-disabled="true"` (the mock also removed `data-pick-send`; the build keeps the handler and checks the attribute).
