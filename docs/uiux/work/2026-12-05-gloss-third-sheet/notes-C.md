# notes-C: the editor's frames of the third sheet (h2 chip, h3 black card, h4 small messages, h5 mixed card)

All drawn on the real editor (`/editor.html?product=bizcards`) from Playwright with the local copy
(`RAISED_GLOSS=on PREVIEW_LOCK=off PORT=4493`, own data copy). Scale 2 at 360, scale 1 at 1366. Files: `img/`, scripts: `mock/h-*.js`.
Filenames of this designer: `h2a/h2b-chip-*`, `h3a-locked`, `h3b-dark-logo`, `h4a-front-done`, `h4ba/h4bb-note-*`, `h4c-count`, `h4d-count-limit`,
`h5a-mixed-sheet`, `h5b-mixed-front`, `h5c-mixed-back`, `h5d-reset-toast` (the other designer's `h2a-cart-*`, `h2b-cart-*`, `h5a-cart-*` have different suffixes, no overwrite; the ids overlap, rename if you prefer).

## What is real and what is injected
- Real in this editor now (RAISED_GLOSS=on): the Gloss option row, the Print|Gloss pill, the check chip, the layers sheet, the toast with action, the shop-edit dialog markup.
- Injected (not built yet): the team choice group (`gt-field`, fee EGP 50 as the setting), the counter, `helpSides`, the new chip text, the black swatch and its locked row (as in the second sheet), the one-picture side (the uploaded Menna Hassan card).
- Test card Menna Hassan / «منة حسن»; prices are the real price bar plus the 50 team fee (front 330 + 50 = 380 on the one-picture card; mixed card both sides 430 + 50 = 480; after c02c 380).

## h2: the chip of a team item (a = today, b = after)
`#check-chip.check-chip.idle` (neutral, white, `--ink-3`), text `check.okTeam` without the tick (ds-check Q2; the spec's string begins with «✓», the tick is dropped and the rest word for word). At 360 it fits on one line in both languages (178 and 229 px wide, 44 px high), so no wrap was needed; the build should still allow wrap (`white-space: normal`, max-width about 236 px) for long translations or large text.

## h3: black card
- h3a: layers sheet with the locked row «خلفية سودا» tapped (accent outline = focus/pressed) and the toast `black.locked` + `.toast-action` «غيّر الورق». Build: the locked row must become a focusable 44 px control (`role=button`, `tabindex=0`); today it is a plain `li` and the canvas Background object is not selectable, so the only entry points are this row and the delete attempt (both listed in the spec). The action must not wrap (`white-space: nowrap; flex: none`), 44 px target.
- h3b: dark logo (the dark round logo on the black card), chip `warn`, red dashed outline on the logo (existing `GL.red`), `li.warn` in the check list (never `li.error`). The name is drawn in the quotes of the language («اللوجو» / “Logo”). Photo on black: no warning, nothing drawn (optional frame skipped; it looks like b03).

## h4: small messages
- h4a: after c02c, the toast `gloss.front.done` + «تراجع»/Undo in the real sheet with Front chosen, price 380. 360 (toast full width) and 1366 (centred, `body` without the phone rule). Build: `body.editor-page.gloss-page .toast-action { min-height: 44px; min-width: 44px; white-space: nowrap; flex: none }` on every width (today 32 px on desktop).
- h4ba/h4bb: the shop-edit save dialog, empty note, 1366. a = today's `shopEdit.noteNeeded` («…ليه ينفع يتطبع من غير ما نسأل»), b = `shopEdit.noteNeededGloss`. The line is the real `#shop-edit-msg` (colour `var(--danger, #b42318)`; the real markup is `.pv-modal > .card.rights-box`, not `dialog.ask-form`/`.ask-form-msg` as ds-check says; no new class needed). Print button hidden as in t04c. The line takes two lines in English at 418 px.
- h4c/h4d: the counter in the team note box (360 and 1366, both languages). `.gt-counter` uses the `.gloss-help` type (13 px, `--ink-2`), the count at the inline end (Arabic digits via `POD.num`), shown from the first character. At 500: `gloss.team.countFull` at the inline start in `--bad` (5.6:1) plus the count; the box keeps its neutral border (not an error, so no red border) and `maxlength=500`. The text of the limit frame is a real sample note cut at 500. `aria-describedby` points at the counter; the full message should be `role=status` in the build.
- helpSides: drawn in h5a/h5b (under `gloss.team.help`, same `.gt-help` style).

## h5: the mixed card (front = the team's one-picture side, back = hers)
- h5a: sheet, group with help + `helpSides` «الوش الأمامي» / “front”, chips as t01a, price 480 (counter omitted here to keep the group in view; it is in h4c). 360 and 1366.
- h5b: front tab: no Print|Gloss pill; `gloss.team.printNote` in its slot (as t02a), chip `okTeam`. 360 and 1366 (at 1366 the group is visible on the left).
- h5c: back tab: pill (Gloss active), tint on the logo and the name, edge band, meter «اللمعة على ١٣٪ من الوش الخلفي» / “Gloss covers 13% of the back”; the chip sits under the pill (`okTeam`).
- h5d: the reset toast `gloss.team.resetSide` + «تراجع» after she added a word to the front: the front shows the pill again with the first sheet's `gloss.printNote`, the chip is back to «جاهز للطباعة» (no team part left), price 430. The toast is lifted above the price bar (`bottom` = bar height + 8); without it, it covers «أضف للسلة».

## Where the spec disagrees with the real editor / needs a decision
1. `gloss.team.resetSide` Arabic: «الـ{side} …» with `{side}` = the sentence word «الوش الأمامي» gives «الـالوش الأمامي». Drawn without the extra «الـ»: «الوش الأمامي مابقاش صورة واحدة، فرجّعنا لمعته عليك.» Fix the template (drop «الـ» or use the bare word).
2. `gloss.team.helpSides` / `resetSide` English: `{side}` is lowercase («front», “The front is no longer…”), drawn so.
3. ds-check says `dialog.ask-form` / `.ask-form-msg`; the editor's shop-edit dialog is `#shop-edit-ask` with an inline `--danger` colour (see h4b).
4. `check.okTeam` starts with «✓» in the spec; the chip is `.idle` without it (ds-check Q2).
5. The check chip is `white-space: nowrap` in the stage; fits at 360 today, wrap rule needed for safety.
6. The desktop toast action is 32 px; drawn at 44.

## Fix after the consistency check (ds-consistency.md fix 2, ruling 2)
Re-shot: `h3a-locked-{ar,en}-360` and `h4a-front-done-{ar,en}-360`. `h4a-front-done-*-1366` unchanged (its toast is already at the page's normal desktop place).
- Toast rules the build gets: (1) `.toast-action { min-height: 44px; min-width: 44px; white-space: nowrap; flex: none }` on all widths; (2) on phones `#toast-root { bottom: calc(84px + env(safe-area-inset-bottom)) }`, just above the price bar, as in h5d. In the frames: `#toast-root { bottom: 84px !important }`.
- h3a honest result: at that place the toast covers the last list row. The tapped row «خلفية سودا» was 669 px bottom against the toast top at 630 (606 in English), so it was covered. Drawn with the list scrolled to its end after adding `padding-bottom` (toast height + 12 px) to `#layers`; the row then ends at 591 (567 in English), visible above the toast. The build needs this: while a toast shows, the sheet's scroll list gets bottom padding of the toast's height (+12 px), or a permanent bottom padding of about 90 px on `.panel-scroll`, so the last row can always be scrolled above the toast. Without it the last row cannot be scrolled out from under it.

### Fixes after the QA verdict (qa-verdict.md items 2, 3, 7)
- Item 2 (must fix): at 1366 the side panel of the mixed card no longer shows the «لمعة الوش الأمامي: طباعة | لمعة» / "Front gloss: Print | Gloss" switch for the team's side. In its place (same spot, `.gt-help` style) stands `gloss.team.printNote`, as the 360 frame has. The build: for a side placed by the team, `#method-field` is replaced by that note (no `data-method` chips). Re-shot: `h5a-mixed-sheet-{ar,en}-1366`, `h5b-mixed-front-{ar,en}-1366`. The other h5 frames at 1366 are only these four; the 360 frames never had the switch.
- Item 3 (should fix): the desktop toast now sits clear of the canvas's zoom bar. Number used: `#toast-root { bottom: 72px }` at 1366 (toast bottom edge 72 px above the window bottom; the zoom bar's top is about 54 px above it). The build rule for a computer: the editor's toast place is `bottom: 72px` (about 18 px above the zoom bar), centred as today; on phones `calc(84px + env(safe-area-inset-bottom))` as above. Re-shot: `h4a-front-done-{ar,en}-1366`.
- Item 7 (build note, repeated): the layers list in the sheet needs bottom padding while a toast shows (the toast's height + 12 px, or a permanent ~90 px on `.panel-scroll`), or the last row (the locked «خلفية سودا» row) cannot be scrolled out from under the toast (see h3a).
