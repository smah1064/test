# Notes, dashboard Lot A (`da-`): the job card family (issue #340)

UI designer, 5 Dec 2026. Mock only: nothing here is code for the site. Not committed, not pushed, nothing posted.

## Re-shoot the whole lot (one command)

```
cd /home/user/test && . <scratch folder>/env.sh && NODE_PATH=/opt/node-tools/node_modules \
  node docs/uiux/work/2026-12-05-finishes-letterheads-folders/mock/da-shoot.js
```

- `<scratch folder>` is the lot's own, outside the repository: `/tmp/claude-0/s/648517087483/scratchpad/finishes/da/site`
  (its `env.sh` holds the made-up sign-in words; they are nowhere in the repository).
- The local copy must be running on port 4704: `bash mock/da-serve.sh <scratch folder> 4704`. From nothing:
  `bash mock/da-seed.sh <a new scratch folder> 4704` (it makes the accounts, the two makers and orders #1042 and #1047
  through the site's own APIs, about one minute). Stop it with `kill "$(cat <scratch folder>/server.pid)"` only.
- `node …/da-shoot.js d02 d49` shoots only those frames. The whole lot takes about two minutes.
- The spec's new words are read from the spec's tables, never typed: after a wording change run
  `node mock/da-words-build.js` (it rewrites the words block inside `mock/d-shared.js`), then re-shoot.

## `mock/D-READY` is written

`mock/d-shared.css` and `mock/d-shared.js` are usable; all 20 frames of this lot are drawn with them.

## What was drawn: 20 frames, 24 pictures (all in `img/`, device scale 2)

Every frame is **today's real job card** (`/admin`, the side panel of «الإنتاج») on a local copy, signed in as a
made-up account named after its role («التشغيل», «الإدارة»), with the new parts drawn over it. `<frame>-<lang>-<width>.png`
is the **whole panel** (the viewport is grown until the panel's body does not scroll, so one picture holds everything;
the head and the foot are where a phone keeps them) or, for the send frames, the panel with the send card filling its
body. `…-screen.png` is the true phone screen (360 × 780) of the same page.

| Frame | Picture | What it shows |
|---|---|---|
| d01 | `d01-ar-1366.png` | Job card, item A (#1047), Operations: «طباعة» + «٥ تشطيبات», the method row's two sentences, «ترتيب الشغل» 1 to 7, today's print block, 5 finish rows ready |
| d02 | `d02-ar-360.png`, `d02-ar-360-screen.png` | The same on a phone (the biggest case): a row is 160 px, five rows a little over one screen |
| d03 | `d03-en-1366.png` | The same, English |
| d04 | `d04-en-360.png` | The same, English, phone |
| d05 | `d05-ar-360.png` | The files card: three rows ready, one “Making the file…”, one “This file wasn't made.” + «جرّب تاني», both in the buttons' place; their pictures' places empty at 52 × 52. The first row's picture carries the **focus ring** (the new control's focus state, check 1.10) |
| d06 | `d06-ar-360.png` | «بصمة فويل هولوجرام» opened large in today's own viewer (`.na-zoom`): its name in the bar, the file's whole name under the picture |
| d07 | `d07-ar-360.png`, `d07-ar-360-screen.png` | Job card, item B (#1042, black folder): «كارت أسود · من غير طباعة» in place of «طباعة», «٣ تشطيبات», the paper row with its help line, the blank row, the method row's own sentence, the order of work from «السلوفان المط» to «التقطيع والتطبيق», the guide block, the note, 3 finish rows with the two panels' coverage |
| d08 | `d08-en-1366.png` | The same, English, desk |
| d09 | `d09-ar-1366.png` | Send panel, item A, Management: Al Nour picked, the sum in the cell, the split line and the missing-price line under the card's grid, today's line for Al Salam, the two file groups, the count line, the days hint |
| d10 | `d10-ar-360.png`, `d10-ar-360-screen.png` | Send panel, item A, Operations: no amount anywhere, ready to send |
| d11 | `d11-en-360.png` | The same, English |
| d13 | `d13-ar-360.png` | After «إرسال» failed: the sentence beside the button, in today's place and ink |
| d14 | `d14-ar-360.png` | Send panel, item B: one no-tick list (the guide first, no number), today's own blanks block with the black card (1,000 needed, 400 on the shelf, «ناقص ٦٠٠»), «إرسال وتسليم الخامة السادة (٤٠٠ قطعة)» |
| d55 | `d55-ar-360.png` | d09's twin on a phone (the send panel's biggest case) |
| d49 | `d49-ar-360.png`, `d49-ar-360-screen.png` | Item A back from the maker: today's pill in the head, the check card first in the body (count, printing, 5 pass rows, edges, packing), today's two buttons in the foot |
| d50 | `d50-en-1366.png` | The same, English, desk |
| d51 | `d51-ar-360.png` | Item B back: count, 3 pass rows, edges, fold, black card, packing |
| **d12** | `d12-ar-360.png` | **Drawn last (M1).** Nobody does all of it: the panel's own warning, «ضيف مرحلة», one line a maker saying what it does |
| **d22** | `d22-ar-360.png` | **Drawn last (M1).** The plan card with step 2's send open: only «بصمة فويل هولوجرام» going, passes 2 to 5 muted «اتعمل في المرحلة ١» |
| **d60** | `d60-ar-360.png` | **Drawn last (M1).** Step 1 back: the check card with the step's heading and the maker, only step 1's lines, the link to the step's buttons; lower down the plan card with the step's box and its two buttons |

**d12, d22 and d60 wait on question M1** (a finish done at a second workshop). They are drawn as the spec recommends
(rulings 7 and 9) and would change or go if Management says no.

**Sample numbers, to be said beside the frames, never inside one:** every price (the sum EGP 11,200, printing 4,500,
finishes 6,700), the packs of 5,000 sheets and 1,000 folders, every coverage figure, the two extra working days, ±0.2 mm,
the black card's 1,000 / 400 / 600, the dates, the item codes and the pixel sizes in the spec's own rows.

## The files

| File (in `mock/`) | What it is |
|---|---|
| `d-shared.css`, `d-shared.js` | **The dashboard's shared files (this lot owns them).** `ol.pass-lines`, `.pass-thumb`, `.na-sku.is-file`, the `checks` field, the head pills; the sample items as the dashboard reads them; the spec's words (`D_SHARED.t`) |
| `D-READY` | Says the two files above are ready |
| `da-lib.js` | For a frame's script (Node): `open()` signs in on the local copy, `openJob()`, `inject()` (the shared files on the real page), `freeze()`, `tall()` / `focusOn()` / `screen()`, `save()` with the checks |
| `da-frames.js`, `da.css` | This lot's own drawing over the real panel (`DA.job`, `DA.send`, `DA.check`, `DA.zoom`) and its spacing |
| `da-shoot.js` | The 20 frames, one command |
| `da-seed.sh`, `da-seed.js`, `da-serve.sh`, `da-art.html` | The dashboard's seed: a local copy with the two sample orders of `finish-data.js`, never a second copy of the orders |
| `da-words-build.js` | Writes the spec's words into `d-shared.js` |

### For lots `db-` and `dc-`

- Your own copy: `bash mock/da-seed.sh <your scratch folder> <your port>`; then `export DA_BASE=http://127.0.0.1:<port>
  DA_SCRATCH=<your scratch folder>` and `. <your scratch folder>/env.sh` before your script. Four accounts are made:
  `ops`, `mgmt`, `finance`, `warehouse` (`L.open(browser, { lang, w, role })`).
- `const L = require('./da-lib.js')`; `await L.inject(page, ['db.css', 'db-frames.js'])` loads `finish.css`,
  `d-shared.css`, the five `finish-*.js`, `d-shared.js`, then your own files.
- The local copy cannot hold a pack of 1,000, a black card or a finish, so it holds packs of 500 / 250 on matte white;
  `da-lib.js` puts the sample order's quantity and the black card into every answer on its way to the page, and in
  English the makers' and the customer's English names. `patch` changes an answer for one frame; `fake` makes one whole
  for a state the copy has no data for (a plan step's send).
- Mark what you add with `data-d="…"`: the checks look at those parts only (today's own parts are not judged).
- `D_SHARED.item(1047, 'A')` / `(1042, 'B')`, `.work`, `.passLines()`, `.thumb()`, `.fileHtml()`, `.tailHtml()`,
  `.pills()`, `.checksField()`, `.coverText()`, `.maskPage()`, `.t(key, vars)`, `.counted(stem, n)`. The header of
  `d-shared.js` lists them. **The sample design is always drawn in Arabic** (`D_SHARED.ART_LANG`): it is the customer's
  own design, so an English dashboard shows the same Arabic letterhead and its masks match it.
- Need a change in the two shared files: write it under "Asked of dashboard Lot A" in your notes; do not override.

## What could not be drawn, and why

- Nothing of the 20 frames is missing.
- **Today's site makes no finish file, has no finish kind and no black card**, so these are drawn over the page, not made
  by it: the pills, the new spec rows, «ملفات التشطيب», the send list, the count, the split and missing-price lines, the
  check card. The download buttons are drawn; they download nothing.
- **A plan step's send (d22) and a step's check (d60)**: the local copy has no such plan, so the plan is put into the
  page's own answer (today's real plan card then draws itself) and the two answers about step 2's job (who can make it,
  the blanks) are made by the script. The step kind «تشطيبات» and a step's passes in its header are written over the
  real card (5.2).

## Where the pictures differ from the spec or the check (for the chief of staff)

1. **Today's print ticks are not what the spec assumes, so the count reads 7, not 6.** The spec (4.2, d55) says “PDF with
   crop marks ticked” and “6 files will go: 1 print + 5 finish”. Today's send panel ticks **two** by default for a
   letterhead: «PDF · جاهز للطباعة» and «PDF معاينة · تصميم العميل» (the crop-marks PDF is the job card's recommended
   download, but it is not the send's default). I left today's ticks as they are (“unchanged”), so the count line reads
   «٧ ملفات هتتبعت: ٢ طباعة + ٥ تشطيب» in d09, d10, d11, d13, d55. Two things for the UX designer: the frame list's
   “6 files”, and whether the customer's design preview counts as a “print” file in that sentence.
2. **No count line on the black folder (d14).** The count's words split “print + finish”; a black folder sends the guide
   and 3 finish files, and there is no word for the guide in the split. Left out rather than invented. Also: today a
   folder's send ticks the customer's design preview PDF; the spec's one no-tick list has no place for it, so it is not
   in d14. Does it still go to the maker of a black folder?
3. **«طباعة من بره» stays on the black folder's card (d07, d08).** The spec keeps “today's rows”; today's size row is
   labelled “{side} print” («طباعة من بره», then the size, the pixels, DPI, sRGB). On a card that says “no printing”
   beside it this reads wrong. Drawn as today's; it needs a label for a piece with no ink (the size is still needed).
4. **Row labels are today's, not the spec's.** The spec's table calls the rows «طريقة الشغل» and «الورق»; today's labels
   are «طريقة الطباعة (للمطبعة/الورشة)» (`admin.method`) and «اللون / المقاس» (`admin.spec.colourSize`). Drawn as
   today's (the spec gives no new key). On the black folder «طريقة الطباعة» then holds “Finishes only, no printing”.
5. **«السلوفان المط», not «السلوفان: {kind}».** `job.order.lam` has no words for `{kind}`. The line uses the sample
   data's own name (the same words as the message's line 1): «السلوفان المط» / “Matte lamination”.
6. **`job.finFile.cover2` in Arabic uses «،».** The key is «{a} {pa}٪ · {b} {pb}٪»; the lots' brief forbids « · » beside
   Arabic-Indic digits, so the Arabic reads «وش الفولدر ٩٪، ضهر الفولدر ٩٪». English keeps the key's “ · ”.
7. **Two passes with no price in d09 and d55** (the twins show one state): «فويل بارز فضي» and «بصمة فويل هولوجرام».
   So the sum is EGP 11,200 = printing 4,500 + finishes 6,700. The spec's own example line (11,700 with one pass
   missing) does not add up, and d42 (Lot C) shows one missing price: say which the sheet wants.
   **In English the list of pass names is ambiguous** (“Raised foil, silver, Hot foil, holographic”): names with a
   comma need another separator in `pr.s.noPricePass` and `plan.e.passLeft`. Not in my frames (both are Arabic).
8. **The makers that do not do all of it: one line a maker** (the check's 1.2), each a full `pr.s.othersAll` sentence
   (d12 has two). The finish kinds are in lower case in English (“(hot foil)”), as the spec writes its example.
9. **The guide block keeps today's place on the black folder (d07): first in the files card**, then the note in the
   print block's place, then the finish rows. The frame list names them in another order; “nothing moves” decided it.
   Its one button keeps today's «· موصى به», so the card says “recommended” twice there (the button, and the finish
   block's help line). On item A it is also twice: today's print button and the help line.
10. **A plan step back (d60): the pill is in the step's box, not in the head.** The spec (10.2) lists “the pill”; today a
    plan item's head carries no «رجع…» pill (the job is a step's), and the step's own box says «رجعت: افحصها». Left as
    today's.
11. **The check card of step 1 (d60)** lists the count, printing and its four passes, then the link. The edges and
    packing lines are left to the last step's card (the cutting is the last maker's). The maker's name is one muted line
    under the heading (the spec says the heading names “the step and the maker” and gives words for the step only).
12. **The blanks block says «قطعة»** (d14: «٤٠٠ قطعة», today's `wh.ws.pc`), not the spec's «كارت» (`wh.unit.card`): the
    block is today's own and unchanged; the unit word there is the Warehouse chat's.
13. **A finish row is `.na-row` inside a `.na-list`** (as the several-pieces panel has it), not a bare row in the card:
    no rule of an existing class is changed. A row's text is 212 px wide at 360 (the check counted 240); every file
    name still takes two lines, one row is 160 px.

### Proposed in the shared files beyond the check's list (for the design-system specialist)

- **`ol.pass-lines`: a file's tail always takes the line under the name at ≤ 999 px** (`.pl-end:has(> .na-sku)`). With
  the check's “drops when it does not fit”, «لمعة مسطّحة» kept its tail beside it and the four others did not: one list,
  two looks. Coverage, amounts and tags (Lots B and C) are not touched.
- **`.na-sku.is-file` breaks only after an underscore**: each part between underscores is one `nowrap` run (with a bare
  `<wbr>` the browser also broke at a hyphen: «…_03_HOTFOIL-» / «GOLD.pdf»).
- **`.plan-grid .plan-step small` at 12 px** (section f, a third known gap): today it is a bare `<small>` at 11.25 px, and
  the spec puts a step's passes there. Lot B's plan frames get it from the same file.
- **`ol.pass-lines` has three columns** (number · mark · name with its end slot), so a line with no mark (printing,
  cutting, the guide) starts on the same line as the others.
- **The small picture shows hair lines one thumbnail pixel wide** (a 1 mm line on an A4 sheet is a sixth of a pixel at
  52 px); the file and the large picture are the true mask.

### Today's own things seen beside the new parts (not this design's; say them beside the frames)

- **«الكود: 1042-01-03» on the letterhead's card (d01 to d04, d49, d50, d60) is today's product code of letterheads**,
  not an order number: it only happens to start like the sample order #1042. The folder's is «1079-01-06».
- **The size row is out of order in Arabic on a phone** (d02, d07: «+ 3 مم هامش قص، × 2598 1830 px», «،21 × 29.7 cm»):
  today's mixed-direction text with no isolation. A fix for the main chat, not part of this design.
- **The date in the send panel reads 12/09/2026** (9 December, month first): the browser's own date field in this test
  browser; on a real phone it follows the phone's language.
- Today's buttons carry their own picture signs (the send button, the blanks block's heading); none was added.

## Asked of Lot A (the customer's side's shared files)

Nothing blocks; drawn with what exists.

1. **`FINISH_DRAW.maskPicture`: an option to show the page's edge** (the piece's own shape inside the square). In 52 × 52
   an A4 sheet's shapes float in a white square, so where on the sheet the shape sits is not clear. The large picture
   (`D_SHARED.maskPage`, my own composition from `FINISH_ART.passMask` and `FINISH_DRAW.filled`) shows the whole page.
2. **`finish-data.js`: file names for #1047's passes** (item B has them; item A's are built here by the spec's rule in
   `D_SHARED.fileName`), and the lamination's kind as data (item B's line carries only its name).
3. **The picture the job card shows is the “finishes over the artwork” look** (`FINISH_ART` view `print`), seeded as the
   item's preview; `still()` is not used (ruling 20).

## What changed underneath after the merge of the live branch (23:45 Cairo)

The local copy was started again on the merged code (the old process was already gone with the container; nothing was
killed by name) and seeded again. Seen on the pages this lot draws:

- **Job card and single send panel: no change** in their parts, words or sizes; all 20 frames were shot after the merge.
- **«· موصى به» on a print button stays whole and wraps under a long label** (#349, `styles.css`): seen on the guide
  block's button and the print block's.
- **Several orders in one send is live** (#286 S1): the several-pieces panel now groups the ticked pieces by order
  (`.q-pick-order`, the order number as a `.na-sku` chip before each piece's heading). The spec's rule for several
  pieces (4.2: each piece's finish files as the same no-tick list under its heading) has no frame in any lot; when it
  is drawn it must sit under the new per-order headings.
- **“Let our team place the gloss” is gone from the Review card** (Lot B's screen), and the maker's WhatsApp joins
  options with «،» (Lot B's message frames).
- Not changed: the warehouse's send block, the plan card, the large viewer.

## What was not checked

- **Context7 could not be reached** (the connector fails here: the proxy answers 403). Nothing in the pictures depends
  on a library. Read in the vendored and site code instead: today's `public/js/admin.js` (the job card, the send panel,
  the plan card, the viewer), `public/js/admin-warehouse-send.js`, the dashboard's CSS. **Not checked against current
  documentation:** CSS `:has()` (used for the tail's line and the focus ring; today's dashboard already relies on it,
  `admin-orders.css` 480), `overflow-wrap: anywhere`, `<wbr>`, and Playwright's `route.fetch` / `route.fulfill` (they
  ran as written with the installed version).
- **One browser only**: Chromium (Playwright). Not Safari, not Firefox, no real phone.
- **The script's checks look at the new parts only** (everything marked `data-d`): no sideways scroll on the page, the
  page's direction, and in the new parts text not cut, targets (44 px on a phone, 40 at desk width), text from 12 px,
  contrast 4.5 : 1, no « · » beside Arabic-Indic digits, no console error. Today's own parts are not judged (two known
  gaps of today sit beside the new parts: the maker card's small note at 11.5 px, the dimmed “off” channel chip).
- **Not drawn (no frame asks for it):** the partly loaded card, a pass with no shape, the no-permission card, offline,
  several pieces together with finishes, the maker bringing the black card, dark mode (the dashboard has none).
- **No keyboard or screen-reader pass**: the small pictures are real buttons with their names (`job.finFile.zoom`) and
  open today's viewer on click; focus order was not walked.
- The final judgement is the QA reviewer's.
