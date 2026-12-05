Approved design for #337, card R2: names lists and photo sets. The customer ticks which names or photos have the problem, Management ticks which to make again, and only those are sent, charged and checked (owner's yes to the picture, 5 Dec)

**Management's OK to send:** given on 6 Dec 2026, 00:32 Cairo time. Asked "Send it to the main chat on #337?" (question 14, with the new lines he had not seen in a picture quoted to him), his words: "14 and 15 yes".

**For the main chat.** This is the second build note for #337. It builds on the first one (`handoff.md`, posted on #337 on 6 Dec 2026 at 00:12 Cairo time as two comments: `handoff-1-customer.md`, `handoff-2-management.md`), called "the first note" below; it is "the next note" that one's "Approved, not in this note" names, and uses its parts, its server rules and its words wherever it says "as the first note". It lifts one rule of the first note: "an item with a names list or a photo set gets no counters and no `pieces`" (its part 1, "Server" point 2, tests 3 and 21) holds only until this note is built. This note is addressed to the main chat: it is the dashboard, the order page and the server, not an editor feature. One piece of it sits in a file of the «editor» chat: the names files are cut in `src/merge.js`, so that change is work the main chat asks of the «editor» chat with an issue, as the owner's rule of 5 Dec says (open point 3). The note has two parts: names lists and photo sets (card R2), then **Part B**, the same piece step in the two other dialogs (card R1).

**Approved by the owner.** Card R2 on the first sheet (5 Dec 2026, 19:02 Cairo: "A. Yes for all and make the sample photo room") was a yes to the idea, with no picture. Its picture (`sheet-r2.png`; the same sheet in two halves, `sheet-r2-part1.png` and `sheet-r2-part2.png`; text in `cards-r2.md`) was put to him as question 7 of 7 with our recommendation, and he wrote (5 Dec 2026, 19:56 Cairo):

> 1 to 7 do all the recommended

A yes approves the picture only: this note goes to the main chat when he also says "send it" (the line above).

**Task:** 2026-12-05-remake-which-pieces · branch `uiux/design-work` · folder `docs/uiux/work/2026-12-05-remake-which-pieces/`. Order of authority: this file > `cards-r2.md` (quoted below) > `rulings.md` 18, 20, 21, 27 and 28 (and 19, 25 where they touch) > `ux-spec.md` section 11 ("Settled for the build note", "Copies rule", "For the build note" and "Wording after the frames" before the rest of the section) > `ds-consistency.md` "R2 frames" > `ds-check.md` "R2" > `qa-verdict-r2.md` (with its re-confirmation) > `notes-G.md` and `notes-F.md` (their R2 parts) > `mock/` (the block "==== R2" at the end of `pieces-shared.css`, and `PiecesMock.buildTicks()` in `pieces-shared.js`). Part B has its own sources, named at its head.

## Changed since the picture (read this first)

**(a) The dashboard gets no names of a shipped item today.** `adminItem` adds `mergeNames` only when the item is not shipped and its plan is not all done (`src/app.js:916-917`), and a report's item comes from the same function (`adminProblem`, `:5672`). A remake from «مشاكل العملاء» comes after shipping, so every Management frame (r24, r25, r27, r28, r29) shows names the dashboard cannot read today. The card told him so ("What we could not draw from today's site"). **All the names of a shipped item must reach Management's step, the queue row, the check and the band.**

**(b) Before shipping it gets the first 200 only.** `mergeNames` reads the design's `merge.json` and keeps `rows.slice(0, 200)` (`src/app.js:878-892`, the cut at `:886`), each name the row's first two cells other than size and colour, cut at 60 characters. A list holds up to 1,000 rows (`MERGE_MAX_ROWS`, `:788`; `MERGE_PRODUCTS`, `src/products.js:3927-3928`). The step needs every row; the search and «اعرض {n} كمان» depend on it.

**(c) The names files and the photo ZIP cannot be cut to ticked rows today.** `makeMergeFile(design, format, base, rows)` (`src/app.js:2277-2317`) takes one range `{ from, to }` (a work plan's part, #119) and keeps its file under a name with that range (`:2284`); under it `src/merge.js` works on a range too (`rangeOf`, `:128-132`). `photosZip` (`src/app.js:3519-3539`) always holds the whole set, kept as one file per design version (`:3520`). Ticked names are not a range.

**(d) Management's answer on the first note's open point 5 holds here too** (5 Dec 2026, 19:56: yes): a remake of names or photos while the first parcel is on its way leaves the order "on its way", and the remade ones travel as «القطع الجديدة» (the first note's "Server" point 9).

**(e) Her order page has no names of her own list today.** `publicItem` sends `merge: { count, columns }` only (`src/app.js:433`) and, for a photo set, `photos` (`:413`); every item carries its `designId` (`:393`). The only route that gives the rows is the editor's `GET /api/designs/:id` (`:3272-3292`), which also carries the whole editor file. Her form needs the rows (part 1).

**(f) Her words are passive now (Management's rule of 5 Dec, live since the evening: no customer text says we make it ourselves).** The card says «بنعمل تاني: …» and picture r23 shows «بنعملهم تاني دلوقتي»; both are kept as he saw them. Build the passive words the first note now gives for these keys (its "Changed since the pictures" (b)): `help.again.lineMaking` «بتتعمل تاني: {list}» / “Being made again: {list}”, `help.again.makingMany` «بيتعملوا تاني دلوقتي», `track.now.againMakingMany` «القطع الجديدة بتتعمل ({pieces})», and the answer e-mail «{pieces} من {product} بيتعملوا من جديد مخصوص ليك ({list}). …». They were made passive by Management's rule as the live build applies it (rulings 19 a and 28 a). The spec's e-mail example in "Settled for the build note" still shows the earlier active words: this note's passive sentences stand over it (ruling 28 f).

**Four things this note says plainly:**
- **Pre-fill.** Management's step opens with the customer's names and photos ticked and her copies set. Management changes them only when they disagree.
- **"Starts at 1"** is for a photo that is ticked newly: by her on her form, by Management in the step for a photo she did not choose, and at the check (where nothing is ticked at first). It never resets a count she chose.
- **The dashboard must receive all the names of a shipped item** ((a)).
- **Before shipping it receives only the first 200 today** ((b)); the step needs every row, up to 1,000.

## The card as he read it (`cards-r2.md`, in full)

> **R2. Names lists and photo sets: she ticks which names or photos, we remake only those**
>
> On 5 Dec you said yes to the idea. This is its picture, before anything is built. For invitations with a names list, or a set of printed photos, the customer ticks the exact names or photos that have the problem. Management sees her ticks, and only those go back to the printer or workshop.
>
> **Before (today):** for 60 invitations with a names list, or 36 printed photos, one faulty name or photo means the whole item is made again, because nothing lets her or us say which one. (No picture: today's site has no screen for this.)
>
> **After**, in the order she and the team live it (sample order POD-1003, made-up names, a sample printer "Cairo Print House"):
>
> 1. **She ticks the names.** «أنهي أسماء فيها المشكلة؟», with a search «دوّر على اسم» and the line «اخترت اسمين من ٦٠: منى سامي، يوسف عادل».
> 2. **Or she ticks the photos.** «أنهي صور فيها المشكلة؟»; a photo printed several times asks «كام نسخة فيها المشكلة؟» and starts at 1.
> 3. **Management's step opens with her ticks.** «أنهي أسماء تتعمل تاني؟», «العميل اختار: منى سامي، يوسف عادل», the total «هتتعمل تاني: اسمين من ٦٠ (منى سامي، يوسف عادل)» and the button «اعمل اسمين تاني».
> 4. **The printer or workshop gets only those names.** «📋 الأسماء اللي تتعاد بس (٢ من ٦٠): منى سامي، يوسف عادل.», the kind of problem, and a file with only those two names.
> 5. **At the check when they come back,** only the two remade names are shown («لسه ما اخترتش ولا اسم من ٢») if one is still faulty.
> 6. **She follows it on her order page:** «بنعمل تاني: سلمى فؤاد، منى سامي، كريم حسن و٤ كمان».
>
> **Good to know:**
> - Management's step opens with her choice already ticked, and Management can change it.
> - The printer or workshop is told the kind of problem only, never her own words.
> - The rest of the order is not touched.
>
> **What we could not draw from today's site:** today the dashboard cannot read the names of an order that has already been delivered; the pictures show them as they will be once built.
>
> **We recommend:** yes.
>
> **Effort:** medium. It also needs the dashboard to receive all the names of a delivered order, which it does not today.
>
> **R2 picture: yes / no**

The six pictures on the sheet, in order: `r20-ar-360`, `r22-ar-360`, `r24-ar-360`, `r26-names-ar-360`, `r27-ar-360`, `r23-ar-360-scrolled` (with the caption «عينة: ٧ أسماء» / “Sample: seven names”).

## Today, in short

- **A names list** («قائمة أسماء»): ten paper products (`MERGE_PRODUCTS`, `src/products.js:3927-3928`). The rows live in the design's `merge.json` (`{ columns, rows }`, written at `src/app.js:2563`, read by `readMergeList`, `:2265-2271`); the item keeps `merge: { count, columns, sides, variantCols }` (`:2522`). A row is one copy, or one pack of a pack size. A Size or Colour column gives a row its own size and colour, counted into the item's `quantities` (`:2174-2188`).
- **A photo set** («طباعة الصور», `kind: 'photoset'`, `src/products.js:1295`): `photos: [{ n, size, copies, orientation }]` (`src/app.js:3358-3371`), up to 100 photos of up to 50 copies (`src/products.js:1314`). A thumbnail is at `/files/designs/:id/photos/:n.jpg` (`src/app.js:3511-3517`). The files stay after shipping (only a kids book's photos are deleted, `:13048-13070`).
- **Who reads the names:** the customer with her order's key (`listOpenFor`, `src/app.js:1595-1606`, the order's key at `:1601-1602`), through the editor's route only ((e) above); the dashboard as (a) and (b) say. The only place the dashboard uses them is a work plan's part (`partNames`, `public/js/admin.js:2645-2651`). In the order panel a photo set shows as a count and two downloads (`admin.js:1030-1036`); only «المراجعة» draws its photos, from the proof (`rvPhotos`, `admin.js:4904-4908`; the photos with their links at `src/app.js:1529`).
- **To the printer or workshop:** a plan's part of a names list is a range of rows (`plans.partRows`, `src/plans.js:120-129`): the message says «📋 الأسماء ١–٣ من ٥ (الدفعة دي بس): …», up to 10 names then «و٤ كمان» (`src/dispatch.js:126`, `:144`; the ten are picked at `src/app.js:12326`), and each file's label names the range (`MERGE_PART_LABELS`, `src/app.js:12036-12043`, used in `sendFiles`, `:12268`, `:12299`). A photo set goes whole: «كل الصور (ZIP، فولدر لكل مقاس)» (`:12031`).
- **A remake and the check** treat such an item as a whole: «اعملها تاني» (`public/js/admin-problems.js:626-642`) and the check card's «فيه مشكلة: يتعاد» (`admin.js:5350`) send no pick, and the server sends the whole item back (`src/app.js:10339-10350`, `:10351-10378`). Nothing in `src/` or `public/` stores a name or a photo on a report or a remake (searched).
- **The charge** already prices a photo set photo by photo, each at its size's price (`jobListCost`, `src/app.js:11969-11994`, the photo lines at `:11979`), and a names list by its size lines or its count, a pack counted by its copies (`:11975-11980`).
- **Rights:** as the first note's "Today, in short" (Operations no amounts; «علينا إحنا» Management's alone; Finance reads a report and has no buttons; the storekeeper sees none of this).

## What to build, in build order

One sample story runs through every picture: made-up order POD-1003, received Sat 5 Dec: 60 invitations «كروت دعوة» with a names list (made-up names; «أحمد علي» twice, at #١٢ and #٤٠; one very long name), and 36 photo prints (photo 12 with 3 copies, photo 30 with 2, photo 21's thumbnail made to fail). Her two reports, 4:37 pm: names #٣ «منى سامي» and #١٨ «يوسف عادل» printed faint; photos 7 and 12 (one copy of 12) scratched. The sample printer is “Cairo Print House”.

### 1. The data, first (server)
- **The rows for the screens (new).** One server answer per item: every row of the list, in order, up to 1,000: its index, its name (as `mergeNames` makes it, `src/app.js:886`), its cells for the search, and its size, colour and pack when the list has them. Her order page asks for it with her order's key when she picks that item on the form; the dashboard asks when a step opens, **also for a shipped item** and without the 200 cut. A photo set needs nothing new: the item's `photos` and the thumbnail route are there; the dashboard only has to draw them.
- **Her pick.** `POST /api/orders/:id/problems` (`src/app.js:5582-5607`) takes, in place of the first note's `pieces`: for a names list `rows: [i, …]` (the row's index in the list as ordered, from 0; the screens show `i + 1`); for a photo set `photos: [{ n, copies }]`. Required when the item has more than one piece (more than one name; more than one photo, or one photo with several copies). Stored on the problem as given, each row with the name as it read that day, and never changed afterwards.
- **Management's pick.** `PATCH /api/admin/items/:itemId` takes the same two shapes for a remake ("Server" point 2). They are kept on `redo`, and on `again` for everything after the check, as the first note keeps `redo.pieces` and `again.pieces`.
- **One piece** (a list of one name; one photo with one copy): no field, nothing sent, today's flow.

### 2. Her form: «أنهي أسماء فيها المشكلة؟» / «أنهي صور فيها المشكلة؟»
- **Screen:** the sheet «مشكلة في قطعة» on her order page. **Today:** `formHtml` (`public/js/i18n-help.js:316-354`; the items at `:321-327`, the legend «أنهي قطعة؟» at `:340`).
- **New:** when the picked item is a names list or a photo set of more than one piece, the tick list of part 5 opens under «أنهي قطعة؟», before «حصل إيه؟», in place of the first note's counters. In this order: the legend `help.whichNames` / `help.whichPhotos`; no hint line; above 10 rows the search (`help.searchNames` / `help.searchPhotos`) with the button `help.tickAll` «كلهم فيهم المشكلة»; the chosen line `help.ticked` «اخترت اسمين من ٦٠: منى سامي، يوسف عادل» with `help.untickAll` «شيل الكل» (hidden while nothing is ticked; all ticked: `help.tickedAll` «اخترت الـ٦٠ كلهم»); the rows box.
  - **A names row:** the name as typed (`<bdi dir="auto">`), its number muted («#١٢», `help.rowNo`), and its size and colour when the list has them («M، أسود»). A pack size adds the pack in words (`remake.packLine`, «باكو ١٠٠ كارت»): a ticked name is its whole pack.
  - **A photo row:** the 52 px thumbnail, `help.photoNo` «الصورة ٧», its size («١٠ × ١٥ سم») and its copies when more than one («٣ نسخ»). A ticked photo with several copies shows, on a second line, `help.copiesBad` «كام نسخة فيها المشكلة؟» and the shared stepper with `remake.ofN` «من ٣». **On her form the stepper starts at 1.** A list, not a grid.
- **Rules:** nothing ticked at send → `help.pickNames` / `help.pickPhotos` in the form's error place, focus on the search box (or the first tick box when there is none); nothing she typed is lost. Changing the item clears the ticks. The search keeps the ticks; while it has text «كلهم فيهم المشكلة» is off.
- **States:**
  - The list cannot be read (the answer of part 1 fails): `help.namesGone` «معرفناش نفتح قائمة الأسماء. حاول تاني.» in the field's place; picking the item again asks for the list again (ours, not drawn); the rest of the form stays.
  - A thumbnail does not load: the same 52 px box, empty; the row is still tickable (its number is in the text).
  - The same name twice: both rows show, told apart by their numbers and their size or colour.
  - A very long name: two lines then «…» until ticked, in full once ticked.
  - Loading, sending, offline, the server's other refusals: as today, ticks kept.
- **Biggest case:** 1,000 names, or 100 photos with up to 50 copies each, at 360 px: the first 50 rows, then `help.showMore` «اعرض ٥٠ كمان»; the search covers every row; the rows box scrolls by itself (at most 50vh) and the search, «كلهم فيهم المشكلة», the chosen line and «ابعت لإبداع» stay reachable.
- **Pictures:** `r20-ar-360`, `r20-ar-360-scrolled` · `r21-en-360`, `r21-en-360-scrolled` · `r22-ar-360` (photo 12 ticked, 1 of 3), `r22-ar-360-unticked` (photo 30, two copies, no stepper), `r22-ar-360-scrolled` (photo 21's empty box).

### 3. Her report card, her order page and her e-mails
- **Today:** the first note's part 3 (`reportHtml`, `itemLine`, `againHtml`, `nowText`, `src/notify.js`).
- **New:** the same places as the first note's part 3, with the list of names or photos where it puts the pieces:
  1. The report card: `help.namesLabel` «الأسماء: منى سامي، يوسف عادل» or `help.photosLabel` «الصور: ٧، ١٢», the first 3 then `help.andMore` «و٤ كمان».
  2. Under the item while a remake runs: `help.again.lineMaking` «بتتعمل تاني: سلمى فؤاد، منى سامي، كريم حسن و٤ كمان»; for photos «بتتعمل تاني: الصور ٧، ١٢» (`remake.photosList`) (passive: (f) above; the card and the picture say «بنعمل تاني: …»). Then the first note's `help.again.lineReady.*` and `help.again.lineShipped.*` with the same list. These name Management's pick.
  3. The card «القطعة الجديدة» / «القطع الجديدة», the report's answer (`help.res.remadeMany`…), the tracking line and both e-mails: **the first note's keys and words, nothing new.** Where they carry `{pieces}`, it is counted in names (`buy.names.*`) or photos (`admin.photos.*`) in place of pieces; the card's row (`help.again.row`) and the item's line take `{list}` only. "One" (today's single-piece words, «القطعة الجديدة») is one name, or one photo with one copy. One photo with several copies takes the "many" keys with `{pieces}` «صورة واحدة (نسختين)» / “1 photo (2 copies)”; several photos give the photo count only, and each photo's copies show in `{list}`.

     | Count | Names (`track.now.againMakingMany`; passive: (f) above; the spec's example is the earlier active form) | Photos |
     |---|---|---|
     | one | today's single-piece words | the same (one copy) |
     | two | القطع الجديدة بتتعمل (اسمين) · Your new pieces are being made (2 names) | القطع الجديدة بتتعمل (صورتين) · … (2 photos) |
     | few | القطع الجديدة بتتعمل (٣ أسماء) · … (3 names) | القطع الجديدة بتتعمل (٣ صور) · … (3 photos) |
     | many | القطع الجديدة بتتعمل (١١ اسم) · … (11 names) | القطع الجديدة بتتعمل (١١ صورة) · … (11 photos) |

     The answer e-mail (passive: (f) above): «اسمين من {product} بيتعملوا من جديد مخصوص ليك (منى سامي، يوسف عادل). تقدر تتابعهم من صفحة طلبك، وهنبعتلك لما يتشحنوا.» / “2 names of your {product} are being made again just for you (Mona Samy, Youssef Adel). You can follow them on your order page, and we will write to you when they ship.”; photos «صورتين من {product} بيتعملوا من جديد مخصوص ليك (٧، ١٢).» / “2 photos of your {product} are being made again just for you (7, 12).” The shipped e-mail is the first note's passive sentence with the same `{pieces}`: «اسمين من {product} اتعملوا من جديد مخصوص ليك، واتشحنوا ودلوقتي في الطريق ليك.» The e-mails and the tracking line were not drawn for names (as r12 drew them for pieces).
- **States:** as the first note's part 3, with its state "the first parcel is still on its way" · a report from before this build: today's card.
- **Pictures:** `r23-ar-360` (her report at its «بتتعمل تاني» step; it shows the earlier «بنعملهم تاني دلوقتي»: build «بيتعملوا تاني دلوقتي», (f) above), `r23-ar-360-scrolled` (the item's line).

### 4. «مشاكل العملاء»: the row and the report
- **New:** as the first note's part 4. The row names her ticks between the item and the kind, and the facts add `prb.d.pieces` «فيها المشكلة: منى سامي، يوسف عادل» / «فيها المشكلة: الصور ٧، ١٢» (the first 3 then «و٤ كمان»). Not drawn on its own (r24 and r25 show the step over it).
- **States:** she named none (a report from before this build): `prb.piecesNone` in the step · Finance: reads it, no buttons.

### 5. The shared tick list (in the field `.ask-pieces`)
- **Today:** not built; the first note's part 5 builds the field `.ask-pieces` with counters, and the dialog rule `pieces-fit`.
- **New:** tick rows in the same field. The whole recipe is the block "==== R2" of `mock/pieces-shared.css` and `PiecesMock.buildTicks()` in `mock/pieces-shared.js`:
  - `fieldset.ask-pieces` > `legend` + `p.ap-hint` (Management only) + `div.ap-search` (a visible `label`, an `input type="text"` of 44 px and 16 px text, `inputmode="search"` for names and `"numeric"` for photos, and `button.btn.ap-all`; beside the box from 821 px, under it below) + one note `p.ap-chosen` (`role="status"`) with `button.ap-clear` + `div.ap-rows` holding `div.ap-row.ap-tick` rows and, last, `button.btn.btn-block.ap-more`.
  - `.ap-tick`: the whole row is a `<label>` of at least 44 px (64 px with a thumbnail), the box 22 px at the row's start; a ticked row has the `--accent-soft` fill and its name in 700. One focus ring, the row's.
  - `.ap-no`: «#١٢» as `<bdi dir="ltr">` (without it Arabic shows «١٢#»). `.ap-thumb`: 52 px, radius 8, `object-fit: contain`; `.is-none` for one that failed (the `<img alt="">` is removed on `error`). `.ap-copies`: the question on its own line, then the stepper with «من ٣».
  - The search and «كلهم فيهم المشكلة» show above 10 rows. Names match any cell of the row, also size and colour, with hamza, «ة» and «ى» folded; photos match the start of the number, in Arabic or Latin digits. No match: `help.noNameMatch` / `help.noPhotoMatch` inside the box.
  - 50 rows at a time; `help.showMore` with `{n}` the smaller of 50 and what is left; focus stays on the button. **Ticks are kept outside the page's rows**, so the search and the paging never lose one.
  - The note: on her form `help.ticked` in her sheet's own box (`.help-about`); in the dashboard one `.na-note` with the total in bold and the list after it, muted (part 6). «شيل الكل» is `--ink`, 44 px. Each name is its own `<bdi>` and never breaks in the middle; a name that appears more than once carries its number in every list («أحمد علي #١٢»).
  - The rows box scrolls by itself: 40vh in a dashboard dialog (`pieces-fit`), 50vh on her sheet (tick lists only; her counters keep the first note's rule).
  - In Arabic the row's details are joined by «، », never «·» (beside Arabic digits it reads as a zero).
- **Tokens:** nothing new: `--accent`, `--accent-soft`, `--ink`, `--ink-2`, `--ink-3`, `--line`, `#f1f3f6` (as `public/css/help.css:108`); weights 400 and 700; logical properties only. The dashboard does not load `help.css`, so the thumbnail's rule lives with the field.

### 6. Management's step: «أنهي أسماء تتعمل تاني؟» / «أنهي صور تتعمل تاني؟»
- **Screen and today:** the dialog «اعملها تاني» in «مشاكل العملاء», as the first note's part 6.
- **New:** that dialog in the first note's order, with the tick list in place of the counters:
  1. Title `prb.remakeAsk`; note `prb.remakeNoteNoBlank` (or `prb.remakeNotePieces` when a blank of ours is taken, "Stock and charge").
  2. Legend `remake.whichNames` / `remake.whichPhotos`; hint `remake.whichHint`; the fixed line `remake.customerPick`: «العميل اختار: منى سامي، يوسف عادل» / «العميل اختار: الصور ٧، ١٢» (it never changes when Management changes the ticks); `prb.piecesNone` when she named none.
  3. The search and «كلهم فيهم المشكلة» above 10 rows.
  4. **One note** above the rows box: the total with the list after it and «شيل الكل»: «هتتعمل تاني: اسمين من ٦٠ (منى سامي، يوسف عادل)» / «هتتعمل تاني: صورتين (نسختين) من ٣٦ (٧، ١٢)» (`remake.total`, counted in names or photos; the list follows in brackets, added by the field, as drawn; a photo set adds the total of copies in brackets). Nothing ticked: `remake.noneNames` / `remake.nonePhotos`. All ticked: `remake.totalAll` «هتتعمل تاني: الـ٦٠ كلهم», no list.
  5. **The rows open with her names and photos ticked and her copies set** (she saw the print); Management changes them only when they disagree. **A photo Management ticks newly starts at 1 copy.** «كلهم فيهم المشكلة» on photos sets every photo to all its copies; «شيل الكل» clears everything.
  6. `remake.before.*`, «على حساب مين؟», the charge line for Management only, the blank-short line and the buttons: as the first note's part 6. The button is `prb.remakeOkN` counted in names or photos: «اعمل اسمين تاني», «اعمل صورتين تاني». Nothing ticked: `help.pickNames` / `help.pickPhotos` above the buttons, the dialog stays open.
- **After saving:** the first note's toast `prb.done.remadeN`, counted the same way («رجعت للإنتاج: اسمين، والمشكلة اتحلت ✓»).
- **States:** the names cannot be read: the field's place says `help.namesGone` and the button is off; closing the step and opening it again asks again (ours, not drawn) · the server refuses: `remake.refused`; or, for names or photos outside a remake of that item that is still out, `remake.stillOut`, shown as the first note's part 6 shows it (also at once, without opening the step) ("Server" point 2) · Operations: no «علينا إحنا», no charge line, no amount · Finance: no button · way back: «إلغاء», Escape, the phone's Back: nothing saved.
- **Biggest case:** 1,000 names at 360 px: the search, the note and the buttons stay in view; the rows box holds 50 at a time.
- **Pictures:** `r24-ar-360`, `r24-ar-1366`, `r24-rowsend-ar-360` («اعرض ١٠ كمان»), `r24-end-ar-360` (who pays, the charge line, the buttons) · `r25-ar-360`, `r25-end-ar-360` · states in Management's step: `r29-twice-ar-360`, `r29-longoff-ar-360` and `r29-long-ar-360`, `r29-thumb-ar-360`, `r29-nomatch-ar-360`, `r29-none-ar-360` and `r29-noneend-ar-360`, `r29-more-ar-360` and `r29-moreend-ar-360`.

### 7. The queue row in «الإنتاج»
- **New:** the amber words are `remake.rowTicks`: «يتعاد: اسمين من ٦٠ (منى سامي، يوسف عادل)» / «يتعاد: صورتين من ٣٦ (٧، ١٢)», the **first 3** then «و{n} كمان» (the row is one line; photos the same); all remade: today's `house.toRedo`. The process, the maker and `redoWhy` stay; the chip counts the remade ones («×٢»); the order's own line keeps «٦٠ قطعة».
- **Picture:** `r28-row-ar-360`.

### 8. The send: only those names or photos (R3)
- **Today:** `sendFiles` and `sendRecord` as the first note's part 8; (c) above for the files.
- **New:**
  1. **The message**, in the first note's order: `T.redo` → the job's lines as today → **one line in place of «اللون / المقاس» and of a part's names line:** `T.redoNames` «📋 الأسماء اللي تتعاد بس (٢ من ٦٠): منى سامي، يوسف عادل.» (the **first 10**, then «و{n} كمان», as today's `T.names` does; photos the same) or `T.redoPhotos` «📷 الصور اللي تتعاد بس: ٧ (١٠ × ١٥ سم)، ١٢ (١٣ × ١٨ سم).» → «الكمية» for the remade ones only (the number of names, or of copies) → `T.redoWhy` with the kind's words only, never her note → `T.redoFree` when the maker pays → the files. The same in the e-mail to a printer or workshop and in a message for several pieces together.
  2. **The names files hold only those names.** The cut is made in `src/merge.js`, the «editor» chat's file: the main chat asks that chat for it with an issue (open point 3). Every names file the maker gets today (`admin.js:1115`), cut to the ticked rows, in the list's order, each row with its own number from the list. Label `file.redoNames` «الأسماء اللي تتعاد (PDF، صفحة لكل نسخة)»; the other formats keep the same lead with today's own bracket (`MERGE_PART_LABELS`, `src/app.js:12040-12041`: «(PDF بعلامات القص)», «(ZIP، ملف PDF لكل اسم)», «(قائمة CSV)», «(الأسماء بس، ZIP صور PNG)»): forced, only the first was drawn.
  3. **The photo ZIP holds only those photos, a folder per size,** each file named as today with the remade copies in its name, and its list and totals for those only. Label `file.redoPhotos` «الصور اللي تتعاد (ZIP، فولدر لكل مقاس)».
  4. The charge and the slip: "Stock and charge".
- **Pictures:** `r26-names-ar-360`, `r26-names-en-360`, `r26-photos-ar-360`, `r26-photos-en-360`.

### 9. The check: the band, and «فيه مشكلة: يتعاد» (R1, the check card in «الإنتاج»)
- **The band** (the first note's part 9): the title `remake.checkNames.*` / `remake.checkPhotos.*` «إعادة: افحص الاسمين دول بس»; the pieces line is `remake.namesLine` «الأسماء: منى سامي، يوسف عادل» / `remake.photosLine` «الصور: ٧، ١٢»; `remake.why`, the pills and `remake.ofTotal` «من أصل ٦٠ قطعة» as the first note. The band is the checker's list: it shows the **first 10** names or photos, then «و{n} كمان» (the check dialog has them all); two names were drawn.
- **«فيه مشكلة: يتعاد»** (the first note's part 10): today's title and reason box, then the tick list with `remake.whichNames` / `remake.whichPhotos` and `remake.whichHint`, no «العميل اختار» line, **nothing ticked at first**, and **a photo ticked here starts at 1 copy**. The note reads `remake.noneNames` «لسه ما اخترتش ولا اسم من ٢» until something is ticked. Then «على حساب مين؟», the charge line for Management only and today's button «فيه مشكلة: يتعاد», as the first note's part 10.
  - **A remake found faulty again:** only the remade names or photos show, a photo up to its remade copies. The total is `remake.totalRemade` counted in names or photos (the list in brackets is the field's, as part 6): «هتتعمل تاني: اسم واحد من الـ٢ اللي رجعوا (منى سامي)»; one of one keeps the first note's `remake.totalRemade.oneOfOne`.
  - **A first making:** every row of the item, none ticked; the row then adds the first note's `remake.rest` «سليم ٥٨ من ٦٠، والباقي بيتعاد». Not drawn for names (the first note's r18b shows it for pieces).
- **Pictures:** `r28-band-ar-360` · `r27-ar-360`, `r27-one-ar-360`, `r27-end-ar-360`.

### 10. Shipped: the new parcel on the dashboard
- As the first note's part 11, reading `again`: the remade ones' own card in «طلبات جاهزة للشحن» and the order panel's box name only them: `remake.namesLine` / `remake.photosLine` in place of the chips, and the list in brackets after the item's name in the box's row (photos as `remake.photosList`). Ours, not drawn.

## Server

1. **Her pick** (part 1). Refused with 400 and nothing stored: no row or photo at all for an item of more than one piece; a row that is not a whole number from 0 to the list's count less 1, or given twice; a photo number that is not in the set, or given twice; `copies` not a whole number from 1 to that photo's copies. The answer is the first note's `problemPieces`; here its sentence carries the words of `help.pickNames` / `help.pickPhotos`. The route reads at most 8 kb (`src/app.js:5582`): 1,000 indexes with a full note fit.
2. **Management's pick.** The first note's `redoPieces` is keyed by the item's lines (`plans.linesOf`, `src/plans.js:27-30`), and a names list without sizes, or a photo set, is one line: it cannot say which name or photo. So for these items the request carries the ticks: `redoRows: [i, …]` or `redoPhotos: [{ n, copies }]` (the field names are yours), in both branches of `PATCH /api/admin/items/:itemId` (`src/app.js:10339-10350`, `:10351-10378`). Stored as `redo.rows` / `redo.photos` (and in `redos`, and for a planned item on each job's `redos`), each row with its name; kept on `again` too. From them the server works out the first note's `redo.pieces` (a count per size and colour line; a photo set: its copies), so the slip, the stock and the charge read one shape. Checked on the server, whatever the screen sent, with the first note's rules:
   - every row is a row of the list and every photo a photo of the set; copies from 1 to that photo's copies; at least one;
   - when what is checked is itself a remake: within `redo.rows` / `redo.photos`, a photo up to its remade copies;
   - the item has not moved;
   - names or photos already being made again are refused (a second press, two people pressing together): every ticked row is in the remake that is out (`redo.rows`), and every ticked photo is in it with no more copies than it holds (`redo.photos`);
   - other names or photos of an item whose remake is still out are refused with the first note's own answer for that, 409 `remakeStillOut` (Management, 6 Dec 2026, 00:00 Cairo time; the first note's open point 12): nothing changes, the problem stays open and no e-mail goes to her. The running remake's own rows and photos tell the two refusals apart (ruling 28 b);
   - no ticks at all from «مشاكل العملاء» for an item of more than one piece: refused with today's `badRequest`, as the first note's "Server" point 2;
   - all ticked = today's whole-item remake.

   Any other failed check changes nothing and answers 409 `remakePieces` with `remake.refused`, as the first note.
3. **The rows for the screens** (part 1): to the customer with her order's key (the rule `listOpenFor` already holds, `src/app.js:1601-1602`); to the dashboard for everyone who gets the item today. **All the names of a shipped item, up to 1,000.** Recommended as an answer of its own, asked when a form or a step opens, not added to every item of every list. The 200 cut may stay for the plan grid.
4. **The files.** The names files from a list of rows (cut in `src/merge.js`, the «editor» chat's file: asked of that chat with an issue, open point 3) and the photo ZIP from a list of photo numbers with their remade copies (`photosZip`, yours; part 8). A remake's file must not be served from the whole set's kept file or from a range's (`src/app.js:2284`, `:3520`): it needs a name of its own. The list file numbers its rows by position today (`src/merge.js:279`): a remake's list must keep each row's own number.
5. **For the screens.** The dashboard's item and the problem carry the ticks with their words (the name; the photo's number, size and copies), so no screen reads the list again to show a line; `againOf` carries them for her page.
6. **What must not change:** the first note's "Server" point 8, all of it. Also: the names are the customer's data: the maker gets only the ticked names, and no screen or message shows more of a row than today (the name, its size and colour).

## States and edge cases

| Case | What happens |
|---|---|
| Nothing ticked | Her form: the chosen line is hidden; send → `help.pickNames` / `help.pickPhotos`. The step: the note reads `remake.noneNames` / `remake.nonePhotos`; the button keeps «اعملها تاني»; pressing it shows `help.pickNames` / `help.pickPhotos` above the buttons and the dialog stays open (`r29-none`, `r29-noneend`) |
| All ticked | «اخترت الـ٦٠ كلهم» / «هتتعمل تاني: الـ٦٠ كلهم»; on the server today's whole-item remake |
| The same name twice | Both rows, told apart by «#١٢» / «#٤٠»; in every list the name carries its number (`r29-twice`) |
| A very long name | Two lines then «…» until ticked; in full when ticked; cut at 60 characters as today (`r29-long`, `r29-longoff`) |
| 60 names (1,000 at most), 36 photos (100 at most) | Search above 10 rows; 50 rows, then «اعرض {n} كمان»; lists show the first 3 (her pages, the step's note, the queue row) or the first 10 (the check band, the maker's message), then «و{n} كمان» |
| A thumbnail failed | The empty 52 px box; still tickable (`r29-thumb`, `r22-ar-360-scrolled`) |
| No search match | `help.noNameMatch` / `help.noPhotoMatch`; ticks kept; «كلهم فيهم المشكلة» off (`r29-nomatch`) |
| A photo with several copies | The stepper shows when ticked: at her pick in Management's step, at 1 when newly ticked, at 1 on her form and at the check |
| A pack size (business cards) | A ticked name is its whole pack; the row says «باكو ١٠٠ كارت» |
| A list with sizes and colours | The row shows them; the ticks are counted into their lines for the slip, the stock and the charge |
| The list cannot be read | `help.namesGone` in the field's place; nothing can be sent or remade from there |
| She named none (an old report) | `prb.piecesNone`; nothing ticked |
| One name, or one photo with one copy | No field anywhere; today's flow |
| A remake found faulty again | Only the remade names or photos, none ticked (`r27`) |
| A second report while the first remake is still out | Other names or photos: refused with `remake.stillOut`; the problem stays open; no e-mail to her (Management, 6 Dec). The same ones again: `remake.refused` ("Server" point 2) |
| The first parcel still on its way | The first note's "Server" point 9 and its part 3 |
| A work plan's part; «عند المطابع والورش» | Part B |
| Old reports and remakes (no ticks) | Every screen shows today's words |
| No permission, offline, loading | As the first note |

## Wording

Counts: `buy.names.*` («اسم واحد / اسمين / ٣ أسماء / ١١ اسم», `public/js/i18n.js:1017`), `admin.photos.*` («صورة واحدة / صورتين / ٣ صور / ١١ صورة», `:2175`), `qty.copies.*` («نسخة واحدة / نسختين / ٣ نسخ / ١١ نسخة», `:486`). The plural is «أسماء» / «الأسماء» everywhere, never «أسامي» (ruling 20). The server needs the same counts for the e-mails and the maker's message.

**`{list}` of names:** each name as part 1 gives it; «، » between Arabic names, also in an English line; ", " between Latin names; a name that appears twice carries «#١٢»; the first 3 on her pages, in the step's note and in the queue row, the first 10 in the check band and in the maker's message, then `help.andMore`. Photos the same.

**The copies rule (ruling 21 a).** A bracket right after a photo's number is **that photo's** copies and shows only when it is more than 1: «١٢ (نسختين)» / “12 (2 copies)”. The total of copies appears **only in Management's total line**: «هتتعمل تاني: صورتين (نسختين) من ٣٦ (٧، ١٢)» / “To be made again: 2 photos (2 copies) of 36 (7, 12)”. Everywhere else a photo with one copy is its bare number: her chosen line «اخترت صورتين من ٣٦: ٧، ١٢», her card «الصور: ٧، ١٢», the hint «العميل اختار: الصور ٧، ١٢». Numbers stand bare after a «الصور:» label or a counted «صورتين»; anywhere else they are named with `remake.photosList`. The maker's message always gives each photo's size in its bracket and adds the copies only when more than 1: «١٢ (١٣ × ١٨ سم، نسختين)» / “12 (13 × 18 cm, 2 copies)”; never «×١».

### The tick list, her form and her pages

| Key | English | Arabic |
|---|---|---|
| `help.whichNames` | Which names have the problem? | أنهي أسماء فيها المشكلة؟ |
| `help.whichPhotos` | Which photos have the problem? | أنهي صور فيها المشكلة؟ |
| `help.copiesBad` | How many copies have the problem? | كام نسخة فيها المشكلة؟ |
| `help.searchNames` | Look for a name | دوّر على اسم |
| `help.searchPhotos` | Look for a photo number | دوّر برقم الصورة |
| `help.noNameMatch` | No name matches that. | مفيش اسم بالكلام ده. |
| `help.noPhotoMatch` | No photo has that number. | مفيش صورة بالرقم ده. |
| `help.showMore` | Show {n} more | اعرض {n} كمان |
| `help.ticked` | You chose {count} of {of}: {list} | اخترت {count} من {of}: {list} |
| `help.tickedAll` | You chose all {of} | اخترت الـ{of} كلهم |
| `help.tickAll` | They all have the problem | كلهم فيهم المشكلة |
| `help.untickAll` | Clear all | شيل الكل |
| `help.rowNo` | #{n} | #{n} |
| `help.photoNo` | Photo {n} | الصورة {n} |
| `help.pickNames` | Choose at least one name. | اختار اسم واحد على الأقل. |
| `help.pickPhotos` | Choose at least one photo. | اختار صورة واحدة على الأقل. |
| `help.namesGone` | We couldn't open the names list. Try again. | معرفناش نفتح قائمة الأسماء. حاول تاني. |
| `help.namesLabel` | Names: {list} | الأسماء: {list} |
| `help.photosLabel` | Photos: {list} | الصور: {list} |
| `help.andMore` | and {n} more | و{n} كمان |

The dashboard does not load `public/js/i18n-help.js` (only her pages do: `public/order.html:122` and `public/account.html:212`), and Management's step shows `help.copiesBad`, the two search labels, the two no-match lines, `help.showMore`, `help.tickAll`, `help.untickAll`, `help.rowNo`, `help.photoNo`, `help.pickNames`, `help.pickPhotos`, `help.namesGone` and `help.andMore` too: those must live where both pages read them. The keys are the spec's; the file is yours.

### The step, the queue, the check and the new parcel (`public/js/i18n.js`, area `remake`)

| Key | English | Arabic |
|---|---|---|
| `remake.whichNames` | Which names to make again? | أنهي أسماء تتعمل تاني؟ |
| `remake.whichPhotos` | Which photos to make again? | أنهي صور تتعمل تاني؟ |
| `remake.photosList` | photos {list} | الصور {list} |
| `remake.noneNames` | No name chosen yet, of {of} | لسه ما اخترتش ولا اسم من {of} |
| `remake.nonePhotos` | No photo chosen yet, of {of} | لسه ما اخترتش ولا صورة من {of} |
| `remake.totalAll` | To be made again: all {of} | هتتعمل تاني: الـ{of} كلهم |
| `remake.namesLine` | Names: {list} | الأسماء: {list} |
| `remake.photosLine` | Photos: {list} | الصور: {list} |
| `remake.rowTicks` | To redo: {count} of {of} ({list}) | يتعاد: {count} من {of} ({list}) |
| `remake.checkNames.one` | Remake: check this name only | إعادة: افحص الاسم ده بس |
| `remake.checkNames.two` | Remake: check these 2 names only | إعادة: افحص الاسمين دول بس |
| `remake.checkNames.few` | Remake: check these {n} names only | إعادة: افحص الـ{n} أسماء دول بس |
| `remake.checkNames.many` | Remake: check these {n} names only | إعادة: افحص الـ{n} اسم دول بس |
| `remake.checkPhotos.one` | Remake: check this photo only | إعادة: افحص الصورة دي بس |
| `remake.checkPhotos.two` | Remake: check these 2 photos only | إعادة: افحص الصورتين دول بس |
| `remake.checkPhotos.few` | Remake: check these {n} photos only | إعادة: افحص الـ{n} صور دول بس |
| `remake.checkPhotos.many` | Remake: check these {n} photos only | إعادة: افحص الـ{n} صورة دول بس |

From the first note, with `{pieces}` counted in names or photos: `remake.total`, `remake.totalRemade`, `remake.customerPick`, `remake.whichHint`, `remake.ofN`, `remake.packLine`, `remake.before.*`, `remake.cost.*`, `remake.refused`, `remake.stillOut`, `remake.why`, the pills, `remake.ofTotal`, `remake.rest`, `prb.remakeOkN`, `prb.done.remadeN`, `prb.d.pieces`, `prb.piecesNone`, `prb.remakeNoteNoBlank`, `house.paysHouseNoBlank`. `remake.stillOut` keeps Management's approved words for names and photos too («قطع تانية» / “other pieces”): no new form.

### The printer's or workshop's message and files (`src/dispatch.js`, table `T`; the file labels in `src/app.js`)

| Key | English | Arabic |
|---|---|---|
| `T.redoNames` | 📋 Only these names are remade ({n} of {of}): {list} | 📋 الأسماء اللي تتعاد بس ({n} من {of}): {list} |
| `T.redoPhotos` | 📷 Only these photos are remade: {list} | 📷 الصور اللي تتعاد بس: {list} |
| `file.redoNames` | Names to remake (PDF, one page per copy) | الأسماء اللي تتعاد (PDF، صفحة لكل نسخة) |
| `file.redoPhotos` | Photos to remake (ZIP, a folder per size) | الصور اللي تتعاد (ZIP، فولدر لكل مقاس) |

Both message lines end with a full stop, as today's `T.names` does. `T.redo`, `T.redoWhy` and `T.redoFree` are the first note's.

## Rights

- **The customer:** her own order, with its key; her own list and photos only.
- **Management:** the step with «علينا إحنا», the charge line and every amount.
- **Operations** (`orders.work`, `production`): the step, the send and the check, with the names and photos and no amount; «علينا إحنا» is refused on the server (`ownerOnly`).
- **Finance:** reads the report with her ticks; no button, never opens the step.
- **The storekeeper and everyone else:** none of these screens.
- **The printer or workshop:** only the ticked names or photos, the kind of problem, never her note.

## Stock and charge (the first note's rules, for names and photos)

- **Stock.** The first note's `blanksOurs` decides. The sample's products take no blank of ours (paper at the printer or workshop), so the frames carry the words without «الخامة السادة» (`prb.remakeNoteNoBlank`, `house.paysHouseNoBlank`) and no blank becomes waste. Recipes are Management's data (`db.recipes`, `stock.planForItem`, `src/stock.js:339-350`): where one gives such a product a blank of ours, a ticked name is one piece of its own size and colour line and a photo's remade copies are pieces, and the first note's "Server" point 4 applies to them unchanged (only their blanks are waste; only their recipe is taken again). Production supplies are never named in this step: they count as spent the day they are handed over.
- **The charge.** The first note's "Server" point 6. The same maker pays: amount 0 with `redo: true`. «علينا إحنا»: `jobListCost` over the remade ones only: the ticked names, each at its own size's price, a pack counted by its copies as today (`src/app.js:11975-11980`); the ticked photos, each for its remade copies at its size's price (`:11979` reads the item's whole `photos` today). `remakeCharge` is unchanged and puts it on top of the first making. The step's charge line shows the same number; with two prices its bracket shows each group, as the first note's reading 5 (two photo sizes: «(١ × … + ١ × …)»); packs as its open point 15.
- **The customer** never pays for a remake, and does not send the faulty ones back.

## Pictures

All in `img/`, PNG at 2x, light theme. **Her side:** `r20-ar-360`, `r20-ar-360-scrolled`, `r21-en-360`, `r21-en-360-scrolled`, `r22-ar-360`, `r22-ar-360-unticked`, `r22-ar-360-scrolled`, `r23-ar-360`, `r23-ar-360-scrolled`. **Management's step:** `r24-ar-1366`, `r24-ar-360`, `r24-rowsend-ar-360`, `r24-end-ar-360`, `r25-ar-360`, `r25-end-ar-360`. **The message:** `r26-names-ar-360`, `r26-names-en-360`, `r26-photos-ar-360`, `r26-photos-en-360`. **The check:** `r27-ar-360`, `r27-one-ar-360`, `r27-end-ar-360`. **The queue row and the band:** `r28-row-ar-360`, `r28-band-ar-360`. **States:** `r29-twice`, `r29-longoff`, `r29-long`, `r29-thumb`, `r29-nomatch`, `r29-none`, `r29-noneend`, `r29-more`, `r29-moreend` (each `-ar-360`). The sheet he read: `sheet-r2.png`. The mock: `mock/pieces-shared.css` and `.js`; the scripts `mock/f-r2.js`, `mock/f-r23.js` and G's (`notes-G.md`, R2).

### Pictures that differ from what to build

1. **Every dashboard frame shows names of a delivered item.** The mock gave them; today's code gives none ((a) above).
2. **Her ticks, her report's line and the order-page line were put in by the mock:** today's code stores no pick. The thumbnails are real.
3. `r23` ticks seven names to show «و٤ كمان»; the story's two names are in r20 to r22 and r24.
4. `r26`: the dashed outlines and the grey box under the message are captions, not part of it. One file is shown; the maker gets every names file as today, each cut to those names.
5. `r24-ar-1366`: the charge line is below the fold; `r24-end-ar-360` shows it.
6. `r29-longoff` and `r29-long`: the long name fits in two lines in the dashboard dialog, so «…» never shows there. The rule still holds (checked in a narrower box).
7. `r28-row`: no «، » after the amber line, because the names end it on their own line. `r28-band`: «من أصل ٦٠ قطعة» counts pieces, as the first note.
8. `r25` and `r29-thumb`: photo 21's failed thumbnail is on purpose. The signed-in name was replaced by «الإدارة».
9. `r21`: Arabic names in the English line are joined by «، » on purpose.
10. In r24 and r25 the dialog's note says «القطع اللي هتختارها…» (pieces) for names and photos too: as drawn, kept.
11. `r23` and the card's step 6 show her lines with the earlier active words («بنعملهم تاني دلوقتي», «بنعمل تاني: …»): build the passive words ((f) above).
12. The makers' names in brackets and the amber «يتعاد» words were drawn before QA #347 went live: today the brackets stay with the name and the words are darker (`--tone-warn-ink`). Build today's.

## Our readings and forced choices (ours, not his words)

Settled in the spec and no longer ours alone ("Settled for the build note", ruling 27 a): how many names show before «و{n} كمان»; `remake.rowTicks`; the counted forms for her tracking line, card and e-mails; one list form for photos («الصور ٧، ١٢») everywhere. What stays ours (ruling 27 b), each not drawn:

1. The field shows for more than one piece: more than one name; more than one photo, or one photo with several copies.
2. The other names files keep `file.redoNames`'s lead with today's brackets (part 8).
3. «مشاكل العملاء»'s facts row with names, and the new parcel's card and box (parts 4 and 10).
4. `help.namesGone` also in Management's step when the names cannot be read.
5. A first check of a names list (part 9).
6. The server's refusals and the two request shapes ("Server" points 1 and 2); telling the two refusals apart by `redo.rows` / `redo.photos` (ruling 28 b); `remake.stillOut` unchanged for names and photos; a remake keeps the name as it read on the day it was ticked.

## Test list

### Her side

1. A names list of 60 at 360 px and 1366 px, Arabic and English: tick two, search, «اعرض ١٠ كمان», «كلهم فيهم المشكلة», «شيل الكل»; ticks survive the search and the paging; no sideways scroll; every target 44 px; «ابعت لإبداع» reachable.
2. **The biggest case:** 1,000 names; 100 photos; a photo with 50 copies (the stepper stops at 1 and at 50).
3. The same name twice; a 60-character name; a list with sizes and colours; a pack size.
4. A photo set: a photo with one copy has no stepper; with three it starts at 1; a failed thumbnail is tickable; the search takes «٧» and 7.
5. Nothing ticked: the error, the focus, nothing lost. The list cannot be read: `help.namesGone`.
6. The server refuses her pick ("Server" point 1): each case.
7. Her report card, the item's line, the card, the tracking line and the e-mails, for one and for several; the first 3 then «و٤ كمان»; a report from before this build.
8. One name; one photo with one copy: no field.

### Management's side, the server and the books

9. **A delivered item: the step shows all its names** (60, and 1,000), not none and not 200.
10. The step opens with her ticks and her copies; Management adds a photo: it starts at 1; «كلهم» on photos gives every copy; «شيل الكل» clears.
11. The total, the button and the toast in all four count forms, for names and photos; the copies rule in every place it names.
12. The server refuses, and nothing changes ("Server" point 2): each case; a tab left open from before the release gets `badRequest`. The same two names asked again while they are out: `remake.refused`. Other names of that item while they are out: `remake.stillOut`, the problem stays open, no e-mail (as the first note's tests 19 and 31).
13. The message and the maker's e-mail: only those names (10 then «و{n} كمان») or photos with sizes, copies only above 1; the kind only; `T.redoFree` only when the maker pays.
14. **The files: only those names, each with its own row number; only those photos, a folder per size, the remade copies.** The whole set's kept file is never served for a remake; a first making still gets the whole files.
15. The charge: two names at the maker's cost add nothing; at our cost they add two names' price, not 60; two photos of two sizes are priced each at its size; a pack size by its pack. The step's line equals what the send records. `test/acct-remake-330.test.js` still passes.
16. Operations sees no amount; Finance has no button; «علينا إحنا» from Operations is refused.
17. The queue row, the band (10 names), the check dialog: a first making (all rows, none ticked) and a remake found faulty again (only the remade ones, a photo up to its remade copies).
18. A product whose recipe takes a blank of ours: only the ticked names' blanks are waste.
19. A remake while the first parcel is on its way: as the first note's test 30.
20. Keyboard and screen reader: the row is the label; the note is announced; the stepper's buttons are named with the photo; Escape saves nothing.
21. **The first note's tests 3 and 21 change:** a names list and a photo set now get the field and the ticks.

## Open technical points for the main chat

1. **The request's field names** (`rows` / `photos`, `redoRows` / `redoPhotos`) are yours. *We recommend one shape for her report and for the remake.*
2. **Where the rows come from** ("Server" point 3). *We recommend a small answer of its own per item, asked when the form or the step opens: adding 1,000 names to every item of every dashboard list would be heavy, and the editor's route carries far more than the names.*
3. **The names files from a list of rows: work for the «editor» chat** ((c) above). `makeMergeFile` is in `src/app.js`, but the rows are cut in `src/merge.js` (`rangeOf`, `:128-132`; `writePdf`, `:135-138`; `writeZipOfPdfs`, `:231-232`; `writeZipOfNames`, `:247-255`; the list's numbers, `:279`), which is the «editor» chat's file (`docs/handoff/editor.md:60`; the owner's rule of 5 Dec: the main chat no longer edits it and asks with an issue). *We recommend one issue to that chat for one change: `rows` / `only` also take a list of row indexes, and the list file keeps each row's own number. Everything else in this note stays the main chat's.*
4. **A list corrected after the order** is a new design version (`src/app.js:875-876`), and a row's index may then be another name. *We recommend storing the design's version with the ticks and refusing a remake (with `remake.refused`) when it changed since her report; her card keeps the names as they read.*
5. **A planned names list** is split by ranges of rows, and today a remake from «مشاكل العملاء» resets every job (`src/app.js:10325`). *We recommend each job gets only the ticked rows inside its own range, as the first note's open point 6; the rest is Part B.*
6. **The dashboard's search over every cell.** The team can already download the whole list (`merge-csv`, `admin.js:1115`), so nothing new is shown. *If you would rather not put every cell in the page, search on the server; the result must be the same.*
7. **Counted names, photos and copies on the server** (her e-mails, the maker's message). *We recommend the four Arabic forms written as `orderPieces` writes them for pieces (`src/dispatch.js:141`, through `arPieces`, `:203`), with the words of `buy.names.*`, `admin.photos.*` and `qty.copies.*`.*
8. The first note's open points 5 and 12 (both decided by Management), 8, 9, 10, 13 and 14 apply here as written.

## What it does not cover

- **The same step at «عند المطابع والورش» and in a work plan's part** is not in the sections above: it is Part B below.
- Clothing and every product without a names list: the first note.
- Anything in the editor, the names list's upload, or the photo product's own pages.
- A change to what a remake costs, to who pays, or to the customer's 7 days.
- New words for the customer beyond the tables above.

## Wording rules this file keeps

Plain English. «المطبعة / الورشة» (“the printer or workshop”) for whoever makes the work; «مورد» only for sellers of blanks, production supplies and packaging, and it does not appear here. Blanks («خامات سادة») and production supplies («مستلزمات إنتاج») are never one word. Prepayment only; nothing made in house; nothing made without a customer's order. Arabic in «…», English in “…”; counts in four forms; no «·» beside Arabic digits.

## Checked before sending

- **Design QA:** `qa-verdict-r2.md`: pass with fixes, then its re-confirmation: **pass** (rulings 20 and 21 applied). Design system: `ds-check.md` "R2" before drawing (ruling 18), `ds-consistency.md` "R2 frames": consistent with fixes, all fixed.
- **Tree:** the design is on `uiux/design-work` (its head when posted). The live code read is `src/` and `public/` as they stand after the live branch was merged into `uiux/design-work` on 5 Dec 2026 at 23:45 Cairo time (merge `8dc1446c`; the site code last changed by `77bc0b44`). Every file and line in this note was read again in that tree after the merge, each by its content.
- **Against the first note as posted** (#337, 6 Dec 2026, 00:12 Cairo time): the same keys, the same server answers (`remakePieces`, `remakeStillOut`, `badRequest`), its parts, "Server" points, tests and open points by their numbers there.
- **Not run:** what the server does is from reading the code. Context7 could not connect (proxy 403); nothing here depends on a library.
- No sign-in words, keys, links or customers' data: POD-1003, the names, “Cairo Print House” and the photos are made up or the site's own samples. Nothing was posted, committed or pushed; `src/` and `public/` were not edited.

## Part B: the same step at «عند المطابع والورش» and in a work plan's part (card R1)

**For the main chat.** This part puts the piece step of the first note (`handoff.md`, posted on #337 on 6 Dec 2026 at 00:12 Cairo time as `handoff-1-customer.md` and `handoff-2-management.md`; "the first note" below) into the two other dialogs where a job that came back is refused: **dialog A**, «عند المطابع والورش» → «فيها مشكلة», and **dialog B**, a work plan's part in «الإنتاج» → «فيها مشكلة». It also gives dialog A the question «على حساب مين؟» (R0's box (c)). It lifts the second line of the first note's "Approved, not in this note". It uses the first note's field `.ask-pieces`, its dialog rule `pieces-fit`, its `redoPieces`, its `remake.*` words and its "Server" points 2 to 8 as they are, and, for a names list or a photo set, the tick list of names lists and photo sets (card R2: the first part of this note, `handoff-r2-1.md`; "R2's note" below). Nothing here is the editor's.

**Approved by the owner.** On the first sheet (5 Dec 2026, 19:02 Cairo: "A. Yes for all and make the sample photo room") he said yes to card R1, the piece step at the check, at «عند المطابع والورش» and in a work plan's part, and to R0's box (c), «عند المطابع والورش» asks who pays (ruling 23 a). Only the check card was drawn then. The picture of the other two places (`sheet-r1b.html`; `sheet-r1b-part1.png`, `sheet-r1b-part2.png`; text in `cards-r1b.md`, quoted below) was shown to him on 5 Dec 2026 at 20:10 Cairo time, not as a question: "Drawn as you approved. Say if anything here is not what you meant." **That showing is not a new yes, and no answer to it is recorded** (`owner-answers.md`, read on 6 Dec after his answers of 00:00). The two new notes in it are forced words (ruling 24 a, 26 c); he has seen them in that picture.

**Sources, in order of authority:** this part > `cards-r1b.md` > `rulings.md` 23 a, 24, 26 and 27 d > `ux-spec.md` section 12 (12.1 to 12.7) > `ds-consistency.md` "r30–r38" (consistent) > `qa-verdict-r30.md` (pass with fixes, re-confirmed: pass) > `mock/`. The frames are `img/r30*` to `img/r38*`.

### The card as he read it (`cards-r1b.md`, in full)

> **R1b. The same piece step in the two other places: «عند المطابع والورش» → «فيها مشكلة», and a work plan's part in «الإنتاج» → «فيها مشكلة»**
>
> On card R1 you said yes to the piece step in these two places too, and to «عند المطابع والورش» asking who pays (R0, box (c)). Only the check was drawn then. This is the picture of the other two, with today's titles and buttons kept.
>
> **Before (today):** each of these two «فيها مشكلة» windows sends the whole job back, all of it, even when only 2 pieces are faulty. (No picture: the before is today's window as it is.)
>
> **After** (sample: the 23-shirt order at Cairo Print House, as if it happened at the first check, «لو ده حصل في أول فحص»):
>
> 1. **At «عند المطابع والورش»:** the problem, then «أنهي قطع تتعمل تاني؟»: black M ×2 chosen, «هتتعمل تاني: قطعتين من ٢٣».
> 2. **The same window, further down:** «على حساب مين؟» with the printer or workshop chosen, Management's line «الحساب: مفيش، Cairo Print House هتعملهم تاني ببلاش», and today's button «رجّعها للإنتاج».
> 3. **A job that is part of a work plan:** only that part's pieces show (navy, red, grey), «هتتعمل تاني: قطعة واحدة من ٨», and today's button «رجّعها تتبعت تاني».
> 4. **A work plan's part in «الإنتاج»:** today's title and button «فيها مشكلة», only that part's pieces, «هتتعمل تاني: قطعتين من ١٥», then «على حساب مين؟».
>
> **New words, because today's note would no longer be true** (today it says the whole job goes back):
> - «القطع اللي هتختارها هترجع للإنتاج تتعمل تاني، والسبب ده هيتسجل. الباقي يتحسب سليم.»
>   "The pieces you choose go back to Production to be made again, with this reason. The rest count as fine."
> - «القطع اللي هتختارها من الدفعة دي هترجع لخطة الشغل عشان تتبعت تاني، والسبب ده هيتسجل. باقي الدفعة يتحسب سليم، وباقي الخطة زي ما هو.»
>   "The pieces you choose from this part go back to the work plan to be sent again, with this reason. The rest of this part counts as fine; the rest of the plan stays as it is."
>
> **Good to know:**
> - Operations does not see «علينا إحنا» or the charge line.
> - One piece (a mug) gets only the who-pays question, nothing else new.
> - Names lists and photo sets use the ticks of card R2 here too (not drawn again).
>
> Drawn as you approved. Say if anything here is not what you meant.
>
> **Pictures** (in order, Arabic, phone width): 1. `r30-ar-360.png`: «عند المطابع والورش», the pieces chosen · 2. `r31-ar-360.png`: its foot, «على حساب مين؟» and Management's charge line · 3. `r33-ar-360.png`: a work plan's job, only that part's pieces · 4. `r34-ar-360.png`: a work plan's part in «الإنتاج», «فيها مشكلة». Caption for all four: «لو ده حصل في أول فحص» / "If this happened at the first check".

### Today (read in the merged tree)

- **Dialog A.** On a job that is back and not waiting for the storekeeper's count, «عند المطابع والورش» shows «سليمة ✓» and «فيها مشكلة» (`hj.a.ok`, `hj.a.bad`, `public/js/admin-house-jobs.js:553`), to whoever has `production` (`work()`, `:593`). «فيها مشكلة» runs `checkBad` (`:844-856`): the dashboard's `askForm` (`:850`) with the title `hj.bad.title`, the note `hj.bad.note` (a plan's job: `hj.bad.notePlan`), one text box `hj.bad.label` of 300 characters, the button `hj.bad.ok` (a plan's job: `hj.bad.okPlan`); an empty reason shows `hj.bad.empty`. It then sends, for a plan's job, `POST /api/admin/items/:itemId/jobs/:jobId/check` with `{ ok: false, reason }` (`:854`), and for any other item `PATCH /api/admin/items/:itemId` with `{ status: 'queued', redoReason }` (`:855`). **Neither carries `redoPays`,** so the server always records the printer or workshop as paying; the module is not given `paysField` (`AdminHouseJobs.init`, `public/js/admin.js:5405`; «مشاكل العملاء» gets it, `:5413`). Toasts: `hj.done.redo`, `hj.done.jobRedo`. A refusal is said in a toast and kept above the job's buttons until the next action (`act`, `:806-827`; `hj-failed`, `:554`). Words: `public/js/i18n-admin-house-jobs.js:105`, `:198-204`, `:210`, `:213`.
- **Dialog B.** In «الإنتاج», a plan's cell whose job is back shows «سليمة ✓» and «فيها مشكلة» (`plan.ok`, `plan.redo`, `public/js/admin.js:2666`; `can('production')`, `:2658`). «فيها مشكلة» opens `askForm` (`:2838`) with the title and the button `plan.redo`, the note `plan.redoAsk`, a one-line field `plan.redoLabel`, and `paysField` with that job's own printer or workshop; an empty reason shows `plan.redoAsk` again. It sends `POST …/jobs/:jobId/check` with `{ ok: false, reason, redoPays }` (`:2840`). Toast `plan.toRedo` (`:2844`); a refusal is a toast (`:2847`). The cell then reads `plan.redoneFor` «هتتعمل تاني: {why}» and can be sent again (`:2681`). Words: `public/js/i18n.js:1861-1864`, `:1868`.
- **The server, a plan's job** (`src/app.js:6775-6805`; right `production`, `src/roles.js:209`): reads at most 2 kb (`:6775`); a problem needs a reason (400 `redoReason`, `:6779`); `redoPays` is the printer's or workshop's unless it says `us` (`:6781`), and `us` from anyone but Management is refused (403 `ownerOnly`, `:6782`); the job must still be "back" (409 `jobMoved`, `:6790`) and not waiting for the count (409 `waitsCount`, `:6791`). Then the trip is kept as "redo" (`:6793-6795`), the job is free to be sent again (`:6796`) and gets a `redos` entry `{ at, by, houseId, houseName, reason, pays }` (`:6801`). **Nothing says which pieces:** the next send of that job takes the whole part again: its lines for the message (`plans.partLines`, `src/plans.js:109-113`, used at `src/app.js:12316`), for the charge (`jobListCost`, `:11974`) and for the storekeeper's slip (`whJobArgs`, `:9760-9766`). The charge of that send reads the job's own last redo (`sendRecord`, `:12340-12344`): the same maker, not «علينا إحنا» → amount 0. The part's next step waits until this job is checked fine (`canSend`, `src/plans.js:99-103`).
- **The server, any other item** (`PATCH`, the check branch, `src/app.js:10339-10350`; right `production`, `src/roles.js:193`): the first note's part 10 and "Server" point 2. It is the same request the check card in «الإنتاج» sends, without `redoPays`.

### What to build

**B1. Dialog A, an item with no work plan** (r30, r31, r32, r36, r37, r38). Top to bottom:

1. The title `hj.bad.title` «إيه المشكلة؟», as today.
2. The note: **`hj.bad.notePieces`** (forced, new) when the pieces field shows. One piece or one pack: today's `hj.bad.note`.
3. The reason box `hj.bad.label`, as today (a text box, 300 characters).
4. **The pieces field,** the first note's `.ask-pieces` (its part 5): legend `remake.which` «أنهي قطع تتعمل تاني؟», hint `remake.whichHint`, one row for every line of the item, each from 0 up to its ordered count, **nothing chosen at first** (as the check card, the first note's part 10). Under the rows `remake.none` «لسه ما اخترتش ولا قطعة من ٢٣», then `remake.total` «هتتعمل تاني: قطعتين من ٢٣». When the job is itself a remake of some pieces: only those lines, up to the remade counts, with `remake.totalRemade` (the first note's part 10).
5. **«على حساب مين؟»** (new in this dialog, R0's box (c)): `paysField` with the job's own printer or workshop, the same radio as «مشاكل العملاء» and dialog B. Pass `paysField` to `AdminHouseJobs.init` as it is passed to `AdminProblems.init`. With no blank of ours the first choice reads `house.paysHouseNoBlank` (the first note's part 6, point 6).
6. **The charge line,** Management only, the first note's `remake.cost.*` (its part 6, point 7): «الحساب: مفيش، Cairo Print House هتعملهم تاني ببلاش», or the amount when «علينا إحنا» is chosen. **Only when the pieces field shows.**
7. The button `hj.bad.ok` «رجّعها للإنتاج», as today.
8. The dialog takes the first note's rule `pieces-fit` (it scrolls; its buttons stay in view).
9. Pressing the button: an empty reason shows `hj.bad.empty`; nothing chosen shows `remake.pickOne`; both failing: the reason's sentence first, then `remake.pickOne`, in the dialog's one message line, and the focus goes to the first failing field (r37).
10. Saved: today's toast `hj.done.redo`; the job leaves the list as today; in «الإنتاج» the queue row reads as the first note's part 7 (`remake.row`, and `remake.rest` for the good ones).

**One piece or one pack** (r36): today's dialog with «على حساب مين؟» added and nothing else: no pieces field, no charge line, today's note (ruling 26 a).

**B2. Dialog A, a job of a work plan** (r33, r38-plan). As B1, with these differences:

1. The note: **`hj.bad.notePlanPieces`** (forced, new) when the pieces field shows. A part of one piece: today's `hj.bad.notePlan`.
2. The rows are **only that part's lines,** each up to the part's count (`plans.partLines`): part B of the sample shows navy, red and heather, «هتتعمل تاني: قطعة واحدة من ٨».
3. **No `remake.whichHint`** under the legend here (ruling 26 b): the note above already says where the pieces go.
4. «على حساب مين؟» names that job's own printer or workshop (a plan can have two).
5. The button `hj.bad.okPlan` «رجّعها تتبعت تاني»; the toast `hj.done.jobRedo`. Both as today.

**B3. Dialog B, a work plan's part in «الإنتاج»** (r34, r35). Top to bottom:

1. The title `plan.redo` «فيها مشكلة» and the note `plan.redoAsk` «فيها إيه؟ هتتبعت تاني.», as today (the note does not say "all", so it stays).
2. The reason, today's one-line field `plan.redoLabel`.
3. The pieces field: `remake.which`, `remake.whichHint`, that part's lines only, up to the part's counts: «هتتعمل تاني: قطعتين من ١٥».
4. Today's `paysField`, then the charge line (Management only, only with the pieces field).
5. The button `plan.redo`, as today. An empty reason shows `plan.redoAsk`, then `remake.pickOne`, as B1 point 9.
6. Saved: today's toast `plan.toRedo`. The cell keeps today's `plan.redoneFor` line and can be sent again; beside it the chosen pieces and the good ones are said with the first note's `remake.row` and `remake.rest` (ours, not drawn: open point 13).

**In both dialogs, for a plan's part:** the pieces not chosen count as checked fine. Only the chosen ones go back to the plan to be sent again, to that step's printer or workshop; the plan's other parts stay as they are.

### What each dialog sends

| Place | Today | After |
|---|---|---|
| A, an item with no plan | `PATCH /api/admin/items/:itemId` `{ status: 'queued', redoReason }` | the same, with `redoPays` and `redoPieces: [{ key, qty }]` |
| A, a plan's job | `POST …/jobs/:jobId/check` `{ ok: false, reason }` | the same, with `redoPays` and `redoPieces` |
| B, a plan's part | `POST …/jobs/:jobId/check` `{ ok: false, reason, redoPays }` | the same, with `redoPieces` |
| The check card in «الإنتاج» (the first note's part 10) | `PATCH …` `{ status: 'queued', from, redoReason, redoPays }` | the same, with `redoPieces` |

`redoPays` is `'us'` or `'house'` from the radio, as dialog B sends it today. One piece or one pack: no `redoPieces`. A names list or a photo set: R2's note's `redoRows` / `redoPhotos` in its place.

### Server

Points 7 to 15: the numbers go on from the first part's "Server" (1 to 6), and so do "Our readings" (7 to 11), the tests (22 to 38) and the open points (9 to 15) below.

7. **An item with no plan** (dialog A): nothing beyond the first note. Its `PATCH` check branch already takes `redoPays`; `redoPieces` there is the first note's "Server" point 2, with its rule "the item has not moved" (dialog A sends no `from` today).
8. **A plan's job** (`POST …/jobs/:jobId/check`, both dialogs) takes `redoPieces: [{ key, qty }]`, keyed by the item's lines as in the first note. Checked on the server, whatever the screen sent: every key is a line of **this job's part**; each `qty` is a whole number, at most the part's count for that line (packs: whole packs); at least one piece; when the job is itself a remake of some pieces, the keys are within them and each `qty` at most its remade count. A check that fails changes nothing and answers 409 `remakePieces` with `remake.refused`, as the first note (`remakeStillOut` never comes from these two dialogs: it is «مشاكل العملاء»'s); today's `redoReason`, `ownerOnly`, `jobMoved` and `waitsCount` stay as they are and come first.
9. **Stored** on the job's own `redos` entry as `pieces`, beside `reason` and `pays`, and sent to the dashboard with the job, so the cell, the queue row and the next check can read them.
10. **The next send of that job is cut to those pieces:** the message's lines and `T.redo` lines (the first note's part 8), the files as today, the storekeeper's hand-over slip (`whJobArgs`) and the charge (`jobListCost` over those pieces when «علينا إحنا»; the same maker paying: amount 0 with `redo: true`, as today).
11. **The good pieces of the part** are kept as checked fine. When the remade ones come back, the check shows only them (the first note's part 9 band; faulty again: its part 10), and a fine check finishes the job for the whole part. The part's next step goes for the whole part then, not before (open point 11).
12. **No `redoPieces`** in a request for a part of more than one piece: the whole of what came back, as today (the first note's "Server" point 2, last line): a tab left open from before the release must go on working at the check.
13. **The request's size.** The route reads 2 kb today (`src/app.js:6775`; `src/roles.js:209`). An item may have up to 80 lines (`src/app.js:2199`, `qtyBad`), and a 300-character Arabic reason alone is about 600 bytes: `redoPieces` for many lines does not fit, and R2's note's `redoRows` for a long names list never does. Give this route the 8 kb her report's route has (`src/app.js:5582`).
14. **Stock.** At a check the blanks handed over are settled by the storekeeper's return note, as today (the first note's "Server" point 4, second line). Only the new hand-over changes: it counts the remade pieces.
15. **Rights:** `production` on both routes, as today. «علينا إحنا» stays Management's alone on both (`ownerOnly`); dialog A now sends `redoPays`, so that refusal can reach it: show it where A shows a refusal today.

### Names lists and photo sets in these two dialogs

Not drawn here (ruling 26 e): the same field as R2's note's part 5, as it stands at the check (its part 9): the tick list in place of the steppers, `remake.whichNames` / `remake.whichPhotos`, **nothing ticked at first**, a photo ticked here starts at 1 copy, the search above 10 rows, `remake.noneNames` / `remake.nonePhotos` until something is ticked, and `help.pickNames` / `help.pickPhotos` when the button is pressed with nothing ticked. The requests carry `redoRows` / `redoPhotos`. **A part of a names list shows only its own rows** (`plans.partRows`, `src/plans.js:120-129`), each with its number in the whole list. Borrow r24, r25 and r29; a remake that is faulty again: r27.

### States

| State | Dialog A | Dialog B |
|---|---|---|
| One piece or one pack | Today's note, no pieces field, no charge line; «على حساب مين؟» added (r36) | Today's dialog |
| Nothing chosen | `remake.none`; the button keeps its words; pressed: `remake.pickOne` (after `hj.bad.empty` when the reason is empty too) (r37) | The same, after `plan.redoAsk`. Not drawn: as r37 |
| All chosen | `remake.total` «… ٢٣ قطعة من ٢٣»; the whole job goes back, as today. Not drawn: as r30 | The whole part, as today. Not drawn: as r34 |
| A names list or a photo set | R2's ticks, none ticked. Not drawn: as r24, r25, r29 | The same, that part's rows only |
| Faulty again (the job is itself a remake) | Only the remade lines, `remake.totalRemade`. Not drawn: as r18; names as r27 | The same |
| Operations | The radio with the printer or workshop only; no «علينا إحنا», no charge line (r32) | The same. Not drawn: as r32 inside r34 |
| No `production` | No buttons, as today (`hj.readOnly`) | No buttons, as today |
| The server refuses | The server's sentence where A shows a refusal today: the toast, and the line above the job's buttons. `remake.refused` names «فيها مشكلة». Not drawn: as r9 | The toast, as today |
| `jobMoved`, `waitsCount`, offline, loading | As today | As today |
| The biggest case | 80 lines: the rows scroll inside the dialog (`pieces-fit`), the buttons stay in view. Not drawn (the frames show 10 lines) | The same |
| Undo | None today in either dialog, and none added (the first note's open point 9 is about the check card's toast) | The same |

### Wording

**New, forced** (ruling 24 a, 26 c; `public/js/i18n-admin-house-jobs.js`; drawn in r30, r33, r38; shown to Management in the picture of 20:10):

| Key | English | Arabic |
|---|---|---|
| `hj.bad.notePieces` | The pieces you choose go back to Production to be made again, with this reason. The rest count as fine. | القطع اللي هتختارها هترجع للإنتاج تتعمل تاني، والسبب ده هيتسجل. الباقي يتحسب سليم. |
| `hj.bad.notePlanPieces` | The pieces you choose from this part go back to the work plan to be sent again, with this reason. The rest of this part counts as fine; the rest of the plan stays as it is. | القطع اللي هتختارها من الدفعة دي هترجع لخطة الشغل عشان تتبعت تاني، والسبب ده هيتسجل. باقي الدفعة يتحسب سليم، وباقي الخطة زي ما هو. |

They show only with the pieces field. Today's `hj.bad.note` and `hj.bad.notePlan` stay for one piece.

**Today's words, untouched:** `hj.a.bad`, `hj.bad.title`, `hj.bad.note`, `hj.bad.notePlan`, `hj.bad.label`, `hj.bad.ok`, `hj.bad.okPlan`, `hj.bad.empty`, `hj.done.redo`, `hj.done.jobRedo`; `plan.redo`, `plan.redoAsk`, `plan.redoLabel`, `plan.toRedo`, `plan.redoneFor`.

**Three families of titles and buttons.** The three places that refuse a job each have their own words today. All are kept; change none of them alone:

| Place | Title | Button |
|---|---|---|
| A, «عند المطابع والورش» | `hj.bad.title` «إيه المشكلة؟» / “What is the problem?” | `hj.bad.ok` «رجّعها للإنتاج» / “Back to Production”; a plan's job: `hj.bad.okPlan` «رجّعها تتبعت تاني» / “Back to be sent again” |
| B, a plan's part in «الإنتاج» | `plan.redo` «فيها مشكلة» / “Problem” | `plan.redo` «فيها مشكلة» / “Problem” |
| The check card in «الإنتاج» | `house.redoAsk` «إيه المشكلة فيه؟ (Cairo Print House)» / “What was wrong with it? (Cairo Print House)” | `house.redo` «فيه مشكلة: يتعاد» / “Problem: redo it” (`public/js/i18n.js:1988-1989`) |

**Reused, no new words:** from the first note `remake.which`, `remake.whichHint`, `remake.total`, `remake.totalRemade`, `remake.none`, `remake.pickOne`, `remake.cost.*`, `remake.refused`, `remake.row`, `remake.rest`, `remake.ofN`, `remake.less`, `remake.more`, the pack words, `house.paysHouseNoBlank`; today's `house.paysWho`, `house.paysHouse`, `house.paysHouseAny`, `house.paysUs` (`public/js/i18n.js:1992-1995`); from R2's note `remake.whichNames`, `remake.whichPhotos`, `remake.noneNames`, `remake.nonePhotos`, `help.pickNames`, `help.pickPhotos`. `remake.refused` names the button of the screen the request came from: here «فيها مشكلة» (`hj.a.bad` in A, `plan.redo` in B).

### Rights

- **Management:** both dialogs, «علينا إحنا», the charge line.
- **Operations** (`production`, no amounts): both dialogs, the pieces field, the radio with the printer or workshop only; no «علينا إحنا», no charge line, no amount anywhere (r32).
- **Anyone without `production`:** no «فيها مشكلة» button, as today.
- **The storekeeper:** sees none of this; only the smaller count on the hand-over slip for the remade pieces.

### Pictures

All in `img/`. Sample: the first note's 23-shirt order at Cairo Print House, told as if it were found at the first check; the frames carry no caption; the card and its sheet say «لو ده حصل في أول فحص» / “If this happened at the first check”.

- **A, an item with no plan:** `r30-ar-360` (the reason, black M ×2 chosen, `hj.bad.notePieces`) · `r31-ar-360` (its foot: «على حساب مين؟», the charge line, «رجّعها للإنتاج») · `r32-ar-360`, `r32-top-ar-360` (Operations) · `r36-ar-360` (one mug) · `r37-ar-360`, `r37-top-ar-360` (both errors) · `r38-en-360`, `r38-end-en-360` (English).
- **A, a plan's job:** `r33-ar-360`, `r33-end-ar-360` · `r38-plan-en-360`, `r38-plan-end-en-360`.
- **B:** `r34-ar-360`, `r34-end-ar-360` · `r35-ar-1366`, `r35-end-ar-1366`.

**Not drawn** (each borrows a drawn part; ruling 26 d): B as Operations ← r32 inside r34 · B with nothing chosen ← r37 · all chosen, A and B ← r30, r34 · a names list or a photo set, A and B ← r24, r25, r29 · faulty again, A and B ← r18, r27 · the server's refusal ← r9.

**Pictures that differ from what to build:**

1. The sample plan is made up: part A (white and black) at Cairo Print House and part B (navy, red, heather) at “Lotus Lane Print Workshop”, a made-up second workshop.
2. The pieces, the radio in dialog A and the charge line were put into today's dialogs by the mock: today's code has none of them there.
3. `r35`: the page behind the dialog is today's «الإنتاج» as it is; only the dialog is new.
4. `r32-top` was taken part-way down the dialog; `r32` is the frame to build from.
5. `r36` shows `house.paysHouse` with «الخامة السادة» (a mug takes a blank of ours); a product with no blank of ours reads `house.paysHouseNoBlank`.
6. In the Arabic frames the printer's or workshop's name wraps inside its brackets at 360 px («(Cairo Print» on one line, «House)» on the next), as `paysField` wrote it when the frames were made. Since QA #347 (live) the name and its brackets are isolated together, so the brackets no longer part from the name. Build today's.
7. The caption is not part of any screen.

### Our readings and forced choices (ours, not his words)

7. The two notes `hj.bad.notePieces` and `hj.bad.notePlanPieces`: forced, accepted by rulings 24 a and 26 c, shown to him in the picture.
8. No charge line for one piece (ruling 26 a). A one-piece charge line for Management when «علينا إحنا» is chosen was suggested in the design-system look; it is **not part of this design**.
9. Names lists and photo sets in these two dialogs follow from R1 and R2 together and were not drawn again (ruling 26 e).
10. The six states with no frame, each built from the frame it borrows (ruling 26 d).
11. After saving in dialog B, the cell says the chosen pieces and the good ones with `remake.row` and `remake.rest`: our reading of "the cell shows the chosen pieces waiting to be sent again and the rest checked"; not drawn.

### Test list

22. A, an item of 23 pieces in several lines: the field shows every line at 0; `remake.none`; choosing black M ×2 gives «هتتعمل تاني: قطعتين من ٢٣»; the note is `hj.bad.notePieces`; the button still reads «رجّعها للإنتاج».
23. A sends `redoPays` and `redoPieces`; only 2 go back; the queue row reads `remake.row` with `remake.rest` «سليم ٢١ من ٢٣، والباقي بيتعاد».
24. A, one mug: today's note, no field, no charge line, «على حساب مين؟» shown; the request has `redoPays` and no `redoPieces`.
25. A as Operations: the radio has one choice, no charge line; a forged `redoPays: 'us'` answers 403 `ownerOnly` on both routes and nothing changes.
26. A as Management, «علينا إحنا»: the charge line shows the amount for the chosen pieces only, and the next send records the same amount.
27. A, both empty: `hj.bad.empty` first, then `remake.pickOne`, in one message line; the focus is on the reason box.
28. A, a plan's job: only that part's lines; no hint under the legend; the note is `hj.bad.notePlanPieces`; the button reads «رجّعها تتبعت تاني»; the radio names that job's own printer or workshop.
29. B: the title and button read «فيها مشكلة»; the note is today's; that part's lines only; `plan.redoAsk` then `remake.pickOne` when both are empty.
30. The job's route refuses, with 409 `remakePieces` (`remake.refused`) and nothing changed: a key outside the part; more than the part's count; more than the remade count when faulty again; part of a pack; no piece at all. `jobMoved` and `waitsCount` still answer as today.
31. A plan's job with 1 of 8 chosen: the next send's message, hand-over slip and charge count 1, not 8; the same maker paying: amount 0 with `redo: true`; «علينا إحنا»: one piece's price.
32. The 7 good pieces stay checked; when the 1 comes back the check shows only it; checked fine, the job is done and the next step can go for all 8.
33. Faulty again in A and in B: only the remade lines show, with `remake.totalRemade`.
34. A request with no `redoPieces` for a part of 8: the whole part goes back, as today.
35. A names list split into two parts, in A and in B: only that part's names, none ticked; ticking 2 sends `redoRows`; a list of 1,000 rows fits the request.
36. All chosen in A and in B: the same as today's whole job or whole part.
37. Today's tests of both dialogs, of the job check route and `test/acct-remake-330.test.js` still pass; the three families of titles and buttons read exactly as today.
38. At 360 px and at 1366 px, Arabic and English: the dialog scrolls, its buttons stay in view, every target is 44 px, nothing overflows sideways.

### Open technical points for the main chat (ours, with a recommendation)

9. **`paysField` reaches «عند المطابع والورش»** only if `AdminHouseJobs.init` is given it (`public/js/admin.js:5405`). *Pass it as `AdminProblems.init` gets it (`:5413`).*
10. **The route's 2 kb** ("Server" point 13). *Raise it to 8 kb.*
11. **A part's next step while some of its pieces are made again.** *We recommend it waits: the good pieces stay with us, and the whole part goes to its next step together once the remade ones are checked fine. Sending the good ones ahead would split the part, which was not designed.* How the server keeps "checked fine" for some pieces of a job is yours (the first note's open point 13 is the same question for an item with no plan).
12. **A photo set cut into parts** has no photos of its own per part (a part is a count of a line, not a list of photos). *We recommend the dialog shows every photo of the set, and the server holds the ticked copies to the part's count.* A names list has `plans.partRows`.
13. **The cell after saving in dialog B** ("Our readings" 11). *Recommended; not drawn.*
14. **No undo** in either dialog today, and none here. *If the check card's undo is kept by piece (the first note's open point 9), the same could come here later; not part of this design.*
15. **A refusal in dialog A** closes the dialog today and shows on the list. *Keep that; the words are the server's.*

### What this part does not cover

- The check card in «الإنتاج»: the first note's part 10.
- «اعملها تاني» in «مشاكل العملاء», her pages, the send's message, the stock and the books: the first note. Names lists and photo sets everywhere else: R2's note.
- A one-piece charge line; an undo; any change to the titles, buttons, labels or toasts of the three places.
- A change to what a remake costs or to who may choose «علينا إحنا».

### Wording rules this part keeps

Plain English. «المطبعة / الورشة» (“the printer or workshop”) for whoever makes the work; «مورد» only for sellers of blanks, production supplies and packaging, and it does not appear here. Blanks («خامات سادة») and production supplies («مستلزمات إنتاج») are never one word. Prepayment only; nothing made in house; nothing made without a customer's order. Arabic in «…», English in “…”; counts in four forms; no «·» beside Arabic digits.

### Checked before sending

- **Design QA:** `qa-verdict-r30.md`: pass with fixes, then re-confirmed: **pass**. Design system: `ds-consistency.md` "r30–r38": consistent. Rulings 23 a, 24, 26 and 27 d applied.
- **Tree:** the live code read is `src/` and `public/` as they stand after the live branch was merged into `uiux/design-work` on 5 Dec 2026 at 23:45 Cairo time (merge `8dc1446c`; the site code last changed by `77bc0b44`). Every file and line in this part was read in that tree, each by its content.
- **Not run:** what the server does is from reading the code. Context7 could not connect (proxy 403); nothing here depends on a library.
- No sign-in words, keys, links or customers' data: the order, the names, “Cairo Print House” and “Lotus Lane Print Workshop” are made up. Nothing was posted, committed or pushed; `src/` and `public/` were not edited.
