# Build file for the main chat: finishes on letterheads and folders, the dashboard side (#340), file 2 of 2

**For the main chat (account 1).** Written by the UI/UX account, 6 Dec 2026. Task `2026-12-05-finishes-letterheads-folders`, branch `uiux/design-work`, folder `docs/uiux/work/2026-12-05-finishes-letterheads-folders/`. Pictures are under `img/` in that folder. This is file 2 of 2 (parts d to g). File 1 has parts a to c and the words for them. Each stands on its own. The customer's side (editor, preview, cart, proof) has its own build file; this one is the dashboard only. Nobody on the UI/UX account edits `src/` or `public/`.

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

### (d) The price list per finish at «المطابع والورش» (answer 33)

**Build**
1. **The maker's price list** (what a maker charges us; Finance types it from its quote): inside «قايمة أسعارها», under today's table, a second table «أسعار التشطيبات» with its button «سعر تشطيب جديد». Groups are chips (one on at a time), one chip per product and pack that has prices; inside a group four cells: finish (with its mark; the first cell opens the line), foil colour («أي لون» or a colour name; empty for the two glosses), price for the whole pack, extra working days (only when the quote adds days). Lines sort in the order of work, a foil's colours in the order of `names.md`. A line for one colour wins over the "any colour" line. Each pass is priced on its own: gold and silver raised foil take two lines' prices even from one "any colour" line.
2. **The form** is the money screens' own dialog (`dialog.fin-dlg`, not `dialog.ask-form`): product and pack, finish, foil colour (shown only for raised and hot foil; white only under hot foil; first choice "Any colour (same price)"), price for the whole pack, extra working days (optional). One error at a time above the buttons, focus moved to the field. Buttons are today's «احفظ السعر» and «شيل السعر ده». The colour list is the phone's own `select` (names only).
3. **A finish with no price** goes on the maker's account at 0 until set (today's rule).
4. **Selling prices (answer 33):** the finishes' selling prices, and days only if a quote adds any (one number per finish; until a quote says otherwise there are none), are written in by you from the printer's quote for now. **No dashboard screen for changing them is built now**: it comes later as its own picture (`[DESIGN]`). The packs from 1,000 up on both products must exist for the price form's pack list.
5. A maker's own extra days live here and show only as a hint under the agreed day in the send panel; they never change a date.

**States**

| State | Table | Form |
|---|---|---|
| Empty | "No finish prices yet. Add what they charge for each finish they do." + the button; no chips | opens empty |
| Loading / partly | today's card loading; this table's place keeps its height | |
| Error on load | today's `fin.loadFailed` | |
| Error in the form | | one sentence at a time (product, finish, pack, price, days); a line that exists: `fin.fp.e.dup`; the server's `badPrices` for the rest |
| Success | toast `fin.hp.saved`; the new line in place and its group's chip chosen | closes |
| Maker not ticked for any finish | the table shows, with "They aren't set to do any finish yet."; the link «حدد بيعملوا إيه» shows only to a role with `houses.edit` | |
| Offline | network message | network message in the form; what she typed stays |
| Biggest case | a maker doing everything: 5 chips in one scrolling line (the chosen one in view), up to 13 lines in a group; at 360 the rows are today's phone cards, about 62 px each | six fields; the dialog scrolls inside itself |

**Rights.** `payables` (Finance, Management) for the price list; without it the card is not shown. Operations sees no prices. The makers' ticks per product need `houses.edit` (Management; Finance has no such right and sees the line with no link).

**Pictures:** `d33-ar-360.png` (the list; not re-shot after the fix round: its chips are cut at the screen's edge, qa-final row 12; build the sliver as file 1 says), `d35-ar-360.png` (the form), `d38-ar-360.png` (the makers' ticks). d32, d34, d36 and d37 are older.


### (e) «الحسابات»: cost lines per finish (answer 31)

**Build**
1. **Order's cost box:** one line per item and one real-cost box per item, as today. In the parts line one more part « + تشطيبات {v}» (the sum of the passes). Right under the item's line a closed fold «تكلفة التشطيبات (٥)» with **one read-only line per pass** (no numbers: a cost list is not the order of work): mark, full name, the maker, where the amount came from as plain text (sent: "what the printer or workshop charged"; not sent: "from their price list (not sent yet)"; no maker yet: one line "No printer or workshop yet…"), and the amount at the end. States are today's tags: «من غير سعر: حدده», «اتعادت: مش محسوبة تاني», «اتعادت» ("Remade at our cost: {amount}"). A tag is a state, never the button: the way to a missing price is a separate link «حدد سعره» that opens the maker's job. The note under the lines reads `acc.src.house` with finishes in the same charge: «الطباعة والتشطيبات باللي المطبعة أو الورشة حاسبتنا عليه» (without finishes, today's words). On a black folder the printing part reads «تقطيع وتطبيق {v}» and the blank part is the black card at what it cost.
2. **The maker's account:** still one charge per trip (one row, one total, one entry in the books). The row gains a small line: what the job was ("printing + 5 finishes"; a black folder "3 finishes"). The lines per pass live in the job's dialog the row already opens: printing, then one line per pass with the mark and full name, one amount field a line, the total in the live line. The dialog has a fixed foot with «الإجمالي» and the two buttons; the lines scroll above it. Whether you store one charge with lines (recommended: fewer rows, one total to match the maker's bill) or one charge per pass is yours. Finance's change waits for Management's approval, as today.
3. **Accounts:** no new account. Sent job: Dr 1320 / Cr 2150; shipping: Dr 5200 (5500 for a gift) / Cr 1320; extra on the bill: Dr 5200 / Cr 2150; black card: a blank, stock 1310, used 5100; foil: none of ours; spoiled work that is ours: 5400. You confirm.
4. **A remake, at the maker's cost (default):** the second trip is written at amount 0 with «اتعادت: مش محسوبة تاني»; every pass line of it shows 0. If a blank of ours was spoiled (the black card), it goes on the maker's account (`house.paysHouse`); where none is in it (item A: the paper is the printer's) the sentence is `house.paysHouseNoBlank`. **At our cost** (Management only): charged as a new trip, tag «اتعادت», what was spoiled goes to waste (5400). One pass wrong on sheets otherwise fine (the wrong foil colour) remakes the whole item: one remake, one "who pays".
5. **Answer 31, a spoiled sheet's reprint is charged to the workshop that spoiled it:** when a later step spoils sheets an earlier maker printed and the remake starts "from the first step", the first maker is paid for both runs, and the cost of that second run is taken off what we owe the workshop that spoiled the sheets. That follows the rule that a printer's or workshop's mistake is charged to it. Management may still choose «علينا إحنا». How the deduction is booked (no new account is recommended) is yours to settle.

**States**

| State | Order's cost box | Maker's job (row and dialog) |
|---|---|---|
| No finish | today's line, no fold | today's |
| Partly loaded | the item's line first; the fold's count appears with the lines | |
| Not sent yet | lines from the price list of the maker picked in the plan, each "from their price list (not sent yet)"; no maker: one line | no row yet |
| No price | the tag «من غير سعر: حدده» and the link «حدد سعره» | the row's tag; in the dialog that line's field is empty with the tag; the total counts it as 0 |
| Success | lines from the charge; « + تشطيبات» equals their sum | saved: today's toast; Finance waits for approval |
| Error | today's `fin.loadFailed`; the real cost: `badAmount` | in the dialog: `badAmount`, `jobChargeGone` |
| Remake | the remade trip's lines under the first's, with their tag | the second row with its tag |
| Offline | network message | network message; what she typed stays |
| Biggest case | item A in two steps and one remake: 5 pass lines + 5 remade lines in the closed fold; at 360 each line is two lines | the dialog with 6 lines and 6 fields, scrolling inside itself; the total always in view |

**Rights.** `costs.edit`, `orders.amounts`, `payables` (Finance, Management). Operations and Warehouse see no amounts; without the right the box is not shown.

**Pictures:** `d40-ar-360.png` (item A's cost fold, sent, all five priced: 4,500 + 11,700 = 16,200), `d57-ar-360.png` (the job dialog). Item A not sent yet (a missing price) and item B's cost box with a remake (d42, d43) are older: build them from the words above.


### (f) The warehouse: the black folder card (answer 30)

**Build**
1. **The black folder card is a blank («خامة سادة»)**, an item of its own: «كارت أسود للفولدرات». Never counted with the white folder card, never under a plain «خامات». Under «المخزن» → «الأصناف» → the chip «خامات سادة»; three chips stay: blanks, production supplies, packaging.
2. **Unit is the card** («كارت»): one count, one warning level, one place on the shelf; not a line per pack.
3. **Who brings it** is today's supply mode: on the shelf («بنخزّنهم»), bought per order («بيتشتروا مع الطلب»), or the printer or workshop brings it («المطبعة/الورشة بتوفّرهم»); with the maker's mode nothing is held and the card is inside the maker's price, never in our stock.
4. **Held and short counts:** a card count never reads negative. With 1,000 cards needed and 400 on the shelf: held 400 (what the shelf can hold), available 0, and one line «ناقص ٦٠٠ للطلبات المدفوعة». The send panel's blanks block shows «كارت أسود للفولدرات ناقص ٦٠٠ في المخزن الرئيسي»; sending does not wait (today's rule). One hand-over slip to the maker, no prices; the Warehouse counts what the maker gives back, as today.
5. **One line on the item's page** says foil is the printer's or workshop's and is not kept or counted here, so nobody adds foil as stock. Foil is never an item and never on a hand-over slip. Whoever sells us the black card is a «مورد»; the suppliers' prices stay in «عدّل» as today, not on the item's page.
6. The send panel's blanks block says «قطعة» (today's `wh.ws.pc`); do not change it. «كارت» stays on the item's own page and in the message.

**States**

| State | List | Item's page | Send panel's blanks block |
|---|---|---|---|
| Empty | today's `wh.items.none` | | "nothing" when the maker brings the card |
| Success | row: name, kind «خامة سادة», count in cards, mode line | count, held for orders, warning level, mode, the linked product line, the foil line | the card × number needed, on the shelf, reserved |
| Running low | today's «قرب يخلص» tag and chip | the same | |
| Not enough | | held 400, available 0, «ناقص ٦٠٠ للطلبات المدفوعة» | «ناقص {n}» and "sending doesn't wait" |
| Recipe not linked | today's «طلباته لسه مش بتحجز منه» | today's | "nothing" |
| Error | today's load error | today's form errors | the "sent, slip not made" line |
| Offline | network message | network message | network message; nothing sent |

**Rights.** Finance and Management add the item, set its supply mode and the suppliers' prices. Warehouse counts and hands over, with no prices, no "new item", the mode locked. Operations sees the blanks block, without prices.

**Pictures:** `d58-ar-360.png` (the item's page on a phone: held 400, available 0), The supply mode «المطبعة/الورشة بتوفّرهم» has no picture (d48 was never drawn): build it from the words. d45, d46, d47 are older.


### (g) The check when it comes back

**Build**
1. **The check is a card, first in the job card's body**, titled «افحص قبل «سليمة ✓»». It replaces today's gloss lines in the panel's head, which does not scroll (retire `house.glossCheck` and `house.glossSheets`). The head keeps the pill «رجع من المطبعة/الورشة: محتاج فحص»; the two buttons («سليمة ✓» twice as wide, «فيه مشكلة: يتعاد») stay in the foot, always in view.
2. Lines, in order: the count; printing (not on a black folder); **one row per pass** in the order of work: the small mask picture (`.pass-thumb`, opens `.na-zoom`) so she compares the piece in her hand with the shape; the pass is the row's title; under it what to look at, without the pass's name again, and for a foil the colour in words; plain lines for all: no finish on the cut edges and the pieces not stuck together, and on a folder no cracks on the fold; on a black folder: the card is real black all through (look at the cut edge) with no ink; the packing line (a sheet between the pieces) when a finish covers more than its warning number or the piece folds.
3. **Plain lines and rows, no ticks:** one button, «سليمة ✓», says all of it is fine.
4. **A plan step's check:** the step's buttons are in its box in «خطة الشغل» (`plan.ok`, `plan.redo`), as today. The card is still first in the body, one for each job that is back, its heading naming the step and the maker, listing only what that step did plus the count (edges and packing belong to the last step's card). Its last line is a link «روح لزراير المرحلة ١» that scrolls to the step's box and puts focus on its «سليمة ✓». The pill stays in the step's box.
5. **«فيه مشكلة: يتعاد»** (and a step's «فيها مشكلة») opens #337's dialog with the two fields of part b in file 1 (the `checks` field: where the problem is, several can be on; in a plan «إيه اللي هيتعاد؟»: this step only, or from the first step). It keeps to the screen with its two buttons at the foot. On the returned job, the plan card's "sent as a whole" line is not shown; the «خطة الشغل» heading stays.
6. The ±0.2 mm and the 30% are today's raised-gloss values; the other finishes' limits come from the printer's test. Until then the lines say "in its place" with no number.

**States**

| State | The check card |
|---|---|
| No finish | no card: today's lines only |
| Sent, not back | no card; today's sent line and «استلمناها» |
| Back, to check | the pill in the head; the card; the two buttons in the foot |
| Back, a plan step | the card with the step's heading and the link; the buttons in the step's box |
| Loading / partly | lines and rows at once; the pictures after, their places kept at 52 × 52 |
| Pictures failed | the rows stay; the picture's place stays empty; no error line |
| Success | «سليمة ✓»: today's toast; the card goes; in a plan the next step's send opens |
| Problem form, nothing chosen | "Choose where the problem is." in the dialog's message place |
| Server errors | today's `jobMoved`, `ownerOnly`, `planBefore` |
| Offline | network toast; her choices in the form stay |
| Biggest case | item A: count, printing, 5 pass rows, edges line, packing line; each row's sentence two lines at 360; the card scrolls with the body, the buttons stay in the foot |
| Black folder | count, 3 pass rows, edges and fold lines, the black card line, the packing line |

**Rights.** `production` (Operations, Management). Without it the card shows, no buttons. «علينا إحنا» Management only.

**Pictures:** `d49-ar-360.png` (item A back), `d51-ar-360.png` (item B back), `d52-ar-360.png` (problem form), The same form in a plan's step 2 («إيه اللي هيتعاد؟») has no picture (d53 was never drawn): build it from part b of file 1 and the words. d60 and the English twins are older.

## 4. The words

Copied from the spec's tables as they stand on 6 Dec 2026 (`ux-spec-dashboard.md` 4.5, 5.6, 6.3, 7.3, 8.6, 9.5, 10.3). Pass and finish names (`finish.*`, `pass.*`, `finish.withColour`), `finish.words`, `finish.count.*`, `finish.side.*`, `finish.view.*`, `gloss.view.art`, `pf.finish*`, `pf.blackPhotos`, `paper.blackcard`, `paper.blackcard.help` and the colour names are the customer's side's; use them as these files give them: names, colours, finish.count.*, finish.side.*, finish.view.*, gloss.view.art in handoff-editor-1.md and handoff-editor-2.md (part 14); the pf.* ids in handoff-main-customer.md (part 6); paper.blackcard.help in the first table of handoff-main-dashboard-1.md. Keys the spec lists as reused (today's) are not repeated.

### Price list (7.3)

| Key | English | Arabic |
|---|---|---|
| `fin.fp.title` | Finish prices | أسعار التشطيبات |
| `fin.fp.new` | New finish price | سعر تشطيب جديد |
| `fin.fp.note` | One price for each finish and each foil colour, for the whole pack. A finish with no price here goes on their account at 0 until you set it. | سعر لكل تشطيب ولكل لون فويل، للكمية كلها. تشطيب من غير سعر هنا بينزل على حسابها بصفر لحد ما تحدده. |
| `fin.fp.none` | No finish prices yet. Add what they charge for each finish they do. | لسه مفيش أسعار تشطيبات. ضيف سعر كل تشطيب بيعملوه. |
| `fin.fp.noKinds` | They aren't set to do any finish yet. | لسه مش متحدد إنهم بيعملوا أي تشطيب. |
| `fin.fp.setKinds` | Set what they do | حدد بيعملوا إيه |
| `fin.fp.groups.aria` | Product and pack | المنتج والكمية |
| `fin.fp.group` | {product} · {pack} | {product}، {pack} |
| `fin.fp.c.finish` | Finish | التشطيب |
| `fin.fp.c.price` | Price for the pack | السعر للكمية كلها |
| `fin.fp.c.days` | Extra working days | أيام شغل زيادة |
| `fin.fp.anyColourShort` | Any colour | أي لون |
| `fin.fp.pack` | Pack | الكمية |
| `fin.fp.finish` | Finish | التشطيب |
| `fin.fp.anyColour` | Any colour (same price) | أي لون (نفس السعر) |
| `fin.fp.price` | Price for the whole pack | السعر للكمية كلها |
| `fin.fp.days` | Extra working days (optional) | أيام شغل زيادة (اختياري) |
| `fin.fp.days.help` | Only if their quote adds days for this finish. It shows when you send them a job. | بس لو عرض السعر بتاعهم بيزوّد أيام للتشطيب ده. بتظهر وإنت بتبعتلهم شغل. |
| `fin.fp.e.finish` | Choose the finish. | اختار التشطيب. |
| `fin.fp.e.pack` | Choose the pack. | اختار الكمية. |
| `fin.fp.e.price` | The price: a number like 1500 or 1500.50. | السعر: رقم زي ١٥٠٠ أو ١٥٠٠٫٥٠. |
| `fin.fp.e.days` | Days: a whole number, or leave it empty. | الأيام: رقم صحيح، أو سيبه فاضي. |
| `fin.fp.e.dup` | They already have a price for this finish and pack: change that line instead. | ليها سعر للتشطيب ده بالكمية دي خلاص: عدّل السطر بتاعه. |

### «الحسابات» (8.6)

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

### Warehouse (9.5)

| Key | English | Arabic |
|---|---|---|
| `wh.blackcard.name` | Black folder card | كارت أسود للفولدرات |
| `wh.blackcard.for` | For “{product}” on black card only | لـ «{product}» على كارت أسود بس |
| `wh.blackcard.foil` | The foil is the printer's or workshop's: it isn't kept or counted here. | الفويل بتاع المطبعة/الورشة: مش بيتخزّن ولا بيتعدّ هنا. |
| `wh.unit.card.one` | 1 card | كارت واحد |
| `wh.unit.card.two` | 2 cards | كارتين |
| `wh.unit.card.few` | {n} cards | {n} كروت |
| `wh.unit.card.many` | {n} cards | {n} كارت |
| `wh.items.short` | Short {n} for the paid orders | ناقص {n} للطلبات المدفوعة |

### The check when it comes back (10.3)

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

`{colour}` is the colour's name in lower case in English ("gold"), as in Arabic («ذهبي»).


## 5. Open points and known limits

**Decisions that are yours** (from the spec's 12.1; not design):
3. A black folder has no print file: the send must not refuse it for that. It needs its own price line for making it (cutting, folding, gluing, no printing): today's price line is by product, size and method, not by paper.
5. The selling prices and days per finish (answer 33): the printer's quote numbers are not in this file. You need them from Management or Finance before the finishes can show a price.

**Known limits of the pictures (qa-final.md, rulings 28, 31, 32):**
- **Row 14:** the maker's name and note are said once above the cost lines, not under each (d40, re-shot). The order value in some pictures (23,075 against an item at 23,000) carries amounts the sample does not explain; use real data.
- **d58 (ruling 28 b):** it does not write "400 of 1,000"; the page says held 400 and «ناقص ٦٠٠ للطلبات المدفوعة», which is the same in words. Build it as part f says.
- **Older pictures (ruling 28 c):** the English twins and the money frames d39 to d46 were not re-shot; their changes are in the words above. Where a picture and the words differ, the words win. d44's dialog has no fixed foot (the words have one).
- **Not checked:** focus order, visible focus, accessible names and Escape in a real browser; 390 and 412 px; a phone set to dark; English at 1366 other than d09. The built screens are tested on real phones before they go live.

## 6. Not in this file

- **The «editor» chat and the customer's build file:** the editor's finishes layer, the preview, the mask shapes themselves, the proof, the cart, the order page, the customer's checks and their sentences (`pf.*`), the names (`names.md`), and the editor fault Management asked to report (the DPI badge covering the size label: #361), the «حافة» tag (#306's switched-off code) and the page shrinking to 36 × 51 px on a 360 × 640 phone with the finish row open (a build note, not reported). This file only reads what they produce (the mask pages, the pass list, the coverage, the customer's proof).
- **The Warehouse chat decides** (spec 12.2): the black card as one line counted in cards instead of a line per pack (today a blank linked to a product becomes a line per size and colour); the folders' recipe taking it only when the paper is black, as many cards per folder as the maker's sheet size says; whether the white folder card becomes a blank of its own; what the maker gives back of our cards. Its kind (a blank) is Management's answer 30; the rest is theirs.
- **Not built:** the screen to change finish selling prices (answer 33: its own picture later); a second step kind for cutting; anything about printing in house.
