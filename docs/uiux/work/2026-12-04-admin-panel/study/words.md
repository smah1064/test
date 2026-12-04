# The dashboard's words: one name for one thing (audit WD)

Task 2026-12-04-admin-panel, area WD. UX designer, 4 Dec 2026 (Cairo). Read with `brief.md`; decisions from
`study/decisions-digest.md` (12:50 Cairo); the words he approved this morning from
`../2026-12-04-owner-questions/ux.md` (cards 10, 4, 2: live as #256, #259, #257).

How this was done: the dictionary was loaded exactly as `public/admin.html` loads it (its 40 `i18n*.js` files, in
order, in a Node sandbox), each key traced to its file and line, and each key marked as used by the dashboard when
`admin.html` or one of the 46 `admin*.js` files it loads names it (literally, or through a `'prefix.' +` pattern).
Words were counted by scripts (`/tmp/claude-0/s/648517087483/scratchpad/admin/words/`: `extract.js`, `vocab.js`,
`q.js`, `pair.js`, `labels.js`, `gl.js`, `src.js`), not by eye. Then one walk script signed in as Management
(`mona`) on a 360 × 780 phone, Arabic and then English, and tapped through every menu screen and every inner part
(the nine of «المخزن», the four daily parts and eight books tabs of «الحسابات», the seven of «التسويق») and three
order panels, with real taps (`walk.js`; log `raw/walk-mona-ar.log`, `raw/walk-mona-en.log`). The walk saved each
screen's controls with their measured line count, every Latin word left on an Arabic screen (and Arabic on an English
one), every Western digit on an Arabic screen, and anything that looks like an id.

Counts below are **keys** (one key = one text with its two languages), unless a line says otherwise.

## 1. The counts; the commit

- Code studied: branch `uiux/design-work` at `1ac0803` (4 Dec, 13:03 Cairo). `public/` and `src/` are identical to the
  live commit `13c7d58` named in the brief (`git diff 13c7d58 1ac0803 -- public src` is empty), so #251, #254, #256 to
  #260 and #261 are in.
- Dictionary files the dashboard loads: **40** (`public/admin.html:560-599`): `i18n.js` (shared with the shop), 36
  `i18n-admin-*.js`, `i18n-review.js`, `i18n-marketing.js`, `i18n-gifts.js`.
- Keys loaded on `/admin`: **9,007**. Keys that are the dashboard's: **7,344** = 6,340 in the dashboard's own files +
  1,004 shared keys of `i18n.js` and `i18n-review.js` that the dashboard's code calls (787 by name, 217 through a
  prefix). About **188,600 Arabic characters**.
- Biggest files: `i18n.js` 842 dashboard keys, `i18n-admin-finance.js` 840, `i18n-admin-books.js` 785,
  `i18n-admin-marketing.js` 448, `i18n-admin-products.js` 424, `i18n-admin-warehouse-items.js` 347. The warehouse's
  13 files hold 1,695 keys together; the money screens (finance, books, accounts) 1,790.
- 342 keys in the dashboard's own files are never named by its code (left over or reached in ways the scan cannot
  see); they are counted but not judged.
- Texts written straight into the code instead of a key: **17** Arabic literals in `admin*.js` worth the name (the
  other 218 Arabic literals are commas, «و», regular expressions and digit tables), and 3 lines of `admin.html` (the
  logo). Two of the 17 are shown to people: `admin-books.js:493` «ابدأ من جديد» and `admin-roles.js:356` «نعم»
  (both have an English twin in the same line). Server messages that reach the dashboard: 4,210 Arabic literals in
  `src/` (54 files); scanned for the owner's rules only (section 3).
- The walk: **58 screens and parts** in Arabic and **58** in English (Management sees 24 of the 25 menu entries; the
  older «المخزون» is hidden for whoever sees «المخزن», as he decided, W-19). 628 distinct control texts in Arabic,
  of which **452** are button, tab and chip labels (the rest are whole rows and cards that are tappable).

## 2. The glossary

One line per thing the dashboard speaks of. "Keep" is the word to use everywhere from now on. Order of authority:
the owner's rule (CLAUDE.md, `docs/uiux/README.md`), then a table or screen he approved (digest), then the most used.
"Others in use" are the words that should go, with how many keys use them today and an example.

| Thing | Arabic to keep | English to keep | Other words in use (keys) | Why this one |
|---|---|---|---|---|
| An order | «الطلب» / «طلبات» | order | «الأوردر» 1 (`process.blank`, `i18n.js:2099`) | Most used (435 / 386). |
| A request for approval (not an order) | «طلب موافقة» / «طلباتي للموافقة» | request / my requests | «الطلب» alone 39 keys (`cp.withdrawAsk` `i18n.js:1564`, `ap.confirmCancel` `i18n-admin-roles.js:98`); «طلباتي» (`ap.mine`), «شوف طلباتي» (`pm.wait.mine`) | Menu name «طلباتي للموافقة» (`sh.myRequests`, approved menu, #67). «الطلب اتلغى» is today both "order cancelled" (`ord.done.cancel`) and "request cancelled" (`ap.cancelled`). |
| One piece of an order | «قطعة» / «القطع» | piece | «منتج» for a piece 6+ (`film.mark` `i18n.js:2281`, the film list «منتج ١ من ٣» `admin.js` film rows); English “item” for a piece 31 (`admin.now.waitItem`, `q.what.waitItem`) | Most used (212 / 197); the process maps and the approved groups («رجعت ومستنية الفحص») speak of pieces. English “item” is taken by stock items (106 keys). |
| A job (a piece or part sent to a printer or workshop) | «شغلانة» / «الشغل» (the jobs together) | job | «طلب» for a job 7 (`rv.statusHelp.review` `i18n-review.js:30`); English “work” 41 | Most used (73 / 136); approved rows of #251. |
| A design | «التصميم» | design | “artwork” 16 (English only; `pf.*`) | Most used (137 / 132). «البروفة» / “proof” is a different thing (the picture sent to the customer) and stays. |
| A printer or workshop (any one) | «مطبعة أو ورشة»; this one: «المطبعة/الورشة»; all: «المطابع والورش» | a printer or workshop; the printer or workshop; printers & workshops | «مطبعة» alone where workshops are meant 5 (section 3); «المكان» for the printer or workshop 2 (`q.help.printing` `i18n.js:1799`, `film.houseNone` `i18n.js:2274`); English “house” 1 (`fin.j.away` `i18n-admin-finance.js:169`); four spellings of the pair (`fin.kind.house` «مطبعة/ورشة», `wh.items.cellHs` «المطبعة/الورشة», `hj.d.house` «المطبعة أو الورشة», `wh.rep.col.house` «المطبعة / الورشة») | Owner's rule, 30 Nov (CLAUDE.md). Spelling: «المطبعة/الورشة» with no spaces is the one #261 and card 10 used (about 60 texts). |
| A supplier | «المورد» / «الموردين» | supplier | “seller” 2 | Owner's rule, 30 Nov. Clean: no «مورد» for a printer or workshop is left (section 3). |
| A blank | «خامة سادة» / «الخامات السادة» | blank | «منتج سادة» 1 (`process.blank` `i18n.js:2099`); «القطعة السادة» as a field name in the approvals card (`src/app.js:8123`); «الخامة» for a mug's material (`src/app.js:8391`, a third meaning) | Owner's rule, 3 Dec. |
| A production supply | «مستلزمات إنتاج» | production supplies | «مستلزمات» alone 2 shown alone (`wh.note.bulk` «مستلزمات وتغليف» `i18n-admin-warehouse.js:83`, `wh.out.mode.back` «رجوع مستلزمات» `i18n-admin-warehouse-out.js:76`); English “supplies” alone 28 | Owner's rule, 3 Dec. |
| Packaging (the stock kind) | «تغليف» | packaging | «التغليف» also names the step of packing an order (`q.help.back` «السليمة تروح للتغليف» `i18n.js:1801`; 33 keys say «تغليف», both meanings) | Owner's rule, 3 Dec, for the kind. The step already has its own approved word, «التعبئة» («قائمة التعبئة», #42). |
| A returned made piece | «منتج جاهز (مرتجع)», plural «منتجات جاهزة (مرتجعة)» | ready-made (returned) | — | Owner's rule, 3 Dec ("Main chat's 4 kinds", #202 C19). |
| A stock item (any of the kinds) | «صنف» / «أصناف» | stock item | English “item” alone 106 (`fin.b.c.text`, `acc.oc.stock`); “SKU” 1 | Writing guide; most used. English “item” alone is also used for an order's piece (31) and a product (11). |
| Our stock (the goods) | «المخزون» | stock | — | Most used (62). «المخزن» is the screen and the role. |
| One of our stock places | «مكان» / «أماكن» | place | «مكان» also names a money place (the cash box, the bank: `fin.tr.arrives`, `acc.paidFromShort`) and a printer or workshop (2, above) | Approved («⚙️ الأماكن», «مكان التسليم», W-82, #261). |
| A shelf | «رف» | shelf | — | Approved (#42). |
| A customer | «العميل» / «العملاء» | customer | — (no «الزبون» anywhere) | Owner's rule, 28 Nov. |
| A team member | «حد من الفريق» | team member | «موظف» 13 (a payroll employee, a different thing: keep it there); «المستخدم» 12; English “staff” 5 (`pm.login.staffLink`), “employee” 8 | Menu «الفريق والصلاحيات» (approved). «موظف» / “employee” stays for payroll only (glossary, D-45). |
| A role | «الدور» | role | — | Approved role cards (#67). |
| A permission (one box on a role card) | «صلاحية» | permission | «علامة» 17 / “tick” 56 (`wh.ticks.loading` reads «بيحمّل الصلاحيات…» / “Loading the ticks…”); menu English “Team and roles” (`sh.staff`) vs “Staff & roles” (`staff.tab`) | Menu «الفريق والصلاحيات» (approved). “tick” is the name of the box, not of what it allows. |
| Management | «الإدارة» | Management | English “admin” 5 (`login.title` “Admin sign-in”, `staff.waText` “the ebda3 admin”) | Owner's rule, 28 Nov. Clean in Arabic. |
| A payment | «الدفع» / «دفعة» | payment | — | Most used. |
| The transfer screenshot | «صورة التحويل» | transfer screenshot | «سكرين» 1 | Most used. |
| A money receipt (numbered «س-» / «ص-») | «إيصال» | receipt | «إيصال» is also the paper that goes with goods to a printer or workshop, 51 keys (English “slip”: `wh.todo.toHand.*`, `wh.sd.tick`) | Books glossary (approved accounting answers, #142). Goods papers already have «إذن» in 55 keys («إذن استلام», «إذن تحويل», «إذن مخزن»). |
| What a seller or a printer or workshop charges us | «فاتورة» | bill | English “invoice” 37 (`fin.l.extra` “Extra charge on invoice”), the same word as the customer's invoice (`ship.invoice`) | Most used (115). “Invoice” only for the one we send the customer. |
| A running cost | «مصروف» / «المصروفات» | expense | «مصاريف» 6 (`fin.l.extra` «مصاريف زيادة على فاتورة»; `bk.*`) | Approved part «المصروفات». |
| The cash box / a sub-box | «الخزنة» / «صندوق» | cash box / box | — (two things, kept apart) | Books glossary. |
| Profit | «الربح» | profit | «المكسب» 29 (`st.col.profit` `i18n-admin-stats.js:85` while `acc.col.profit` `i18n.js:1658` says «الربح»; `role.marketing.*`) | Most used in the money screens (34). The books glossary uses both («مجمل الربح», «صافي المكسب»): one should go. |
| Approval | «موافقة» (for a request); «اعتمد / اتعتمد» (payroll, a box expense) | approval / approved | — | Approved screens («الموافقات»; books glossary). Kept as two. |
| Design review | «المراجعة» | review | «المراجعة» also for checking a transfer, 11 keys (`dpay.pill.check` «تحويل للمراجعة» / “Transfer to check”) | Approved menu name (#67). |
| The check of a piece back from a printer or workshop | «الفحص» / «افحص» | check | — | Approved group «رجعت ومستنية الفحص» (#240). |
| Gather the order's pieces | «تجميع» | gather | — | Approved group «تجميع وشحن الطلبات» (#42). |
| Pack | «التعبئة» / «عبّي» | pack | «تغليف» for the act (above) | Approved «قائمة التعبئة» (#42). |
| Ship | «اتشحن» / «الشحن» | shipped / shipping | «تم الشحن» 2 (`admin.status.shipped` `i18n.js:1992`, `ship.status.shipped` `i18n-admin-shipping.js:9`) | Writing guide (no «تم»); the list chip already says «اتشحنت» (`of.chip.shipped`). |
| Delivered to the customer | «اتسلّم» / «التوصيل» | delivered / delivery | «تم التسليم» 1 (`ship.status.delivered` `i18n-admin-shipping.js:10`); «تسليم» also means a hand-over to a printer or workshop (55 keys) | Writing guide; «ميعاد التوصيل» is the payment line's word (card 4 row 4). |
| The day the customer should have it | «ميعاد التوصيل» | delivery date | «ميعاد التسليم» (`of.sort.due`), «معاد العميل» 6 (`sh.n.houseAfterCustomer`, `hj.tile.late`), «الاستلام المتوقع» 3 (`ship.eta`, `delivery.by`); English “due date”, “customer's day”, “expected” | Four names for one date on the screens of one job. |
| Hand blanks over to a printer or workshop | «سلّم» / «التسليم» | hand over | «اتسلّم» / “Sent” (`wh.ws.col.sent` `i18n-admin-warehouse-ws.js:93`) | Approved #261 / W-93. |
| A job comes back from a printer or workshop | «استلمناها» | received / back | English “It came back” (`house.cameBack`) vs “We collected it” (`hj.a.collected`) for the same button | Approved step words (#123). |
| A customer's problem | «مشكلة» / «مشاكل العملاء» | problem | «شكوى» 3 and English “complaint(s)” 9 (`st.tile.complaints`, `st.list.complaints` `i18n-admin-stats.js:112-123`) | Approved menu «مشاكل العملاء» (#90). |
| A returned item (goods back) | «مرتجع» | return | «مرتجع» also = a bounced cheque (`bk.cq.t.bounced` `i18n-admin-books.js:493`) and a refund (`acc.refundsOff` «{v} مرتجعات اتخصمت» / “{v} refunded” `i18n.js:1621`) | Books glossary keeps «مرتجع» for a bounced cheque (approved). A refund is money, not goods. |
| A refund | «استرجاع فلوس» | refund | «مرتجعات» (above) | Most used (14). |
| A customer's credit | «الرصيد» (in «المحفظة») | credit (in the wallet) | English “balance” 25 for the same (`cu.creditNow` “balance now”) | Approved buttons «زوّد الرصيد» / «نقّص الرصيد» (#67 J). |
| A coupon | «كوبون» | coupon | «كود خصم» / “discount code” in leads (`cp.lead`) | Approved menu «الكوبونات». |
| Cancel an order | «الغي» / «اتلغى» | cancel | — | Most used. |
| Take back a money record | one word, «الغي» | void / take back | «تلغي» (`fin.bd.ask` bill), «تشيل» (`fin.pd.ask` payment, `fin.mv.ask` move, `fin.cd.ask` count), «شيل التسجيل» (`dpay.unrecord`), «اسحب» (request); English “cancel”, “take back”, “remove” | Books glossary «ملغي» = void. Today the same act has four verbs. |
| Delete | «امسح» | delete | «احذف» 15 (`cp.deleteAsk` `i18n.js:1575`); «شيل» 89 (also remove) | Most used for delete (56). |
| Close a sheet or dialog | «اقفل» | Close | «إغلاق» 3 (`acc.close` `i18n.js:1674`, `ship.close`, `sh.close` `i18n-admin-shell.js:78`) | Most used (21); writing guide (Egyptian, a verb). |
| Save | «احفظ» (a setting); «سجّل» (a fact: a payment, a receipt) | Save / Record | «حفظ» on buttons (`houses.save` `i18n.js:1724`, `ship.save`); «تم الحفظ» (`houses.saved`) | Most used; writing guide. |
| A link | «لينك» | link | «رابط» 26 (`lib.addTitle`, `src/i18n.js` messages) | Most used (43). |
| A list | «قايمة» | list | «قائمة» 51 (the same word, formal spelling; approved «قائمة الشراء», «قائمة التعبئة», «قائمة الدخل») | Approved names use «قائمة»: keep «قائمة» then, and spell the other 35 the same. |
| E-mail | «الإيميل» | email | «البريد الإلكتروني» 3 (`houses.email`, `admin.spec.email` `i18n.js:2008`) | Most used (37). |
| Sublimation | «سبليميشن» | sublimation | «سبلميشن (طباعة حرارية)» (`pm.proc.sublimation` `i18n-admin-products.js:283`), «تسامي (سبليميشن)» (`fin.hp.m.sublimation` `i18n-admin-finance.js:140`), «تسامي» in process notes | Three spellings for one method on three screens. |
| A product group | «القسم» | category | «التصنيف» 2 in «الإحصائيات» (`st.cat`, `st.catAll` `i18n-admin-stats.js:74-75`) | Products and the shop say «القسم» (17). «البند» is an expense category, a different thing. |
| The dashboard | «لوحة التحكم» | dashboard | English “the admin” (above) | Approved (`d18adce`). |
| The website | «الموقع» | the site | English “the shop” 113 (`lib.add` “Add to the shop” / «ضيف للموقع») | Owner's rule for Arabic. English “shop” is fine as English, but the pair should say one thing (see WD-31). |

## 3. What still breaks his rules (after this morning's fixes)

Checked by scripts over the 7,344 dashboard keys and the 4,210 Arabic literals of `src/`. Clean: no «الزبون»,
no «صاحب الموقع», no «المتجر», no «محل» on any dashboard screen; no «مورد» or "supplier" used for a printer or
workshop; no plain «خامات» meaning blanks and supplies together; no cash on delivery offered; no «تم» in the server's
dashboard messages. Card 10's 49 rows and card 4's rows are all live. What is left:

| # | Rule | Where (key, file:line) | Text today | Seen on |
|---|---|---|---|---|
| R1 | «مطبعة» alone where workshops are meant (30 Nov) | `bk.lead.home` (`public/js/i18n-admin-books.js:26`) | «…دفعة لمورد أو مطبعة…» / “a payment to a supplier or a printer” | «الحسابات» › «خلاصة الفلوس» lead |
| R2 | same | `bk.src.supPayment` (`i18n-admin-books.js:153`) | «دفعة لمورد أو مطبعة» / “Payment to a supplier or printer” | the source of each entry in the books |
| R3 | same | `wh.out.readySame` (`i18n-admin-warehouse-out.js:24`) | «استخدمها بدل ما تتبعت للمطبعة: {pcs}» / “…instead of sending it to the printer” | «المخزن» › «صرف», a kept returned piece |
| R4 | same | `wh.dec.r.cost` (`i18n-admin-warehouse-count.js:14`) | «تكلفتها {money} = خامة سادة {blank} + المطبعة {house}» / “+ printer {house}” | the decision on a returned piece |
| R5 | same | `pr.bulkRemove` (`i18n-admin-tools.js:85`) | «شيل مطبعة من كلهم» / “Remove a printer from all” | «المطابع والورش» › who makes each product |
| R6 | same | `houses.mapTitle` (`i18n.js:1734`) | «مين يطبع كل منتج» / “Who prints each product” | «المطابع والورش». **Approved title** (29 Nov picture; digest §7.4 notes the lead under it already says «مين بيعمل»). |
| R6b | same (a workshop "prints") | `tl.h.prints` (`i18n-admin-tools.js:16`), shown by `public/js/admin.js:1449` on every card | «بتطبع ٨ منتجات» / “Prints 8” on the cards of the embroidery and the laser and CNC workshops too | «المطابع والورش», each card. Picture `08`. |
| R7 | «ورشة» alone, a printer or workshop meant | `src/finance.js:463` | «خامات سادة على الورشة» (English “Our blanks charged to them”) | a printer's or workshop's statement line for a gap |
| R8 | plain «خامة» for a stock item (3 Dec) | `src/app.js:11658` (activity summary) | «شال جرد خامة: …» / “Took back a stock count” | «سجل النشاط». Card 10 row 18 fixed the label in `src/roles.js:316` but not this summary. |
| R9 | same | `src/app.js:8129` (field names in «الموافقات») | field `materialId` shown as «الخامة» / “material” | an approval card that changes a stock item |
| R10 | «مستلزمات» without «إنتاج» (3 Dec: never mixed or unclear) | `wh.note.bulk` (`i18n-admin-warehouse.js:83`), `wh.out.mode.back` (`i18n-admin-warehouse-out.js:76`) | «مستلزمات وتغليف»; «رجوع مستلزمات» | «المخزن» › «صرف» |
| R11 | No cash on delivery (1 Dec): "point out any text that still … promises it" | `admin.paidNothing` (`i18n.js:2087`), shown by `public/js/admin.js:973` for every paid order | «{amount}: مفيش تحصيل عند الاستلام» / “{amount}: nothing to collect on delivery” | «التفاصيل والملفات» of a paid order |
| R12 | No printing in house (3 Dec): team texts are neutral («مستني يتبعت», #259) | `wh.out.st.queued` / `wh.out.st.printing` (`i18n-admin-warehouse-out.js:14-15`) | «مدفوع · مستني الطباعة» / “Paid · waiting to print”; «مدفوع · بيتطبع دلوقتي» / “Paid · printing now” | «المخزن» › «صرف», each order's state. Card 4 changed every other "print queue" text to «مستني يتبعت». |
| R13 | same (a made thing called printed) | `rv.statusHelp.review` (`i18n-review.js:30`) | «إبداع لازم يراجع الطلب ده قبل ما يتطبع.» / “The shop needs to check this job before it can be printed.” | review help; also says «الطلب» for a job |
| R14 | «الطلب» not «الأوردر» (house style; not a written rule) | `process.blank` (`i18n.js:2099`) | «…اتغلّف مع الأوردر…» | the job card of a plain piece (POD-1017) |
| R15 | Arabic digits through `POD.num` (writing guide); never mixed | job rows in «الإنتاج» (`admin.js` job row) | «POD-1008، … طلب ١٠٠٨: ٢ من ٨ خلصوا، رف ٢»: the same order number in Western and Arabic digits on one line | «الإنتاج», every job row. Picture `01`. |
| R16 | same | activity summaries `src/acct-routes.js:1120, 1162, 930, 977` | «اعتمد مرتبات 2026-11: …»; «دفع مرتبات 2026-11: ٠ (٠ ج.م.)»; «… ميعاده 2026-11-26» | «سجل النشاط» and Management's morning message |
| R17 | same | typed names of stock items, shown beside Arabic counts | «مج سيراميك سادة · أبيض 325 مل ×١» (12 lines on «المخزن» › «الرئيسية» alone) | «المخزن», every part. Data, typed by people: see WD-38. |

Not counted as breaks: «ملف الورشة كامل (ZIP)», «الكبس خطوة تانية في ورشة», «اختار ورشة الكبس» (a workshop really
is meant; card 10 left them on purpose); «مطبعة DTF» in «فيلم DTF» (a DTF printer is meant); product codes like
«1097-02-02» (approved always as three parts, #136); order numbers «POD-1008» (approved, #77); phone numbers (to be
copied as they are).

## 4. Findings

Pictures are in `shots/words/` (WebP, 360 × 780, scale 1): `01-queue-jobrow.m360.ar`, `02-queue-send-3lines.m360.ar`,
`03-orders-list.m360.ar`, `04-order-delivered-panel.m360.ar`, `05-order-ready-panel.m360.ar`,
`07-warehouse-out-states.m360.ar`, `08-houses-top.m360.ar`, `09-activity-rawdates.m360.ar`,
`10-film-pdf-button.m360.ar`, `11-accounts-tabs.m360.ar`, `12-parties-chips.m360.en`, `13-queue-jobrow.m360.en`
(all `.webp`; there is no `06`). Every proposal below changes words only, unless it says otherwise.

| id | screen / part | kind | what (one line) | evidence | roles | severity | effort | changes what he approved? | proposal |
|---|---|---|---|---|---|---|---|---|---|
| WD-01 | Order panel › the payment box | wording | Every paid order says «الطلب مستني يتبعت» forever: a delivered order (POD-1001, «تم التسليم») and a ready one (POD-1017) both say it is waiting to be sent. | `dpay.paidFrom` (`public/js/i18n.js:2358`); pictures `04` (top: «تم التسليم» beside «الطلب مستني يتبعت»), `05`. Seen twice, on two orders. | Management, Finance, Operations | high | small | Yes: card 4 row 4 (4 Dec, live #259). Before it, the line said a past event («الطلب دخل قائمة الطباعة»); the new words state a present that stops being true. | Say what happened, not where it is: «اتدفع {date}، وميعاد التوصيل بيتحسب من اليوم ده.» / “Paid on {date}: delivery counts from that day.” The order's place is already the state pill. |
| WD-02 | One order or piece, its state, everywhere | standardize | The same state has a different name on each screen: list chips «قيد التنفيذ», «اتشحنت», «اتسلّمت», «اتلغت»; the row pill and the order panel «تم الشحن», «تم التسليم», «اتلغى»; a piece's pill «في الانتظار», «بيتعمل», «خلص»; «الإنتاج» «مستني يتبعت»; «المخزن» «مدفوع · مستني الطباعة»; English “Queued”, “In progress”, “In production”. | `of.chip.*` (`i18n-admin-shipping.js:73-81`), `ship.status.*` (`:7-11`), `admin.status.*` (`i18n.js:1989-1992`), `wh.out.st.*` (`i18n-admin-warehouse-out.js:14-15`); pictures `03` (chip «قيد التنفيذ» vs row pill «تم الشحن»), `04`, `05` (header «قيد التنفيذ» while both pieces «خلص»), `07`, `10` («في الانتظار» on «فيلم DTF»). | all who see orders | high | medium | No (the chips are #67's; the words of each pill were never shown to him one beside the other). | One table of states, the approved group names first: a piece: «مستني يتبعت» → «عند المطابع والورش» → «رجعت ومستنية الفحص» → «سليمة» → «اتشحنت» → «اتسلّمت»; an order: «مستنية الدفع», «في الشغل» (for «قيد التنفيذ»), «جاهزة للشحن», «اتشحنت», «اتسلّمت», «اتلغت». The same word on the chip, the pill and the panel, in both languages. |
| WD-03 | «المطابع والورش», the books, «المخزن», the decision on a returned piece | wording | Nine texts still name only the printer where workshops are meant, or say a workshop "prints": «دفعة لمورد أو مطبعة», «بدل ما تتبعت للمطبعة», «+ المطبعة {house}», «شيل مطبعة من كلهم», «مين يطبع كل منتج», «بتطبع ٨ منتجات» on the laser and embroidery workshops, «خامات سادة على الورشة». | Section 3, R1 to R7; picture `08` («بتطبع ٨ منتجات» on «ورشة الأمل…»; the title is above the fold in the same screen). | Management, Finance, Operations, Catalogue | high | small | One of nine: the title «مين يطبع كل منتج» (the 29 Nov picture; digest §7.4). The other eight: no. | «دفعة لمورد أو مطبعة/ورشة»; «بدل ما تتبعت لمطبعة أو ورشة»; «+ المطبعة/الورشة {house}»; «شيل مطبعة أو ورشة من كلهم»; «مين بيعمل كل منتج» (the lead under it already says so); «بيعمل {n}» / “Makes {n}”; «خامات سادة على المطبعة/الورشة». English the same way. |
| WD-04 | «سجل النشاط»; «الموافقات» (a change to a stock item) | wording | Plain «خامة» is left in two server texts: the activity line «شال جرد خامة: …» and the field name «الخامة» on an approval card. Card 10 fixed the label in `src/roles.js:316` but not the line that is shown. | `src/app.js:11658`; `src/app.js:8129` (`materialId`). | Management (log, approvals), storekeeper | high | small | No (card 10 row 18's own rule, applied to the two places it missed). | «شال جرد صنف: …»; field «الصنف» / “stock item”. |
| WD-05 | «المخزن» › «صرف» › each order's line | wording | The order's state says printing at our place: «مدفوع · مستني الطباعة» / “Paid · waiting to print” and «مدفوع · بيتطبع دلوقتي» / “Paid · printing now”. Card 4 changed every other "print queue" text to «مستني يتبعت» this morning. | `wh.out.st.queued`, `wh.out.st.printing` (`i18n-admin-warehouse-out.js:14-15`, used at `public/js/admin-warehouse-out.js:247`); picture `07` (line «1001-03-03 · مدفوع · مستني الطباعة»). | storekeeper, Management | high | small | No (applies card 4, 4 Dec). | «مدفوع · مستني يتبعت» / “Paid · waiting to be sent”; «مدفوع · عند المطبعة/الورشة» / “Paid · at the printer or workshop”. |
| WD-06 | Orders, «عند المطابع والورش», «اليوم», the payment box | merge | The day the customer should have the order has four names: «ميعاد التوصيل», «ميعاد التسليم» (the sort), «معاد العميل» (the late cards and tiles), «الاستلام المتوقع» (each order row); English “delivery”, “due date”, “customer's day”, “expected”. «تسليم» also means the hand-over to a printer or workshop (55 keys), and the warehouse's column «اتسلم» reads “Sent” in English. | `dpay.paidFrom` `i18n.js:2358`; `of.sort.due` `i18n-admin-shipping.js:86`; `sh.n.houseAfterCustomer` `i18n-admin-shell.js:140`, `hj.tile.late` `i18n-admin-house-jobs.js:17`; `ship.eta` `i18n-admin-shipping.js:28`, `delivery.by` `i18n.js:1313`; `wh.ws.col.sent` `i18n-admin-warehouse-ws.js:93`; picture `03` («الاستلام المتوقع: السبت، ٥ ديسمبر»). | Operations, Management | medium | small | No. | One name: «ميعاد التوصيل» / “delivery date” («معادها بعد ميعاد التوصيل»; «ميعاد التوصيل، الأقرب الأول»; «ميعاد التوصيل: السبت، ٥ ديسمبر»). «تسليم» stays for handing over to a printer or workshop; `wh.ws.col.sent` English “Handed over”. |
| WD-07 | «المخزن» (hand-over to a printer or workshop) and «الحسابات» › «الإيصالات» | rename | «إيصال» names two different papers: a numbered money receipt («س-» / «ص-», the books) and the paper that goes with blanks to a printer or workshop (51 keys, English “slip”). Every other goods paper is already «إذن» («إذن استلام», «إذن تحويل», «إذن مخزن», 55 keys). | `wh.todo.toHand.*` `i18n-admin-warehouse.js:151-154`, `wh.sd.tick` `i18n-admin-warehouse-send.js:11`, `wh.ws.goneHo` `i18n-admin-warehouse-ws.js:143`; `bk.tab.receipts` `i18n-admin-books.js:18`; `wh.in.note` `i18n-admin-warehouse-in.js:10`. | storekeeper, Finance, Management | medium | medium | Yes: «سلّم الخامة السادة مع الإرسال، على إيصال واحد» and the slip are #261's words (W-93, "Yes, approved", 3 Dec). | «إذن تسليم» / “hand-over slip” for the goods paper («على إذن واحد»); «إيصال» only for money. |
| WD-08 | «الحسابات» › «الأرباح والطلبات»; cheques; returns | rename | «مرتجع» means three things: goods sent back, a bounced cheque, and, in the profit summary, refunds («{v} مرتجعات اتخصمت» / “{v} refunded, taken off”). A refund is money given back, not goods. | `acc.refundsOff` (`i18n.js:1621`); `bk.cq.t.bounced` (`i18n-admin-books.js:493`); `sh.n.returnsWaiting` (`i18n-admin-shell.js:35`). | Finance, Management | medium | small | No for the refund line. The cheque's «مرتجع» is the books glossary's (approved accounting answers): it stays. | «{v} فلوس اترجعت للعملاء واتخصمت» / “{v} refunded to customers, taken off”. |
| WD-09 | «الموردين والمطابع والورش», «الخزنة والبنوك», the payment box | standardize | Taking back a money record has four verbs: «تلغي الفاتورة دي؟», «تشيل الدفعة دي؟» (and the move, the count, the waste), «شيل التسجيل», and «اسحب» for a request; English “Cancel”, “Take back”, “Remove”. Most of these questions name neither the amount nor the party. | `fin.bd.ask` `i18n-admin-finance.js:321`; `fin.pd.ask` `:329`, `fin.mv.ask` `:409`, `fin.cd.ask` `:602`, `fin.wd.ask` `:597`; `dpay.unrecord` `i18n.js:2347`; `cp.withdraw` `i18n.js:1563`. | Finance, Management | medium | small | No. | One verb, the books glossary's «الغي» / “void”, with the thing named: «تلغي دفعة {amount} لـ{party}؟» and one line of what happens («هتفضل في السجل ومش هتتحسب في أي رصيد.»). «اسحب الطلب» stays for a request (it is not a money record). |
| WD-10 | «الإنتاج» › each job row | standardize | The send button breaks at the slash: «📤 إرسال للمطبعة/ | الورشة» on two lines on every row, three lines where the row has three buttons; English “Send to printer or / workshop”. His rule: a button's words never break inside a word (#145). | `houses.send` (`i18n.js:1748`); pictures `01`, `02` (the POD-1013 row: «إرسال / للمطبعة/ / الورشة» at 95 px), `13`. Measured: 147 × 48 on a plain row, 95 × 65 on a three-button row. | Operations, Management | medium | small | No (the label stays; only how it breaks). | Keep the words and join «المطبعة/الورشة» so it never splits («إرسال | للمطبعة/الورشة» at most); on a row with three buttons put «التفاصيل والملفات» on its own line. If the UI designer finds even that too long: «📤 ابعتها» on the row, the full name in the panel. |
| WD-11 | «الموردين والمطابع والورش» › the chips | standardize | The chip «موردين (خامات سادة ومستلزمات إنتاج وتغليف) ٤» is wider than the phone: 329 px in Arabic and 395 px in English on a 360 px screen, cut at the edge, so the chips after it are out of sight. | `fin.chip.supplier` (`i18n-admin-finance.js:18`); pictures `12` (English: “Suppliers (blanks, production suppli…” cut), and the Arabic walk (`raw/mona-ar-parties.png`). | Finance, Management | medium | small | Uses card 10's own fallback (row 19, 4 Dec): "If … they do not fit at 360 px, the fallback is the bare «موردين»". | Chip «موردين» / “Suppliers”; the long form stays as the chip's hint and on the card's kind tag. |
| WD-12 | «الإنتاج» › each job row | shorten | The order's number is on the row twice, in two digit systems: «POD-1008، خشب جوزي… طلب ١٠٠٨: ٢ من ٨ خلصوا، رف ٢»; English “POD-1008 · … · Order 1008: 2 of 8 finished”. | Pictures `01` and `13` (first row); the row's line in `public/js/admin.js` (job rows of #251). | Operations, Management | medium | small | Yes: the rows of #251 ("Yes for the new production rows", 4 Dec). | «POD-1008، خشب جوزي، ٢٥ × ٧٫٥ سم، ٢ من ٨ قطع خلصوا، رف ٢»: the order is already the link at the start. |
| WD-13 | Every list that loads (and fails) | state | A failed load is said five ways («معرفناش نجيب…», «معرفناش نحمّل…», «مقدرناش نحمّل…», «حصلت مشكلة», «فشل»); four of them give no next step, and one shows the raw server error. | `msg.loadFailed` `i18n.js:986`, `rv.loadFailed` `i18n-review.js:19`, `act.res.failed` `i18n-admin-roles.js:125` («حصلت مشكلة» / “Failed”), `notify.failed` `i18n.js:793` («فشل»), `up.loadFail` `i18n-admin-uploads.js:35` («…: {error}»); good ones: `prb.loadFailed`, `hj.loadFailed`, `st.failed`. | all | medium | small | No. It is the wording for card 13 c ("couldn't load, try again" on lists; his yes, 4 Dec, not built): give it these words. | One pattern: «معرفناش نجيب {what}. جرّب تاني.» + a «جرّب تاني» button / “Couldn't get {what}. Try again.” Never the raw error (keep it for the activity log). |
| WD-14 | Every empty list | state | 147 empty lines; only 37 say in the same line what to do next or where things will show. "No orders yet" alone is said three ways («لسه مفيش طلبات», «مفيش طلبات لسه», «لسه ما طلبش»). | `sh.noOrdersYet` `i18n-admin-shell.js:116`, `admin.noOrders` `i18n.js:2424`, `cu.noOrders` `i18n.js:674`; short ones with no next step: `q.nothingNow` `i18n.js:1888` («مفيش حاجة هنا دلوقتي.»), `pm.none`, `rd.none` («مفيش حاجة مطابقة.»), `tk.none`, `notify.none` («مفيش»). | all | medium | medium | No. | The writing guide's pattern on every one: «لسه مفيش {things}. {where the first will show / what to do}.»; for a search: «مفيش {thing} بالكلام ده. جرّب «الكل».» One key per thing, reused. |
| WD-15 | «الإنتاج» (the check), «المخزن» (kinds) | rename | «تغليف» means the stock kind packaging (the owner's word) and also the step of packing an order («السليمة تروح للتغليف»), 33 keys between them. | `q.help.back` (`i18n.js:1801`); `wh.kind.*` (`i18n-admin-warehouse.js`); `acc.*` costs. | Operations, storekeeper | medium | small | No. | The step: «التعبئة» («السليمة تروح للتعبئة»), the word of the approved «قائمة التعبئة» (#42). «تغليف» only for the kind. |
| WD-16 | «فيلم DTF», «الإنتاج», English everywhere | rename | A piece of an order is called «منتج» on some rows («POD-1010، منتج ١ من ٣»; «منتج واحد: يتشحن أول ما يخلص، ٣ قطع» on one line), and English “item” means three things: a stock item (106 keys), a piece (31), a product (11). | Pictures `10` (film rows), `02` (POD-1013 row); `film.mark` `i18n.js:2281`, `film.sent` `i18n.js:2284` («{n} منتجات»), `acc.col.items` `i18n.js:1659` (“Items” for «المنتجات»). | Operations, Finance | medium | small | No. | «قطعة ١ من ٣»; «{n} قطع». English: “piece” for a piece, “stock item” for a «صنف», “product” for a product; never “item” alone. |
| WD-17 | «الإحصائيات» | rename | The statistics call the customers' problems «شكاوي العملاء» / “Customer complaints”, while the menu screen they lead to is «مشاكل العملاء» / “Customer problems” (and «شكاوي» is spelled «شكاوى» in standard Arabic). | `st.tile.complaints` `i18n-admin-stats.js:112`, `st.list.complaints` `:119`, `st.none.complaints` `:123`. | Management | medium | small | No (the menu name is approved, #90). | «مشاكل العملاء» / “customer problems” in the statistics too. |
| WD-18 | «الموافقات», «طلباتي للموافقة», coupons, products | rename | «طلب» is both an order and a request for approval: «الطلب اتلغى» is the text for a cancelled order and for a withdrawn request; the person's own list has three names («طلباتي للموافقة», «طلباتي», «شوف طلباتي»). | `ord.done.cancel` (`i18n.js:1470`) and `ap.cancelled` (`i18n-admin-roles.js:103`), both «الطلب اتلغى.»; `sh.myRequests` `i18n-admin-shell.js:70`, `ap.mine` `i18n-admin-roles.js:75`, `pm.wait.mine` `i18n-admin-products.js:434`; `cp.withdrawAsk` `i18n.js:1564`. | everyone outside Management | medium | small | No (the menu name «طلباتي للموافقة» is the approved one and is kept). | In approvals always «طلب الموافقة» («طلب الموافقة اتلغى»; «تسحب طلب الموافقة ده؟»); the list is «طلباتي للموافقة» everywhere. |
| WD-19 | Lists that delete | standardize | Delete has four words: «امسح» (56 keys), «احذف» (15: coupons), «حذف» as a noun on buttons (houses, backups, expenses), and «شيل» (89, also "take off a list"). | `cp.deleteAsk` `i18n.js:1575`; `houses.delete` `i18n.js:1728` («حذف», picture `08`); `bk.delete` `i18n-admin-backup.js:36`; `acc.delete` `i18n-admin-accounts.js:144`. | Management, Marketing | low | small | No. | «امسح» / “Delete” when it is gone for good; «شيل» / “Remove” when it only leaves a list. |
| WD-20 | Buttons in general | standardize | A few buttons are formal nouns where all others are Egyptian verbs: «إغلاق» (3) beside «اقفل» (21); «حفظ» (7) beside «احفظ» (27); «إضافة مطبعة أو ورشة» beside 26 «ضيف…». | `acc.close` `i18n.js:1674`, `ship.close` `i18n-admin-shipping.js:5`, `sh.close` `i18n-admin-shell.js:78`; `houses.save` `i18n.js:1724`, `ship.save` `i18n-admin-shipping.js:29`; `houses.addTitle` `i18n.js:1711` (picture `08`). | all | low | small | No. «إرسال للمطبعة/الورشة» is the button's established name (card 10) and stays. | «اقفل», «احفظ», «ضيف مطبعة أو ورشة». |
| WD-21 | Pills and messages | wording | 13 texts are in formal Arabic the writing guide rules out: «تم الشحن», «تم التسليم», «تم الحفظ», «تم الطلب», «تم الإرسال بالإيميل…», «جاري الحفظ», «جار الإرسال», «جاري الرفع…», «قيد التنفيذ», «في الانتظار», «في انتظار موافقة العميل». | `admin.status.shipped` `i18n.js:1992`, `ship.status.*` `i18n-admin-shipping.js:8-16`, `houses.saved` `i18n.js:1726`, `houses.sentEmail` `i18n.js:1760`, `ship.saving` `i18n-admin-shipping.js:33`, `rv.replaceUploading` `i18n-review.js:172`, `admin.status.queued` `i18n.js:1989`, `admin.status.awaiting_approval`. Pictures `03`, `04`, `10`. | all | low | small | No. | «اتشحنت», «اتسلّمت», «اتحفظ ✓», «بنحفظ…», «بنبعت…», «بنرفع…», plus WD-02's state words. |
| WD-22 | «سجل النشاط»; Management's morning message | wording | Months and dates come out raw: «اعتمد مرتبات 2026-11: …», «دفع مرتبات 2026-11: ٠ (٠ ج.م.)» (a count with no unit), «… ميعاده 2026-11-26». Western digits beside Arabic ones in one line. | `src/acct-routes.js:1120`, `:1162`, `:930`, `:977`; picture `09` (last line). | Management, Finance | low | small | No. | The month and day in words, as everywhere else: «اعتمد مرتبات نوفمبر ٢٠٢٦: …»; «دفع مرتبات نوفمبر ٢٠٢٦ لـ٣ أشخاص: …»; «ميعاده ٢٦ نوفمبر». |
| WD-23 | «المطابع والورش» (e-mail not set) | wording | Management is shown the server's setting names: «للي هيظبطها: الإعدادات BREVO_API_KEY و MAIL_FROM في Hostinger.» | `tl.h.emailOffDev` (`i18n-admin-tools.js:52`, `public/js/admin.js:1438`); picture `08` (yellow box). | Management | low | small | No. | «الإيميل محتاج يتظبط على الاستضافة: قول للي بيظبط الموقع.» The two names only in the developers' notes. |
| WD-24 | «الحسابات», «الإحصائيات», role cards | merge | Profit is «الربح» in the money screens and «المكسب» in the statistics and the role texts («نسبة المكسب»). | `acc.col.profit` `i18n.js:1658` vs `st.col.profit` `i18n-admin-stats.js:85`; `role.marketing.never.money` `i18n-admin-roles.js:56`. 34 vs 29 keys. | Management, Finance | low | small | No. The books glossary uses both («مجمل الربح», «صافي المكسب»): its owner (Accounting chat) should follow. | «الربح» everywhere («صافي الربح»). |
| WD-25 | «الإحصائيات» › filter | rename | A product group is «التصنيف» in the statistics and «القسم» in «المنتجات» and the shop. | `st.cat`, `st.catAll` (`i18n-admin-stats.js:74-75`). | Management | low | small | No. | «القسم» / «كل الأقسام». |
| WD-26 | Products, prices, process notes | standardize | Sublimation is spelled three ways on three screens: «سبليميشن», «سبلميشن (طباعة حرارية)», «تسامي (سبليميشن)». | `method.sublimation` `i18n.js:2110`; `pm.proc.sublimation` `i18n-admin-products.js:283`; `fin.hp.m.sublimation` `i18n-admin-finance.js:140`. | Catalogue, Finance | low | small | No. | «سبليميشن» everywhere. |
| WD-27 | «الفريق والصلاحيات», ticks, sign-in | rename | English calls a permission “tick” (56 keys; «بيحمّل الصلاحيات…» is “Loading the ticks…”), the menu is “Team and roles” but the page “Staff & roles”, the sign-in is “Admin sign-in” and the set-up message speaks of “the ebda3 admin”. | `wh.ticks.loading` `i18n-admin-warehouse-items.js:189`; `sh.staff` `i18n-admin-shell.js:71` vs `staff.tab` `i18n-admin-roles.js:145`; `login.title` `i18n-admin-roles.js:7`; `staff.waText` `:170`. | Management (English) | low | small | No. | “permission” (the box can stay a tick); “Team and roles” on both; “Dashboard sign-in”; “the ebda3 dashboard”. |
| WD-28 | All texts | standardize | Quotation marks: 88 English texts use straight "…" (the guide says “…”), 19 Arabic texts use “…” or "…" (the guide says «…»), e.g. «إيميل "طلبك في الطريق"», «لزقها لي» in straight quotes. | `ship.mailToo`, `ship.mail` (`i18n-admin-shipping.js:44, 51`), `process.blank` `i18n.js:2099`, `pf.lowResImage` `i18n-review.js:77`; English `cu.helpTeam` `i18n.js:642`, `cp.emptyHelp` `i18n.js:1541`. | all | low | small | No. | A one-time pass: «…» in Arabic, “…” in English. |
| WD-29 | All texts | standardize | One word, two spellings or two words: «قائمة» 51 / «قايمة» 35; «لينك» 43 / «رابط» 26; «الإيميل» 37 / «البريد الإلكتروني» 3. | `fmt.merge-csv` `i18n.js:555` vs `admin.expressWaiting` `i18n.js:1318`; `lib.addTitle` `i18n.js:279`; `houses.email` `i18n.js:1715`, `admin.spec.email` `i18n.js:2008`. | all | low | small | No. The approved names use «قائمة» («قائمة الشراء», «قائمة التعبئة»). | «قائمة», «لينك», «الإيميل». |
| WD-30 | Every list while it loads | state | Loading is said six ways: «بيحمّل…» (5), «بنحمّل…», «ثانية واحدة…», «بنجيب {what}…», «بنحسب…», «جاري الرفع…». | `pm.loading` `i18n-admin-products.js:19`, `fin.loading` `i18n-admin-finance.js:51`, `acc.loading` `i18n-admin-accounts.js:19`, `hj.loading` `i18n-admin-house-jobs.js:13`, `st.loading` `i18n-admin-stats.js:10`, `rv.replaceUploading` `i18n-review.js:172`. | all | low | small | No. | The guide's pattern, naming what comes: «بنجيب {what}…» / “Getting {what}…”. |
| WD-31 | English, several screens | wording | English says “the shop” for «الموقع» and for «إبداع» (113 keys): “Add to the shop” / «ضيف للموقع»; “Edited by the shop” / «إبداع عدّلها». | `lib.add` `i18n.js:285`, `dlvp.saved` `i18n.js:1650`, `rv.action.edited` `i18n-review.js:97`, `wallet.why.manual` `i18n.js:2071` (“Added by the shop” / «من الإدارة»). | all (English) | low | small | No. | “the site” for «الموقع», “ebda3” for «إبداع», “Management” for «الإدارة». |
| WD-32 | Job details (code only) | remove | A cash-on-delivery leftover: «{amount}: مفيش تحصيل عند الاستلام» / “nothing to collect on delivery”. Not seen on screen: the server sends `payment` to this view only for unpaid orders, so the line cannot show today. | `admin.paidNothing` `i18n.js:2087`; `public/js/admin.js:973`; `src/app.js:9610`. Walked: «التفاصيل والملفات» of a paid job (POD-1008): not shown (`raw/ev2.log`). | — | low | small | No. | Remove the key and the line (prepayment only, 1 Dec). |
| WD-33 | «الإنتاج» help, «فيلم DTF», a printer's or workshop's account | rename | A printer or workshop is called «المكان» («على كل شغلانة اسم المكان…»; «كل الأماكن ظاهرة») and, once in English, “the house” (“At the house”). «مكان» is otherwise our own stock place or a money place. | `q.help.printing` `i18n.js:1799`; `film.houseNone` `i18n.js:2274`; `fin.j.away` `i18n-admin-finance.js:169`. | Operations, Finance | low | small | No. | «اسم المطبعة/الورشة»; «كل المطابع ظاهرة» (a DTF printer is meant there); “At the printer or workshop”. |
| WD-34 | «المخزن» › «صرف» | wording | «مستلزمات» without «إنتاج»: «مستلزمات وتغليف», «رجوع مستلزمات». | `wh.note.bulk` `i18n-admin-warehouse.js:83`; `wh.out.mode.back` `i18n-admin-warehouse-out.js:76`. | storekeeper | low | small | No. | «مستلزمات إنتاج وتغليف»; «رجوع مستلزمات إنتاج». |
| WD-35 | Job card; review help | wording | «الأوردر» once («اتغلّف مع الأوردر»); review help calls a job «الطلب» and says «قبل ما يتطبع». | `process.blank` `i18n.js:2099` (job of POD-1017); `rv.statusHelp.review` `i18n-review.js:30`. | Operations | low | small | No. | «اتعبّى مع الطلب»; «إبداع لازم يراجع الشغلانة دي قبل ما تتبعت.» |
| WD-36 | «حسابات العملاء», the payment box | wording | A customer's credit is “credit”, “balance” (25) and “wallet” in English for one Arabic «الرصيد». | `cu.creditNow` `i18n.js:657` (“balance now”), `cu.wallet` `i18n.js:651`, `pay.way.credit` `i18n.js:2079`. | Management, Finance | low | small | No. | “credit” always; “wallet” only for the place it sits in. |
| WD-37 | «عند المطابع والورش», the job | standardize | One button and one step, two Englishes and two Arabics: «استلمناها» is “It came back” and “We collected it”; the step is «شغال عليها» and «شغالين عليها». | `house.cameBack` `i18n.js:1967`, `hj.a.collected` `i18n-admin-house-jobs.js:103`; `house.step.working` `i18n.js:1961`, `hj.st.working` `i18n-admin-house-jobs.js:57`. | Operations | low | small | No (the Arabic step words are #123's; only their twins differ). | “We received it”; «شغالين عليها» in both. |
| WD-38 | «المخزن», every part | other | Stock items' names are typed with Western digits and shown beside Arabic counts («مج سيراميك سادة · أبيض 325 مل ×١»; 12 such lines on «الرئيسية»). | Walk, `raw/walk-mona-ar.json` (digits, state «warehouse»). Data, not a key. | storekeeper, Finance | low | small | No. | On Arabic screens show the digits of typed names through `POD.num` too, or hint in the item form «اكتب الأرقام زي ما تحب، وهتظهر بالعربي». |
| WD-39 | «الموردين والمطابع والورش» (English) | rename | What we are charged is a “bill” from a supplier (115 keys) but an “invoice” from a printer or workshop (“Extra charge on invoice {no}”), the same word as the invoice we send a customer. | `fin.l.extra` `i18n-admin-finance.js:380`; `ship.invoice` `i18n-admin-shipping.js:46`. | Finance (English) | low | small | No. | “bill” for anything we are charged; “invoice” only for the customer's. |

Count: **39 findings: 5 high, 13 medium, 21 low.**

## 5. The thirty longest button and tab texts, measured at 360 px

Measured by `walk.js` on every screen and part, Management, 360 × 780, after real taps: each visible button, tab,
chip and menu entry, its text length, its box, and the number of text lines its glyphs fall on. Group headers that
fold (`summary`, e.g. «هدايا ومناسبات ١٦ منتج ١٥ من غير مطبعة أو ورشة») are left out: they are rows, drawn on two
lines on purpose. "1 line" means the words sit on one line (a chip's count badge sitting a little lower is not a
second line); "2 / 3 lines" was checked on the picture.

Arabic:

| # | Text | Chars | Box (px) | Lines | Where |
|---|---|---|---|---|---|
| 1 | البيع والمصاريف · الأرباح، الأسعار، المصروفات… ▾ | 46 | 328 × 48 | title + sub-line, by design | «الحسابات», the folded first row |
| 2 | موردين (خامات سادة ومستلزمات إنتاج وتغليف) ٤ | 44 | 329 × 44 | 1, but wider than the space: cut at the screen's edge (WD-11) | «الموردين والمطابع والورش» |
| 3 | ورشة المعادي لليزر والـCNC (تجريبي) | 35 | 220 × 24 | 1 | «الإنتاج», name link on a job row |
| 4 | مطبعة السلام للمجات والـUV (تجريبي) | 35 | 222 × 24 | 1 | same |
| 5 | الطباعة والتنفيذ عند المطابع والورش | 35 | 201 × 42 | 2 | «الحسابات» › «التقارير», a link line |
| 6 | ورشة الأمل للطباعة والكبس (تجريبي) | 34 | 218 × 24 | 1 | «الإنتاج» |
| 7 | اعرض المنتجات اللي متباعتش (١١٤) | 32 | 215 × 44 | 1 | «الإحصائيات» |
| 8 | شاشة المخزون القديمة (الوصفات) ← | 32 | 224 × 44 | 1 | «المخزن» › «الرئيسية» |
| 9 | ورشة الياسمين للتطريز (تجريبي) | 30 | 190 × 24 | 1 | «الإنتاج» |
| 10 | واتساب (قائمة، تبعت واحد واحد) | 30 | 240 × 44 | 1 | «التسويق» › messages |
| 11 | قائمة الدخل (الأرباح والخسائر) | 30 | 204 × 44 | 1 | «الحسابات» › «التقارير» |
| 12 | سجّل الشحن (شركة ورقم التتبع) | 29 | 302 × 44 | 1 | «الإنتاج», gather and ship |
| 13 | مطبعة الهرم للورق (تجريبي) | 26 | 164 × 24 | 1 | «الإنتاج» |
| 14 | من غير مطبعة أو ورشة (١٠٠) | 26 | 190 × 44 | 1 | «المطابع والورش» |
| 15 | الشركاء والأصول · الإدارة بس | 26 | 288 × 44 | 1 (+ tag) | «الحسابات» › «المزيد» sheet |
| 16 | اعمل نسخة احتياطية دلوقتي | 25 | 328 × 44 | 1 | «النسخ الاحتياطي» |
| 17 | الموردين والمطابع والورش | 24 | 332 × 48 | 1 | «المزيد» sheet |
| 18 | المقاسات والألوان (٤٢) ▾ | 24 | 276 × 44 | 1 | «المخزن» › «التقارير» |
| 19 | المقاسات والألوان (٣٧) ▾ | 24 | 139 × 23 | 1 | «المخزن» › «ملصقات QR» (a text link 23 px high) |
| 20 | إعداد الدفاتر · الإدارة بس | 24 | 288 × 44 | 1 (+ tag) | «الحسابات» › «المزيد» sheet |
| 21 | 📤 إرسال للمطبعة/الورشة | 23 | 147 × 48 / 95 × 65 | **2 / 3, broken at the slash** (WD-10) | «الإنتاج», every job row; pictures `01`, `02` |
| 22 | منتجات جاهزة (مرتجعة) ١ | 23 | 174 × 40 | 1 | «المخزن» › «الأصناف» |
| 23 | قائمة الشراء (٢٦ سطر) ← | 23 | 276 × 44 | 1 | «المخزن» › «استلام» |
| 24 | اعرض ٥٠ كمان (فاضل ٦٨١) | 23 | 240 × 44 | 1 | «تصميمات جاهزة» |
| 25 | شوف مين دوره «الحسابات» | 23 | 294 × 44 | 1 | «الحسابات» › «الإعدادات» |
| 26 | المقاسات والألوان (٥) ▾ | 23 | 276 × 44 | 1 | «المخزن» › «التقارير» |
| 27 | التفاصيل والملفات | 17 | 147 × 48 / 95 × 65 | 1 / **2** on a three-button row | «الإنتاج»; picture `02` |
| 28 | شوف الفيلم PDF | 14 | 144 × 81 | 3 (an icon tile, by design) | «فيلم DTF»; picture `10` |
| 29 | خلاصة الفلوس, الصناديق الفرعية, الشركاء والأصول | 12-16 | 78 × 48 | **2** (tabs four to a row) | «الحسابات», the books tabs; picture `11` |
| 30 | فيه مشكلة: يتعاد / إيداع / سحب | 16 / 11 | 96 × 48 / 104 × 61 | **2** | «الإنتاج» (a back job); «الخزنة والبنوك» |

Rows 27 to 30 are shorter than 23 characters but are the other buttons that do not fit one line, so they are listed
instead of six more one-line texts. In all, 452 distinct Arabic button, tab and chip texts were measured; the ones
that really break are the six above (rows 2, 5, 21, 27, 29, 30 and the film tile). None overflows its own box
(`scrollWidth` never exceeds the box).

English, the same measurement (the differences only): the longest is “Suppliers (blanks, production supplies &
packaging) 4”, **395 px on a 360 px screen** (WD-11, picture `12`); “📤 Send to printer or workshop” 95 × 65, three
lines (WD-10, picture `13` shows two lines on a plain row); “Details & files”, “Problem: redo it”, “Issue anyway”,
“Deposit / withdrawal”, “Add or correct credit”, “At printers & workshops”, and the books tabs “Money summary”, “Sub
cash boxes”, “Partners & assets”, “Books setup” each on two lines. All other English labels of the thirty longest
(“Show the products that sold nothing (114)”, “Record shipping (courier and tracking)”, “Ask the supplier about the
shortage”, “Add every piece ready to issue (5)”, “Keep it as a ready-made piece”…) fit on one line.

## 6. What reads well and must stay

1. **The three production group names, «مستني يتبعت», «عند المطابع والورش», «رجعت ومستنية الفحص»** (#240, #259):
   neutral, in the order of the work, and reused on «اليوم», the badges and the help lines (`sh.n.toMake`
   `i18n-admin-shell.js:126`, `q.help.*` `i18n.js:1799-1804`). They are the backbone for WD-02.
2. **Printers and workshops named as he asked, almost everywhere**: «مطبعة أو ورشة» 60 keys, «المطبعة/الورشة» 54,
   «المطابع والورش» 64; no «مورد» for a maker anywhere; the menu «الموردين والمطابع والورش». The nine left (WD-03)
   are the last.
3. **The three stock kinds, each with its own word**: no plain «خامات» left on any dashboard screen, «خامة سادة»,
   «مستلزمات إنتاج», «تغليف», «منتج جاهز (مرتجع)» used as the rule says, with a one-line explanation where a person
   chooses a kind (`fin.md.kindHint` `i18n-admin-finance.js:613`).
4. **The tone**: Egyptian and plain («لسه ما خلصش», «اسأل الإدارة»); no «سيتم», «يمكنك», «الآن» in 7,344 keys;
   «الإدارة» in 199 keys and «صاحب الموقع» in none; «العميل» and never «الزبون». The refusal is a model message:
   «الدور بتاعك مش فيه الحاجة دي. اسأل الإدارة.» / “Your role doesn't include this. Ask Management.”
   (`src/i18n.js:406`), and the role cards' «بيشوف / بيعمل / ممنوع» (#67).
5. **Confirmations name the action, not "OK"**: 74 of the 75 in-page questions carry their own button words
   («اسحب الطلب», «وافق برضه», «لا، سيبه»), and most name the thing («تحذف الكوبون {code}؟», «تلغي {no}؟»). Counted texts come in the four forms (no “(s)” anywhere), Arabic quotes are never used in English, and
   numbers on Arabic screens go through `POD.num` except the cases in section 3.

## 7. Questions only the owner can answer

Checked first against the digest (sections 1 to 7) and the owner-questions tables: none of the three was answered.

1. **The payment line on an order (WD-01).** This morning's words «الطلب مستني يتبعت. ميعاد التوصيل بيتحسب من الدفع»
   stay on the order after it is sent, shipped and delivered. May it say instead «اتدفع {date}، وميعاد التوصيل
   بيتحسب من اليوم ده.»? Yes / no. **Recommendation: yes** (it changes card 4 row 4, approved 4 Dec, #259).
2. **The paper that goes with blanks to a printer or workshop (WD-07).** May it be «إذن تسليم» instead of «إيصال»,
   so that «إيصال» means money only and every goods paper is a «إذن» like the others? Yes / no.
   **Recommendation: yes** (it changes #261's words, W-93, "Yes, approved", 3 Dec).
3. **The title of «المطابع والورش»'s product list (WD-03).** May «مين يطبع كل منتج» become «مين بيعمل كل منتج», and
   each card's «بتطبع ٨ منتجات» become «بيعمل ٨ منتجات», since the list holds embroidery, laser and CNC workshops
   too? Yes / no. **Recommendation: yes** (it changes the title of the 29 Nov picture; the lead under it already says
   «مين بيعمل»).

Not asked, because the rules already decide them: everything else in section 4 (his wording rules, the writing guide,
or card 10's own fallback for the suppliers chip).

## 8. What was covered, and what was not

Covered: every dictionary key the dashboard loads (by script); the Arabic literals in `admin*.js` and `src/`; all 24
menu screens Management sees and their inner parts, in Arabic and English, at 360 px, with three order panels and a
job's details; the states' texts (empty, loading, error, refusal) by key.

Not covered:
- The other five roles were not walked (their screens are subsets of Management's; their own texts, like «اليوم»'s
  cards per role and «صندوقي», were judged from the keys only).
- 1366 px was not measured (the brief asked for 360 for this audit).
- Dialogs and forms were judged from their keys, not opened one by one (except the approvals list and the order
  panel); no error was caused on purpose, so no error picture.
- The customer site and e-mails, except where a dashboard screen shows a shared text.
- The 342 keys the code never names were not judged.
- `docs/accounting/glossary.md` lists «إهلاك», «مجمع الإهلاك», «مسحوبات», «أرباح محتجزة» and «قفل السنة» twice;
  that is the Accounting chat's file, noted here only.
- Seen in passing, for the production auditor: «فيلم DTF» lists a piece of POD-1003 («في الانتظار»), which the
  test data describes as an order cancelled by itself (picture `10`, first row). Not checked further here.
