# Design-system consistency check: raised gloss, third sheet (5 Dec 2026)

Checked: `ux-spec.md`, `rulings.md` 1 to 16 (they win), my `ds-check.md`, `notes-C.md`, `notes-E.md`, the scripts' CSS (`mock/h-h3.js`, `h-h4a.js`, `e-gloss.css`), and the frames: editor h2 chip, h3a, h3b, h4a, h4ba/bb, h4c, h4d, h5a to h5d; cart, proof, order page, email h1a to h1h, h2a to h2e, h5a-cart; dashboard h1g, h6a to h6c (Arabic and English at 360 side by side, 1366 for h6 and the editor frames). Contrast numbers are computed by script from the tokens and checked against the pixels of the frames (the limit text in h4d is exactly #c62828 on #ffffff; the black card's check outline #ca3d1a on #1c1c1c).

## Verdict: consistent with fixes
Every part is the existing one used as elsewhere, nothing invented: `.check-chip.idle` without a tick (h2b chip, h5b, h5c, h2b-cart text neutral too), `.toast` + `.toast-action`, `li.warn` (7.1:1), `.gloss-help` type for the counter, `.rv-box` for her words, `.rv-hint` (6.0:1) for the fee line, `.btn:disabled` with its reason outside the button (h6a, h6b, h6c), `.proof-line`, `.pf-box.pf-pass`, `.item-proof-state.awaiting_approval`, the violet reason chip. The two designers agree on the chip, the team cart line and the sums 380 / 455 / 430, except one price (fix 1) and one toast position (fix 2). No new tap target is below 44 px; no new text is under 4.5:1 (list at the end).

## Fix list
1. MEDIUM. h5a-cart-mixed-after (ar, en 360), designer E. The both-sides item (team front, her back) reads 430 and the total 505. The editor's same card, front by the team and back by her, is 480 (h5a-mixed-sheet, h5b, h5c: the real price bar, 430 for both sides + the fee 50); 430 is the same card after the reset, with no team part (h5d). Should be 480 on the item and 555 with shipping 75. (380 and 455 for the front-only team item are right and agree with h2b-chip and h4d.)
2. MEDIUM. h3a-locked and h4a-front-done (ar, en 360), designer C. The toast sits above the open sheet (the mock sets `#toast-root` bottom to the sheet's top, `mock/h-h3.js:22`), while h5d has it above the price bar. CSS cannot place a toast above a sheet of changing height, so only the h5d position is buildable. Should be: toast above the price bar (rule in answer 2 below); redraw h3a and h4a that way (it then covers the lower rows of the sheet, not the canvas).
3. LOW. h5d-reset-toast and h5d chip: the chip returns to the existing `.check-chip.ok` («جاهز للطباعة»). That is the real look but the existing `.ok` is #138a4a on #e7f6ee = 3.95:1 at 12px bold, under 4.5 (known gap, not new; do not fix in this sheet). Designer C: nothing to redraw.
4. LOW. h1c-cart-team-after-en and h5a-cart-mixed-after-en (E): the grey option line runs to 4 to 5 lines at 360 in English. Fits and wraps correctly, no change needed; the notes already say so. Keep as is.

## Rulings on the five points
1. Shop-edit dialog (notes-C 3). Right, my ds-check was wrong. The build note names `#shop-edit-ask` (`.pv-modal > .card.rights-box`) and its message line `p#shop-edit-msg.small[role="alert"]` (`editor.html:514`), whose inline `color: var(--danger, #b42318)`: `--danger` is `var(--bad)` (`styles.css:17`), so it is #c62828 (5.62:1 on white; the fallback #b42318 is never used). Only the words change (`shopEdit.noteNeededGloss`); no class is added, no `.ask-form-msg`. `role="alert"` stays: here it is an error (the save is blocked).
2. Toast action and position (notes-C 5). Yes, the rule I named is not enough; two rules. All widths (the action is 32 px on desktop today, `styles.css:153`; this replaces the line inside the phone block at `:2587`):
   ```css
   body.editor-page.gloss-page .toast-action { min-height: 44px; min-width: 44px; padding: 0 8px; white-space: nowrap; flex: none; }
   ```
   Phones only, after `:2586`, so the toast clears «أضف للسلة» (price bar about 76 px high in the frames; the cart uses `calc(76px + env(safe-area-inset-bottom))` for its own bar, `cart.html:85`): 
   ```css
   body.editor-page.gloss-page #toast-root { bottom: calc(84px + env(safe-area-inset-bottom, 0px)); }
   ```
   (8 px above the bar; the build measures `.panel-foot` and uses its real height.) Desktop keeps the centred toast at the default bottom. Action contrast `#ffd27a` on `#171a21` 12.2:1; text 17.4:1.
3. Cart separator (notes-E 2). Accepted. Add a class to the status span only for the team sentence and let the link take its own row; no colour: `cart.html` style block next to `:105`:
   ```css
   .proof-line-st.team { flex: 1 1 100%; }
   .proof-line-st.team + .proof-line-sep { display: none; }
   ```
   The sentence stays the neutral `.proof-line-st` (800, default ink 17.4:1), no `.ok` green, no tick (ruling 6).
4. Review card on phones (notes-E 6). Accepted. The existing phone order is checks box 1, proof 2, decision 3, everything else 5 (`admin-orders.css:312-315`). Her words box needs a hook: give it `class="rv-box rv-change"` and, in the same phone block:
   ```css
   body.na #rv-list .rv-item.is-open .rv-aside > .rv-change { order: 0; }
   ```
   (0, because the frames put it above the violet checks line.) Nothing on desktop (h6b/h6c at 1366 show it at the top of the decision column). Note the real sticky `.rv-btns` covers the foot of the decision box at 360; the frames show that and it is today's behaviour.
5. Note counter (h4c, h4d). Passes. Normal state `.gloss-help` `--ink-2` on white 7.96:1; the limit sentence `--bad` #c62828 on white 5.62:1 (5.24:1 on #f6f7f9); the limit is said in words («وصلت للحد الأقصى» / "That's the limit.") and the count «٥٠٠ من ٥٠٠» / "500 of 500" stays `--ink-2`, so not by colour alone; no red border (the box is not in error). Build: `role="status"` on the limit text (not `alert`), `aria-describedby` from the textarea, as notes-C says.

## Checked and fine
- Contrast (script): idle chip `--ink-3` on white 5.35:1; toast text 17.4:1; `li.warn` 7.08:1; `.rv-hint` 5.99:1; `.rv-reason` 5.82:1; violet chip 6.63:1; `.pf-pass` 7.07:1; `.item-proof-state.awaiting_approval` 7.90:1; the dark-logo outline #ca3d1a on #1c1c1c 3.40:1 (non-text, over 3:1); the disabled primary (white on #e49d8b) 2.21:1 is exempt as disabled, and its reason is outside the button at full contrast (h6a to h6c, same as «وافق على الطباعة» today).
- Touch: toast action 44 px (h3a, h4a, h5d), the locked layers row is a 44 px control with the accent focus ring (ruling 14), chips 44 px at 360 (C measured 178 and 229 px wide), Review buttons 48 px.
- Words: nothing in Arabic frames shows «الـالوش» (ruling 10), both languages fit at 360 without sideways scroll, the team line has no tick in the editor chip, the cart line and the proof (rulings 6, 12), the first-proof box says the printer or workshop once (ruling 7).
- The chip in the editor and the cart line say the same thing in two different keys («تمام. فريقنا هيحط اللمعة» / «فريقنا هيحط اللمعة ويبعتلك بروفة»), both neutral; the mixed cart line «… · الوجهين · فريقنا هيحط الوش الأمامي» matches the editor's mixed card.
