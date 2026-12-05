# Design-system check: raised gloss, third sheet (5 Dec 2026)

Read the live code (`public/css/styles.css:2521-2625` gloss block, `proof.css`, `review.css`, `cart.html`, `proof-ui.js`, `editor.js:7095`). Nothing needs a new part. Three small CSS gaps are marked NEED; the rest are existing classes. Earlier gloss values (violet, hatch, `.gloss-ltag`) are not touched by this sheet.

## Q1. The option line (cart, proof row, order page, dashboard title)
Plain text inside the size line: the cart's `${colour}${SEP()}${size}` string (`cart.html:507-514`), the proof's size row, the order page, the dashboard title. Confirmed: no part, no class, no colour. Only the words change (« · » separator as today). The team part «فريقنا هيحطها» is plain text in the same line, not a tag; do not draw a pill (the `.gloss-ltag` violet tag belongs to the editor's layer row only). At 360 the line already wraps; the longer team line takes 2 lines, fine.

## Q2. Team item, "not ready yet"
- Check chip: `#check-chip.check-chip` has four states (`styles.css:523-526, 1979`): `.ok` green `--ok` on #e7f6ee (about 4.1:1, 12px bold: already under 4.5, known gap), `.warn` #b26b00 on #fff4e0 (about 3.6:1, reads as a problem), `.bad`, `.idle` white with `--ink-3` text (about 5.2:1, "nothing to check yet", used by `check.nothing`). Recommend `.idle` for «تمام. فريقنا هيحط اللمعة»: neutral, neither a pass nor a problem. Drop the ✓ glyph (a tick means "ready", which is the lie we are removing). Not `.ok`, not `.warn`. On phones the chip is already white, 44 px (`styles.css:1676, 1803`), so the look does not change; the longer text takes two lines (`white-space: nowrap` on the stage chip: set `normal` for this text, or keep it short; flag to the editor chat).
- Proof head: `.pf-box.pf-pass` (`proof.css:15,22`, #0d5e33 on #e8f6ee, about 7:1) with `.pf-head`; the words «الفحص تمام» are true there. But the line under it is `proof.st.passText` («الفحص التلقائي ما لقاش…») which is true too; the only wrong text was the head. Keep `.pf-pass`. If the designer wants a word that the gloss is not placed yet, add the existing `.pf-box.pf-review` (blue info box, #23427e on #eef4ff, about 9:1, `role="note"`) under it. No new tone.
- Cart proof line: `.proof-line-st.ok` (green `--ok`, 15px/800, `cart.html:102-103`) for the check text. A team item: use the neutral reading, i.e. no tone class (default text colour) or `.proof-line-st.ok` as today for a passed check; keep ✓ out for the same reason. Flag: `.proof-line-st.warn` is #b45309 (a hard-coded colour, not `--warn`).

## Q3. Black card messages
- Locked background toast: `.toast` (ink background, white 14px, `styles.css:152`) with `.toast-action` for «غيّر الورق» (`#ffd27a` on ink, about 12:1, underlined, `:153`). On a gloss page phone the toast is full width and the action is 44 px (`styles.css:2584-2587`, `body.editor-page.gloss-page`). On desktop it is `min-height: 32px`: below 44, flag; extend the same rule to all widths for this page (NEED 1 below). Not `.toast.error`: it is information.
- Dark transparent logo on black: the gloss checks' warning style is the check list: `.check-list li.warn` (#7a4a00 on #fff8eb, about 7:1, `styles.css:536`) in the sheet, and the inline warning is `.gm-msg` under `.gloss-meter.warn` (#6b4a00). Use `li.warn` (it is a check-list line like `check.inkOnColour`, the same family: `check.black.logo` goes there). The red dashed outline on the canvas is the existing check outline, not new. Never `li.error` (it is a warning, not a stop).

## Q4. Small editor messages
- Toast after both to front: `.toast` + `.toast-action` «تراجع» (same as `gloss.changed`, `editor.js:5003`). Full width and 44 px target on phones already.
- Dialog field error line: `.ask-form-msg` (`styles.css:2333`: `--bad` red, margin 4px 0 0), in `dialog.ask-form` under the textarea (the live element is `#shop-edit-msg`). `--bad` #c62828 on white is about 5.6:1. Add the words, never colour alone: yes, it is text.
- Note counter «٣ من ٥٠٠»: nothing existing is a counter. Use the muted help style `.gloss-help` (13px, `--ink-2`, `styles.css:2533`) or `.muted.small`, aligned to the end, under the textarea; at the limit the same line switches to `.ask-form-msg` colour with the words «وصلت للحد الأقصى». Digits Arabic in Arabic pages. This is "a counter line" using existing type, not a new component; flag as the one item the design system lacks by name.
- Help line `gloss.team.help` and `helpSides`: `.gloss-help` / `.gloss-sub` (13px, `--ink-2`, about 7.9:1).

## Q5. Back to her: cart line and undo toast
- Cart line: plain text again (Q1), no part.
- Undo toast in the editor: as Q4. In the cart the undo toast is the cart's own `.toast-undo` (`cart.html:144-146`): `white-space: nowrap`, button white 800 underlined with padding 6px and margin -6px: the tap target is about 30 px (below 44) and a long sentence (`gloss.team.resetSide`) with `nowrap` would run past 360 px. NEED 2: allow wrapping and 44 px on the cart's undo, or keep the sentence off the cart toast (the reset happens in the editor, where the toast is already full width). Recommend the second: draw the toast only in the editor.

## Q6. The team's card (dashboard, Review)
- Edit button off with its reason: the dashboard's disabled button is `.btn:disabled` (opacity .5, `styles.css:102`) with a `.muted.small` reason beside it (the pattern `admin.js:1711`, same as «وافق على الطباعة»). The reason text must be outside the dimmed button (the same defect as the chip in the last check). 44 px: `.na-savebar .btn`/review buttons are 44.
- Her words on the card: a `.rv-box` section (`review.css:91`: white, 1px `--line`, radius, padding 12/14) with its `h3` (15px) = «اللي العميل عايز يتغيّر»; her words as plain text with `dir="auto"` and `overflow-wrap: anywhere` (`review.css:151`). Same as the existing note box; not the amber `.rv-hint`.
- Fee reminder line (round 2): `.rv-hint` (`review.css:114`: #fff8ec bg, #8a5300 text, radius 8, about 5.6:1) or `.na-note.warn`; use `.rv-hint`, it is Review's own notice. Information, not an error: not `.rv-reason.rv-r-preflight`.
- Reason chips: `.rv-reason` (12px/600, #8a5300 on #fff4e5 about 5.2:1). The pill «مستنية الدفع»: existing `.pill`/`dpay.pill.waiting`.

## What the design system lacks (and the stand-in)
1. A counter «n of max»: use `.gloss-help` text (Q4).
2. A neutral chip with a message beyond "nothing yet": use `.idle` (Q2).
3. The toast action is 32 px on desktop (NEED 1).

## CSS the build may need (at most two)
```css
/* NEED 1: the toast's action is 44 px for the gloss and black messages on every width (styles.css:2587 is phone only) */
body.editor-page.gloss-page .toast-action { min-height: 44px; min-width: 44px; }
/* NEED 2 (only if the reset toast shows in the cart): wrap, and a 44 px undo */
.toast-undo { white-space: normal; } .toast-undo button { min-height: 44px; }
```

## Easy mistakes
- A green tick or `.ok` chip on a team item before her proof.
- Red (`.bad`, `.toast.error`, `li.error`) for the black-card and counter messages: all are information or warnings.
- A violet tag for the team line in the cart (violet is the editor's gloss mark only).
- Putting the reason of a disabled button inside the dimmed button or chip (about 2:1).
