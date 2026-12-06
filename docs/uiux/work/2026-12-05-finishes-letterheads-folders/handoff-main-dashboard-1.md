# Build file for the main chat: finishes on letterheads and folders, the dashboard side (#340), file 1 of 2

**For the main chat (account 1).** Written by the UI/UX account, 6 Dec 2026. Task `2026-12-05-finishes-letterheads-folders`, branch `uiux/design-work`, folder `docs/uiux/work/2026-12-05-finishes-letterheads-folders/`. Pictures are under `img/` in that folder. This is file 1 of 2 (parts a to c). File 2 has parts d to g and the words for them. Each stands on its own. The customer's side (editor, preview, cart, proof) has its own build file; this one is the dashboard only. Nobody on the UI/UX account edits `src/` or `public/`.

**Build it switched off.** Everything below ships behind a switch that is off. It goes live only after the main chat's full test gate and Management's own test on real phones (his words on the preview: it must "show well in editor and in preview").

## 1. Management's approval

- **Approved:** 6 Dec 2026, 02:43 Cairo time. His words: **"Yes and do recommended for all"**. The pictures: yes. Questions 22 to 34: as recommended, yes to each. Recorded in `owner-answers.md`; `sheet-questions.md` maps the sheet's numbers to the spec's.
- He said first: "A yes on the pictures approves the design only; I'll ask 'send it?' separately before anything goes to the builders." At 02:46 he added: "Send it when finished and checked". So this file goes to you.
- **30 (spec M5):** the black folder card is counted as a blank («خامة سادة»), not as a production supply («مستلزمات إنتاج»).
- **31 (M3):** when a second workshop spoils sheets another printer printed, the reprint is taken off what we owe the workshop that spoiled them.
- **32 (M2):** every letterhead or folder with a finish, and every black folder, stops at «المراجعة» for the team's look.
- **33 (M4):** finish selling prices (and days, only if a quote adds any) are written in from the printer's quote for now; a screen to change them later comes as its own picture.
- **34 (M1):** a finish may be done at a different printer or workshop than the printing: a step added in the work plan, a new step kind «تشطيبات», and a remake that can start again from the first step.

Nothing else is approved here. Do not add anything that is not in this file.

## 2. Rules that hold in every part

- Nothing is printed in house. Every job goes to a printer or workshop and comes back to us to be checked; only the customer places a finish, in the editor. "Let our team place it" is removed everywhere (see the Review card, part c).
- Whoever makes the work is «المطبعة / الورشة» («المطابع والورش»), never «مورد». «مورد» is only for sellers of blanks, production supplies and packaging (here: whoever sells us the black card).
- Blanks («خامات سادة»), production supplies («مستلزمات إنتاج») and packaging («تغليف») never share one word. Foil is the printer's or workshop's: never a stock item, never ours.
- A printer's or workshop's mistake is charged to it by default; «علينا إحنا» is for Management only (today's rule).
- Nothing is made without a customer's order: black cards are held only for a paid order.
- Letterheads and folders only; prepayment only; finishes only from 1,000 copies (the customer's side enforces the packs; the price list's "pack" list reads packs from 1,000 up).
- Arabic digits in Arabic; «،» between items in Arabic, "; " in English lists (English pass names hold a comma). Counted words: one, two (dual), 3 to 10 (plural), 11 and more (singular): the tables below carry the four forms.

**Parts to use** (from `ds-check-dashboard.md` 1.11; no new table, chip, note, fold, dialog or colour): `ol.pass-lines` (a numbered line per pass: number, finish mark, full name, an end slot for coverage, amount, tag or file tail; a variant with no numbers for the cost fold); `.pass-thumb` (52 × 52 button holding the mask picture, opens `.na-zoom`); `.na-sku.is-file` (a file name that may wrap, always left to right); the customer's finish mark (`.finish-mark`, from `finish.css` / `finish-draw.js`: one mark everywhere, class prefix `finish-`, never `fin-`); an `askForm` field type `checks` (`fieldset`, `legend`, `label.check-chip`; 44 px at 999 px and under); two one-line rules: the price table's link 44 px high on a phone, and a focus ring for `label.check-chip` and `label.sc`.

## 3. What to build

### (a) The job card, the send panel and the message to the printer or workshop

**Build**
1. **Job card** (side panel, today's `jobPanelHtml`). A pill with the count of passes ("5 finishes", same pill on the «المراجعة» list row). On a black folder today's «طباعة» tag is not shown: the pill reads "Black card · no printing", then the count. The specification gets: the method row with one more sentence (a black folder: "Finishes only, no printing…"); on a black folder the colour row shows «كارت أسود» with its help line; the "Blank" row (black folder only: «كارت أسود للفولدرات» and who brings it: our stock, the printer or workshop, or bought for this order); «ترتيب الشغل», a numbered list in one fixed order for every order: printing, lamination (the item's own, where it has it, no file), flat gloss, 3D raised gloss, raised foil (colours in the order of `names.md`), hot foil (same), then cutting (cutting and folding on a folder). The order is one setting you keep beside the finishes' rules, so the printer's test can change it once. On a black folder there is no printing line.
2. **Finish files card**, under today's print files block: a heading, one help line, and one row per pass in the order of work: the mask's small picture, number, mark and full name, the file's whole name (wraps only after an underscore), coverage ("covers 34% of the sheet"; a folder shows front and back as the customer's meter counts them), and two buttons «ماسك PDF» (filled) and «ماسك PNG». «موصى به» appears once, never on these rows. Rows are never folded. On a black folder there is no print files block: one neutral note instead, and the "whole piece laid flat" block becomes a cutting and folding guide with lines only.
3. **File names:** print file as today. A finish file is `<order>-<product>-<side>_<nn>_<PASS>.pdf` (`nn` = the pass's two-digit place in the order of work; `PASS` = the pass id of `names.md` in capitals), e.g. `1047-letterhead-front_04_RAISEDFOIL-GOLD.pdf`. It replaces today's one `_GLOSS` ending (retire `fmt.gloss-pdf`). Nothing is written inside the mask page: every black dot on it is read as finish. A folder's side id is `front` today; write `outside` in file names.
4. **Send panel.** «لمين؟» lists the makers that do all of this item's work, and a maker's card shows (roles with amounts only) its sum, then one full-width line under the card's grid: "printing EGP 4,500 + finishes EGP 9,600" and, in the warning ink, the passes with no price in its list (that line goes at 0 until set, today's rule). Makers that make the product but not all of its work are today's "others" line, with what each does. If nobody does all of it: the panel's own warning with «ضيف مرحلة» (part b). «الملفات المرسلة» has two groups: print ticks (as today; none on a black folder) and finish files in a no-tick list (nothing to untick: leaving one out is the mistake to prevent), each with its file tail. A black folder has one list: the guide first (no number, no tick), then the finish files, and one tick chip, today's `fmt.preview-pdf`, under «تصميم العميل (للمرجع)». One count line: "7 files will go: 2 print files + 5 finish files" (item A: the two ticked print files, the customer's design preview among them, as today); black folder "5 files will go: 3 finish files + the guide and the preview". If the picked maker's finish prices carry extra days, one hint under the agreed day; the day itself stays typed. Several pieces sent together: a piece with finishes is not barred; its finish files are listed under its heading, and «لمين؟» counts the finish kinds. If any file of any piece cannot be made, nothing is sent and the error names the piece and the pass.
5. **The message** (WhatsApp and email, `src/dispatch.js`): today's lines stay; today's single gloss line is replaced by the order-of-work block below, in the message's language. A left-to-right mark (U+200E) goes before each file tail in the Arabic text (without it the tail reads backwards). Rules lines are said once at the end when several pieces go in one message. The order of work and the file endings are the part that must never be cut if the message is too long (your decision). Today's line about matte lamination and "about 50 µm" belongs to raised gloss alone: do not send it for the other finishes. A black folder says "Finishes only, no printing", never "Paper printing".

Item A, Arabic then English; item B, Arabic then English; a plan step (Arabic). The invisible marks are in these blocks; copy them as they stand.

```
ترتيب الشغل:
١. الطباعة
٢. لمعة مسطّحة (سبوت يو في): الملف اللي آخره ‎_02_SPOTUV
٣. لمعة بارزة 3D (سبوت يو في بارز): الملف اللي آخره ‎_03_RAISEDGLOSS
٤. فويل بارز ذهبي (فويل 3D): الملف اللي آخره ‎_04_RAISEDFOIL-GOLD
٥. فويل بارز فضي (فويل 3D): الملف اللي آخره ‎_05_RAISEDFOIL-SILVER
٦. بصمة فويل هولوجرام (هوت فويل): الملف اللي آخره ‎_06_HOTFOIL-HOLO
٧. القص
ملفات التشطيب: كل ملف صفحة واحدة، أسود K100، بنفس مقاس ومكان صفحة الطباعة. الأسود = مكان التشطيب.
من غير تشطيب في آخر ٣ مم من الحواف.
الفويل من عندكم: بارز ذهبي، بارز فضي، بصمة هولوجرام.
```

```
Order of work:
1. Printing
2. Flat gloss (spot UV): the file ending _02_SPOTUV
3. 3D raised gloss (raised spot UV): the file ending _03_RAISEDGLOSS
4. Raised foil, gold (3D foil): the file ending _04_RAISEDFOIL-GOLD
5. Raised foil, silver (3D foil): the file ending _05_RAISEDFOIL-SILVER
6. Hot foil, holographic (foil stamping): the file ending _06_HOTFOIL-HOLO
7. Cutting
Finish files: each is one page, black K100, the same size and position as the print page. Black = where the finish goes.
No finish within 3 mm of the edges.
The foil is yours: raised gold, raised silver, hot holographic.
```

```
الورق: كارت أسود حقيقي (مش أسود مطبوع على أبيض). من غير طباعة ومن غير حبر.
الكارت الأسود: من عندنا، ١٬٠٠٠ كارت رايحين مع الشغلانة.
ترتيب الشغل:
١. السلوفان المط
٢. لمعة بارزة 3D (سبوت يو في بارز): الملف اللي آخره ‎_02_RAISEDGLOSS
٣. بصمة فويل ذهبي (هوت فويل): الملف اللي آخره ‎_03_HOTFOIL-GOLD
٤. بصمة فويل أبيض (هوت فويل): الملف اللي آخره ‎_04_HOTFOIL-WHITE
٥. التقطيع والتطبيق: ملف «القطعة كلها مفرودة»
ملفات التشطيب: كل ملف صفحة واحدة، أسود K100، بمقاس القطعة مفرودة. الأسود = مكان التشطيب.
من غير تشطيب في آخر ٣ مم من الحواف، ولا على الطيّة.
الفويل من عندكم: بصمة ذهبي، بصمة أبيض.
```

```
Paper: real black card (not black printed on white). No printing and no ink.
The black card: ours, 1,000 cards go with this job.
Order of work:
1. Matte lamination
2. 3D raised gloss (raised spot UV): the file ending _02_RAISEDGLOSS
3. Hot foil, gold (foil stamping): the file ending _03_HOTFOIL-GOLD
4. Hot foil, white (foil stamping): the file ending _04_HOTFOIL-WHITE
5. Cutting and folding: the file “The whole piece, flat”
Finish files: each is one page, black K100, the size of the piece laid flat. Black = where the finish goes.
No finish within 3 mm of the edges, or on the fold.
The foil is yours: hot gold, hot white.
```

When the maker brings the card, line 2 of item B is «الكارت الأسود: من عندكم.» / "The black card: yours."

```
المرحلة ٢ من ٢.
اتعمل قبل كده على الورق: الطباعة، لمعة مسطّحة، لمعة بارزة 3D، فويل بارز ذهبي، فويل بارز فضي.
المطلوب منكم:
٦. بصمة فويل هولوجرام (هوت فويل): الملف اللي آخره ‎_06_HOTFOIL-HOLO
٧. القص
```

**States**

| State | Job card | Send panel |
|---|---|---|
| Loading | today's skeleton; finish rows show names at once, pictures after in a 52 × 52 place that keeps its size | today's maker and blanks loading lines; price cell empty until it comes |
| A file is being made | in that row's buttons' place: spinner and "Making the file…"; other rows work | the send does not wait: the server makes every file at the send |
| A file failed | in the same place, in the "bad" ink: "This file wasn't made." and «جرّب تاني» | after «إرسال» nothing is sent; beside the button the server's `finishFileFailed` (or `…Piece`) |
| A pass with no shape (should never pass the editor's checks) | "No shape for this finish on the design…" with today's `rv.shopEdit` and `back.open` | the send is refused with `finishEmpty` |
| No finish on the item | exactly today's card | exactly today's panel |
| Not approved yet | downloads answer 409: today's toast | today's `notApproved` |
| Nobody does all of it | | the warning; no card can be picked; the button stays "pick first" |
| Server errors | | today's (`orderCancelled`, `notPaidYet`, `houseNoFiles`, `fileBeingReplaced`, `planJob`, `jobMoved`, `planBefore`, `houseChannel`, `emailOff` and the rest); new: `finishFileFailed`, `finishFileFailedPiece`, `finishNoHouse`, `finishEmpty` |
| Offline | today's network toast; the screen stays | network message beside the button; nothing sent; her choices stay |
| Biggest case | 1 print file + 5 finish rows at 360: picture, number and name on one line, file name on two lines, coverage, two buttons side by side; one row about 155 px | Management at 360: the maker's card with its sum, the split line and a missing-price line for two passes; the longest pass name on one line |

**Rights.** Operations and Management (`production`); downloads need `files`. Without `files`: rows show names and pictures, no download buttons. Without `production`: no send button. Amounts only for roles that see amounts (the server sends no price to the others). Finance and Warehouse do not open the send panel.

**Pictures** (all 360, Arabic): `d02-ar-360.png` (job card, item A), `d07-ar-360.png` (job card, black folder), `d09-ar-1366.png` and `d55-ar-360.png` (send panel with amounts, one price missing), `d14-ar-360.png` (black folder's send), `d15-ar-360.png` and `d17-ar-360.png` (the message, item A and B), `d23-ar-360.png` (step message). The English twins (d03, d04, d08, d11, d16) and the help lines in older frames are out of date: the words below win.


### (b) One maker or several: the work plan (answer 34)

**Build**
1. **Default is one maker for everything, with no plan.** The plan opens only when a finish is done somewhere else. Empty plan card: the "sent as a whole" line with «ضيف مرحلة» and «قسّم الكمية».
2. **One new step kind, «تشطيبات»**, one more option beside «طباعة على الورق». A step is one visit to one maker. Passes are more entries in the list of sides a step already has (how you store it is yours); five steps stay enough. A print step may carry passes; a "Finishes" step carries passes only; a black folder has no print step, its first step is a "Finishes" step.
3. **Plan editor:** each step shows two rows of tick chips: «على:» (sides) and «التشطيبات في المرحلة دي:» (passes). Passes taken by another step are one muted line «في مراحل تانية: …»; they are not greyed chips. Three rules, checked on saving, with one error above the buttons: every pass is in exactly one step; the order of work is kept; printing is the first step. A "Finishes" step with no pass is refused.
4. **Makers per product** («بتعمل إيه للمنتج ده»): four new ticks under a small «تشطيبات» label, for letterheads and folders only: flat gloss, 3D raised gloss, raised foil, hot foil. Per finish, not per foil colour. A colour the maker does not stock shows as a pass with no price in its list.
5. **The plan card:** each step's passes are written in the step's header (`.plan-step`), in short form, never inside the job's box. Today's states («مستنية المرحلة ١ ترجع», sent, back, «سليمة ✓») are unchanged. Each step keeps coming back to us and being checked before the next.
6. **Sending a step:** «لمين؟» offers makers that do all of this step's work; only this step's files go; the other passes are muted lines with their words ("Goes with step 2" / "Done in step 1"); the message is the step form above.
7. **The sheets come back to us between steps** (today's rule, unchanged): one trip, one day, one sample tick and one charge per step.
8. **A remake in a later step** uses the dialog of #337 (`docs/uiux/work/2026-12-05-remake-which-pieces/`, «اعملها تاني») with two added fields: «المشكلة في إيه؟» (several can be on: printing, each pass, cutting, the count; nothing ticked: "Choose where the problem is.") and, on any step after the first, «إيه اللي هيتعاد؟»: "This step only" (picked first) or "From the first step (the printed sheets are spoiled)", which reopens every earlier step for the same pieces. The problem is recorded with the job so the record and the charge can name the pass. Who pays: «على حساب مين؟» as today (the maker by default; «علينا إحنا» Management only); the earlier steps' second run follows answer 31 (part e, in file 2).
9. **Who cuts:** «تقطيع وتطبيق» is **not** a second step kind. The last maker in the plan cuts (and folds and glues), and its message's last line says so. If the last workshop cannot, the team orders the steps so a maker who can comes last, or keeps the work at one maker.

**States**

| State | Plan card | Plan editor |
|---|---|---|
| Empty (default) | "Sent as a whole…" + «ضيف مرحلة» + «قسّم الكمية» | |
| Editing | | steps with kind, two chip rows, the "in other steps" line; today's parts table under them |
| Error: a pass in no step | | above the buttons: "… isn't in any step. Put it in a step."; nothing saved |
| Error: order broken | | "Printing is the first step." or "A step can't take a finish that comes before the last step's finishes." |
| Error: "Finishes" step with no pass | | "Choose at least one finish for this step." |
| Error: no maker for a step (at send) | | the send panel's warning for that step |
| Server errors | `planBefore`, `jobMoved`, `planJob` on send | `planSteps` (more than five steps), `houseDue` |
| Success | each step's header names its passes; toast `plan.saved` | closes |
| Not ready | a waiting step: its box dimmed, send off, passes readable in the header | a step already sent cannot be changed |
| Offline | network toast; the plan stays | network message in the dialog; her edits stay |
| Biggest case | item A in three steps at 360: header then box per step, each box tagged «المرحلة ٢»; pass names wrap | a chip about 140 px, one a row at 360, five chips in five rows; the error line right above the buttons |

**Rights.** `production` (Operations, Management). Without it the card is read-only and the editor does not open. «علينا إحنا» Management only.

**Pictures:** `d56-ar-360.png` (plan card stacked), `d20-ar-360.png` (plan editor with the error), `d18-ar-360.png` (default), `d23-ar-360.png` (step message). The 1366 and English plan frames, d19, d21, d59 and d22 are older: the words win.


### (c) The Review card (answer 32)

**Build**
1. **The stop:** every order with a finish, and every black folder, goes to «المراجعة» before it goes to the maker. Today a pack of 5,000 counts as one piece, so "large order" does not send it: you add the rule. New reason: "Has finishes: check where each one goes and its foil colour before it is made", beside today's `rv.reason.accepted` reason. An item whose customer has not approved her proof is not in «المراجعة» (today's rule).
2. **In the aside, before the buttons (first on a phone, because the decision comes before the proof):** the reason; today's checks box with the accepted warnings (their sentences are the customer's side's `pf.finish*` and `pf.blackPhotos`, which already name the finish); then the **passes box**: heading «التشطيبات» with the count, a numbered list (`ol.pass-lines`: number, mark, full name, coverage at the end; on a folder "front 5% · back 5%" drops under the name at 360). The colour is said once, in the mark and the name.
3. **A facts line:** «التشطيبات: …» in full names, in the order of work; on a black folder also the paper line.
4. **In the proof column, after the artwork:** the picture of what the customer saw on her proof, with her two rows of chips and her words: view («التصميم» / «التشطيبات بس» / «التشطيبات فوق التصميم», the last picked first) and finish («الكل» first, then one chip per pass). On a phone each row is one line that scrolls sideways; leave a sliver of the next chip showing at the edge so the scrolling is seen. Opens large with today's zoom.
5. **Black folder:** one neutral note over the picture: "Black card: no ink. Everything on it is a finish."
6. **List row:** the job card's own pill ("5 finishes"; a black folder also "Black card · no printing"), not `.na-tag`.
7. **Removed:** everything about the team placing the gloss: the Review card's team part, its reason (`rv.reason.glossTeam`), the server's team-gloss parts and the team fee's form in «الحسابات». The actions (approve, send back with a note, open in the editor, replace a file) are today's.
8. **Phone order as drawn:** pills, checks box, passes box, the proof, the decision box, the two buttons fixed at the foot. The reason itself is not shown on an open card on a phone (today hides it); it shows on the list row and at desk width.

**States**

| State | Passes box (aside) | Picture and chips (proof column) |
|---|---|---|
| Empty (no finish) | not there; today's card | not there |
| Loading | shows at once | the picture's place at final size with a spinner and "Making the finishes' pictures…" |
| Partly loaded | whole | «التصميم» ready; the finish chips show but are off until ready |
| Error | whole; actions still work | "The finishes' pictures didn't load." + «جرّب تاني»; today's `rv.loadFailed` if the whole card fails |
| Accepted warnings | the reason on top; checks box above the passes box | |
| No accepted warnings | today's `rv.checksPass` | |
| Offline | network toast; the card stays | |
| Biggest case | item A: 5 lines, each on one line at 360, 2 accepted warnings over them | 3 view chips and 6 finish chips in one scrolling line |
| Black folder | 3 lines, each with its two panels' coverage; the foils told by mark and name | the note; 4 finish chips |
| List | the pill(s) on the row | |
| Empty list | today's `rv.empty` / `rv.mineNone` | |

**Rights.** `review.view` to see the tab, `review.work` to act (Operations, Management). Finance and Warehouse do not see «المراجعة». Without `review.work` the card is read-only.

**Pictures:** `d25-ar-360.png` (phone order, item A), `d27-ar-360.png` (one pass alone), `d28-ar-360.png` (black folder), `d31-ar-360.png` (the list). English twins and d24, d26, d29, d30 are older.

## 4. The words

Copied from the spec's tables as they stand on 6 Dec 2026 (`ux-spec-dashboard.md` 4.5, 5.6, 6.3, 7.3, 8.6, 9.5, 10.3). Pass and finish names (`finish.*`, `pass.*`, `finish.withColour`), `finish.words`, `finish.count.*`, `finish.side.*`, `finish.view.*`, `gloss.view.art`, `pf.finish*`, `pf.blackPhotos`, `paper.blackcard`, `paper.blackcard.help` and the colour names are the customer's side's; use them as these files give them: names, colours, finish.count.*, finish.side.*, finish.view.*, gloss.view.art in handoff-editor-1.md and handoff-editor-2.md (part 14); the pf.* ids in handoff-main-customer.md (part 6); paper.blackcard.help in the first table below. Keys the spec lists as reused (today's) are not repeated.

### Job card, send panel, message (4.5)

| Key | English | Arabic |
|---|---|---|
| `job.blackcard` | Black card · no printing | كارت أسود · من غير طباعة |
| `job.blank` | Blank | الخامة السادة |
| `job.blank.name` | Black folder card | كارت أسود للفولدرات |
| `paper.blackcard.help` | Real black card, not black printed on white. | كارت أسود حقيقي، مش أسود مطبوع على أبيض. |
| `job.blank.ours` | from our stock | من مخزننا |
| `job.blank.house` | the printer or workshop brings it | المطبعة/الورشة بتوفّره |
| `job.blank.perOrder` | bought for this order | بيتشترى مع الطلب |
| `job.order` | Order of work | ترتيب الشغل |
| `job.order.print` | Printing | الطباعة |
| `job.order.cut` | Cutting | القص |
| `job.order.cutFold` | Cutting and folding | التقطيع والتطبيق |
| `job.finFiles` | Finish files: {side} | ملفات التشطيب: {side} |
| `job.finFiles.help` | One file for each finish and each foil colour. Black = where the finish goes. | ملف لكل تشطيب ولكل لون فويل. الأسود = مكان التشطيب. |
| `process.withFinish` | The finishes go as mask PDFs, one for each finish and foil colour. | والتشطيبات بتتبعت ملفات ماسك PDF، ملف لكل تشطيب ولكل لون فويل. |
| `process.finishOnly` | Finishes only, no printing. Use the mask PDFs; the flat file is the cutting and folding guide. | تشطيبات بس، من غير طباعة. استخدم ملفات الماسك PDF؛ وملف القطعة المفرودة دليل التقطيع والتطبيق. |
| `job.finFile.cover` | covers {pct}% of the {side} | بيغطي {pct}٪ من {side} |
| `job.finFile.cover2` | {a} {pa}% · {b} {pb}% | {a} {pa}٪، {b} {pb}٪ |
| `job.size.noInk` | Size of the piece laid flat | مقاس القطعة مفرودة |
| `job.method.fin` | How to make it (for the printer or workshop) | طريقة الشغل (للمطبعة/الورشة) |
| `job.finFile.zoom` | See “{pass}” large | كبّر «{pass}» |
| `job.finFile.making` | Making the file… | بنجهّز الملف… |
| `job.finFile.failed` | This file wasn't made. | الملف ده ما اتعملش. |
| `job.finFile.retry` | Try again | جرّب تاني |
| `job.finFile.empty` | No shape for this finish on the design. Open the design, or send it back to Review. | مفيش شكل للتشطيب ده في التصميم. افتح التصميم، أو رجّعه للمراجعة. |
| `job.noPrint` | No print file: the card is black and takes no ink. Only the finish files go. | مفيش ملف طباعة: الكارت أسود ومابيتطبعش عليه حبر. ملفات التشطيب بس اللي بتتبعت. |
| `job.foldGuide` | Cutting and folding guide (no ink) | دليل التقطيع والتطبيق (من غير حبر) |
| `fmt.mask-pdf` | Mask PDF | ماسك PDF |
| `fmt.mask-png` | Mask PNG | ماسك PNG |
| `send.grp.print` | Print files | ملفات الطباعة |
| `send.grp.finish` | Finish files (all of them always go) | ملفات التشطيب (بتتبعت كلها دايمًا) |
| `send.grp.always` | Files (all of them always go) | الملفات (بتتبعت كلها دايمًا) |
| `send.count.one` | 1 file will go | ملف واحد هيتبعت |
| `send.count.two` | 2 files will go | ملفين هيتبعتوا |
| `send.count.few` | {n} files will go: {split} | {n} ملفات هتتبعت: {split} |
| `send.count.many` | {n} files will go: {split} | {n} ملف هيتبعت: {split} |
| `send.count.split` | {p} + {f} | {p} + {f} |
| `send.count.splitBlack` | {f} + the guide and the preview | {f} + الدليل والمعاينة |
| `send.count.splitBlackNoPrev` | {f} + the guide | {f} + الدليل |
| `send.unit.print.one` | 1 print file | ملف طباعة واحد |
| `send.unit.print.two` | 2 print files | ملفين طباعة |
| `send.unit.print.few` | {n} print files | {n} ملفات طباعة |
| `send.unit.print.many` | {n} print files | {n} ملف طباعة |
| `send.unit.fin.one` | 1 finish file | ملف تشطيب واحد |
| `send.unit.fin.two` | 2 finish files | ملفين تشطيب |
| `send.unit.fin.few` | {n} finish files | {n} ملفات تشطيب |
| `send.unit.fin.many` | {n} finish files | {n} ملف تشطيب |
| `send.grp.ref` | The customer's design (for reference) | تصميم العميل (للمرجع) |
| `send.otherStep` | Goes with step {n} | بيتبعت مع المرحلة {n} |
| `send.doneStep` | Done in step {n} | اتعمل في المرحلة {n} |
| `send.finDays.one` | Their list adds 1 working day for the finishes | قايمة أسعارها بتزوّد يوم شغل واحد للتشطيبات |
| `send.finDays.two` | Their list adds 2 working days for the finishes | قايمة أسعارها بتزوّد يومين شغل للتشطيبات |
| `send.finDays.few` | Their list adds {n} working days for the finishes | قايمة أسعارها بتزوّد {n} أيام شغل للتشطيبات |
| `send.finDays.many` | Their list adds {n} working days for the finishes | قايمة أسعارها بتزوّد {n} يوم شغل للتشطيبات |
| `pr.s.whoAll` | The printers & workshops that do all of this item's work | المطابع والورش اللي بتعمل كل شغل القطعة دي |
| `pr.s.othersAll` | They make this product, but not all of its work: {list} | بتعمل المنتج ده بس مش كل شغله: {list} |
| `pr.s.pieceAlone` | No printer or workshop here does all of “{piece}”. Send it on its own. | مفيش مطبعة أو ورشة هنا بتعمل كل شغل «{piece}». ابعتها لوحدها. |
| `pr.s.noneAll` | No printer or workshop does all of it. Split it into steps in the work plan. | مفيش مطبعة أو ورشة بتعمل الشغل ده كله. قسّمه مراحل في خطة الشغل. |
| `pr.s.priceSplit` | printing {print} + finishes {fin} | طباعة {print} + تشطيبات {fin} |
| `pr.s.priceFin` | finishes only | تشطيبات بس |
| `pr.s.noPricePass` | No price in their list for: {list} | مفيش سعر في قايمتها لـ: {list} |

Server words (`src/i18n.js`, new):

| Key | English | Arabic |
|---|---|---|
| `finishFileFailed` | The file for “{pass}” could not be made, so nothing was sent. Try again. | ملف «{pass}» ما اتعملش، فمفيش حاجة اتبعتت. جرّب تاني. |
| `finishFileFailedPiece` | The file for “{pass}” of {piece} could not be made, so nothing was sent. Try again. | ملف «{pass}» بتاع {piece} ما اتعملش، فمفيش حاجة اتبعتت. جرّب تاني. |
| `finishNoHouse` | {house} doesn't do “{pass}”. Choose another, or split the work in the work plan. | {house} مش بتعمل «{pass}». اختار غيرها، أو قسّم الشغل في خطة الشغل. |
| `finishEmpty` | “{pass}” has no shape on the design. Open the design, or send it back to Review. | «{pass}» مالوش شكل في التصميم. افتح التصميم، أو رجّعه للمراجعة. |

Message words (`src/dispatch.js`, the `T` table, new; the blocks above are built from them):

| Word | English | Arabic |
|---|---|---|
| order of work | Order of work: | ترتيب الشغل: |
| a pass line | {n}. {pass} ({trade}): the file ending {tail} | {n}. {pass} ({trade}): الملف اللي آخره {tail} (with a left-to-right mark, U+200E, before {tail}) |
| the method line, no print | Finishes only, no printing | تشطيبات بس، من غير طباعة |
| the files' rule | Finish files: each is one page, black K100, the same size and position as the print page. Black = where the finish goes. | ملفات التشطيب: كل ملف صفحة واحدة، أسود K100، بنفس مقاس ومكان صفحة الطباعة. الأسود = مكان التشطيب. |
| the files' rule, no print | Finish files: each is one page, black K100, the size of the piece laid flat. Black = where the finish goes. | ملفات التشطيب: كل ملف صفحة واحدة، أسود K100، بمقاس القطعة مفرودة. الأسود = مكان التشطيب. |
| the edge band | No finish within {mm} mm of the edges. | من غير تشطيب في آخر {mm} مم من الحواف. |
| the foil | The foil is yours: {list}. | الفويل من عندكم: {list}. |
| foil kinds in that list | raised {colour}, hot {colour} | بارز {colour}، بصمة {colour} |
| black card | Paper: real black card (not black printed on white). No printing and no ink. | الورق: كارت أسود حقيقي (مش أسود مطبوع على أبيض). من غير طباعة ومن غير حبر. |
| black card, ours | The black card: ours, {n} go with this job. | الكارت الأسود: من عندنا، {n} رايحين مع الشغلانة. |
| black card, theirs | The black card: yours. | الكارت الأسود: من عندكم. |
| already done | Already on the sheets: {list}. | اتعمل قبل كده على الورق: {list}. |
| asked of you | What we need from you: | المطلوب منكم: |

### Work plan and problem form (5.6)

| Key | English | Arabic |
|---|---|---|
| `fin.hp.m.finishes` | Finishes | تشطيبات |
| `fin.hp.m.spotuv` | Flat gloss | لمعة مسطّحة |
| `fin.hp.m.raisedgloss` | 3D raised gloss | لمعة بارزة 3D |
| `fin.hp.m.raisedfoil` | Raised foil | فويل بارز |
| `fin.hp.m.hotfoil` | Hot foil | بصمة فويل |
| `pr.f.kindsFinish` | Finishes | تشطيبات |
| `plan.wholeFin` | Sent as a whole to one printer or workshop: the printing and all the finishes. If a finish is done somewhere else, add a step. | هتتبعت كاملة لمطبعة أو ورشة واحدة: الطباعة وكل التشطيبات. لو فيه تشطيب بيتعمل في مكان تاني، ضيف مرحلة. |
| `plan.wholeFinBlack` | Sent as a whole to one printer or workshop: all the finishes, then cutting and folding. If a finish is done somewhere else, add a step. | هتتبعت كاملة لمطبعة أو ورشة واحدة: كل التشطيبات وبعدها التقطيع والتطبيق. لو فيه تشطيب بيتعمل في مكان تاني، ضيف مرحلة. |
| `plan.passes` | Finishes in this step: | التشطيبات في المرحلة دي: |
| `plan.passElsewhere` | In other steps: {list} | في مراحل تانية: {list} |
| `plan.e.passLeft` | {list} isn't in any step. Put it in a step. | {list} مش في أي مرحلة. حطّه في مرحلة. |
| `plan.e.printFirst` | Printing is the first step. | الطباعة لازم تبقى أول مرحلة. |
| `plan.e.passOrder` | A step can't take a finish that comes before the last step's finishes. | المرحلة ماينفعش تاخد تشطيب ترتيبه قبل تشطيبات المرحلة اللي قبلها. |
| `plan.e.finEmpty` | Choose at least one finish for this step. | اختار تشطيب واحد على الأقل للمرحلة دي. |
| `house.redoWhere` | Where is the problem? | المشكلة في إيه؟ |
| `house.redoWhere.count` | The count | العدد |
| `house.redoWhere.need` | Choose where the problem is. | اختار المشكلة في إيه. |
| `house.redoScope` | What has to be made again? | إيه اللي هيتعاد؟ |
| `house.redoScope.step` | This step only (the sheets from the earlier steps are fine) | المرحلة دي بس (الورق اللي جاي من المراحل اللي قبلها سليم) |
| `house.redoScope.all` | From the first step (the printed sheets are spoiled) | من أول مرحلة (الورق المطبوع اتبوّظ) |

### Review card (6.3)

| Key | English | Arabic |
|---|---|---|
| `rv.reason.finish` | Has finishes: check where each one goes and its foil colour before it is made | فيه تشطيبات: راجع مكان كل تشطيب ولون الفويل قبل ما يتعمل |
| `rv.fin.fact` | Finishes: {list} | التشطيبات: {list} |
| `rv.fin.side` | Finishes: {side} | التشطيبات: {side} |
| `rv.fin.view.aria` | What to show | اعرض إيه |
| `rv.fin.which.aria` | Which finish | أنهي تشطيب |
| `rv.fin.cover` | {pct}% of the {side} | {pct}٪ من {side} |
| `rv.fin.black` | Black card: no ink. Everything on it is a finish. | كارت أسود: من غير حبر. كل اللي عليه تشطيب. |
| `rv.fin.loading` | Making the finishes' pictures… | بنجهّز صور التشطيبات… |
| `rv.fin.failed` | The finishes' pictures didn't load. | صور التشطيبات ما اتحملتش. |


## 5. Open points and known limits

**Decisions that are yours** (from the spec's 12.1; not design):
1. How a step's passes are stored (recommended: more entries in the sides list a step already has, plus the three rules); how a finish price is stored (today's line is per piece, first side and each extra side; the picture is one amount per product, pack and pass, with an any-colour line and optional days); one charge per trip with lines per pass (recommended) or one per pass; no new account.
2. Cutting and folding when finishing is elsewhere (part b point 9); a remake across steps.
4. The message's length with six or seven files; the several-pieces send.
6. **Today's code that must change** (the spec's 12.4): the gloss rules list business cards and folded cards and have no letterheads or folders; "let our team place it" is still in the code (Review's team part, the server's team-gloss parts and reason, the team fee form); one finish only (`spot-uv`, files ending `_GLOSS`, pattern knows only `gloss-(front|back)`); letterhead packs stop at 500 and folder packs at 250, there is no black paper; the mask goes to the maker without showing in the send panel; the Review card shows no finish and no coverage; a plan's redo touches one job only; the cost box has one printing part; the head's «طباعة» tag and the method row's crop-marks sentence would say "printing" on a black folder.
7. **The printer's test decides** (never guessed in the screens): the order of work (many printers stamp hot foil before the raised finishes); each finish's place tolerance, thinnest line, edge and fold bands and coverage limits; whether a finish needs lamination under it and whether white hot foil on black needs two hits; whether a K100 one-page mask per pass is what a hot-foil workshop needs for its die; how many black cards a folder takes (the sheet size); who cuts, folds and glues when the last finish is at a workshop that only finishes (if a finish must come after cutting, a cutting step is needed after all: a second new kind, designed then).

**Known limits of the pictures (qa-final.md, rulings 28, 31, 32):**
- **Row 8, the "34%":** the flat gloss "covers 34%" beside a thin-band thumbnail on order 1047 is a sample. Use the real coverage the mask gives; the Review warning for a large cover needs a large cover to fire. The black folder's raised gloss reads 5% front and 5% back in the pictures (a dashboard-side override in the mock; the customer's data file will say 5).
- **Row 12:** the chip rows in Review and the price list scroll sideways on a phone with a sliver of the next chip showing; the customer's proof wraps the same chips. One rule is the design-system specialist's; build the sliver.
- **Row 19:** «عدّل التصميم في المحرر» (today's `rv.shopEdit`) opens the customer's editor for the team. Management's rule is that only the customer places a finish, and his answer 27 (6 Dec 2026) settles the rest: after payment, a team member fixing a file may **move a finish or make it bigger to clear a check, but may not add or remove one** (the same holds for the customer on a revise link). So in the team's editor the finishes layer allows move and resize only; adding, removing and changing a finish's kind or foil colour are off. Not drawn.
- **Row 20:** "their list adds 2 working days for the finishes" is a sample of "days only if the printer's quote says so"; by default there are none. Behind the send panel in d09 the black folder's list row is tagged «طباعة» though its card says "no printing": the list row must show the black-card pill too.
- **Row 22:** d20 (plan editor) draws two long headings on the box's border and the red line touching the buttons: a drawing fault. Keep today's plan editor spacing; the error line sits right above the buttons with room.
- **The empty tick chips on a phone (ruling 26 d):** `styles.css` (about line 578) hides every span inside any `.check-chip` at 820 px and below, so the chips of the new `checks` field and of the plan editor (words and finish mark in spans) show as empty tick boxes. The mock fixes it in `db.css` with three lines; the rule belongs with the shared parts.

## 6. Not in this file

- **The «editor» chat and the customer's build file:** the editor's finishes layer, the preview, the mask shapes themselves, the proof, the cart, the order page, the customer's checks and their sentences (`pf.*`), the names (`names.md`), and the editor fault Management asked to report (the DPI badge covering the size label: #361), the «حافة» tag (#306's switched-off code) and the page shrinking to 36 × 51 px on a 360 × 640 phone with the finish row open (a build note, not reported). This file only reads what they produce (the mask pages, the pass list, the coverage, the customer's proof).
- **The Warehouse chat decides** (spec 12.2): the black card as one line counted in cards instead of a line per pack (today a blank linked to a product becomes a line per size and colour); the folders' recipe taking it only when the paper is black, as many cards per folder as the maker's sheet size says; whether the white folder card becomes a blank of its own; what the maker gives back of our cards. Its kind (a blank) is Management's answer 30; the rest is theirs.
- **Not built:** the screen to change finish selling prices (answer 33: its own picture later); a second step kind for cutting; anything about printing in house.
