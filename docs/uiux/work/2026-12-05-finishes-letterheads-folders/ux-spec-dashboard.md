# UX spec, the dashboard's side: finishes on letterheads and folders, the black folder card (#340)

**For:** the chief of staff, then the UI designers (frames list in section 13), then the main chat's build file.
**Written:** 5 Dec 2026, by the UX designer (dashboard side). **Group 7 of the brief**, plus what the team needs to run
such an order: the plan between makers, the warehouse and the check when it comes back.
**Corrected** the same day after the design-system check and the chief of staff's rulings: section 15 lists what
changed. **Names:** exactly those in `names.md` (this folder). **Decisions:** `docs/finishes/plan.md` section 1 and `CLAUDE.md`
(“Finishes on paper”, 5 Dec 2026) are decided and not asked again here.

What this spec is not: no layouts, no colours, no new components (every part names today's component to reuse). No
code. Library documentation was **not** checked: the Context7 server does not connect from this helper (proxy 403), so
everything about how the site behaves was read in the code itself (section 11).

Words used here: a **pass** is one finish, or one foil colour of a foil finish: one run at the printer or workshop,
one file, one priced line (`names.md` section 3, thirteen pass ids). A **maker** is a printer or workshop
(«المطبعة / الورشة», «المطابع والورش»); never «مورد».

---

## 1. Users and goal

| Who (role) | Device | What they do here | What they see |
|---|---|---|---|
| **Operations** «التشغيل» (`review.view`, `review.work`, `production`, `files`, `houses.view`) | phone mostly, desktop at the desk | checks the finishes in «المراجعة», sends the job with its files, plans the steps if two makers, checks the pieces when they come back | everything except amounts |
| **Management** «الإدارة» (all rights) | phone and desktop | all of the above, plus prices, costs and “who pays” when a remake is our mistake | everything |
| **Finance** «الحسابات» (`payables`, `costs.edit`, `orders.amounts`, `wh.items`, `wh.mode`, `wh.prices`) | desktop mostly | types each maker's price per finish from the quote, reads the cost lines per finish on an order, puts a charge right when the bill comes | prices and costs; not the send or the review |
| **Warehouse** «المخزن» (`wh`, `wh.qty`) | phone, standing | counts the black folder card, hands it over with the job | counts, no prices |

**Goal.** A letterhead or folder with several finishes reaches the right maker with **one file per pass that cannot be
mixed up with another**, in a stated order of work; the team sees what the customer chose and accepted before it is
made; each pass has its own price at the maker and its own cost line on the order; the black folder card is counted as
a blank of its own; and when the pieces come back the team knows what to look at for each pass.

**What they already know.** Today's job card, send panel, «خطة الشغل», «المراجعة», the maker's page with «قايمة
أسعارها», the order's cost box in «الحسابات» and «المخزن» → «الأصناف». Nothing here asks them to learn a new screen:
every part is an addition inside one of those.

## 2. Sample data for the pictures

**Two sample orders, kept in one shared file** (`mock/finish-data.js`, written and owned by the customer's side's
Lot A; the dashboard's lots link it and never copy it; chief of staff's ruling 4). The same names, prices and makers
on both sides. All names are made up.
**Every price, every pack of 1,000 and more, every coverage figure and every number of days is a sample**: said
so in the sheet's text beside the frame, never drawn inside a screen.
The makers' prices below are ours (what a maker charges us), kept under the customer's-side selling prices.
Money as the site writes it: “EGP 4,500” / «٤٬٥٠٠ ج.م.».

**Order #1042, the customer's spec's order** (`ux-spec-customer.md` 9.3): customer «منى السيد» / “Mona El Sayed”,
two items: the «روافد» letterhead in its main case (1,000 sheets, four finishes, EGP 4,900) and the «بيت الياسمين»
black folder. The dashboard draws its **black folder (item B)**; its letterhead shows only as a row in a list
(d31).

**Order #1047, the dashboard's biggest case (item A)**: the same customer and the same letterhead, ordered again
at 5,000 sheets with five finishes (the plan's and QA's biggest case; the customer's spec prices it in 9.1).

**Item A, order #1047.** «ورق مراسلات (ليترهيد)» / “Letterhead Paper” for «روافد للاستشارات الهندسية» / “Rawafed
Engineering Consultants” · white · **5,000 sheets** · one side, «الأمام» / “Front” (in sentences about coverage:
«الورقة» / “sheet”, `finish.side.sheet`).

| # in the order of work | Pass (id) | Arabic · English | Coverage (sample) | Maker's price for the pack of 5,000 (sample) |
|---|---|---|---|---|
| 1 | printing | الطباعة · Printing | | EGP 4,500 (0.90 a sheet, today's kind of line) |
| 2 | `spotuv` | لمعة مسطّحة · Flat gloss (the band at the foot) | 34% | EGP 1,500 |
| 3 | `raisedgloss` | لمعة بارزة 3D · 3D raised gloss (the company name) | 4% | EGP 2,300 |
| 4 | `raisedfoil-gold` | فويل بارز ذهبي · Raised foil, gold (the logo) | 2% | EGP 2,900 |
| 5 | `raisedfoil-silver` | فويل بارز فضي · Raised foil, silver (the line under the header) | 1% | EGP 2,900 |
| 6 | `hotfoil-holo` | بصمة فويل هولوجرام · Hot foil, holographic (the round seal «معتمد») | 3% | EGP 2,100 |
| 7 | cutting | القص · Cutting | | in the print price |

Total at one maker: EGP 16,200 (printing 4,500 + finishes 11,700). Three foil colours, both foil kinds, both
glosses. Two warnings the customer accepted (the customer's-side ids): `pf.finishCover` for flat gloss (34% of the
sheet, over the sample 30) and `pf.finishText` for the seal's small text in hot foil, holographic.

**Item B, order #1042, the black folder.** «فولدرات شركات» / “Presentation Folders” for «بيت الياسمين للتطوير
العقاري» / “Bayt Al Yasmin Developments” · «كارت أسود» / “Black card” · **1,000 folders** · one piece, «من بره» /
“Outside”, with two panels («وش الفولدر» / “front”, «ضهر الفولدر» / “back”) and the spine between them. No ink,
so no print file.

| # | Pass (id) | Arabic · English | Coverage, front · back (sample) | Maker's price for the pack of 1,000 (sample) |
|---|---|---|---|---|
| 1 | lamination | السلوفان المط · Matte lamination (set with 3D raised gloss on folders, the #306 rule; a sample until the printer's test) | | in the making price |
| 2 | `raisedgloss` | لمعة بارزة 3D · 3D raised gloss (the band of petals) | 5% · 5% | EGP 1,800 |
| 3 | `hotfoil-gold` | بصمة فويل ذهبي · Hot foil, gold (logo, name, address) | 5% · 2% | EGP 1,700 |
| 4 | `hotfoil-white` | بصمة فويل أبيض · Hot foil, white (the tagline) | 1% · 0% | EGP 1,700 |
| 5 | cutting and folding | التقطيع والتطبيق · Cutting and folding | | EGP 6,000 for the making (sample; see 12.1 point 7) |

Blank: «كارت أسود للفولدرات» / “Black folder card”, 1,000 cards from our stock (sample: one card a folder), 400 on
the shelf for the “short” frames.

**Makers.** «مطبعة النور» / “Al Nour Press”: printing, flat gloss, 3D raised gloss, raised foil, hot foil (does
everything; the one-maker frames). «ورشة السلام للتشطيب» / “Al Salam Finishing Workshop”: hot foil only (the
two-maker frames: Al Nour then does everything except hot foil).

### 2.1 Parts and shared files (from the design-system check; this spec names them, it does not define them)

- **The finish mark**: one mark everywhere (ruling 3): the customer's side's 16 px mark, linked from
  `mock/finish.css` and `mock/finish-draw.js`, never redrawn. It goes before a pass's name wherever the dashboard
  names one on a page: the order of work, the file rows, the send list, the Review list, the cost lines, the job's
  dialog, the check rows, the price table's first cell. It is never a control, is always followed by the pass's
  full name, and is not in the message (text) or in a `select` (names only). So **a foil colour is said once**:
  the mark and the name; no colour column, no second dot.
- **Class prefix `finish-`** for anything shared with the customer's side (ruling 2), never `fin-` (the finance
  screens' prefix; `.fin-opt` exists today).
- **New dashboard parts the check proposes** (its 1.11; in the dashboard's `d-shared.css` / `d-shared.js`, owned by
  the dashboard's Lot A): `ol.pass-lines` (a numbered line a pass: number as text through `POD.num`, the mark and
  the name, an end slot for coverage, amount, tag or file tail), `.pass-thumb` (the mask's small picture, 52 × 52,
  a button that opens `.na-zoom`), `.na-sku.is-file` (a file name that may wrap), and the `askForm` field type
  `checks`. Nothing else is new: no new table, chip, note, fold, dialog or colour.
- **Several can be on** is always `label.check-chip`; **one of many** is `.na-chips` (here: the Review block's two
  rows and the price list's group chips).

## 3. Journeys

### 3.1 From payment to shipping, one maker (the default)

1. The customer pays in advance (Vodafone Cash or InstaPay). The order shows in «اليوم» and «كل الطلبات» as today.
2. The item stops at «المراجعة» with the reason “Has finishes” (question M2). **Operations** opens the Review card
   (from «اليوم», «المراجعة», the search by order number, or the notification): she sees the passes with their
   coverage and any warning the customer accepted before the buttons (section 6), and approves as today, or sends
   it back to the customer, or opens it in the editor (`rv.shopEdit`).
3. Approved, the item is in «الإنتاج». Operations opens its job card (side panel, #78): the pill “5 finishes”, the
   new row «ترتيب الشغل», the print file and the finish files, one row per pass (section 4.1). Each item has its
   own job card, as today.
4. She presses «إرسال للمطبعة/الورشة». In the send panel she picks a maker under «لمين؟» (only makers that do all of
   the item's work are offered), the channel, the agreed day; the finish files are listed and always go (4.2).
   Several pieces ticked together in «الإنتاج» go the same way, each with its finish files (4.2).
5. «إرسال». The server makes every file first; if one fails nothing is sent. WhatsApp opens with the message (4.3),
   or the email goes. One charge is written on the maker's account with a line per pass (section 8).
6. If the black card is ours, the hand-over slip is made with the send as today (`wh.sd.*`, section 9).
7. The maker brings the pieces back. Operations presses «استلمناها», reads the check card, first in the panel's
   body (section 10), then «سليمة ✓», or «فيه مشكلة: يتعاد» and says where the problem is and who pays.
8. Packing and shipping as today. When the order ships the maker's charge moves to cost as today.

### 3.2 Two makers (a finish done somewhere else; depends on question M1, its frames are drawn last)

1. In the job card, «خطة الشغل» says the item goes as a whole. Operations presses «ضيف مرحلة» (5.2).
2. Step 1: «طباعة على الورق» at Al Nour, with the passes Al Nour does. Step 2: «تشطيبات», with the hot foil pass.
   Every pass must be in a step before the plan can be saved.
3. She sends step 1. Only step 1's files go. The pieces come back to us and are checked (today's rule: each step
   returns to us before the next).
4. She sends step 2: only its finish file goes; the message tells the workshop what is already on the sheets.
5. Back, checked, «سليمة ✓» in the step's box. If the workshop spoiled the printed sheets: «فيها مشكلة» → “From
   the first step” (5.4; question M3).

### 3.3 The way back and the way in

- Phone Back from the send panel returns to the job card; from the job card to the list it was opened from
  («اليوم», «الإنتاج», the order page, search): today's panel behaviour (#78), unchanged.
- Closing the send panel before «إرسال» sends nothing and keeps nothing (as today).
- A send cannot be undone (the message has gone). The way out is today's: «فيه مشكلة: يتعاد», or `back.open`
  «في مشكلة في الملف ده؟» to send the item back to «المراجعة» (needs `review.work`).
- Prices: Finance opens «الموردين والمطابع والورش» → the maker → «قايمة أسعارها» → «أسعار التشطيبات» (section 7).
  Back is `fin.back`.
- Costs: «الحسابات» → the order → the cost box (section 8). Warehouse: «المخزن» → «الأصناف» (section 9).

---

## 4. Part (a): the job card, the send panel and the message

**Who.** Operations and Management (`production`; downloads need `files`). Finance and Warehouse do not open the
send panel (as today). Amounts in the send panel show only to roles that see amounts (Management), as today's
`pr.s.price`: the server sends no price to the others.

### 4.1 The job card (side panel `.na-panel`, today's `jobPanelHtml`)

Nothing moves; four additions inside today's parts (`.na-panel-head`, `.na-panel-body`, `.na-actions`).

**1. Header pills** (`.pill.proc-tag`, the neutral outlined pill, beside today's `procTag`):
- the count of passes: “5 finishes” / «٥ تشطيبات» (`finish.count.*`, four forms). The same pill, with the same
  words, is the tag on the «المراجعة» list row (section 6);
- **on a black folder today's «طباعة» tag (`proc.print`) is not shown**: nothing is printed. In its place, the same
  kind of pill reads “Black card · no printing” / «كارت أسود · من غير طباعة», then “3 finishes”.

**2. The specification (`dl.spec`, `dt` / `dd`; a second line in a `dd` is `.muted.small`)**: today's rows, and:

| Row label | Value |
|---|---|
| «طريقة الشغل» (today's `admin.method` row) | a printed item with finishes: today's sentence (`process.paper`: “Paper printing. Use the PDF with crop marks…”) and after it one more: “The finishes go as mask PDFs, one for each finish and foil colour.” **On a black folder** today's sentence is not shown (it says “printing” and “crop marks”); the row reads: “Finishes only, no printing. Use the mask PDFs; the flat file is the cutting and folding guide.” |
| «الورق» (today's colour row, the folder's `colorLabel`) | on a black folder: «كارت أسود» and under it `paper.blackcard.help` |
| «الخامة السادة» / “Blank” (black folder only) | «كارت أسود للفولدرات» + who brings it: “from our stock” / “the printer or workshop brings it” / “bought for this order” (the item's supply mode in «المخزن», section 9) |
| «ترتيب الشغل» / “Order of work” | `ol.pass-lines` inside the `dd`: 1. الطباعة 2. لمعة مسطّحة 3. لمعة بارزة 3D 4. فويل بارز ذهبي 5. فويل بارز فضي 6. بصمة فويل هولوجرام 7. القص. Each pass has the finish mark before its full name (`names.md`: a priced line). The numbers are text (`POD.num(n)` + “. ”), never CSS list numbers: Arabic digits in Arabic, matching the `_02_` of the file's name. On a black folder there is no «الطباعة» line: the list starts at the first pass (or at «السلوفان» when the item has lamination) and ends with «التقطيع والتطبيق». Lamination, where an item has it, is a line of its own after the printing, with no file. In a plan (section 5) each line carries its maker's name once the step is sent. |

The order is **one fixed order for every order**, not typed per order: printing, lamination (if the item has it),
flat gloss, 3D raised gloss, raised foil (colours in the order of `names.md`), hot foil (same), then cutting (and
folding). It is a setting the main chat keeps beside the finishes' rules, so the printer's test can change it once
for everyone (12.3).

**3. The files card (`.na-job-files`)**:
- today's block «ملفات الطباعة: الأمام» (`.print-files-block`), unchanged;
- under it a new block of the same kind, «ملفات التشطيب: الأمام» / “Finish files: Front” (heading as today's,
  `.small.muted` 700), one help line (`.muted.small`) and **one row per pass**, in the order of work. The rows are
  `.na-row` rows inside the card (as the several-pieces panel's `.na-row.q-pick-row`). Each row:
  - at its start the mask's small picture, `.pass-thumb` (the shape in black on white; its place keeps its size
    before it loads), a button that opens it large in `.na-zoom` (#80) with the pass name in the bar and the file
    name under it;
  - `b`: its number in the order of work, the finish mark and the **full pass name**;
  - `small` lines: the file's whole name, left to right in both languages (`<bdi dir="ltr">`, `.na-sku.is-file`,
    breaking only after an underscore: two lines at 360, never cut); and its coverage in the customer's-side words
    for the side: “covers 34% of the sheet”; on a folder one figure a panel (“front 5% · back 2%”), as the
    customer's meter counts it, though the file is one page, the whole outside;
  - `.na-acts`: two download buttons as today's `.print-files` (`.btn.btn-sm`), «ماسك PDF» (primary) and «ماسك
    PNG»: short words, so the two sit side by side at 360 (they drop under the text and stretch on a phone).
- **«موصى به» once**: the card has one recommended file by rule. The word is not on each row: the block's help line
  says it (“… The PDF is the recommended one.”).
- The rows are **not folded** (a fold hides files that are not the ones to use). Five rows are a little over one
  phone screen. Thirteen passes would be about three screens; if that is ever too long, the way out is one “all
  files” download for the main chat to add, not a new look. Not asked for here.
- Masks and mock-ups never mirror in Arabic: an Arabic folder's front is the left half of the piece laid flat, and
  the mask shows it as it is.
- on a black folder there is **no** «ملفات الطباعة» block. In its place one neutral `.na-note`: “No print file: the
  card is black and takes no ink. Only the finish files go.” Today's «القطعة كلها مفرودة» block (`admin.foldFiles`)
  stays for folders and on a black folder is titled “Cutting and folding guide (no ink)”: lines only (12.1 point 6).

**File names (so the maker cannot mix them up).**
- The print file keeps today's name (`1047-letterhead-front-cropmarks.pdf`).
- A finish file: `<order>-<product>-<side>_<nn>_<PASS>.pdf`, where `nn` is the pass's number in the order of work
  (two digits) and `PASS` is the pass id of `names.md` in capitals. Item A:
  `1047-letterhead-front_02_SPOTUV.pdf`, `…_03_RAISEDGLOSS.pdf`, `…_04_RAISEDFOIL-GOLD.pdf`,
  `…_05_RAISEDFOIL-SILVER.pdf`, `…_06_HOTFOIL-HOLO.pdf`. Item B: `1042-folders-front_02_RAISEDGLOSS.pdf`,
  `1042-folders-front_03_HOTFOIL-GOLD.pdf`, `1042-folders-front_04_HOTFOIL-WHITE.pdf`.
- Why this shape: the files sort in the order of work in the maker's folder; the kind of finish and the foil colour
  are in the name itself, in Latin letters every machine and every WhatsApp shows the same; the number matches the
  numbered list in the message. It replaces today's one `_GLOSS` ending.
- Nothing is written inside the mask page (no label, no marks): every black dot on it is read as finish. The name,
  the message and the job card carry the words.
- **For the build file only** (not a picture): a folder's one side has the id `front` today, so its file is
  `…-folders-front_…` while the coverage beside it says “front 5% · back 2%” for the two panels: the same word for
  two things. No screen shows the id as a word (the block's title is «من بره»); the main chat may write the
  folder's side as `outside` in file names.

**4. After it is sent**: today's `houseLine` and the sent files list, unchanged, now listing every file sent.

### 4.2 The send panel (`.send-panel`, today's `sendPanel`)

Today's order is kept: «لمين؟», the channel, «الملفات المرسلة», the day, the sample tick, the blanks block, the
note, the button. Changes:

**«لمين؟»** (`.sc-list` of `label.sc` maker cards, none picked first, as today):
- the help line becomes “The printers & workshops that do all of this item's work”;
- a maker that does every kind the item needs is offered as today (out now, on time, last job);
- **its price** (roles with amounts only; Operations' frames show none of this): the sum stays in the price cell as
  today (the cell's `b`). What it is made of, and a missing price, are **one full-width line under the card's
  grid**, not in the cell's small note: “printing EGP 4,500 + finishes EGP 11,700”, and in the warning ink with
  its words “No price in their list for: hot foil, holographic” (the job still goes; that line is charged 0 until
  set, today's rule);
- makers that make the product but not all of its work are **today's line under the cards**
  (`p.muted.small[data-send-others]`, today's `pr.s.others` in a form for several kinds), each with what it does:
  “They make this product, but not all of its work: Al Salam Finishing Workshop (hot foil)”;
- if nobody does all of it: this panel's own warning, `p.notice.warn.small` (not `.na-note.warn`): “No printer or
  workshop does all of it. Split it into steps in the work plan.” with today's «ضيف مرحلة» button (`.btn.btn-sm`),
  which opens the plan editor (5.2). This way out depends on question M1.

**«الملفات المرسلة»**, two small groups, each under a `p.q-pick-fh` heading (the approved pattern of card 4 of the
admin-panel direction, live in the several-pieces panel):
- «ملفات الطباعة»: today's ticks (`.send-files` > `label.check-chip`: PDF with crop marks ticked, PNG…),
  unchanged. Not shown on a black folder.
- «ملفات التشطيب (بتتبعت كلها دايمًا)» / “Finish files (all of them always go)”: `ol.pass-lines`, **no ticks**:
  number, mark, full pass name, and the file's **tail** in a plain `.na-sku` (`…_02_SPOTUV.pdf`: the same tail the
  message quotes; the whole name stays on the job card, where it is downloaded). Leaving one out is exactly the
  mistake to prevent, so there is nothing to untick.
- **On a black folder** the list's heading is “Files (all of them always go)” and its **first line is the cutting
  and folding guide**, with no number and no tick: a file that always goes, not a locked tick (a greyed chip reads
  “not available”).
- In a plan step, only that step's passes are listed as going; the others are lines of the same list in the muted
  ink **with their words**, “Goes with step 2” or “Done in step 1” (never dimmed by opacity).
- one count line under the two groups (`.small`): “6 files will go: 1 print + 5 finish”.

**Several pieces sent together** (cards 4, 21 and 23 of the admin-panel direction, live): **a piece with finishes
is not barred from it.** Under that piece's own heading (`p.q-pick-fh`, today's), after its print ticks, its finish
files are listed in the same no-tick `ol.pass-lines` (number, mark, name, tail). «لمين؟» then offers the makers
that do all the work of every ticked piece (today's rule, now counting the finish kinds); a piece nobody there can
do whole is named in today's place for a piece that cannot go, with the way out “send it on its own”. The one
message carries each piece's order-of-work block under that piece's lines (4.3). If any file of any piece cannot
be made, nothing is sent, and the error names the piece and the pass. Its length is the main chat's point 9.

**The day** (`houses.due`, `houses.custDay`): unchanged. If the picked maker's finish prices carry extra working
days (section 7), one hint under the field, a second `small.muted.send-custday`: “Their list adds 2 working days
for the finishes”. It is a hint; the day is still the one agreed and typed.

**The sample tick** (`houses.needsSample`): unchanged, never ticked by itself.

**The blanks block** (`.whm .whs-block`, `wh.sd.*`): unchanged. For item B it lists «كارت أسود للفولدرات» × 1,000
when the card is ours; when the maker brings it, today's `wh.sd.nothing`.

**The button**: today's `houses.sendNow` / `wh.sd.sendAnd`. While sending: `houses.sending`. After: today's
`houses.sentWhatsApp` / `houses.sentDone`. Errors beside the button in today's `span.small.send-msg`.

### 4.3 The message to the maker (WhatsApp and email, `src/dispatch.js`)

The message keeps today's lines (order, product, code, colour/size, method, options, quantity, due day, sample,
files with their links, how long the links last). On a black folder today's “Print method” line reads “Finishes
only, no printing” (the short form of 4.1's row), never “Paper printing”.

**The pictures of it** (d15 to d17, d23) are drawn as card 21 and #337's r14 were: a phone's message bubble built
from the real text of `src/dispatch.js`, the new lines marked with dashed marks and a legend outside the bubble. No
dashboard part applies.

**Right to left: a left-to-right mark (U+200E) goes before each file tail in the Arabic message**, as today's
message already does for codes and thread colours (`src/dispatch.js` 300, 370). Without it the line «الملف اللي
آخره _02_SPOTUV» is shown as `SPOTUV_02_`, a tail that matches no file. The Arabic blocks below carry the mark
(it cannot be seen), and the mock-up must put it in. «لمعة بارزة 3D» and «K100» are safe as they are. Today's single gloss line is replaced by this block, in the
message's language. Arabic digits in Arabic; file endings stay Latin.

Item A, one maker (Arabic, then English):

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

Item B, the black folder:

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

When the maker brings the card the second line is «الكارت الأسود: من عندكم.» / “The black card: yours.”

A plan step (5.3) sends today's stage line, then only its own lines, with what is already on the sheets:

```
المرحلة ٢ من ٢.
اتعمل قبل كده على الورق: الطباعة، لمعة مسطّحة، لمعة بارزة 3D، فويل بارز ذهبي، فويل بارز فضي.
المطلوب منكم:
٦. بصمة فويل هولوجرام (هوت فويل): الملف اللي آخره ‎_06_HOTFOIL-HOLO
٧. القص
```

- The trade name in brackets is the `.sub` name of `names.md`: it is the maker's own word, so it goes to the maker.
- The files list at the end (today's `• {label}: {url}` lines) follows the same numbers and the same order.
- Several pieces in one message (today's `whatsappTextMany`): each piece's own lines are followed by its own
  order-of-work block; the rules lines (“Finish files: each is one page…”, the edge band) are said once, at the
  end.
- The band's number is the setting the editor checked the design against (`edgeMm`, 3 mm today; the
  customer's-side spec 6.2 keeps the product's safe line where it is larger). Other limits (a band along a fold, the height of the raised
  gloss, lamination under a finish) are written only when the printer's test gives them (12.3); today's line about
  matte lamination and “about 50 µm” belongs to raised gloss alone and must not be sent for the other finishes.
- Length: six files with links make a long WhatsApp message. The approved direction (card 4) already noted the
  limit of a WhatsApp link; the main chat keeps the block above whole and decides what to shorten if the link is
  too long (12.1 point 9): the order of work and the file endings are the part that must never be cut.

### 4.4 Screens × states

| State | Job card | Send panel |
|---|---|---|
| **Loading** | today's panel skeleton; the finish rows show their names at once (they come with the item) and the pictures load after | `pr.s.loading` for the makers, `wh.sd.loading` for the blanks, as today |
| **Partly loaded** | a row whose picture has not come yet shows its name, file name and buttons; the picture's place stays empty at its final size, 52 × 52 (no jump) | makers shown before prices: the price cell empty until it comes, as today |
| **Ready (success)** | every row has its picture, coverage and two buttons | the count line shows; the button is live once a maker is picked (`pr.s.pickFirst` before) |
| **Not ready: a file is being made** | **in that row's buttons' place**, at the buttons' height: today's `.spinner` and “Making the file…”; the other rows work. Never a `.na-note` a row: five notes would bury the list | the send does not wait for the pictures: the server makes every file at the send |
| **A file failed** | in the same place, in the “bad” ink with its words: “This file wasn't made.” + «جرّب تاني» (`.btn.btn-sm`); the other rows work | after «إرسال»: nothing is sent; beside the button (today's `.send-msg`): “The file for “Hot foil, holographic” could not be made, so nothing was sent. Try again.” |
| **A pass with no shape** (coverage 0: should never pass the editor's checks) | in the same place: “No shape for this finish on the design. Open the design, or send it back to Review.” with today's `rv.shopEdit` and `back.open` buttons | the send is refused with the same sentence |
| **Empty** (an item with no finish) | no count pill, no new rows, no finish block: the card is exactly today's | exactly today's |
| **Not approved yet** | downloads answer 409: today's toast `rv.notApproved` | today's `notApproved` error |
| **Server errors at send** (today's, unchanged wording, `src/i18n.js`) | | `orderCancelled`, `notPaidYet`, `houseNoFiles`, `fileBeingReplaced`, `notApproved`, `planJob`, `jobMoved`, `planBefore`, `houseNotFound`, `houseChannel`, `houseNoEmail`, `houseNoWhatsApp`, `emailOff`, `houseEmailFailed`; new: `finishFileFailed`, `finishFileFailedPiece`, `finishNoHouse`, `finishEmpty` |
| **Nobody does all of it** | | the panel's own warning (`p.notice.warn.small`) with «ضيف مرحلة»; no card can be picked; the button stays `pr.s.pickFirst` (d12; drawn last, question M1) |
| **Download failed** | today's toast `admin.downloadFailed` | |
| **No permission** | without `files`: rows show names and pictures, no download buttons (as today's print files). Without `production`: no send button. Without amounts: no prices anywhere | the panel does not open |
| **Offline** | today's `msg.network` toast on any button; what is on screen stays | `msg.network` beside the button; nothing sent; her choices stay |
| **Biggest case** | item A: 1 print file + 5 finish rows on one side, at 360 (d02): picture, then number + name on one line, the file name on two lines broken after an underscore, the coverage, the two buttons side by side under them; one row is about 155 px, five a little over one screen | Management at 360 (d55): 6 files; the picked maker's card with its sum, the split line and a missing-price line for two passes under the card's grid; the longest pass names (“Hot foil, holographic” / «بصمة فويل هولوجرام») on one line |
| **Black folder** | «طباعة» tag replaced by “Black card · no printing”; the method row's own sentence; no print block; the note; 3 finish rows, each with its two panels' coverage; the guide block; the blank row in the spec | one list: the guide as its first line (no number, no tick), then 3 finish files; the blanks block with the black card |
| **Several pieces together** | | each ticked piece's group: its heading, its print ticks, then its finish files as the same no-tick list (4.2) |

### 4.5 Wording

New keys (English · Arabic). Pass names come from `names.md` (`pass.<id>` or `finish.withColour`). The pill's
count is the customer's-side `finish.count.*` (تشطيب واحد، تشطيبين، {n} تشطيبات، {n} تشطيب); `{side}` is its
`finish.side.*` («الورقة», «وش الفولدر», «ضهر الفولدر»). Both are in `ux-spec-customer.md` 8.1 and not repeated.

| Key | English | Arabic |
|---|---|---|
| `job.blackcard` | Black card · no printing | كارت أسود · من غير طباعة |
| `job.blank` | Blank | الخامة السادة |
| `job.blank.name` | Black folder card | كارت أسود للفولدرات |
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
| `job.order.lam` | (no key: the line is the lamination's own name from the item, e.g. “Matte lamination” / «السلوفان المط») | |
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
| `pr.s.noPricePass` | No price in their list for: {list} (names in the list are separated by “; ” in English, «،» in Arabic) | مفيش سعر في قايمتها لـ: {list} |

Server words (`src/i18n.js`, new):

| Key | English | Arabic |
|---|---|---|
| `finishFileFailed` | The file for “{pass}” could not be made, so nothing was sent. Try again. | ملف «{pass}» ما اتعملش، فمفيش حاجة اتبعتت. جرّب تاني. |
| `finishFileFailedPiece` | The file for “{pass}” of {piece} could not be made, so nothing was sent. Try again. | ملف «{pass}» بتاع {piece} ما اتعملش، فمفيش حاجة اتبعتت. جرّب تاني. |
| `finishNoHouse` | {house} doesn't do “{pass}”. Choose another, or split the work in the work plan. | {house} مش بتعمل «{pass}». اختار غيرها، أو قسّم الشغل في خطة الشغل. |
| `finishEmpty` | “{pass}” has no shape on the design. Open the design, or send it back to Review. | «{pass}» مالوش شكل في التصميم. افتح التصميم، أو رجّعه للمراجعة. |

Message words (`src/dispatch.js`, the `T` table, new; the blocks in 4.3 are built from them):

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

`{n}` in “black card, ours” is a counted phrase with its unit in four forms (`wh.unit.card.*`, section 9.4).

Reused as they are: `houses.send`, `pr.s.who`, `pr.s.price` (the sum, in the cell as today), `pr.s.noPrice`, `pr.s.others` (its
form, for one kind), `pr.s.loading`, `pr.s.pickFirst`, `proc.print`, `process.paper`, `finish.count.*`,
`houses.via`, `houses.files`, `houses.due`, `houses.custDay`, `houses.needsSample`, `houses.note`,
`houses.sendNow`, `houses.sending`, `houses.sentWhatsApp`, `houses.sentDone`, `houses.sentLine`, `admin.files`,
`admin.recommended`, `admin.foldFiles`, `fmt.pdf`, `fmt.pdf-marks`, `fmt.png`, `fmt.fold-pdf`, `admin.method`,
`job.spec`, `admin.downloadFailed`, `rv.notApproved`, `rv.shopEdit`, `back.open`, `plan.addStep`, `wh.sd.*`,
`msg.network`. Retired with this work: `fmt.gloss-pdf` (replaced by `fmt.mask-pdf`) and the message's one
gloss line.

---

## 5. Part (b): one maker or several

**Who.** Operations and Management (`production`), in today's «خطة الشغل» card (`section.na-card.plan-card`) and
its editor (`dialog.ask-form.plan-dlg`).

**Everything in this part beyond the default (5.2's first line) depends on question M1** and its frames are drawn
last (chief of staff's ruling 9).

### 5.1 Does today's work plan fit as it is? Nearly: one word and three rules are missing

Checked in `src/plans.js`, `src/printers.js`, `src/finance.js` and `public/js/admin.js` (section 11):

1. **No finish kind exists.** A step's kind comes from today's method names (`STEP_PROCESSES`; its word on screen
   is `fin.hp.m.<kind>`), a maker is ticked per product for those same kinds (`kindsOf`, `HOUSE_PROCESSES`), and
   none of them is a finish. So the dashboard cannot say “Al Salam does hot foil”, and the plan cannot have a hot
   foil step.
2. **A step already carries several things.** Today a step is one kind and a list of sides
   (`src/plans.js` 83-87); the editor has the several-can-be-on chips for them («على:»), the plan card prints them
   under the step's name, a step's send takes only its own files, and today's gloss mask is already one of the
   item's sides. So passes fit as **more entries in the list a step already has**: no new field on screen, and
   **five steps stay enough**, because steps are visits, not passes. What is missing is three rules (5.2).
3. **A redo touches one step only.** Today a redo sends the same pieces to the same step again. A finish spoiled at
   a second workshop spoils the printed sheets: the printing has to be done again too, and today's plan has no way
   to say that. This is the largest change of the part (5.4), and it stands or falls with M1 and M3.
4. **Who cuts.** If the finishing is done elsewhere, somebody still trims the letterheads, or cuts, folds and
   glues the folders, after the last finish. Today's steps have no such kind, and **none is drawn here** (5.2).

What already fits and is kept: steps in a fixed order, each step coming back to us and being checked before the
next («كل مرحلة ترجع عندنا قبل اللي بعدها»), one trip, one day, one sample tick and one charge per step, the
maker paying for its mistake by default.

### 5.2 What we propose (the smaller change; chief of staff's ruling 10)

**The default is one maker for everything**, with no plan: the item goes as a whole (3.1). The plan is opened only
when a finish is done somewhere else.

- **One new step kind: «تشطيبات» / “Finishes”**, one more `option` in the step's `select`, beside today's «طباعة
  على الورق» (`fin.hp.m.paper`). A step is one visit to one maker.
- **In the plan editor** (`fieldset.plan-ed-steps`, `.plan-ed-step`), a step shows two labelled rows of the same
  chip, `label.check-chip` with its tick box (44 px on a phone): today's «على:» for the sides, and «التشطيبات في
  المرحلة دي:» for the passes. A print step may carry passes (the printer does them in the same visit); a
  “Finishes” step carries passes only.
- **Passes taken by another step are not repeated as greyed chips.** Each step shows chips only for its own passes
  and the ones still free; the others are one `.muted.small` line under the step: «في مراحل تانية: لمعة مسطّحة
  (١)، لمعة بارزة 3D (١)».
- **Three rules**, checked on saving (`p.na-note.bad[data-pe-msg]`, `role="alert"`, right above the buttons):
  every pass is in exactly one step; the order of work is kept (a step takes only passes that come after the
  earlier steps' passes); printing is the first step. Item A in two steps: step 1 printing + passes 2 to 5 at Al
  Nour; step 2 pass 6 at Al Salam.
- **«تقطيع وتطبيق» is not a step kind here.** What this spec assumes instead: **the last maker in the plan cuts
  (and folds and glues), and its message's last line says so** («٧. القص» / «٥. التقطيع والتطبيق»). If the last
  workshop cannot, the team orders the steps so that a maker who can comes last, or keeps the work at one maker.
  Whether that always works for folders is flagged for the Research chat (12.3 point 6).
- **A black folder** has no print step: its first step is a “Finishes” step.
- **Makers per product** («المطابع والورش» of a product, today's form `pr.f.*`, «بتعمل إيه للمنتج ده»,
  `.pr-kinds` > `label.check-chip`): four new ticks for letterheads and folders only, under one small label line
  («تشطيبات»), named by the full finish names: «لمعة مسطّحة», «لمعة بارزة 3D», «فويل بارز», «بصمة فويل».
  **Per finish, not per foil colour**: a maker that does hot foil does its colours; a colour it does not stock
  shows as a pass with no price in its list (section 7), which is enough.
- **The plan card**: a step's passes are written in the step's header, **`.plan-step`** (`b` = the step's name,
  `small` = what it does, where today's sides already are), in short form, never inside the job's box
  (`.plan-cell`): a waiting box is dimmed, and the names must stay readable. Today's states («مستنية المرحلة ١
  ترجع», sent, back, «سليمة ✓») unchanged.

How the passes are stored in a step is the main chat's (12.1 point 1); the picture is the same either way.

### 5.3 Sending a step

Today's `plan.sendTitle` panel, with 4.2's rules: «لمين؟» offers the makers that do all of **this step's** work;
only this step's files go; the other passes are muted lines with their words; the message is the step form of 4.3.

### 5.4 A problem in a later step

The problem form is **the dialog #337 is changing** (`docs/uiux/work/2026-12-05-remake-which-pieces/`: «اعملها
تاني» by piece), not today's: its pieces field first, its who-pays words (`house.paysHouse` when a blank of ours
was spoiled: item B's black card; `house.paysHouseNoBlank` when none was: item A, whose paper is the printer's),
and its rule that the dialog keeps to the screen with its two buttons at the foot. Two fields are added to it
(also used in section 10):

- «المشكلة في إيه؟» / “Where is the problem?”: several can be on, so a new `askForm` field type **`checks`**
  (a `fieldset` with its `legend` and `label.check-chip` items): one for printing, one per pass, cutting, the
  count. It is recorded with the job so the maker's record and the charge can name the pass. Nothing ticked:
  “Choose where the problem is.” in today's `.ask-form-msg`.
- in a plan, on any step after the first: «إيه اللي هيتعاد؟» / “What has to be made again?”, one of two, the same
  radio field as today's `paysField` (`.ask-radios`): “This step only (the sheets from the earlier steps are
  fine)”, picked first; or “From the first step (the printed sheets are spoiled)”. The second reopens every
  earlier step for the same pieces.

Who pays for the earlier steps' second run is question M3; the form keeps «على حساب مين؟» (`house.paysWho`: the
maker by default; «علينا إحنا» for Management only).

### 5.5 Screens × states

| State | Plan card (in the job card) | Plan editor |
|---|---|---|
| **Empty (default)** | “Sent as a whole to one printer or workshop: the printing and all the finishes. If a finish is done somewhere else, add a step.” (`p.muted.small`) + «ضيف مرحلة», «قسّم الكمية» as today (`.plan-start`) | |
| **Loading** | today's | the dialog opens filled from the item at once |
| **Editing** | | steps with their kind, their two rows of chips and the “in other steps” line; today's parts table under them |
| **Error: a pass in no step** | | above the buttons (today's error place): “Hot foil, holographic isn't in any step. Put it in a step.”; nothing saved |
| **Error: order broken** | | “Printing is the first step.” or “A step can't take a finish that comes before the last step's finishes.” |
| **Error: a “Finishes” step with no pass** | | “Choose at least one finish for this step.” |
| **Error: no maker for a step** (at send) | | the send panel's warning for that step (4.2) |
| **Server errors** (today's) | `planBefore`, `jobMoved`, `planJob` on send | `planSteps` (more than five steps), `houseDue` |
| **Success** | each step's header names its passes; toast `plan.saved` | closes |
| **Not ready** | a step waiting: «مستنية المرحلة ١ ترجع» (`plan.waitStep`), its box dimmed as today, its send button off; its passes stay readable in the step's header | a step already sent cannot be changed (today's rule) |
| **No permission** | without `production`: the card is read-only, no buttons (as today) | does not open |
| **Offline** | `msg.network` toast; the plan on screen stays | `msg.network` in the dialog; her edits stay |
| **Biggest case** | item A in three steps (printing + 2 passes · 2 passes · 1 pass) at 360 (d59): the card stacks, each step's header then its box, each box tagged «المرحلة ٢» (`.plan-cell-tag`); the pass names in the header wrap freely | at 360 a chip is about 140 px, one or two a row: five chips take three or four rows in the step that has them; the error line sits right above the buttons, so they are seen together |

### 5.6 Wording

| Key | English | Arabic |
|---|---|---|
| `fin.hp.m.finishes` (the step's kind) | Finishes | تشطيبات |
| `fin.hp.m.spotuv` (a maker's tick, a price line's finish) | Flat gloss | لمعة مسطّحة |
| `fin.hp.m.raisedgloss` | 3D raised gloss | لمعة بارزة 3D |
| `fin.hp.m.raisedfoil` | Raised foil | فويل بارز |
| `fin.hp.m.hotfoil` | Hot foil | بصمة فويل |
| `pr.f.kindsFinish` (the label line over the four ticks) | Finishes | تشطيبات |
| `plan.wholeFin` | Sent as a whole to one printer or workshop: the printing and all the finishes. If a finish is done somewhere else, add a step. | هتتبعت كاملة لمطبعة أو ورشة واحدة: الطباعة وكل التشطيبات. لو فيه تشطيب بيتعمل في مكان تاني، ضيف مرحلة. |
| `plan.wholeFinBlack` | Sent as a whole to one printer or workshop: all the finishes, then cutting and folding. If a finish is done somewhere else, add a step. | هتتبعت كاملة لمطبعة أو ورشة واحدة: كل التشطيبات وبعدها التقطيع والتطبيق. لو فيه تشطيب بيتعمل في مكان تاني، ضيف مرحلة. |
| `plan.passes` | Finishes in this step: | التشطيبات في المرحلة دي: |
| `plan.passElsewhere` | In other steps: {list} | في مراحل تانية: {list} |
| `plan.e.passLeft` | {list} isn't in any step. Put it in a step. (same separators as `pr.s.noPricePass`) | {list} مش في أي مرحلة. حطّه في مرحلة. |
| `plan.e.printFirst` | Printing is the first step. | الطباعة لازم تبقى أول مرحلة. |
| `plan.e.passOrder` | A step can't take a finish that comes before the last step's finishes. | المرحلة ماينفعش تاخد تشطيب ترتيبه قبل تشطيبات المرحلة اللي قبلها. |
| `plan.e.finEmpty` | Choose at least one finish for this step. | اختار تشطيب واحد على الأقل للمرحلة دي. |
| `house.redoWhere` | Where is the problem? | المشكلة في إيه؟ |
| `house.redoWhere.count` | The count | العدد |
| `house.redoWhere.need` | Choose where the problem is. | اختار المشكلة في إيه. |
| `house.redoScope` | What has to be made again? | إيه اللي هيتعاد؟ |
| `house.redoScope.step` | This step only (the sheets from the earlier steps are fine) | المرحلة دي بس (الورق اللي جاي من المراحل اللي قبلها سليم) |
| `house.redoScope.all` | From the first step (the printed sheets are spoiled) | من أول مرحلة (الورق المطبوع اتبوّظ) |

The four finish words are the names of `names.md` (`finish.*`), under the keys the plan and the makers' form read
(`fin.hp.m.<kind>`, through today's `stepWord` / `kindName`). In `plan.passElsewhere` each name is followed by its
step's number in brackets. Chips in `house.redoWhere` use `job.order.print`, the pass names, `job.order.cut` /
`job.order.cutFold`.
Reused: `plan.title`, `plan.split`, `plan.addStep`, `plan.step`, `plan.steps`, `plan.method`, `plan.on`,
`plan.waitStep`, `plan.sendTitle`, `plan.save`, `plan.saved`, `plan.ok`, `plan.redo`, `fin.hp.m.paper`,
`pr.f.kinds`, `pr.f.kindsHelp`, `pr.f.needKind`, `pr.saved`, `pr.sentForApproval`; from #337's spec:
`house.redoAsk`, `house.paysWho`, `house.paysHouse`, `house.paysHouseNoBlank`, `house.paysUs`, its pieces field.

---

## 6. Part (c): the Review card

**Who.** Operations and Management (`review.view` to see, `review.work` to act). Finance and Warehouse do not see
«المراجعة» (as today). Way in: «اليوم» (the review count), «المراجعة», search, the notification; phone Back
returns to the list (today's `rvRow` → `rvDetail`).

### 6.1 What is added to today's card

Today's card (`rv-*`) shows facts, mock-ups, the artwork per side, the checks, the actions. Today it shows **no
finish and no coverage at all** (only the checks' sentences).

**On a phone the decision comes before the proof**: at 900 px and under, today's aside (`.rv-aside`: the checks,
then the buttons) is moved above the proof column (approved A10). So what the reviewer must read before approving
goes **in the aside, before the buttons**, and the picture stays in the proof column. Added:

1. **Why it is here** (`ul.rv-reasons` > `li.rv-reason`, the plain amber one; not the violet one, which was the
   team's gloss and is removed): the new reason “Has finishes: check where each one goes and its foil colour
   before it is made” (question M2), and today's `rv.reason.accepted` when she went on past a warning.
2. **The passes box, in the aside, right after today's checks box and before the buttons** (`section.rv-box`;
   first on a phone, beside the picture on a computer): heading «التشطيبات» with the count, then a **numbered
   list** (`ol.pass-lines`, the same line the job card, the send panel and «الحسابات» use; not a table): each
   pass's number in the order of work, the finish mark, its full name, and at the line's end its coverage (“34% of
   the sheet”; on a folder “front 5% · back 2%”, which drops under the name at 360). The colour is said once: the
   mark and the name, no colour column and no second dot.
3. **The accepted warnings** stay in today's checks box (`.rv-checks-box`, `.rv-check`, levels `.rv-lv`), above
   the passes box. Their ids and sentences are the customer's-side spec's (`pf.finishText`, `pf.finishGap`,
   `pf.finishMix`, `pf.finishBig`, `pf.finishCover`, `pf.finishWhite`, `pf.blackPhotos`): each sentence already
   names its finish, so nothing is added to them here. Item A shows two: flat gloss over the coverage warning
   number, and the seal's small text in hot foil, holographic.
4. **A facts line** (`dl.rv-facts`): «التشطيبات: لمعة مسطّحة، لمعة بارزة 3D، فويل بارز ذهبي، فويل بارز فضي،
   بصمة فويل هولوجرام» (full names, the order of work). On a black folder also «الورق: كارت أسود» with
   `paper.blackcard.help`.
5. **The picture, in the proof column, after today's artwork** (`figure.rv-art`, its heading as today's
   `figcaption b`: «التشطيبات: الأمام» / “Finishes: Front”), showing **what the customer saw on her proof**, with
   the same two rows of chips and the same words (`ux-spec-customer.md` 4.5 and 8.8). Each row is `.na-chips`
   (one on at a time), a `role="group"` with its label; on a phone each is one line that scrolls sideways, the
   chosen chip scrolled into view:
   - the view: «التصميم» · «التشطيبات بس» · «التشطيبات فوق التصميم» (picked first here);
   - the finish: «الكل» (picked first) and one chip per pass, which shows that pass alone in the two finish views;
   - the picture sits in today's `.rv-board` (no checkerboard: the views are whole pictures) and opens large with
     today's zoom. Each pass is drawn in its own look (the customer's-side spec's, the UI designer's to draw),
     never told apart by colour alone.
6. **On a black folder**: one neutral `.na-note` over the picture: “Black card: no ink. Everything on it is a
   finish.” «التصميم» shows the black card with its finishes; «التشطيبات بس» the shapes alone (as on her proof).
7. **On the list row** (`rvRow`, in its `.rv-line` beside the product): the job card's own pill
   (`.pill.proc-tag`, “5 finishes”; on a black folder also “Black card · no printing”), so the same fact looks the
   same on both screens. Not `.na-tag`.
8. **Removed**: everything about the team placing the gloss (the team's part of the card, its reason, its fee).

The actions (`rvActions`: approve, send back to the customer with a note, open in the editor, replace a file) are
today's, unchanged. What the reviewer is asked to look at is in the reason's own sentence; there is no new tick
list. d25 to d28 are drawn in the phone's order: reasons, checks, passes box, buttons, then the proof.

### 6.2 Screens × states

| State | The passes box (aside) | The picture and its chips (proof column) |
|---|---|---|
| **Empty** (no finish on the item) | not there; no facts line, no reason, no pill: today's card | not there |
| **Loading** | shows at once (names and coverage come with the item) | the picture's place at its final size with today's `.spinner` and “Making the finishes' pictures…” |
| **Partly loaded** | whole | «التصميم» ready, the finish views still coming: their chips show but are off until ready |
| **Error** | whole; the actions still work | in the picture's place, in the “bad” ink: “The finishes' pictures didn't load.” + «جرّب تاني» (`.btn.btn-sm`); today's `rv.loadFailed` when the whole card fails |
| **Success** | the numbered list | picture + the two rows of chips |
| **Not ready** | an item whose customer has not approved her proof yet is not in «المراجعة» (today's rule) | |
| **Accepted warnings** | the reason `rv.reason.accepted` on top; the checks box open over the passes box, the accepted ones at level “warning” | |
| **No accepted warnings** | today's `rv.checksPass` in the checks box | |
| **No permission** | without `review.view` the tab is not there; without `review.work` the card is read-only (as today) | |
| **Offline** | `msg.network` toast on an action; the card stays | |
| **Biggest case** | item A: 5 lines, each on one line at 360 («٦. بصمة فويل هولوجرام» + «٣٪ من الورقة»); 2 accepted warnings over them | 3 view chips, and 6 finish chips (all + 5 passes) in one line that scrolls sideways |
| **Black folder** | 3 lines, each with its two panels' coverage under the name; the foils told by their marks and names “gold”, “white” | the note; 4 finish chips (all + 3 passes) |
| **List** (`rvRow`) | the pill(s) of 4.1 on the row | |
| **Empty list** | today's `rv.empty` / `rv.mineNone` | |

### 6.3 Wording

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

The passes box's heading is `finish.words` («التشطيبات») with `finish.count.*` after it.
Reused: `rv.proof`, `rv.artwork`, `rv.mockup`, `rv.checks`, `rv.checksPass`, `rv.checksNone`, `rv.level.*`,
`rv.reason.accepted`, `rv.shopEdit`, `rv.empty`, `rv.mineNone`, `rv.loadFailed`; from the customer's side:
`gloss.view.art`, `finish.view.only`, `finish.view.over`, `finish.view.all`, `finish.count.*`, `finish.side.*`,
`pf.finish*`, `pf.blackPhotos`; `job.finFile.cover2`, `job.blackcard`,
`job.finFile.retry`, `paper.blackcard`, `paper.blackcard.help`, the pass and colour names.
Retired: `rv.reason.glossTeam` and the team-gloss words.

---

## 7. Part (d): the price list per finish at «المطابع والورش»

**Who.** Finance and Management (`payables`: today's right for a maker's price list). Operations sees no prices.
Where: «الموردين والمطابع والورش» → a printer or workshop → the card «قايمة أسعارها» (`fin.hp.*`; folded on the
page in the approved direction, card 10). Back: `fin.back`.

### 7.1 What is added

Inside the same card (`.na-card.fin-prices-card`, inside the page's fold «قايمة أسعارها», card 10), under today's
table (`table.fin-table.fin-prices`: product, size and method, first side, each extra side), a second table of the
same kind: **«أسعار التشطيبات» / “Finish prices”**, with its own head (`.fin-st-head`: the title and the button
«سعر تشطيب جديد», `.btn.btn-sm`) and its note (`p.muted.small.fin-card-note`).

**Groups are chips, not folds** (the list is already a fold of the page: no fold inside a fold). In the table's
head, one row of `.na-chips` (one on at a time): one chip per product and pack that has prices (“Letterhead Paper
· 5,000 sheets”, its count in the chip's `small`). The table shows the chosen group only. Product and pack are the
chip, so **inside a group the table has four cells**, which is exactly today's phone card:

| Cell | What it holds |
|---|---|
| «التشطيب» / “Finish” (bold; the row's first cell, today's `button.fin-link`, opens the line; the finish mark before the name) | the full finish name («فويل بارز») |
| «لون الفويل» / “Foil colour” (small) | the colour's name for a foil line, or «أي لون» / “Any colour”; empty for the two glosses |
| «السعر للكمية كلها» / “Price for the pack” | one amount for the whole pack, as a quote gives it (the plan: “per pack”); at the row's end, money through `POD.money` |
| «أيام شغل زيادة» / “Extra working days” | empty or a whole number, with its label on a phone; only when the quote adds days |

Lines sort in the order of work, a foil's colours in the order of `names.md`. For the build file: today's
`.fin-link` is 32 px high and is the only way into a line; on a phone the name's target is drawn at 44 px.

**The form** is the money screens' own dialog (**`dialog.fin-dlg`**, as today's price form, with `.na-form`; it
scrolls inside itself on a phone), not `dialog.ask-form`: product and pack (two `select`s side by side; the packs
follow the product, from 1,000 up); finish (a `select` of the four); foil colour (a `select` that shows only for
raised foil and hot foil; white only under hot foil; first choice “Any colour (same price)”, like today's «أي
طريقة»); price for the whole pack (`.fin-in`); extra working days (optional) with one hint line. A line for one
colour wins over the “any colour” line. Buttons: today's «احفظ السعر», «شيل السعر ده».
- **One error at a time**, as today's price form: one `p.na-note.bad` above the buttons, focus moved to the field
  it speaks of. Fixing it and saving again shows the next, if any.
- The colour is a native `select`: its open list is the phone's own, not ours to draw. d35 shows the field closed
  on its choice, with the six names written beside the frame. Names only: no swatch can sit in a `select`.

**Each pass is priced on its own**: a job with gold and silver raised foil takes two lines' prices, even when
both come from one “any colour” line.

**What the days are, and where they go.** Two different things:
- **The maker's own extra days** live here, on its finish price line. They show in the send panel as a hint under
  the agreed day (4.2) and nowhere else. They never change a date by themselves.
- **The days the customer is told** are not here. They belong with the finish's selling price (one number per
  finish), which today lives in the products' own file and has no dashboard screen (question M4). Until a quote
  says otherwise there are none (the plan: no days for a finish).

**Samples.** The interface has no “sample” switch: a price in a maker's list is whatever Finance typed. In the
pictures every amount is marked «عينة» / “sample” beside the frame.

### 7.2 Screens × states

| State | The finish prices table | The form |
|---|---|---|
| **Empty** | today's «لسه مفيش أسعار» look in this card (`p.muted.fin-allpaid`, not a dashed box inside a card inside a fold): “No finish prices yet. Add what they charge for each finish they do.” + the button; no chips | opens empty, the product not chosen |
| **Loading** | today's card loading | |
| **Partly loaded** | today's table can show before this one; its place keeps its height | |
| **Error on load** | today's `fin.loadFailed` | |
| **Error in the form** | | one sentence at a time above the buttons: product, finish, pack, price, days (7.3); a line that already exists: `fin.fp.e.dup`; the server's `badPrices` for anything else |
| **Success** | toast `fin.hp.saved`; the new line is in its place and its group's chip is the chosen one | closes |
| **Not ready** | a maker not ticked for any finish (5.2): the table still shows, with one muted line “They aren't set to do any finish yet.” for everybody who sees the list; **the link to the product's makers form shows only to a role with `houses.edit`** (Management here: Finance, who owns the list, has no such right and sees the line without a link) | |
| **No permission** | without `payables` the card is not shown (as today) | |
| **Offline** | `msg.network` | `msg.network` in the form; what she typed stays |
| **Biggest case** | a maker that does everything, for both products, three packs each: 6 chips (one line that scrolls sideways on a phone, the chosen one in view), up to 13 lines in a group; at 360 the rows are today's phone cards, about 62 px each | six fields; the dialog scrolls inside itself |

### 7.3 Wording

| Key | English | Arabic |
|---|---|---|
| `fin.fp.title` | Finish prices | أسعار التشطيبات |
| `fin.fp.new` | New finish price | سعر تشطيب جديد |
| `fin.fp.note` | One price for each finish and each foil colour, for the whole pack. A finish with no price here goes on their account at 0 until you set it. | سعر لكل تشطيب ولكل لون فويل، للكمية كلها. تشطيب من غير سعر هنا بينزل على حسابها بصفر لحد ما تحدده. |
| `fin.fp.none` | No finish prices yet. Add what they charge for each finish they do. | لسه مفيش أسعار تشطيبات. ضيف سعر كل تشطيب بيعملوه. |
| `fin.fp.noKinds` | They aren't set to do any finish yet. | لسه مش متحدد إنهم بيعملوا أي تشطيب. |
| `fin.fp.setKinds` (the link, `houses.edit` only) | Set what they do | حدد بيعملوا إيه |
| `fin.fp.groups.aria` | Product and pack | المنتج والكمية |
| `fin.fp.group` (a chip) | {product} · {pack} | {product}، {pack} |
| `fin.fp.c.finish` | Finish | التشطيب |
| `fin.fp.c.price` | Price for the pack | السعر للكمية كلها |
| `fin.fp.c.days` | Extra working days | أيام شغل زيادة |
| `fin.fp.anyColourShort` (in the table) | Any colour | أي لون |
| `fin.fp.pack` | Pack | الكمية |
| `fin.fp.finish` | Finish | التشطيب |
| `fin.fp.anyColour` (in the form) | Any colour (same price) | أي لون (نفس السعر) |
| `fin.fp.price` | Price for the whole pack | السعر للكمية كلها |
| `fin.fp.days` | Extra working days (optional) | أيام شغل زيادة (اختياري) |
| `fin.fp.days.help` | Only if their quote adds days for this finish. It shows when you send them a job. | بس لو عرض السعر بتاعهم بيزوّد أيام للتشطيب ده. بتظهر وإنت بتبعتلهم شغل. |
| `fin.fp.e.finish` | Choose the finish. | اختار التشطيب. |
| `fin.fp.e.pack` | Choose the pack. | اختار الكمية. |
| `fin.fp.e.price` | The price: a number like 1500 or 1500.50. | السعر: رقم زي ١٥٠٠ أو ١٥٠٠٫٥٠. |
| `fin.fp.e.days` | Days: a whole number, or leave it empty. | الأيام: رقم صحيح، أو سيبه فاضي. |
| `fin.fp.e.dup` | They already have a price for this finish and pack: change that line instead. | ليها سعر للتشطيب ده بالكمية دي خلاص: عدّل السطر بتاعه. |

Reused: `fin.hp.title`, `fin.hp.note`, `fin.hp.product`, `fin.hp.e.product`, `fin.hp.save`, `fin.hp.saved`,
`fin.hp.drop`, `foil.colour` (the colour column and the form's field) and the colour names, the finish names
(`fin.hp.m.<kind>`, 5.6), `fin.back`, `fin.loadFailed`, `msg.network`; server `badPrices`, `houseNotFound`.

---

## 8. Part (e): «الحسابات», the cost lines per finish

**Who.** Finance and Management (`costs.edit`, `orders.amounts`, `payables`). Operations and Warehouse see no
amounts. Where: «الحسابات» → the order → the cost box (`costBox`, `.acc-cost-line`), and the maker's page →
its jobs (`fin.j.*`). Way in also from the order page and the search.

### 8.1 On the order (the cost box)

Today each item is one `.acc-cost-line` (name · size · sides · price), a small line with its real cost and what it
is made of (`acc.parts`: «الخامة السادة {blank} + طباعة {print} + أخرى {other}», plus `acc.partsEmb`,
`acc.partsSupply`, `acc.partsPack`) and where the numbers came from (`acc.src.*`), and **one** real-cost box.

Kept: one line per item, one real-cost box per item (the real cost stays one number she can put right).
Added:

1. In the parts line, one more part in today's pattern: « + تشطيبات {v}» / “ + finishes {v}” (the sum of the
   passes).
2. Right under the item's line, as its sibling, a fold (`details.na-fold`, closed by default; its summary is
   «تكلفة التشطيبات (٥)»): **one read-only line per pass** (`ol.pass-lines`): the mark and the full pass name ·
   the maker (its name isolated, `<bdi>`) · the amount at the line's end. Where the amount came from is **plain
   text** in the secondary ink after the maker, as today's `(acc.src.*)`, not a tag:
   - sent: “what the printer or workshop charged”;
   - not sent yet: “from their price list (not sent yet)”; no maker picked yet: one line, “No printer or workshop
     yet: the finishes' cost shows after it is sent.”
   The line's **states are today's tags**: «من غير سعر: حدده» (`.na-tag.amber`, `fin.j.noPrice`), «اتعادت: مش
   محسوبة تاني» (`.na-tag.red`, `fin.j.redo`), «اتعادت» (`.na-tag`, `fin.j.redoCharged`, with “Remade at our
   cost: {amount}”). A tag is a state, never the button: the way in to set a missing price is a separate
   `.link-btn` beside the tag, «حدد سعره», which opens the maker's job (8.2).
3. On a black folder, today's «طباعة {print}» part reads «تقطيع وتطبيق {v}» / “cutting and folding {v}”
   (there is no printing), and the blank part is the black card at what it cost.

The lines are read here and changed at their source (the maker's job, below), so one number is never typed in two
places.

### 8.2 On the maker's account (its jobs)

Today: one charge per trip, a row in the maker's jobs (`button.na-row.fin-jrow`) with the amount, tags «اتعادت:
مش محسوبة تاني» / «اتعادت» / «من غير سعر: حدده», and **the row's tap opens the job's own dialog** to put the
amount right (Finance's change waits for Management's approval, as today).

Proposed: **still one charge per trip** (one row, one total, one entry in the books).
- **The row** gains one more `small`: what the job was (“printing + 5 finishes”; on a black folder “3 finishes”).
  It does not open into a fold: it is a button, and one tap cannot mean two things.
- **The lines per pass live in the job's dialog**, which the row already opens (`jobDialog`): the read lines in
  today's `dl.fin-dl` (printing, then one line per pass with the mark and the full name), **one amount field a
  line** (`.fin-in`), and the total in the dialog's live line (`.fin-live`, read out as it changes). A line with no
  price shows «من غير سعر: حدده» beside its empty field. Saving is today's (one save for the job; Finance's change
  waits for approval).

Whether the main chat stores it as one charge with lines (our recommendation: fewer rows, one total to match the
maker's bill) or one charge per pass is its decision (12.1 point 3); the picture is the same either way.

### 8.3 Accounts (today's, none invented)

| What | Today's accounts | For finishes |
|---|---|---|
| A job sent to a maker | Dr 1320 «شغل تحت التنفيذ» / Cr 2150 «المطابع والورش» (the maker as the party) | the same: a finish is the maker's work like printing; the split per pass lives on the charge's lines, not in new accounts |
| The order ships | Dr 5200 «الطباعة والتنفيذ عند المطابع والورش» (5500 for a gift) / Cr 1320 | the same |
| An extra on the maker's bill | Dr 5200 / Cr 2150 | the same |
| The black folder card | a blank: stock 1310, used 5100, as today's blanks | the same; when the maker brings the card it is inside the maker's price and never in our stock |
| Foil | none of ours | the maker's; never a stock item, never a production supply of ours |
| Spoiled work that is ours to bear | 5400 (waste) | the same |

We recommend **no new account**. If Management later wants a report of cost per finish, it can be read from the
charges' lines without touching the chart of accounts. The main chat confirms (12.1 point 3).

### 8.4 A remake (today's rules, followed)

- **At the maker's cost** (the default): the second trip is written with amount 0 and the tag «اتعادت: مش محسوبة
  تاني»; every pass line of it shows 0. If a blank of ours was spoiled (item B's black card), it goes on the
  maker's account as today (`house.paysHouse`); where no blank of ours is in it (item A: the paper is the
  printer's), the sentence is #337's `house.paysHouseNoBlank`, with no word about a blank.
- **At our cost** (Management only, `house.paysUs`): the second trip is charged as a new trip, tag «اتعادت»,
  with its lines per pass; what was spoiled goes to waste (5400) as today.
- **One pass wrong on sheets that are otherwise fine** (e.g. the wrong foil colour): the sheets cannot be used
  again, so the whole item is remade; it is still one remake with one “who pays”.
- **Two makers, the second spoils the first's printing**: today's rules have no answer; question M3 and 12.1
  point 5.

### 8.5 Screens × states

| State | The order's cost box | The maker's job (row and dialog) |
|---|---|---|
| **Empty** (no finish) | today's line, no fold | today's row and dialog |
| **Loading** | today's | today's |
| **Partly loaded** | the item's line first; the fold's count appears with the lines | |
| **Not ready: not sent yet** | lines from the price list of the maker picked in the plan, each followed by “from their price list (not sent yet)”; no maker yet: one line “No printer or workshop yet: the finishes' cost shows after it is sent.” | no row yet |
| **No price** | the pass's line: the tag «من غير سعر: حدده» and the link «حدد سعره» | the row's tag as today; in the dialog that line's field is empty with the tag beside it; the total counts it as 0 |
| **Success** | all lines from the charge; the parts line's « + تشطيبات» equals their sum | saved: today's toast; Finance: the wait for Management's approval, as today's job-cost change |
| **Error** | today's `fin.loadFailed`; saving the real cost: today's `badAmount` | in the dialog, today's place: `badAmount`, `jobChargeGone` |
| **Remake** | the remade trip's lines under the first's, with their tag | the second row with its tag |
| **No permission** | without `costs.edit` / amounts: the box is not shown (as today) | not shown |
| **Offline** | `msg.network` | `msg.network`; what she typed stays |
| **Biggest case** | item A in two steps and one remake: 5 pass lines + 5 remade lines in the fold (closed by default); at 360 each line is two lines (name and maker · amount and tag) | the dialog with 6 lines and 6 fields, scrolling inside itself; the total always in view above the buttons |

### 8.6 Wording

| Key | English | Arabic |
|---|---|---|
| `acc.partsFinish` |  + finishes {v} |  + تشطيبات {v} |
| `acc.partsCutFold` | cutting and folding {v} | تقطيع وتطبيق {v} |
| `acc.fin.title.one` | The finish's cost (1) | تكلفة التشطيب (١) |
| `acc.fin.title.two` | The finishes' cost (2) | تكلفة التشطيبين (٢) |
| `acc.fin.title.few` | The finishes' cost ({n}) | تكلفة التشطيبات ({n}) |
| `acc.fin.title.many` | The finishes' cost ({n}) | تكلفة التشطيبات ({n}) |
| `acc.fin.src.charged` | what the printer or workshop charged | اللي المطبعة أو الورشة حاسبتنا عليه |
| `acc.fin.src.list` | from their price list (not sent yet) | من قايمة أسعارها (لسه ما اتبعتش) |
| `acc.fin.noHouse` | No printer or workshop yet: the finishes' cost shows after it is sent. | لسه مفيش مطبعة أو ورشة: تكلفة التشطيبات هتظهر بعد الإرسال. |
| `acc.fin.redoUs` | Remade at our cost: {amount} | اتعادت على حسابنا: {amount} |
| `acc.fin.setPrice` | Set its price | حدد سعره |
| `fin.j.made.one` | printing + 1 finish | طباعة + تشطيب واحد |
| `fin.j.made.two` | printing + 2 finishes | طباعة + تشطيبين |
| `fin.j.made.few` | printing + {n} finishes | طباعة + {n} تشطيبات |
| `fin.j.made.many` | printing + {n} finishes | طباعة + {n} تشطيب |
| `fin.j.lines` | What this job is made of | تفاصيل الشغلانة |
| `fin.j.linePrint` | Printing | الطباعة |
| `fin.j.total` | Total | الإجمالي |

Reused: `acc.making`, `acc.parts`, `acc.partsEmb`, `acc.partsSupply`, `acc.partsPack`, `acc.realCostItem`,
`acc.src.*`, `fin.j.redo`, `fin.j.redoCharged`, `fin.j.noPrice`, `fin.j.redoNote`, `fin.j.noPriceNote`,
`finish.count.*` (a black folder's job: “3 finishes”), `house.paysWho`, `house.paysHouse`,
`house.paysHouseNoBlank` (#337), `house.paysUs`; server `badAmount`, `jobChargeGone`.

---

## 9. Part (f): the warehouse, the black folder card

**Who.** Finance and Management add the item, set its supply mode and its suppliers' prices (`wh.items`,
`wh.mode`, `wh.prices`). Warehouse counts it and hands it over (`wh`, `wh.qty`), with no prices. Operations sees
it in the send panel's blanks block. Where: «المخزن» → «الأصناف» → the chip «خامات سادة».

**Parts.** Everything is the warehouse's own family, nothing new and no `na-*` part inside «المخزن»: the chips
(`.whm .wchips` > `.wchip`; blanks, production supplies and packaging stay three chips), the rows (`.wrows` >
`.wrow.wh-it-row`, «قرب يخلص» as today's amber tag), the item's page (`.wcard.wh-it-page` with its head and
numbers, `.wnums` > `.wnum`), the supply-mode card (`.wh-it-modes`), and today's neutral rule line (`.whm .rule`)
for the linked product line and the foil line.

### 9.1 The rule

- The black folder card is a **blank** («خامة سادة»), an item of its own: «كارت أسود للفولدرات» / “Black folder
  card”. It is never counted with the white folder card and never under a plain «خامات». It is **drawn as a
  blank**, as the plan says, with one question on the sheet (M5): the same day's ruling on #337 counted cards made
  on paper as production supplies, and the two kinds never mix.
- Its **unit is the card** («كارت»): one count, one warning level, one place on the shelf. Not a line per pack.
- **Who brings it** is today's supply mode, chosen on the item by whoever may (`wh.items.f.mode`): on the shelf
  («بنخزّنهم»), bought per order («بيتشتروا مع الطلب»), or the printer or workshop brings it («المطبعة/الورشة
  بتوفّرهم»). The plan: “from us or from the printer as the product says”.
- **Foil is the printer's or workshop's.** It is not a blank and not a production supply of ours: it is never an
  item here and never on a hand-over slip. One line on the item's page says so, so nobody adds foil as stock.
- Who sells us the black card is a «مورد» (a seller of blanks): the item's «أسعار الموردين» as today.
- Nothing is cut or stuck ahead: cards are held only for a paid order (nothing is made without a customer's
  order).

### 9.2 Journey

1. Finance: «المخزن» → «الأصناف» → «صنف جديد»: name «كارت أسود للفولدرات», kind «خامة سادة», unit «كارت», warning
   level, supply mode, linked to «فولدرات شركات» on black card only (9.3), supplier's price.
2. An order of black folders is paid: the cards it needs are held for it (today's reserve) or go on the
   buy-for-the-order list (today's per-order mode); with the maker's mode nothing is held.
3. Operations sends the job: the blanks block (`wh.sd.*`) lists «كارت أسود للفولدرات» with what is needed, on the
   shelf and reserved; one hand-over slip to the maker, with no prices, as today.
4. Warehouse hands the cards over (the slip), and counts what the maker gives back, as today's blanks.
5. A count («جرد») of the item is today's count.

### 9.3 What the Warehouse chat has to settle (not designed here)

Today a blank linked to a product becomes **a line per size × colour** of that product
(`wh.items.f.productHelp`), and the product's recipe takes from it for every order of the product. For folders the
“sizes” are packs (1 … 250 folders, 1,000 and more to come) and the “colour” is the paper. So as it is: (1) the
black card would get a line per pack, which is wrong: it must be one line, in cards; (2) the recipe would take
black card for white folders too: it must take it only when the paper is black, as many cards as the pack has
folders (times the cards one folder needs: a sample of 1 here, the maker's sheet size decides). See 12.2.

### 9.4 Screens × states

| State | «الأصناف» (list) | The item's page | The send panel's blanks block |
|---|---|---|---|
| **Empty** | today's `wh.items.none`; under «خامات سادة» with no black card yet: nothing special | | `wh.sd.nothing` when the maker brings the card |
| **Loading** | today's | today's | `wh.sd.loading` |
| **Success** | the row: the name, its kind «خامة سادة», its count in cards, its mode line (`wh.items.lines.*`) | count, held for orders, warning level, mode, linked product line “For “Presentation Folders” on black card only”, the foil line | the card × the number needed, `wh.sd.onShelf`, `wh.sd.reserved.*`; the button `wh.sd.sendAnd` |
| **Running low** | today's «قرب يخلص» tag and chip | the same | |
| **Not enough for the order** | | | today's `wh.sd.short` «ناقص {n}» and `wh.sd.noStop` (sending does not wait) |
| **Not ready: recipe not linked** | today's `wh.items.recipeAddShort` «طلباته لسه مش بتحجز منه» | today's `wh.items.recipeAdd` | `wh.sd.nothing` |
| **Error** | today's load error | today's form errors | `wh.sd.notMade` (sent, the slip not made) |
| **No permission** | Warehouse: counts only, no prices, no “new item”; the mode locked (`wh.items.f.modeLocked`) | the same | Operations sees the block without prices (it has none) |
| **Offline** | `msg.network` | `msg.network` | `msg.network`; nothing sent |
| **Biggest case** | 1,000 folders need 1,000 cards (sample) with 400 on the shelf: 600 short | the count “1,000 cards” in the four forms | «كارت أسود للفولدرات ناقص ٦٠٠ في المخزن الرئيسي» (`wh.sd.shortAt`) |

### 9.5 Wording

| Key | English | Arabic |
|---|---|---|
| `wh.blackcard.name` (the item's own name, typed once; same words as `job.blank.name`) | Black folder card | كارت أسود للفولدرات |
| `wh.blackcard.for` | For “{product}” on black card only | لـ «{product}» على كارت أسود بس |
| `wh.blackcard.foil` | The foil is the printer's or workshop's: it isn't kept or counted here. | الفويل بتاع المطبعة/الورشة: مش بيتخزّن ولا بيتعدّ هنا. |
| `wh.unit.card.one` | 1 card | كارت واحد |
| `wh.unit.card.two` | 2 cards | كارتين |
| `wh.unit.card.few` | {n} cards | {n} كروت |
| `wh.unit.card.many` | {n} cards | {n} كارت |
| `wh.items.short` | Short {n} for the paid orders | ناقص {n} للطلبات المدفوعة |

Reused: `wh.tab.items`, `wh.items.new`, `wh.items.chip.blank`, `wh.items.chip.low`, `wh.items.lowTag`,
`wh.items.lines.stock`, `wh.items.lines.perOrder`, `wh.items.lines.house`, `wh.items.f.*` (name, kind, unit,
warning level, linked product, supply mode, suppliers' prices), `wh.items.saved`, `wh.items.recipeAdd*`,
`wh.sd.*`.

---

## 10. Part (g): the check when it comes back

**Who.** Operations and Management (`production`), in the job card after «استلمناها» (today's `house.back`,
`house.backSaid`, buttons «سليمة ✓» and «فيه مشكلة: يتعاد»).

### 10.1 What is added

Today a glossed item shows one or two plain lines (`house.glossCheck`, `house.glossSheets`) inside `houseLine`, in
the panel's head. **They cannot stay there**: the head does not scroll, and nine lines with pictures would fill a
phone and leave no body. So:

- **In the head**, as today: the pill «رجع من المطبعة/الورشة: محتاج فحص» (`.pill.pay-check` in `.house-line`).
- **The check is a card, first in the panel's body** (`section.na-card` with an `h3`: «افحص قبل «سليمة ✓»»). This
  replaces the place approved for the gloss lines on #306; d49 shows it, and Management's yes on that picture
  covers the move.
- **The buttons** stay in the panel's foot (`.na-actions`: «سليمة ✓» twice as wide, «فيه مشكلة: يتعاد»), always in
  view.

The card's lines, in this order:

1. the count, a plain line: «العدد: ٥٬٠٠٠ ورقة»;
2. printing (not on a black folder), a plain line: the colours and the place as in the picture;
3. **one row per pass** (`.na-row`), in the order of work: at its start the same small mask picture as the files
   card (`.pass-thumb`, opening in `.na-zoom`), so she compares the piece in her hand with the shape; **the pass
   is the row's title** (`b`: the mark and the full name); under it (`small`) what to look at, **without the
   pass's name again**, and for a foil the colour said in words:
   - flat gloss: in its place, an even shine, no missing spots;
   - 3D raised gloss: in its place (±0.2 mm), raised all over the shape;
   - raised foil: the foil is gold, in its place, raised, nothing peeling;
   - hot foil: the foil is holographic, in its place, the thin lines complete;
4. plain lines for all: no finish on the cut edges and the pieces not stuck together; on a folder, no cracks on the
   fold;
5. on a black folder: the card is real black all through (look at the cut edge) and has no ink;
6. the packing line when a finish covers more than its warning number (30% in the samples) or the piece folds: a
   sheet between the pieces.

**Plain lines and rows, no ticks**: one button, «سليمة ✓», says all of it is fine, as today (and as the approved
«كله رجع سليم»). Ticking five to ten boxes on a phone for every job would be skipped; what matters is that the
rows name each pass and its colour.

**A plan step's check** (depends on M1; d60, drawn last). A step's buttons are not in the panel's foot: they are in
the step's box in «خطة الشغل» (`.plan-cell`, `.plan-acts`: `plan.ok` «سليمة ✓», `plan.redo` «فيها مشكلة»), as
today. The check card is still **first in the body**, one card for each job that is back (step and part), its
heading naming the step («افحص المرحلة ١ قبل «سليمة ✓»») and the maker. It lists only what that step did (step 1:
printing and its passes; the last step: its passes and the cutting), plus the count. Its last line is a link
(`.link-btn`, 44 px on a phone) «روح لزراير المرحلة ١», which scrolls to that step's box and puts the focus on
its «سليمة ✓»: on a phone the plan card is three cards further down.

**«فيه مشكلة: يتعاد»** (and a step's «فيها مشكلة») opens **#337's dialog** with the two fields of 5.4:
«المشكلة في إيه؟» (the `checks` field: printing, each pass, cutting, the count), and in a plan «إيه اللي
هيتعاد؟». Then that dialog's own pieces field, reason and «على حساب مين؟», in its order; it keeps to the screen
with its two buttons at the foot (eight chips, the reason and two radio groups are taller than a phone).

The ±0.2 mm and the 30% are today's raised-gloss values; the other finishes' limits come from the printer's test
(12.3). Until then the lines say “in its place” with no number.

### 10.2 Screens × states

| State | The check card (first in the job card's body) |
|---|---|
| **Empty** (no finish) | no card: today's lines only |
| **Not ready** (sent, not back) | no card; today's `houseLine` (sent to, the day) and «استلمناها» |
| **Back, to check** | the pill in the head; the card; the two buttons in the panel's foot |
| **Back, a plan step** | the pill; the card with the step's heading and the link to the step's buttons; the buttons in the step's box (d60) |
| **Loading / partly** | lines and rows at once; the small pictures after, their places kept at 52 × 52 |
| **Pictures failed** | the rows stay (they are what matters); the picture's place stays empty; no error line |
| **Success** | «سليمة ✓»: today's toast and the job moves on; the card goes; in a plan the next step's send opens |
| **Problem form: nothing chosen** | “Choose where the problem is.” in the dialog's message place; the dialog's own rules for the pieces and the reason stay |
| **Server errors** (today's) | `jobMoved`, `ownerOnly` (somebody not Management choosing «علينا إحنا»), `planBefore` |
| **No permission** | without `production`: the card shows, no buttons (as today) |
| **Offline** | `msg.network`; her choices in the form stay |
| **Biggest case** | item A (d49): the count, printing, 5 pass rows, the edges line, the packing line; each row's sentence is two lines at 360 (three for the longest English one); the card scrolls with the body and the buttons stay in the foot |
| **Black folder** | the count, 3 pass rows (3D raised gloss; “the foil is gold…”; “the foil is white…”), the edges line, the fold line, the black card line, the packing line |

### 10.3 Wording

| Key | English | Arabic |
|---|---|---|
| `house.finCheck.title` | Check before “Fine ✓” | افحص قبل «سليمة ✓» |
| `house.finCheck.titleStep` | Check step {n} before “Fine ✓” | افحص المرحلة {n} قبل «سليمة ✓» |
| `house.finCheck.toStep` | Go to step {n}'s buttons | روح لزراير المرحلة {n} |
| `house.finCheck.count` | The count: {qty} | العدد: {qty} |
| `house.finCheck.print` | Printing: the colours and the place as in the picture. | الطباعة: الألوان والمكان زي الصورة. |
| `house.finCheck.spotuv` | In its place, an even shine, no missing spots. | في مكانها، لمعة متساوية، ومفيش حتت ناقصة. |
| `house.finCheck.raisedgloss` | In its place (±{mm} mm), raised all over the shape. | في مكانها (±{mm} مم)، وبارزة في الشكل كله. |
| `house.finCheck.raisedglossNoMm` | In its place, raised all over the shape. | في مكانها، وبارزة في الشكل كله. |
| `house.finCheck.raisedfoil` | The foil is {colour}, in its place, raised, nothing peeling. | لون الفويل {colour}، في مكانه، بارز، ومفيش حاجة مقشّرة. |
| `house.finCheck.hotfoil` | The foil is {colour}, in its place, the thin lines complete. | لون الفويل {colour}، في مكانه، والخطوط الرفيعة كاملة. |
| `house.finCheck.edges` | No finish on the cut edges, and the pieces are not stuck together. | مفيش تشطيب على حواف القص، والقطع مش لازقة في بعض. |
| `house.finCheck.fold` | No cracks on the fold. | مفيش تشريخ عند الطيّة. |
| `house.finCheck.black` | The card is real black all through (look at the cut edge), with no ink on it. | الكارت أسود حقيقي من جوّه (بُص على حافة القص)، ومفيش حبر عليه. |
| `house.finSheets` | Packing: put a sheet between the pieces so the finish does not stick. | في التغليف: حط ورقة بين القطع عشان التشطيب مايلزقش. |

`{colour}` is the colour's name in lower case in English (“gold”), as it is in Arabic («ذهبي»).
Reused: `house.back`, `house.backSaid`, `house.checkedOk`, `house.redo`, `plan.ok`, `plan.redo`, the 5.6 keys
`house.redoWhere*` and `house.redoScope*`; from #337's spec: `house.redoAsk`, `house.paysWho`, `house.paysHouse`,
`house.paysHouseNoBlank`, `house.paysUs`. Retired: `house.glossCheck`, `house.glossSheets` (their sense is in the
lines above).

---

## 11. What was checked in the code (read only)

| What the spec relies on | Where |
|---|---|
| Roles and rights: Operations has review, production, files and no amounts; Finance has payables, costs, stock items, modes and prices; send and plan need `production`; a maker's prices need `payables` | `src/roles.js` 66-87, 196-197, 208, 231, 330, 343, 429-430 |
| The job card's parts and order (pills, `houseLine`, pictures + spec, files, send, plan, back) | `public/js/admin.js` 2828-2861 (`jobPanelHtml`), 929-957 (`spec`) |
| Print files block, recommended format, the folded piece's flat file | `public/js/admin.js` 1003-1017, 1022-1107 |
| The send panel: makers' cards with price, formats' ticks, day, sample, blanks block, errors beside the button | `public/js/admin.js` 1138-1305; several pieces together 1311-1420 |
| A gloss mask is sent always, once, with no tick and no line in the panel | `public/js/admin.js` 1146; `src/gloss.js` (`sendSides`); `src/app.js` 12350-12409 (`sendFiles`: every file is made before anything is sent) |
| The send's refusals and their words | `src/app.js` 12330-12348, 12467-12530; `src/i18n.js` 22, 171, 181-183, 287, 291, 304, 426, 428 |
| One charge per trip from the price list; a redo at the same maker is written at 0; “us” is a new charged trip | `src/app.js` 12411-12465 (`sendRecord`), 12055-12079 (`jobListCost`) |
| The message's lines and the single gloss line; links last 30 days | `src/dispatch.js` 147-162, 356-405; `src/gloss.js` (`jobText`) |
| File names today (`…-<side>_GLOSS.pdf`), the mask (one K100 page, same boxes as the print page), 600 ppi, the 3 mm band, 30% / 50% coverage | `src/app.js` 149, 10481-10541, 10598-10605; `src/printfiles.js` 308, 324; `public/js/gloss-rules.js` 47-55 |
| The plan: a step is one kind and a list of sides; 5 steps, 10 parts, each step back to us; a redo is for one job | `src/plans.js`; `public/js/admin.js` 2572-2780; `src/app.js` 6838-6860 |
| Makers per product and their kinds | `src/printers.js`; `src/finance.js` 446; `public/js/i18n-admin-tools.js` 78-105 (`pr.f.*`) |
| A maker's price list: per piece, first side and each extra side, by product, size and method | `src/finance.js` 452-488; `public/js/admin-finance.js` 1194-1211, 2073-2144; `src/app.js` 11829-11843 |
| The Review card and its reasons; a large order is counted in packs | `public/js/admin.js` 4393-4395, 4509-4640; `src/app.js` 1424, 1446-1464, 4360 |
| The return check's gloss lines (inside `houseLine`, in the panel's head), the buttons, who pays, the head's «طباعة» tag | `public/js/admin.js` 1928-1931, 1950-2001, 3194-3200 |
| The several-pieces send: a heading and ticks a piece | `public/js/admin.js` 1311-1440 |
| A step's kind is worded by `fin.hp.m.<kind>`; `process.paper` is the job card's instruction sentence | `public/js/i18n-admin-finance.js` 140-153; `public/js/i18n.js` 2145 |
| The order's cost box and its parts line | `public/js/admin-accounts.js` 318-331 |
| The books: 1320, 2150, 5200, 5500, 5400; stock 1310 / 1330 / 1340 / 1345; used 5100 / 5110 / 5150 | `src/ledger.js` 457-473; `src/material-kinds.js` |
| Stock items, kinds, lines per size × colour, supply modes, recipes, the hand-over block | `src/stock.js` 292-348, 420-425; `public/js/i18n-admin-warehouse-items.js`; `public/js/i18n-admin-warehouse-send.js` |
| The products today | `src/products.js` 1151-1160 (letterhead: packs 100, 250, 500, one side «الأمام»), 2310-2327 (folders: papers matte white, glossy white, kraft; packs 1 to 250; one side «من بره») |
| Every reused key exists with the words quoted | `public/js/i18n.js`, `i18n-review.js`, `i18n-admin-finance.js`, `i18n-admin-accounts.js`, `i18n-admin-tools.js`, `i18n-admin-warehouse-items.js`, `i18n-admin-warehouse-send.js`, `i18n-admin-shell.js`, `i18n-admin-roles.js` |

After the first writing: `ds-check-dashboard.md` and `rulings.md` (this folder), and #337's spec and rulings
(`docs/uiux/work/2026-12-05-remake-which-pieces/`) for the problem dialog and its who-pays words.

Also read, to keep the two specs one: `ux-spec-customer.md` (its sides and counts 8.1, checks 6 and 8.6, proof
views 8.8, sample data 9, questions 11, notes 12) and `names.md` with its two changes of 5 Dec (no name changed).

Not checked: nothing was run (no local server was needed), and no library documentation (Context7 does not connect
from here). The earlier approved work this builds on: `docs/uiux/work/2026-12-05-raised-gloss/` (owner's answers,
rulings, both build files) and the admin-panel direction, cards 4, 5 and 10
(`docs/uiux/work/2026-12-04-admin-panel/`).

## 12. For the other chats, and where today's code differs from the plan

### 12.1 The main chat decides (not design; flagged so the build file can say it)

1. **Finish kinds.** Makers per product need the four finishes as kinds and the plan one new step kind,
   «تشطيبات» (5.2). How a step's passes are stored is the main chat's: the design-system check's view (its section
   5) is that they are more entries in the list of sides a step already has, as today's gloss mask is, plus three
   rules (every pass in exactly one step; the order of work kept; printing first). Five steps stay enough.
2. **How a finish price is stored.** The picture is “one amount per product, pack and pass, with an any-colour
   line and optional days”. Today's line is per piece (first side, each extra side) and a job takes one line.
3. **The charge.** One charge per trip with a line per pass (our recommendation) or one charge per pass; and
   confirm that no new account is needed (8.3).
4. **Cutting and folding when the finishing is elsewhere.** Not drawn as a step kind (ruling 10). The spec assumes
   the last maker in the plan cuts (and folds and glues) and its message's last line says so (5.2); see 12.3
   point 6.
5. **A remake across steps.** “From the first step” reopens the earlier steps; how each is charged follows M3.
6. **A black folder has no print file.** The send must not refuse it for having no print file; the flat file goes
   as a cutting and folding guide with lines only.
7. **The price of making a black folder** (cutting, folding, gluing, no printing) needs its own line: today's
   price line is by product, size and method, not by paper.
8. **The Review reason** (after M2): today a pack of 5,000 counts as one piece, so “large order” does not send it
   to «المراجعة».
9. **The WhatsApp link's length** with six files and the order-of-work block.
10. **File names** (4.1), the order of work as one setting, the mask PNG beside the PDF, retiring `_GLOSS` and
    `fmt.gloss-pdf`.
11. **The selling prices and days per finish** (after M4), and the packs from 1,000 up on both products, which the
    price form's “pack” list reads.
12. **The several-pieces send** with a piece that has finishes: its finish files listed under its heading, the
    makers offered counting the finish kinds, each piece's order-of-work block in the one message (4.2, 4.3).
13. **The problem form** is #337's dialog; it gains a several-can-be-on field (`askForm` type `checks`) and, in a
    plan, the “what has to be made again” choice (5.4).
14. **A black folder must not say “printing”**: the head's tag (`proc.print`), the method row (`process.paper`)
    and the message's method line (4.1, 4.3).
15. **The folder's side id.** Its one side is `front` today, so the file reads `…-folders-front_…` while the
    coverage speaks of the front and back panels; the main chat may write it `outside` in file names (4.1).
16. **Small gaps this work meets** (the design-system check's 1.11 f): the price table's way into a line at 44 px
    on a phone; a focus ring for the tick chips and the maker cards; the tick chips' size inside `dialog.ask-form`.

### 12.2 The Warehouse chat decides

1. The black folder card as one line counted in cards, not a line per pack (9.3). Its kind follows Management's
   answer to M5 (drawn as a blank).
2. The folders' recipe taking it only when the paper is black, cards per folder from the maker's sheet size.
3. Whether the white folder card becomes a blank of its own the same way (today the folders have no such line
   that we could see).
4. What the maker gives back of our cards after the job (today's return of blanks).

### 12.3 Research / the printer's test decides

1. The order of work (4.1): we wrote printing, flat gloss, 3D raised gloss, raised foil, hot foil, cutting, after
   the brief's example. Many printers stamp hot foil before the raised finishes; the test fixes it once.
2. For each finish: the place tolerance, the thinnest line, the band along edges and folds, the coverage limits
   (today's 3 mm, ±0.2 mm, 30% and 50% are raised gloss's).
3. Whether a finish needs lamination under it, and whether white hot foil on black needs two hits.
4. Whether a K100 one-page mask per pass is what the hot-foil workshop needs to make its die.
5. How many black cards a folder takes (the sheet size).
6. **Who cuts, folds and glues when the last finish is done at a workshop that only finishes.** The spec assumes
   the last maker in the plan does it, and that the team can always order the steps so that such a maker comes
   last. If a finish must come after the cutting, or a folder must go back to the printer to be cut and glued,
   a cutting step is needed after all: that is a second new step kind, to be designed then, not now.

### 12.4 Where today's code differs from the plan (all read, none changed)

1. The gloss rules still list business cards and folded cards and have no letterheads or folders
   (`public/js/gloss-rules.js` 68, 78).
2. “Let our team place it” is still in the code: the Review card's team part (`public/js/admin.js` 4700-4743), the
   server's team-gloss parts and reason (`src/app.js`, `reviewReasons`), the team fee's form in «الحسابات».
3. Only one finish exists: `process: 'spot-uv'` on a `gloss-<side>` layer, files ending `_GLOSS`, and the file
   pattern knows only `gloss-(front|back)` (`src/app.js` 149).
4. Letterhead packs stop at 500 and folder packs at 250; there is no black paper (`src/products.js` 1157, 2317,
   2321).
5. No finish kind for makers or plan steps (`src/plans.js`, `src/finance.js` 446).
6. A maker's prices are per piece, one line per job, with no line per finish and no days
   (`src/finance.js` 452-488, `src/app.js` 12055-12079).
7. The mask goes to the maker without showing in the send panel (`public/js/admin.js` 1146).
8. The Review card shows no finish and no coverage; a pack counts as one piece for “large order”
   (`src/app.js` 4360).
9. A plan's redo touches one job only (`src/app.js` 6838-6860).
10. The job card's specification has no finish line (only the message has one), and that line speaks of matte
    lamination and “about 50 µm”, which is raised gloss's alone (`src/gloss.js`).
11. The cost box has one printing part and no part for finishes (`public/js/admin-accounts.js` 318-331).
12. A black folder would say “printing” twice: the head's «طباعة» tag (`public/js/admin.js` 1928-1931) and the
    method row's crop-marks sentence (`public/js/i18n.js` 2145).
13. The return check's gloss lines are in the panel's head, which does not scroll (`public/js/admin.js` 1958-1972).

---

## 13. Frames for the UI designers

Every frame uses the sample data of section 2 (item A = order #1047, item B = order #1042) and today's look.
AR = Arabic (right to left), EN = English. Amounts show only where the role sees amounts. Sample numbers are said
to be samples in the sheet's text beside the frame, never drawn inside a screen.

**For** = where the frame goes: **sheet** (Management's sheet, read on a phone, so its frames are the 360 ones) or
**build** (for the build file only: the other language, the other width, loading and error states).
**Strip** = the strip it sits in (the table after the frames). **Lot** = who draws it: A `da-`, B `db-`, C `dc-`.
**Last** = it depends on question M1 (a finish at a different workshop) and is drawn last (ruling 9).
Ids d01 to d54 are unchanged; d55 to d60 were added after the design-system check.

**(a) The job card, the send panel, the message**

| Id | Width | Language | Role | State | For | Strip | Lot |
|---|---|---|---|---|---|---|---|
| d01 | 1366 | AR | Operations | Job card, item A before sending: the «طباعة» tag and the pill “5 finishes”, the method row's two sentences, «ترتيب الشغل», the print block, 5 finish rows all ready, «موصى به» once in the block's help line | build | 1 | A |
| d02 | 360 | AR | Operations | The same (the biggest case): each row its picture, number and name, the file name on two lines, the coverage, two buttons side by side | sheet | 1 | A |
| d03 | 1366 | EN | Operations | The same | build | 1 | A |
| d04 | 360 | EN | Operations | The same | build | 1 | A |
| d05 | 360 | AR | Operations | Job card, item A: one finish row “Making the file…” and one “This file wasn't made.” with «جرّب تاني», both in the buttons' place; three ready | build | 1 | A |
| d06 | 360 | AR | Operations | A mask opened large (`.na-zoom`): «بصمة فويل هولوجرام» (the seal), its name in the bar and its file name under it | build | 1 | A |
| d07 | 360 | AR | Operations | Job card, item B (black folder): “Black card · no printing” in place of «طباعة», then “3 finishes”; the method row “Finishes only, no printing…”; the blank row; the note “No print file…”; 3 finish rows with the panels' coverage; the guide block | sheet | 2 | A |
| d08 | 1366 | EN | Operations | The same | build | 2 | A |
| d09 | 1366 | AR | Management | Send panel, item A, one maker picked, with prices: the sum in the cell, the split line and “No price in their list for…” under the card's grid; today's line for makers that do not do all of it; two file groups; the count line; the days hint | build | 3 | A |
| d10 | 360 | AR | Operations | Send panel, item A, no amounts at all, ready to send | sheet | 3 | A |
| d11 | 360 | EN | Operations | The same | build | 3 | A |
| d12 | 360 | AR | Operations | Send panel: nobody does all of it: the panel's own warning and «ضيف مرحلة»; today's line naming who does what | sheet · last | 4 | A |
| d13 | 360 | AR | Operations | Send panel after «إرسال» failed: “The file for … could not be made, so nothing was sent. Try again.” beside the button | build | 3 | A |
| d14 | 360 | AR | Operations | Send panel, item B: one no-tick list, the guide as its first line then 3 finish files; the blanks block with the black card (400 on the shelf, 600 short), «إرسال وتسليم الخامة السادة» | sheet | 5 | A |
| d15 | 360 | AR | the maker | The WhatsApp message, item A, one maker (4.3), as a phone bubble with the new lines marked; each file tail reads left to right | sheet | 6 | B |
| d16 | 360 | EN | the maker | The same in English | build | 6 | B |
| d17 | 360 | AR | the maker | The WhatsApp message, item B (black folder) | sheet | 6 | B |
| d55 | 360 | AR | Management | d09's twin, the send panel's biggest case: the picked maker's card with its sum, the split line and a missing-price line for two passes; 6 files; the days hint | sheet | 3 | A |

**(b) One maker or several** (all depend on M1)

| Id | Width | Language | Role | State | For | Strip | Lot |
|---|---|---|---|---|---|---|---|
| d18 | 360 | AR | Operations | Plan card, default: “Sent as a whole…” with «ضيف مرحلة» | sheet · last | 7 | B |
| d19 | 1366 | AR | Operations | Plan card, item A in two steps (Al Nour: printing + 4 passes; Al Salam: hot foil, holographic), each step's passes in its header; step 1 back and fine, step 2 waiting to be sent | build · last | 7 | B |
| d20 | 360 | AR | Operations | Plan editor: two steps, each with «على:» and «التشطيبات في المرحلة دي:» chips (tick boxes) and the “in other steps” line; the error “… isn't in any step. Put it in a step.” above the buttons | sheet · last | 7 | B |
| d21 | 360 | EN | Operations | Plan editor, the same, with no error | build · last | 7 | B |
| d22 | 360 | AR | Operations | Send panel for step 2: only its file listed as going, the others muted lines “Done in step 1” | sheet · last | 8 | A |
| d23 | 360 | AR | the maker | The WhatsApp message for step 2 (“Already on the sheets…”, “What we need from you”) | sheet · last | 8 | B |
| d56 | 360 | AR | Operations | d19's twin: the plan card stacked, each step's header then its box tagged with its step | sheet · last | 7 | B |
| d59 | 360 | AR | Operations | The plan's biggest case: item A in three steps (printing + 2 passes · 2 passes · 1 pass), stacked; one step sent, one back, one waiting | build · last | 7 | B |

**(c) The Review card**

| Id | Width | Language | Role | State | For | Strip | Lot |
|---|---|---|---|---|---|---|---|
| d24 | 1366 | AR | Operations | Review card, item A: the reason; in the aside the checks box with 2 accepted warnings, the passes box (5 numbered lines with marks and coverage), the buttons; in the proof column the facts line and the picture on «التشطيبات فوق التصميم» and «الكل» | build | 9 | B |
| d25 | 360 | AR | Operations | The same in the phone's order: reasons, checks, passes box, buttons, then the proof with its two rows of chips | sheet | 9 | B |
| d26 | 360 | EN | Operations | The same | build | 9 | B |
| d27 | 360 | AR | Operations | The same, scrolled to the picture: «التشطيبات بس» with one pass's chip on («بصمة فويل هولوجرام» alone) | sheet | 9 | B |
| d28 | 360 | AR | Operations | Review card, item B: 3 lines in the passes box, each with its two panels' coverage, the foils told by their marks and names; the black card note over the picture | sheet | 10 | B |
| d29 | 1366 | EN | Management | The same | build | 10 | B |
| d30 | 360 | AR | Operations | The picture loading, and failed with «جرّب تاني» (two halves of one frame); the passes box whole in both | build | 9 | B |
| d31 | 360 | AR | Operations | The «المراجعة» list: #1047's letterhead with the pill “5 finishes”; #1042's letterhead with “4 finishes”; #1042's black folder with “3 finishes” and “Black card · no printing” | sheet | 9 | B |

**(d) The price list per finish**

| Id | Width | Language | Role | State | For | Strip | Lot |
|---|---|---|---|---|---|---|---|
| d32 | 1366 | AR | Finance | Al Nour's page, «قايمة أسعارها» open: today's table and under it «أسعار التشطيبات», the chip “Letterhead Paper · 5,000 sheets” on, its lines in four cells (finish, colour, price, days), two with extra days | build | 11 | C |
| d33 | 360 | AR | Finance | The same: the chips in one scrolling line, the rows as today's phone cards | sheet | 11 | C |
| d34 | 1366 | EN | Management | The same | build | 11 | C |
| d35 | 360 | AR | Finance | The form «سعر تشطيب جديد» (the money screens' dialog): hot foil chosen, the colour field closed on its choice; the six colour names and “Any colour” written beside the frame | sheet | 11 | C |
| d36 | 360 | AR | Finance | The form with **one** error above the buttons (the line already exists), the focus on its field; the other error sentences listed beside the frame | build | 11 | C |
| d37 | 360 | EN | Finance | Empty: “No finish prices yet…” on Al Salam's page, and under it the line “They aren't set to do any finish yet.” with no link (Finance has no right to that form) | build | 11 | C |
| d38 | 360 | AR | Management | The product's makers form («بتعمل إيه للمنتج ده») for letterheads: the small label «تشطيبات» over the four finish ticks | sheet | 11 | C |

**(e) «الحسابات»**

| Id | Width | Language | Role | State | For | Strip | Lot |
|---|---|---|---|---|---|---|---|
| d39 | 1366 | AR | Finance | Item A's cost box: the item's line, the parts line with « + تشطيبات», the fold open with 5 pass lines, each with its maker, where the amount came from (plain text) and its amount | build | 12 | C |
| d40 | 360 | AR | Finance | The same | sheet | 12 | C |
| d41 | 1366 | EN | Finance | The same | build | 12 | C |
| d42 | 360 | AR | Finance | Item A not sent yet: lines “from their price list (not sent yet)”, one with the tag «من غير سعر: حدده» and the link «حدد سعره» | sheet | 12 | C |
| d43 | 360 | AR | Management | Item B's cost box: the black card as the blank part, «تقطيع وتطبيق», 3 pass lines, and a remade trip tagged «اتعادت: مش محسوبة تاني» | sheet | 13 | C |
| d44 | 1366 | AR | Finance | Al Nour's jobs: item A's row (“printing + 5 finishes”) and **its dialog open**: printing and 5 pass lines, a field each, the total; behind it a second row remade at our cost «اتعادت» | build | 13 | C |
| d57 | 360 | AR | Finance | d44's twin: the row, and the dialog open over it, scrolling inside itself, the total above the buttons | sheet | 13 | C |

**(f) The warehouse**

| Id | Width | Language | Role | State | For | Strip | Lot |
|---|---|---|---|---|---|---|---|
| d45 | 360 | AR | Warehouse | «الأصناف», chip «خامات سادة»: «كارت أسود للفولدرات» with its count and «قرب يخلص»; no prices | sheet | 14 | C |
| d46 | 1366 | AR | Finance | The item's page: count, held for order #1042, warning level, supply mode, the linked product line, the foil line, suppliers' prices | build | 14 | C |
| d47 | 360 | EN | Warehouse | The item's page as the storekeeper sees it (no prices, the mode locked) | build | 14 | C |
| d48 | 360 | AR | Management | The item with the mode «المطبعة/الورشة بتوفّرهم»: nothing on the shelf, nothing held | sheet | 14 | C |
| d58 | 360 | AR | Finance | d46's twin: the item's page on a phone | sheet | 14 | C |

**(g) The check when it comes back**

| Id | Width | Language | Role | State | For | Strip | Lot |
|---|---|---|---|---|---|---|---|
| d49 | 360 | AR | Operations | Job card, item A back from the maker: the pill in the head; the check card first in the body (the count, printing, 5 pass rows with their pictures, the edges line, the packing line); the two buttons in the foot | sheet | 15 | A |
| d50 | 1366 | EN | Operations | The same | build | 15 | A |
| d51 | 360 | AR | Operations | Item B back: the count, 3 pass rows, the edges and fold lines, the black card line, the packing line | sheet | 15 | A |
| d52 | 360 | AR | Management | The problem form on #337's dialog: «المشكلة في إيه؟» chips (tick boxes, two on), its pieces field and reason, «على حساب مين؟» with «علينا إحنا»; the two buttons at the foot | sheet | 16 | B |
| d53 | 360 | AR | Operations | The same form in a plan, step 2: «إيه اللي هيتعاد؟» with “From the first step” chosen; no «علينا إحنا»; the error “Choose where the problem is.” | sheet · last (the «إيه اللي هيتعاد؟» half) | 16 | B |
| d54 | 360 | EN | Operations | The same form without the error | build · last (the same half) | 16 | B |
| d60 | 360 | AR | Operations | A plan step's check: the card first in the body, «افحص المرحلة ١ قبل «سليمة ✓»», only step 1's lines, the link «روح لزراير المرحلة ١»; under it the plan card with the step's box and its two buttons | build · last | 15 | A |

**60 frames**: 46 at 360 and 14 at 1366; 46 Arabic and 14 English. **31 for the sheet, 29 for the build file
only.** Twelve are drawn last (d12, d18 to d23, d56, d59, d60, and the «إيه اللي هيتعاد؟» half of d53 and d54):
the nine of ruling 9 and the three added frames that also need M1.

**The strips** (as the design-system check's section 3, with the added frames):

| Strip | On the sheet | Build file only |
|---|---|---|
| 1. Job card, the biggest case | d02 | d01, d03, d04; d05 + d06 (states and the large mask) |
| 2. Job card, black folder | d07 | d08 |
| 3. Send panel | d10 + d55 (without and with amounts) | d09, d11, d13 |
| 4. Nobody does all of it | d12 | |
| 5. Send, black folder with its blank | d14 | |
| 6. The message | d15 + d17 | d16 |
| 7. Plan: default → two steps → editor | d18 + d56 + d20 | d19, d21, d59 |
| 8. Sending step 2 and its message | d22 + d23 | |
| 9. Review: list → card → one pass alone | d31 + d25 + d27 | d24, d26, d30 |
| 10. Review, black folder | d28 | d29 |
| 11. Prices: makers' ticks → list → form | d38 + d33 + d35 | d32, d34, d36, d37 |
| 12. Costs on the order: sent, not sent yet | d40 + d42 | d39, d41 |
| 13. Black folder's costs with a remake; the maker's job | d43 + d57 | d44 |
| 14. The black card in the warehouse | d45 + d58 + d48 | d46, d47 |
| 15. The check when it comes back | d49 + d51 | d50, d60 |
| 16. The problem form | d52 + d53 | d54 |

**The three lots, no overlap.** Frame files keep their ids; each lot's mock scripts and styles carry its prefix.

| Lot | Prefix | Frames | Owns |
|---|---|---|---|
| **A: the job card family** (20) | `da-` | d01 to d14, d22, d49 to d51, d55, d60 | the dashboard's shared `d-shared.css` / `d-shared.js` (`ol.pass-lines`, `.pass-thumb`, `.na-sku.is-file`, the “5 finishes” pill) and the dashboard's seed, built on `mock/finish-data.js`, never a second copy of the orders. Its own: the files card, the send panel (whole and one step), the check card |
| **B: plan, Review, forms, messages** (21) | `db-` | d15 to d21, d23 to d31, d52 to d54, d56, d59 | the plan card and editor (pass chips), the Review block (chip rows, picture, passes box), the `checks` field and the problem form on #337's dialog, the four message frames |
| **C: money and stock** (19) | `dc-` | d32 to d48, d57, d58 | the finish price table, its chips and form, the makers' ticks; the cost fold; the job dialog's lines; the warehouse item |

Only lot A edits `d-shared.css` / `d-shared.js`; B and C ask A for a change and never override. The finish mark,
the foil fills and the sample orders are the customer's side's Lot A's (`mock/finish.css`, `mock/finish-draw.js`,
`mock/finish-data.js`): linked, never copied or redrawn (rulings 3 to 5). Order: those three files first, then our
A's seed and shared files, then B and C. (The check's table counts lot A as 19 and B as 18; by its own ids they
were 18 and 19 before the six added frames.)

## 14. Questions for Management

Checked first: `CLAUDE.md`, `docs/finishes/plan.md` (#339), the owner's answers on #306. None of these is answered
there, and none repeats the customer's-side spec's questions (its question 9, lamination set with a finish
on folders, is what our “lamination” line in the order of work follows). Not asked, because already decided:
which products, which finishes and colours, the 1,000 minimum, no team placing, prices per finish and per foil
colour per pack, no days unless a quote says so, the foil being the printer's, the maker paying for its mistake by
default, each step coming back to us before the next.

Each is drawn as recommended and asked on the sheet with its pictures (ruling 7).

1. **(M1) May a finish be done at a different workshop than the printing?** One printer for everything stays the
   default; when a finish is done elsewhere the team adds a step in «خطة الشغل», and the sheets come back to us
   between the two, as every step does today. Yes / No.
   **Recommendation: yes.** Not every printer has hot foil or raised foil; without it such an order could not be
   made at all. **Your yes also covers** two changes to the work plan you designed on 30 Nov: a new kind of step,
   «تشطيبات», and (with M3) a remake that can start again from the first step. Twelve frames wait for this answer.
2. **(M2) Should every letterhead or folder with a finish, and every black folder, stop at «المراجعة» for the
   team's look before it goes to the printer or workshop?** Yes / No.
   **Recommendation: yes.** Today it would pass straight through (a pack of 5,000 counts as one piece), and a
   wrong foil colour on 5,000 sheets is the costliest mistake here.
3. **(M3) When a second workshop spoils sheets another printer printed, is the reprint taken off what we owe the
   workshop that spoiled them?** Yes / No.
   **Recommendation: yes**: it is your rule that a printer's or workshop's mistake is charged to it; the first
   printer is paid for both runs.
4. **(M4) The finishes' selling prices (and, if a quote ever adds days, the days the customer is told: one number
   per finish): may the main chat write them in from the printer's quote for now, with a screen to change them
   from the dashboard coming as its own picture afterwards?** Yes / No.
   **Recommendation: yes.** No dashboard screen changes an option's price today; building one first would hold
   the finishes back.
5. **(M5) Is the black folder card counted as a blank («خامة سادة») rather than a production supply («مستلزمات
   إنتاج»)?** Yes / No.
   **Recommendation: yes.** The folder is made on it, as a mug is made on a blank mug; it is not used up making
   something else. It is drawn as a blank, as the plan says. Asked once because the plan's line is the main chat's
   wording, and the same day's ruling on #337 counted cards made on paper as production supplies; your rule is that
   the two never mix.

## 15. Changes after the design-system check

5 Dec 2026, after `ds-check-dashboard.md` (its section 4, fourteen fixes; its section 5 on the work plan) and the
chief of staff's `rulings.md`. All fourteen are applied.

| # | The check's fix | What changed here |
|---|---|---|
| 1 | One order, two contents | The biggest case is its own order, **#1047**; #1042 stays the customer's spec's order and gives us its black folder. File names follow (`1047-letterhead-…`, `1042-folders-…`). Both orders live in `mock/finish-data.js` (section 2) |
| 2 | The plan's words and parts | A step's kind is `fin.hp.m.<kind>` («طباعة على الورق», new «تشطيبات»), not `process.paper`; a step's passes are written in `.plan-step`, not `.plan-cell` (5.2, 5.6) |
| 3 | Chips | Passes in the plan editor and «المشكلة في إيه؟» are `label.check-chip`; `.na-chips` only where one of many is chosen (the Review block's two rows, the price list's groups); “wrap to three rows” dropped; passes taken by another step are one “in other steps” line, not greyed chips (5.2, 5.4, 6.1) |
| 4 | A black folder says “printing” twice | The head's «طباعة» tag gives way to “Black card · no printing”; the method row reads “Finishes only, no printing…”; the message's method line too (4.1, 4.3) |
| 5 | The return check | A card first in the panel's body, the pill staying in the head; the pass is the row's title and its sentence has no «{pass}:»; a plan step's check card with a link to the step's buttons, frame d60 (section 10) |
| 6 | Review | The passes box is in the aside, before the buttons on a phone; a numbered list, not a table; the list row's tag is the job card's pill (section 6) |
| 7 | Price list | The form is the money screens' dialog and shows one error at a time (d36 shows one); groups are chips, not folds in the fold; inside a group the cells are finish, colour, price, days; the makers-form link only with `houses.edit` (section 7) |
| 8 | The maker's job | Its lines per pass are in the job's dialog, not a fold of the row; d44 is the row and the open dialog (8.2) |
| 9 | Send panel | The panel's own warning; today's `pr.s.others` line for makers that lack a pass; the split and the missing price as a line under the card's grid, for roles with amounts only; the folding guide as the first no-tick line; the list shows the file's tail; **a piece with finishes in the several-pieces send is not barred: its finish files are listed under its heading** (4.2) |
| 10 | The message | A left-to-right mark before each file tail in Arabic; the frames drawn as message bubbles from the real text (4.3) |
| 11 | The problem form | Drawn on #337's dialog with its pieces field and who-pays words, plus the new `checks` field (5.4, 10.1) |
| 12 | Frames | 360 Arabic twins d55 (of d09), d56 (of d19), d57 (of d44), d58 (of d46); the two biggest cases that had no frame: the send with amounts at 360 is d55, the plan of three steps at 360 is d59; d35 shows the colour field closed with the names beside the frame (section 13) |
| 13 | «موصى به» once | In the block's help line; the buttons read «ماسك PDF» and «ماسك PNG» (4.1, 4.5) |
| 14 | The folder's side id | A build-file-only note under “File names” (4.1) and in 12.1 |

**From the rulings.** Class prefix `finish-` for what is shared with the customer's side, and one finish mark
everywhere, the customer's side's (2.1): this spec's foil swatches and colour column are gone, the colour is said
once (mark and name). The work plan takes the smaller change (ruling 10): passes are more entries in a step's
existing list, one new kind «تشطيبات», five steps stay enough; this spec no longer says the five-step limit is in
the way. **«تقطيع وتطبيق» is not drawn as a second new kind**: the spec assumes the last maker in the plan cuts,
folds and glues, and its message's last line says so; whether that always holds for folders is flagged for the
Research chat (12.3 point 6). The black folder card is drawn as a blank, with question **M5** added. The frames
that depend on M1 are marked “last”: the nine of ruling 9 and three of the added ones (d56, d59, d60).

**Also changed on the way.** The sample-number rule now matches the customer's side (said in the sheet's text,
never drawn inside a screen). Where a blank of ours is not in the job (item A), the who-pays sentence is #337's
`house.paysHouseNoBlank`. Keys dropped: `pr.s.lacks`, `pr.s.priceSum`, `process.finishes`, `process.cutfold`,
`plan.passTaken`, `fin.fp.c.pack`. Keys added: `process.withFinish`, `process.finishOnly`, `send.grp.always`,
`pr.s.othersAll`, `pr.s.pieceAlone`, `pr.s.priceSplit`, `finishFileFailedPiece`, `fin.hp.m.finishes` and the four
finish kinds, `pr.f.kindsFinish`, `plan.passElsewhere`, `fin.fp.setKinds`, `fin.fp.groups.aria`,
`fin.fp.anyColourShort`, `acc.fin.setPrice`, `fin.j.made.*`, `house.finCheck.titleStep`, `house.finCheck.toStep`,
`house.finCheck.raisedglossNoMm`.

**Not applied:** nothing of the fourteen. One count differs from the check's own table and is noted under the lots
(A had 18 frames and B 19 by its ids, not 19 and 18).

## 16. After the lots' pictures

6 Dec 2026, after `notes-da.md`, `notes-db.md`, `notes-dc.md` and the pictures d09, d14, d07, d52, d25, d33, d40,
d57. Management's lean rule (`how-we-work-lean.md`) holds: only key frames are re-shot; every other frame is
changed in words, for the build file. The changed words are in their tables above. Checked first, nothing here is
answered before: `CLAUDE.md`, `rulings.md`, sections 4 to 14. **Key frames:** da- d02, d07, d09 or d55, d10, d14,
d49, d51; db- d15, d25, d24, d31, d52, d56, d20; dc- d33, d32, d35, d38, d40, d57, d58.

### 16.1 Lot A (the job card family)

1. **7 files, not 6.** The count follows the ticks, so «٧ ملفات هتتبعت: ٢ طباعة + ٥ تشطيب» is right: the
   customer's design preview is a chip of the «ملفات الطباعة» group and is counted there. Today's two ticks stay.
   The frame list's "6 files" is wrong; nothing else changes. No re-shoot.
2. **The black folder keeps the preview.** The maker sees where each finish goes on her design, so it still goes,
   ticked as today. The black folder's list stays the no-tick list (guide first, then the finish files); under it
   one tick chip, today's `fmt.preview-pdf`, under the small heading `send.grp.ref` («تصميم العميل (للمرجع)»).
   The count line is on: «٥ ملفات هتتبعت: ٣ تشطيب + الدليل والمعاينة»; with the chip unticked `send.count.splitBlackNoPrev`.
   **Re-shoot d14** (also for point 9).
3. **The size row of a piece with no ink.** Same values (size, pixels, DPI), label `job.size.noInk` «مقاس القطعة
   مفرودة» in place of today's «طباعة من بره». **Re-shoot d07.**
4. **Row labels.** The spec's «طريقة الشغل» and «الورق» are dropped; today's labels stand: «اللون / المقاس» shows
   «كارت أسود» and its help line under it, and the method row is «طريقة الطباعة (للمطبعة/الورشة)» on a printed
   item and `job.method.fin` «طريقة الشغل (للمطبعة/الورشة)» on the black folder (no printing there). Same d07
   re-shoot.
5. **`job.order.lam` has no `{kind}`.** The line is the lamination's own name, as the item carries it («السلوفان
   المط»). The key is dropped (4.5 table). Seen in d07, same re-shoot.
6. **Two lines of money, one example for all lots: one pass has no price.** The pass is **hot foil, holographic**
   (d42, `dc-data.js`, and Al Nour's list in d33 and d35 already lack it). Item A at Al Nour: finishes 1,500 + 2,300 +
   2,900 + 2,900 = 9,600; sum **EGP 14,100** = printing 4,500 + finishes 9,600; the line “No price in their list for:
   Hot foil, holographic”. The spec's 11,700 line (4.2) was wrong; the 11,200 of d09 (two missing) is dropped.
   **Re-shoot d09** (d55 follows in words). d40 stays (a sent job, all five priced: 16,200 = 4,500 + 11,700).
   More than one name in a list: «،» in Arabic, “; ” in English (English pass names hold a comma).
7. **d60.** The pill stays in the step's box («رجعت: افحصها»), not in the head: a plan step has no head pill today.
   Step 1's check card lists the count, printing and its passes and the link; edges and packing belong to the last
   step's card. The maker's name is one muted line under the heading. Words as in 10.3; no new key. No re-shoot.
8. **«موصى به» once.** It is today's, on today's buttons (print block; the fold guide's button). The finish files'
   help line drops its sentence: `job.finFiles.help` is now «ملف لكل تشطيب ولكل لون فويل. الأسود = مكان
   التشطيب.» The «ماسك PDF» button stays the filled one. **Re-shoot d02, d07.**
9. **«قطعة» against «كارت».** The send panel's blanks block is today's and the Warehouse chat's: it says «قطعة»
   (`wh.ws.pc`); we do not change it. «كارت» stays on the warehouse item's own page and in the message. No change.
10. The Arabic cover line is «وش الفولدر ٥٪، ضهر الفولدر ٥٪» (`job.finFile.cover2`, table changed). No re-shoot.

### 16.2 Lot B (plan, Review, forms, messages)

11. **d52 has no pieces field.** #337's rule gives none for one pack; it appears only when #337's rule gives one.
    The order stands as drawn: title, «المشكلة في إيه؟», (in a plan «إيه اللي هيتعاد؟»), reason, «على حساب
    مين؟». 5.4 and 10.1 say "pieces field first": corrected. d52 stands.
12. **Review on a phone.** The drawn order stands: pills, checks box, passes box (read before the proof), the proof,
    the decision box, the two buttons fixed at the foot. 6.1's "buttons after the passes box" means this fixed foot.
13. **The reason on a phone's open card is not shown** (today hides it, and the passes box with its heading and the
    pill say the same). It is on the list row (d31) and at desk width (d24). No re-shoot.
14. **Chips.** At 360 each pass chip is one a row in the plan editor (44 px targets; five chips, five rows): d20
    stands. In Review the view line keeps the customer's words and order; the line must leave a sliver of the next
    chip showing at its edge so it is seen to scroll (build note, no new words). No re-shoot.

### 16.3 Lot C (money and stock)

15. **Arabic chip separator:** «{product}، {pack}» (`fin.fp.group`, table changed; English keeps “ · ”). **Five chips,
    not six:** the real data has five groups; no pack is invented. d33 and d32 stand.
16. **The cost fold has no numbers.** A cost list is not the order of work; a list that starts at ٢ reads as a
    missing line. Line = mark, full name, the maker's note, the amount at the end of the line. It needs the number-less
    variant of `ol.pass-lines` that Lot C already asked of Lot A. **Re-shoot d40.** The note under the lines reads
    `acc.src.house` with finishes in the same charge: “Printing and finishes at what the printer or workshop charged
    us” / «الطباعة والتشطيبات باللي المطبعة أو الورشة حاسبتنا عليه» (without finishes, today's words).
17. **Held cards.** A card count never reads negative: the item's page shows held 400 of 1,000 (what the shelf can
    hold), available 0, and one line `wh.items.short` «ناقص ٦٠٠ للطلبات المدفوعة» (new, 9.5). **Re-shoot d58.** The
    reserve rule itself is the Warehouse chat's.
18. **The job dialog's total stays in view on a phone.** The dialog gets a fixed foot with «الإجمالي» and the two
    buttons (the lines scroll above it), as 8.5 said. **Re-shoot d57.** A line with no price keeps its «من غير سعر:
    حدده» tag, counted as 0.
19. **Suppliers' prices are not on the item's page.** They stay in «عدّل» as today; d46's line "suppliers' prices"
    is dropped. «مورد» stays for sellers of blanks only, so this is the blank's sellers' prices, nothing about makers.

### 16.4 Summary for the sheet

**Key frames to re-shoot: da- d02, d07, d09, d14; dc- d40, d57, d58** (seven). Everything else is words, above.
**Questions for Management: none added.** M1 to M5 stand as written; nothing here is his to decide (each point
follows `CLAUDE.md`, the spec or today's code).
