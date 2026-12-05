# UX spec, the dashboard's side: finishes on letterheads and folders, the black folder card (#340)

**For:** the chief of staff, then the UI designers (frames list in section 13), then the main chat's build file.
**Written:** 5 Dec 2026, by the UX designer (dashboard side). **Group 7 of the brief**, plus what the team needs to run
such an order: the plan between makers, the warehouse and the check when it comes back.
**Names:** exactly those in `names.md` (this folder). **Decisions:** `docs/finishes/plan.md` section 1 and `CLAUDE.md`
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

**The customer's-side spec's own order** (`ux-spec-customer.md` section 9, written while this spec was being
written): order **#1042**, customer «منى السيد» / “Mona El Sayed”, two items. All names are made up.
**Every price, every pack of 1,000 and more, every coverage figure and every number of days is a sample**: said
so in the sheet's text beside the frame, never drawn inside a screen (the same rule as the customer's side).
The makers' prices below are ours (what a maker charges us), kept under the customer's-side selling prices.
Money as the site writes it: “EGP 4,500” / «٤٬٥٠٠ ج.م.».

**Item A, the biggest case (the plan's, QA's).** «ورق مراسلات (ليترهيد)» / “Letterhead Paper” for «روافد
للاستشارات الهندسية» / “Rawafed Engineering Consultants” · white · **5,000 sheets** · one side, «الأمام» / “Front”
(in sentences about coverage: «الورقة» / “sheet”, `finish.side.sheet`).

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

**Item B, the black folder.** «فولدرات شركات» / “Presentation Folders” for «بيت الياسمين للتطوير العقاري» / “Bayt
Al Yasmin Developments” · «كارت أسود» / “Black card” · **1,000 folders** · one piece, «من بره» / “Outside”, with
two panels («وش الفولدر» / “front”, «ضهر الفولدر» / “back”) and the spine between them. No ink, so no print file.

| # | Pass (id) | Arabic · English | Coverage, front · back (sample) | Maker's price for the pack of 1,000 (sample) |
|---|---|---|---|---|
| 1 | lamination | السلوفان المط · Matte lamination (set with 3D raised gloss on folders, the #306 rule; a sample until the printer's test) | | in the making price |
| 2 | `raisedgloss` | لمعة بارزة 3D · 3D raised gloss (the band of petals) | 9% · 9% | EGP 1,800 |
| 3 | `hotfoil-gold` | بصمة فويل ذهبي · Hot foil, gold (logo, name, address) | 5% · 2% | EGP 1,700 |
| 4 | `hotfoil-white` | بصمة فويل أبيض · Hot foil, white (the tagline) | 1% · 0% | EGP 1,700 |
| 5 | cutting and folding | التقطيع والتطبيق · Cutting and folding | | EGP 6,000 for the making (sample; see 12.1 point 7) |

Blank: «كارت أسود للفولدرات» / “Black folder card”, 1,000 cards from our stock (sample: one card a folder), 400 on
the shelf for the “short” frames.

**Makers.** «مطبعة النور» / “Al Nour Press”: printing, flat gloss, 3D raised gloss, raised foil, hot foil (does
everything; the one-maker frames). «ورشة السلام للتشطيب» / “Al Salam Finishing Workshop”: hot foil only (the
two-maker frames: Al Nour then does everything except hot foil).

## 3. Journeys

### 3.1 From payment to shipping, one maker (the default)

1. The customer pays in advance (Vodafone Cash or InstaPay). The order shows in «اليوم» and «كل الطلبات» as today.
2. The item stops at «المراجعة» with the reason “Has finishes” (question M2). **Operations** opens the Review card
   (from «اليوم», «المراجعة», the search by order number, or the notification): she sees the finishes per side with
   their coverage, the foil colours and any warning the customer accepted (section 6), and approves as today, or
   sends it back to the customer, or opens it in the editor (`rv.shopEdit`).
3. Approved, the item is in «الإنتاج». Operations opens its job card (side panel, #78): the pill “5 finishes”, the
   new row «ترتيب الشغل», the print file and the finish files, one row per pass (section 4.1). Both items of #1042
   have their own job card, as today.
4. She presses «إرسال للمطبعة/الورشة». In the send panel she picks a maker under «لمين؟» (only makers that do all of
   the item's work are offered), the channel, the agreed day; the finish files are listed and always go (4.2).
5. «إرسال». The server makes every file first; if one fails nothing is sent. WhatsApp opens with the message (4.3),
   or the email goes. One charge is written on the maker's account with a line per pass (section 8).
6. If the black card is ours, the hand-over slip is made with the send as today (`wh.sd.*`, section 9).
7. The maker brings the pieces back. Operations presses «استلمناها», reads the check lines per pass (section 10),
   then «سليمة ✓», or «فيه مشكلة: يتعاد» and says where the problem is and who pays.
8. Packing and shipping as today. When the order ships the maker's charge moves to cost as today.

### 3.2 Two makers (a finish done somewhere else)

1. In the job card, «خطة الشغل» says the item goes as a whole. Operations presses «ضيف مرحلة» (5.2).
2. Step 1: «طباعة ورق» at Al Nour, with the passes Al Nour does. Step 2: «تشطيبات», with the hot foil pass.
   Every pass must be in a step before the plan can be saved.
3. She sends step 1. Only step 1's files go. The pieces come back to us and are checked (today's rule: each step
   returns to us before the next).
4. She sends step 2: only its finish file goes; the message tells the workshop what is already on the sheets.
5. Back, checked, «سليمة ✓». If the workshop spoiled the printed sheets: «فيه مشكلة: يتعاد» → “From the first
   step” (5.4; question M3).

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
`pr.s.price`.

### 4.1 The job card (side panel `.na-panel`, today's `jobPanelHtml`)

Nothing moves; four additions inside today's parts.

**1. Header pills** (`.pill`, beside today's):
- the count of passes: “5 finishes” / «٥ تشطيبات» (four forms);
- on a black folder also “Black card · no printing” / «كارت أسود · من غير طباعة».

**2. The specification (`dl.spec`)**: after today's `admin.method` row, new rows:

| Row label | Value |
|---|---|
| «الورق» (today's colour row, the folder's `colorLabel`) | on a black folder: «كارت أسود» and under it `paper.blackcard.help` |
| «الخامة السادة» / “Blank” (black folder only) | «كارت أسود للفولدرات» + who brings it: “from our stock” / “the printer or workshop brings it” / “bought for this order” (the item's supply mode in «المخزن», section 9) |
| «ترتيب الشغل» / “Order of work” | a numbered list (`<ol>`): 1. الطباعة 2. لمعة مسطّحة 3. لمعة بارزة 3D 4. فويل بارز ذهبي 5. فويل بارز فضي 6. بصمة فويل هولوجرام 7. القص. Full pass names (`names.md`: a priced line). On a black folder there is no «الطباعة» line: the list starts at the first pass (or at «السلوفان» when the item has lamination) and ends with «التقطيع والتطبيق». Lamination, where an item has it, is a line of its own after the printing, with no file. In a plan (section 5) each line carries its maker's name once the step is sent. |

The order is **one fixed order for every order**, not typed per order: printing, lamination (if the item has it),
flat gloss, 3D raised gloss, raised foil (colours in the order of `names.md`), hot foil (same), then cutting (and
folding). It is a setting the main chat
keeps beside the finishes' rules, so the printer's test can change it once for everyone (12.3).

**3. The files card (`.na-job-files`)**:
- today's block «ملفات الطباعة: الأمام» (`.print-files-block`), unchanged;
- under it a new block of the same kind, «ملفات التشطيب: الأمام» / “Finish files: Front”, with one line of help and
  **one row per pass**, in the order of work. Each row:
  - its number in the order of work and the **full pass name** (Arabic first in Arabic, English in English);
  - the file's name, left to right in both languages, in today's `.na-sku` style (it is a code, not a sentence);
  - its coverage, in the customer's-side words for the side: “covers 34% of the sheet”; on a folder one figure a
    panel (“front 5% · back 2%”), as the customer's meter counts it, though the file is one page, the whole outside;
  - a small picture of the mask (the shape in black on white), a button that opens it large in `.na-zoom` (#80);
  - two download buttons as today's `.print-files`: «ماسك PDF» (primary, with today's `admin.recommended`
    «موصى به») and «ماسك PNG».
- on a black folder there is **no** «ملفات الطباعة» block. In its place one `.na-note`: “No print file: the card is
  black and takes no ink. Only the finish files go.” Today's «القطعة كلها مفرودة» block (`admin.foldFiles`) stays for
  folders and on a black folder is titled “Cutting and folding guide (no ink)”: lines only (12.1 point 6).

**File names (so the maker cannot mix them up).**
- The print file keeps today's name (`1042-letterhead-front-cropmarks.pdf`).
- A finish file: `<order>-<product>-<side>_<nn>_<PASS>.pdf`, where `nn` is the pass's number in the order of work
  (two digits) and `PASS` is the pass id of `names.md` in capitals. Item A:
  `1042-letterhead-front_02_SPOTUV.pdf`, `…_03_RAISEDGLOSS.pdf`, `…_04_RAISEDFOIL-GOLD.pdf`,
  `…_05_RAISEDFOIL-SILVER.pdf`, `…_06_HOTFOIL-HOLO.pdf`. Item B: `1042-folders-front_02_RAISEDGLOSS.pdf`,
  `1042-folders-front_03_HOTFOIL-GOLD.pdf`, `1042-folders-front_04_HOTFOIL-WHITE.pdf`.
- Why this shape: the files sort in the order of work in the maker's folder; the kind of finish and the foil colour
  are in the name itself, in Latin letters every machine and every WhatsApp shows the same; the number matches the
  numbered list in the message. It replaces today's one `_GLOSS` ending.
- Nothing is written inside the mask page (no label, no marks): every black dot on it is read as finish. The name,
  the message and the job card carry the words.

**4. After it is sent**: today's `houseLine` and the sent files list, unchanged, now listing every file sent.

### 4.2 The send panel (`.send-panel`, today's `sendPanel`)

Today's order is kept: «لمين؟», the channel, «الملفات المرسلة», the day, the sample tick, the blanks block, the
note, the button. Changes:

**«لمين؟»** (`.sc-list` of `.sc` maker cards, none picked first, as today):
- the help line becomes “The printers & workshops that do all of this item's work”;
- a maker that does every kind the item needs is offered as today (out now, on time, last job);
- its price cell (roles with amounts only): the sum, with what it is made of: “Price of this job: EGP 16,200
  (printing EGP 4,500 + finishes EGP 11,700)”; if its list has no price for a pass: “No price in their list for: hot foil,
  holographic” (the job still goes; that line is charged 0 until set, today's rule);
- a maker that makes the product but not every pass is listed under them, not selectable, with what is missing:
  “Al Salam Finishing Workshop doesn't do: printing, flat gloss, 3D raised gloss, raised foil”;
- if nobody does all of it: one `.na-note warn` “No printer or workshop does all of it. Split it into steps in the
  work plan.” with today's «ضيف مرحلة» button, which opens the plan editor (5.2).

**«الملفات المرسلة»** (`.send-files`), two small groups (the approved pattern of card 4 of the admin-panel
direction: a small group heading over today's chips):
- «ملفات الطباعة»: today's ticks (`.check-chip`: PDF with crop marks ticked, PNG…), unchanged. Not shown on a black
  folder, where the cutting and folding guide is listed instead, ticked and locked.
- «ملفات التشطيب (بتتبعت كلها دايمًا)» / “Finish files (all of them always go)”: a numbered list, **no ticks**:
  number, full pass name, file name. Leaving one out is exactly the mistake to prevent, so there is nothing to
  untick. In a plan step, only that step's passes are listed as going; the others are muted with “Goes with step 2”
  or “Done in step 1”.
- one count line under the two groups: “6 files will go: 1 print + 5 finish”.

**The day** (`houses.due`, `houses.custDay`): unchanged. If the picked maker's finish prices carry extra working
days (section 7), one hint under the field: “Their list adds 2 working days for the finishes”. It is a hint; the
day is still the one agreed and typed.

**The sample tick** (`houses.needsSample`): unchanged, never ticked by itself.

**The blanks block** (`wh.sd.*`): unchanged. For item B it lists «كارت أسود للفولدرات» × 1,000 when the card is
ours; when the maker brings it, today's `wh.sd.nothing`.

**The button**: today's `houses.sendNow` / `wh.sd.sendAnd`. While sending: `houses.sending`. After: today's
`houses.sentWhatsApp` / `houses.sentDone` and the `.send-msg` line.

### 4.3 The message to the maker (WhatsApp and email, `src/dispatch.js`)

The message keeps today's lines (order, product, code, colour/size, method, options, quantity, due day, sample,
files with their links, how long the links last). Today's single gloss line is replaced by this block, in the
message's language. Arabic digits in Arabic; file endings stay Latin.

Item A, one maker (Arabic, then English):

```
ترتيب الشغل:
١. الطباعة
٢. لمعة مسطّحة (سبوت يو في): الملف اللي آخره _02_SPOTUV
٣. لمعة بارزة 3D (سبوت يو في بارز): الملف اللي آخره _03_RAISEDGLOSS
٤. فويل بارز ذهبي (فويل 3D): الملف اللي آخره _04_RAISEDFOIL-GOLD
٥. فويل بارز فضي (فويل 3D): الملف اللي آخره _05_RAISEDFOIL-SILVER
٦. بصمة فويل هولوجرام (هوت فويل): الملف اللي آخره _06_HOTFOIL-HOLO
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
٢. لمعة بارزة 3D (سبوت يو في بارز): الملف اللي آخره _02_RAISEDGLOSS
٣. بصمة فويل ذهبي (هوت فويل): الملف اللي آخره _03_HOTFOIL-GOLD
٤. بصمة فويل أبيض (هوت فويل): الملف اللي آخره _04_HOTFOIL-WHITE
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
٦. بصمة فويل هولوجرام (هوت فويل): الملف اللي آخره _06_HOTFOIL-HOLO
٧. القص
```

- The trade name in brackets is the `.sub` name of `names.md`: it is the maker's own word, so it goes to the maker.
- The files list at the end (today's `• {label}: {url}` lines) follows the same numbers and the same order.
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
| **Partly loaded** | a row whose picture has not come yet shows its name, file name and buttons; the picture's place stays empty at its final size (no jump) | makers shown before prices: the price cell empty until it comes, as today |
| **Ready (success)** | every row has its picture, coverage and two buttons | the count line shows; the button is live once a maker is picked (`pr.s.pickFirst` before) |
| **Not ready: a file is being made** | on that row, in place of the buttons: “Making the file…” (today's `.na-note`); the other rows work | the send does not wait for the pictures: the server makes every file at the send |
| **A file failed** | on that row: “This file wasn't made.” + «جرّب تاني»; the other rows work | after «إرسال»: nothing is sent; beside the button (today's error place): “The file for “Hot foil, holographic” could not be made, so nothing was sent. Try again.” |
| **A pass with no shape** (coverage 0: should never pass the editor's checks) | on that row: “No shape for this finish on the design. Open the design, or send it back to Review.” with today's `rv.shopEdit` and `back.open` | the send is refused with the same sentence |
| **Empty** (an item with no finish) | no pill, no new rows, no finish block: the card is exactly today's | exactly today's |
| **Not approved yet** | downloads answer 409: today's toast `rv.notApproved` | today's `notApproved` error |
| **Server errors at send** (today's, unchanged wording, `src/i18n.js`) | | `orderCancelled`, `notPaidYet`, `houseNoFiles`, `fileBeingReplaced`, `notApproved`, `planJob`, `jobMoved`, `planBefore`, `houseNotFound`, `houseChannel`, `houseNoEmail`, `houseNoWhatsApp`, `emailOff`, `houseEmailFailed`; new: `finishFileFailed`, `finishNoHouse` |
| **Download failed** | today's toast `admin.downloadFailed` | |
| **No permission** | without `files`: rows show names and pictures, no download buttons (as today's print files). Without `production`: no send button. Without amounts: no prices anywhere | the panel does not open |
| **Offline** | today's `msg.network` toast on any button; what is on screen stays | `msg.network` beside the button; nothing sent; her choices stay |
| **Biggest case** | item A: 1 print file + 5 finish rows on one side, at 360: one row a line group (number + name on the first line, file name on the second, coverage and buttons on the third); the file name wraps at the underscores, never cut | 6 files; a maker card with a missing-price line for two passes; the longest pass names (“Hot foil, holographic” / «بصمة فويل هولوجرام») on one line at 360 |
| **Black folder** | no print block; the note; 3 finish rows, each with its two panels' coverage; the guide block; the blank row in the spec | the guide ticked and locked; 3 finish files; the blanks block with the black card |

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
| `job.finFile.cover` | covers {pct}% of the {side} | بيغطي {pct}٪ من {side} |
| `job.finFile.cover2` | {a} {pa}% · {b} {pb}% | {a} {pa}٪ · {b} {pb}٪ |
| `job.order.lam` | Lamination: {kind} | السلوفان: {kind} |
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
| `send.count.one` | 1 file will go | ملف واحد هيتبعت |
| `send.count.two` | 2 files will go | ملفين هيتبعتوا |
| `send.count.few` | {n} files will go: {split} | {n} ملفات هتتبعت: {split} |
| `send.count.many` | {n} files will go: {split} | {n} ملف هيتبعت: {split} |
| `send.count.split` | {p} print + {f} finish | {p} طباعة + {f} تشطيب |
| `send.otherStep` | Goes with step {n} | بيتبعت مع المرحلة {n} |
| `send.doneStep` | Done in step {n} | اتعمل في المرحلة {n} |
| `send.finDays.one` | Their list adds 1 working day for the finishes | قايمة أسعارها بتزوّد يوم شغل واحد للتشطيبات |
| `send.finDays.two` | Their list adds 2 working days for the finishes | قايمة أسعارها بتزوّد يومين شغل للتشطيبات |
| `send.finDays.few` | Their list adds {n} working days for the finishes | قايمة أسعارها بتزوّد {n} أيام شغل للتشطيبات |
| `send.finDays.many` | Their list adds {n} working days for the finishes | قايمة أسعارها بتزوّد {n} يوم شغل للتشطيبات |
| `pr.s.whoAll` | The printers & workshops that do all of this item's work | المطابع والورش اللي بتعمل كل شغل القطعة دي |
| `pr.s.lacks` | {house} doesn't do: {list} | {house} مش بتعمل: {list} |
| `pr.s.noneAll` | No printer or workshop does all of it. Split it into steps in the work plan. | مفيش مطبعة أو ورشة بتعمل الشغل ده كله. قسّمه مراحل في خطة الشغل. |
| `pr.s.priceSum` | Price of this job: {total} (printing {print} + finishes {fin}) | سعر الشغلانة دي: {total} (طباعة {print} + تشطيبات {fin}) |
| `pr.s.priceFin` | Price of this job: {total} (finishes only) | سعر الشغلانة دي: {total} (تشطيبات بس) |
| `pr.s.noPricePass` | No price in their list for: {list} | مفيش سعر في قايمتها لـ: {list} |

Server words (`src/i18n.js`, new):

| Key | English | Arabic |
|---|---|---|
| `finishFileFailed` | The file for “{pass}” could not be made, so nothing was sent. Try again. | ملف «{pass}» ما اتعملش، فمفيش حاجة اتبعتت. جرّب تاني. |
| `finishNoHouse` | {house} doesn't do “{pass}”. Choose another, or split the work in the work plan. | {house} مش بتعمل «{pass}». اختار غيرها، أو قسّم الشغل في خطة الشغل. |
| `finishEmpty` | “{pass}” has no shape on the design. Open the design, or send it back to Review. | «{pass}» مالوش شكل في التصميم. افتح التصميم، أو رجّعه للمراجعة. |

Message words (`src/dispatch.js`, the `T` table, new; the blocks in 4.3 are built from them):

| Word | English | Arabic |
|---|---|---|
| order of work | Order of work: | ترتيب الشغل: |
| a pass line | {n}. {pass} ({trade}): the file ending {tail} | {n}. {pass} ({trade}): الملف اللي آخره {tail} |
| the files' rule | Finish files: each is one page, black K100, the same size and position as the print page. Black = where the finish goes. | ملفات التشطيب: كل ملف صفحة واحدة، أسود K100، بنفس مقاس ومكان صفحة الطباعة. الأسود = مكان التشطيب. |
| the files' rule, no print | Finish files: each is one page, black K100, the size of the piece laid flat. Black = where the finish goes. | ملفات التشطيب: كل ملف صفحة واحدة، أسود K100، بمقاس القطعة مفرودة. الأسود = مكان التشطيب. |
| the edge band | No finish within {mm} mm of the edges. | من غير تشطيب في آخر {mm} مم من الحواف. |
| the foil | The foil is yours: {list}. | الفويل من عندكم: {list}. |
| foil kinds in that list | raised {colour} · hot {colour} | بارز {colour} · بصمة {colour} |
| black card | Paper: real black card (not black printed on white). No printing and no ink. | الورق: كارت أسود حقيقي (مش أسود مطبوع على أبيض). من غير طباعة ومن غير حبر. |
| black card, ours | The black card: ours, {n} go with this job. | الكارت الأسود: من عندنا، {n} رايحين مع الشغلانة. |
| black card, theirs | The black card: yours. | الكارت الأسود: من عندكم. |
| already done | Already on the sheets: {list}. | اتعمل قبل كده على الورق: {list}. |
| asked of you | What we need from you: | المطلوب منكم: |

`{n}` in “black card, ours” is a counted phrase with its unit in four forms (`wh.unit.card.*`, section 9.4).

Reused as they are: `houses.send`, `pr.s.who`, `pr.s.price`, `pr.s.noPrice`, `pr.s.loading`, `pr.s.pickFirst`,
`houses.via`, `houses.files`, `houses.due`, `houses.custDay`, `houses.needsSample`, `houses.note`,
`houses.sendNow`, `houses.sending`, `houses.sentWhatsApp`, `houses.sentDone`, `houses.sentLine`, `admin.files`,
`admin.recommended`, `admin.foldFiles`, `fmt.pdf`, `fmt.pdf-marks`, `fmt.png`, `fmt.fold-pdf`, `admin.method`,
`job.spec`, `admin.downloadFailed`, `rv.notApproved`, `rv.shopEdit`, `back.open`, `plan.addStep`, `wh.sd.*`,
`msg.network`. Retired with this work: `fmt.gloss-pdf` (replaced by `fmt.mask-pdf`) and the message's one
gloss line.

---

## 5. Part (b): one maker or several

**Who.** Operations and Management (`production`), in today's «خطة الشغل» card (`.plan-card`) and its editor
(`dialog.plan-dlg`).

### 5.1 Does today's work plan fit as it is? No, in four places

Checked in `src/plans.js`, `src/printers.js`, `src/finance.js` and `public/js/admin.js` (section 11):

1. **No finish kind exists.** A step's method comes from today's method names (`STEP_PROCESSES`), a maker is
   ticked per product for those same kinds (`kindsOf`, `HOUSE_PROCESSES`), and none of them is a finish. So the
   dashboard cannot say “Al Salam does hot foil”, and the plan cannot have a hot foil step.
2. **One method per step, five steps at most.** Item A has printing and five passes: six things. One step each
   would need six steps (`MAX_STEPS = 5`) and six trips back to us, when in real life one maker does several
   passes in one visit.
3. **A redo touches one step only.** Today a redo sends the same pieces to the same step again. A finish spoiled at
   a second workshop spoils the printed sheets: the printing has to be done again too, and today's plan has no way
   to say that.
4. **No cutting step.** If the finishing is done elsewhere, somebody still trims the letterheads, or cuts, folds
   and glues the folders, after the last finish. Today's steps have no such kind.

What already fits and is kept: steps in a fixed order, each step coming back to us and being checked before the
next («كل مرحلة ترجع عندنا قبل اللي بعدها»), one trip, one day, one sample tick and one charge per step, the
maker paying for its mistake by default.

### 5.2 What we propose

**The default is one maker for everything**, with no plan: the item goes as a whole (3.1). The plan is opened only
when a finish is done somewhere else.

- **A step is one visit to one maker.** Its kind is today's «طباعة ورق» (`process.paper`), or the new
  «تشطيبات» / “Finishes”.
- **In the plan editor**, a step of either kind shows chips «التشطيبات في المرحلة دي:» with the item's passes
  (`.na-chips`, several can be on). A print step may carry passes (the printer does them in the same visit); a
  “Finishes” step carries passes only. A pass already in another step shows off with “in step 1”. Today's «على:»
  side chips stay for products with more than one side.
- **Every pass is in exactly one step.** Saving with a pass left out is refused with its name.
- **The order of work does not change** (4.1): a step can only take passes that come after the earlier steps'
  passes. Item A in two steps: step 1 printing + passes 2 to 5 at Al Nour; step 2 pass 6 + cutting at Al Salam.
- **Cutting (and folding) is done by the last maker**, and the message says so in its last line. For folders, when
  the last step is a “Finishes” step at a workshop that cannot cut and fold, a last step «تقطيع وتطبيق» /
  “Cutting and folding” is added (a new step kind with no file but the guide). This needs the main chat and
  Research: 12.1 point 4.
- **A black folder** has no print step: its first step is a “Finishes” step.
- **Makers per product** («المطابع والورش» of a product, today's form `pr.f.*`, «بتعمل إيه للمنتج ده»): four new
  ticks for letterheads and folders only, named by the full finish names: «لمعة مسطّحة», «لمعة بارزة 3D», «فويل
  بارز», «بصمة فويل». **Per finish, not per foil colour**: a maker that does hot foil does its colours; a colour
  it does not stock shows as a pass with no price in its list (section 7), which is enough.
- **The plan card** (`.plan-card`): each step's cell (`.plan-cell`) names its passes in short form under the
  step's name; today's states («مستنية المرحلة ١ ترجع», sent, back, «سليمة ✓») unchanged.

### 5.3 Sending a step

Today's `plan.sendTitle` panel, with 4.2's rules: «لمين؟» offers the makers that do all of **this step's** work;
only this step's files go; the other passes are muted with their step; the message is the step form of 4.3.

### 5.4 A problem in a later step

Today's problem form (`dialog.ask-form`, `house.redoAsk`) gets two additions (also used in section 10):

- «المشكلة في إيه؟» / “Where is the problem?”: chips, one for printing, one per pass, cutting, the count; several
  can be on. It is recorded with the job so the maker's record and the charge can name the pass.
- in a plan, on any step after the first: «إيه اللي هيتعاد؟» / “What has to be made again?”:
  “This step only (the sheets from the earlier steps are fine)”, picked first; or “From the first step (the
  printed sheets are spoiled)”. The second reopens every earlier step for the same quantity.

Who pays for the earlier steps' second run is question M3; the form itself keeps today's «على حساب مين؟»
(`house.paysWho`: the maker by default; «علينا إحنا» for Management only).

### 5.5 Screens × states

| State | Plan card (in the job card) | Plan editor |
|---|---|---|
| **Empty (default)** | “Sent as a whole to one printer or workshop: the printing and all the finishes. If a finish is done somewhere else, add a step.” + «ضيف مرحلة», «قسّم الكمية» as today | |
| **Loading** | today's | the dialog opens filled from the item at once |
| **Editing** | | steps with their kind and pass chips; today's parts table under them |
| **Error: a pass in no step** | | under the steps (today's error place): “Hot foil, holographic isn't in any step. Put it in a step.”; nothing saved |
| **Error: order broken** | | “Printing is the first step.” or “A step can't take a finish that comes before the last step's finishes.” |
| **Error: no maker for a step** (at send) | | the send panel's `pr.s.noneAll` for that step |
| **Server errors** (today's) | `planBefore`, `jobMoved`, `planJob` on send | `planSteps` (more than five steps), `houseDue` |
| **Success** | the grid shows the steps with their passes; toast `plan.saved` | closes |
| **Not ready** | a step waiting: «مستنية المرحلة ١ ترجع» (`plan.waitStep`), its send button off | a step already sent cannot be changed (today's rule) |
| **No permission** | without `production`: the card is read-only, no buttons (as today) | does not open |
| **Offline** | `msg.network` toast; the plan on screen stays | `msg.network` in the dialog; her edits stay |
| **Biggest case** | item A in three steps (printing + 2 passes · 2 passes · 1 pass + cutting) at 360: one step under the other, the pass names in short form wrapping to two lines | six pass chips wrap to three rows at 360; each chip 44 px high |

### 5.6 Wording

| Key | English | Arabic |
|---|---|---|
| `process.finishes` | Finishes | تشطيبات |
| `process.cutfold` | Cutting and folding | تقطيع وتطبيق |
| `plan.wholeFin` | Sent as a whole to one printer or workshop: the printing and all the finishes. If a finish is done somewhere else, add a step. | هتتبعت كاملة لمطبعة أو ورشة واحدة: الطباعة وكل التشطيبات. لو فيه تشطيب بيتعمل في مكان تاني، ضيف مرحلة. |
| `plan.wholeFinBlack` | Sent as a whole to one printer or workshop: all the finishes, then cutting and folding. If a finish is done somewhere else, add a step. | هتتبعت كاملة لمطبعة أو ورشة واحدة: كل التشطيبات وبعدها التقطيع والتطبيق. لو فيه تشطيب بيتعمل في مكان تاني، ضيف مرحلة. |
| `plan.passes` | Finishes in this step: | التشطيبات في المرحلة دي: |
| `plan.passTaken` | in step {n} | في المرحلة {n} |
| `plan.e.passLeft` | {list} isn't in any step. Put it in a step. | {list} مش في أي مرحلة. حطّه في مرحلة. |
| `plan.e.printFirst` | Printing is the first step. | الطباعة لازم تبقى أول مرحلة. |
| `plan.e.passOrder` | A step can't take a finish that comes before the last step's finishes. | المرحلة ماينفعش تاخد تشطيب ترتيبه قبل تشطيبات المرحلة اللي قبلها. |
| `plan.e.finEmpty` | Choose at least one finish for this step. | اختار تشطيب واحد على الأقل للمرحلة دي. |
| `house.redoWhere` | Where is the problem? | المشكلة في إيه؟ |
| `house.redoWhere.count` | The count | العدد |
| `house.redoScope` | What has to be made again? | إيه اللي هيتعاد؟ |
| `house.redoScope.step` | This step only (the sheets from the earlier steps are fine) | المرحلة دي بس (الورق اللي جاي من المراحل اللي قبلها سليم) |
| `house.redoScope.all` | From the first step (the printed sheets are spoiled) | من أول مرحلة (الورق المطبوع اتبوّظ) |
| `house.redoWhere.need` | Choose where the problem is. | اختار المشكلة في إيه. |

Chips in `house.redoWhere` use `job.order.print`, the pass names, `job.order.cut` / `job.order.cutFold`.
Reused: `plan.title`, `plan.split`, `plan.addStep`, `plan.step`, `plan.steps`, `plan.method`, `plan.on`,
`plan.waitStep`, `plan.sendTitle`, `plan.save`, `plan.saved`, `plan.ok`, `plan.redo`, `process.paper`,
`pr.f.kinds`, `pr.f.kindsHelp`, `pr.f.needKind`, `pr.saved`, `pr.sentForApproval`, `house.redoAsk`,
`house.paysWho`, `house.paysHouse`, `house.paysUs`.

---

## 6. Part (c): the Review card

**Who.** Operations and Management (`review.view` to see, `review.work` to act). Finance and Warehouse do not see
«المراجعة» (as today). Way in: «اليوم» (the review count), «المراجعة», search, the notification; phone Back
returns to the list (today's `rvRow` → `rvDetail`).

### 6.1 What is added to today's card

Today's card (`rv-*`) shows facts, mock-ups, the artwork per side, the checks, the actions. Today it shows **no
finish and no coverage at all** (only the checks' sentences). Added:

1. **Why it is here** (`.rv-reasons`): the new reason “Has finishes: check where each one goes and its foil colour
   before it is made” (question M2), and today's `rv.reason.accepted` when she went on past a warning.
2. **A facts line** (`.rv-facts`): «التشطيبات: لمعة مسطّحة، لمعة بارزة 3D، فويل بارز ذهبي، فويل بارز فضي،
   بصمة فويل هولوجرام» (full names, the order of work). On a black folder also «الورق: كارت أسود» with
   `paper.blackcard.help`.
3. **A block per side, after today's artwork** (`.rv-art`): «التشطيبات: الأمام» / “Finishes: Front”, showing
   **what the customer saw on her proof**, with the same two rows of chips (`.na-chips`, one on at a time in each)
   and the same words (`ux-spec-customer.md` 4.5 and 8.8):
   - the view: «التصميم» · «التشطيبات بس» · «التشطيبات فوق التصميم» (picked first here);
   - the finish: «الكل» (picked first) and one chip per pass, which shows that pass alone in the two finish views;
   - the picture opens large in `.na-zoom`. Each pass is drawn in its own look (the customer's-side spec's, the UI
     designer's to draw), never told apart by colour alone;
   - a short table (`.fin-table` look, rows as cards at 360): one row per pass: its number in the order of work,
     its full name, the foil colour as a small swatch **with its name**, its coverage (“34% of the sheet”; on a
     folder “front 5% · back 2%”).
4. **The accepted warnings** stay in today's checks box (`.rv-checks`, levels `rv.level.*`). Their ids and
   sentences are the customer's-side spec's (`pf.finishText`, `pf.finishGap`, `pf.finishMix`, `pf.finishBig`,
   `pf.finishCover`, `pf.finishWhite`, `pf.blackPhotos`): each sentence already names its finish, so nothing is
   added to them here. Item A shows two: flat gloss over the coverage warning number, and the seal's small text in
   hot foil, holographic.
5. **On a black folder**: one `.na-note` over the block: “Black card: no ink. Everything on it is a finish.”
   «التصميم» shows the black card with its finishes; «التشطيبات بس» the shapes alone (as on her proof).
6. **Removed**: everything about the team placing the gloss (the team's part of the card, its reason, its fee).

The actions (`rvActions`: approve, send back to the customer with a note, open in the editor, replace a file) are
today's, unchanged. What the reviewer is asked to look at is in the reason's own sentence; there is no new tick
list.

### 6.2 Screens × states

| State | What the finishes block shows |
|---|---|
| **Empty** (no finish on the item) | the block, the facts line and the reason are not there: today's card |
| **Loading** | the table at once (names and coverage come with the item); the picture's place at its final size with “Making the finishes' pictures…” |
| **Partly loaded** | «التصميم» ready, the finish views still coming: their chips show but are off until ready |
| **Error** | “The finishes' pictures didn't load.” + «جرّب تاني»; the table and the actions still work; today's `rv.loadFailed` when the whole card fails |
| **Success** | picture + the two rows of chips + table |
| **Not ready** | an item whose customer has not approved her proof yet is not in «المراجعة» (today's rule) |
| **Accepted warnings** | the reason `rv.reason.accepted` on top; the checks box open, the accepted ones at level “warning”, each with its pass name |
| **No accepted warnings** | today's `rv.checksPass` |
| **No permission** | without `review.view` the tab is not there; without `review.work` the card is read-only (as today) |
| **Offline** | `msg.network` toast on an action; the card stays |
| **Biggest case** | item A: 3 view chips, and 6 finish chips (all + 5 passes) that scroll sideways in one row at 360 with the chosen one in view; 5 table rows as cards; 2 accepted warnings |
| **Black folder** | the note; 4 finish chips (all + 3 passes); 3 rows, each with its two panels' coverage, the foils with the swatches “Gold” and “White” (white needs its name and an outline to be seen: the UI designer's, but the name is the rule) |
| **Lists** (`rvRow`) | the row's tags gain today's `.na-tag` with the pill text of 4.1 (“5 finishes”) so it can be told from a plain item before opening |
| **Empty list** | today's `rv.empty` / `rv.mineNone` |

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

Reused: `rv.proof`, `rv.artwork`, `rv.mockup`, `rv.checks`, `rv.checksPass`, `rv.checksNone`, `rv.level.*`,
`rv.reason.accepted`, `rv.shopEdit`, `rv.empty`, `rv.mineNone`, `rv.loadFailed`; from the customer's side:
`gloss.view.art`, `finish.view.only`, `finish.view.over`, `finish.view.all`, `finish.count.*`, `finish.side.*`,
`pf.finish*`, `pf.blackPhotos`; `job.finFile.cover2`,
`job.finFile.retry`, `paper.blackcard`, `paper.blackcard.help`, the pass and colour names.
Retired: `rv.reason.glossTeam` and the team-gloss words.

---

## 7. Part (d): the price list per finish at «المطابع والورش»

**Who.** Finance and Management (`payables`: today's right for a maker's price list). Operations sees no prices.
Where: «الموردين والمطابع والورش» → a printer or workshop → the card «قايمة أسعارها» (`fin.hp.*`; folded on the
page in the approved direction, card 10). Back: `fin.back`.

### 7.1 What is added

Inside the same card, under today's table (`table.fin-table.fin-prices`: product, size and method, first side,
each extra side), a second table of the same kind: **«أسعار التشطيبات» / “Finish prices”**, with its own button
«سعر تشطيب جديد».

| Column | What it holds |
|---|---|
| «المنتج» | letterheads or folders (the only products that take finishes) |
| «الكمية» / “Pack” | one of the product's packs from 1,000 up (“5,000 sheets”) |
| «التشطيب» / “Finish” | the full finish name; for a foil finish the colour after it (“Raised foil, gold”), or “any colour” |
| «السعر للكمية كلها» / “Price for the pack” | one amount for the whole pack, as a quote gives it (the plan: “per pack”) |
| «أيام شغل زيادة» / “Extra working days” | empty or a whole number; only when the quote adds days |

The form (`dialog.ask-form` in today's price form's look): product; pack; finish (the four); foil colour (shows
only for raised foil and hot foil; white only under hot foil; first choice “Any colour (same price)”, like today's
«أي طريقة»); price for the whole pack; extra working days (optional) with one line of help. A line for one colour
wins over the “any colour” line. Buttons: today's «احفظ السعر», «شيل السعر ده».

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
| **Empty** | “No finish prices yet. Add what they charge for each finish they do.” (`.na-empty`) + the button | opens empty, the product not chosen |
| **Loading** | today's card loading | |
| **Partly loaded** | today's table can show before this one; its place keeps its height | |
| **Error on load** | today's `fin.loadFailed` | |
| **Error in the form** | | under the field, today's place: product, finish, pack, price, days (7.3); a line that already exists: `fin.fp.e.dup`; the server's `badPrices` for anything else |
| **Success** | toast `fin.hp.saved`; the new line is in its place (by product, pack, the order of work) | closes |
| **Not ready** | a maker not ticked for any finish (5.2): the table still shows, with one muted line “They aren't set to do any finish yet.” and a link to the product's makers form | |
| **No permission** | without `payables` the card is not shown (as today) | |
| **Offline** | `msg.network` | `msg.network` in the form; what she typed stays |
| **Biggest case** | a maker that does everything, for both products, three packs each: up to 2 × 3 × 13 = 78 lines. The table groups by product then pack, each group a `.na-fold` closed by default with its count (“Letterhead Paper · 5,000 sheets (13)”); at 360 the rows are cards (today's `.fin-table` phone form) | |

### 7.3 Wording

| Key | English | Arabic |
|---|---|---|
| `fin.fp.title` | Finish prices | أسعار التشطيبات |
| `fin.fp.new` | New finish price | سعر تشطيب جديد |
| `fin.fp.note` | One price for each finish and each foil colour, for the whole pack. A finish with no price here goes on their account at 0 until you set it. | سعر لكل تشطيب ولكل لون فويل، للكمية كلها. تشطيب من غير سعر هنا بينزل على حسابها بصفر لحد ما تحدده. |
| `fin.fp.none` | No finish prices yet. Add what they charge for each finish they do. | لسه مفيش أسعار تشطيبات. ضيف سعر كل تشطيب بيعملوه. |
| `fin.fp.noKinds` | They aren't set to do any finish yet. | لسه مش متحدد إنهم بيعملوا أي تشطيب. |
| `fin.fp.c.pack` | Pack | الكمية |
| `fin.fp.c.finish` | Finish | التشطيب |
| `fin.fp.c.price` | Price for the pack | السعر للكمية كلها |
| `fin.fp.c.days` | Extra working days | أيام شغل زيادة |
| `fin.fp.pack` | Pack | الكمية |
| `fin.fp.finish` | Finish | التشطيب |
| `fin.fp.anyColour` | Any colour (same price) | أي لون (نفس السعر) |
| `fin.fp.price` | Price for the whole pack | السعر للكمية كلها |
| `fin.fp.days` | Extra working days (optional) | أيام شغل زيادة (اختياري) |
| `fin.fp.days.help` | Only if their quote adds days for this finish. It shows when you send them a job. | بس لو عرض السعر بتاعهم بيزوّد أيام للتشطيب ده. بتظهر وإنت بتبعتلهم شغل. |
| `fin.fp.group` | {product} · {pack} ({n}) | {product} · {pack} ({n}) |
| `fin.fp.e.finish` | Choose the finish. | اختار التشطيب. |
| `fin.fp.e.pack` | Choose the pack. | اختار الكمية. |
| `fin.fp.e.price` | The price: a number like 1500 or 1500.50. | السعر: رقم زي ١٥٠٠ أو ١٥٠٠٫٥٠. |
| `fin.fp.e.days` | Days: a whole number, or leave it empty. | الأيام: رقم صحيح، أو سيبه فاضي. |
| `fin.fp.e.dup` | They already have a price for this finish and pack: change that line instead. | ليها سعر للتشطيب ده بالكمية دي خلاص: عدّل السطر بتاعه. |

Reused: `fin.hp.title`, `fin.hp.note`, `fin.hp.c.product`, `fin.hp.product`, `fin.hp.e.product`, `fin.hp.save`,
`fin.hp.saved`, `fin.hp.drop`, `foil.colour` and the colour names, the finish names, `fin.back`,
`fin.loadFailed`, `msg.network`; server `badPrices`, `houseNotFound`.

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
2. Under the item's line, a small folded list (`.na-fold`, closed by default, opened by its title «تكلفة
   التشطيبات (٥)»): **one read-only line per pass**: the full pass name · the maker · the amount · a small tag
   saying where the amount came from:
   - sent: “what the printer or workshop charged” (the job's charge; in today's `acc.src.house` sense);
   - not sent yet: “from their price list (not sent yet)”, or nothing at all if no maker is picked yet (“no
     printer or workshop yet”);
   - sent with no price in the list: today's tag «من غير سعر: حدده» (`fin.j.noPrice`), which opens the maker's
     job to set it;
   - remade free: «اتعادت: مش محسوبة تاني» (`fin.j.redo`); remade at our cost: “Remade at our cost: {amount}”.
3. On a black folder, today's «طباعة {print}» part reads «تقطيع وتطبيق {v}» / “cutting and folding {v}”
   (there is no printing), and the blank part is the black card at what it cost.

The lines are read here and changed at their source (the maker's job, below), so one number is never typed in two
places.

### 8.2 On the maker's account (its jobs)

Today: one charge per trip, a row in the maker's jobs with the amount, tags «اتعادت: مش محسوبة تاني» /
«اتعادت» / «من غير سعر: حدده», and a form to put the amount right (Finance's change waits for Management's
approval, as today).

Proposed: **still one charge per trip** (one row, one total, one entry in the books), and the row opens
(`.na-fold`) into its lines: printing, then one line per pass, each with its amount and, in the form, its own
field. The total is the sum. A line with no price shows «من غير سعر: حدده».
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

- **At the maker's cost** (the default, `house.paysHouse`): the second trip is written with amount 0 and the tag
  «اتعادت: مش محسوبة تاني»; every pass line of it shows 0. If the black card was ours and was spoiled, it goes on
  the maker's account as today («والخامة السادة اللي اتبوّظت على حسابها»).
- **At our cost** (Management only, `house.paysUs`): the second trip is charged as a new trip, tag «اتعادت»,
  with its lines per pass; what was spoiled goes to waste (5400) as today.
- **One pass wrong on sheets that are otherwise fine** (e.g. the wrong foil colour): the sheets cannot be used
  again, so the whole item is remade; it is still one remake with one “who pays”.
- **Two makers, the second spoils the first's printing**: today's rules have no answer; question M3 and 12.1
  point 5.

### 8.5 Screens × states

| State | The order's cost box | The maker's job row |
|---|---|---|
| **Empty** (no finish) | today's line, no fold | today's row |
| **Loading** | today's | today's |
| **Partly loaded** | the item's line first; the fold's count appears with the lines | |
| **Not ready: not sent yet** | lines from the price list of the maker picked in the plan, tagged “from their price list (not sent yet)”; no maker yet: one line “No printer or workshop yet: the finishes' cost shows after it is sent.” | no row yet |
| **No price** | the pass's line: «من غير سعر: حدده» | the same tag on the line; the total counts it as 0 |
| **Success** | all lines from the charge; the parts line's « + تشطيبات» equals their sum | saved: today's toast; Finance: `pr.sentForApproval`-style wait for Management as today's job-cost change |
| **Error** | today's `fin.loadFailed`; saving the real cost: today's `badAmount` | `badAmount`, `jobChargeGone` |
| **Remake** | the remade trip's lines under the first's, with their tag | the second row with its tag |
| **No permission** | without `costs.edit` / amounts: the box is not shown (as today) | not shown |
| **Offline** | `msg.network` | `msg.network` |
| **Biggest case** | item A in two steps and one remake: 5 pass lines + 5 remade lines in the fold; at 360 each line wraps to two (name and maker · amount and tag) | a row with 6 lines |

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
| `fin.j.lines` | What this job is made of | تفاصيل الشغلانة |
| `fin.j.linePrint` | Printing | الطباعة |
| `fin.j.total` | Total | الإجمالي |

Reused: `acc.making`, `acc.parts`, `acc.partsEmb`, `acc.partsSupply`, `acc.partsPack`, `acc.realCostItem`,
`acc.src.*`, `fin.j.redo`, `fin.j.redoCharged`, `fin.j.noPrice`, `fin.j.redoNote`, `fin.j.noPriceNote`,
`house.paysWho`, `house.paysHouse`, `house.paysUs`; server `badAmount`, `jobChargeGone`.

---

## 9. Part (f): the warehouse, the black folder card

**Who.** Finance and Management add the item, set its supply mode and its suppliers' prices (`wh.items`,
`wh.mode`, `wh.prices`). Warehouse counts it and hands it over (`wh`, `wh.qty`), with no prices. Operations sees
it in the send panel's blanks block. Where: «المخزن» → «الأصناف» → the chip «خامات سادة» (today's `.whm` screens).

### 9.1 The rule

- The black folder card is a **blank** («خامة سادة»), an item of its own: «كارت أسود للفولدرات» / “Black folder
  card”. It is never counted with the white folder card and never under a plain «خامات».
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
| **Success** | the row: the name, the chip «خامة سادة», its count in cards, its mode line (`wh.items.lines.*`) | count, held for orders, warning level, mode, linked product line “For “Presentation Folders” on black card only”, the foil line | the card × the number needed, `wh.sd.onShelf`, `wh.sd.reserved.*`; the button `wh.sd.sendAnd` |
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

Reused: `wh.tab.items`, `wh.items.new`, `wh.items.chip.blank`, `wh.items.chip.low`, `wh.items.lowTag`,
`wh.items.lines.stock`, `wh.items.lines.perOrder`, `wh.items.lines.house`, `wh.items.f.*` (name, kind, unit,
warning level, linked product, supply mode, suppliers' prices), `wh.items.saved`, `wh.items.recipeAdd*`,
`wh.sd.*`.

---

## 10. Part (g): the check when it comes back

**Who.** Operations and Management (`production`), in the job card after «استلمناها» (today's `houseLine`,
`house.back`, `house.backSaid`, buttons «سليمة ✓» and «فيه مشكلة: يتعاد»).

### 10.1 What is added

Today a glossed item shows one or two plain lines (`house.glossCheck`, `house.glossSheets`). For an item with
finishes they are replaced by a short list, **one line per pass**, under a heading «افحص قبل «سليمة ✓»»:

1. the count: «العدد: ٥٬٠٠٠ ورقة»;
2. printing (not on a black folder): the colours and the place as in the picture;
3. one line per pass, in the order of work, each starting with the full pass name and, for a foil, saying the
   colour again in words, with the pass's small mask picture beside it (the same picture as the files card,
   opening in `.na-zoom`), so she compares the piece in her hand with the shape and the colour:
   - flat gloss: in its place, an even shine, no missing spots;
   - 3D raised gloss: in its place (±0.2 mm), raised all over the shape;
   - raised foil: the colour is the one named, in its place, raised, nothing peeling;
   - hot foil: the colour is the one named, in its place, the thin lines complete;
4. one line for all: no finish on the cut edges, no cracks on the fold (folders), pieces not stuck together;
5. on a black folder: the card is real black all through (look at the cut edge) and has no ink;
6. the packing line when a finish covers more than its warning number (30% in the samples) or the piece folds: a
   sheet between the pieces.

**Plain lines, no ticks**: one button, «سليمة ✓», says all of it is fine, as today (and as the approved «كله رجع
سليم»). Ticking five to ten boxes on a phone for every job would be skipped; what matters is that the lines name
each pass and its colour.

**«فيه مشكلة: يتعاد»** opens today's form with the two additions of 5.4: «المشكلة في إيه؟» chips (printing, each
pass, cutting, the count), and in a plan «إيه اللي هيتعاد؟». Then today's reason text and «على حساب مين؟».

In a plan, the check after a step lists only what that step did (step 1: printing and its passes; step 2: its
passes and the cutting), plus the count.

The ±0.2 mm and the 30% are today's raised-gloss values; the other finishes' limits come from the printer's test
(12.3). Until then the lines say “in its place” with no number.

### 10.2 Screens × states

| State | The check block in the job card |
|---|---|
| **Empty** (no finish) | today's lines only |
| **Not ready** (sent, not back) | no check lines; today's `houseLine` (sent to, the day) and «استلمناها» |
| **Back, to check** | the heading, the lines, the two buttons (today's `.na-actions`, sticky at 360) |
| **Loading / partly** | lines at once; the small pictures after, their places kept |
| **Pictures failed** | the lines stay (they are what matters); the picture's place shows nothing; no error line |
| **Success** | «سليمة ✓»: today's toast and the job moves on; in a plan the next step's send opens |
| **Problem form: nothing chosen** | “Choose where the problem is.” under the chips; today's rule that the reason text is needed stays |
| **Server errors** (today's) | `jobMoved`, `ownerOnly` (somebody not Management choosing «علينا إحنا»), `planBefore` |
| **No permission** | without `production`: the lines show, no buttons (as today) |
| **Offline** | `msg.network`; her choices in the form stay |
| **Biggest case** | item A: the count, printing, 5 pass lines, the edges line, the packing line = 9 lines at 360, each pass line two lines high at most; the buttons stay reachable (sticky) |
| **Black folder** | the count, 3 pass lines (3D raised gloss, “the foil is gold”, “the foil is white”), the edges line, the fold line, the black card line, the packing line |

### 10.3 Wording

| Key | English | Arabic |
|---|---|---|
| `house.finCheck.title` | Check before “Fine ✓” | افحص قبل «سليمة ✓» |
| `house.finCheck.count` | The count: {qty} | العدد: {qty} |
| `house.finCheck.print` | Printing: the colours and the place as in the picture. | الطباعة: الألوان والمكان زي الصورة. |
| `house.finCheck.spotuv` | {pass}: in its place, an even shine, no missing spots. | {pass}: في مكانها، لمعة متساوية، ومفيش حتت ناقصة. |
| `house.finCheck.raisedgloss` | {pass}: in its place (±{mm} mm), raised all over the shape. | {pass}: في مكانها (±{mm} مم)، وبارزة في الشكل كله. |
| `house.finCheck.raisedfoil` | {pass}: the foil is {colour}, in its place, raised, nothing peeling. | {pass}: لون الفويل {colour}، في مكانه، بارز، ومفيش حاجة مقشّرة. |
| `house.finCheck.hotfoil` | {pass}: the foil is {colour}, in its place, the thin lines complete. | {pass}: لون الفويل {colour}، في مكانه، والخطوط الرفيعة كاملة. |
| `house.finCheck.edges` | No finish on the cut edges, and the pieces are not stuck together. | مفيش تشطيب على حواف القص، والقطع مش لازقة في بعض. |
| `house.finCheck.fold` | No cracks on the fold. | مفيش تشريخ عند الطيّة. |
| `house.finCheck.black` | The card is real black all through (look at the cut edge), with no ink on it. | الكارت أسود حقيقي من جوّه (بُص على حافة القص)، ومفيش حبر عليه. |
| `house.finSheets` | Packing: put a sheet between the pieces so the finish does not stick. | في التغليف: حط ورقة بين القطع عشان التشطيب مايلزقش. |

Reused: `house.back`, `house.backSaid`, `house.checkedOk`, `house.redo`, `house.redoAsk`, `house.paysWho`,
`house.paysHouse`, `house.paysUs`, `plan.ok`, `plan.redo`, the 5.6 keys `house.redoWhere*` and
`house.redoScope*`. Retired: `house.glossCheck`, `house.glossSheets` (their sense is in the lines above).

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
| The plan: one method per step, 5 steps, 10 parts, each step back to us; a redo is for one job | `src/plans.js`; `public/js/admin.js` 2572-2780; `src/app.js` 6838-6860 |
| Makers per product and their kinds | `src/printers.js`; `src/finance.js` 446; `public/js/i18n-admin-tools.js` 78-105 (`pr.f.*`) |
| A maker's price list: per piece, first side and each extra side, by product, size and method | `src/finance.js` 452-488; `public/js/admin-finance.js` 1194-1211, 2073-2144; `src/app.js` 11829-11843 |
| The Review card and its reasons; a large order is counted in packs | `public/js/admin.js` 4393-4395, 4509-4640; `src/app.js` 1424, 1446-1464, 4360 |
| The return check's gloss lines, the buttons, who pays | `public/js/admin.js` 1950-2001, 3194-3200 |
| The order's cost box and its parts line | `public/js/admin-accounts.js` 318-331 |
| The books: 1320, 2150, 5200, 5500, 5400; stock 1310 / 1330 / 1340 / 1345; used 5100 / 5110 / 5150 | `src/ledger.js` 457-473; `src/material-kinds.js` |
| Stock items, kinds, lines per size × colour, supply modes, recipes, the hand-over block | `src/stock.js` 292-348, 420-425; `public/js/i18n-admin-warehouse-items.js`; `public/js/i18n-admin-warehouse-send.js` |
| The products today | `src/products.js` 1151-1160 (letterhead: packs 100, 250, 500, one side «الأمام»), 2310-2327 (folders: papers matte white, glossy white, kraft; packs 1 to 250; one side «من بره») |
| Every reused key exists with the words quoted | `public/js/i18n.js`, `i18n-review.js`, `i18n-admin-finance.js`, `i18n-admin-accounts.js`, `i18n-admin-tools.js`, `i18n-admin-warehouse-items.js`, `i18n-admin-warehouse-send.js`, `i18n-admin-shell.js`, `i18n-admin-roles.js` |

Also read, to keep the two specs one: `ux-spec-customer.md` (its sides and counts 8.1, checks 6 and 8.6, proof
views 8.8, sample data 9, questions 11, notes 12) and `names.md` with its two changes of 5 Dec (no name changed).

Not checked: nothing was run (no local server was needed), and no library documentation (Context7 does not connect
from here). The earlier approved work this builds on: `docs/uiux/work/2026-12-05-raised-gloss/` (owner's answers,
rulings, both build files) and the admin-panel direction, cards 4, 5 and 10
(`docs/uiux/work/2026-12-04-admin-panel/`).

## 12. For the other chats, and where today's code differs from the plan

### 12.1 The main chat decides (not design; flagged so the build file can say it)

1. **Finish kinds.** Makers per product and plan steps need the four finishes as kinds; a step needs to carry
   several passes (5.2). Today: one method per step, no finish kind, five steps.
2. **How a finish price is stored.** The picture is “one amount per product, pack and pass, with an any-colour
   line and optional days”. Today's line is per piece (first side, each extra side) and a job takes one line.
3. **The charge.** One charge per trip with a line per pass (our recommendation) or one charge per pass; and
   confirm that no new account is needed (8.3).
4. **Cutting and folding when the finishing is elsewhere.** Who trims the letterheads and who cuts, folds and
   glues the folders after the last finish; whether a «تقطيع وتطبيق» step kind is needed (5.2).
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

### 12.2 The Warehouse chat decides

1. The black folder card as one line counted in cards, not a line per pack (9.3).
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

### 12.4 Where today's code differs from the plan (all read, none changed)

1. The gloss rules still list business cards and folded cards and have no letterheads or folders
   (`public/js/gloss-rules.js` 68, 78).
2. “Let our team place it” is still in the code: the Review card's team part (`public/js/admin.js` 4700-4743), the
   server's team-gloss parts and reason (`src/app.js`, `reviewReasons`), the team fee's form in «الحسابات».
3. Only one finish exists: `process: 'spot-uv'` on a `gloss-<side>` layer, files ending `_GLOSS`, and the file
   pattern knows only `gloss-(front|back)` (`src/app.js` 149).
4. Letterhead packs stop at 500 and folder packs at 250; there is no black paper (`src/products.js` 1157, 2317,
   2321).
5. No finish kind for makers or plan steps; five steps at most (`src/plans.js`, `src/finance.js` 446).
6. A maker's prices are per piece, one line per job, with no line per finish and no days
   (`src/finance.js` 452-488, `src/app.js` 12055-12079).
7. The mask goes to the maker without showing in the send panel (`public/js/admin.js` 1146).
8. The Review card shows no finish and no coverage; a pack counts as one piece for “large order”
   (`src/app.js` 4360).
9. A plan's redo touches one job only (`src/app.js` 6838-6860).
10. The job card's specification has no finish line (only the message has one), and that line speaks of matte
    lamination and “about 50 µm”, which is raised gloss's alone (`src/gloss.js`).
11. The cost box has one printing part and no part for finishes (`public/js/admin-accounts.js` 318-331).

---

## 13. Frames for the UI designers

Every frame uses the sample data of section 2 and today's look. AR = Arabic (right to left), EN = English.
Amounts show only where the role sees amounts. Mark sample numbers «عينة» / “sample” beside the frame.

**(a) The job card, the send panel, the message**

| Id | Width | Language | Role | State |
|---|---|---|---|---|
| d01 | 1366 | AR | Operations | Job card, item A before sending: the pill, «ترتيب الشغل», the print block, 5 finish rows all ready (the biggest case) |
| d02 | 360 | AR | Operations | The same |
| d03 | 1366 | EN | Operations | The same |
| d04 | 360 | EN | Operations | The same |
| d05 | 360 | AR | Operations | Job card, item A: one finish row “Making the file…”, one “This file wasn't made.” with «جرّب تاني», three ready |
| d06 | 360 | AR | Operations | A mask opened large (`.na-zoom`): «بصمة فويل هولوجرام» (the seal), with its name and file name |
| d07 | 360 | AR | Operations | Job card, item B (black folder): both pills, the blank row, the note “No print file…”, 3 finish rows with the panels' coverage, the guide block |
| d08 | 1366 | EN | Operations | The same |
| d09 | 1366 | AR | Management | Send panel, item A, one maker picked, with prices: the sum and “No price in their list for…” on a second maker; two file groups; the count line; the days hint |
| d10 | 360 | AR | Operations | Send panel, item A, no amounts, ready to send |
| d11 | 360 | EN | Operations | The same |
| d12 | 360 | AR | Operations | Send panel: nobody does all of it: the note and «ضيف مرحلة»; the makers listed with what each doesn't do |
| d13 | 360 | AR | Operations | Send panel after «إرسال» failed: “The file for … could not be made, so nothing was sent. Try again.” |
| d14 | 360 | AR | Operations | Send panel, item B: the guide ticked and locked, 3 finish files, the blanks block with the black card (400 on the shelf, 600 short), «إرسال وتسليم الخامة السادة» |
| d15 | 360 | AR | the maker | The WhatsApp message, item A, one maker (4.3) |
| d16 | 360 | EN | the maker | The same in English |
| d17 | 360 | AR | the maker | The WhatsApp message, item B (black folder) |

**(b) One maker or several**

| Id | Width | Language | Role | State |
|---|---|---|---|---|
| d18 | 360 | AR | Operations | Plan card, default: “Sent as a whole…” with «ضيف مرحلة» |
| d19 | 1366 | AR | Operations | Plan card, item A in two steps (Al Nour: printing + 4 passes; Al Salam: hot foil, holographic + cutting), step 1 back and fine, step 2 waiting to be sent |
| d20 | 360 | AR | Operations | Plan editor: two steps with their pass chips; the error “… isn't in any step. Put it in a step.” |
| d21 | 360 | EN | Operations | Plan editor, the same, saved state (no error) |
| d22 | 360 | AR | Operations | Send panel for step 2: only its file listed as going, the others “Done in step 1” |
| d23 | 360 | AR | the maker | The WhatsApp message for step 2 (“Already on the sheets…”, “What we need from you”) |

**(c) The Review card**

| Id | Width | Language | Role | State |
|---|---|---|---|---|
| d24 | 1366 | AR | Operations | Review card, item A: the reason, the facts line, the finishes block on «التشطيبات فوق التصميم» and «الكل», 5 rows, 2 accepted warnings |
| d25 | 360 | AR | Operations | The same |
| d26 | 360 | EN | Operations | The same |
| d27 | 360 | AR | Operations | The same on «التشطيبات بس» with one pass's chip on («بصمة فويل هولوجرام» alone) |
| d28 | 360 | AR | Operations | Review card, item B: the black card note, 3 rows, the foils with the swatches and names “Gold”, “White” |
| d29 | 1366 | EN | Management | The same |
| d30 | 360 | AR | Operations | The finishes block loading, and failed with «جرّب تاني» (two halves of one frame) |
| d31 | 360 | AR | Operations | The «المراجعة» list: order #1042's two items, item A with the tag “5 finishes”, item B with “3 finishes” and “Black card · no printing” |

**(d) The price list per finish**

| Id | Width | Language | Role | State |
|---|---|---|---|---|
| d32 | 1366 | AR | Finance | Al Nour's page, «قايمة أسعارها» open: today's table and under it «أسعار التشطيبات», the group “Letterhead Paper · 5,000 sheets” open with its lines, two with extra days |
| d33 | 360 | AR | Finance | The same (rows as cards, the other groups closed with their counts) |
| d34 | 1366 | EN | Management | The same |
| d35 | 360 | AR | Finance | The form «سعر تشطيب جديد»: hot foil with the colour list open (six colours, “Any colour” first) |
| d36 | 360 | AR | Finance | The form with its errors: no finish chosen, a wrong price, the line already exists |
| d37 | 360 | EN | Finance | Empty: “No finish prices yet…” on Al Salam's page |
| d38 | 360 | AR | Management | The product's makers form («بتعمل إيه للمنتج ده») for letterheads with the four finish ticks |

**(e) «الحسابات»**

| Id | Width | Language | Role | State |
|---|---|---|---|---|
| d39 | 1366 | AR | Finance | Item A's cost box: the item's line, the parts line with « + تشطيبات», the fold open with 5 pass lines and their source tags |
| d40 | 360 | AR | Finance | The same |
| d41 | 1366 | EN | Finance | The same |
| d42 | 360 | AR | Finance | Item A not sent yet: lines “from their price list (not sent yet)”, one «من غير سعر: حدده» |
| d43 | 360 | AR | Management | Item B's cost box: the black card as the blank part, «تقطيع وتطبيق», 3 pass lines, and a remade trip «اتعادت: مش محسوبة تاني» |
| d44 | 1366 | AR | Finance | Al Nour's jobs: item A's row open into its lines with the total; a second row remade at our cost «اتعادت» |

**(f) The warehouse**

| Id | Width | Language | Role | State |
|---|---|---|---|---|
| d45 | 360 | AR | Warehouse | «الأصناف», chip «خامات سادة»: «كارت أسود للفولدرات» with its count and «قرب يخلص»; no prices |
| d46 | 1366 | AR | Finance | The item's page: count, held for order #1042, warning level, supply mode, the linked product line, the foil line, suppliers' prices |
| d47 | 360 | EN | Warehouse | The item's page as the storekeeper sees it (no prices, the mode locked) |
| d48 | 360 | AR | Management | The item with the mode «المطبعة/الورشة بتوفّرهم»: nothing on the shelf, nothing held |

**(g) The check when it comes back**

| Id | Width | Language | Role | State |
|---|---|---|---|---|
| d49 | 360 | AR | Operations | Job card, item A back from the maker: «افحص قبل «سليمة ✓»», 9 lines with the small pictures, the two buttons |
| d50 | 1366 | EN | Operations | The same |
| d51 | 360 | AR | Operations | Item B back: the count, 3 pass lines, the edges and fold lines, the black card line, the packing line |
| d52 | 360 | AR | Management | The problem form: «المشكلة في إيه؟» chips (two on), the reason, «على حساب مين؟» with «علينا إحنا» |
| d53 | 360 | AR | Operations | The problem form in a plan, step 2: «إيه اللي هيتعاد؟» with “From the first step” chosen; no «علينا إحنا»; the error “Choose where the problem is.” |
| d54 | 360 | EN | Operations | The same form without the error |

**54 frames**: 40 at 360 and 14 at 1366; 40 Arabic and 14 English.

## 14. Questions for Management

Checked first: `CLAUDE.md`, `docs/finishes/plan.md` (#339), the owner's answers on #306. None of these is answered
there, and none repeats the customer's-side spec's eleven questions (its question 9, lamination set with a finish
on folders, is what our “lamination” line in the order of work follows). Not asked, because already decided: which products, which finishes and colours, the 1,000 minimum, no team
placing, prices per finish and per foil colour per pack, no days unless a quote says so, the black card as a
blank from us or from the printer as the product says, the foil being the printer's, the maker paying for its
mistake by default, each step coming back to us before the next.

1. **(M1) May a finish be done at a different workshop than the printing?** One printer for everything stays the
   default; when a finish is done elsewhere the team adds a step in «خطة الشغل», and the sheets come back to us
   between the two, as every step does today. Yes / No.
   **Recommendation: yes.** Not every printer has hot foil or raised foil; without it such an order could not be
   made at all.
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
