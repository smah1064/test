# Stock and purchasing: how it runs, start to end

Task 2026-12-04-admin-panel · process map 2 of 3 (order, **stock**, money) · UX designer · 4 Dec 2026

This map covers the three kinds of stock (blanks «خامات سادة», production supplies «مستلزمات إنتاج», packaging
«تغليف») and returned ready-made pieces «منتج جاهز (مرتجع)»: buying, receiving, handing over to printers and
workshops, counts, waste, returns, the storekeeper's permissions, and where stock touches an order and the books.
The order's own steps (review, sending the job, checking it back, packing, shipping) are in the order map; paying a
supplier and the month's lock are in the money map. Where they touch stock, this map says only what stock needs.

## What I looked at, and how to read the sources

- **Today** = the site's code at commit `800aba0` (the last commit that changes `src/` or `public/`, 4 Dec 2026,
  00:17 Cairo). Issues #202 and #240 say this commit is live. I did not open the live site.
- **On the Warehouse branch** = `claude/eloquent-gauss-4nkp9k`: built by the Warehouse chat, waiting for the main
  chat's review (#202, comment of 4 Dec, 01:41 Cairo). **Not live.** I read its decisions W-96 to W-99 and five of
  its files at `b47d493`. It has moved to `b4b096f` since (three wording commits, 06:25 to 06:29 Cairo).
- **Decided** = Management's decisions: `CLAUDE.md`; `docs/no-inhouse/plan.md` (answers N-1 to N-8, lines 15-22);
  `docs/warehouse/decisions.md` (W-1 to W-95); the 16 approved proposals (`docs/warehouse/noinhouse-pictures.md:133-148`,
  approved in decision W-93, `decisions.md:976-988`); issues #202 and #240.
- **(walk)** = seen on my own local copy (port 4441, my own data folder), through the server's routes, signed in as
  Management, Finance, Operations and the storekeeper. No browser was used and no pictures were taken.

So every decided thing is in one of three states: **live**, **on the Warehouse branch (not live)**, or **not built**.
Section 5 lists them.

**Words.** A supplier «مورد» sells blanks, production supplies and packaging. A printer or workshop «المطبعة / الورشة»
makes the work. The code's own short word for a printer or workshop is `house`; I use it only inside code names.
"Storekeeper" is the role «المخزن» (`warehouse`, «أمين المخزن»). "Management" is «الإدارة» (`owner`).

**Short names for the word files** (so the lines stay readable):

| Short | File |
|---|---|
| `w` | `public/js/i18n-admin-warehouse.js` |
| `w-in`, `w-out`, `w-ws`, `w-count`, `w-buy`, `w-qr`, `w-items`, `w-rep`, `w-tr`, `w-places` | `public/js/i18n-admin-warehouse-<name>.js` |
| `fin` | `public/js/i18n-admin-finance.js` |
| `sh` | `public/js/i18n-admin-shell.js` |
| `pm` | `public/js/i18n-admin-products.js` |

Decisions are written "decision W-34" so they are not mixed up with the file `w-in`.

## 0. Who can do what today

| Who | Stock work they can do | Source |
|---|---|---|
| Management «الإدارة» | Everything. Only Management: the storekeeper's ticks, the places, every decision in «الموافقات» ("Approvals": a gap at a printer or workshop, a count difference, waste, a transfer's gap), the decision on a returned made piece, a gift from stock, "the redo is on us". | `src/roles.js:339-348`, `:356`, `:375-376`, `:384`, `:395`, `:398`, `:164`; `src/app.js:10111-10120` |
| Finance «الحسابات» | Suppliers, purchase bills, the bill's differences; stock items, prices, supply mode, labels; counts and waste (taken at once, no approval); sees prices and the stock's value; recipes. **Cannot** receive goods, issue, hand over, or take customer returns. | `src/roles.js:73-74`, `:301-317`, `:326-328` |
| Operations «التشغيل» | Opens «المخزن» ("Warehouse") with quantities only; counts and waste (at once). Sends jobs from «الإنتاج» ("Production"). With Management's cover tick: issues, hands over and takes back, in their own name. | `src/roles.js:77`, `:60-65`, `:120-125` |
| Storekeeper «أمين المخزن» | Always: open «المخزن», count, report waste. The rest by 13 ticks. At the start he has: see quantities, receive, receive before the bill, issue, production supplies and packaging out, hand over and take back, customer returns, print labels; and his count differences and his waste wait for Management. He starts **without**: prices, adding items, the supply mode. | `src/roles.js:41-58`, `:84`; (walk) |
| Catalogue «المنتجات والتصميمات» | Nothing in the warehouse. Keeps a separate number per product in «المنتجات» ("Products"), see exception X23. | `src/roles.js:34`; `pm:140`, `pm:177-179` |

What each role opens: «المخزن» needs `wh`; the older «المخزون» ("Stock") screen needs `stock`; «الإنتاج» needs
`production`; «الموردين والمطابع والورش» ("Suppliers, printers & workshops") needs `payables`
(`public/js/admin-roles.js:48-52`). The storekeeper has `wh` only, so he opens «اليوم» ("Today") and «المخزن», not
«الإنتاج» ((walk): the production list answers 403 for him), although his phone bar was written with «الإنتاج» in
it (`public/js/admin.js:443`).

The parts of «المخزن» (`public/js/admin-warehouse.js:24-37`; words `w:16-34`): «الرئيسية» (Home), «الأصناف» (Items),
«استلام» (Receive), «صرف» (Issue), «التحويلات» (Transfers, only with several places), «الورش» (Workshops), «جرد»
(Counts), «قائمة الشراء» (To buy), «ملصقات QR» (QR labels, needs the labels tick), «التقارير» (Reports), «الأماكن»
(Places, Management only).

## 1. The process as numbered steps

Each step says: who, what starts it, where (the Arabic label as written, with its line), what the person must see,
what it changes (by the code's names), who is told, and what the next person needs.

### A. Setting up (once, then when something new comes)

**S1. Add the supplier**
- **Who:** Finance or Management (`payables`, `src/roles.js:301`).
- **Starts when:** we buy from a new seller of blanks, production supplies or packaging.
- **Where:** «الموردين والمطابع والورش» (`sh:27`) → «مورد جديد» ("New supplier", `fin:25`); the kind reads «مورد
  (خامات سادة ومستلزمات)» (`fin:26`).
- **Must see:** name, phone or WhatsApp number, days to pay.
- **Changes:** a new account with `kind: 'supplier'` ((walk)).
- **Who is told:** nobody.
- **Next person needs:** the WhatsApp number (the shopping list is sent to it, `src/warehouse-routes.js:1090-1092`),
  and the supplier's price per item if the storekeeper will receive before the bill (step S12).

**S2. Add the stock item and say its kind**
- **Who:** Finance or Management (`wh.items`, `src/roles.js:336`). The storekeeper only if Management ticks «يضيف
  ويعدّل الأصناف» ("Add and edit stock items", `w-items:198`; off at the start, `src/roles.js:50`; (walk): he gets 403).
- **Starts when:** a new blank, supply or packaging item is bought for the first time.
- **Where:** «المخزن» → «الأصناف» → «صنف جديد» ("New item", `w-items:20`; button `public/js/admin-warehouse-items.js:616`).
  The form: «النوع» (Kind), «الوحدة» (Unit), «حد التنبيه» (Warning level), «المنتج المربوط» (Linked product),
  «طريقة التوفير» (Supply mode), «أسعار الموردين» (Suppliers' prices), «كود الصنف» (Item code), «مكانه في المخزن»
  (Where it sits), «ينفع هدية» (Can be a gift) (`w-items:143-169`). Finance can also add one from the older screen
  «المخزون» → «صنف جديد» (`src/roles.js:326`).
- **Must see:** the three kinds as separate choices: «خامة سادة», «مستلزمات إنتاج», «تغليف» (`w:73-75`).
- **Changes:** a record in `db.materials[]` with `kind` `blank`, `supply` or `packaging`. The kind is required
  (`src/stock.js:67`; (walk): saved without one it is refused with «اختار نوع الصنف: خامة سادة ولا مستلزمات إنتاج
  ولا تغليف.»). The kind `ready` is refused by hand ((walk); `src/warehouse.js:30`, `:288`). Only a blank can be
  linked to a product (`src/warehouse.js:295`). A blank linked to a product gets one line per size × colour with the
  product's code (`w-items:149`). If that product's recipe has no blank yet, the recipe takes this one by itself,
  1 per piece (`src/warehouse-routes.js:509-516`). One blank per product (`w-items:248`; `src/warehouse.js:374`).
- **Who is told:** nobody. «الرئيسية» then shows «{n} صنف لسه متجردش أول مرة» ("{n} items not counted for the first
  time yet", `w:132-135`) to whoever may count.
- **Next person needs:** the first count (S8). Until then the item cannot be received or handed over
  (`src/wh-receive.js:79`, `src/wh-house.js:210`).

**S3. Say who brings the blank (the supply mode)**
- **Who:** Finance or Management (`wh.mode`, `src/roles.js:338`). The storekeeper only with the tick «يحدد طريقة
  التوفير» ("Set the supply mode", `w-items:199`; off at the start).
- **Starts when:** the item is added, or the arrangement with a printer or workshop changes.
- **Where:** «الأصناف» → the item → «طريقة التوفير» → «غيّر طريقة التوفير» ("Change the supply mode", `w-items:111`,
  `:124`; button `public/js/admin-warehouse-items.js:716`). Three choices, for the whole item or per size × colour
  (decision W-5, `decisions.md:40`): «بنخزّنه» ("We stock it"), «بيتشترى مع الطلب» ("Bought per order"), «الورشة
  بتوفّره» ("The workshop brings it") (`w:78-80`).
- **Must see:** what each choice does (`w-items:120-122`).
- **Changes:** `mode` on the item or on a line: `stock`, `perOrder` or `house`.
  - `stock`: paid orders reserve it; it warns when low (S5).
  - `perOrder`: it goes on the shopping list when a paid order needs it (`src/wh-issue.js:439`).
  - `house`: nothing is reserved, issued, counted or labelled (`src/stock.js:315-326`, `src/wh-control.js:76`,
    `w-qr:39`); the production card says «الورشة توفّر الخامة السادة» (`w-out:25`).
- **Who is told:** nobody.
- **Next person needs:** this is the only place that says "ours or theirs" for a product (answer N-2,
  `plan.md:16`: "Per product, as set"). A product with no linked blank item says nothing anywhere: no line on the
  production card (`public/js/admin-warehouse-out.js:707-716`), nothing reserved, nothing on the shopping list.

**S4. The product's recipe (which blank one piece takes)**
- **Who:** Finance or Management (`payables`, `src/roles.js:328`).
- **Starts when:** S2 did not set it (the product's recipe already took another blank), or it must change.
- **Where:** only on the older screen: «المخزون» → «المنتجات وخاماتها السادة» ("Products and their blanks", `fin:642`;
  saved at `public/js/admin-finance.js:3449`). «المخزن» reaches it by the link «شاشة المخزون القديمة (الوصفات)»
  ("The older stock screen (recipes)", `w:171`; `public/js/admin-warehouse.js:625`).
- **Must see:** blanks only, per piece (`fin:654`).
- **Changes:** `db.recipes[productId]`. Production supplies, packaging and returned pieces are refused
  (`src/stock.js:273-291`; (walk): «وصفة المنتج بتاخد خاماته السادة بس…»).
- **Who is told:** nobody.
- **Next person needs:** the recipe is what paid orders reserve, issue and wait for (`src/stock.js:315-326`).

**S5. Set the warning level (the minimum)**
- **Who:** whoever may edit items (S2).
- **Where:** the item form: «حد التنبيه» (`w-items:145`), with «حد تنبيه مختلف لمقاس ولون» ("A different warning
  level per size × colour", `w-items:171`). With several places of ours: «حدود الأماكن» ("Place minimums",
  `w-items:273`; `src/roles.js:360`).
- **Must see:** «قرب يخلص» لما المتاح يوصل له أو أقل. فاضي: من غير تنبيه. ("Running low when what is available is at
  or under it. Empty: no warning.", `w-items:146`).
- **Changes:** `lowAt` on the item or the line; with several places `minAt` per place and `lowHand`
  (`src/wh-minimums.js:7-12`).
- **Who is told:** nobody now. From then on a line is `low` when it is stocked and available ≤ the level
  (`src/warehouse.js:237`). Available = on the shelf − reserved for paid orders − held by waste waiting for
  Management (`src/warehouse.js:234`).
- **Next person needs:** S9 (the shopping list) and the «اليوم» cards read this level. No level, no warning.

**S6. Places and shelves**
- **Who:** Management only for places (`src/roles.js:344-348`). The shelf text is on the item form (S2).
- **Where:** «المخزن» → «الأماكن» → «أضف مكان» ("Add a place", `w-places:70`); one place is «مكان الإنتاج» ("the
  production place", `w-places:11`): orders are reserved and issued from it (`w-places:82`; decision W-84,
  `decisions.md:866`). A shelf is free text on the item, «مكانه في المخزن», for example A1; it prints on the label
  as «رف A1» (`w-items:165-166`).
- **Changes:** `db.whPlaces[]`, `staff[].whPlaces`; `location` on the item (`src/wh-places.js:14-16`,
  `src/warehouse.js:330`). With one place (today's `main`) nothing else changes.
- **Who is told:** nobody.
- **Next person needs:** with several places the screens show a place switcher, «التحويلات», minimums per place
  and transfer suggestions (S31).

**S7. The storekeeper's ticks, and cover when he is away**
- **Who:** Management only (`src/roles.js:339-341`).
- **Where:** «الفريق والصلاحيات» ("Team & permissions") → «دور «المخزن» (أمين المخزن)» (`w-items:186`;
  `public/js/admin-staff.js:269-330`). The 13 ticks as written (`w-items:190-202`): «شوف الكميات», «شوف الأسعار وقيمة
  المخزون», «يستلم بضاعة», «يستلم قبل ما الفاتورة تتسجل», «يصرف للإنتاج», «يصرف مستلزمات إنتاج وتغليف», «يسلّم للورش
  ويستلم منها», «يستلم مرتجعات العملاء», «يضيف ويعدّل الأصناف», «يحدد طريقة التوفير», «يطبع ملصقات QR», «فروق الجرد
  محتاجة موافقة الإدارة», «الهالك محتاج موافقة الإدارة». One row is fixed: «فرق ورشة (بايظ / ناقص)» with «قرار
  الإدارة دايمًا، مش بيتغير» ("always Management's decision; can't be changed", `w-items:205-206`). Under it: «لما أمين
  المخزن مش موجود» ("When the storekeeper is away", `w-items:210-211`): Management ticks Operations people who may
  issue in their own name.
- **Changes:** `db.rolePerms.warehouse` (the role's ticks, for every storekeeper); `staff[].extraPerms: ['wh.issue']`
  for a covering Operations person, which also brings hand-overs and returns from printers and workshops
  (`src/roles.js:60-65`, `:120-125`).
- **Who is told:** nobody. The person sees the change the next time a screen loads.
- **Next person needs:** every later step checks these ticks on the server.
- The two protected Management accounts show no switch here (`w-items:215`), as decided (`CLAUDE.md`).

**S8. The first full count of each item**
- **Who:** anyone with `wh.count` (storekeeper, Finance, Operations, Management; `src/roles.js:361`).
- **Starts when:** an item was added (S2). The row «{n} صنف لسه متجردش أول مرة» → «اجردهم» ("Count them", `w:137`).
- **Where:** «جرد» → «أول جرد كامل» ("First full count", `w-count:35`) → «اجرده» / «صفر للباقي» ("0 for the rest") /
  «سجّل الجرد الأول» ("Save the first count") (`w-count:119-121`).
- **Must see:** every size × colour of the item, and that a size with nothing is typed as 0 ((walk): a missing line
  is refused with «الجرد الأول جرد كامل: اكتب كل مقاس ولون… وصفر للي مفيش منه.»).
- **Changes:** a count note `CNT-…` with `opening: true`, `status: 'done'`; every line starts from what is on the
  shelf (`src/warehouse.js:458-509`). From then on the item is "run by the warehouse" (`opened: true`). A
  storekeeper whose tick «فروق الجرد محتاجة موافقة الإدارة» is on does not save it: the whole count waits in
  «الموافقات» ((walk): the answer is 202 and the screen says «اتبعت للإدارة», `w-count:124`;
  `src/warehouse-routes.js:1797-1814`). Management approves there and the note is made in the storekeeper's name
  ((walk): `CNT-0001`).
- **Who is told:** Management, by the «الموافقات» badge (`src/app.js:7296`). Nobody tells the storekeeper it was
  approved: the row leaves his home.
- **Next person needs:** only now can the item be received (S12), handed over (S17) or counted (S24). In the books
  the first count's difference goes to retained earnings 3300, not this month's profit (decision W-79,
  `decisions.md:688`; `src/ledger.js:491`, `:512-518`).

### B. Buying from a supplier

**S9. See what to buy (the shopping list)**
- **Who:** anyone who opens «المخزن» (`wh`, `src/roles.js:377`).
- **Starts when:** a line is on the list. Nothing pushes it: the Home box «سطر في قائمة الشراء» ("Lines to buy",
  `w:115`) and the «قرب يخلص» box show the number.
- **Where:** «المخزن» → «قائمة الشراء» (`w:22`), chips «كله», «لطلبات مدفوعة», «قرب يخلص» (`w-buy:8-10`).
- **Must see:** per supplier: each line, why it is there, which paid orders need it, and how many. Why is one of
  three (`src/wh-issue.js:421-455`): «بيتشترى مع الطلب» (bought per order, and a paid order needs it), «محجوز أكتر من
  الموجود» ("Reserved beyond stock": a stocked line paid orders need more of than is available), «قرب يخلص» (a stocked
  line at or under its warning level) (`w-buy:17-19`). The usual supplier is the last bill's, else the cheapest
  listed (`src/wh-issue.js:405-411`); with none it reads «من غير مورد معتاد» (`w-buy:13`).
- **Changes:** nothing. The list is worked out each time from the orders and the shelf; it is never stored
  (`src/wh-issue.js:9-10`).
- **Who is told:** nobody. Management, Finance and Operations also see «خامات سادة قربت تخلص», «مستلزمات إنتاج قربت
  تخلص», «تغليف قرب يخلص» on «اليوم» (`sh:37-39`; `src/app.js:9808-9812`), but those cards open the older «المخزون»
  screen, not this list (`public/js/admin-today.js:63-65`). They also count by another rule: a whole item whose
  shelf total is at or under the item's own level, with nothing reserved taken off (`src/stock.js:556`), while
  «المخزن» counts each size × colour by what is available (`src/warehouse.js:234-237`). (walk): a T-shirt blank
  with a level of 5 showed 38 low lines in «المخزن» and 0 on «اليوم». The storekeeper's «اليوم» has no stock card
  at all (`public/js/admin-today.js:113-128`; (walk)).
- **Next person needs:** a quantity. The screen starts one (what the orders need + enough to pass the warning
  level) and lets the person change it before sending (`w-buy:27`); it is not saved.

**S10. Order from the supplier: outside the dashboard**
- **Who:** not decided. Anyone who opens the list can send it.
- **Where:** «ابعت القايمة واتساب» ("Send the list on WhatsApp", `w-buy:15`; the message starts «السلام عليكم، محتاجين
  نطلب:», `w-buy:47`) or «اطبع» ("Print", `w-buy:11`).
- **Changes:** nothing. The dashboard does not record that an order was placed, by whom, how many, or when it is
  due. Decided so: "ordering happens outside the system; the «to buy» list is to send or print" (decision W-13,
  `decisions.md:84-86`).
- **Who is told:** the supplier, on WhatsApp or by phone.
- **Next person needs:** to remember that it was ordered. The line stays on the list until the goods are counted
  in (`w-buy:27`), so a second person cannot tell an ordered line from a new one.

**S11. Enter the supplier's bill**
- **Who:** Finance or Management (`payables`, `src/roles.js:304`).
- **Starts when:** the supplier's bill reaches Finance (paper, or a photo: outside the dashboard).
- **Where:** «الموردين والمطابع والورش» → «فاتورة شراء» ("Purchase bill", `fin:24`) → form «فاتورة شراء جديدة»
  (`fin:200`) → «احفظ الفاتورة» ("Save the bill", `fin:229`) or, over the limit, «ابعت للإدارة» ("Send to
  Management", `fin:230`).
- **Must see:** for each line, the stock item it is (so it reaches the warehouse) or, with no stock item, «نوعها»
  ("Its kind", `fin:255-257`).
- **Changes:** `db.bills[]`. Each line with a stock item becomes pieces of ours: for an item the warehouse runs
  they wait «في الطريق» ("on the way") at the supplier's own place `w-<supplier>`, not on the shelf, until counted
  (`src/app.js:11136`; `src/wh-receive.js:36-42`). A line with no stock item goes straight to a cost account by its
  kind (5100 blanks, 5110 production supplies, 5150 packaging; none chosen: 5110 marked «من غير نوع»), and never
  reaches the warehouse (`src/finance.js:123-131`). A bill never names a printer or workshop ((walk): refused with
  «فاتورة المطبعة/الورشة بتتسجّل من «سجّل فاتورتهم»…»; `src/finance.js:104`). A ready-made piece can't be bought
  (`src/finance.js:113`).
- **Over the limit:** a team member's bill waits in «الموافقات» when its total (with that supplier's other bills of
  the day) or what is paid now is over Management's limit (`src/app.js:8563-8575`; `fin:231-232`). Until approved
  there is no bill, so nothing is on the way.
- **Books:** stock account of the item's kind (1310 blanks, 1330 supplies, 1340 packaging) against the supplier
  2100 (`src/ledger.js:409-425`; `src/material-kinds.js:29`).
- **Who is told:** the storekeeper, by the row «{n} فاتورة بضاعتها لسه متاستلمتش» ("{n} bills with goods not received
  yet", `w:138-140`) with «استلم وعِدّ» ("Receive & count").
- **Next person needs:** the bill to exist before the goods come, or the tick to receive early (S12).

**S12. Receive and count the goods**
- **Who:** the storekeeper with «يستلم بضاعة», or Management (`wh.receive`, `src/roles.js:365`). Not Finance.
- **Starts when:** the goods arrive at our place. Nothing on the dashboard says a delivery is expected today.
- **Where:** «المخزن» → «استلام» → «إذن استلام» ("Receipt note", `w-in:10`): choose «المورد», then the bill or «من غير
  فاتورة (لسه ماتسجلتش)» ("No bill yet", `w-in:16`), type what was counted per size × colour, «سجّل الاستلام» ("Save
  the receipt", `w-in:32`). «احفظ مسودة» ("Save draft", `w-in:31`) keeps the form on this device only
  (`public/js/admin-warehouse-in.js:187`, `:227-234`).
- **Must see:** «عِد اللي قدامك، مش اللي في الفاتورة. أرقام الفاتورة مش بتظهر هنا.» ("Count what is in front of you, not
  the bill. The bill's numbers are not shown here.", `w-in:20-21`). The storekeeper also sees no prices ((walk):
  his note has no price; Finance's has).
- **Changes:** a receipt note `IN-…`, `status: 'done'`. Against a bill: what was counted moves from «في الطريق» to
  our shelf, per size × colour (`src/wh-receive.js:96-120`). With no bill, or counted beyond the bill: the pieces
  come in "with no bill" at the supplier's listed price (`src/wh-receive.js:43-46`, `:115-116`), and in the books
  go to 2120 «بضاعة وصلت ولسه فاتورتها ماتسجلتش» (`src/wh-receive.js:336-351`). Receiving with no bill at all needs
  the tick «يستلم قبل ما الفاتورة تتسجل» (`src/warehouse-routes.js:902`; without it the screen says to ask Finance,
  `w-in:18`).
- **Who is told:** Finance and Management, on the same screen and in the books' «مستني منك» ("Waiting for you")
  (`w-in:92`; decision W-76, `decisions.md:650`). The Home row «{n} إذن استلام مستني فاتورته» shows only to who sees
  prices (`public/js/admin-warehouse.js:601`).
- **Next person needs:** labels (S13); Finance needs the match (S14).

**S13. Label and shelve**
- **Who:** anyone with «يطبع ملصقات QR» (`wh.labels`, `src/roles.js:405`).
- **Where:** from the saved receipt note (one label per piece counted: (walk) 15 labels for 15 pieces;
  `public/js/admin-warehouse-in.js:861`), or «المخزن» → «ملصقات QR» → «اختار الأصناف» → «اطبع» (`w-qr:10-11`).
- **Must see:** the item's name, size × colour, code and shelf on each label.
- **Changes:** nothing in the data. A label's QR holds only the item and the line (`src/wh-labels.js:7-9`).
  Putting the goods on the shelf is outside the dashboard.
- **Next person needs:** «امسح» ("Scan", `w:170`) on the warehouse screens reads a label, a product code or part of
  a name and finds the line (`src/wh-labels.js:10-13`).

**S14. Match the bill to what was counted, and settle a difference**
- **Who:** Finance or Management.
- **Starts when:** a receipt differs from its bill, or goods came before their bill.
- **Where:** «استلام» → card «مطابقة الفاتورة على الاستلام» ("The bill matched to the receipt", `w-in:68`), shown to
  who sees prices and quantities (`public/js/admin-warehouse-in.js:306`): «ناقص {n}» ("{n} short") or «زيادة {n}»
  ("{n} over") per item (`w-in:78`, `:81`), then «كلّم المورد على الناقص» ("Ask the supplier about the shortage",
  opens WhatsApp) and «عدّل الفاتورة» (`w-in:90-91`). The two ways out: «المورد هيبعت الباقي (الفاتورة زي ما هي)» ("the
  supplier sends the rest") or «الفاتورة تتعدل للي وصل: مرتجع {v} من المورد» ("the bill is changed to what arrived")
  (`w-in:96-97`). For goods that came first: list «وصلت ومستنية فاتورة» ("Received, bill not entered yet",
  `w-in:116`) → «سجّل الفاتورة» (Finance: opens the bill form filled from the note,
  `public/js/admin-warehouse-in.js:865-871`) or «طابق على فاتورة» ("Match to a bill", `w-in:122-123`).
- **Changes:** «المورد هيبعت الباقي» records a wait on the bill's item (`db.whBillWaits[]`); the bill stays on
  «فواتير بضاعتها لسه ماوصلتش كلها» until the rest is counted (`src/wh-receive.js:302-318`; needs `payables`:
  (walk) the storekeeper gets 403). «الفاتورة تتعدل» saves a supplier return, taken from the pieces still on the way
  (`src/app.js:11160-11170`; `src/wh-receive.js:323-333`). A match puts the early pieces right to the bill's
  price and clears 2120 (`src/wh-receive.js:123-148`).
- **Who is told:** nobody. The line leaves «مستني منك».
- **Next person needs:** paying the supplier is the money map's.
