# Lot A (`fa-`), #340 finishes: notes after step 2

Step 1 was the shared look, the parts sheet and the two key frames (f14, f15). Step 2 adds the frames on today's real
editor: **f02 to f07, f09 to f13 and f16**, the corner button, the `still()` fixes, the words of spec section 15, and
what Lot B asked. Nothing outside this folder was edited; nothing was committed, pushed or posted. My local server is
stopped (by its own process number).

## Shoot everything again (one command)

```
FA_SHOP=http://localhost:<port> NODE_PATH=/opt/node-tools/node_modules node docs/uiux/work/2026-12-05-finishes-letterheads-folders/mock/fa-shoot.js
```

- Run from the repo root. An optional word filters by picture name (`… fa-shoot.js f07`).
- The parts sheet and f14 open straight from `mock/` (no server). **Every other frame is taken on today's real editor**
  and needs a local copy of the shop, started as `lots-brief.md` says (your own scratch `DATA_DIR`, port and admin word;
  I used `RAISED_GLOSS=on PREVIEW_LOCK=off`). Pass it with `FA_SHOP` (default `http://localhost:4677`). Stop it by its own
  process number only. Without the shop the script says so and keeps the earlier pictures.
- Every picture is checked while it is shot: no console error, nothing wider than the screen, no name, price or tag cut
  in a card, targets at least 44 px, direction right for the language, the CSS tokens equal to the script's values. The
  script also prints the sheet's size on screen, each finished part's size tier, the finish row's height and the corner
  card's size. Last full run (6 Dec, after the merge of 5 Dec 23:45): **229 checks, all passed.**
- After a change to the spec's words: `node docs/uiux/work/2026-12-05-finishes-letterheads-folders/mock/fa-words-build.js`.
  Run again after section 15 and after the merge: 257 keys, no difference between the two runs.

## What I drew in step 2 (all on today's real editor, a local copy; `mock/fa-editor.js` + `mock/fa-editor-page.js`)

| Frame | Pictures in `img/` | What it shows |
|---|---|---|
| Strip S1 | `s1-ar-360.png` (the strip); `f02-ar-360.png`, `f03-ar-360.png`, `f16-ar-360.png`, `f16-ar-360-fx.png`, `f16-ar-360-fxoff.png` | f02 Print layer with the pill and `finish.printNote`; f03 Finishes layer with nothing used (ghost, edge band and its label, `finish.empty`, no chip, no meter); f16 Print layer with four finishes; its two crops for question 12: the text-style row with «تدرّج ذهبي (طباعة)», and the same row greyed with `finish.fxOff` for a word in foil |
| Strip S2 | `s2-ar-360.png`; `f04-ar-360.png`, `f05-ar-360.png`, `f06-ar-360.png`, `f04-ar-360-640.png` | f04 the logo chosen, five cards three by two; f05 raised foil's five colours in the cards' place with `foil.pick`; f06 gold applied (toast with «تراجع», total 2,600, the chip, `finish.logoFoil`); the 360 × 640 crop marked "needs the room rule changed" |
| f07 | `f07-ar-360-pair.png` (fit beside 300%); `f07-ar-360.png`, `f07-ar-360-300.png` | Four finishes placed: the chip «٤ تشطيبات، +٣٬٤٠٠ ج.م.», the one worst meter row; the same letterhead at 300% beside it (ruling 19) |
| f07, question 13 | `f07-ar-360-q13.png` ((a) beside (b)); `f07-ar-360-a.png`, `f07-ar-360-b.png` | The company name chosen, the finish row open. (a) fit size with `finish.zoomHint`; (b) the design close on the name, with the corner picture and «شوف القطعة كلها» |
| f09 | `f09-en-360-pair.png`, `f09-en-360-q13.png`; `f09-en-360.png`, `-300.png`, `-a.png`, `-b.png` | English twin of f07, by script |
| f10 | `f10-en-360.png` (the pair); `f10-en-360-1.png`, `f10-en-360-2.png` | English twin of f04 + f05 with foils in use: the cards say "In use"; hot foil's six colours, silver just applied, a tick on gold, `foil.tickNote` |
| f11 | `f11-ar-1366.png`; `f11-ar-1366-rows.png`, `f11-ar-1366-check.png` (the panel scrolled) | The computer: the cards in two columns with raised foil's colours open under them in the dock; in the panel the worst meter row sticky at the top, the switch, the list with prices; scrolled: the four information rows «في تصميمك: …» with `finish.sum`; the check section with all four meter rows and the legend |
| f12 | `f12-en-1366.png`, `-rows.png`, `-check.png` | English twin of f11, by script |
| f13 | `f13-ar-360.png` (the pair); `f13-ar-360-a.png`, `f13-ar-360-b.png` | (a) a photo chosen: the whole grid greyed (dashed) with `finish.photo`; (b) today's layers list with the finish-only line tagged «تشطيب بس» and a small part (the address) picked from it |
| f15 (again) | `f15-<lang>-360.png`, `-colour.png`, `-grey.png`, `-key-colour.png`, `-key-grey.png`, `f15-editor-<lang>-360.png`, `-360-300.png` | The key at phone scale. Its two editor pictures are now frame f07 without the meter, so the corner picture is honest (see "After the second look") |
| Parts, key (again) | `fa-00-parts-<lang>-360.png`, `f14-*.png` | Re-shot with the new words, the 56 px greyed cards, the row in use, the 12 px tile tag |

Not drawn: nothing of my list is missing. Dark mode: the editor has none.

**What is today's and what is the mock's, in these frames.** Today's, untouched: the page, the top bar, tools, design
area, canvas, the pill's element and CSS, the note's slot, the edge band and its «حافة» label, the element bar, the
strip's box, the layers list, the toast, the check chip, undo and preview buttons, the buy bar, the zoom, the corner
card's box, the docked panel and its sections. The mock's, in page memory only: the letterhead allowed on the gloss
layer; the pill's second word; the design (real, unseen objects, one per part, so selection, the element bar and the
layers list are the editor's own; the look is painted over them by `FINISH_DRAW.paint()`); the finish row's content
(`FINISH_PARTS`); the chip; the meter's row; the numbers (1,000 sheets, sample prices); the room the sheet keeps; the
1,000 / 2,000 / 5,000 pack chips on the computer (samples); the photo in f13 (a sample added for that frame only).

## What looks different underneath after the merge of 5 Dec, 23:45 Cairo

Nothing in my frames. I restarted my local copy on the merged code and shot everything again: f04 and f13 give the
same sizes as before the merge, and the words file is the same. In the code: `gloss-rules.js` now has an empty
`PRODUCTS` (business and folded cards are test products), which my frames do not depend on: they put their own
letterhead entry in page memory. «خلّي فريقنا يحطها» and the black business card are not on any page I draw.

## After the second look (ds-check-customer 7.7): what I did with the five leftovers

1. **The corner button on a phone** (`finish.css` section 12, inside `max-width: 900px`): `.overview { gap: 4px }`,
   `.overview-all { min-height: 44px; padding: 0 8px; font-size: 12px; font-weight: 700; white-space: nowrap }`, the
   site's focus ring. The picture is at most 80 px. Measured: card 127 × 138 px in Arabic, 137 × 138 in English; button
   117 × 44 and 127 × 44; one line; same place. **The corner picture shows the sheet with its design** (the design is
   now painted on whatever canvas the editor renders, so its own small picture gets it too). The chosen part and its
   mark stand 8 px clear of the card (f07 (b)); at 300% the sheet's head and its label sit under the card (f07, f15).
2. `fa.css` 34: the tile tag is 12 px. f14 re-shot.
3. `still()`: see "For Lot D" below.
4. `display: contents`: see "For the build file".
5. The "change paper" link: see "For the build file".

## For Lot D: `still()` changed after the second look (7.7.5 point 3). Shoot f17 to f20 and f42 again once.

Only `mock/finish-draw.js` changed, only inside `still()` (the preview's look) and its two settings; `paint()` (the
editor's look) is untouched, so no editor, cart, proof or dashboard picture changes.

1. **Clear gloss on the black card** (flat gloss and 3D raised gloss): the shape now carries a faint sheen all over,
   `SHINE.sheenDark = rgba(255,255,255,.10)` (1.3 : 1 on the card), drawn under the band. Before, a flat gloss part the
   band did not cross was not drawn at all. The band is as it was (flat .40, raised .70 on black).
2. **A foil on kraft** (raised and hot, every colour): the shape keeps the editor's outline in the preview too, 1.5 px
   `#4a5160` (`--ink-2`), set by `PAPERS.kraft.previewLine`. White, cream and the black card are unchanged.

Not changed, for the reviewer to see on f42: on the light papers a **flat** gloss part away from the band still shows
nothing in Realistic. `still()` stays "not approved yet" (ruling 20).

## What Lot B asked of Lot A (notes-fb.md), and what I did

| # | Asked | Done |
|---|---|---|
| 1 | `finish.sum` as a shared part | **Added**: `FINISH_PARTS.sum({ lang, count, price })`, class `.finish-sum` (`finish.css` section 14, Lot B's own values from `.fb-sum`: hairline above, 14 px / 700, at the line's end). Additive: nothing the lots link changes. f11 / f12 use it |
| 2 | The meter's row as a shared part | **Added**: `FINISH_PARTS.meterRow({ lang, finish, pass, pct, side, warnPct, stopPct, level })`, today's `.gm-row` / `.gm-track` classes, Lot B's markup and its rule that a finish in use under 1% reads 1% (mine read «٠٪» before). Its text wrapper has its own class `.gm-named`, so no other lot's meter moves. All my frames use it |
| 3 | The list as a shared part | **Added**: `FINISH_PARTS.list({ lang, pack: { words, price }, rows: [{ pass, parts, price }], active, total, extra })`: the pack's line, the rows with the bin, the total. The title and the box round it stay the caller's. f11 / f12 use it. Lots B and C keep their own copies of the same markup (`fb-stage.js`, `fc-parts.js`): same classes, so the pictures agree; **for the design-system specialist's consistency look**: move them to the shared part at their next shoot |
| 4 | A `border` part in `FINISH_ART.folder` | **Added, only when asked for**: `FINISH_ART.folder({ …, border: true })` adds a finish-only frame `border` on the front (196 × 48 mm, 1.6 mm thick, 12 mm in from the fold: Lot B's second position); `border: { x, y, w, h, t }` places it elsewhere (across the fold for the red state). It is then counted in the coverage like any part. Not added to `FINISH_DATA.folder.parts` (lots index that list), so no existing picture changes |
| 5 | The "marked" outline when a row of the list is tapped | **I follow Lot B** (the selection's own line, 1.5 px `#ca3d1a`, no handles). f11 does not show a tapped row: its logo is *chosen* (the editor's own selection, with handles), so I took out the highlight I had put on the chosen part's row. A highlighted row now means one thing: tapped |
| 6 | The sample address with « · » | **Changed** in `finish-data.js`: «١٢ شارع النهضة، القاهرة، 0100 000 0000، rawafed.example» and the folder's the same way (English: commas). **Must re-shoot: Lot B's f28 and f29** (the check lines name the address). Every other picture only draws the address as 9 to 11 pt text on the design (a few pixels differ): it changes by itself at each lot's next shoot, no shoot needed for it alone. Mine are re-shot |

`notes-fc.md`, `notes-fd.md` and `notes-da.md` were not in the folder when I finished: nothing read from them.

## For the other lots: what changed in the shared files in step 2

- `finish-words.js`: generated again (257 keys). New or changed: `black.tag`, `finish.tag.paper.*`, `finish.inDesign`,
  `finish.zoomHint`, `bar.wholeItem`.
- `FINISH_PARTS.opts({ off })`: a card greyed **by the paper** is `off: { raisedfoil: { paper: 'kraft' } }`, and «عادي» on
  the black card `off: { plain: { paper: 'black' } }`; the part takes the paper's one-line tag itself
  (`FINISH_PARTS.paperTag(paperId, lang)`). A plain string still works. These cards are 56 px high again.
- `FINISH_PARTS.rows({ used })`: `used: { raisedgloss: { price: 900, parts: 2 }, raisedfoil: { price: 2200, colours:
  ['gold', 'silver'] } }` gives «في تصميمك: جزئين» / «في تصميمك: ذهبي، فضي» with the price at the line's end.
- New, additive: `FINISH_PARTS.sum`, `.meterRow`, `.list`; `FINISH_ART.folder({ border })`.
- `finish.css`: section 12 (the corner button on phones), 13 (`.fx-chip[aria-disabled="true"]`: the greyed text-style
  chip, dashed, and the reason line under a strip), 14 (`.finish-sum`, `.gm-named`).
- `finish-data.js`: the two sample addresses (above).
- `finish-draw.js`: `still()` only (above).

## Where I differ from the spec or the check, and what the pictures found

1. **Question 13, the numbers.** With the finish row open the letterhead at fit size is 94 to 115 px wide (0.45 to 0.55
   px per mm), not 235: the company name is **4 px** high in (a), not 10. To bring it to 28 px, (b) needs 3.2 px per mm,
   which the editor calls about **600%** of that fit (measured 605% in Arabic). The spec's "280%" is right counted from
   the fit without the row (1.12 px per mm). For the UX designer: say which fit the percent is counted from, or give
   the rule as "the part's shorter side reaches 28 px".
2. **(b) in English:** the name is 137 mm long, so the rule "its longer side at most the screen less 48 px" stops the
   zoom at 2.77 px per mm: the name is 20.5 px high (full look, no mark). In Arabic it reaches 28.5 px with its mark.
3. **The strip is not the same height in f04 and f05.** The cards are 171 px (the check says about 158), the colours 197
   px: the back link and title replace the title, and the line `foil.pick` adds 26 px. The sheet steps from 115 × 162
   to 98 × 138 px when she taps a foil. To hold it still the cards' state would keep a line's room too (design-system
   specialist's or UX designer's call). In English with `finish.zoomHint` or `foil.tickNote` (two lines) it is 216 px.
4. **At 360 × 640** (the marked crop): with today's rule the sheet is 36 × 51 px. With the pill's room above only, it
   is 88 × 124 px, **and its foot sits under the undo, more-products and preview buttons**, which float over the foot of
   the design area. Kept clear of them it would be about 42 × 60 px. So the room rule alone does not rescue that
   screen; the buttons would have to step aside with the meter. For the «editor» chat through the chief of staff.
5. **`finish.empty` takes three lines at 360** (79 px) where the editor keeps 64 px for the note: f03 keeps 204 px above
   the sheet and 140 under it (my numbers), or the note covers the «حافة» label.
6. **The «حافة» label lands on the print-area label** («منطقة الطباعة، ٢١ × ٢٩٫٧ سم») for the seconds it shows (f03): the
   letterhead's print area is the whole sheet. Today's code; for the «editor» chat.
7. **Today's DPI badge covers the end of the print-area label** when the logo at the sheet's corner is chosen (f04 to
   f06, f11). Today's code.
8. **While the finish row is open** the note and the meter are off the design area (the check's sums), and today's
   floating bar beside the chosen part is left out: at this size it would cover the sheet.
9. **f06:** the chosen gold has the card's ring, no tick (a tick means "in use elsewhere", spec 4.3). The chip and the
   meter are kept on the Print layer (f16).
10. **f11 / f12:** the switch's label reads "Sheet finishes" with a capital (the words give "sheet finishes"; a label
    starts with a capital in English: a build note). The sticky meter let the panel's text show through the panel's
    top padding above it; the mock puts a white band there (a build note).
11. **A finish that covers under 1%** read «على ٠٪» in my first pictures; now 1%, as Lot B (shared `meterRow`). The spec
    says nothing for it: for the UX designer to confirm.
12. **New variants I drew without a ruling**, both in `finish.css` and both small: the greyed text-style chip
    (`.fx-chip[aria-disabled="true"]`, the same dashed look as a greyed finish card) and the corner button's phone
    size (the design-system specialist's own values, 7.7.6). The first is for the design-system specialist to pass.

## For the build file

- **The radio group has its own box** (ds-check-customer 7.7.4). The mock keeps `display: contents` on `.finish-group`;
  the build uses these three rules instead, and the page looks the same:
  ```css
  .finish-opts > .finish-group { display: grid; grid-template-columns: inherit; gap: inherit; grid-column: 1 / -1; grid-row: 1; min-width: 0; }
  .finish-opts > .finish-group > :first-child { grid-column-start: 2; }   /* the first cell is the delete card's */
  .finish-opts > .finish-opt.is-delete { grid-column: 1; grid-row: 1; align-self: start; position: relative; z-index: 1; }
  ```
  Test with VoiceOver on an iPhone and TalkBack on Android that the group is announced with its name and "1 of 4". One
  limit: if a card in the first row grows (a tag that wraps), the delete card stays 56 px.
- **The "change paper" link** (`finish.changePaper`) is a plain `.link-btn` with a 44 px target and no `aria-expanded`.
- **The corner picture** must be drawn from the design with its finishes (today's `drawOverview` copies the canvas, so
  it follows once the finishes are painted on the canvas itself).
- From the first review: one tab stop and arrows for the radios; `aria-controls` on `.finish-more`; a colour greyed by
  the limit says why in its name; `.finish-opts` could take `repeat(auto-fill, minmax(100px, 1fr))`.

## For the «editor» chat, when this is built (through the chief of staff)

- Points 4 to 8 above.
- Today's `fit()` centres the product by scrolling the design area. With the pill's room a letterhead is too small to
  scroll to; the frames move the canvas's own box (`position: relative; top`) to the middle of the room.
- 1,000 sheets is not a pack today, and `#method-pill` is hidden on a letterhead.
- Zoom buttons zoom round the middle of the print area; (b) needs the zoom to keep the chosen part in view, clear of
  the corner card (250 px down the design area on a phone).
- Proposed hatch strength for the no-finish band on cream and kraft: alpha .9 (the check's point).

## What is in `mock/`

Shared, all Lot A's (ruling 18); every lot and the dashboard link these and ask Lot A for a change:

| File | What it is |
|---|---|
| `finish.css` | Tokens, the mark, the finish card and its grid, the foil swatch, the info rows, the finishes block, the list and its bin, the chip, the pill's greyed half, the legend, the move dialog; sections 12 to 14 are step 2's (above). Prefix `finish-` and `foil-`. Load after `public/css/styles.css`. |
| `finish-draw.js` | `FINISH_DRAW`: `paint()` (the editor look), `still()` (the preview look: **not approved yet**, ruling 20), `maskPicture()`, the marks, `band()`, `cssFill()`, `wordMask()`, `shapeMask()`, `sample()`. |
| `finish-data.js` | `FINISH_DATA`: names, the thirteen passes, papers, sample prices and packs (marked as samples), the two designs' facts, the sample orders. |
| `finish-words.js` | `FINISH_WORDS`: the spec's words by key, both languages. Generated by `fa-words-build.js`; never typed by hand. |
| `finish-art.js` | `FINISH_ART`: the two sample designs drawn once, the views, the bands, one mask per pass, the coverage. |
| `finish-parts.js` | `FINISH_PARTS`: `opts`, `colours`, `rows`, `lines`, `legend`, `named`, `mark`, `paperTag`, `sum`, `meterRow`, `list`. |
| `FINISH-READY` | Empty. It says F1 to F3 are in. |

Lot A's own:

| File | What it is |
|---|---|
| `fa-00-parts.html` | The parts sheet. `?lang=en` for English. |
| `fa-f14-key.html` + `fa-key.js` | f14, the key. `?lang=en`, `?grey=1`. |
| `fa-f15-key-phone.html` | f15: the two phones in colour and grey scale, the key under them. |
| `fa-editor.js` | The frames on today's real editor (`FRAMES`: f02 to f07, f07q, f10, f11, f13a, f13b, f16) and their shooter. |
| `fa-editor-page.js` | What those frames put into the editor's page (`window.FAE`). Its top comment says what is today's and what is the mock's. |
| `fa-strips.html` | The strips and pairs (`?set=s1|s2|f07|q13|f10|f13`), made of the pictures in `img/`. Its captions are mine, not words of the site. |
| `fa-f15-editor.js` | Step 1's own driver for f15's two editor pictures. **No longer used** (f15 now takes frame f07 without the meter); kept, not deleted. |
| `fa.css`, `fa-lib.js`, `fa-fonts.css` | The sheets' layout, language switch and the site's font by relative path. |
| `fa-shoot.js`, `fa-words-build.js` | The one-command shoot with its checks; the words generator. |

## Which parts and tokens each thing uses

- **Marks:** `.finish-mark` only, drawn by CSS from the tokens, `aria-hidden` with the name beside it; on a canvas
  `FINISH_DRAW.markOn()`.
- **Canvas looks:** `FINISH_DRAW.paint()` for every finished part in every editor frame, with the size floor (28 px and
  more: full look and mark; 12 to 27: full look; under 12: outline and flat fill).
- **The finish row** (f04 to f07, f10, f11, f13): `FINISH_PARTS.opts` and `.colours` in today's `#el-strip` (phone) and
  at the top of today's `#props` (computer); the lines under them are today's `.gloss-why`.
- **The pill, the note, the chip:** today's `.method-pill`, `.side-tab`, `.gloss-inside-note`; the chip is `.finish-chip`.
- **The meter:** today's `#gloss-meter` node and classes with `FINISH_PARTS.meterRow`.
- **The panel on a computer:** today's `.field`, `.gloss-field`, `.chip`, `.summary`, `.layers li`, `.btn`, with
  `FINISH_PARTS.rows`, `.sum`, `.list`; the legend's entries are today's `#check-legend` rows with the marks.
- **The layers list:** today's rows; the tag is today's `.gloss-ltag`.
- **The corner picture:** today's `.overview` card and button with `finish.css` section 12.

## What changed from today's screen (before / after)

- Before: a letterhead's editor has no pill, no finishes, packs of 100, 250 and 500.
- After: the pill «طباعة | تشطيبات» at the top of the design area with the chip at the row's far end; on the Finishes
  layer the print fades and each chosen part offers five finish cards (a foil's colours take their place); the meter's
  worst row at the foot; on a computer the cards in the dock and the list, rows and meters in the panel; on a phone the
  design comes close on a small chosen part, with the whole sheet in the corner (question 13, recommended (b)).

## The measures (from the last run)

| Picture | Sheet on screen | Sizes of the finished parts |
|---|---|---|
| f07 / f16 (fit, meter on) | 193 × 272 px, 0.92 px per mm | logo 22 (full), name 8 (flat), line 1.5, band 11.5 (flat) |
| f07 at 300% | 580 × 819 px, 2.76 px per mm (the editor's figure: 247% of the pill-only fit) | logo 65.5 and band 33.5 with marks, name 24.5 (full; English 20.5), line 3.5 |
| f15 (fit, no meter) | 235 × 332 px, 1.12 px per mm | logo 26.5, name 10 (English 8.5), band 13.5 |
| f15 at 300% | 706 × 997 px, 3.36 px per mm | logo 79.5, name 29.5 with its mark (English 25, no mark), band 41 |
| f04 / f10 (cards open) | 115 × 162 px, 0.55 px per mm | logo 13.5 |
| f05 / f06 / f13 (a) (colours or a reason line) | 98 × 138 px, 0.46 px per mm | logo 11 (flat) |
| f07 (a) | 94 × 133 px (English 84 × 119) | name 4 (English 3.5) |
| f07 (b) | 677 × 956 px, 3.22 px per mm (English 2.77) | name 28.5 with its mark (English 20.5) |
| f11 / f12 | 382 × 540 px, 1.82 px per mm | logo 43.5 with its mark, name 16 (English 14), band 22 |

## Not checked

- Safari and Firefox (`clip-path: polygon()`, two-position colour stops, `inset`, `:focus-visible`, `<dialog>`,
  `forced-color-adjust`, `display: contents`); seen in Playwright's Chromium only.
- No library documentation: Context7's server fails here (proxy 403). I read the vendored fabric 5.3.0 and
  `public/js/editor.js` instead.
- A screen reader on the frames (they are pictures of states; the names and roles are in the markup).
- The other lots' pictures after my shared changes: I did not run their shoots. `still()` on f42 is Lot D's to shoot.
- "+EGP 17,000" on a finish card is not measured (the sample data's biggest price for one finish is +EGP 4,200).
- The two made-up company names were not searched for real companies.

## Local servers

Step 2 used one local copy at a time, each on its own port and scratch data folder: port 4676 before the usage stop
(it was no longer running when I came back: nothing to stop), then port 4677 on the merged code, stopped by its own
process number after checking that number's port. Earlier, a command of mine that would have started a home-made file
server over the repo was refused by the permission system; nothing in it ran and I did not try it another way.
