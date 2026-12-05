# Design-system check: three small dashboard pictures (5 Dec 2026)

Nothing new is needed as a part. Two small rules are needed as CSS only (marked NEED). No colours, sizes or components are invented; everything below is read from the code.

## Picture 1. Second tile in «الإنتاج»
- Part: `#stats .stat` pill, `public/css/admin-orders.css:135-146`. Same tile for «تحويلات للمراجعة»: white, 1 px `--line`, radius 999, `min-height 36` (44 under 1000 px, `:293`), count `b` 14/700 `--ink-2`, label `span` 14/600.
- Tone: neutral like «مستني الدفع». With a count above 0 the number turns `--accent` (`.stat.has b`, `:138`). Do not give it a colour of its own: both tiles are "needs someone", so both use `.has`. Marked tile (`.stat.on`): `--ink` fill, white text, pink ring `0 0 0 3px #e64980` (`:143`; a hard-coded value, known gap, leave as is).
- Order: right after «مستني الدفع» (Arabic: to its left).
- 360: `#stats` is `flex-wrap: nowrap; overflow-x: auto`, scrollbar hidden (`:291-292`). A fourth tile is simply further along the same scroll. Known gap: no fade or edge cue, so a tile off screen is invisible; do not add one in this picture, show the real behaviour. On 1366 the row wraps (`flex-wrap: wrap`, gap 8).
- Count 0: today the tile is hidden at 0 unless its filter is on (`admin.js:2336`). If it is on and 0, `.stat.zero:disabled` is `opacity .55` (`:145`): label text drops to about 4:1 on white, below 4.5. Say so; it only shows in that rare state.
- Split line under the group: the group's help line is plain text; use the same style, one sentence, `--ink-2` (7.96:1). No chips, no pills.

## Picture 2. One line at the top of the single send panel
- Use `.notice` (`public/css/styles.css:249`, information; `role="status"`), not `.na-note.warn/.bad`. Inside `.na-panel` the dashboard's own equivalent is `.na-note` without a tone class (`admin-shell.css:167`); either is existing. Pick `.na-note` so it matches the dashboard cards around it. Not red: it is information, the person did nothing wrong.
- Text 14 px or the `.na-note` size, never under 12. The product name is isolated as `pq.pick.done` does (keeps Arabic/English mixing from flipping the quotes).
- It is not a button, no tap target. Two to three lines at 360 is fine; no scroll sideways.

## Picture 3A. Ticked-pieces bar
- Part: `.na-savebar.q-pickbar` (`admin-shell.css:179`, `admin-orders.css:511-513`): sticky, flex, gap 10, buttons 44 px, above the bottom nav on phones (`:194`). Count `.q-pick-n` is bold and pushed to the start by `margin-inline-end: auto`.
- Sentence: a first child with `flex: 1 1 100%` so it takes its own line above the count and buttons; style `.na-note` (or `.muted.small`), full ink, not dimmed. Cost: one line of about 20 px more; no change to the buttons (they stay 44). At 360 the Arabic sentence («دلوقتي بس قطع طلب واحد تتبعت مع بعض.») fits on one line to two; English wraps to two. Do not put it beside the count: that is what makes the bar taller.
- Disabled look: the dashboard's only one is `.btn:disabled { opacity .5; cursor: not-allowed }` (`styles.css:102`). NEED: the same rule for `.btn[aria-disabled="true"]` (one selector added; `help.css:152` uses `aria-disabled` with `opacity .75` for a busy button, not the same meaning, do not copy it). Text at .5 opacity is under 4.5:1, which WCAG exempts for disabled controls, but the reason is carried by the sentence at full contrast, which is why it must not be dimmed.
- Focus ring: no generic `.btn:focus-visible` exists in the dashboard; the dashboard ring is `outline: 2px solid var(--accent); outline-offset: 2px` (`admin-shell.css:29, 273, 282`). Draw that ring on the greyed button when focused (it is accent on `--bg-admin`, good). Show it in one frame.
- Tap target: button 44 px, gap 10; keep both buttons at 44 when they wrap.

## Picture 3B. «الإيميل» chip greyed, sentence under the chips
- Part: `label.chip-radio.is-off` (`styles.css:862-863`; in the panel `min-height 40`, 44 under 1000 px, `admin-orders.css:70, 378`): `opacity .55`, `cursor: not-allowed`, the input `disabled`, reason in `<span class="muted">` after the label (as `houses.noEmail` at `admin.js:1423`). Use exactly that; no line-through (that means "sold out" in the shop).
- Risk: the reason sits inside the dimmed label, so it ends near 4:1. Proposal, no new part: keep the reason as is for the look, and let the sentence under the chips carry the meaning at full contrast. Do not make the reason the only place the rule is stated.
- Sentence under the chips: `.muted.small` (`styles.css:102-103`), `--ink-3` 12 px+; `--ink-3` `#646b7a` is about 5.2:1 on white, passes.
- WhatsApp chosen: the existing checked state of the chip, nothing new. Chips wrap as today (`styles.css:869`).

## Asked for but not in the design system
- Nothing new as a part. The `aria-disabled` look is a missing selector, not a missing design: reuse the `:disabled` values.
- A fade/arrow cue for the sideways tile row does not exist; do not draw one as if it did.

## Easy mistakes
- A red or warning tone for Picture 2 or 3 (they are information).
- Dimming the bar sentence together with the greyed button.
- Making the bar's buttons shorter than 44 to save height.
- Using line-through on the greyed chip.
- Mirroring: in English the tile order and the chip order flip with the page; the sentence aligns to the start.
