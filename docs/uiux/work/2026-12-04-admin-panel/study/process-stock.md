Completed on 4 Dec 2026 against commit 13c7d58

# Stock and purchasing: how it runs, start to end

Task 2026-12-04-admin-panel · process map 2 of 3 (order, **stock**, money) · UX designer · 4 Dec 2026

Covers the three kinds of stock (blanks «خامات سادة», production supplies «مستلزمات إنتاج», packaging «تغليف») and
returned ready-made pieces «منتج جاهز (مرتجع)»: buying, receiving, handing over to printers and workshops and what
comes back, counts, waste, returns, the storekeeper's permissions, and where stock touches an order and the books.
The order's own steps (review, send, check, pack, ship) are in `process-order.md`; paying a supplier and the month's
lock are in the money map. Where they touch stock, this map says only what stock needs.

## How to read the sources

- **Today** = the live code at `13c7d58` (4 Dec, 09:39 Cairo). It includes the Warehouse chat's #261 (merged
  `9b86bfd`, live at `49d110b`): «مكان التسليم» (6a), waste for our own damage only (4b), a printer's or workshop's gap
  charged to it (4a), the send panel's slip (W-99, W-97, W-98) and «خلصت من غير إيصال» (W-96).
  S1–S14 were first written at `800aba0` (this morning); their lines are re-checked and moved to `13c7d58`.
- **Decided** = `CLAUDE.md`; `docs/no-inhouse/plan.md` (N-1 to N-8, lines 15-22; §3.2); `docs/warehouse/decisions.md`
  (W-1 to W-99); issues #202, #240, #261.
- **(walk)** = done on my own local copy (port 4441, a copy of `golden-1`), through the server's routes, as Management
  (`pw`), Finance (sara), Operations (ahmed) and the storekeeper (hassan). Scripts and logs:
  `/tmp/claude-0/s/648517087483/scratchpad/admin/process-stock2/walk.js`, `walk2.js`, `walk3.js`, `walk.log`, `walk2.log`.
  No browser pictures (section 8).

**Words.** A supplier «مورد» sells blanks, supplies and packaging. A printer or workshop «المطبعة / الورشة» makes the
work (code: `house`). "Storekeeper" = role «المخزن» («أمين المخزن»). "Management" = «الإدارة» (`owner`).

**Short names for the word files:** `w` = `public/js/i18n-admin-warehouse.js`; `w-in`, `w-out`, `w-ws`, `w-count`,
`w-buy`, `w-qr`, `w-items`, `w-places`, `w-send`, `w-ns` = `public/js/i18n-admin-warehouse-<in|out|ws|count|buy|qr|
items|places|send|noslip>.js`; `fin` = `i18n-admin-finance.js`; `sh` = `i18n-admin-shell.js`; `pm` =
`i18n-admin-products.js`. Decisions are written "decision W-34".

## 0. Who can do what today

| Who | Stock work | Source |
|---|---|---|
| Management «الإدارة» | Everything. Only Management: the storekeeper's ticks, the places, every decision in «الموافقات» (count difference, waste, a transfer's gap, **changing** a printer's or workshop's gap), the decision on a returned made piece, a gift, "the redo is on us". | `src/roles.js:339-348`, `:356`, `:377-378`, `:390-392`, `:403`, `:406`, `:164`; `src/app.js:10147-10152` |
| Finance «الحسابات» | Suppliers, bills and their differences; stock items, prices, supply mode, labels; counts and waste (taken at once); prices and value; recipes. **Cannot** receive, issue, hand over or take returns. | `src/roles.js:73-74`, `:301-317`, `:326-328` |
| Operations «التشغيل» | «المخزن» with quantities only; counts and waste (at once). Sends jobs from «الإنتاج»; **without the hand-over tick its send makes a slip that waits** for the storekeeper (W-97). With Management's cover tick: issues, hands over, takes back. | `src/roles.js:77`, `:60-65`, `:120-125`; (walk) |
| Storekeeper «أمين المخزن» | Always: open «المخزن», count, waste. The rest by 13 ticks; at the start he has: quantities, receive, receive before the bill, issue, supplies and packaging out, «يسلّم للمطابع والورش ويستلم منها», customer returns, labels; his count differences and waste wait for Management. **Without:** prices, adding items, supply mode. | `src/roles.js:41-58`, `:84`; (walk: 13 perms) |
| Catalogue | Nothing in the warehouse; a separate number per product in «المنتجات» (X24). | `src/roles.js:34`; `pm:140`, `:177-179` |

«المخزن» needs `wh`; the older «المخزون» needs `stock`; «الإنتاج» `production`; «الموردين والمطابع والورش» `payables`
(`public/js/admin-roles.js:48-52`). The storekeeper opens «اليوم» and «المخزن» only ((walk): the production list
answers 404/403 for him), though his phone bar lists «الإنتاج» (`public/js/admin.js:443`).

Parts of «المخزن» (`public/js/admin-warehouse.js:24-37`; `w:16-34`): «الرئيسية», «الأصناف», «استلام», «صرف»,
«التحويلات» (several places only), «المطابع والورش» (was «الورش», #261), «جرد», «قائمة الشراء», «ملصقات QR» (labels
tick), «التقارير», «الأماكن» (Management).

## 1. The process as numbered steps

### A. Setting up (once, then when something new comes)

**S1. Add the supplier** — Finance or Management (`payables`, `src/roles.js:301`).
- Where: «الموردين والمطابع والورش» (`sh:27`) → «مورد جديد» (`fin:25`), kind «مورد (خامات سادة ومستلزمات)» (`fin:26`).
- Sees/does: name, WhatsApp number, days to pay. Changes: a party `kind: 'supplier'` ((walk)). Told: nobody.
- Next needs: the WhatsApp number (the to-buy list goes to it, `src/warehouse-routes.js:1214-1216`) and the item's
  price from this supplier (receiving before the bill uses it, S12).

**S2. Add the stock item and its kind** — Finance or Management (`wh.items`, `src/roles.js:336`); the storekeeper only
with «يضيف ويعدّل الأصناف» (off at the start, `src/roles.js:50`; (walk): 403).
- Where: «المخزن» → «الأصناف» → «صنف جديد» (`w-items:20`): «النوع», «الوحدة», «حد التنبيه», «المنتج المربوط», «طريقة
  التوفير», «أسعار الموردين», «كود الصنف», «مكانه في المخزن», «ينفع هدية» (`w-items:143-169`). Finance can also add one
  on the older «المخزون» (`src/roles.js:326`).
- Sees: three kinds, «خامة سادة», «مستلزمات إنتاج», «تغليف» (`w:73-75`). The kind is required; `ready` is refused by
  hand ((walk): «اختار نوع الصنف: خامة سادة ولا مستلزمات إنتاج ولا تغليف.»; `src/stock.js:67`, `src/warehouse.js:288`).
- Changes: `db.materials[]`. Only a blank links to a product; it gets one line per size × colour with the product's
  code ((walk): 42 lines for the T-shirt). If the product's recipe has no blank, it takes this one, 1 per piece
  (`src/warehouse-routes.js:535-542`). One blank per product (`w-items:248`).
- Told: nobody; «الرئيسية» shows «{n} صنف لسه متجردش أول مرة» (`w:132-135`). Next: the first count (S8); until then the
  item can't be received or handed over (`src/wh-receive.js:79`, `src/wh-house.js:210`).

**S3. Who brings the blank (supply mode)** — Finance or Management (`wh.mode`, `src/roles.js:338`).
- Where: «الأصناف» → item → «غيّر طريقة التوفير» (`w-items:124`); per item or per size × colour (decision W-5):
  «بنخزّنه», «بيتشترى مع الطلب», «المطبعة/الورشة بتوفّره» (`w:78-80`), each explained (`w-items:120-122`).
- Changes: `mode` `stock` (paid orders reserve it, warns when low), `perOrder` (on the to-buy list when a paid order
  needs it), `house` (nothing reserved, issued, counted or labelled; the production card says «المطبعة/الورشة توفّر
  الخامة السادة», `w-out:25`). This is the only place that says "ours or theirs" (answer N-2, `plan.md:16`). A product
  with no linked blank item says nothing anywhere (X23).

**S4. The product's recipe** — Finance or Management (`payables`, `src/roles.js:328`), only when S2 did not set it.
- Where: only on the older screen «المخزون» → «المنتجات وخاماتها السادة» (`fin:642`), reached from «المخزن» by
  «شاشة المخزون القديمة (الوصفات)» (`w:177`; `public/js/admin-warehouse.js:632`). Blanks only (`src/stock.js:273-291`).
- Next: the recipe is what paid orders reserve, issue and wait for (S15).

**S5. Warning level** — whoever may edit items. «حد التنبيه» (`w-items:145-146`), per size × colour (`:171`), per
place «حدود الأماكن» (`:273`). A line is `low` when stocked and available ≤ level; available = shelf − reserved −
waste waiting (`src/warehouse.js:234-237`). No level, no warning. Told: nobody now; S9 and «اليوم» read it.

**S6. Places and shelves** — Management only (`src/roles.js:344-348`). «الأماكن» → «أضف مكان» (`w-places:70`); one
place is **«مكان التسليم»** ("the sending place", was «مكان الإنتاج», #261 6a; `w-places:11`, `:82`): orders are
reserved from it and blanks go to printers and workshops from it. A shelf is free text «مكانه في المخزن», printed
«رف A1» (`w-items:165-166`). With several places: a place switcher, «التحويلات», minimums and refills (S31).

**S7. The storekeeper's ticks, and cover** — Management only (`src/roles.js:339-341`).
- Where: «الفريق والصلاحيات» → «دور «المخزن» (أمين المخزن)» (`w-items:186`; `public/js/admin-staff.js:269-330`), 13
  ticks (`w-items:190-202`), the fixed row «فرق مطبعة/ورشة (بايظ / ناقص)» · «قرار الإدارة دايمًا، مش بيتغير»
  (`:205-206`), then «لما أمين المخزن مش موجود» (`:210-211`): Operations people who may issue in their own name.
- Changes: `db.rolePerms.warehouse` (every storekeeper); `staff[].extraPerms: ['wh.issue']` (also hand-overs and
  returns, `src/roles.js:60-65`). Told: nobody; it applies at the next screen load. Protected accounts: no switch
  (`w-items:215`).

**S8. The first full count** — anyone with `wh.count` (`src/roles.js:361`).
- Where: «جرد» → «أول جرد كامل» (`w-count:35`) → «اجرده» / «صفر للباقي» / «سجّل الجرد الأول» (`w-count:119-121`). Every
  size × colour must be typed (0 for none).
- Changes: `CNT-…` `opening: true`; the item is now run by the warehouse. With «فروق الجرد محتاجة موافقة الإدارة» on,
  the whole count waits in «الموافقات» ((walk): 202, «اتبعت للإدارة»; `src/warehouse-routes.js:2255-2272`).
- Told: Management by the «الموافقات» badge (`src/app.js:7325`); the storekeeper sees only his «اليوم» line
  «مستني الإدارة» ((walk): `myPending: 1`). Books: the first count's difference goes to 3300 (decision W-79).

### B. Buying from a supplier

**S9. See what to buy** — anyone in «المخزن». «قائمة الشراء» (`w:22`), chips «كله», «لطلبات مدفوعة», «قرب يخلص»
(`w-buy:8-10`).
- Sees per supplier: line, why («بيتشترى مع الطلب», «محجوز أكتر من الموجود», «قرب يخلص», `w-buy:17-19`; `src/wh-issue.js:
  468-502`), the paid orders, the usual supplier (`:452-458`). Never stored: worked out each time.
- Told: nobody. «اليوم» has three other cards «خامات سادة قربت تخلص», «مستلزمات إنتاج قربت تخلص», «تغليف قرب يخلص»
  (`sh:37-39`; `src/app.js:9840-9844`) for Management, Finance and Operations; they open the older «المخزون», not this
  list (`public/js/admin-today.js:63-65`), and count by another rule (whole item, shelf total, `src/stock.js:556`).
  (walk): 36 lines on the to-buy list, `lowBlanks: 0` on «اليوم». The storekeeper's «اليوم» has no stock card.

**S10. Order from the supplier: outside the dashboard** — anyone (not decided who). «ابعت القايمة واتساب» (`w-buy:15`)
or «اطبع» (`w-buy:11`). Nothing records that it was ordered, by whom or when it is due (decision W-13). The line stays
on the list until counted in, so nobody can tell an ordered line from a new one.

**S11. Enter the supplier's bill** — Finance or Management (`payables`, `src/roles.js:304`).
- Where: «الموردين والمطابع والورش» → «فاتورة شراء» (`fin:24`) → «احفظ الفاتورة» or, over the limit, «ابعت للإدارة»
  (`fin:229-232`; `src/app.js:8592-8604`).
- Each line: its stock item, or «نوعها» with none (`fin:255-257`). With an item: pieces wait «في الطريق» at the
  supplier's place until counted (`src/app.js:11168`). Without: straight to 5100 / 5110 / 5150 (`src/finance.js:123-131`).
  Never a printer or workshop on a bill (`src/finance.js:104`); never a ready-made piece (`:113`).
- Books: 1310 / 1330 / 1340 against 2100. Told: the storekeeper, «{n} فاتورة بضاعتها لسه متاستلمتش» → «استلم وعِدّ»
  (`w:138-140`).

**S12. Receive and count** — storekeeper with «يستلم بضاعة», or Management (`src/roles.js:365`). Not Finance.
- Where: «استلام» → «إذن استلام» (`w-in:10`): supplier, the bill or «من غير فاتورة (لسه ماتسجلتش)» (`w-in:16`), the
  count per size × colour, «سجّل الاستلام» (`w-in:32`). «احفظ مسودة» keeps it on this device only.
- Sees: «عِد اللي قدامك، مش اللي في الفاتورة…» (`w-in:20-21`); no prices for the storekeeper.
- Changes: `IN-…`; against a bill the counted pieces move from on the way to the shelf. No bill or beyond it: in at
  the supplier's listed price, books 2120 (`src/wh-receive.js:43-46`, `:336-351`); no bill needs «يستلم قبل ما الفاتورة
  تتسجل» (`src/warehouse-routes.js:928`). (walk): IN-0001 8 of a 10-piece bill; IN-0002 2 with no bill (`early: 2`).
- Told: Finance and Management on the same screen and in the books' «مستني منك» (decision W-76); the Home row
  «إذن استلام مستني فاتورته» only to who sees prices (`public/js/admin-warehouse.js:607`).

**S13. Label and shelve** — «يطبع ملصقات QR» (`src/roles.js:413`): from the saved note (one label per piece,
`public/js/admin-warehouse-in.js:863`) or «ملصقات QR». Shelving itself is outside the dashboard. «امسح» (`w:176`)
finds a line from a label, a product code or a name.

**S14. Match the bill and settle a difference** — Finance or Management.
- Where: «استلام» → «مطابقة الفاتورة على الاستلام» (`w-in:68`): «ناقص {n}» / «زيادة {n}», «كلّم المورد على الناقص»,
  then «المورد هيبعت الباقي (الفاتورة زي ما هي)» or «الفاتورة تتعدل للي وصل: مرتجع {v} من المورد» (`w-in:90-97`).
  Early goods: «وصلت ومستنية فاتورة» → «سجّل الفاتورة» or «طابق على فاتورة» (`w-in:116-123`).
- Changes: a wait on the bill (`db.whBillWaits`), or a supplier return off the pieces on the way (`src/app.js:
  11192-11202`), or the early pieces repriced and 2120 cleared. Told: nobody; the line leaves «مستني منك».

### C. Paid orders and our shelf

**S15. Reserve, and «مستني الخامة السادة»** — nobody acts: worked out on every request.
- Each paid, not-cancelled item waiting or at a printer holds what its recipe takes, per size × colour, at the sending
  place, oldest orders first (`src/wh-issue.js:68`, `:149`). «المطبعة/الورشة بتوفّره» holds nothing.
- Seen on the production card and «صرف»: «جاهز للصرف» or «مستني الخامة السادة» with «في قائمة الشراء» (`w-out:18-21`).
  Never a block (W-21). (walk): two T-shirt orders showed `waitingStock: 3` with an empty shelf.

**S16. Issue a plain item or a returned piece to packing** — storekeeper (`wh.issue`) or the cover.
- Where: «صرف» → «على كارت الإنتاج» → «اصرف» / «اصرف {n}» (`w-out:27-28`), to «ترابيزة التغليف عندنا» (`w-out:59`;
  `src/wh-issue.js:50`), or «استخدم القطعة الجاهزة» (`w-out:30`). Changes: `OUT-…`, a use move (`src/wh-issue.js:204-232`).
- Refused while the item's blanks are on a waiting slip ((walk): 409 «خامتها السادة على إيصال مستني يتسلّم…»,
  `src/wh-issue.js:214`) or already handed over (`whHandedOver`). Not refused for a made item (section 5, B5).

### D. Printers and workshops (#261)

**S17. Hand the blanks over with the send** — whoever sends with «يسلّم للمطابع والورش ويستلم منها» (storekeeper,
Management, the cover).
- Where: «الإنتاج» → the job → «إرسال للمطبعة/الورشة» → block «الخامة السادة اللي رايحة معاها» (`w-send:10`): «من»
  the sending place, «بيسلّم», columns «محتاجين», «في {place}», «على الإيصال» (`w-send:12-18`); button «إرسال وتسليم
  الخامة السادة ({pieces})» (`w-send:36`).
- Must know: short at the place is said, never a stop: «الإرسال مش بيستنى…» (`w-send:25`); another place that has it
  (`w-send:23-24`). More than the shelf, an issued piece, a closed month: the send stops before anything goes
  (`src/app.js:12025-12028`, `dry`). Free pieces of ours already at that printer count first (S20b, W-98).
- Changes: `WS-…` `out`, a transfer from the shelf to `h-<house>` at cost, never in the books (`src/warehouse-routes.js:
  1582`; `src/wh-house.js:377`, `:429`). Told: toast «اتعمل إيصال التسليم {no} مع الإرسال…» (`w-send:33`); a printed slip
  «إيصال تسليم خامات سادة» with no prices (`w-ws:38`), by WhatsApp or print. If the shelf changed meanwhile, the job goes
  and the slip isn't made: «اتبعت، بس الإيصال ما اتعملش…» (`w-send:35`).

**S18. A slip that waits for «سلّم»** — sent by Operations (no tick) or from a place the sender doesn't work in.
- Where (sender): the same block, «ابعت إيصال الخامة السادة مع الإرسال، وأمين {place} يسلّمه» (`w-send:39`), button
  «إرسال مع إيصال الخامة السادة» (`w-send:49`), «مستني {who} يسلّمه.» (`w-send:41`).
- Where (storekeeper): «الرئيسية» → «مطلوب النهارده» → «إيصال اتعمل مع الإرسال، مستني يتسلّم» → «سلّم» (`w:151-156`), or
  «المطابع والورش» → «إيصالات مستنية تتسلّم» → «سلّم» (`w-ws:72-78`).
- Changes: `WS-…` `pending`, nothing moves, its lines stay reserved; at «سلّم» the pieces leave, dated then, «اتطلب مع
  الإرسال من {name}» (`w-ws:83`; `src/warehouse-routes.js:1656`; `src/wh-house.js:460`). (walk): Ahmed's send made
  WS-0001 `pending`; Hassan's home `toHand: 1`; «سلّم» → `out`.
- Gap: the job is already at the printer while its blanks are still on our shelf (H4).

**S19. A hand-over from «المخزن»** (no send, or one slip for several orders) — «المطابع والورش» → «إيصال تسليم جديد»
(`w-ws:34`), due back day (empty = the day agreed at the send, `w-ws:53-54`), «اطبع» / «واتساب» (`w-ws:36-37`)
(`src/warehouse-routes.js:1430`). Cancel only before anything came back: «الغي التسليم ده» (`w-ws:64-68`).

**S20. Production supplies and packaging out, and back** — `wh.bulk` (storekeeper, Finance, Management).
- Where: «صرف» → «صرف مستلزمات إنتاج وتغليف» (`w-out:73`): «صرف مستلزمات إنتاج» to a named printer or workshop,
  «صرف تغليف» to our packing, «رجوع مستلزمات إنتاج» (`w-out:77-82`).
- Changes: supplies spent that day on that house's work, 1330 → 5110 (owner's rule, 3 Dec); packaging 5150; what comes
  back returns at the cost it left (`src/wh-issue.js:328-346`, `:393-411`). Short shelf: issued anyway, owed
  (`w-out:96`). (walk): BLK-0001 6 m of film to «ورشة الأمل»; no house → «اختار المطبعة أو الورشة.»; a blank →
  refused («…مش بالجملة»); back 2 → BLK-0002; back 50 → «…٤ بالكتير». A slip refuses supplies (`whHandoverSupply`).
- S20b. **Free pieces at a printer** (an order cancelled while they were there): the next send to that house counts
  them first, «من {house}: عندهم {n} بتوعنا فاضيين…» (`w-send:57`); nothing moves (W-98). The item page offers «اطلب
  رجوعهم» (a WhatsApp message).

**S21. Back from the printer or workshop** — `wh.workshop` (storekeeper, Management, cover).
- Where: «المطابع والورش» → the slip → «استلام من مطبعة أو ورشة» (`w-ws:88`): per line «سليم», «ما اتستخدمش», «بايظ»,
  «ناقص» (`w-ws:94-97`), «صور البايظ» (`w-ws:99`); the warning «فرق … على {house}… أول ما تحفظ. الإدارة تقدر تخليه
  علينا من «الموافقات».» (`w-ws:106`).
- Changes: `WR-…`. Good: used for the item there (through 1320). Unused: back on our shelf. Spoiled / missing:
  **charged to the house at once**, off what we owe it (2150 / 1300) (`src/wh-house.js:587`; W-93, N-3). (walk): WR-0001
  `done`, `decision.byDefault`, 1 charged.
- Told: Management sees it in «الموافقات» under the charged gaps (walk: `charged` list); nothing waits.

**S22. Management changes a gap** — Management only (`src/roles.js:392`). «الموافقات» → «في «الموافقات»: فرق
مطبعة/ورشة» (`w-ws:130`) → «خليها علينا» (5400) or piece by piece, and back (`src/warehouse-routes.js:1774`). Month must
be open. (walk): Finance 403; Management → ours 200.

**S23. A job done with no slip** — storekeeper with the tick, at the place the blanks came from (W-96).
- Starts: Operations marked «سليمة ✓» on a job that went out with no slip: its blanks were taken from the shelf.
- Where: «مطلوب النهارده» «{n} قطع اتسلّموا للمطبعة/الورشة من غير إيصال» → «راجعهم» (`w-ns:14-21`) → «أكّد: اعمل الإيصال
  بعد كده» or «مش من رفنا» (`w-ns:31-32`); the order card shows «⚠ اتسلّم للمطبعة/الورشة من غير إيصال · أمين المخزن
  هيأكّدها». (`src/wh-noslip.js:166`, `:178`; routes `src/warehouse-routes.js:1143`.)
- (walk): mug job sent by Ahmed with no slip, back, «سليمة» → keeper `noSlip: 1`, order card `noSlip`; Ahmed's «أكّد»
  403; Hassan's → WS-0002 `afterUse`.

### E. Control

**S24. Counts** — `wh.count`. «جرد»: «جرد آخر الشهر» (on the to-dos 3 days before the month's end), «الجرد المفاجئ»
(5 lines a week, weighted), «سطور إنت تختارها» (`src/wh-control.js:152`). Blind: no system number. A difference is
taken at once, or waits with the tick for Management: approve / count again / reject (`:263`, `src/roles.js:403`).

**S25. Waste (our own damage only)** — `wh.waste`. «جرد» → waste: «تلف عندنا بس: في التخزين أو النقل» (`w-count:128`),
«سبب الهالك» required (`:133`, `:144`), photos. Taken at once (5400) or waits and holds its pieces (`src/wh-control.js:
332-376`). A misprint is not our waste: it is a house gap (S21). (walk): Hassan's WST-0001 `waiting`.

**S26. Customer return** — `wh.returns`. «استلام» → «مرتجع من عميل» → «سجّل مرتجع» (`w-in:144-146`), the order number
(after shipped or cancelled), per line «يرجع المخزن» / «هالك» / «يتشال عينة»; a printed piece only «تستنى قرار
الإدارة» (`w-in:152-155`; `src/wh-control.js:422-464`). `RT-…`.

**S27. Management decides a returned made piece** — Management only (`src/roles.js:377`). «مرتجعات مستنية قرارك»
(`w-count:11`) on «اليوم» and «الموافقات»: «تكلفتها … = خامة سادة … + المطبعة …», «احتفظ بيها كمنتج جاهز» or «هالك»
(`w-count:14-17`; `src/wh-control.js:505`). Kept: a `ready` item, 1345 at full cost; waste: 5400.

**S28. A kept piece used** — Operations sees «فيه قطعة جاهزة مرتجعة مطابقة ✓» on a matching paid order (`w-out:23-24`);
the storekeeper issues it «استخدم القطعة الجاهزة» (S16). Or Management gives it as a gift once (#269, `13c7d58`), or
makes it waste later (`src/roles.js:378`). Never sold at a discount.

**S29. A gift from stock** — Management only (`src/roles.js:164`): blanks and kept pieces flagged «ينفع هدية»
(`w-items:169`); a gift's blank is booked to 5500 (#263, `4af6e31`).

**S30. Reports** — «التقارير»: value by kind and place (shelf, at printers, on the way), moves, losses per printer or
workshop, slow-moving, count sheet (`src/wh-reports.js`; prices only with the prices tick).

**S31. Several places: transfers and refills** — only with two places or more. «التحويلات»: sent by whoever issues at
the sending place (`src/roles.js:353`), counted on arrival (`:355`), a gap to Management (`:356`); refills «سطر تحت حد
مكانه» on the home (`w:37-40`).

## 2. The things that move, and the life of each

| Thing | Its states, in order |
|---|---|
| Stock item (`materials`) | added with a kind → not counted yet → first count (or waiting for Management) → run by the warehouse → archived |
| Bill line with a stock item | bill saved (or waiting in «الموافقات») → on the way at the supplier → counted in (whole / part + a wait / cut to what came) |
| Receipt note IN | done (against a bill) · done with no bill → matched to a bill |
| Reserved pieces | paid order → reserved at the sending place → issued / handed over / taken at «سليمة» → (order cancelled: freed) |
| Issue note OUT | done (plain item or returned piece to packing) · after the fact («اتصرف بدون إذن» → «أكّد») |
| Hand-over slip WS | pending (made with a send, waits «سلّم») → out (at the printer, due back) → part back → back (all back) · cancelled (mistake, nothing back) · after the fact (done with no slip, «بعد التسليم») |
| Return from printer WR | done; its gap charged to the house → (Management) ours, whole or by piece |
| Our blank at a printer | at the house for job → used (good) / back on shelf (unused) / charged or waste (spoiled, missing) · free (order cancelled) → set aside for the next job there |
| Production supplies | on shelf → BLK to a house (spent that day, 5110) → part given back (BLK back, into stock) |
| Packaging | on shelf → BLK to our packing (5150) |
| Count CNT | open → lines saved → (with tick) waiting → approved / count again / rejected → done · cancelled |
| Waste WST | done · waiting (holds its pieces) → approved / rejected |
| Customer return RT | plain: back to stock / waste / sample · made: waiting → kept (ready, 1345) / waste |
| Returned ready-made piece | kept → fills a matching paid order, or a gift (once) → or waste later |
| Transfer (several places) | sent → on the way → counted at arrival → gap to Management |

## 3. The exceptions, each as a whole cycle

| # | When | What happens, start to end | Source |
|---|---|---|---|
| X1 | Supplier sends **less** than the bill | Counted as is → match card «ناقص» → Finance: «المورد هيبعت الباقي» (bill waits, rest counted later) or «الفاتورة تتعدل» (supplier return) → «مستني منك» clears. | S14; W-76 |
| X2 | Sends **more**, or goods come **before the bill** | Extra comes in at the listed price on 2120; with no bill needs the early tick, else «اسأل الحسابات» → Finance enters or matches the bill. | S12, S14 |
| X3 | Supplier is **late / never comes** | Nothing knows it was ordered; the bill sits on «فواتير بضاعتها لسه ماوصلتش كلها»; the to-buy line stays. Nobody is reminded. | S10; W-13 |
| X4 | Bill **over Management's limit** | Waits in «الموافقات»; until approved there is nothing on the way; the storekeeper can only receive early (tick). | S11 |
| X5 | **No blank** for a paid order | Never a block: «مستني الخامة السادة», to-buy line; «اصرف برضه» issues owed pieces; the shelf shows minus until a delivery. | S15; W-21 |
| X6 | Sending place **short** at the send | Said in the block; the job goes; the slip carries what is there; another place hands over its own slip, or a transfer first. | S17-S18; W-97 |
| X7 | Slip **waits** and the job is done or the order **cancelled** first | The slip says so and can only be cancelled; nothing moved. | W-97 |
| X8 | Shelf **changed while sending** | The job goes, the slip isn't made, «اعمله من «المخزن» ← «المطابع والورش»». | `w-send:35` |
| X9 | Printer **spoils or loses** pieces | WR «بايظ» / «ناقص» → charged to the house at once (off what we owe it) → Management may make it ours. Operations' «فيه مشكلة: يتعاد» sends the item back to "not sent"; it is sent again and takes again. | S21-S22; N-3 |
| X10 | Printer **returns unused** pieces | WR «ما اتستخدمش» → back on our shelf; taken by the item if it still needs them. | W-45, W-63 |
| X11 | Printer is **late** | On the due day the home counts it («ميعادها النهارده» / «متأخرة: كان ميعادها {day}», `w-ws:14-15`); nobody else is told. | `src/warehouse-routes.js:446` |
| X12 | Order **cancelled** while pieces are at the printer | Pieces become free there; the next job at that house counts them first; «اطلب رجوعهم» asks for them back. | S20b; W-98 |
| X13 | Hand-over **made by mistake** | «الغي التسليم ده» before anything came back; pieces back on the shelf. | `w-ws:64-68` |
| X14 | Job done with **no slip** | Blanks taken from the shelf anyway → flag → «أكّد» (slip after the fact) or «مش من رفنا» (printer used its own; or another place of ours). Month closed: «مش من رفنا» refused, «أكّد» still works. | S23; W-96 |
| X15 | Plain item done with **nothing issued** | Taken at «جاهز للتغليف ✓» → «اتصرف بدون إذن» → storekeeper «أكّد». | `w:146` |
| X16 | Supplies: wrong kind, no house, **more back than held** | Refused with the reason (walk). | S20 |
| X17 | **Count difference** | At once (Finance, Operations, Management) or waits (storekeeper's tick) → approve / count again / reject. | S24; W-48 |
| X18 | **Damage with us** | Waste with a reason; waits holding its pieces if the tick is on; rejected frees them. A misprint is X9, not waste. | S25; #261 4b |
| X19 | Customer **return** | Only after shipped or cancelled; plain back to stock; made waits for Management: kept or waste. | S26-S27 |
| X20 | Kept piece **given twice** | Refused: «القطعة المرتجعة دي مبقتش على الرف…». | #269 |
| X21 | **Transfer** gap | Counted on arrival; damaged or missing goes to Management. | S31 |
| X22 | **Month closed** | Moves dated in it are refused (gap change, «مش من رفنا», waste photos after a decision). | `lockCheck` |
| X23 | Product with **no linked blank** | Nothing reserved, nothing on the to-buy list, no line on the card: silent. | S3 |
| X24 | Two stock numbers | «المنتجات» keeps its own number per product (Catalogue), not the warehouse's. | `pm:177-179` |

## 4. The hand-offs between people

| # | From → to | How the second learns | What can fall between |
|---|---|---|---|
| H1 | Finance (bill) → storekeeper | Home row «فاتورة بضاعتها لسه متاستلمتش» | Goods before the bill without the early tick: he can't receive. |
| H2 | Storekeeper (receipt) → Finance | Match card and the books' «مستني منك» | A difference sits until Finance acts. |
| H3 | Whoever sees the to-buy list → whoever orders | Nothing | Ordered twice, or never (S10). |
| H4 | Operations (send) → storekeeper (waiting slip) | «مطلوب النهارده» «سلّم»; «المطابع والورش» top | The printer has the job, not the blanks; no reminder beyond the row (`stale` only when the job ended). |
| H5 | Printer (back) → storekeeper (WR) | Only the due-day row; Operations' «رجعت» in «الإنتاج» tells him nothing | Operations checks it «سليمة» while the slip stays out; a gap is charged only when he counts the return. |
| H6 | Storekeeper (gap) → Management | Charged at once; the card in «الموافقات» | Fine by default (N-3); a mistake is undone only if he looks. |
| H7 | Operations («سليمة», no slip) → storekeeper | Home flag and the order card line | «مش من رفنا» is refused once the month is closed. |
| H8 | Storekeeper (count, waste) → Management | «الموافقات» badge | The storekeeper sees only the row leave his home. |
| H9 | Storekeeper (made return) → Management | «مرتجعات مستنية قرارك» on «اليوم» | The piece sits undecided on the shelf. |
| H10 | Management (kept piece) → Operations | Card line «فيه قطعة جاهزة مرتجعة مطابقة ✓» | Operations may still send the job out. |
| H11 | Storekeeper (supplies to a house) → Finance | The move names the house (5110) | What the house still holds of ours is not shown as due back. |

## 5. Decided but not built, and built but not decided

**Decided, not built**

| # | What | Source |
|---|---|---|
| D1 | Several jobs in one send (proposal 3) needs the main chat's send-batch; «المخزن» can already make one slip for several orders. | W-99 |
| D2 | The slip's QR and picture going with the WhatsApp message (proposal 5): later. | W-99 |
| D3 | «يصرف للإنتاج» merges into «يسلّم للمطابع والورش»; «يصرف للتشغيل» becomes «يصرف للتغليف»: the tick is still «يصرف للإنتاج» and the route label «إذن صرف للتشغيل». | `plan.md` §3.5; `src/roles.js:46`, `:369` |
| D4 | «إذن صرف» only for plain items and returned pieces going to packing: a made T-shirt's blank can still be issued (walk: OUT-0001 for POD-1013), and the «صرف» cards still say «مدفوع · مستني الطباعة» / «بيتطبع دلوقتي». | `plan.md` §3.2.3; `w-out:16-17`; `public/js/admin-warehouse-out.js:247` |
| D5 | A kept return at full cost when the printer's charge is not priced yet; «أخرى» asked to Management by the main chat. | #267 |
| D6 | A gift's customer return back to 5500; the send panel's quantity field at 1366. | #268, #265 |

**Built, not decided**

| # | What | Source |
|---|---|---|
| B1 | «اليوم»'s low cards use another rule than «المخزن», open the older «المخزون», and the storekeeper has none. | S9 |
| B2 | Recipes only on the older «المخزون» screen: two stock screens. | S4 |
| B3 | Nobody owns ordering from suppliers; nothing marks a line ordered. | S10 |
| B4 | The storekeeper's phone bar lists «الإنتاج», which he can't open. | `public/js/admin.js:443` |
| B5 | Operations is not told to tell the storekeeper when a job with a slip comes back (H5). | S21 |
| B6 | The fixed row says «قرار الإدارة دايمًا» while the gap is now charged by default and only changed by him (wording, not rule). | `w-items:205-206` |

## 6. Questions for the owner

Checked first: `CLAUDE.md`, `docs/no-inhouse/plan.md`, W-13, #202, #240, #261 and #267. None of these is answered there.

1. **Mark a to-buy line "ordered"?** May «قائمة الشراء» keep "sent to {supplier} on {day} by {name}" (a mark only;
   ordering stays outside the dashboard), so two people don't order twice? **Recommend yes.** Changes what he approved
   (W-13, 2 Dec 2026: the list is only to send or print).
2. **Tell the storekeeper when a job comes back?** When Operations marks a job «رجعت» that has a hand-over slip, should
   the storekeeper's «مطلوب النهارده» get "came back from {house}: count the blanks" at once, not only on the due day?
   **Recommend yes.**
3. **One low-stock rule?** Should «اليوم»'s three low-stock cards count as «المخزن» does (each size × colour, what is
   free), open «المخزن» → «قائمة الشراء», and show on the storekeeper's «اليوم» too? **Recommend yes.**
4. **Recipes in «المخزن»?** Move "which blank a product takes" into «المخزن» → the item, so stock work never needs the
   older «المخزون» screen? **Recommend yes.**

## 7. The flow in 15 lines (for the owner)

1. Finance adds a supplier and each stock item, saying its kind: blank, production supply or packaging.
2. For each blank, Finance says who brings it: we keep it, we buy it per order, or the printer brings it.
3. The storekeeper counts everything once; from then on the warehouse runs that item.
4. Paid orders hold the blanks they need; what is short or low shows on the to-buy list.
5. Someone sends the list to the supplier on WhatsApp; the dashboard does not record the order.
6. Finance enters the supplier's bill; the storekeeper counts what arrived, without seeing the bill's numbers.
7. Any difference shows to Finance, who settles it with the supplier.
8. When Operations sends a job to a printer or workshop, our blanks go with it on one slip.
9. If the sender has no hand-over permission, the slip waits until the storekeeper presses «سلّم».
10. Production supplies go to a named printer or workshop and count as used that day; what they give back returns.
11. When the work comes back, the storekeeper counts it: good, unused, spoiled, missing.
12. Spoiled or missing pieces are charged to the printer or workshop at once; only you can make one our loss.
13. A job done with no slip is flagged for the storekeeper to confirm or correct.
14. Counts and damage with us go to you when the storekeeper's ticks say so; packaging goes to our packing.
15. A printed piece a customer returns waits for you: keep it (for a matching order or a gift) or waste it.

## 8. What I checked by running, what I only read, what I did not check

**Run (routes, local copy, port 4441, stopped at the end):** a supplier; three items of the three kinds; `ready`
refused; the storekeeper adding an item (403); the first count by the storekeeper (waits, 202) and by Management;
to-buy (36 lines) vs «اليوم» (`lowBlanks: 0`); a bill and an 8-of-10 receipt; a receipt with no bill; Operations'
send with a slip (pending WS-0001), the storekeeper's home (`toHand: 1`), the issue refused while it waits, «سلّم»;
a return with one spoiled (WR-0001 charged by default); Finance's gap change (403), Management's (200); a send with
no slip, «سليمة», the flag and the order card, Operations' «أكّد» (403), the storekeeper's (WS-0002 after the fact);
supplies to a house, no house, a blank in bulk, back 2, back 50; the storekeeper's waste (waits); each role's «اليوم»
counts. Also seen: a send whose slip asks for more than the shelf is refused 409 before it goes; a hand-over return
line that names `itemId` on a one-job slip is refused with a size-and-colour message (an API detail, not the screen).

**Only read:** S2–S7 screens' words, S13 labels, S24 counts (my count call was malformed), S26–S29 returns, kept
pieces and gifts, S30 reports, S31 transfers and refills, the books' entries (`src/ledger.js`), the month lock.

**Not checked:** no browser: no screen was opened, so the drawn panels, their order and phone layout are not
verified here (the components study does that); English texts; several places of ours (the copy has one); the
printed slip; the QR camera; the activity log; Catalogue's own product number.
