# Process map: from a customer's order to delivery, and after

Task `2026-12-04-admin-panel` (the owner: “Make sure you understand the process well”). One of three maps
(order, stock, money). Written by the UX designer for the chief of staff; a critic checks it against the code.
Nothing here is a design yet: it says how the work runs today, how the owner decided it should run, and where
the two differ.

**Commit looked at:** branch `uiux/design-work` at `59a16c5` (it was at `17ace1a` when I began; the commit
between adds only this task's own briefs). Its `src/`, `public/` and `server.js` are the same as the live
commit `384824a` (4 Dec 2026): `git diff 384824a HEAD -- src public server.js` is empty.

**How to read the sources.** `app.js:NNNN` is `src/app.js`; `roles.js` is `src/roles.js`; `notify.js` is
`src/notify.js`; `admin.js:NNNN` is `public/js/admin.js`; `i18n.js:NNNN` is `public/js/i18n.js`; other files
by their own name (all under `public/js/` or `src/`). “Plan” is `docs/no-inhouse/plan.md` (N-1 to N-8, #240).
“W-nn” is `docs/warehouse/decisions.md`. “Pay-28Nov” is `docs/uiux/payment-step-2026-11-28/README.md`.
“Shelves-28Nov” is `docs/uiux/order-gathering-2026-11-28/README.md`. “Q-4Dec” is
`docs/uiux/work/2026-12-04-owner-questions/owner-decisions.md`.

**Words.** Makers are «المطبعة / الورشة» (“printer / workshop”, together “the house” below, the code's own
word). «مورد» (“supplier”) is only a seller. Blanks «خامات سادة», production supplies «مستلزمات إنتاج» and
packaging «تغليف» are three different things. Times are Cairo time.

**Checked by running.** A local copy on an empty data folder (port 4440, stopped afterwards) with one
Operations, one Finance and one Warehouse member, to ask the server who may do what (section 8 lists the
answers). I did not walk the screens again in this pass; the labels are read from the code, line by line.

---

## 1. The process, step by step

Each step: **who**, what **starts** it, **where** (screen and control, the Arabic label as written), what the
person **must see**, what it **changes** (the code's own names), who is **told** and how, and what the **next
person needs**.

### Step 1. The customer places the order

- **Who:** the customer, on the shop. The system makes the order.
- **Starts with:** checkout, «تأكيد الطلب: {amount}» (“Place order”) (`i18n.js:2074`). A way to pay must be
  chosen: `transfer`, `wallet` or `instapay` (`PAY_WAYS`, `app.js:4871`). There is no cash on delivery.
- **Where:** not on the dashboard.
- **Changes:** a new order (`POST /api/orders`, `app.js:4895-5180`). Each item starts `queued`, or `review`
  when it has a reason to be looked at (`app.js:5015-5021`; the reasons: `app.js:1383-1401`). A ready design
  counts as approved by the customer at checkout (`app.js:4955-4962`, `1496`). The payment starts as
  `payment.status = 'awaiting'` with `dueAt` = now + the hold, 24 hours unless Management changed it
  (`app.js:4872`, `4887`); it is `paid` at once only when wallet credit covers all of it (`app.js:4879`).
  Delivery is `standard` (5 working days) or `express` (2), Sunday to Thursday (`src/products.js:4201-4226`).
  The order is `received` (every item `queued`) or `in_review` (`orderStatus`, `app.js:355-362`).
- **Told:** Management gets one WhatsApp message on one number and one email at one address
  (`notify.js:446-470`; the number and address are settings, `notify.js:18-30`). The customer gets an email
  only if they typed an email and email sending is set up (`notify.js:467`). The customer's page shows where
  to send the money and «الطلب محجوز {h} ساعة» (“We hold your order for {h} hours”) (`i18n.js:2029`).
- **On the dashboard:** «اليوم» (“Today”) tile «طلبات لسه ما اتدفعتش» (“Orders not paid yet”) for Finance
  (`i18n-admin-shell.js:146`, `admin-today.js:117`); «الإنتاج» (“Production”) group «مستني الدفع» (“Waiting
  for payment”) (`i18n.js:2054`); «كل الطلبات» (“All orders”) line «الدفع: … طلبات مستنية الدفع ← اعرضهم»
  (`i18n-admin-shell.js:199`, `i18n.js:2301-2305`).
- **Next person needs:** Finance needs the money to arrive. Operations needs the design, in «المراجعة»
  (“Review”), when it has a reason.

### Step 2. The customer pays and uploads the screenshot

- **Who:** the customer. The transfer itself (Vodafone Cash or InstaPay) happens **outside the site**.
- **Where:** the customer's order page: «ارفع صورة (سكرين شوت) من رسالة التحويل:» then «بعتّ التحويل» (“I have
  sent it”) (`i18n.js:2024`, `2027`).
- **Changes:** `payment.status` `awaiting` → `checking`; the picture is kept in `payment.proofs` (up to 10)
  (`app.js:5376-5405`). The picture is read in the background only to suggest the amount; it never confirms
  anything (`app.js:5411-5448`).
- **Told:** Management, on the same one number and one address: «💸 تحويل محتاج مراجعة: الطلب …»
  (`notify.js:535-563`). It does not go to Finance's people by name. On the dashboard: «اليوم» tile «تحويلات
  مستنية مراجعة» (“Transfers to check”) for Finance and Management (`i18n-admin-shell.js:134`,
  `admin-today.js:42`, `115-117`); the pill «تحويل للمراجعة» (`i18n.js:2309`) on the order's row in
  «مستني الدفع» (`admin.js:1927`).
- **Customer sees:** «بنراجع التحويلات خلال ساعات قليلة، والصفحة دي هتقولك.» (`i18n.js:2030`).

### Step 3. Finance checks the transfer and records what arrived

- **Who:** Finance or Management (permission `payments`, `roles.js:66-88`). Operations cannot: the server
  answers 403 (checked by running).
- **Starts with:** the tile or the pill. «راجع الدفع» (“Check the payment”) on the row (`i18n.js:2307`,
  `admin.js:1931`) opens the order's panel.
- **Where:** the payment box in the order's panel (`admin.js:2637-2652`). It shows «صورة التحويل (دوس
  للتكبير)», «طريقة الدفع», «المطلوب» (“Due”), «محجوز لحد» with «فاضل {h} ساعة و{m} دقيقة» (`i18n.js:2321-2327`).
  The person types «المبلغ اللي وصل» (“Amount received”) (`i18n.js:2328`) and presses «سجّل تحويل وصل»
  (“Record a transfer”) (`i18n.js:2330`, `admin.js:2646`). A question follows: «متأكد إن اللي وصل {amount}؟
  المبلغ مش بيتغيّر بعد التأكيد، واسمك بيتسجل جنبه.» (`i18n.js:2340-2341`), with the choice «الفلوس وصلت فين»
  (“Arrived in”) (`i18n-admin-shell.js:67`, `admin.js:3169`).
- **Must see:** the screenshot, the amount due, the time left. **Outside the dashboard:** the money itself,
  in the Vodafone Cash or InstaPay app or its SMS on a phone.
- **Changes** (`recordPayment`, `app.js:5349-5374`): the amount is added to `payment.received` with the
  person's name and the place. When the total reaches the amount due: `payment.status = 'paid'`, `paidAt`,
  and the delivery day is counted again from now. Less: `partial`. More: the extra goes to the customer's
  wallet (see E3 and E4).
- **Told:** the customer by email (`paymentConfirmed` or `paymentPartial`, `app.js:5637-5652`,
  `notify.js:842`, `870`). Operations is told nothing; the paid jobs show in «الإنتاج» group «مستني يتبعت»
  (“Waiting to be sent”) (`app.js:9595-9598`) and in the «اليوم» tile of the same name
  (`i18n-admin-shell.js:126`).
- **Wording to fix (already decided, #259):** the toast still says «اتسجل: الطلب اتدفع ودخل قائمة الطباعة.»
  (“joins the print queue”) (`i18n.js:2348`).

### Step 4. Operations reviews the design (before or after the payment)

- **Who:** Operations or Management (`review.work`). Finance cannot open the screen (403, checked).
- **Starts with:** an item in `review` from the moment of the order, paid or not (the list holds both,
  oldest first: `app.js:1679-1691`). «اليوم» tile «تصميمات مستنية مراجعتك» (`i18n-admin-shell.js:120`);
  «الإنتاج» chip «مستني مراجعتك» (`i18n.js:1805`, `admin.js:1974`).
- **Where:** «المراجعة» → «افتح» → «القرار» (“Decision”): «وافق على الطباعة» (“Approve for printing”)
  (`i18n-review.js:139`, `admin.js:4224`), «اطلب تعديلات من العميل» (“Ask the customer for changes”)
  (`i18n-review.js:140`, `admin.js:4225`), «عدّل التصميم في المحرر» (`i18n-review.js:117`, `admin.js:4240`),
  «ملف طباعة متصلّح» (“Corrected print file”) (`i18n-review.js:151`).
- **Must see:** the proof, the print checks, why it is here (`i18n-review.js:34-43`), the customer's
  comment. **Not shown today:** whether the order is paid (the owner said yes to a paid / waiting mark and
  paid ones first, Q-4Dec question 2, sent as #257; not built).
- **Changes** (`app.js:1692-1775`): approve → `queued` when the customer already approved these exact
  files, else `awaiting_approval` with a new proof link; ask for changes → `changes_requested` (a note is
  required).
- **Told:** the customer by email only (`proofMessage`, `notify.js:718`); with no email nothing is sent, and
  the team copies the link by hand: «للعميل بس: انسخه وابعته له.» (`i18n-review.js:99`).

### Step 5. The customer answers the proof

- **Who:** the customer, on the proof link (`/proof?t=…`).
- **Changes** (`app.js:1635-1675`): approve → `queued` (back to `review` when the print check failed);
  refuse with a comment → `changes_requested`; a new version sent → `review` again, with the reason
  «العميل بعت نسخة جديدة بعد طلب التعديل…» (`i18n-review.js:41`, `app.js:5201-5232`).
- **Told:** for a new version, Management's one number and address (`notify.js:481-502`). For an approval or
  a refusal **nobody is told**: there is no message in that route (`app.js:1635-1675`). A refusal sits in
  `changes_requested`, counted only in the number «مستنية العميل» (`app.js:9746`), the same as when we asked
  the customer.
- **Next person needs:** once approved **and** paid, the job is in «مستني يتبعت».

### Step 6. Operations decides how the piece is made

- **Who:** Operations or Management (`production`).
- **Where:** «الإنتاج», group «مستني يتبعت»; the job's card («التفاصيل والملفات», `i18n.js:1786`). Three ways:
  1. **Whole, to one house:** «إرسال للمطبعة/الورشة» (`i18n.js:1745`, `admin.js:1676`).
  2. **A work plan** «خطة الشغل» (`i18n.js:1819`): the quantity split in up to 10 parts «دفعات», and up to
     5 steps «مراحل» one after another, each coming back to us before the next («كل مرحلة ترجع عندنا قبل اللي
     بعدها», `i18n.js:1859`; `src/plans.js`). Each part of each step is a job of its own.
  3. **A DTF film** «فيلم DTF» (its own screen): pieces of several orders on one film (step 7b).
- **Which house makes which product:** set once in «المطابع والورش» under «مين يطبع كل منتج»
  (`i18n.js:1731`); no house is the main one, the team picks each time (`i18n-admin-tools.js:126`).
- **A plain item** (`kind: 'blank'`, nothing to make) is not sent: its one button is «جاهز للتغليف ✓»
  (`admin.js:1675`; `i18n.js:1795`).

### Step 7a. Operations sends the job to a printer or workshop

- **Who:** Operations or Management (`production`; `POST /api/admin/items/:itemId/send`, `roles.js:195`).
- **Where:** the send panel in the job's card (`admin.js:1231-1278`): «لمين؟» (“To whom?”) with each house's
  price for this job, its jobs out, on-time share and last time (`admin.js:1199-1229`,
  `i18n-admin-tools.js:108`); «الإرسال عبر» واتساب / الإيميل; «الملفات المرسلة»; «هتبقى جاهزة يوم (المعاد
  المتفق عليه)» (`i18n.js:1752`), typed each time; «محتاج عينة: صورة أول قطعة نشوفها إحنا قبل ما يعمل الباقي»
  (`i18n.js:1754`); «ملاحظة للمطبعة/الورشة (اختياري)»; then «إرسال» (`i18n.js:1755`, `admin.js:1273`).
- **Must see:** the customer's day beside the agreed day («العميل لازم يستلم {date}», `i18n.js:1739`) and
  the warning «المعاد ده بعد ما لازم الطلب يوصل للعميل» (`i18n.js:1741`).
- **Outside the dashboard:** the day is agreed with the house first, by phone or WhatsApp. By WhatsApp the
  dashboard only opens a ready message; the person must press send there: «اتفتح واتساب برسالة لـ {house}:
  اضغط إرسال هناك.» (`i18n.js:1758`). The server records `status: 'opened'`, not “sent”
  (`app.js:11946-12125`). By email the server sends it.
- **Changes** (`app.js:11946-12125`): one item (or one job of its plan) per send. A trip is put on the item:
  `house = { state: 'away', step: 'sent', due, needsSample, … }`; the item goes `queued` → `printing`
  (“at a printer or workshop”, Plan §2). The job's price from the house's price list is booked as a job
  charge (`app.js:12072-12093`); with no price on the list it is «من غير سعر».
- **Told:** the house, by the message (files as links that work 30 days). The customer's page changes to
  «بنجهّزه» (`i18n.js:1479`). Finance sees «شغل من غير سعر» on «اليوم» when the list had no price
  (`i18n-admin-shell.js:33`).

### Step 7b. A DTF film: pieces of several orders in one send

- **Who:** today **Management only**. The route `POST /api/admin/dtf-film/send` has no row in
  `roles.js`, so it falls to “Management only” (`roles.js:534`); Operations gets «Your role doesn't include
  this» (403, checked by running), though the button is shown to them (`admin.js:198-262`). Building the
  film PDF is allowed to Operations (`roles.js:218`).
- **Where:** «فيلم DTF» → tick the waiting DTF pieces → «ابعت الفيلم» card: «المطبعة», «الإرسال عبر», «هتبقى
  جاهزة يوم (المعاد المتفق عليه)», «رسالة للمطبعة (اختياري)», «شوف الفيلم PDF», «ابعت الفيلم للمطبعة»
  (`i18n.js:2263-2278`).
- **Changes** (`app.js:12135-12240`): one numbered film `F<n>`, one message. Every piece on it gets a work
  plan «فيلم ← كبس» (film, then pressing; embroidery after when it has one), its film step out at the
  printer, and goes `queued` → `printing`. «كل منتج على الفيلم هيتعلّم إنه عند المطبعة.» (`i18n.js:2277`).
- **Next:** «الكبس خطوة تانية في ورشة» (`i18n.js:2285`): when the film is back, each piece's pressing step
  is sent to a workshop, one piece per send (step 7a).

### Step 8. Our blanks go with the job

Only when the product is set so that the blank is ours. When the house brings it, nothing leaves our shelf
(«الورشة توفّر الخامة السادة» · «مفيش صرف», `i18n-admin-warehouse-out.js:25-26`; N-2). There are two ways today,
and a third that happens by itself.

1. **The hand-over slip «إيصال تسليم خامات سادة» (WS).**
   - **Who:** someone who has both the send panel and the tick «يسلّم للورش ويستلم منها» (`roles.js:48`):
     Management, or an Operations person Management gave the cover tick (`roles.js:59-65`; W-42). Plain
     Operations gets 403 (checked). A person who is only a storekeeper has the tick but cannot open
     «الإنتاج» (the screen needs `production`, `admin-roles.js:50`; 403, checked).
   - **Where:** only from the job's send panel: «📦 إيصال تسليم خامات سادة» (`i18n-admin-warehouse.js:173`,
     `admin.js:1280`) opens the slip in «المخزن» with the house and the day of the send form
     (`admin.js:1300-1305`, the only caller of `admin-warehouse-ws.js:802`). The warehouse says so itself:
     «التسليم بيتعمل من لوحة «ابعت للورشة» في الإنتاج، وإيصاله بيظهر هنا.» (`i18n-admin-warehouse-ws.js:12`).
   - **Changes:** a slip `WS-…`; the blanks are counted at the house's place and stay ours (W-42 to W-45). A
     line asking for more than our shelf holds is refused (W-43).
   - **Told:** the house gets the slip on paper or WhatsApp («اطبع» / «واتساب»,
     `i18n-admin-warehouse-ws.js:35-36`).
2. **The issue note «إذن صرف» (OUT).**
   - **Who:** the storekeeper, or the Operations cover (`i18n-admin-warehouse-out.js:57-58`).
   - **Starts with:** the warehouse's own home «مطلوب النهارده»: «{n} قطعة مدفوعة مستنية صرف للإنتاج»
     (`i18n-admin-warehouse.js:121`, `141-142`).
   - **Where:** «المخزن» → «صرف»: each paid piece with «جاهز للصرف» or «مستني الخامة السادة»; «اصرف» puts it on
     one note in the storekeeper's name; «استلم» names the Operations person who takes the pieces
     (`i18n-admin-warehouse-out.js:18-19`, `27`, `48-55`; `admin-warehouse-out.js:421-429`; W-67).
   - **Changes:** the blank leaves our stock at once, as used for that piece (`src/wh-issue.js:12-14`). The
     note does not say which house it went to.
3. **Neither was done.** The job is sent anyway (never a stop: W-21, W-43). When the piece is marked
   «سليمة ✓» its blank is taken from stock by itself and listed under «اتصرف بدون إذن» for the storekeeper to
   «أكّد» (`i18n-admin-warehouse-out.js:64-69`; `app.js:10125-10134`).

**Hand-off problem:** section 4, hand-off 6. **Decided and not built:** the blanks on one slip with the send
(W-93; section 5, A1).

### Step 9. Following the job while it is at the house

- **Who:** Operations (`production`); anyone with `orders.view` can read it («للقراءة بس», 
  `i18n-admin-house-jobs.js:188`).
- **Where:** «عند المطابع والورش» (“At printers & workshops”): each job with its five steps «اتبعتت ← استلموها
  ← شغالين ← جاهزة للاستلام ← رجعت عندنا» (`i18n-admin-house-jobs.js:78-84`), its agreed day, late or not, and
  each house's record. The steps are moved **by hand by us** («حرّك الشغلانة بإيدك», `:183`): «استلموا
  الشغلانة», «شغالين عليها», «جاهزة للاستلام» (`:176-178`; `HOUSE_STEPS`, `app.js:6480`, `6517`).
- **Outside the dashboard:** the house never touches the dashboard. We learn where the job is by asking:
  «اسألهم على واتساب (رسالة جاهزة)» / «فكّرهم على واتساب (رسالة جاهزة)» (`i18n-admin-house-jobs.js:181-182`). «غيّر المعاد» and «اكتب
  ملاحظة» keep what was agreed (`i18n-admin-house-jobs.js:179-180`).
- **Told:** «اليوم» tiles «متأخرة عند المطابع والورش», «معادها بعد معاد العميل», «عينات وصلت»
  (`i18n-admin-shell.js:138-142`; counts `app.js:9751-9755`).

### Step 10. The piece comes back to us

- **Who:** Operations (`production`).
- **Outside the dashboard:** who collects it and how it travels (a general expense, Plan §2).
- **Where:** «استلمناها» (“It came back”) on the job's row or card (`i18n.js:1964`, `admin.js:1686`), or
  «استلمناها» on «عند المطابع والورش» (`i18n-admin-house-jobs.js:103`). One piece (or one job of a plan) per
  press, also for the pieces of one film.
- **Changes:** the trip `state: 'away'` → `'back'`, `step: 'back'` (`app.js:6461-6474`). The item stays
  `printing`; it moves to the group «رجعت ومستنية الفحص» (“Back, to check”) (`app.js:9596`).
- **Told:** nobody by message; the «اليوم» tile «رجعت ومستنية الفحص» (`i18n-admin-shell.js:136`).

### Step 11. Our blanks come back with it

- **Who:** storekeeper, Management or the Operations cover (`wh.workshop`).
- **Starts with:** the warehouse's own home «مطلوب النهارده»: «{n} تسليم لورش ميعادهم يرجعوا لحد النهارده» →
  «استلم منهم» (`i18n-admin-warehouse.js:121`, `148-150`). Only for blanks that left on a slip (step 8, way 1).
- **Where:** «المخزن» → «استلام من ورشة» (`i18n-admin-warehouse-ws.js:71`): per line «سليم» / «بايظ» / «ناقص» /
  «ما اتستخدمش» (`:77-80`), photos of the spoiled ones, «سجّل الاستلام» (`:95`).
- **Changes:** a note `WR-…`. Good pieces carry on with the order; unused go back on our shelf; spoiled or
  missing make a **gap** that waits for Management in «الموافقات» (“Approvals”) (`i18n-admin-warehouse-ws.js:87`, `97`, `108-113`;
  W-46).

### Step 12. Our check

- **Who:** Operations (`production`).
- **Where:** the job in «رجعت ومستنية الفحص»: «سليمة ✓» (“Fine”) or «فيه مشكلة: يتعاد» (“Problem: redo it”)
  (`i18n.js:1968-1969`, `admin.js:1682`); for a job of a plan, «سليمة ✓» / «فيها مشكلة» in its cell
  (`i18n.js:1844-1845`, `admin.js:2231`), then «خلصت ✓» when every job is checked (`admin.js:1672`).
- **Must see:** the approved design beside the real piece (the real piece is in the hand, not on screen).
- **Changes, fine** (`app.js:10027-10160`): `printing` → `printed` (only when the trip is `back` or the plan
  is all done: `backFirst`, `app.js:10078`); our blanks are taken from stock, less what a slip already
  handed over (`app.js:10126-10134`); the trip ends; the shelf is settled (step 14).
- **Changes, problem:** see E12.
- **Told:** the toast says where to put it: «{name} خلص. حطّه على رف {shelf}. طلب {n}: {done} من {of} خلصوا.»
  (`i18n.js:1932`), with «تراجع» (“Undo”) (`i18n.js:1804`). The customer's page: «جاهز، وبنغلّفه»
  (`i18n.js:1480`).

### Step 13. A plain item (nothing to make)

- **Who:** Operations marks «جاهز للتغليف ✓» (`i18n.js:1746`, `admin.js:1675`); the storekeeper issues it:
  «اصرف» on an «إذن صرف» (“issue note”) to «ترابيزة التغليف عندنا» (`i18n-admin-warehouse-out.js:27`, `45`,
  `59`).
- **Changes:** `queued` → `printed` directly (made by nobody, `app.js:10022`). Marked done before it was
  issued, it is taken from stock by itself and listed under «اتصرف بدون إذن» for the storekeeper to «أكّد»
  (`i18n-admin-warehouse-out.js:64-69`).

### Step 14. The shelf: gathering an order's pieces

- **Who:** the system gives the shelf; Operations puts the piece on it.
- **Rule** (Shelves-28Nov; `app.js:6403-6459`): an order of two pieces or more gets the lowest free shelf
  when its first piece is `printed`; a single-piece order gets none; 20 shelves unless Management changed
  the number («غيّر العدد», Management only, `admin.js:1733`).
- **Where:** «الإنتاج» → «تجميع وشحن الطلبات» (“Gather and ship orders”) (`i18n.js:1903`): each order as a
  card, «كمل {done} من {of}» or «{done} من {of}», «رف {n}», each piece «✓ على الرف» or where it still is
  (`admin.js:1698-1727`). An order waiting says «الطلب بيتشحن لما كل القطع تخلص.» (`i18n.js:1920`).
- **Told:** «اليوم» tiles «طلبات جاهزة للشحن» and «طلبات مستنية قطعة» (`i18n-admin-shell.js:129`, `144`).

### Step 15. Packing

- **Who:** Operations (the dashboard has no “packer” role).
- **Where:** on a complete order, «قائمة التعبئة» (“Packing list”) (`i18n.js:1924`, `admin.js:1724`): the
  shelf, the number of pieces, the address and mobile, each piece as a tick, the gifts, «اطبع القائمة», and
  «اطبع كارت الهدية» when a gift has a message (`admin.js:1747-1775`). The ticks are not saved.
- **The one handwork at our place, «لزقها لي»** (“stick it on for me”, owner 3 Dec, #240 comment of
  3 Dec 21:02): see E23.
- **Packaging** (boxes, bags, tape) leaves stock on its own note «صرف تغليف»
  (`i18n-admin-warehouse-out.js:75`), not per order.
- **Not in the dashboard:** “packed”. There is no packed state; an order goes from complete to shipped.

### Step 16. Shipping

- **Who:** Operations or Management (`orders.work`, `roles.js:160`).
- **Where:** «سجّل الشحن (شركة ورقم التتبع)» on the complete order (`i18n.js:1923`, `admin.js:1724`) opens the
  order's «الشحن والدفع» box: «شركة الشحن», «رقم التتبع», «لينك التتبع», «الاستلام المتوقع», then «سجّل إنه
  اتشحن» (“Mark shipped”) (`i18n-admin-shipping.js:22-30`, `admin.js:2879`). With no tracking number it asks
  first: «لسه مفيش رقم تتبع. تسجّل إنه اتشحن برضه؟…» (`i18n.js:2412`).
- **Outside the dashboard:** booking the courier, the label, the pick-up.
- **Changes** (`app.js:6817-6871`): refused while unpaid (`notPaidYet`), in review (`notApproved`), or any
  piece not `printed` (`notMadeYet`, #245). Else every item → `shipped`, `shipment.shippedAt`, the shelf is
  freed, and the sale is booked.
- **Told:** the customer by email «طلبك في الطريق» (`i18n-admin-shipping.js:44`). With no email, the box
  says: «العميل ما كتبش إيميل: ابعتله رقم التتبع واتساب أو تليفون.» (`:40`).

### Step 17. Delivered

- **Who:** Operations or Management, by hand.
- **Where:** «سجّل إنه اتسلّم» (“Mark delivered”) in the same box (`i18n-admin-shipping.js:31`,
  `admin.js:2882`); «لسه ما اتسلّمش» undoes it (`i18n-admin-shipping.js:32`).
- **Outside the dashboard:** how we learn it arrived (the courier's site, a call).
- **Changes:** `shipment.deliveredAt`; the order is `delivered` (`app.js:355-362`). The customer can report a
  problem from the day the order ships; the 7 days to do it count from this mark. Not marked, the report
  stays open with no end (`HELP_DAYS`, `app.js:474`, `483-498`).
- **Already decided:** “Every order is marked delivered in the end, even late” (Management, 30 Nov, on QA #93,
  as the code's own note says, `app.js:488-490`). A shipped order past its expected day shows as «متأخرة» in
  «كل الطلبات» and on «اليوم» until someone marks it (`admin-order-filters.js:166-168`, `app.js:9743`).

### Step 18. After delivery

- The customer can report a problem until 7 days after the delivered mark (E20). A piece can come back (E21),
  or the whole parcel when the courier could not deliver it (E28). Money can be given back (E19). The house's
  invoice and paying the house belong to the money map.

---

## 2. The things that move, and the life of each

“Dead end” = a state the thing can stay in with nobody told and no screen listing it.

| # | Thing | Its states, by the code's names → what the screen says (Arabic · English) | Who can move it | Dead ends |
|---|---|---|---|---|
| 1 | **Order** (`orderStatus`, `app.js:355-362`) | `received` → «جديدة» · New; `in_review` → «محتاجة مراجعة» · Needs review; `in_production` → «قيد التنفيذ» · In production; `shipped` → «تم الشحن»; `delivered` → «تم التسليم»; `cancelled` → «اتلغى» (`i18n-admin-shipping.js:7-11`, `i18n-review.js:9`). The orders list adds its own stages from the items: `customer` «مستنية العميل», `ready` «جاهزة للشحن», `late` «متأخرة» (`admin-order-filters.js:152-181`, `i18n-admin-shipping.js:72-81`) | Nobody moves it by hand: it follows its items, its shipment and its cancel | None by decision: `delivered` is set only by hand (step 17); an order nobody marks stays `shipped`, shows as «متأخرة», and keeps its problem reports open with no end. A parcel that came back undelivered has no state at all (E28) |
| 2 | **Payment** (`order.payment`) | `awaiting` → «مستنية الدفع» · Waiting for payment; `checking` → «تحويل للمراجعة» · Transfer to check; `partial` → «وصل {got}، فاضل {left}»; `paid` → «مدفوع»; `expired` → «ملغي: ما اتدفعش» · Cancelled: not paid; plus `approvalWaiting` → «مستني موافقة الإدارة» (`i18n.js:2308-2312`, `2325`; `app.js:5349-5374`, `5741-5766`, `9635-9639`) | Customer: uploads the screenshot. Finance or Management: record, «ما وصلش». Management only: take an amount back (`roles.js:182`), approve an amount more than 5% over. The system: lapse | `checking` with a screenshot nobody opens in time: the order cancels itself at the hold's end like any unpaid one, and leaves Finance's count (E27) |
| 3 | **Order item = the piece / the job** (`item.status`; `ITEM_STATUSES` `app.js:136`, `REVIEW_STATUSES` `app.js:138`) | `review` → «محتاجة مراجعة»; `awaiting_approval` → «في انتظار موافقة العميل» · Waiting for customer; `changes_requested` → «مطلوب تعديلات» (`i18n-review.js:6-8`); `queued` → «في الانتظار» · Queued, in the group «مستني يتبعت»; `printing` → «بيتعمل» · In progress, shown as «عند المطبعة/الورشة» or «رجع من المطبعة/الورشة: محتاج فحص»; `printed` → «خلص» · Done / «جاهز للشحن»; `shipped` → «تم الشحن» (`i18n.js:1982-1989`, `1949`, `1966`). The customer reads «هنبدأ فيه قريب», «مستني الدفع», «بنجهّزه», «جاهز، وبنغلّفه», «اتشحن» (`i18n.js:1475-1481`) | Operations and Management (`review.work`, `production`, `orders.work`). The customer, on a proof | `changes_requested` after the customer refused a proof (step 5); `awaiting_approval` when the customer never answers: no reminder is sent, the team can «وافق» for them with a note (`i18n-review.js:149`) |
| 4 | **Proof and approval** (`item.approvals[]`, `proofToken`, the design's version) | Each line of «سجل الموافقات»: «وافق», «طلب تعديلات», «اتراجع واتوافق عليه للطباعة», «العميل بعت نسخة جديدة», «رفع ملف متصلّح», «بعت لينك البروفة تاني», «رجعت للمراجعة», «إبداع عدّلها في المحرر» (`i18n-review.js:89-97`) | Customer; Operations; Management alone for printing our own edit without asking (`roles.js:153`: held in «الموافقات» for anyone else) | None of its own |
| 5 | **Trip at a house** (`item.house` or a plan job's `house`) | `state: 'away'` with `step`: `sent` → «مستني تأكيدهم», `received` → «استلموا الشغلانة», `working` → «شغالين عليها», `ready` → «جاهزة للاستلام»; `state: 'back'` → «رجعت، مستنية الفحص» (`i18n-admin-house-jobs.js:55-59`; `app.js:6461-6480`). Marks: late «متأخرة: معادها كان {date}», «مستنية العينة», «العينة وصلت: شوفها», «الطلب اتلغى: كلّمهم يوقفوا ورجّع حاجتنا» (`i18n.js:1960-1962`, `i18n-admin-house-jobs.js:40`, `61`) | Operations and Management (`production`), all by hand | `sent` when the WhatsApp message was opened but never sent (step 7a): it reads “waiting for them to confirm” |
| 6 | **Work plan and its jobs** (`item.plan`: parts × steps, `src/plans.js`) | A job: «لسه ما اتبعتتش», «جاهزة تتبعت», «مستنية المرحلة {n} ترجع», «اتبعتت، مستنية تأكيدهم», «رجعت: افحصها», «رجعت واتفحصت ✓», «هتتعمل تاني: {why}» (`i18n.js:1833-1848`) | Operations and Management. The plan cannot be changed once a job went out («اتبعتت كاملة: تتقسم بعد ما ترجع», `i18n.js:1825`; `app.js:6601-6620`) | None seen |
| 7 | **DTF film** (`F<n>`; each piece keeps `filmBatch`) | Built (a PDF) → sent → each piece «على الفيلم {id}» (`i18n.js:2291`) | Build: Operations. Send: Management only today (step 7b) | The film itself has no state after sending: it is followed piece by piece |
| 8 | **Job charge** (`db.jobCharges`, `app.js:12072-12093`) | Priced from the house's list, or «من غير سعر»; amount 0 and `redo: true` when made again at the house's cost | Made by the send. Corrected by Finance (the money map) | An unpriced charge waits on Finance's «شغل من غير سعر» tile |
| 9 | **Blanks hand-over (WS), what came back (WR), the gap** (`src/wh-house.js`) | Slip: handed over → «لسه عند الورشة» → «رجع كله»; or «اتلغى». Gap: «مستني الإدارة» → «اتقرر» (`i18n-admin-warehouse-ws.js:67-68`, `100-104`) | Storekeeper, Management, the Operations cover. The gap: Management only (`roles.js:384`) | Blanks at a house with no return recorded stay “still at the workshop” |
| 10 | **Issue note «إذن صرف» (OUT)**: a paid piece's blank given to a named Operations person, or a plain piece to our packing table (`src/wh-issue.js:12-14`, `50`); **«اتصرف بدون إذن»** | «جاهز للصرف», «مستني الخامة السادة», «في الإذن ✓»; used without a note → «أكّد» (`i18n-admin-warehouse-out.js:18-31`, `64-69`) | Storekeeper, Management, the Operations cover | Zero stock never stops the work (W-21): the count goes below zero until a delivery. The note does not say which house the blank went to |
| 11 | **Shelf** (`order.shelf`, `order.shelfWanted`) | «رف {n}»; «مستني رف فاضي»; for a cancelled order «ملغي: فضّي رف {shelf} (طلب {n})» until «فضّيته» (`i18n.js:1907-1908`, `1947-1948`) | The system gives and frees it; Operations confirms an emptied shelf (`roles.js:214`); Management sets how many (`roles.js:216`) | All shelves taken: the piece is kept “with the order” with no place named (`i18n.js:1934`) |
| 12 | **Shipment** (`order.shipment`) | Courier, tracking number, link, expected day; `shippedAt` → «اتشحن {date}»; `deliveredAt` → «اتسلّم {date}» (`i18n-admin-shipping.js:49-50`) | Operations and Management (`orders.work`) | As thing 1 |
| 13 | **Problem report** (`order.problems[]`) | `new` → «جديدة»; `looking` → «بنراجعها»; `solved` → «اتحلت» with the end `remade` «اتعملت تاني», `refunded` «رجّعنا الفلوس», `none` «مفيش حاجة تتعمل» (`i18n-admin-problems.js:14-23`; `app.js:476`, `5571-5628`) | Customer opens it. Operations and Management answer (`roles.js:171`); the refund needs Finance or Management | A refund asked by a team member waits for Management while the report stays open |
| 14 | **The new piece after a problem** (`item.again`, `app.js:500-505`) | `making` → «بتتعمل تاني في الإنتاج»; `ready` → «خلصت وجاهزة للشحن»; `shipped` → «اتشحنت يوم {date}»; `delivered` (`i18n.js:2374-2384`) | Operations and Management (`roles.js:161`) | None seen |
| 15 | **Refund** (`order.refunds[]`) | «اترجع {amount} يوم {date} عن طريق {who}» (`i18n.js:1463`); before that, on a cancelled paid order, «لسه لازم يرجع: {amount}» (`i18n.js:1628`) | Finance (held for Management) or Management (`roles.js:179`); only Management removes one (`roles.js:183`) | A cancelled paid order nobody refunds: see E19 |
| 16 | **Wallet credit** (per mobile number) | Entries: «زيادة في تحويل الطلب رقم {n}», «جزء اتدفع من الطلب رقم {n} واتحفظ», «رجع من الطلب رقم {n} (ما اتدفعش في وقته)», «رجع من الطلب رقم {n} (اتلغى)», «اتخصم من طلب», «من الإدارة» (`i18n.js:2060-2068`) | The system; Management only by hand (`roles.js:189`) | Credit the customer cannot spend: see section 5, B6 |
| 17 | **Approval request** (`db.approvals`) | `pending` «مستني», `approved` «اتوافق عليه», `rejected` «اترفض», `cancelled` «اتلغى», `failed` «اتوافق عليه ومتنفذش» (`i18n-admin-roles.js:83-87`) | Asked by a team member; decided by Management | `failed`: approved but not done (for example the order changed meanwhile) |
| 18 | **Customer return note (RT)** (`src/wh-control.js:422-447`) | A plain piece: each line `stock` «يرجع المخزن», `waste` «هالك», `sample` «يتشال عينة». A made piece: `decide` «تستنى قرار الإدارة» (the note `waiting`) → `kept` «اتحفظت منتج جاهز» or `waste` (`i18n-admin-warehouse-in.js:155-171`) | Whoever takes returns (tick «يستلم مرتجعات العملاء», `roles.js:49`); the decision is Management's alone (`roles.js:375`) | A made piece whose blank was not ours cannot be recorded at all: see E21 |
| 19 | **Returned ready-made piece** «منتج جاهز (مرتجع)» (account 1345, W-95) | On the shelf → used for a matching paid order («استخدم القطعة الجاهزة», `i18n-admin-warehouse-out.js:30`) → or given as a gift → or «هالك» | Storekeeper issues it; Management decides waste | A piece with a customer's own design can never match a new order: the match is by the ready design it came from (`src/wh-control.js:590-600`) |
| 20 | **Gift from Management** (`item.gift` or `order.extras[]`, `app.js:6921-7094`) | «هدية»; «(مفاجأة)» hidden from the customer until delivery (`i18n.js:2385-2387`) | Management only (`roles.js:164`), until the order ships (`giftTooLate`) | None seen |

---

## 3. The exceptions, each as a whole cycle

For each: the path, who decides, where it shows, and where it gets stuck or cannot be seen today.

**E1. The money never arrives.** Every 5 minutes, and whenever an order screen is opened, the system looks for unpaid orders past their hold
(`app.js:5794`, `980`). It cancels them by itself: `cancelled = { by: 'system', reason: 'notPaid', auto: true }`,
`payment.status = 'expired'`, the pieces go back to the shop's count, any used credit goes back
(`app.js:5741-5766`). One reminder email goes 6 hours before (`app.js:5772-5792`). The customer is emailed
and sees «الطلب اتلغى» with «اطلبه تاني» (`i18n.js:2046-2050`). Nobody decides. The team sees «ملغي: ما اتدفعش»
on the order. **Stuck:** if the design was reviewed meanwhile, that work is lost; Review does not say which
orders are unpaid (decided, not built: #257). The same lapse happens to an order whose screenshot is still
waiting to be checked: E27.

**E2. A screenshot came, but the money is not there.** Finance presses «ما وصلش» (`i18n.js:2333`,
`admin.js:2647`) and confirms «تقول للعميل إن التحويل لسه ما وصلش؟ الطلب هيفضل محجوز لحد آخر وقته.»
(`i18n.js:2334`). `payment.notFound` is set and `checking` goes back to `awaiting` (or `partial`)
(`app.js:5653-5664`). The box then reads «اتقال للعميل «لسه ما وصلش» يوم {date}.» (`i18n.js:2335`). **Not
seen:** no message is sent in that route; the customer learns it only by opening the order page
(«مالقيناش التحويل لسه», `i18n.js:2035-2036`). Then E1 if they do nothing.

**E3. Less than the amount due.** Recorded as it is: `partial`, and the customer gets a fresh hold counted
from the first payment (`app.js:5349-5374`; hint «أقل من المطلوب… الطلب مش هيتطبع، والعميل معاه {h} ساعة جديدة
يكمّل.», `i18n.js:2337`). The customer is emailed and sees «وصلنا {got} · فاضل {left}» (`i18n.js:2032`).
Never completed: the order cancels itself and the part paid becomes wallet credit, not sent back
(`app.js:5741-5766`; Pay-28Nov). Nobody decides.

**E4. More than the amount due.** Up to 5% over: paid, and the extra becomes credit («الـ{extra} الزيادة هتتحفظ
رصيد في محفظة العميل.», `i18n.js:2338`). More than 5% over (`OVER_LIMIT`, `app.js:5280`): the button turns
into «ابعته للموافقة» and nothing counts until Management approves in «الموافقات» (`i18n.js:2339`, `2350`;
`app.js:8630-8645`). The order stays unpaid meanwhile, with the pill «مستني موافقة الإدارة». **Stuck:** the
order's hold keeps running while it waits for Management, and the order can cancel itself meanwhile (E27).

**E5. The money comes late, or with no screenshot.** With no screenshot: «لو الفلوس وصلتك من غير صورة، سجّلها
من هنا برضه.» (`i18n.js:2316`). After the order cancelled itself: «رجّع الطلب وسجّل التحويل» brings it back
and records it (`i18n.js:2359`, `admin.js:2646`), or Management alone can «سجّله رصيد للعميل»
(`i18n.js:2361`, `admin.js:2651`). **Not seen:** nothing links a late transfer to its order; someone must
recognise the sender.

**E6. An amount recorded by mistake.** No correcting (Pay-28Nov). Management alone can «شيل التسجيل»
(`i18n.js:2343-2345`); the order waits for its money again with a fresh hold (`app.js:5700-5732`).

**E7. Changes to the design.** Operations asks («اطلب تعديلات من العميل») or the customer refuses the proof.
The item is `changes_requested`; the customer gets a link to edit and send again; back in `review`; approved
→ a new proof → the customer approves → `queued` (steps 4 and 5). «اطلب تعديلات من العميل» is not offered for kids' books and photo
sets (`admin.js:4225`). The team can also fix it themselves: a corrected file
(«ملف طباعة متصلّح»), our own edit in the editor, a better photo sent “by WhatsApp, for example”
(`i18n-review.js:101`). Printing our own edit without asking the customer is Management's decision
(`i18n-review.js:118-120`). **Stuck:** a refusal by the customer and a silent customer (thing 3).

**E8. Sent back to Review after the customer approved.** On a job's card, «في مشكلة في الملف ده؟» → «رجّعها
للمراجعة» with the reason (`i18n-review.js:156-164`, `admin.js:1820`). Allowed from `queued` **and from
`printing`** (`app.js:1710`), so also while the job is at a house. The card then warns «اتبعتت لـ {house} يوم
{date}: بلّغهم يوقفوها.» and «كانت على فيلم DTF رقم {film}: متستخدمش الفيلم ده ليها.» (`i18n-review.js:165-166`).
**Outside the dashboard:** telling the house to stop. **Differs from the plan:** see section 5, B2.

**E9. A sample first.** Asked by the customer when approving the proof at checkout, for more than one copy
(«نفّذوا عينة واحدة الأول (بتزوّد حوالي يومين)», `i18n-proof.js:115-116`; `app.js:5013`; 2 working days more,
`app.js:4713`), or ticked by us on the send («محتاج عينة»). A customer's wish sends the piece to Review with
the reason «العميل عايز عينة مطبوعة الأول» (`i18n-review.js:42`), puts the pill «🧪 عينة الأول» on the job, and
starts the send panel's tick as ticked (`admin.js:143-149`, `1172`). The house sends a photo of the first
piece **to us outside the dashboard**; we add it («ضيف صورة العينة») and answer «العينة تمام ✓» or «العينة فيها
مشكلة» with the reason, which goes to them «على واتساب» (`i18n-admin-house-jobs.js:156-166`). Until it is fine,
«استلمناها» is greyed: «مستنيين نقول إن العينة تمام» (`i18n.js:1965`, `admin.js:1685`). **The customer's part is
outside the dashboard:** the job's note tells the team «…راجعها (ابعتله صورة)…» (“check it (send them a
photo)”, `i18n.js:1318`), but nothing sends the photo or records what the customer answered.

**E10. The house is late.** Late = past the agreed day and not «جاهزة للاستلام» (`app.js:9752`). It shows on
«اليوم» («متأخرة عند المطابع والورش»), on the job's row and on the house's record («في المعاد {p}٪»). The
team reminds them on WhatsApp and can «غيّر المعاد». **Nobody tells the customer:** no message exists for a
late order; the order only turns «متأخرة» for the team (`admin-order-filters.js:166-168`).

**E11. Express.** Paid for 2 working days from the confirmed payment (`src/products.js:4201`; Pay-28Nov; the
owner keeps 2 days on every product, 4 Dec). Express jobs come first in «مستني يتبعت» with «⚡ شغل سريع مستني:
{n}…» (`i18n.js:1315`, `admin.js:2015`), first in gather and ship (`app.js:9626-9627`), and the message to
the house says «⚡ طلب سريع: لازم يوصل للعميل لحد …» (`src/dispatch.js:129`). **Tight by design:** review, send,
the house's work, the way back, our check, packing and the courier all sit inside the 2 days. The send
panel only warns when the agreed day is after the customer's day (`i18n.js:1741`); the «اليوم» tile «معادها
بعد معاد العميل» counts them (`app.js:9754`).

**E12. A problem at our check: made again.** «فيه مشكلة: يتعاد» asks «إيه المشكلة فيه؟» and «على حساب مين؟»
(`i18n.js:1970-1977`, `admin.js:4827-4832`). Default «على حساب المطبعة/الورشة: تتعاد ببلاش، والخامة اللي باظت
على حسابهم»; «علينا إحنا (غلطتنا، زي الملف): للإدارة بس» is offered to Management only (`admin.js:2757`;
`app.js:10112-10122`; Plan N-3). The item goes back to `queued` with `redo = { reason, pays, houseName }`;
its row says «يتعاد: رجع فيه مشكلة». It is sent again by hand (step 7a); at the same house and “house pays”,
the new charge is 0 (`app.js:12072-12093`). **Outside the dashboard:** telling the house what was wrong (the
reason is kept with the job but no message is made for it). **Half done:** the choice only makes the second
trip free. Our spoiled blank is charged to the house only through the slip's return and Management's
decision on the gap (step 11); with no slip, nothing records the spoiled blank.

**E13. Our blanks spoiled or missing at the house.** Step 11 → the gap goes to «الموافقات»: «قرار كل فرق
للإدارة دايمًا» (`i18n-admin-warehouse-ws.js:110`). Management chooses, whole or piece by piece: the house
pays, or our waste (`src/wh-house.js:391-422`). Until then «القطع دي محسوبة عند الورشة» (`i18n-admin-warehouse-ws.js:113`).
**Decided differently:** W-93 (3 Dec) charges the house at once by default, in one decision with the job's
card; not built (section 5, A1).

**E14. No blank on our shelf.** Never a stop (W-21): the job's warehouse line says «مستني الخامة السادة» and
«في قائمة الشراء»; «اصرف برضه» issues it anyway and the count goes below zero
(`i18n-admin-warehouse-out.js:19-21`, `29`, `32`).

**E15. Every shelf is taken.** «الرفوف كلها مليانة ({count}).» with the orders waiting longest
(`i18n.js:1941-1946`, `admin.js:1736-1739`); the finished piece gets «خلّيه مع طلب {n} لحد ما رف يفضى.»
(`i18n.js:1934`). Management can raise the number.

**E16. One piece holds the order.** An order ships only when all its pieces are finished (Shelves-28Nov).
The card says «مستني قطعة واحدة {since}» («من {n} أيام») and where that piece is (`i18n.js:1913-1919`,
`admin.js:1708-1714`). There is no way to ship part of an order (`notMadeYet`, `app.js:6817-6871`).

**E17. Cancel, at each stage.** The customer has no cancel button at any stage (no such route; the routes a
customer has: `app.js:5201-6131`). «إلغاء الطلب» is in the order's panel for Operations and Management while
the order is not shipped (`admin.js:2901`); a team member's cancel waits for Management in «الموافقات»
(`roles.js:177`). A reason is required; the customer's page only says it was cancelled.

| When | What the cancel does | What is left to people |
|---|---|---|
| Not paid | Stock count back, credit back, email (`app.js:7095-7118`) | Nothing |
| Paid, nothing sent | The same. **No refund is made by itself** | Finance must refund (E19) |
| A job is at a house | The form warns «فيه شغل عند {house} دلوقتي ({n}): كلّمهم يوقفوا ورجّع حاجتنا. هيفضل في «عند المطابع والورش» لحد ما يرجع.» (`i18n.js:1438`, `admin.js:3313-3319`; #120). The job stays on that screen, marked, until «استلمناها» | **Phone or WhatsApp** to stop the house; collect our blanks and the piece; the house's charge stays owed («طلبات اتلغت بعد ما اتعملت», `i18n-admin-shell.js:54`) |
| Pieces already made | The form adds a tick «القطع اللي اتعملت ترجع الرف كمان (ينفع تتباع تاني)» (`i18n.js:1443`, `admin.js:3312`), which puts them back in the product's count (`app.js:4115-4127`) | What happens to the made piece is not written anywhere (question 2) |
| On a shelf | «ملغي: فضّي رف {shelf} (طلب {n})» until «فضّيته» (`admin.js:1741`) | Empty the shelf |
| Shipped | Refused (`cancelShipped`) | A return (E21) |

Management alone can «رجّع الطلب للشغل» (bring it back) (`i18n.js:1458`, `roles.js:178`).

**E18. Shipped or delivered by mistake.** «لسه ما اتسلّمش» undoes delivered (`i18n-admin-shipping.js:32`). A
shipped piece set back to be made again takes the order off “on its way” (`app.js:10103`). The
customer was already emailed; nothing takes that back.

**E19. Refund.** «سجّل استرجاع فلوس» in the order's panel, for a paid order: the amount (up to what was paid
in cash, less what was already given back), «اترجعت منين» (which cash place), a note (`i18n.js:1446-1463`,
`i18n-admin-shell.js:68`; `app.js:6912-6918`, `7155-7171`). **Outside the dashboard:** sending the money back. Finance's
refund waits for Management (`roles.js:179`). The customer is emailed (`notify.js:968`). **Where it gets
lost:** after a cancel, nobody is told a refund is due. The order's own panel says «لسه لازم يرجع: {amount}»
(`i18n.js:1628`, `admin.js:2898-2900`) and «الحسابات» shows one total «لازم يرجع» with «طلبات مدفوعة واتلغت،
لسه فلوسها مارجعتش» (`i18n.js:1624-1625`, `admin-accounts.js:256`), with no list of which orders, and no
tile on «اليوم». (The books keep the amount in account 2320 «مبالغ مستحقة للعملاء» until it is given back:
`docs/accounting/decisions.md`, D-13; the money map.) The customer's page meanwhile promises «اللي دفعته هيرجعلك، وهنتواصل معاك بخصوصه.»
(`i18n.js:2020`).

**E20. The customer reports a problem after delivery.** From the day the order ships until 7 days after the
delivered mark (`app.js:483-498`) the customer can report, per piece or for the whole order: «الطباعة مش زي التصميم», «وصلت مكسورة أو فيها
عيب», «مقاس أو لون غلط», «قطعة ناقصة», «حاجة تانية», with photos (`app.js:5457-5508`). Management is told on
its one number and address (`notify.js:567-594`); the «اليوم» tile «مشاكل من العملاء» shows for Operations,
Finance and Management, with «فاتها يوم» after a working day with no answer (`admin-today.js:70`,
`i18n-admin-problems.js:101-109`). In «مشاكل العملاء» the team sees the photos beside the approved design
and can:
- «رد على العميل» (shown on the order page, and emailed) or «رد على واتساب» (`i18n-admin-problems.js:57-60`, `70`);
- «اعملها تاني»: the piece goes back to `queued` with the reason, the first try's blanks become **our**
  waste, the report is solved (`admin-problems.js:626-635`; `app.js:10093-10100`). The new piece is then
  sent, checked, and shipped and delivered on its own («سجّل إنها اتشحنت», «سجّل إنها اتسلمت»,
  `i18n.js:2378-2379`); the customer is told once and gets 7 more days;
- «رجّع فلوس» (Finance or Management only; a team member's waits for Management, and the report stays open)
  (`admin-problems.js:657-683`);
- «اقفلها من غير إجراء» with a reason: «اتحلت على واتساب», «العميل قال خلاص», «مش من الطباعة ولا من عندنا»,
  «حاجة تانية» (`i18n-admin-problems.js:90-93`).

**Not decided:** who pays for this remake when the fault is the house's. It is always ours today (the main
chat settled it so, “for our own mistakes”: Plan §2, “Remakes”): the question «على حساب مين؟» is not
asked here, no redo is recorded against the house, and the new job is charged in full
(`app.js:10112-10122` runs only for a job in the `back` state; question 1). **The bad piece does not
come back:** the customer is told «مش محتاج ترجّع القطعة» (`i18n-help.js:19`). So the house never sees it; all
we hold against a house is the customer's photos.

**E21. A piece comes back from a customer.** Not because of a problem report (the customer keeps a faulty
piece, E20): a parcel refused or not delivered (E28), or a piece the customer chose to send back.
«المخزن» → «مرتجع من عميل» → «سجّل مرتجع»: the order number, which piece, how many, and why (the hint: «مثلًا
العميل رفضه») (`i18n-admin-warehouse-in.js:144-183`). Only once the order shipped or was cancelled
(`src/wh-control.js:424`; W-51).
- A **plain** piece: «يرجع المخزن» at its own cost, «هالك», or «يتشال عينة».
- A **made** piece never goes back as a blank: «ترجع خامة سادة (مش متاح: القطعة مطبوعة)»; it «تستنى قرار
  الإدارة» (W-95). Management sees «مرتجعات مستنية قرارك» on «اليوم» and decides in «الموافقات»: «احتفظ بيها
  كمنتج جاهز» (account 1345, at blank + the house's charge) or «هالك» (`i18n-admin-shell.js:35-36`,
  `admin-warehouse-decide.js:14`, `324`; `roles.js:375`).
- A kept piece: when a paid order asks for the same ready design, product, colour and size, the job's
  warehouse line says «فيه قطعة جاهزة مرتجعة مطابقة ✓» and «استخدمها بدل ما تتبعت للمطبعة: {pcs}» → «استخدم القطعة
  الجاهزة», and the order goes straight to packing (`i18n-admin-warehouse-out.js:23-24`, `30`, `60-61`). Or
  Management gives it as a gift (E22). It is never sold at a discount.
- **Dead end:** the return can be recorded only for what the piece took **from our stock**. A made piece
  whose blank the house brought answers «القطعة دي ما خدتش حاجة من المخزن» and cannot be recorded
  (`src/wh-control.js:426-427`, `src/warehouse-routes.js:134`).
- **Not linked:** a return is not tied to the customer's problem report or to a refund; each is recorded in
  its own screen by a different person.

**E22. A gift.** Two different things:
- **Management's free gift on an order** (built): «أضف هدية» in the order's panel, until it ships: a free copy
  of one of the order's pieces (a real job, made like any other, price 0) or an extra from stock, with a
  card message and «(مفاجأة)» (`admin.js:2822`; `app.js:6921-7094`; Management only). The gather card and
  the packing list mark it «هدية» and print the card (`admin.js:1711-1715`, `1754-1756`).
- **A customer's order sent to someone else as a gift** (not built, not decided): the delivery name and
  address can be anyone's, but nothing marks the order as a gift.

**E23. «لزقها لي».** A UV DTF wrap ordered with the choice «لزقها لي على كوباية من نفس الأوردر» (+40 EGP,
`src/products.js:3461-3469`) must have a plain glass of its size in the same order, one glass per wrap; the
checkout refuses otherwise (`app.js:4059-4079`). The wrap is made at a printer like any piece. The glass is a
plain item: «جاهز للتغليف ✓». At packing **we** stick the wrap on the glass (owner, 3 Dec). **Where the
packer learns it:** only two places: the note on the plain glass's job card («…لو فيه ستيكر UV DTF في نفس
الأوردر مكتوب عليه "لزقها لي"، الزق الستيكر على الكوباية دي الأول.», `i18n.js:2096`), which is the same note
on every plain item; and the wrap's size text, which carries the choice's name (`app.js:4218-4222`,
`admin.js:832`). **Not seen:** the gather card and the packing list do not say “stick this on that”, and
nothing records that it was done.

**E24. Pieces of one film come back.** Each piece on a film is its own job at the printer: «استلمناها», the
check and the pressing send are done piece by piece (step 7b, step 10). A film of 7 pieces is 7 presses of
each. No screen shows “film F12” as one thing after it is sent.

**E25. Sent to the wrong house, or sent again.** «ابعت تاني» asks first («تبعت الشغلانة دي تاني؟ (ملف
متصلّح، أو مطبعة أو ورشة تانية.)», `i18n.js:1743-1744`, `admin.js:1324`). **Outside the dashboard:** calling
the first house off.

**E26. The customer gave no email.** Every message to a customer is an email (`notify.js:815-832`). With no
email, or with email sending not set up, the customer is told nothing by the system at any step; the
dashboard says so only at shipping (step 16) and at the proof link (step 4).

**E27. The hold ends while a screenshot is still waiting.** Uploading the screenshot does not stop the
clock: the hold's end stays where it was (`app.js:5386-5398`). The reminder email 6 hours before still goes,
and says «لسه ماوصلناش تحويلك» (“We haven't received your transfer yet”) (`app.js:5772-5781`, `notify.js:957`).
At the hold's end the order cancels itself like any unpaid one (the test is only “not paid”, `app.js:5743`);
the customer is emailed that it was cancelled, and the order leaves Finance's count «تحويلات مستنية مراجعة»
(`app.js:9666-9667`). To put it right, Finance must find the cancelled order and press «رجّع الطلب وسجّل
التحويل» (E5). Nobody decides and nobody is told. What the customer was promised is only «بنراجع التحويلات
خلال ساعات قليلة» (“within a few hours”, no hours promised: Pay-28Nov). **Not decided:** question 3.

**E28. The courier could not deliver; the parcel comes back.** Not built as a cycle. A shipment has only
two marks, shipped and delivered (`app.js:6863-6865`). The order stays «تم الشحن», then shows as «متأخرة» once
its expected day passes. The one place to record it is the return note in «المخزن» (E21): a plain piece
goes back to stock, a made piece waits for Management. To send it again the team can type a new courier and
tracking number over the old ones («حفظ»), but the order is already marked shipped, so no second email goes
and nothing shows that it went twice (`app.js:6862`, `6868`). **Outside the dashboard:** hearing it from the
courier, reaching the customer. **Not decided:** who pays for the second trip, and when we stop trying and
give the money back (question 4).

---

## 4. The hand-offs between people

**What the system can say by itself, in the order's flow** (the functions of `notify.js`, and who calls
them; outside this flow it also sends the books' morning note on cheques, marketing emails and the password
email: `src/acct-routes.js:961-989`, `src/marketing-messages.js:397-400`, `app.js:4527`):

- **To the team:** always to one WhatsApp number and one email address, both set by Management
  (`notify.js:18-30`), and only for five things: a new order, a customer's new version of a design, a
  transfer to check, a customer's problem, a rights request (`notify.js:446`, `481`, `535`, `567`, `505`).
  Nothing goes to Operations, Finance or the storekeeper by name.
- **To the customer:** email only, and only when they gave one and email is set up (`notify.js:815-832`):
  order placed, payment reminder, paid, part paid, proof or changes, shipped, cancelled, refund, problem
  answered, new piece shipped (`notify.js:467`, `944`, `842`, `870`, `718`, `695`, `899`, `968`, `1013`, `987`).
- **To a house:** the job's message: an email the server sends, or a WhatsApp message it only opens
  (step 7a).
- **Everything else is a number on a screen:** a tile on «اليوم» (`admin-today.js:34-70`; which role gets
  which, `admin-today.js:113-129`), a count on the menu («الموافقات» and «مشاكل العملاء»: `admin.js:432-439`,
  `admin-problems.js:314-332`), a group in «الإنتاج», or the warehouse's own «مطلوب النهارده» (“To do today”,
  `i18n-admin-warehouse.js:121`). A person who is only a storekeeper, or only Marketing, gets no tiles on
  «اليوم» (`admin-today.js:124-129`).

| # | From → to | What passes | How the next person finds out | What rests on memory, or is outside the dashboard |
|---|---|---|---|---|
| 1 | Customer → Finance | The transfer and its screenshot | A message to Management's number and address («💸 تحويل محتاج مراجعة», `notify.js:535-563`). Finance itself: the tile «تحويلات مستنية مراجعة» and the pill «تحويل للمراجعة» (`admin-today.js:42`, `admin.js:1927`) | The money itself, in the phone's Vodafone Cash or InstaPay app. Tying a transfer with no screenshot to its order (E5). Checking before the hold ends (E27) |
| 2 | Finance → Operations | A paid order | No message. The job moves from «مستني الدفع» to «مستني يتبعت» (`app.js:9590-9598`); the tile «مستني يتبعت» (`admin-today.js:37-38`). A job still in «المراجعة» stays there with no paid mark (#257) | Nothing says “just paid”; only express is put first |
| 3 | Operations → customer | A proof to approve, or a request for changes | Email only (`notify.js:718`). With no email the team copies the link by hand (`i18n-review.js:99`) | Chasing a customer who does not answer: no reminder exists; the number «مستنية العميل» is the only trace (`app.js:9746`) |
| 4 | Customer → Operations | The answer to the proof | A new version: Management's number and address (`notify.js:481-502`), and the piece is back in «المراجعة» (tile, `admin-today.js:34`). An approval: no message; the job appears in «مستني يتبعت» if it is paid. A refusal: no message at all (`app.js:1635-1675`) | A refusal looks the same as “we asked the customer and are waiting” |
| 5 | Operations → the house | The job: files, how many, the day | The house gets the message (step 7a) | Agreeing the day first, by phone or WhatsApp. Pressing send inside WhatsApp: the dashboard records only “opened” (`app.js:11946-12125`). Telling the house what was wrong on a redo (E12), or to stop (E8, E17, E25) |
| 6 | Operations ↔ storekeeper | Our blanks for the job | The storekeeper: «{n} قطعة مدفوعة مستنية صرف للإنتاج» on the warehouse's home, then an «إذن صرف» to an Operations person (step 8, way 2). Operations: the warehouse line on the job's card («جاهز للصرف», «في الإذن ✓», `i18n-admin-warehouse-out.js:11-12`, `18`, `31`) | The slip that keeps the blank ours at the house starts only from the send panel, which a storekeeper cannot open (step 8, way 1). So the storekeeper is never told that the job was sent, or to which house; and Operations must remember the slip, and needs the cover tick for it. With no slip, a blank the house spoils is recorded nowhere (E12). Decided as one step: W-93 (A1) |
| 7 | The house → Operations | Progress, the sample, “ready” | Nothing arrives by itself: the house never uses the dashboard. We ask with a ready WhatsApp message and move the steps by hand (step 9). A sample's photo reaches us outside and we add it (E9). Tiles «متأخرة عند المطابع والورش» and «عينات وصلت» (`admin-today.js:44`, `47`) | Asking. Moving the steps: a job nobody moved reads «مستني تأكيدهم» for good |
| 8 | The house → us → our check | The made piece | «استلمناها», pressed by whoever takes it in (`roles.js:197`: needs `production`). Then the tile and the group «رجعت ومستنية الفحص» (`admin-today.js:43`, `app.js:9596`) | Who collects it and how. The pieces of one film are received one by one (E24) |
| 9 | Storekeeper → Management → the house's account | Blanks back, and the gap | The return note (step 11). The gap shows in «الموافقات» for Management (`admin-today.js:41`, `roles.js:384`); the storekeeper sees «{n} مستني الإدارة» (`i18n-admin-warehouse.js:158`) | Management must decide each gap; until then the blanks count as “at the workshop” (E13) |
| 10 | Our check → whoever packs | A finished piece and its shelf | The toast names the shelf once (`i18n.js:1932`). After that: the order's card in «تجميع وشحن الطلبات» and the tile «طلبات جاهزة للشحن» (`admin-today.js:39-40`) | «لزقها لي» (E23). That the order was packed: there is no such state, and the packing list's ticks are not saved (step 15) |
| 11 | Whoever ships → the courier → the customer | The parcel | The customer: the “on its way” email, or nothing (E26). The team: nothing comes back from the courier | Booking, the label, the pick-up. Learning that it arrived, or came back (E28). Pressing «سجّل إنه اتسلّم»; until then the order turns «متأخرة» (step 17) |
| 12 | A cancel: Operations → Management → the house → the storekeeper → Finance → Management | An order to stop, then money to give back | The cancel waits in «الموافقات» (`roles.js:177`): Management's tile and menu count. The shelf to empty shows on «تجميع وشحن الطلبات» (`admin.js:1741`). A job still out stays marked on «عند المطابع والورش» (#120) | Calling the house off, by phone (the form says so, `i18n.js:1438`). **Finance is told nothing:** the refund due is one line on that order's panel and one total in «الحسابات» (E19). Finance's refund then waits for Management again (`roles.js:179`) |
| 13 | Customer's problem → Operations → Finance or Management | A report with photos | Management's number and address (`notify.js:567-594`). The tile «مشاكل من العملاء» for Operations, Finance and Management, and the menu count (`admin-today.js:70`, `115-117`; `admin-problems.js:314-332`) | A refund asked from the report by a team member waits for Management while the report stays open (`admin-problems.js:657-683`). «رد على واتساب» leaves the dashboard |
| 14 | A returned piece: whoever takes returns → Management → the storekeeper | The piece, and the decision kept or waste | A made piece waits: the tile «مرتجعات مستنية قرارك», for Management only (`admin-today.js:62`, `app.js:9774`). A kept piece is offered by itself on a matching job's warehouse line (E21) | Nobody is told a kept piece exists until a matching order comes. Giving it as a gift is Management's own idea (E22) |
| 15 | Anyone → Management → back to the asker | An action that needs approval (a cancel, a refund, an amount more than 5% over, printing our own edit) | Management: the tile «الموافقات» and the menu count (`admin-today.js:41`, `admin.js:432-439`). The asker: the same menu count shows their own waiting requests, and «طلباتي للموافقة» (“My requests”) (`admin-roles.js:110`, `i18n-admin-shell.js:70`). Finance and Catalogue also get a tile; Operations does not (`admin-today.js:116-118`) | No message either way. An approved request can still end as «اتوافق عليه ومتنفذش» (“Approved, not applied”, `i18n-admin-roles.js:87`), and nobody is told |
| 16 | Operations → Finance | A job sent with no price on the house's list | Finance's tile «شغل من غير سعر» (`admin-today.js:58`) | The rest (the house's invoice, paying it) is the money map |

**Outside the dashboard, all together:** the phone's money app; phone calls (to agree a day, to stop a
house, to reach a customer); WhatsApp (to houses, and to customers who gave no email); paper (the slip, the
packing list, the gift card); the transport to and from the houses; the courier and its site.

---

## 5. Decided but not built, and built but not decided

### A. Decided, not built (or built only in part)

- **A1. The warehouse side of “no printing in house”.** W-93: Management, 3 Dec 2026, “Yes, approved”, all
  16 proposals (the list: `docs/warehouse/noinhouse-pictures.md:133-148`). None of its words are in the site
  yet. For this map:
  - 1 and 5: the blanks go with the send on one slip, its picture with the WhatsApp message. Today the slip
    is a second step behind a separate button (`admin.js:1280`, `1300-1305`).
  - 2 and 15: who hands over shows on the send panel, and the slip goes to the storekeeper when the sender
    has no tick. Today the button is simply hidden from a sender without the tick (`admin.js:1280`).
  - 3: «ابعت معاها لنفس المطبعة/الورشة», several jobs in one message and on one slip. Today one job per send
    (`app.js:11946`).
  - 7: done with no slip is flagged «اتسلّم للمطبعة/الورشة من غير إيصال», with «أكّد» or «مش من رفنا». Today it
    is «اتصرف بدون إذن» with «أكّد» only (`i18n-admin-warehouse-out.js:64-69`).
  - 8: «صرف» is for packing only. Today the issue note still gives a made piece's blank to an Operations
    person (`admin-warehouse-out.js:421-429`).
  - 9: a gap at a house is charged to it at once by default; only Management makes it “ours”; one decision
    with the job's card. Today every gap waits for Management (`i18n-admin-warehouse-ws.js:110`,
    `roles.js:384`), and the card's «على حساب مين؟» is a separate record (`app.js:10112-10122`).
  - 15 and 16: the tick and the part's name say «المطابع والورش». Today «يسلّم للورش ويستلم منها», «كل الورش»,
    «إيصال تسليم لورشة» (`roles.js:48`, `i18n-admin-warehouse-ws.js:24`, `32`).
  - (Proposal 11, the stock job, was withdrawn by the owner's later rule: nothing is made without a
    customer's order. W-95.)
- **A2. The house pays for its own mistake (N-3).** Built: the second trip is free (`app.js:12072-12093`).
  Not built: our spoiled blank charged by the same choice. It needs a slip, a return note and Management's
  decision on the gap (E12, E13), though the choice's own words promise it: «…تتعاد ببلاش، والخامة اللي باظت
  على حسابهم» (`i18n.js:1974`).
- **A3. Review shows which orders are paid, paid first; «تصميم جاهز» on the order page** (Q-4Dec questions 2
  and 8; #257). Today oldest first, with nothing about the payment on the card (`app.js:1679-1691`,
  `1603-1634`).
- **A4. The print words** (Q-4Dec questions 4 and 5; #259). Still there, for example «قائمة الطباعة» (“the print queue”)
  (`i18n.js:2336`, `2348`, `2354`), «رايح على طابور الطباعة» (`i18n.js:1134`), «وافق على الطباعة»
  (`i18n-review.js:139`), «مدفوع · مستني الطباعة» and «مدفوع · بيتطبع دلوقتي»
  (`i18n-admin-warehouse-out.js:14-15`). The full list belongs to the wording sweep.
- **A5. Sales and profit only once paid** (Q-4Dec question 1; #260). The money map.
- **A6. A returned made piece kept at blank + the house's charge (W-95).** Not possible when the house
  brought the blank: the return is refused, «القطعة دي ما خدتش حاجة من المخزن» (`src/wh-control.js:426-427`,
  `src/warehouse-routes.js:134`).
- **A7. Paying by card through a payment company** (Pay-28Nov; CLAUDE.md: “a card later”). Only the
  transfer exists (`app.js:4871`). Not a question for the owner.

### B. Built, but not decided; or built differently from the decision, or from what the screen says

- **B1. A cancelled order's made pieces can go back “to be sold again”** by a tick on the cancel form
  (`i18n.js:1443`, `admin.js:3312`, `app.js:4110-4127`; from QA #50, before 3 Dec). Against the later rules:
  ready-made pieces only from returns (W-95), nothing made without a customer's order. Question 2.
- **B2. The editing guards go by the piece's status, not by its trips.** The plan asked for both (Plan §3.1
  item 6, `docs/no-inhouse/plan.md:64`). So a job at a house can be sent back to Review (`app.js:1710`), and
  once it is there its file can be swapped (`app.js:1824` refuses only `printing`, `printed`, `shipped`) while
  the piece is still at the house. The card warns to stop the house (E8). For the main chat to settle against
  its own plan; not the owner's.
- **B3. A remake after a customer's report is always our waste**, with no «على حساب مين؟»
  (`admin-problems.js:626-635`; settled by the main chat “for our own mistakes”, Plan §2 “Remakes”).
  Question 1.
- **B4. Sending a DTF film is Management-only, by accident.** The route has no permission row, so it falls
  to “Management only” (`roles.js:534`; building the film has its row, `roles.js:218`). Operations sees the
  button and gets 403 (checked by running). N-4 keeps the film as an ordinary send.
- **B5. The hold runs on while a screenshot waits**, and the order cancels itself (E27). Question 3.
- **B6. Wallet credit the customer cannot reach.** By the owner's decision (29 Nov, #57) credit shows and is
  spent only with a mobile confirmed by a code, and no code is sent yet (`app.js:5302-5311`). So every “the
  extra becomes credit” (E1, E3, E4) is money only the team can use for the customer, for now. Not a
  question: the code is already with the owner.
- **B7. «ما وصلش» says the customer was told** («اتقال للعميل «لسه ما وصلش» يوم {date}.», `i18n.js:2335`).
  Nothing is sent (`app.js:5653-5664`).
- **B8. «لزقها لي».** Decided: we stick it, at packing (owner, 3 Dec, #240). The only instruction is a note
  that every plain item carries (`i18n.js:2096`). Not on the gather card, not on the packing list, and
  nothing records it (E23).
- **B9. A customer's refusal of a proof tells nobody** (`app.js:1635-1675`).
- **B10. A refund due after a cancel tells nobody and has no list on the dashboard** (E19). The books do hold
  the amount, in account 2320 «مبالغ مستحقة للعملاء» (`docs/accounting/decisions.md`, D-13): the money map.
- **B11. An undelivered parcel has no state** (E28). Question 4.
- **B12. A late order:** the team sees «متأخرة»; no message to the customer exists (E10). Question 5.
- **B13. A film is followed piece by piece;** nothing shows the film as one thing once it is sent (E24).
- **B14. No “packed” state;** the packing list's ticks are not saved (step 15).
- **B15. A hand-set “paid” with no amount is still on the server** (`PATCH /api/admin/orders/:orderId/payment`,
  `app.js:6871-6891`, `roles.js:172`). No button uses it. Left from before the payment box; it would go
  against “the amount is confirmed and the name recorded” (Pay-28Nov) if it were ever called.
- **B16. Two older documents are overtaken and do not say so.** Shelves-28Nov speaks of pieces that “wait
  in-house” (its line 4; replaced by N-1, and listed for an update in `docs/no-inhouse/plan.md:127`). Plan §2
  still has “ready-made pieces … as a stock job” (withdrawn by the owner the same day, W-95).

**For the chief of staff:** B2, B4, B7 and B15 restore what was decided or what the screen already says;
they need no picture, only the owner's OK to send them to the main chat. B8, B9, B10, B13 and B14 are
design work for this task.

---

## 6. Questions for the owner

Yes or no, each with my recommendation. I searched CLAUDE.md, the Plan, the warehouse and accounting decision
records (`docs/warehouse/decisions.md`, `docs/accounting/decisions.md`), Pay-28Nov, Shelves-28Nov, Q-4Dec and
the comments of #30, #120 and #240: none of these is answered there.

1. **A remake after a customer's report, when the fault is the house's** (the print does not match, wrong
   size or colour): charge the house by default, as at our own check, with the same «على حساب مين؟» choice?
   **Recommendation: yes.** The house ticked for «الطباعة مش زي التصميم» and «مقاس أو لون غلط»; ours for «وصلت
   مكسورة» and «قطعة ناقصة». The customer's photos are the proof, because the piece does not come back.
   (N-3; Plan §2 “Remakes”; E20.)
2. **A made piece of an order cancelled before it shipped:** treat it like a returned piece (it waits for
   Management: kept as a ready-made piece, or waste), and remove the tick «القطع اللي اتعملت ترجع الرف كمان
   (ينفع تتباع تاني)»? **Recommendation: yes.** (W-95; E17; B1.)
3. **A customer has uploaded the screenshot and the hold ends before we checked it:** should the order wait
   for Finance's answer instead of cancelling itself? **Recommendation: yes.** The customer did their part.
   The clock starts again only if Finance answers «ما وصلش». (E27.)
4. **A parcel comes back undelivered:** send it again once at our cost, after we reach the customer, and
   leave a second failure to Management (give the money back, or keep trying)? **Recommendation: yes.** (E28.)
5. **An order will miss its promised day:** should we tell the customer ourselves, with a ready message, as
   soon as we know? **Recommendation: yes.** Today they find out alone. (E10, E11; N-5.)
6. **(Low.) A customer's order sent to someone else as a gift:** leave it out for now, handled as any
   order? **Recommendation: yes, leave it.** Nothing in the team's work depends on it today. (E22.)

**Not asked, because already answered:** delivered is marked by hand, even late (Management, 30 Nov, QA #93);
the customer keeps a faulty piece («مش محتاج ترجّع القطعة»); express is 2 working days; Finance confirms
payments; the 5% rule; every gap is Management's, then charged to the house at once (W-46, then W-93); no
stock jobs; «لزقها لي» is done by us at packing; the payment company and the WhatsApp code.

---

## 7. The flow in 15 lines (for the owner)

1. The customer orders and pays in advance, by Vodafone Cash or InstaPay. We hold the order 24 hours.
2. The customer uploads a screenshot. Finance checks the money on the phone and records what arrived. Less:
   the order waits for the rest. More: the extra becomes credit. Nothing: the order cancels itself.
3. Operations reviews the design, before or after the payment. If we change anything, the customer approves
   a new proof.
4. A paid, approved job waits in «مستني يتبعت». Operations picks a printer or workshop, agrees a day with
   them by phone, and sends the files by WhatsApp or email. Several pieces can go on one DTF film.
5. If the blank is ours, it goes with the job. If the house brings it, nothing leaves our shelf.
6. The printer or workshop never uses the dashboard. We ask them, and move the job's steps by hand.
7. The piece comes back and we check it. Fine: it goes on the order's shelf. A problem: it is made again, at
   the house's cost unless Management says the mistake was ours.
8. When every piece of the order is on the shelf, we pack it (a «لزقها لي» wrap is stuck on its glass here),
   ship it, and mark it delivered by hand when it arrives.
9. From shipping until 7 days after delivery the customer can report a problem. We answer, make it again,
   or give the money back. They keep the faulty piece.
10. A piece that does come back: a plain one returns to stock; a made one waits for Management (kept as a
    ready-made piece, or waste).
11. An order can be cancelled until it ships. A team member's cancel waits for Management. The refund is a
    separate step by Finance, and nobody is reminded of it.
12. Only four things send the team a message, all to Management's one number: a new order, a transfer to
    check, a customer's new version, a customer's problem. Everything else is a number on a screen.
13. The work rests on memory here: checking the money in time, pressing send in WhatsApp, chasing the house,
    calling a house to stop, the refund after a cancel, «لزقها لي», marking delivered.
14. Decided and not built yet: the blanks on one slip with the send, the house charged at once for a
    spoiled blank, the paid mark in Review, the print words.
15. Six questions are open for you (section 6).

---

## 8. What I checked by running, and what I did not check

**Asked of a local copy** (an empty data folder, port 4440, one member per role, the server stopped after):

| Who | Request | Answer |
|---|---|---|
| Management | `POST /api/admin/dtf-film/send`, empty | 400 `itemNotFound`: past the gate |
| Operations | `POST /api/admin/dtf-film/send` | **403** `noPermission` |
| Operations | `POST /api/admin/dtf-film` (build) | 400: past the gate |
| Operations | `GET /api/admin/queue` | 200 |
| Operations | `POST /api/admin/orders/x/payments` | 403 |
| Operations | `POST /api/admin/warehouse/handovers`, `POST /api/admin/warehouse/returns` | 403, 403 |
| Finance | `GET /api/admin/queue` | 200 |
| Finance | `GET /api/admin/review` | 403 |
| Storekeeper | `GET /api/admin/queue`, `GET /api/admin/house-jobs` | 403, 403 |
| Storekeeper | `POST /api/admin/warehouse/returns/x/decide` | 403 |

And `routeOf('POST', '/api/admin/dtf-film/send')` gives `{ perm: 'owner-only' }` (`roles.js:534`).

**Checked by reading again:** every `file:line` in sections 1 to 3 was opened by a small script and compared
with its sentence; about thirty were corrected, and four statements were wrong and are now right (when the
7 days start; whether a faulty piece comes back; what happens to a waiting screenshot at the hold's end; how
the storekeeper gives a blank).

**Not checked:**

- The screens were not walked in a browser in this pass: the labels are read from the code, and nothing was
  seen at 360 px.
- No order was taken through the whole flow by hand. The golden data was not used; the run was on an empty
  data folder, for permissions only.
- Real sending of email and WhatsApp (the local copy has no keys).
- The money map's side: the house's invoice, paying a house, the books' entries. The stock map's side:
  receiving goods, counts, moves between places, the cost of a blank.
- These scripts were read for their texts and the parts cited, not line by line: `admin-approvals.js`,
  `admin-customers.js` (how the team spends a customer's credit for them), `admin-gifts.js`,
  `admin-house-jobs.js`, `admin-warehouse-*.js`.
- What a piece in Review with a trip still out can and cannot do afterwards, and the book redraw guard (B2).
- Whether an approved over-5% amount still goes through after its order cancelled itself (E4).
- Kids' books: their pages are drawn after the payment (`app.js:3909-3912`); not followed.
- Bringing a cancelled order back («رجّع الطلب للشغل»): only its permission was read.
- Issues: the comments of #120 and #240 were read and those of #30 searched; #251, #252, #253, #257, #259
  and #260 by title only.
- Not read in full: `docs/accounting/`, `docs/handoff/`, the rest of `ux-admin.md`, and
  `docs/uiux/work/2026-12-04-order-panel-pieces/ux.md`.
- The customer's pages beyond their texts.
