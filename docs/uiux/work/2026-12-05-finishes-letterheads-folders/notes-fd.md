# Lot D (`fd-`): the preview, and everything after the editor. Notes

Issue #340, finishes on letterheads and folders. Frames f17 to f21, f42, f44 to f53 (16). Written by the UI designer
of Lot D, 5 Dec 2026, for the UI/UX chief of staff. Pictures for approval only: nothing here is code for the site.

## The one command

The local, read-only copy of the shop must be running first (never the live site), from `/home/user/test`:

```
PREVIEW_LOCK=off PORT=4703 DATA_DIR=<a new folder of your own outside the repository> ADMIN_PASSWORD=<your own made-up word> node server.js
```

Put the same made-up word, alone, in `<FD_SCRATCH>/admin-word.txt` (the scratch folder, outside the repository).
Then, from `/home/user/test`:

```
NODE_PATH=/opt/node-tools/node_modules node docs/uiux/work/2026-12-05-finishes-letterheads-folders/mock/fd-shoot.js
```

It shoots the 16 frames and builds the 6 sheets (50 pictures in `img/`), checks every shot by script, writes the
checks' lines to `<FD_SCRATCH>/checks.txt` and ends with exit code 1 on any fault. Last run: 50 pictures, no fault.
One frame only: add a word of its id (`... fd-shoot.js f42`). Two settings, both optional: `FD_SHOP` (default
`http://localhost:4703`) and `FD_SCRATCH` (default `/tmp/claude-0/s/648517087483/scratchpad/fd`). When
`<FD_SCRATCH>/state.json` is missing, the first run makes the local designs, carts and orders itself
(`fd-setup.js`, about three minutes more).

## Files (all in `mock/`, all mine)

| File | What it is |
|---|---|
| `fd-shoot.js` | The one command |
| `fd-setup.js` | Makes, in the local copy only, the sample designs in today's real editor, puts them in carts and places the orders (made-up customer «منى السيد» / "Mona El Sayed", the same as `finish-data.js`) |
| `fd-preview.js` | f17 to f21 and f42, on today's real editor and its real preview |
| `fd-after.js` | f44 to f53, on today's real cart, proof page, order page and invoice |
| `fd-inpage.js` | What the lot puts over a page (`window.FD`): the sample design as a picture, the finishes block, the chips |
| `fd-art.html` | Draws a sample design to a picture (the shared `finish-art.js` and `finish-draw.js`, nothing of mine in the look) |
| `fd-lib.js` | Opening pages, the checks by script, the shots and crops |
| `fd.css` | Layout only: where the shared parts sit on today's pages, and the sheets' layout. No colour, size or part of its own |
| `fd-sheet.js`, `fd-sheets.js`, `fd-f18-…html`, `fd-f19-…html`, `fd-f21-…html`, `fd-f42-…html`, `fd-f44-…html`, `fd-f50-…html` | The six sheets: several shots of one frame side by side, each with a caption in the designer's words |

Shared files are linked, never edited: `finish.css`, `finish-draw.js`, `finish-data.js`, `finish-words.js`,
`finish-art.js`, `finish-parts.js`, and Lot A's `fa-fonts.css` (for the sheets' font).

## Which shared files the final pictures used, and what changed in the re-shoot

The last full run started after Lot A's step 2 had landed (shared files of 5 Dec, 22:05 UTC) and after the local
designs, carts and orders were made again from them. The shared files it used (first 12 characters of each sha1):
`finish-draw.js` `4eeafcd0f36f` (the whole: `4eeafcd0f36ff45b0eb90b041203fdfda966c438`), `finish-data.js`
`703119d8c87e`, `finish-art.js` `5dbb612cb1cf`, `finish-parts.js` `779a5b5851a0`, `finish-words.js` `c589d131904d`,
`finish.css` `ce1e65254149`. I checked them again after the run: unchanged.

What changed in my pictures against the ones before Lot A's two `still()` fixes and the new address:

1. **Black folder (f42, all four phones and the key).** The 3D raised gloss strips now carry a faint sheen over
   their whole shape (`SHINE.sheenDark`, white at .10), under the band. Before, a strip the band did not cross showed
   only its pale edge. In the key, the flat gloss row is now seen in all three places of the light; before, it was
   empty in "light away". The foils are as they were.
2. **Letterheads (f17 to f21).** Nothing from `still()`: on white paper it draws as before. A flat gloss part away
   from the band still shows nothing (Lot A's open point).
3. **Kraft.** No frame of this lot uses kraft, so the foil outline on kraft shows nowhere here.
4. **The address on the two sample designs** now uses «،» (English: commas). It is the small line at the foot of
   the letterhead and on the folder in every frame that shows a design: the previews (f17 to f21, f42), and the
   small pictures in the cart, the proof and the order page (f44 to f51). For those I made the local designs again,
   so the stored pictures carry it too. The invoices (f52, f53) show no design.
5. The new shared parts (`FINISH_PARTS.sum`, `.meterRow`, `.list`, the folder's `border`) are not used by this lot:
   nothing else moved.

`still()` is still "not approved yet" (ruling 20); f42 with its key is its first picture on the black card.

## What is today's, what is the mock's

Every frame is today's real page of the local copy. The page itself draws the frame, the fonts, the header, the tabs,
the mock-up, the 3D scene, the buttons, the totals, the ticks, the refusal. The mock adds only the new parts.

- **Preview (f17 to f21, f42).** Today's real editor is given one picture (the sample design, in `still()`'s look,
  covering the bleed) through its own upload field, and its own preview is opened. Today's Realistic mock-up, today's
  three.js scene, today's thumbnails all carry that picture. Added by the mock: the legend, the "see it move in 3D"
  link, the finish sentences in the hint, the fourth tab «التشطيبات» with its view strip and chips.
- **Cart (f44 to f46).** Today's cart with the real designs. The sample numbers are put into the page's own answers
  (the stored cart and the price answer of the local copy), so today's page writes every price, the total and the
  bar at the foot itself. Added: the «التشطيبات» block under the item's line.
- **Proof (f47 to f49).** Today's `/proof` page, fed the design's real stored proof from the local copy. Today's page
  draws its own three-view group, lamination row and second tick. Added: the «التشطيبات» row, the chips, the three
  pictures in the shared look, the finish words.
- **Order page and invoice (f50 to f53).** Today's pages on real local orders; the sample numbers are put into the
  order's own answer. Added: the block (order page), the sub-rows (invoice).

## What I drew

| Frame | Pictures in `img/` | What it shows |
|---|---|---|
| f17 | `f17-ar-360.png`, `f17-ar-360-640.png` (a short phone) | Preview, Realistic, letterhead with four finishes: the band at rest, the legend, `finish.pv.to3d` |
| f18 | sheet `f18-ar-360.png`; `f18-ar-360-1.png`, `-2`, `-3` | Preview, 3D, three stills: the band crossing, the foil brighter, the raised parts' edge and shadow |
| f19 | sheet `f19-en-1366.png`; `f19-en-1366-1.png`, `-2`, `-3` | Preview, 3D, English, the biggest case (five finishes with holographic), three stills |
| f20 | `f20-ar-360.png`, `f20-ar-360-640.png` | The «التشطيبات» tab: the three views' strip, the chips as the only legend, «فويل بارز ذهبي» chosen, "over the artwork" shown |
| f21 | sheet `f21-ar-360.png`; `-1-loading`, `-2-no3d`, `-3-still` | Loading; 3D not supported (`finish.pv.no3d` under today's sentence); reduce motion |
| f42 | sheet `f42-ar-360.png`; `-1-real`, `-2-3d`, `-3-3d`, `-4-3d` | Black folder: Realistic and 3D at three angles, `black.pv.note`; under them a key of `still()` alone on the black card |
| f44 | sheet `f44-ar-360.png`; `-1-closed`, `-2-open` | Cart, letterhead: three lines + «وواحد كمان», then open, each with its price |
| f45 | `f45-en-360.png` | Cart, English: biggest letterhead (5,000 sheets, five finishes, "and 2 more") and the black folder |
| f46 | `f46-ar-1366.png` | Cart, computer, both items |
| f47 | `f47-ar-360.png`; crops `-1` to `-4` | Proof, letterhead: four finishes listed, chips, three views, both ticks |
| f48 | `f48-ar-360.png`; crops `-1` to `-4` | Proof, black folder: paper row «كارت أسود», `black.proof.note`, «جاهز للتنفيذ», the views on the black card |
| f49 | `f49-en-1366.png`; crops `-1` (summary), `-2` (views), `-3` (decision) | Proof, English: the second tick empty, approve pressed, `finish.proof.needOk` |
| f50 | sheet `f50-ar-360.png`; `-1-closed` (whole page), `-2-items-closed`, `-3-items-open` | Order page: both items, the letterhead folded past three, then open |
| f51 | `f51-en-1366.png` | Order page, English, computer |
| f52 | `f52-ar-360.png`; crops `-1`, `-2` | Invoice: head row with the item's total, a sub-row for paper and pack, one sub-row per finish |
| f53 | `f53-en-1366.png`; crop `-1` (the table) | Invoice, English: biggest letterhead (five finishes) and the black folder |

## Which parts and tokens each thing uses

| Thing | Parts and tokens |
|---|---|
| Legend under the picture (Realistic, 3D) | Shared `.pv-legend` with the shared marks (`FINISH_PARTS.legend`), placed in today's `.pv-foot` |
| "See it move in 3D" | The site's `.link-btn`, set to 44 px high, `--accent` focus ring |
| Hint sentences | Today's `#pv-hint`, words `finish.pv.turn.sheet`, `black.pv.note`, `finish.pv.note`, today's `pv.drag` |
| Tab «التشطيبات» | Today's fourth preview tab (`.pv-tabs .side-tab`) with `finish.pv.tab`; today's view strip |
| Chips (preview tab and proof) | The site's `.chips .chip` (active = `.chip.active`), 44 px, the shared mark before the name; words `finish.view.all` and the shared names |
| Block under an item (cart, order page) | Shared `.finish-lines` (`FINISH_PARTS.lines`), fold link `finish.more.*` / `finish.fewer`; text `--ink-2` |
| Proof's «التشطيبات» row | Today's `dl.proof-spec` row across its full width, holding the shared lines without prices |
| Proof's three views | Today's `.gloss-proof` group and captions; titles `finish.proof.title`, `gloss.view.art`, `finish.view.only`, `finish.view.over`; pictures from the shared `paint()` look |
| Proof's notes and ticks | Today's note line and second tick with `finish.pv.note`, `finish.proof.ok`, `finish.proof.needOk`, `black.proof.note` |
| Invoice sub-rows | Today's `tr.inv-sub` (the rows the quantities table already uses), the shared mark before the name, `POD.money` |

`fd.css` gives no colour, no font size and no new part: only places, widths and the 44 px height of two controls.

## What changed from today's screen (before / after)

| Screen | Today | After |
|---|---|---|
| Preview | Three tabs (Realistic, 3D, Print colours). A gloss tab exists in the code, hidden: no product offers gloss since the merge | A fourth tab «التشطيبات»; a legend of the finishes used under the picture in Realistic and 3D; a link from Realistic to 3D; the hint says to turn the piece to see the finishes in the light |
| Cart item | Name, price, one or two grey lines, copies, buttons, the proof line | The same, plus the block «التشطيبات»: one line per finish with its mark and its price, folded past three |
| Proof | Summary, status, "on the product" and "print file", one tick | Summary has a row «التشطيبات» (every finish, never folded); a group «بروفة التشطيبات» with chips and three views; a second tick that must be ticked to approve. Black folder: paper row, the black-card note, «جاهز للتنفيذ» |
| Order page item | Name, grey line, state, price | The same, plus the block (mark and name, no prices), folded past three |
| Invoice | One row per item (a quantities table has sub-rows already) | Head row with the item's total; under it one line for paper and pack and one line per finish, each with its amount; never folded |

## What changed underneath after the merge of 5 Dec (23:45 Cairo)

I stopped nothing: the container had been restarted, my old server's process number no longer existed. I started a
new copy on port 4703 with a new data folder, ran `fd-setup.js` again on the merged code and re-shot everything.

1. **No product offers gloss now.** `public/js/gloss-rules.js` has an empty product list (business and folded cards
   are test products only). The preview's gloss tab therefore stays hidden on a letterhead; the mock shows it. In the
   build, the tab's switch must follow the new finishes rule, not the old list.
2. **"Let our team place it" is gone** everywhere: the cart's team lines, the order page's team states, the proof's
   waiting state, the `gloss.team.*` words. Nothing of mine drew it; nothing to change.
3. **The refusal's key changed.** The site's `gloss.proof.needOk` is gone; an empty second tick now gives the general
   `proofPage.needOk`. f49 shows `finish.proof.needOk` (the spec's word) in that same place.
4. **The black look of the proof is gone** (`.proof.on-black` and the black business card paper). The black folder's
   views in f48 draw their own black card (the shared look), so they do not need it.
5. **Customer texts are passive now** («القطعة بتتنفّذ من الملف ده بالظبط», "A new proof is ready for you"). The
   pages write them themselves; my frames show whatever today's page says.
6. `gloss.js` now refuses gloss options that are not text: the mock's proof answer was adjusted to today's shape.

## What I could not draw well, and why

1. **A shadow that moves with the angle (f18 still 3, f19 still 3, f42).** `still()` takes one number, the place of
   the band of light. The light edge and the small shadow of raised parts are fixed (up-left and down-right). So the
   third still shows the raised parts keeping their edge and shadow once the light has moved away; it does not show
   the shadow turning. The captions say what is in the picture, no more.
2. **The holographic seal (f19).** At the size it has in 3D it reads as a silver ring with a faint tint, not bands of
   colour. I took the claim out of the caption.
3. **The shine is in the picture, not in the light.** Today's 3D scene has no shine of its own (spec section 13,
   point 9). Each still is the design with `still()` drawn in for one place of the light, mapped on today's model and
   turned by hand. It shows how it should read; it is not a recording of a working 3D.
4. **Today's 3D model of a letterhead works against the finishes.** The sheet lies back and small, and the scene
   lights a design 1.82 times brighter (measured with a flat grey picture: 110 came out 145), so foils wash out. For
   the stills I tilted the sheet toward the eye, came closer, and darkened the picture given to the scene by exactly
   that measure, so the tones on screen are `still()`'s own. The folder's scene: 1.18. All of this is in my files;
   `still()` is untouched. See "Found in today's code".
5. **Flat gloss away from the light on white paper (f17, f18).** Lot A's own note: it shows nothing there. In f17 the
   band at rest touches the gloss strip at the foot at one end; elsewhere the strip is plain.
6. **Raised gloss on the black card (f42).** It reads as a pale outlined box with a grey sheen, most of all in
   Realistic. The key under f42 shows it alone, beside flat gloss and the two foils, for the design-system
   specialist's ruling.
7. **At 360 the three stills differ little to the eye (f18).** The band on the company name and on the silver line is
   thin, and the gold foil's brighter state is a modest step. The stills are honest to `still()` at the size a
   letterhead has on a phone; whether that is "shows well" is for the reviewer and the design-system specialist.
   f19 (computer) and f42 (the black card) read more clearly.
8. **Dark mode:** the frames list has none; not drawn.

## Where I differ from the spec or the check, and what I decided where they were silent

**Preview**

1. The legend in Realistic and 3D lists only the finishes used; no "no finishes here" entry (that entry belongs to
   the editor's views).
2. `finish.pv.to3d` sits on a row of its own under the legend, 44 px high. At 360 the 3D hint (two sentences) takes a
   full row too.
3. Chips use the short gloss names («لمعة مسطّحة», «لمعة بارزة») and the full foil names; the legend uses the full
   names («لمعة بارزة 3D»). At 360 the four chips and «الكل» take two lines in the preview and three in the proof.
4. f20 is drawn on the view "over the artwork" with «فويل بارز ذهبي» chosen; the two other views are in f47 to f49.
5. The legend is shown while loading (f21, 1), so the foot does not jump when the picture arrives.
6. Black folder: the hint is `black.pv.note`, in 3D followed by today's `pv.drag`.
7. The "auto-rotate" tick is ticked in the 3D stills and unticked under reduce motion; where 3D is not supported the
   state is today's real one (the tick is hidden).
8. Desktop: today's preview tabs are 28 px high. They are today's own; I did not measure them against 44 px at 1366.

**Cart and order page**

9. Black folder: the item's grey line reads only paper and pack («كارت أسود، ١٬٠٠٠ فولدر»); today's second line
   («الطباعة: …») and the sides text are taken out, since nothing is printed on the black card. In the cart its proof
   line reads «جاهز للتنفيذ» / "Ready to make", the site's own made wording. The spec names that wording only for the
   proof's head, so this is my extension: for the UX designer to confirm.
10. The block is at most 340 px wide on a computer, so a price stays near its name.
11. Order number in the site's own form: «طلب رقم ١٠٤٢», invoice `INV-POD-1042`.
12. Shipping shows free: both sample orders are over the site's free-shipping line. Prepayment only: the pages say
    transfer (Vodafone Cash or InstaPay), nothing else.
13. English separators are the site's own " · "; Arabic «،».

**Proof**

14. The row «التشطيبات» takes the full width of the summary, with marks and names, no prices, never folded.
15. Letterhead: the small "print file" picture shows the print alone (no finish marks). Black folder: the two top
    pictures are left as today's page drew them.
16. Black folder's "Artwork" view shows the black card with its foils, as the spec says; "Finishes only" shows the
    shapes on white in the legend's look.
17. f49: the first tick is ticked, approve is pressed, the page's own refusal appears; only its text is set to
    `finish.proof.needOk`.

**Invoice**

18. Columns: the head row keeps today's quantity (1) and shows the item's total in bold, unit price empty. The first
    sub-row (paper and pack) has quantity, unit price and amount. Each finish row has its amount only.
19. `invoice.finish.head` (the small heading for several packs) is not drawn: both samples have one pack.
20. **f53 uses a made-up order number, 1051.** No shared sample order holds "biggest letterhead + black folder"
    (1042 has the main letterhead, 1047 the biggest alone). See "Asked of Lot A".

## For the UX designer (wording and states; nothing changed by me)

1. **The black folder still says "print" in several of today's sentences**, which the spec does not replace: on the
   proof «طريقة الطباعة: طباعة على الورق», «اللي هيتطبع», «الملف ده هو اللي هيتطبع بالظبط», the button «موافق،
   اطبعوه»; on the order page «الطباعة هتبدأ قريب». I changed only the proof's status head, as the spec says. On a
   card with no ink these read wrong.
2. What should «ملف الطباعة» show on a black folder (there is no print file, only the finishes' files)?
3. Confirm point 9 above (the black folder's line in the cart and on the order page).
4. Today's captions over the three views (`.proof-cap`) are 11.5 px, under the 12 px floor. They are today's own
   part; they now carry the three views' names. For the design-system specialist.

## Found in today's code (for the main chat or the «editor» chat, through the chief of staff)

1. The letterhead's 3D model (`pad`) lies back, draws no shine and lights the design 1.82 times brighter. "Must show
   well in preview" will need a real shine in that scene (spec section 13, point 9) and a pose that brings the sheet
   to the eye; a baked picture alone washes out.
2. Today's Realistic picture is 1,000 px wide: soft on a 2x phone screen when zoomed. Fine lines of foil will need
   more.
3. The preview's gloss tab follows `gloss-rules.js`, whose list is now empty (see the merge notes).

## Asked of Lot A

Nothing of Lot A's was changed or worked around in the look. What the pictures found in `still()`:

1. **No angle.** `still()` has one input, `light`. The rim (up-left) and the shadow (down-right) of raised parts are
   fixed, so "the shadow of the raised parts" at another angle cannot be drawn. If the three stills must show it, the
   shadow's side should follow the light.
2. **Where `light` is.** It is the band's place at mid-height; the band leans 30 degrees, so at the head of a sheet
   it is about 0.4 of the width further along, at the foot 0.4 back. Worth a line in the function's comment: I had
   to find it by trial.
3. **Flat gloss on light paper, away from the band, shows nothing** (Lot A's own open point). In Realistic, with the
   band at rest, a flat gloss part can be invisible; the legend is then the only sign of it.
4. **Raised gloss on the black card** reads as a pale outlined box (f42 and its key). For the design-system
   specialist, with ruling 20.
5. **Holographic and glitter at small sizes** read grey (f19's seal; the 9 px mark in lists is fine).
6. **A shared sample order for "biggest letterhead + black folder"** (f45, f53): I used the number 1051 for f53;
   f45 is a cart and has no number. A third order in `finish-data.js` would make the lots agree.
7. **The phone number in the Arabic sample address reads with its groups in reverse order** on the design
   («0000 000 0100» for 0100 000 0000): the spaced groups of digits are reordered inside the right-to-left line. It
   is 9 pt text on the sheet, readable when zoomed (f17, f18). The number needs to be kept left to right as one
   piece in `finish-data.js` / `finish-art.js`.

## Samples

Sample designs and prices are Lot A's (`finish-data.js`, `finish-art.js`): made-up companies («روافد للاستشارات
الهندسية», «بيت الياسمين للتطوير العقاري»), a made-up customer, example prices (said on the sheets: not a price
list, until the printer or workshop quotes). No real people, companies or customers; no Marvel art; no paid service
used; no picture generated.

## What I did not check

- **Context7 could not be reached** (proxy 403; its server did not connect). Playwright, three.js (the vendored
  OrbitControls) and the canvas calls were used as the vendored code and the running pages showed; nothing was
  checked against current documentation.
- Chromium only: no Safari, no Firefox, no real phone, no touch.
- No screen reader. The fold's button keeps the focus and has a name; the chips are buttons with a pressed state;
  the legend's marks are decoration beside their names. Not heard, only read in the page.
- The invoice was not printed or saved as PDF.
- No dark mode (none in the frames list).
- Contrast was checked for text, not for the finishes' look on the piece (that is `still()`'s, for the
  design-system specialist).
- At 1366 today's own preview tabs (28 px) were not measured against 44 px.

## Local server

Port 4703, its own data folder in the scratch folder, a made-up sign-in word kept only there. Stopped by its own
process number after the last run. An earlier committed copy of `fd-setup.js` held the last four characters of that
made-up word; the file now reads the whole word from the scratch folder, and the word opens nothing but that
throwaway local copy.
