# Lot C (`fc-`): the black folder in the editor. Notes

Issue #340, finishes on letterheads and folders. Frames f31 to f41 (11). Written by the UI designer of Lot C,
5 to 6 Dec 2026, for the UI/UX chief of staff. Pictures for approval only: nothing here is code for the site, and
nothing in `src/` or `public/` was touched.

## The one command

The local, read-only copy of the shop must be running first (never the live site), from `/home/user/test`:

```
PREVIEW_LOCK=off PORT=4702 DATA_DIR=<a new folder of your own outside the repository> ADMIN_PASSWORD=<your own made-up word> node server.js
```

Then, from `/home/user/test`:

```
NODE_PATH=/opt/node-tools/node_modules node docs/uiux/work/2026-12-05-finishes-letterheads-folders/mock/fc-shoot.js
```

It shoots the 11 frames (23 shots), checks every shot by script, builds the 11 sheet pictures (34 files in `img/`)
and ends with exit code 1 on any fault. About three minutes. Last run (after the merge of 23:45 Cairo and after
Lot A's step 2 in the shared files): 34 pictures, "all clean".

- A few frames only: add the start of their picture names (`... fc-shoot.js f34 f37-ar-360-3`).
- The sheets only: `... fc-shoot.js --sheets`.
- Another address for the local copy: `FC_SHOP=http://localhost:<port>`.
- `FC_SELFTEST=1 ... fc-shoot.js f35-ar-360-1`: breaks the row of cards on purpose (10 px pale words, 30 px cards,
  the chip pushed off the screen) and writes no picture; the run must then list sideways scroll, cut words, off
  screen, under 44, under 12 px and contrast. It does (see "The checks").

## What I drew

Every shot is today's real editor (`/editor.html?product=folders`) from the local copy, with the new parts put over
it by script. The folder is the sample company of the shared art file (made up; no real company, no Marvel art).

| Frame | Pictures | What it shows |
|---|---|---|
| f31 | `f31-ar-360-1-swatch`, `-2-dialog`, sheet `f31-ar-360` | 250 folders: the black swatch greyed, its name and «من ١٬٠٠٠» in the paper's name line; tapped: today's `POD.ask` with `finish.minAsk.title.folders`, `black.minWhy`, `finish.minGo.folders`, `finish.minAsk.no` |
| f32 | `f32-ar-360-1-canvas`, `-2-sheet`, sheet | 1,000 folders on «أبيض مطفي», before: the canvas and the product sheet with the black swatch now live |
| f33 | `f33-ar-360-1-dialog`, `-2-640` (short phone, 640 px high), sheet (also the live dialog in HTML) | The move dialog: title, the no-ink line, 6 parts, one photo, the effects line, the "change later" line, the six named starting colours (gold chosen), the price line, two buttons |
| f34 | `f34-ar-360-1-canvas`, `-2-sheet`, `-3-packs`, sheet | After the move: the black card drawn by the editor itself, the six parts in hot foil gold, the photo hidden, toast `black.moved` with «تراجع», `black.layerNote` in the pill's slot, chip «تشطيب واحد، +٢٬٤٠٠ ج.م.», 16,400. Sheet: «كارت أسود» chosen with its +2,000, no line under the paper choices. Packs: those under 1,000 greyed with «من ١٬٠٠٠» and `black.packWhy` under them |
| f35 | `f35-ar-360-1-cards`, `-2-colours`, sheet (also the live row in HTML) | The tagline chosen on black, at fit size (ruling 23): `black.noInk`, the five cards with «عادي» greyed and «مش على الأسود» on one line (cards 56 px); then hot foil's six colours in the cards' place, white chosen, gold with its "in use" mark; 18,800 |
| f36 | `f36-ar-360-1-band`, `-2-word`, sheet | The band in raised gloss on black (lilac, ruling 20) with `black.clearNote`; a word chosen: the bar without the colour and effects buttons, `black.noInk` at the top; 21,400 |
| f37 | `f37-ar-360-1-photo`, `-2-more`, `-3-layers`, `-4-check`, sheet | The refused photo (`black.photo`, today's red toast); the "more" list with the AI row greyed and its tag; the layers list with the hidden photo and `black.hidden`; the check sheet with both meter rows and the one warning `black.check.photos.one` |
| f38 | `f38-ar-1366` | Computer, the whole outside: both panels, the fold band «طيّة» and the edge band «حافة»; the panel with the worst meter row naming its panel, `black.layerNote`, the list (pack, black card, three finishes, lamination line, total 21,400); the AI tool's button greyed |
| f39 | `f39-en-1366` | Twin of f38, by the same script |
| f40 | `f40-en-360-1-dialog`, `-2-cards`, `-3-colours`, sheet | Twins of f33 and f35, by the same script |
| f41 | `f41-ar-360` | Back on «أبيض مطفي»: toast `black.off` with «تراجع», the photo back, the pill back, the finishes kept, 19,400 |
| S5 | `fc-s5-ar-360` | f31 + f32 side by side |
| S6 | `fc-s6-ar-360` | f35 + f36 |
| S7 | `fc-s7-ar-360` | f37 + f41 |

The numbers are added up from `finish-data.js`, never typed: 250 folders 3,950; 1,000 folders 12,000; black card
+2,000; hot foil +2,400; raised gloss +2,600. So 16,400 after the move, 18,800 with the white tagline (two passes),
21,400 with the band's gloss (three passes), 19,400 back on white.

## Files (all in `mock/`, all mine, prefix `fc-`)

| File | What it is |
|---|---|
| `fc-shoot.js` | The one command: opens each shot, runs its recipe, checks, writes the pictures, builds the sheets |
| `fc-frames.js` | The 23 shots and the 11 sheets: name, language, width, recipe |
| `fc-recipes.js` | Each state as steps on today's editor (under 1,000, white, moved, cards, colours, band, word, photo, more, layers, check, outside, back) |
| `fc-stage.js` | The page-side toolbox: the black card and its packs in the page's memory, painting the finishes on today's canvas, the note, chip, meter, list, sheets, toasts. Its first comment says what is today's and what is the mock's |
| `fc-parts.js` | The move dialog (not yet in the shared parts file; see "Asked of Lot A") and the finishes list (the shared `FINISH_PARTS.list` with the lot's two extra lines) |
| `fc.css` | The lot's own rules: placement only, plus the few looks listed under "Tokens and parts" |
| `fc-sheet.js` | The sheet pages' layout and their captions in both languages |
| `fc-f31…f41-*.html`, `fc-s5/s6/s7-strip.html` | 14 pages: each frame's shots side by side with captions; f33 and f35 also carry the part live in HTML |

Shared files linked and not edited: `finish.css`, `finish-draw.js`, `finish-data.js`, `finish-words.js`,
`finish-art.js`, `finish-parts.js`, `fa-fonts.css`, and the site's own `public/css/styles.css` and fonts.

## Tokens and parts, part by part

- **Canvas.** Today's fabric canvas. The black card, its guides, the price, the sub-line and the digits are the
  editor's own: the mock only adds the paper `black` (`#1d1d1d`) and the packs 1,000 and 2,000 to the product in
  the page's memory. Finishes are painted by the shared `FINISH_ART.draw` / `.bands` under the editor's own guide
  lines and selection. Band labels use today's `glossLabel` look and words (`gloss.zone.fold`, `gloss.zone.edge`).
- **Selection, bars, layers list.** Today's own: each part has an unseen stand-in object, so the handles, the
  floating bar, the properties bar and the layers list are drawn by the editor.
- **Finish cards and colours.** `FINISH_PARTS.opts` and `.colours` (shared), with `off: { plain: { paper: 'black' } }`.
- **Chip, pill's slot.** `.finish-chip` (shared). `black.layerNote` sits in today's `.gloss-inside-note`, moved to
  the pill's row.
- **Meter.** Today's `.gloss-meter` (`on-stage` on a phone, `in-panel` on a computer, `in-sheet` in the check
  sheet), each row the shared `FINISH_PARTS.meterRow`, numbers from `FINISH_DATA.letterhead.meter` (30 / 50).
- **List.** The shared `FINISH_PARTS.list` in a field of today's panel, title `finish.list`.
- **Dialogs and toasts.** `POD.ask` and `POD.toast` as they are today (the red toast of f37 is today's error
  toast). The move dialog is today's bottom-sheet dialog with the shared `.foil-sw` cards inside.
- **Greyed things.** Today's `.swatch.gloss-off`, `.chip.gloss-off`, `.gloss-tag`, `.gloss-why`.
- **Looks I had to choose** (for the design-system specialist to confirm or replace; all in `fc.css`):
  1. the greyed AI row in the "more" list: `--ink-2` words, the tag at the row's end, no arrow;
  2. the greyed AI tool button on a computer: `#f3f4f6` ground, 1 px dashed `--ink-3` edge (as `.chip.gloss-off`);
  3. the hidden photo's tag in the layers list: `.gloss-ltag` in a neutral pair (`#eef1f6` on `#2b3140`), not the
     gloss purple, since it says "hidden", not "a finish";
  4. the black card's price in the paper's name line: the chips' own price look (`opacity: .7`);
  5. a white shield above the sticky meter in the computer's panel, so the list does not show through over it.

## Before and after, against today's screen

- Today the folder has four white or kraft papers and packs up to 250. After: a fifth swatch «كارت أسود» (greyed
  under 1,000), packs 1,000 and 2,000, and on black the packs under 1,000 greyed.
- Today a tap on a paper changes it at once. After: the tap on black asks first (the move dialog), and the tap
  back asks nothing but says what happened, with «تراجع».
- Today the properties bar always has colour and effects. After: on black they are not there, and the finish row
  opens with `black.noInk`.
- Today the pill «طباعة | تشطيبات» sits above the canvas. After: on black it is replaced by `black.layerNote`.
- Today's check sheet, layers list, "more" list and tool rail: one more row, tag or line each, nothing moved.

## After the merge of the live branch (23:45 Cairo)

I restarted the local copy (the old one had already gone with the usage stop, so nothing had to be stopped) and
re-shot f32, f34 and f35, then everything. **Nothing looks different underneath the folder editor**: same fit
(320 × 225 px on a phone, 615 × 433 px on a computer), same sheets, same prices. What the merge changed in what I
load: `editor.js` three lines (`glossTest`), `POD_GLOSS.PRODUCTS` now empty (the raised gloss is not offered on
business cards any more, so today's gloss pill no longer appears on its own on any product: every finish part in
these frames is the mock's), the black business-card paper gone, a HEIC helper, the #349 styles. "Let our team
place it" appears in none of my frames.

## After Lot A's step 2 in the shared files

I ran the whole shoot again with the new shared files and compared every picture, pixel by pixel, with the ones
shot before step 2.

- **Gloss on black: nothing changed.** f36-1, f36-2, f37-1 to f37-4, f38 and f39 show the band in raised gloss on
  the black card exactly as before (the lilac hatch of ruling 20). The two `still()` fixes are for the preview
  look; every frame of this lot is the editor's layer look and none calls `still()`, so the faint sheen on clear
  gloss on black is not seen here. It will be seen in the preview frames of the other lots.
- **The sample address** on the folder's back now reads with «،» (and "," in English) wherever the folder's
  back shows (f31, f32, f34 to f41). It is a line a few pixels high on a phone: readable only in f38 and f39.
- **The meter rows** are now the shared `FINISH_PARTS.meterRow` (f37-4, f38, f39): the mark stands beside the
  words instead of inside them, and a finish under 1% would read 1%. Hot foil's bar is now its counted 2.6%, not
  the rounded 3% (the words still say 3%).
- **The list** in f38 and f39 is now the shared `FINISH_PARTS.list`. It has one line for the pack and no line for
  the paper, so the «كارت أسود» +2,000 line moved from under the pack to under the finish rows (in the part's
  `extra` slot, with the lamination line). The lines still add up to 21,400.
- `FINISH_PARTS.sum` and `FINISH_ART.folder({ border: true })` are not used in this lot (no frame of mine has
  the sheet's rows or Journey E's border).
- Nothing else moved: outside the address line, the meter rows and the list, every shot is the same to the pixel
  as before step 2 (the two dialogs, the "more" list and the cards of f35-1 and f36-2 have no change at all).

## Where I differ from the spec or the check, and questions

For the UX designer (the wording and journeys are his; I changed none):

1. **The check chip while the photo is hidden.** Today's logic and the table in 4.5 give «⚠ ١ للمراجعة»; Journey C
   step 8 reads as if the design were ready at the same time. I drew «١ للمراجعة» wherever the photo is hidden
   (f34 to f37) and «✓ جاهز للتنفيذ» in f38 / f39, where the photo is taken as deleted (five finish parts plus
   the band: 6).
2. **f41, white foil on white.** Back on «أبيض مطفي» the tagline keeps its white hot foil, which today's rules
   would warn about (`finish.check.white`). I show the chip «١ للمراجعة»; the frame's row does not mention it.
3. **The AI tool.** Today it is "AI help: slogans and logos", not only pictures. Greyed whole (ruling 14), it
   also takes the slogans away on black. Meant?
4. **"Text styles" on black.** I hid the colour and effects buttons and kept font, size, format and "more".
5. **The greyed black swatch.** Its name and «من ١٬٠٠٠» are drawn at the end of the paper's name line, so a
   thumb sees why before tapping. Lot B's greyed swatch says it only in its tooltip and name: the two lots differ.
6. **`black.layerNote` at 360.** Beside the chip it takes two lines in Arabic (and in English).
7. **The list on a computer (f38).** I added a line «كارت أسود» (+2,000) so the lines add up to the total; the
   spec does not say. With the shared list it sits under the finish rows; under the pack's line would read
   better (see "Asked of Lot A"). The lamination line uses today's `gloss.included` (the spec gives that line no
   key). `black.layerNote` is shown above the list, where the layer's note is today.
8. **The move dialog's lines** read as one paragraph (no space between them); see "Asked of Lot A".

For the design-system specialist:

9. **The spine band on black (f38).** The shared band colour `#e3e6ec` at full strength is a strong white stripe
   down a black card. Drawn as shared; yours to judge.
10. The five looks under "Tokens and parts".

For the chief of staff (today's own things I saw; I fixed none, they are the site's):

11. **The check sheet on a phone.** `body.sheet-check #sec-check { display: block }` (styles.css 1778) beats
    `#sec-check.gloss-order { display: flex }` (2613), so today the meter and the list do not take the order the
    second rule gives them: the legend comes first. The mock restores the order; the build needs that fixed.
12. **The area label** «منطقة الطباعة، ٤٤ × ٣١ سم» turns white on a dark paper and is then nearly unseen on the
    light stage; and it says "printing" on a card that takes no ink. The check sheet's title «فحص الطباعة»
    likewise.
13. **The edge label** «حافة» at the top centre sits on the top of the spine band on a folder.
14. **The sticky meter in the computer's panel** lets the panel's content show above it while scrolling.
15. **A toast on a phone covers the meter row** for its few seconds (today's stacking). I tried lifting the toast
    above the meter; it then covered the folder's band, so I left today's.

On the checks:

16. **Fit size (ruling 23).** With the finish row open, the folder at fit size is 161 × 113 px under the cards
    and 110 × 78 px under the colours or the clear-gloss note (English 138 × 98 and 88 × 62). The handles and the
    floating bar cover the chosen part. That is today's behaviour and the ruling keeps it; the lilac band is seen
    properly in f37-1, f38 and f39.
17. **44 px on a computer.** Today's own check chip (40 px) and pack chips are left out of the 44 px check at
    1366: they are the site's, a pointer's targets, not the mock's.
18. **f34 has three shots**, not two: the paper row and all the packs do not fit one phone screen.
19. **f39.** The panel is scrolled so the note and the whole list show; the next label ("How many?") is cut by
    the buy bar's edge, as any scrolled panel is.

## The checks

By script, on every shot, before the picture is written: no sideways scroll (against the width asked for, since a
phone page that is pushed wider grows its own window and would hide it), direction and language, words not cut by
their box, the new parts inside the screen, targets at least 44 px, text at least 12 px, contrast at least 4.5 : 1
with no see-through, no console error, and `black.tag` equal to the spec's 15.1 value. The self-test (above)
showed two holes on its first run, both closed: the sideways and off-screen checks trusted the window's width, and
the test itself squeezed one name to nothing. After the fix the full run is clean.

Then I looked at every shot and every sheet myself, the last time after the final run.

## Asked of Lot A

Drawn with what exists; nothing shared was copied and altered except where said.

1. **`FINISH_PARTS.moveAsk()`**: the move dialog is in the parts sheet (section 9) but not in `finish-parts.js`.
   Mine (`fc-parts.js`) copies that markup; please take it over. (`.list()` came with step 2 and I now use it.)
   **For `.list()`: a `paper: { name, price }` line under the pack's line**, for the black card; today I put it
   in `extra`, under the finish rows.
2. **`FINISH_DATA.money` with a no-break space** between the number and «ج.م.»: the price broke away from its
   currency in the move dialog's price line. I put the no-break space in `fc-parts.js` only.
3. **One meter-row markup**: done in step 2 (`FINISH_PARTS.meterRow`); I use it.
4. **A gap between the move dialog's lines** (`.ma-lines li`): they read as one paragraph.
5. **The folder's meter numbers under `folder`** in `finish-data.js`: I read `letterhead.meter` (30 / 50).
6. **The greyed swatch's visible reason** (point 5 above): one answer for Lots B and C.

## What I could not draw, and why

- **The finishes row inside the product sheet on black** (Lot B's part): out of view in my frames; not drawn.
- **The lamination row at 1,000**: left as it is today.
- **The biggest pack (2,000) chosen, and the other states of 4.6 not in my frames list**: not drawn.
- **The tooltip and name of the greyed AI button** (15.1): set in the page, not seen in a still.
- **A photo of a real black folder with foil**: needs Creative Claw, so the owner's approval of the items and
  credits first. Not asked, not made.

## What I did not check

- **Library documentation.** Context7's server fails here (proxy 403), as the brief said. I read the vendored
  fabric 5.3.0 and the site's own code instead; nothing was checked against current documentation.
- **Other browsers and real phones.** Chromium only (Playwright), phone as 360 × 780 with touch. No Safari, no
  Firefox, no real device.
- **Keyboard, screen reader, reduced motion.** The parts carry their roles and names from the shared file; I did
  not walk them.
- **Dark mode on a phone.** Not in this lot's frames; not drawn.
- **Real foil and gloss.** How gold, white and clear gloss look on a real black card is for the printer or
  workshop's sample, not for a screen.
- **Motion.** Stills only: the toast's timing, the sheet's slide and the dialog's opening are today's.

## Housekeeping

- The local copy ran on port 4702 with its own data folder under the session's scratch folder; the made-up admin
  word is only there. Stopped by its own process number at hand-back.
- No commit, push, issue or comment by me. (Another chat's "work in progress" commits on `uiux/design-work` have
  taken my files in as they were at the time; the last pictures and this file may still show as changed.)
