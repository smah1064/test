# Lot B (`fb-`): quantity, the finishes list, the checks. Notes

Issue #340, finishes on letterheads and folders. Frames f01, f08, f22 to f30, f43, f54 (13). Written by the UI
designer of Lot B, 5 Dec 2026, for the UI/UX chief of staff. Pictures for approval only: nothing here is code for
the site.

## The one command

The local, read-only copy of the shop must be running first (never the live site), from `/home/user/test`:

```
PREVIEW_LOCK=off PORT=4701 DATA_DIR=<a new folder of your own outside the repository> ADMIN_PASSWORD=<your own made-up word> node server.js
```

Then, from `/home/user/test`:

```
NODE_PATH=/opt/node-tools/node_modules node docs/uiux/work/2026-12-05-finishes-letterheads-folders/mock/fb-shoot.js
```

It shoots the 13 frames (35 pictures) and builds the 8 sheets (43 files in `img/`), checks every shot by script and
ends with exit code 1 on any fault. Last run: 43 pictures, no fault. A few frames only: add their ids
(`... fb-shoot.js f22 f23`); the sheets only: `... fb-shoot.js sheets`.

## Files (all in `mock/`, all mine)

| File | What it is |
|---|---|
| `fb-shoot.js` | The one command: opens each frame, checks, writes the pictures, builds the sheets |
| `fb-frames.js` | The 13 frames, each as the steps that put its state on today's real editor |
| `fb-editor.js` | Opens today's editor from the local copy and loads the mock's parts over it |
| `fb-stage.js` | What the lot puts over the page (`window.FB`): the painted sample designs, the row in the product sheet, the list sheet, the meter's rows, the check lines and legend, the dialogs' and toasts' words, the checks by script |
| `fb-catalog.js` | The sample packs (1,000 and more) and the folder's black card, added to the catalogue inside the shoot's browser only |
| `fb-words-late.js` | A guard: reads the spec's tables for any word `finish-words.js` does not have yet (none today) |
| `fb.css` | Layout glue only (no new colour, size or part) |
| `fb-sheets.js`, `fb-sheet.html` | The sheets: several states side by side, each with a caption |

Shared files are linked, never edited: `finish.css`, `finish-draw.js`, `finish-data.js`, `finish-words.js`,
`finish-art.js`, `finish-parts.js`, and Lot A's `fa-fonts.css` (for the sheets' font).

## What is today's, what is the mock's

- **Today's own code, untouched:** the page and its CSS and fonts, the top bar, the tools, the design area and its
  guides, the product sheet (paper swatches, pack chips, quantity table, all drawn by the editor from the
  catalogue), the check sheet and its two legend lines, the docked panel, the dialog of `POD.ask`, the toast of
  `POD.toast`, the "please check" dialog, the buy bar, the selection outline, its handles and the element bar.
- **The mock's:** the two sample designs painted on the real canvas after each render (Lot A's `finish-art.js`
  and `finish-draw.js`); the no-finish bands; the stop outline and the "marked" outline; the pill's two halves and
  the chip; the row «التشطيبات» in the product sheet; the meter's rows; the check lines and legend entries; the
  list sheet; the finish row in `#el-strip`; the words handed to the dialogs and toasts; the total in the buy bar
  where finishes are in it.
- **Words:** only `finish-words.js` (the spec's tables) and, for the site's own keys, the page's own dictionary.
  No sentence is typed in a screen. The captions on the sheets are the sheets' own text (mine, both languages).
- **Numbers:** `finish-data.js` (samples), or counted from the drawing (the meter's percentages, the gap between
  two finishes). Every sheet ends with the sample note; none is drawn inside a screen (ruling 12).

## What I drew

| Frame | Files in `img/` | What it shows |
|---|---|---|
| f01 | `f01-ar-360.png`, `f01-ar-360-2-end.png`, `f01-ar-360-3-whole.png`; sheet `fb-f01-ar-360.png` | Letterhead, product sheet, 1,000 sheets: four information rows, the help line, the button, «بينتج مخصوص ليك.» |
| f08 | `f08-ar-360.png` | The list sheet: the pack, four rows (mark, name, parts, price, bin), the total; «فويل بارز ذهبي» tapped, its part marked on the design |
| f22 | `f22-ar-360.png`, `-2-end`, `-3-whole` | 500 sheets: the same rows with «من ١٬٠٠٠», the reason, the full-width button |
| f23 | `f23-ar-360.png` | The pill's greyed half tapped: the dialog |
| f24 | `f24-ar-360.png`, `f24-ar-360-2-rows.png` | After «خلّيها ١٬٠٠٠ ورقة»: the toast with «تراجع», the pill's half live; and the same with the sheet open (the rows live, the toast just above the sheet) |
| S3 | `fb-s3-ar-360.png` | Strip of f22 + f23 + f24 |
| f25 | `f25-en-1366.png`, `f25-en-1366-2-row.png` | Folder, 250, docked panel: the black swatch greyed, the rows with "From 1,000", the reason, the button, the greyed Finishes chip |
| f26 | `f26-ar-360.png` | Picking 500 with four finishes placed: the dialog |
| f27 | `f27-ar-360.png`, `-2-end`, `-3-design`, `-4-kept`, `-5-whole` | After it: toast, the rows say "kept", the design without finishes; back at 1,000: the notice with its two buttons, stacked |
| S4 | `fb-s4-ar-360.png` | Strip of f26 + f27 |
| f28 | `f28-ar-360.png`, `-2-list`, `-3-legend`, `-4-whole`; sheet `fb-f28-ar-360.png` | The check sheet: four meter rows with their marks, a stop (edge), a warning (9 pt in hot foil), two finishes too close, the legend |
| f29 | `f29-ar-360-1-stop.png`, `-2-waiting`, `-2b-waiting-line`, `-3-ask`; sheet `f29-ar-360.png` | A stop at add to cart; a part waiting for its finish (as the spec has it, and one proposal); warnings only |
| f30 | `f30-ar-360-1-kraft.png`, `f30-ar-360-2-limit.png`; sheet `f30-ar-360.png` | A finish greyed by kraft with its tag, the reason and «غيّر الورق»; the limit reached |
| f43 | `f43-en-1366-1-fold.png`, `f43-en-1366-2-paper.png`; sheet `f43-en-1366.png` | Journey E: a border across the spine in the stop outline with its check; the paper question |
| f54 | `f54-ar-360-1-min.png`, `-2-ink`, `-3-off`, `-4-offline`, `-5-failed`; sheet `f54-ar-360.png` | The server's refusals in today's red toast; no connection on save |

Checked by script on every shot: no sideways scroll; no name, price or tag cut; the new controls at least 44 px;
the mock's text at least 12 px; contrast of the mock's text (4.5 : 1, or 3 : 1 for large bold) against the first
solid background behind it; the page's direction and language; no missing word; no console error. Then I looked at
every picture myself.

## What changed underneath after the merge of 5 Dec (23:45 Cairo)

I restarted the local copy on the merged code and re-shot everything. For these two products the catalogue is the
same, byte for byte (letterhead and folders in `/api/products`), and the editor's page and CSS that my frames
stand on did not change. One thing shows in the pictures: the guarantee line in the buy bar now reads «… بتتعمل
تاني …» (it read «… نعملهالك تاني …» before). Nothing else looks different. The old server was already gone
when I came back (no process on port 4701), so there was nothing to stop.

## What I could not draw well, and why

1. **The row «التشطيبات» does not fit one screen of the product sheet on a phone.** The sheet's scroll area is
   281 px high at 360 × 780; the row is about 330 px (label, four rows of 52 px, the help line, the button, one
   more line). So f01, f22 and f27 are each a phone shot, a second shot one scroll down, and one picture of that
   part of the sheet in one piece (marked "a picture, not a screen"). The button `finish.go` is below the fold
   when the row's label is at the top.
2. **f29, the part waiting for its finish.** The spec says the finish row opens at once and `finish.pickOne` is
   in the note slot. On a phone with the row open, the note lies over the head of the design (shot 2a), and Lot A
   drew f04 with the note stepped aside while the row is open. I drew 2a as the spec has it and, beside it, 2b
   (not in the spec): the same sentence as the one line under the cards, the note slot empty. For the UX designer
   to choose.
3. **A finish-only part that waits has nothing to show but the outline.** It has no print and no finish yet, so
   the picture is the red dashed box alone (with the selection's handles). If it should show something (a pale
   fill, for one), that is a new look to ask the design-system specialist for.
4. **Small parts under the selection's handles.** At fit size on a phone with the finish row open (f29, f30) the
   design is 85 to 160 px wide and today's handles cover a small part whole. This is Lot A's question 13
   (ruling 23); nothing new from me.
5. **Today's floating copy / delete bar** sits right under a selected part. In f29 (shots 1, 2a, 2b) and f30
   (shot 2) it would cover the part the shot is about, so I left it out of those four shots (it is in f30 shot 1).
   Where it goes when the part is at the foot of the sheet is today's rule, not drawn here.
6. **f43, the panel's pinned meter.** With the panel scrolled to the check section, today's pinned meter
   (`.gloss-meter.in-panel`, sticky) has the panel's content passing under and above it, so a strip of the
   Print | Finishes chips shows above the card. That is how the #306 meter behaves today; I did not change it.

## Where I differ from the spec or the check

1. **f54, "offline on save".** The spec names `msg.requestFailed`. Today's page says `msg.network` when there is
   no connection («مفيش اتصال بالإنترنت. اتأكد من الاتصال وحاول تاني.», `public/js/editor.js` 3953);
   `msg.requestFailed` is today's sentence when the server fails with a status. I drew both (shots 4 and 5), each
   in today's own words. The spec's line 241 should name `msg.network`.
2. **`finish.kept` at 1,000 and more: the notice comes first, above the rows** (the spec says "the live rows,
   plus a notice", without an order). It is the one decision in the row, and under the rows it would be below
   the fold on a phone.
3. **`finish.sum`** («التشطيبات (٤): +٣٬٤٠٠ ج.م.») under the rows in use (seen behind the dialog in f26 and in
   f43's panel) has no shared part. I set it as one line at the row's end, in the price's own size and weight,
   with a hairline above (`.fb-sum` in `fb.css`). See "Asked of Lot A".
4. **The check sheet's order on a phone.** The spec and the check say: the meter's rows, the list, the legend
   ("the approved order"). I drew that. Today's code does not do it on a phone: see "Found in today's code", 1.
5. **f24 has no `finish.printNote`.** The spec shows that note right after the product sheet closes; in f24 the
   sheet was never open (she came from the pill's dialog), and with the note the two-line card covered the
   letterhead's head. Lot A's f02 owns the note.
6. **f29 shot 1: the selected part's element bar and finish row are shown** (the band, «لمعة مسطّحة» chosen,
   all four "in use"), because the spec says the first red part is selected. The bar is today's own for a shape
   (its «اللون» tool included); what the bar offers on the Finishes layer is Lot A's frame f04, not mine.
7. **f30, the limit.** In the biggest case all four finishes are in use, so no finish card is greyed by the
   limit: the picture shows the level where it bites, raised foil's colours (gold and silver in use and free,
   the other three greyed, `finish.max.few` under them). The spec gives no tag for a card greyed by the limit;
   if one is wanted it needs a word.
8. **Names of parts in the check lines** are cut as today's layers list cuts a long text (27 characters, then
   "…"), in the language's quotes: «١٢ شارع النهضة، القاهرة · 0…». The border of Journey E has no shape of its
   own in today's shapes list (there is no outline rectangle), so its check line names it with today's fall-back
   word, “Shape”.

## For the UX designer (wording and states; nothing changed by me)

1. `finish.paperAsk.body` is written for a list. In Journey E the list has one finish, and the sentence then
   reads “Raised foil, gold don't work with Glossy white. They leave your design if you change.” (f43 shot 2);
   the Arabic has the same plural («هيتشالوا»). It needs a one-finish form, or a wording that fits both.
2. `finish.less.body.*` says «بـ ٥٠٠ نسخة» ("copies", from `qty.copies.*`) in a sentence that says «ورقة»
   ("sheets") twice (f26). Drawn as written.
3. The part waiting for its finish: 2a or 2b above; and what a waiting part looks like (point 3 above).
4. The toast after going to 1,000 (f24) sits at today's ordinary place, over the buy bar, so the new total
   (EGP 1,500) is hidden while the toast shows. With the product sheet open it sits just above the sheet (as
   built for #306) and the total stays in view.
5. `finish.layerName` on the folder reads “Outside finishes” (f25); correct by the rule, a little odd to read.

## Found in today's code (for the main chat or the «editor» chat, through the chief of staff)

1. **The check sheet on a phone shows the legend before the list**, not the approved order. The rule for the
   order (`#sec-check.gloss-order { display: flex }`, `public/css/styles.css` 2613) loses to
   `body.sheet-check #sec-check { display: block }` (styles.css 1778, inside the phone's media query): one id,
   one class and one element against one id and one class. My frames add `body.sheet-check
   #sec-check.gloss-order { display: flex; }` (in `fb.css`, with this note).
2. **The quantity table with six packs** is wider than its box at 360 (378 px in 332): today's `.qty-grid-wrap`
   scrolls sideways inside the sheet, and the sixth column is cut at the edge (seen when the sheet is unrolled).
   With the packs of 1,000 and more the letterhead has six packs.
3. **The buttons of the "please check" dialog are 40 px high** on a phone (f29 shot 3). Today's own; the
   standard is 44.
4. **The folder's lamination has no price for the packs of 1,000 and 2,000** (its prices are per pack, up to
   250). In f43 shot 2 the chips read “Matte lamination” with no amount. A sample is needed with the packs.
5. **The label over the pack chips** is today's «المقاس» / "Size" on both products, although they are
   quantities.

## Asked of Lot A

1. **`finish.sum` as a shared part** (the line under the rows in use), so every lot sets it the same way.
2. **The meter's row as a shared part** (mark + `finish.meter` + tag + bar with two ticks). I wrote the markup in
   `fb-stage.js` (`FB.meter`) from today's own classes; Lot A's f11 writes its own.
3. **The list sheet as a shared part** (`FINISH_PARTS.list`): the pack line, the rows, the total. Mine follows
   the rows of `fa-00-parts.html` part 7.
4. **A `border` part in `FINISH_ART.folder`** for Journey E (the data's `white` case names it, the drawing does
   not have it). I draw it as an extra frame (232 × 48 mm, 1.6 mm thick) in `fb-frames.js`; it is not counted in
   the meter, so f43's worst row is raised foil (2% of the front), which stays the worst with the border counted
   (about 1%).
5. **The "marked" outline** round a finish's parts when its row is tapped in the list (f08): I used the
   selection's own line (1.5 px, the editor's `#ca3d1a`) with no handles. If Lot A draws it another way in f11,
   one of us should follow the other.
6. **The sample address** in `finish-data.js` has « · » beside digits («القاهرة · 0100 …»). It is the
   customer's own text on the design, and the digits are Western, but it shows inside our check lines (f28,
   f29). If that is to be avoided, the data needs «،» or a line break there.

## Samples of mine (said on the sheets, to be replaced by the printer's or workshop's numbers)

- The gap between two different finishes: 5 mm (`mixGapMm`). The address and the band are 4 mm apart, counted.
- The good text size for hot foil: 10 pt (`textWarnPt`); the address is 9 pt.
- The most finishes in one design: 5 (`maxPasses`), for f30.
- The meter's 30% and 50% are Lot A's (`finish-data.js`); the percentages are counted from the drawing (flat
  gloss 3.4%, the other three under 1%, shown as 1% as today's meter shows a sliver).

## What I did not check

- **Context7** (its server fails here: proxy 403). I read the vendored code instead: `public/js/editor.js`,
  `public/js/common.js`, `public/css/styles.css`, `public/editor.html`. Not checked against current
  documentation: Playwright's `page.route` / `route.fetch`, `bypassCSP`, `reducedMotion`, and fabric's
  `drawControls` and default origin (all used as the installed versions behave).
- **Browsers:** Chromium only. No Safari, no Firefox, no real phone.
- **Dark mode:** the editor has none; not drawn.
- **Keyboard and screen reader:** the roles and names are in the markup (`role="status"`, `aria-disabled`,
  `aria-pressed`, the bin's name), but nothing was run through a screen reader, and focus order was not tested.
- **English twins** of the Arabic frames, and Arabic twins of f25 and f43: the spec lists none, so none were
  shot. The scripts take a language, so they are one line each if wanted.
- **360 × 640:** not shot (Lot A's f04 carries the one crop the spec asks for at that size).
- **The other lots' frames:** I did not compare my pictures with theirs, apart from Lot A's parts sheet and
  f15.

## After Lot A's answers (one re-run, 5 Dec)

- **The address in the check lines** now reads with «،» and no « · »: «١٢ شارع النهضة، القاهرة، 01…» in f28 (both yellow lines) and in f29's ask; point 8 above and point 6 of "Asked of Lot A" are answered. Same command, 43 pictures, no fault; numbers unchanged (gap 4 mm, flat gloss 3.4%).
- **The shared parts** (`FINISH_PARTS.sum`, `.meterRow`, `.list`, `FINISH_ART.folder({ border: true })`) exist now; this round my frames still use my own copies and f43 still draws its own border frame (same place and size as Lot A's default on the front panel; shot 1 moves it onto the fold on purpose), so nothing looks different there. Moving to the shared ones is a later, small change once the design-system look is decided.
