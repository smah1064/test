# Dashboard redesign, part two: money and management screens (module `money`)

Mock-up only, laid over the seeded dashboard inside the approved layout. Nothing in the shop's code was touched and
nothing is saved or sent: buttons answer with a line or a dialog, no more.

- `mod.css`, `mod.js`: the nine screens (Accounts, Coupons, Customers, Approvals / My requests, Team and roles,
  Activity log, Rights requests, Private preview, Backups). `mod.js` reads the real lists from the dashboard's own
  API with the page's sign-in, hides each real section and draws it again next to it with the shell's shared parts.
  Every row is the copy's own: nothing is sampled except the two things under "Pretend". `window.__nm = { role,
  state }` before the file and `window.__nmSet(patch)` after it choose the role and the state.
- `seed-more.js`: adds, to a COPY and through the shop's own API, the rows the seeded copy lacks (a team of four, five
  requests for approval, two more customer accounts and credit in a wallet, two rights requests, three invited
  people, two backups, a refund and a paid order that was cancelled). `draw.js` calls it for every job except
  `empty` and `nothrow`, so "before" and "after" show the same rows. `admin-audit/data/seed` is never touched.
- `draw.js <job>`: the pictures in `out/` (jobs: `before [desk|m360]`, `before-credit`, `acc-desk`, `acc-m`,
  `acc-fin`, `cp`, `cu`, `mg1`, `mg1-m`, `mg2`, `mg2-m`, `mg3`, `empty`, `en`; `m44` measures every control on
  the phone screens, `nothrow` runs `mod.js` where the shell or the screens are missing). `before-credit` alone
  runs its copy with payment in advance on (today's "add or correct credit" button shows only then).
  Run one job at a time: `timeout 280 flock -w 240 LAB/browser.lock node draw.js acc-desk` (each takes 10 to 30 s).
- `work/`: helpers (crops, the API probe, the wording list). Not part of the hand-over.

Driving it from another script: `window.__nm = { role: 'owner' | 'finance' | 'operations' | 'catalogue', still: true,
state: { … } }` (`still` keeps a toast on screen for a picture). State keys: `part` (`overview`, `prices`, `expenses`,
`settings`), `period`, `accOpen`, `accGone`, `priceCat`, `priceQ`, `priceOpen`, `edits`, `expForm`, `cpForm`, `cpLimits`,
`cuQ`, `cuCredit`, `cuDir` (`add` / `off`), `cuAmount`, `cuWhy`, `apView`, `stOpen`, `stAdd`, `stLink`, `acWho`,
`acDays` (`none` = the empty filter), `rtView`, `pvCode`, `bkMaking`, `dialog`, `toast`, and `sample: { overLimit }`
(the one pretend row in Approvals; `false` hides it).

Measured on every picture: no sideways page scroll (0 px). Measured on the phone (job `m44`, all nine screens with
their forms, the dialog and the toast open): no button, link, box, list or fold under 44 px (a tick box counts
with its label). Job `nothrow`: `mod.js` raises no error on the dashboard without the shell, nor on a page that has
no dashboard at all.

---

## Round two (29 Nov): rebuilt on the updated code

- Every "before" picture was retaken on today's code, and every "after" picture redrawn, both on the same rows.
- `mod.js` was checked against the new page: it only needs `#tab-<id>` for its nine screens and the page's sign-in
  token, and all nine are still there. It now reads the live answers as they are today: `totals.paid / unpaid /
  refunds / refundDue / cancelled` and the `cancelled` list (Accounts), `wallet { balance, entries }` (Customers),
  `pay-settings` with `holdHours`, `delivery-prices`, the real team, approvals, activity, rights requests, invited
  people and backups. Where the live dashboard already has the words, the mock-up uses them through `POD.t`
  (`cu.wallet`, `cu.credit*`, `wallet.why.*`, `acc.refundsOff`, `acc.cancelledCount`, `acc.refundDue*`,
  `acc.refundedRow`, `paySet.saved`, `dlvp.saved`, `dpay.creditNote`, `dpay.creditSaved`).
- Dropped from `mod.css`: the four patches now in `shell.css` (notes on the grey page, the save bar above the
  phone's bottom bar, the 44 px toast button, tick boxes in forms). Kept: `.nm-check`, the module's two-line tick
  box (a title and what it means), which the shell's one-line rule does not cover.
- New on the screens: the "to refund" line, refunds and cancelled orders in the statement, the fold «الطلبات اللي
  اتلغت في الفترة دي», «اترجع» on an order row; the real delivery and payment values with the warnings; the real
  wallet; the credit form; Team cards rewritten from `src/roles.js`; neutral words for making (below).
- Wording for engraved, laser-cut and CNC products: Accounts said «الطباعة» for every product's making cost. The
  mock-up says «التنفيذ» (the word the dashboard now uses: «مستني التنفيذ», «ملفات التنفيذ»): «تكلفة المنتجات
  والتنفيذ», «الخام + الطباعة أو الحفر + التغليف», the columns «تنفيذ أول وجه» / «تنفيذ وجه إضافي», and one line
  that says «التنفيذ» is the printing, engraving or cutting, as the product needs. Operations' card says «ينفّذ
  الشغل ويشحن». (Today's Accounts page itself still says «الطباعة»: `acc.itemCost`, `acc.col.print1/printN`,
  `acc.ordersHelp`.)
- The menu's count next to «الموافقات» is set by `mod.js` from the list (the shell is handed a fixed 0).

**Faults found in today's code while doing this (not fixed here; for the main chat)**

1. Operations gets money on Customers: `GET /api/admin/customers` sends `wallet.balance` to a role without
   `orders.amounts` (the entries lose their `amount`, so the page shows the balance and lines without amounts),
   and `GET /api/admin/wallets/:phone` needs only `customers.view`.
2. Right after signing in, the dashboard does not know that payment in advance is on until its session is read
   again (30 s later, or a reload): `loadSession()` is the only place that calls `POD.payment.set`. Until then
   «ضيف أو صحّح الرصيد» is missing on Customers. (`draw.js before-credit` reloads the page for that reason.)
3. The activity log says «اتبعت للموافقة» for a backup Management started: `resultOf(202)` is "pending" for
   every 202, and starting a backup answers 202 with no approval. The mock-up says "sent for approval" only when
   the line carries an `approvalId`.
4. An approval's change list shows the field name `reason` untranslated in Arabic (cancelling an order).
5. Today's credit form takes credit off with a typed minus sign in a box with `inputmode="decimal"`: phone
   number pads have no minus key. (The mock-up picks "add" or "take off" instead.)
6. «٠ = التوصيل مجاني لكل الطلبات» (`dlvp.freeHint`): an Arabic zero standing alone reads as a dot. The mock-up
   says «لو كتبت صفر: …».
7. The shell's menu gives «طلباتي للموافقة» to Finance and Catalogue only; Operations also has requests that wait
   (cancelling an order), and the server lets everyone read their own.

---

## 1. Accounts (`accounts`)

One screen in four parts: «الأرباح والطلبات», «الأسعار والتكاليف», «المصروفات», and for Management only «إعدادات
التوصيل والدفع». The parts are a row of buttons like today's sub-tabs (the open one dark); on a phone the four fit
one row with short names («الأرباح», «الأسعار», «المصروفات», «الإعدادات»).

**Profit and orders** (`accounts-after.*`, Finance: `accounts-after-finance.desk.ar`)

- Leads with two numbers: «اتدفع الشهر ده» and «لسه ما اتدفعش» (with «شوف الطلبات دي», which opens All orders).
  Finding A11. (Today's first tile is "paid" with "not paid yet" under it, one of ten tiles; here the two stand alone.)
- Under them, only when there is something to give back: an amber line «لازم يرجع: ٦٢٥ ج.م.» with today's own
  explanation. In the statement, under Sales: refunds taken off and cancelled orders not counted (today's words).
  An order with a refund says «اترجع: ١٠٠ ج.م.» under its value. Under the orders, a fold lists the period's
  cancelled orders with what happened to their money: «مدفوع ولسه ما رجعش», «اترجعت فلوسه», «ما كانش مدفوع»
  (`accounts-after-cancelled.desk.ar`). Today the cancelled ones are a count only.
- Then one statement read from top to bottom instead of ten tiles: sales, product and making costs, courier
  cost, gross profit, expenses, net profit. A11, A5.
- Profit is grey with a small «تقريبي» tag and one quiet note with a link «سجّل التكاليف» (it opens Prices and
  costs on the "no costs yet" filter). Today: a pink bar across the page. A11.
- The tile «اتشحن (فلوس محصلة/مستحقة)» is not drawn: it is built on cash on delivery, and "paid / not paid yet"
  says the same thing for prepayment. (Question 1.)
- "By product" and "Orders" stay tables on a computer and become rows on a phone; an order row opens to its
  real-cost boxes (today, on a phone, both tables scroll sideways inside their card). A15. The same product twice in an order
  reads «مج سيراميك × ٢».
- The delivery prices, payment details and courier cost no longer sit between the numbers and the tables.
- «⬇ تصدير لإكسل (CSV)» is now «نزّل ملف إكسل» (A19); at the end of the toolbar on a computer, under the lists on a
  phone, so the lead numbers come first.

**Prices and costs** (`accounts-prices-after*`, phone form: `accounts-prices-after-open.m360.ar`)

- One toolbar: search, chips for the categories with their counts, and a chip «من غير تكاليف». A2, A12.
- **One Save that is always in view**: a bar fixed to the bottom of the screen says «كل الأسعار والتكاليف محفوظة»,
  or «منتجين لسه ما اتحفظوش» with «تراجع» and «حفظ (٢)». A row that was typed in turns cream and carries «لسه ما
  اتحفظش». The Save button under every product name is gone (one Save for everything typed). A2.
- The table has two headed groups, «سعر البيع» (two boxes) and «التكاليف على القطعة» (five boxes), and the profit
  per piece is worked out as you type. Category headings inside the table; 50 rows, then «اعرض كمان». A12.
- **Phone: no table.** Each product is a row (name, selling price, profit or «من غير تكاليف»); a tap opens a small
  form with 44 px boxes two to a line, the profit under them, and the Save bar above the bottom bar. A2, A15.
- «تكلفة المندوب المعتادة للطلب» (today "shipping cost per order" on the first part) sits here: it is a cost.
- Number boxes show the page's digits («٤٥٠» on the Arabic page). A20. (Question 6.)
- Finance: the selling-price boxes are locked and say «للإدارة بس»; Save reads «ابعت للموافقة».

**Expenses** (`accounts-expenses-after*`)

- The add form is one line on a computer; on a phone it opens from «+ سجّل مصروف».
- A list of rows (day, what, type, amount, «حذف») and the total for the chosen period; the period chips are on
  this part too (today: "change the period in Profit & orders").
- «حذف» asks in the shell's dialog, naming the expense and what happens to net profit (today: the browser's box
  «حذف المصروف ده؟»). A7.
- Finance: an expense sent for approval shows in the list as «مستني موافقة الإدارة», not counted yet, with «اسحب
  الطلب» (`accounts-expenses-after-finance.desk.ar`).

**Delivery and payment settings**, Management only (`accounts-settings-after.*`)

- Two calm cards with the real values. «أسعار التوصيل للعملاء»: today's three boxes; «لو كتبت صفر: التوصيل يبقى
  مجاني لكل الطلبات» under "free from", and saving a 0 asks first in the shell's dialog
  (`accounts-settings-after-free.*`; today: the browser's own box). «إعدادات الدفع بالتحويل»: Vodafone Cash number,
  InstaPay address or number, hours before an unpaid order is cancelled (24, from the copy), and «العميل بيشوف:
  «بنراجع التحويلات خلال ساعات قليلة».» While neither a number nor an address is saved, an amber line says customers
  cannot order with payment in advance (today that warning is on the orders screen only).
- Under it, in plain words, as `src/roles.js` has it: Management and anyone with the Finance role confirm
  transfers; the name is recorded next to the amount; a team member's amount more than 5% over waits for
  Management. «شوف مين دوره «الحسابات»» opens Team and roles.
- Finance does not see this part. (Question 2.)

## 2. Coupons (`coupons`)

- The list first, with chips «الكل / شغالة / متوقفة أو منتهية». «+ كوبون» opens a short form: code, kind of discount,
  value, Save. Everything else (maximum discount, minimum order, uses, dates, categories, automatic, the note, "active
  as soon as it is saved") is behind «حدود وشروط». A22.
- A row: the code, a state tag, what it gives, how often it was used. «إيقاف مؤقت», «تعديل», «حذف».
  «إيقاف» is now «إيقاف مؤقت», as in Products. A18.
- «إيقاف مؤقت» and «حذف» ask in the shell's dialog, naming the coupon and what happens (`coupons-after-pause`,
  `coupons-after-delete`); delete offers «وقّفه مؤقتًا بدل كده». Pausing answers with a line and «تراجع». A7.
- Finance (`coupons-after-finance.desk.ar`): Save reads «ابعته للموافقة», the purpose line says a new coupon
  waits for Management, and a coupon that is waiting shows in the list with «اسحب الطلب».

## 3. Customers (`customers`)

- The title is «حسابات العملاء» and the purpose line says who is listed: «العملاء اللي عملوا حساب على الموقع بس.
  اللي طلب من غير حساب تلاقيه في «كل الطلبات».» A14.
- A number that is not found: «مفيش حساب بالرقم ده», the same explanation, and the button «دوّر عليه في كل
  الطلبات» (`customers-after-notfound.*`). A14.
- A row: name, mobile, email, orders and their total, last order, "has an account since". «طلباته» opens All
  orders on that customer (new). «رابط تغيير كلمة المرور» as today.
- **The wallet** is the real one: «المحفظة: ١٥ ج.م.» and one line per amount with where it came from in today's
  words (`wallet.why.*`), the note typed with it and the day. It is open on the row (today: a fold to click).
  Today's page puts «·» between amount, reason and day; next to Arabic digits that dot reads as a zero, so the
  three sit in columns (stacked on a phone).
- **«ضيف أو صحّح الرصيد»** (Management only, on every row with a mobile, as today) opens today's form in the shell's
  dialog with today's title, labels and Save: the customer and the balance now, **«زوّد الرصيد» / «نقّص الرصيد»**
  in place of the typed minus sign, the amount, the reason, and «الرصيد بعد الحفظ: ١٠ ج.م.» as you type. Taking
  off more than the balance says so and Save goes grey (the server refuses it: `walletBelowZero`)
  (`customers-after-credit.*`, `customers-after-credit-toomuch.m360.ar`; today: `customers-before-credit.desk.ar`).
- Operations (`customers-after-operations.desk.ar`): no totals, no wallet, no password link; the purpose line adds
  that Management makes the reset link.

## 4. Management and settings

All six open the same way: title, one line that says what the screen is for, one toolbar (chips, the one main
action), a list of rows or cards, a friendly empty state.

**Approvals** (`approvals`; `approvals-after.*`, empty: `approvals-after-empty.*`)

- Chips «مستنية ٣ / الكل». A card per request: who and their role, when, what, the values asked for, one line for an
  optional note, «وافق» and «ارفض». «ارفض» asks first. The note box is one line (today: a two-line box on every card).
- A transfer more than 5% over the amount due arrives here, as the owner decided, with what approving will do.
- **For everyone else it is «طلباتي للموافقة»** (`approvals-after-mine.*`): their own requests with «مستني»,
  «اتوافق عليه» or «اترفض», who decided and when, Management's note, and «اسحب الطلب» on one still waiting
  (asked in the dialog). Chips «مستنية / اتردّ عليها / الكل».

**Team and roles** (`staff`; `staff-after.*`, open: `staff-after-open.*`, add: `staff-after-add.desk.ar`)

- The team first: name, role tags, state, sign-in name, last sign-in. «وقّفه» and «تعديل» on the row; «لينك تفعيل
  جديد» and «شيله من الفريق» are inside «تعديل» (today four buttons on every row). «+ ضيف حد للفريق» opens the form
  (today the form is always on top of the list).
- **«كل دور بيشوف ويعمل إيه»**: four cards, one per role, each with «بيشوف», «بيعمل» and «ممنوع», written from
  `src/roles.js`. The same words stand under each tick box in the add and edit forms.
- Who confirms transfers follows `src/roles.js`: the Finance role holds `payments`, so Finance's card says so (and
  that more than 5% over, costs, expenses, coupons and refunds wait for Management), and a person's edit panel says
  «بيأكّد وصول التحويلات: ده جزء من دور «الحسابات»» or how to allow it. No tick per person any more. Management's
  card adds payment details and customer credit. The tick boxes carry one short line per role.
- A person who is turned off shows «متوقف» and «شغّله»; the set-up link card names its person (`staff-after-link.desk.ar`).
- Turning off, removing and a new set-up link ask in the shell's dialog, with today's own explanations. A7.
- «اسم المستخدم» in typewriter letters is now «اسم الدخول: sara». A19.

**Activity log** (`activity`; `activity-after.*`, empty filter: `activity-after-empty.*`)

- Grouped by day («النهارده، الأحد، ٢٩ نوفمبر»), so each row carries only the time, what happened, who, and a
  result tag. Today every row repeats the full date, and a line from the shared-password sign-in says
  "Management" three times.
- A20: order numbers read left to right and without «#» («POD-1010»), the «·» between an order and a product is
  «،» on the Arabic page (it read as a zero next to the number), typed names and tracking codes keep their own
  direction.
- Filters: the person, and chips «الكل / النهارده / آخر ٧ أيام / اختار أيام» (the two date boxes show only for the
  last one). «نزّل CSV» is «نزّل ملف إكسل». A19.
- "owner" as a name (the shared password's sign-in) reads «الإدارة» with a tag «دخول طوارئ». A19.

**Rights requests** (`rights`; `rights-after*`)

- Chips «مفتوحة / خلصت / الكل». A card per request: what they wrote first, then rights holder, link, contact with
  «إيميل», «اتصال», «واتساب» (logo), and for Management «افتح التصميم في «تصميمات جاهزة»». One line for the team's
  note and the main button «علّم إنه خلص» (answers with «تراجع»).
- Operations (`rights-after-operations.desk.ar`): no way into Ready designs, and a line that says Management
  pauses the design. No money on this screen for anyone.

**Private preview** (`preview`; `preview-after*`)

- One card says the state in big letters, «الموقع دلوقتي: خاص: للمدعوين بس» or «مفتوح للكل», what it means, and
  the switch. The switch asks in the dialog (`preview-after-ask.desk.ar`).
- Inviting is one line: the name and «اعمل لينك دعوة»; "your own code" opens from a link.
- A row per person: state («فتح اللينك», «لسه ما فتحش اللينك», «متوقف»), code, visits. «واتساب», «انسخ اللينك»,
  «وقّف الدخول», «شيل»; the long link itself is not printed on every row. «الموظفين» is «الفريق». A17.

**Backups** (`backup`; `backup-after*`)

- «اعمل نسخة احتياطية دلوقتي» is the one main action; the warning about customers' details is one amber line; the
  list has «نزّل» and «حذف» (asked in the dialog); the progress of a backup being made is a card with a bar.
- A19: "the code is on GitHub, the passwords and keys in Hostinger's settings" is behind «الملف مافيهوش إيه؟»,
  in plain words first and one line "for the developer".

---

## The daily jobs, counted

Clicks = taps on a control, boxes = fields typed. "Before" is today's dashboard as it runs in the seeded copy
(it already has several fixes made since the review).

| Job | Before | After |
|---|---|---|
| How much came in this month? | 1 click; first of 8 tiles | 1 click; the first of two lead numbers (0 clicks from "Today") |
| Change one selling price (Accounts) | 3 clicks, 2 boxes | computer: 3 clicks, 2 boxes. Phone: 4 taps, 2 boxes, nothing scrolls sideways |
| Fill in the costs of 5 products | 2 clicks, the boxes, then 5 Saves (or the "save all" line, which is at the top of a long list). Phone: the cost boxes are reached by scrolling the table sideways | 3 clicks (with the «من غير تكاليف» chip), the boxes, 1 Save that is always in view. Phone: 5 more taps to open the rows |
| Record an expense | 3 clicks, 2 boxes, 1 choice | computer: the same. Phone: 4 taps |
| Make a coupon | 2 clicks, 2 boxes (the form is always above the list) | 3 clicks, 2 boxes (the list comes first) |
| Pause a coupon | 2 clicks, no question | 3 clicks: it asks, and the answer has «تراجع» |
| Find a customer who ordered as a guest | 2 clicks, 1 box | the same, or 0 clicks and 1 box in the search box that is on every screen |
| Approve a team change | 2 clicks | 2 clicks (1 from "Today") |
| Add a team member | 3 clicks, 2 boxes | 4 clicks, 2 boxes (the team comes first) |
| Turn off a team member | 3 clicks (the last in the browser's own box) | 3 clicks (the last in the dialog) |
| What did one person do today? (activity) | about 7 (person, two date pickers) | 4 (person, «النهارده») |
| Mark a rights request handled | 2 clicks | 2 clicks |
| Invite someone and send the link on WhatsApp | 3 clicks, 1 box | 3 clicks, 1 box |
| Make and download a backup | 3 clicks | 3 clicks |

Three jobs cost one tap more (a coupon, a team member, an expense on the phone): the price of putting the list
first. (Question 7.)

---

## Parts added (in `mod.css`, with a `na-` name)

The shell's shared parts carry every screen. Three were missing:

- `.na-head`: a screen's title with its one-line purpose under it (same size as the shell's page title, which is
  hidden on these screens so that "My requests" and "Customer accounts" can say what they are).
- `.na-parts` / `.na-part`: the parts of one screen (Accounts has four); the open one is dark, as today's sub-tabs.
- `.na-kpis` / `.na-kpi`: the two numbers a money screen leads with.

Small things still done to shared parts from this module's CSS, for the lead to move into `shell.css` if wanted
everywhere: `details.na-fold > summary` gets a chevron at its far end; `.na-row.nm-2` is a row with no picture.
(The four round-one patches are in `shell.css` now and gone from here.)

Notes for the lead:

- Words to keep the same in every module: «حذف» (coupons, expenses, backups), «شيل» (people: a team member, an
  invitation), «إيقاف مؤقت», «تعديل», «نزّل ملف إكسل», «مستني موافقة الإدارة», «ابعت للموافقة».
- «كلمة المرور» (customers, as on the customer site) and «كلمة السر» (the team's sign-in) are both today's
  words and both are kept here; one of them should win in the wording pass (A17).
- `mod.js` does not throw where a screen is missing: it draws only the sections it finds.

---

## Pretend (not in the seeded copy)

Only two things are made up by `mod.js`:

- **Approvals: one row**, «سجّل ٣٥٠ ج.م. للطلب POD-1015» from Sara (due 325, received 350, with the warning): a
  transfer more than 5% over the amount due. It needs an order placed with payment in advance, which the copy does
  not have. Its words are today's (`dpay.*`). It is counted in the chip and the menu badge (4 = 3 real + this one).
- **Backups: the "being made" card** at 42% (`backup-after-making.desk.ar`). The file count and size on it are the
  copy's last backup.

Typed into boxes for a picture, nothing more: the costs in the "not saved yet" pictures (mug 85 / 30 / 10, T-shirt
160 / 45 / 35 / 12); 0 in "free from"; "take off 5, «خصم رسوم التحويل»" and 40 in the credit form. Date boxes are
plain boxes showing the date the way an Arabic browser writes it.

Real, but **added to the copy for the pictures** through the shop's API by `seed-more.js` (names are mine):

- Team: Sherif (Management), Sara (Finance), Ahmed (Operations), Karim (Catalogue, has not set a password).
- Requests: an expense approved (maintenance, 300), a courier cost of 60 refused with a note, and three waiting: an
  expense (Instagram ad, 1,200), the coupon SUMMER15 (15%, up to 100), cancelling POD-1011 (Ahmed).
- Customers: «يوسف إبراهيم», «نهى سمير»; in the seed customer's wallet + 25 and − 10 by hand, with reasons.
- Rights requests: one open (with a design link, an email and a mobile), one handled with a note.
- Private preview: the site made private; Mona (opened her link), Mr Khaled (not yet), Heba (turned off).
- Backups: two. Accounts: a refund of 100 on POD-1003; POD-1013 marked paid, then cancelled (so "to refund" 625).
- The activity log holds all of the above as the server recorded it, after the seed's own lines.

Role views are Management's sign-in drawn as that role: Finance's "my requests", waiting expense and coupon, and
Finance's activity lines are the rows made by people holding that role. The `-empty` pictures and
`customers-after-seed.desk.ar` are the seeded copy as it is. Buttons do not save: a line, a dialog or a toast
answers, and the page stays as it was.

---

## What the real build needs

**`admin.html` and CSS only**

- The screen titles and purpose lines; the order of the blocks; 44 px controls; rows for the phone.
- Accounts: a fourth part holding the delivery and payment cards (plus one line in `admin.js` to show it);
  the courier cost moved to Prices and costs.
- Coupons: maximum discount, the note and "active" moved inside «حدود وشروط».
- The wording, in the `i18n*.js` files (full list at the end).

**`admin.js` (the main chat's file) and the small `admin-*.js` files**

- Accounts, profit and orders: two lead numbers and the statement in place of the tiles (`renderOverview`); the
  tables as rows on phones.
- Accounts, prices: the Save bar fixed in view with «تراجع» (the count and "save all" exist), category chips and
  the "no costs" chip, 50 at a time, the phone's open-a-row form, the page's digits in boxes, and the leaving
  warning in the shell's dialog instead of `confirm()`.
- Accounts, expenses: period chips on this part; the waiting row for a team member.
- Coupons: «+ كوبون» opening the form, the state chips, a question before pausing, «تراجع».
- Customers: «طلباته»; the wallet open on the row, in columns; the credit form with add / take off, the balance
  after saving and the under-zero check (it sends a negative amount, as today: no server change).
- Accounts: the "to refund" line, the cancelled-orders list (the answer already carries it), the warning on the
  payment card, the delivery question in the dialog.
- `admin-approvals.js`: the one-line note, a question before refusing, chips for a team member's own list.
- `admin-staff.js`: list first, the role cards, «وقّفه» and «تعديل» on the row, the rest inside the edit panel.
- `admin-activity.js`: day groups, day chips, the tags; `admin-rights.js`: chips, one-line note;
  `admin-preview.js`: the state card and the one-line invitation; `admin-backup.js`: the fold.
- Every `confirm()` on these screens becomes the shell's dialog: coupon delete, expense delete, withdrawing a
  request, turning off / removing / a new link for a team member, the preview switch, turning off and removing an
  invitation, deleting a backup, leaving unsaved prices.

**Server**

- Already there since round one, nothing left to build: the wallet in the customers answer, credit by hand, the
  payment settings, the delivery warning, 24 hours by default, a transfer more than 5% over as an approval request.
- The seven faults listed under "Round two" (the first is a permissions fix: no wallet for a role without amounts).
- Delivery prices changed by Management only, if the owner says so (today a Finance change waits for approval).
- Activity and approval summaries in Arabic without «·» or «—» between parts (or the page replaces them, as here).
- A team member's waiting expenses in the accounts answer, as coupons already carry `waiting` (the mock-up reads
  them from the approvals list).
- Accounts' own wording for making costs (see "Round two").

---

## Open questions for the owner

The nine of round one, same numbers. **Two are settled by the new code** (3 and 4); the rest stand as they were.

1. Accounts no longer shows the tile "shipped (collected / due)": "paid" and "not paid yet" lead instead. OK?
2. Delivery prices sit in the settings part, Management only. Today Finance may propose a change that waits for
   approval (`costs.edit`, still so in the new code, and today's card says so). Keep it Management only?
3. *Settled:* an unpaid order is held 24 hours; the code's default is now 24 and the screen shows the saved value.
4. *Settled:* who confirms transfers is the Finance role (`payments` in `src/roles.js`), not a tick per person.
   The screens now say so. (If the owner wants it per person after all, that is a new permission.)
5. Only Management sees a customer's wallet in the design: Operations sees no amounts, and Finance cannot open
   Customers (403 today). Should Finance see customers and their wallets? (Today's code shows Operations the
   balance: fault 1 above.)
6. Number boxes on the Arabic page show Arabic digits (٤٥٠). OK, or keep 450 inside boxes?
7. A coupon, a team member and (on the phone) an expense take one more tap, because the list now comes first. OK?
8. Prices and costs has one Save for everything typed, not a Save per product. OK?
9. Pausing a coupon now asks first. Keep the question, or pause at once and only offer «تراجع»?

One new, small: the credit form picks «زوّد» / «نقّص» instead of a typed minus sign. OK?

---

## Defects still in the pictures

- Accounts, profit and orders, on a computer: with only two products sold, the "By product" card is mostly
  white (it is as tall as the statement beside it).
- Product names and sizes come from the catalogue as they are («بلوك نوت (50 ورقة)», «325 مل» keep 0-9 digits);
  so does the server's «(104 ملف)» in the activity log.
- Everything added for the pictures happened in the same minute, so times repeat (all "29 November, 8:00"),
  and both backups carry the same time.
- The seed's own activity lines say «الإدارة» with «دخول طوارئ»: that is the lab's shared-password sign-in.
- An approval card repeats the server's summary in its details (e.g. «تكلفة الشحن: ٦٠ ج.م.» twice): the server's text.
- `accounts-prices-after-more.desk.ar`, `accounts-after-costs.desk.ar` and `accounts-after-cancelled.desk.ar` are
  scrolled pages: the row at the top is cut by the bar that stays on screen, as on any scrolled page.
- English: what a customer or the team typed stays in Arabic (a coupon's note, the seed customer's name), as it
  should; the shell's logo is the Arabic one.
- "Before" pictures show the lab's two banners (emergency sign-in, weak password): today's page, not the design.

---

## Pictures (`out/`)

`desk` = computer 1366 px, `m360` = phone 360 px; `ar` / `en`. "before" is today's dashboard without the new layout.

- **Accounts** (30). Before: `accounts-before.desk.ar`, `accounts-before.m360.ar`, `accounts-expenses-before.desk.ar`, `accounts-expenses-before.m360.ar`, `accounts-prices-before.desk.ar`, `accounts-prices-before.m360.ar`. After: `accounts-after-cancelled.desk.ar`, `accounts-after-costs.desk.ar`, `accounts-after-finance.desk.ar`, `accounts-after.desk.ar`, `accounts-after.desk.en`, `accounts-after.m360.ar`, `accounts-expenses-after-finance.desk.ar`, `accounts-expenses-after-finance.m360.ar`, `accounts-expenses-after-open.m360.ar`, `accounts-expenses-after.desk.ar`, `accounts-expenses-after.m360.ar`, `accounts-prices-after-finance.desk.ar`, `accounts-prices-after-more.desk.ar`, `accounts-prices-after-open-screen.m360.ar`, `accounts-prices-after-open.m360.ar`, `accounts-prices-after-unsaved.desk.ar`, `accounts-prices-after-unsaved.desk.en`, `accounts-prices-after.desk.ar`, `accounts-prices-after.m360.ar`, `accounts-settings-after-free.desk.ar`, `accounts-settings-after-free.m360.ar`, `accounts-settings-after.desk.ar`, `accounts-settings-after.desk.en`, `accounts-settings-after.m360.ar`.
- **Coupons** (12). Before: `coupons-before.desk.ar`, `coupons-before.m360.ar`. After: `coupons-after-delete.desk.ar`, `coupons-after-delete.m360.ar`, `coupons-after-finance.desk.ar`, `coupons-after-open-limits.desk.ar`, `coupons-after-open.desk.ar`, `coupons-after-open.m360.ar`, `coupons-after-pause.desk.ar`, `coupons-after.desk.ar`, `coupons-after.desk.en`, `coupons-after.m360.ar`.
- **Customers** (15). Before: `customers-before.desk.ar`, `customers-before.m360.ar`. After: `customers-after-credit-toomuch.m360.ar`, `customers-after-credit.desk.ar`, `customers-after-credit.m360.ar`, `customers-after-notfound.desk.ar`, `customers-after-notfound.m360.ar`, `customers-after-operations.desk.ar`, `customers-after-seed.desk.ar`, `customers-after.desk.ar`, `customers-after.desk.en`, `customers-after.m360.ar`, `customers-before-credit.desk.ar`, `customers-before-prepay.desk.ar`, `customers-before-wallet.desk.ar`.
- **Approvals / My requests** (12). Before: `approvals-before.desk.ar`, `approvals-before.m360.ar`. After: `approvals-after-all.desk.ar`, `approvals-after-empty.desk.ar`, `approvals-after-empty.m360.ar`, `approvals-after-mine-empty.desk.ar`, `approvals-after-mine.desk.ar`, `approvals-after-mine.m360.ar`, `approvals-after-refuse.desk.ar`, `approvals-after.desk.ar`, `approvals-after.desk.en`, `approvals-after.m360.ar`.
- **Team and roles** (10). Before: `staff-before.desk.ar`, `staff-before.m360.ar`. After: `staff-after-add.desk.ar`, `staff-after-empty.desk.ar`, `staff-after-link.desk.ar`, `staff-after-open.desk.ar`, `staff-after-open.m360.ar`, `staff-after.desk.ar`, `staff-after.desk.en`, `staff-after.m360.ar`.
- **Activity log** (8). Before: `activity-before.desk.ar`, `activity-before.m360.ar`. After: `activity-after-empty.desk.ar`, `activity-after-empty.m360.ar`, `activity-after-mine.desk.ar`, `activity-after.desk.ar`, `activity-after.desk.en`, `activity-after.m360.ar`.
- **Rights requests** (9). Before: `rights-before.desk.ar`, `rights-before.m360.ar`. After: `rights-after-all.desk.ar`, `rights-after-empty.desk.ar`, `rights-after-empty.m360.ar`, `rights-after-operations.desk.ar`, `rights-after.desk.ar`, `rights-after.desk.en`, `rights-after.m360.ar`.
- **Private preview** (8). Before: `preview-before.desk.ar`, `preview-before.m360.ar`. After: `preview-after-ask.desk.ar`, `preview-after-empty.desk.ar`, `preview-after-empty.m360.ar`, `preview-after.desk.ar`, `preview-after.desk.en`, `preview-after.m360.ar`.
- **Backups** (8). Before: `backup-before.desk.ar`, `backup-before.m360.ar`. After: `backup-after-empty.desk.ar`, `backup-after-empty.m360.ar`, `backup-after-making.desk.ar`, `backup-after.desk.ar`, `backup-after.desk.en`, `backup-after.m360.ar`.

---

## Wording

Friendly Egyptian Arabic, short; «الإدارة» / "Management", «العميل», «الموقع», «واتساب» with its logo. English plain
and in sentence case. Nothing new says "cash on delivery". On the Arabic page no «·» stands next to a number.

**The changes that matter (today → the mock-up)**

| Today | The mock-up | Why |
|---|---|---|
| «⬇ تصدير لإكسل (CSV)» / "⬇ Export to Excel (CSV)"; «نزّل CSV» / "Export CSV" | «نزّل ملف إكسل» / "Download for Excel" | A19 |
| «اتدفع» as one of eight tiles | «اتدفع الشهر ده» / "Paid this month" and «لسه ما اتدفعش» / "Not paid yet" as the two lead numbers | A11 |
| «تقريبي: فيه منتجات من غير تكاليف» under a number, and a pink bar | the tag «تقريبي» / "approximate" and one note «الربح تقريبي: ١٦ قطعة اتباعت من غير تكاليف متسجلة، فتكلفتها محسوبة صفر. سجّل التكاليف» | A11 |
| «اتشحن (فلوس محصلة/مستحقة)» | not drawn | prepayment |
| «تكلفة الشحن لكل طلب» / "Shipping cost per order" | «تكلفة المندوب المعتادة للطلب» / "Usual courier cost per order" | says whose cost it is |
| «التكاليف مش متسجلة» in red under each of 119 names | the tag «من غير تكاليف» / "No costs yet" | calmer |
| «٢ منتجات أسعارها لسه ما اتحفظتش.» + «احفظهم كلهم» | «منتجين لسه ما اتحفظوش» + «تراجع» + «حفظ (٢)» (Finance: «ابعت للموافقة (٢)») | A2 |
| «الأسعار حسب المقاس (٦)» | «حسب المقاس (٦)» / "By size (6)" | shorter |
| «بيانات الدفع (الدفع المقدّم)», «رقم فودافون كاش», «عنوان أو رقم إنستاباي», «الطلب اللي ماتدفعش يستنى (ساعة)» | «إعدادات الدفع بالتحويل», «رقم فودافون كاش اللي بيظهر للعميل», «عنوان إنستاباي اللي بيظهر للعميل», «الطلب اللي ما اتدفعش يتلغى بعد (ساعة)» | the owner's approved card |
| «إيقاف» / "Pause" on a coupon, no question | «إيقاف مؤقت» / "Pause", asked: «توقّف الكوبون EID20 مؤقتًا؟ العملاء مش هيقدروا يستخدموه لحد ما تشغّله تاني…» | A18, A7 |
| «حذف الكوبون EID20؟ الطلبات اللي استخدمته هتفضل بخصمها.» (browser box) | «تحذف الكوبون EID20؟ الكوبون هيتشال ومش هيرجع، والعملاء مش هيقدروا يستخدموه. اتستخدم مرتين، والطلبات اللي استخدمته هتفضل بخصمها.» with «وقّفه مؤقتًا بدل كده» | A7 |
| «حذف المصروف ده؟» (browser box) | «تحذف المصروف ده؟ «Facebook ads»، ٩٥٠ ج.م.، الأحد، ١٥ نوفمبر. صافي الربح هيزيد ٩٥٠ ج.م.، ومش هيرجع.» | A7 |
| «مفيش عملاء.» | «مفيش حساب بالرقم ده» / "No account with this number" (or «بالاسم ده») | A14 |
| «دوّر على العميل بالاسم أو الموبايل أو الإيميل. لو نسي كلمة المرور…» (three lines) | «العملاء اللي عملوا حساب على الموقع بس. اللي طلب من غير حساب تلاقيه في «كل الطلبات».» | A14 |
| «من ١٦ نوفمبر ٢٠٢٦، ١٠:٤٥ م» | «عنده حساب من ١٦ نوفمبر» / "account since 16 November" | says what the date is |
| «طلباتي» / "My requests"; «الغي الطلب» / "Cancel request" | «طلباتي للموافقة» / "My requests"; «اسحب الطلب» / "Withdraw" | "cancel the request" read like cancelling an order |
| «اسم المستخدم» with the name in typewriter letters | «اسم الدخول: sara» / "Sign-in name: sara" | A19 |
| «لسه معملش كلمة السر», «لسه مدخلش» | «لسه ما عملش كلمة السر», «لسه ما دخلش» | one way of writing the negative |
| «الإدارة (دخول الطوارئ)» + «الإدارة» + «دخول طوارئ» on each log line | «الإدارة» + the tag «دخول طوارئ» | said once |
| «حالة الشغل: ‎#POD-1007 · مج سيراميك: اتطبع» | «حالة الشغل: POD-1007، مج سيراميك: اتطبع» | A20 |
| «مفيش حاجة متسجلة بالفلاتر دي.» | «مفيش حاجة متسجلة في الأيام دي» + «غيّر الأيام أو الشخص.» + «اعرض الكل» | plain words |
| «بتيجي من صفحة «الحقوق وطلبات الإزالة»: حد بيقول…» (two long lines) | «حد بيقول إن تصميم بيستخدم شغله أو اللوجو بتاعه من غير إذن. راجع التصميم ورد عليه، وبعدين علّم الطلب إنه خلص.» | one line |
| «طول ما الموقع خاص، اللي بتدعيهم بس (وإنت والموظفين)… صفحة "قريبًا"» | «المدعوين (وإنت والفريق) بس يقدروا يفتحوه. أي حد تاني بيشوف صفحة «قريبًا»، وجوجل مش بيظهّره في البحث.» | A17 |
| «كود الموقع محفوظ على GitHub، وكلمات السر والمفاتيح في إعدادات Hostinger، فمش جوه الملف ده.» | behind «الملف مافيهوش إيه؟»: «كود الموقع وكلمات السر مش جوه الملف: دول محفوظين عند اللي بيدير الاستضافة.» and one line «للمبرمج: …» | A19 |

**Every text of the mock-up**, Arabic and English, by screen. "today's" = the same words are in the dashboard now;
"new" = new or changed, which includes the words of the approved payment design (the wallet, the transfer
settings) because the dashboard does not have them yet. (`…` stands for a value put in by the page. Made by
`work/wording.js` from `mod.js`.)

**Accounts: shared**

| Arabic | English | |
|---|---|---|
| الشهر ده | This month | today's |
| الشهر اللي فات | Last month | today's |
| السنة دي | This year | today's |
| كل الوقت | All time | today's |
| اختار تواريخ | Choose dates | today's |
| اتدفع الشهر ده | Paid this month | new |
| اتدفع الشهر اللي فات | Paid last month | new |
| اتدفع السنة دي | Paid this year | new |
| اتدفع لحد دلوقتي | Paid so far | new |
| اتدفع في الأيام دي | Paid in these days | new |

**Accounts: frame**

| Arabic | English | |
|---|---|---|
| الأرباح والطلبات | Profit and orders | new |
| الأرباح | Profit | new |
| الأسعار والتكاليف | Prices and costs | new |
| الأسعار | Prices | new |
| المصروفات | Expenses | today's |
| إعدادات التوصيل والدفع | Delivery and payment settings | new |
| الإعدادات | Settings | new |
| أي تعديل منك على التكاليف أو المصروفات بيتبعت للإدارة للموافقة، وبتتابعه من «طلباتي للموافقة». أسعار البيع للإدارة بس. | Your changes to costs and expenses go to Management for approval; follow them under "My requests". Selling prices are Management's alone. | new |
| الحسابات | Accounts | today's |
| اللي اتدفع واللي لسه، وبعدها المبيعات والتكاليف والربح. | What was paid and what is still unpaid, then sales, costs and profit. | new |

**Accounts: profit and orders**

| Arabic | English | |
|---|---|---|
| ثانية واحدة… | One moment… | new |
| تقريبي | approximate | new |
| لازم يرجع | To refund | today's |
| طلبات مدفوعة واتلغت، لسه فلوسها مارجعتش | Paid orders that were cancelled, not refunded yet | today's |
| فلوس دخلت فعلًا | Money that actually came in | new |
| لسه ما اتدفعش | Not paid yet | new |
| شوف الطلبات دي | See these orders | new |
| مفيش طلبات مستنية دفع | No orders are waiting for payment | new |
| المبيعات والربح | Sales and profit | new |
| المبيعات (شامل الشحن) | Sales (including shipping) | new |
| تكلفة المنتجات والتنفيذ | Product and making costs | new |
| الخام + الطباعة أو الحفر + التغليف | blank + printing or engraving + packaging | new |
| تكلفة الشحن (المندوب) | Shipping cost (courier) | today's |
| العملاء دفعوا | Customers paid | new |
| شحن | for shipping | new |
| إجمالي الربح | Gross profit | today's |
| المصروفات | Expenses | today's |
| صافي الربح | Net profit | today's |
| الربح تقريبي: | Profit is approximate: | new |
| اتباعت من غير تكاليف متسجلة، فتكلفتها محسوبة صفر. | sold with no costs filled in, so their cost counts as 0. | new |
| سجّل التكاليف | Fill in the costs | new |
| المنتج | Product | today's |
| المباع | Sold | today's |
| المبيعات | Sales | today's |
| التكلفة | Cost | today's |
| الربح | Profit | today's |
| حسب المنتج | By product | today's |
| مفيش طلبات في الفترة دي. | No orders in this period. | today's |
| التكلفة الحقيقية للقطعة | Real cost of this item | new |
| الشحن | Shipping | today's |
| اللي المندوب أخده فعلًا | What the courier really charged | new |
| سيبها فاضية عشان تتحسب من «الأسعار والتكاليف». بتتحفظ أول ما تخرج من الخانة | Leave a box empty to use "Prices and costs". Saved when you leave the box | new |
| ، وبتتبعت للإدارة للموافقة. | , then sent to Management for approval. | new |
| الطلب | Order | today's |
| المنتجات | Items | today's |
| قيمة الطلب | Order value | today's |
| تكلفة الشحن | Shipping cost | today's |
| اتشحن | shipped | today's |
| لسه ما اتشحنش | not shipped yet | new |
| إغلاق | Close | today's |
| التكاليف | Costs | today's |
| مفيش طلبات في الفترة دي | No orders in this period | today's |
| غيّر الفترة من فوق. | Change the period above. | new |
| شامل | incl. | new |
| شحن | shipping | new |
| اترجعت فلوسه | Refunded | new |
| مدفوع ولسه ما رجعش | Paid, not refunded yet | new |
| ما كانش مدفوع | Was not paid | new |
| الطلبات اللي اتلغت في الفترة دي | Orders cancelled in this period | new |
| مش محسوبة في الأرقام اللي فوق | not counted in the figures above | new |
| الملف بينزل: شوف التحميلات في المتصفح. | The file is downloading: see your browser's downloads. | new |
| نزّل ملف إكسل | Download for Excel | new |
| من | From | today's |
| يوم/شهر/سنة | dd/mm/yyyy | new |
| لحد | To | new |
| الطلبات | Orders | today's |
| الربح = قيمة الطلب − تكلفة المنتج والتنفيذ − تكلفة الشحن | Profit = order value − product and making cost − shipping cost | new |

**Accounts: prices and costs**

| Arabic | English | |
|---|---|---|
| السعر | Price | new |
| سعر البيع | Selling price | today's |
| + كل وجه إضافي | + each extra side | today's |
| المنتج الخام | Blank product | new |
| تنفيذ أول وجه | Making, 1st side | new |
| التنفيذ (أول وجه) | Making (1st side) | new |
| تنفيذ وجه إضافي | Making, extra side | new |
| التنفيذ (كل وجه إضافي) | Making (each extra side) | new |
| تطريز | Embroidery | today's |
| تغليف وأخرى | Packaging, other | new |
| تغليف وأخرى | Packaging and other | new |
| مفيش منتج بالاسم ده | No product by that name | today's |
| جرّب اسم تاني، أو شيل الفلتر. | Try another name, or clear the filter. | new |
| اعرض كل المنتجات | Show all products | new |
| لسه ما اتحفظش | Not saved yet | new |
| من غير تكاليف | No costs yet | new |
| حسب المقاس | By size | new |
| سعر البيع | Selling price | today's |
| ربح القطعة | profit per piece | new |
| أسعار البيع للإدارة بس. | Selling prices are Management's alone. | new |
| التكاليف على القطعة (ج.م) | Costs per piece (EGP) | new |
| الربح في القطعة: | Profit per piece: | today's |
| هيتحسب لما تكتب التكاليف | shows once the costs are typed | new |
| المنتج | Product | today's |
| سعر البيع (ج.م) | Selling price (EGP) | new |
| للإدارة بس | Management only | new |
| الربح في القطعة | Profit per piece | today's |
| معروض | Showing | new |
| من | of | new |
| اعرض كمان | Show more | new |
| كل الأسعار والتكاليف محفوظة | Every price and cost is saved | new |
| حفظ | Save | today's |
| ابعت للموافقة | Send for approval | new |
| اتحفظ. الأسعار الجديدة ظاهرة في الموقع دلوقتي. | Saved. The new prices show on the site now. | new |
| اتبعت للإدارة للموافقة. | Sent to Management for approval. | new |
| رجعنا للأسعار المحفوظة. | Back to the saved prices. | new |
| تراجع | Undo | today's |
| ثانية واحدة… | One moment… | new |
| الكل | All | today's |
| تكلفة المندوب المعتادة للطلب | Usual courier cost per order | new |
| ج.م | EGP | today's |
| سعر البيع بيتغير في الموقع أول ما تحفظ. التكاليف هي اللي القطعة بتكلفهولك، وكل طلب بيحتفظ بتكاليف يومه. «التنفيذ» هو الطباعة أو الحفر أو القص، حسب المنتج. | A selling price changes on the site as soon as you save. Costs are what a piece costs you; each order keeps the costs of its day. "Making" is the printing, engraving or cutting, as the product needs. | new |
| التكاليف هي اللي القطعة بتكلفها، وكل طلب بيحتفظ بتكاليف يومه. «التنفيذ» هو الطباعة أو الحفر أو القص، حسب المنتج. أسعار البيع هنا للعلم بس. | Costs are what a piece costs; each order keeps the costs of its day. "Making" is the printing, engraving or cutting, as the product needs. Selling prices are here for reference only. | new |
| دوّر على منتج… | Find a product… | today's |

**Accounts: expenses**

| Arabic | English | |
|---|---|---|
| خامات ومنتجات | Materials and blanks | new |
| طباعة | Printing | today's |
| شحن | Shipping | today's |
| تسويق وإعلانات | Marketing and ads | new |
| إيجار وفواتير | Rent and bills | new |
| مرتبات | Salaries | today's |
| معدات | Equipment | today's |
| أخرى | Other | today's |
| ضيف المصروف | Add the expense | new |
| ابعته للموافقة | Send for approval | today's |
| سجّل مصروف | Record an expense | new |
| التاريخ | Date | today's |
| النوع | Type | today's |
| الوصف | Description | today's |
| مثلًا: إعلان فيسبوك | e.g. Facebook ad | new |
| المبلغ (ج.م) | Amount (EGP) | today's |
| المصروف اتسجل. | The expense is recorded. | new |
| اتبعت للإدارة للموافقة. | Sent to Management for approval. | new |
| إلغاء | Cancel | today's |
| المصروف « | The expense " | new |
| » | " | new |
| اسحب الطلب | Withdraw | new |
| تحذف المصروف ده؟ | Delete this expense? | new |
| صافي الربح هيزيد | Net profit goes up by | new |
| ، ومش هيرجع. | , and it cannot be brought back. | new |
| . الحذف بيستنى موافقة الإدارة. | . Deleting waits for Management's approval. | new |
| احذف المصروف | Delete the expense | new |
| المصروف اتحذف. | The expense is deleted. | new |
| طلب الحذف اتبعت للإدارة. | The delete request went to Management. | new |
| حذف | Delete | today's |
| مصروفات | Expenses, | new |
| مفيش مصروفات في الفترة دي | No expenses in this period | today's |
| سجّل الإيجار والإعلانات والمرتبات عشان صافي الربح يبقى مظبوط. | Record rent, ads and salaries so that net profit is right. | new |

**Accounts: delivery and payment settings**

| Arabic | English | |
|---|---|---|
| أسعار التوصيل للعملاء | Delivery prices for customers | today's |
| اللي العميل بيدفعه في الطلب، لكل المحافظات. | What the customer pays at checkout, for every governorate. | new |
| التوصيل (ج.م) | Delivery (EGP) | today's |
| مجاني من طلب بـ (ج.م) | Free from an order of (EGP) | today's |
| لو كتبت صفر: التوصيل يبقى مجاني لكل الطلبات. | Type 0 and delivery is free on every order. | new |
| رسوم التوصيل السريع (ج.م) | Express fee (EGP) | today's |
| حفظ | Save | today's |
| إعدادات الدفع بالتحويل | Settings for paying by transfer | new |
| البيانات اللي العميل بيحوّل عليها. الإدارة بس اللي بتشوفها وتغيّرها. | Where customers send their transfer. Only Management sees and changes this. | new |
| لسه مفيش رقم فودافون كاش ولا عنوان إنستاباي: من غير واحد منهم العملاء مش هيقدروا يطلبوا بالدفع المقدّم. | No Vodafone Cash number or InstaPay address yet: without one of them customers cannot order with payment in advance. | new |
| رقم فودافون كاش اللي بيظهر للعميل | Vodafone Cash number shown to the customer | new |
| عنوان أو رقم إنستاباي اللي بيظهر للعميل | InstaPay address or number shown to the customer | new |
| الطلب اللي ما اتدفعش يتلغى بعد (ساعة) | An unpaid order is cancelled after (hours) | new |
| العميل بيشوف: «بنراجع التحويلات خلال ساعات قليلة». | The customer sees: "We check transfers within a few hours". | new |
| بيانات الدفع اتحفظت. | Payment details saved. | today's |
| مين بيأكّد وصول التحويلات؟ | Who confirms that a transfer arrived? | new |
| الإدارة، وأي حد دوره «الحسابات». اسم اللي أكّد بيتسجل جنب المبلغ، والمبلغ مش بيتغيّر بعد التأكيد. | Management, and anyone with the Finance role. The name of whoever confirmed is recorded next to the amount, and the amount cannot be changed afterwards. | new |
| مبلغ أكتر من المطلوب بأكتر من ٥٪ من حد في الفريق بيستنى موافقة الإدارة من «الموافقات». | An amount more than 5% over the amount due, entered by a team member, waits for Management under "Approvals". | new |
| شوف مين دوره «الحسابات» | See who has the Finance role | new |

**Coupons**

| Arabic | English | |
|---|---|---|
| شغال | Active | today's |
| متوقف مؤقتًا | Paused | new |
| انتهى | Ended | new |
| خلصت مراته | Used up | new |
| خصم | (none) | new |
| (none) | off | new |
| شحن مجاني | Free shipping | today's |
| لحد | up to | new |
| للطلبات من | orders from | new |
| بيتطبّق لوحده | automatic | today's |
| حفظ | Save | today's |
| ابعته للموافقة | Send for approval | today's |
| كوبون جديد | New coupon | today's |
| الكود | Code | today's |
| نوع الخصم | Discount | today's |
| نسبة خصم (٪) | Percentage off (%) | new |
| مبلغ خصم (ج.م) | Amount off (EGP) | today's |
| نسبة الخصم (٪) | Percent off (%) | new |
| الكوبون اتحفظ وشغال دلوقتي. | The coupon is saved and active now. | new |
| اتبعت للإدارة للموافقة. | Sent to Management for approval. | new |
| إلغاء | Cancel | today's |
| حدود وشروط | Limits and conditions | new |
| لو حابب: أقصى خصم، أقل طلب، عدد المرات، التواريخ، الأقسام | optional: maximum discount, minimum order, uses, dates, categories | new |
| سيب أي خانة فاضية لو مش عايز حد. | Leave a box empty for no limit. | new |
| أقصى خصم (ج.م) | Maximum discount (EGP) | today's |
| أقل قيمة طلب (ج.م) | Minimum order (EGP) | today's |
| عدد مرات الاستخدام كلها | Total uses allowed | new |
| مرات لكل عميل | Uses per customer | today's |
| يبدأ يوم | Starts on | today's |
| يوم/شهر/سنة | dd/mm/yyyy | new |
| ينتهي يوم | Ends on | today's |
| لأقسام معينة بس | Only for these categories | today's |
| لو ما اخترتش حاجة: كل المنتجات. | None picked: all products. | new |
| يتطبّق لوحده من غير كود | Apply automatically, no code needed | today's |
| وقت الطلب الموقع بيطبّق الكوبون الأوفر للعميل. خصم واحد لكل طلب. | At checkout the site applies whichever coupon saves the customer most. One discount per order. | new |
| يشتغل أول ما يتحفظ | Active as soon as it is saved | new |
| ملاحظة (الفريق بس اللي بيشوفها) | Note (only the team sees it) | new |
| اتستخدم …، والطلبات اللي استخدمته هتفضل بخصمها. | It was used …; orders that used it keep their discount. | new |
| لسه ما اتستخدمش. | It has not been used yet. | new |
| توقّف الكوبون … مؤقتًا؟ | Pause the coupon …? | new |
| العملاء مش هيقدروا يستخدموه لحد ما تشغّله تاني. | Customers cannot use it until you turn it on again. | new |
| وقّفه مؤقتًا | Pause it | new |
| الكوبون … اتوقف مؤقتًا. | The coupon … is paused. | new |
| تحذف الكوبون …؟ | Delete the coupon …? | new |
| الكوبون هيتشال ومش هيرجع، والعملاء مش هيقدروا يستخدموه. | The coupon is removed for good and customers cannot use it. | new |
| احذف الكوبون | Delete the coupon | new |
| وقّفه مؤقتًا بدل كده | Pause it instead | new |
| الكوبون … اتحذف. | The coupon … is deleted. | new |
| طلب الحذف اتبعت للإدارة. | The delete request went to Management. | new |
| مش هيشتغل غير لما الإدارة توافق. | It works only after Management approves. | new |
| الكوبون | The coupon | new |
| اسحب الطلب | Withdraw | new |
| الكوبون … شغال تاني. | The coupon … is active again. | new |
| إيقاف مؤقت | Pause | new |
| شغّله | Turn on | new |
| تعديل | Edit | today's |
| حذف | Delete | today's |
| الكوبونات | Coupons | today's |
| أكواد خصم العميل بيكتبها وقت الطلب. | Discount codes the customer types at checkout. | new |
| أي كوبون جديد أو تعديل بيستنى موافقة الإدارة. | A new coupon or a change waits for Management's approval. | new |
| الكل | All | today's |
| شغالة | Active | new |
| متوقفة أو منتهية | Paused or ended | new |
| كوبون | Coupon | new |
| مفيش كوبونات بالحالة دي | No coupons in this state | new |
| جرّب «الكل». | Try "All". | new |
| لسه مفيش كوبونات | No coupons yet | new |
| اعمل أول كوبون من «+ كوبون»: كود، ونوع الخصم، وقيمته. | Make the first one with "+ Coupon": a code, the kind of discount and its value. | new |
| ما ينفعش: الرصيد مش بينزل تحت الصفر. أقصى مبلغ تنقّصه | Not possible: the balance cannot go under zero. The most you can take off is | new |
| الرصيد بعد الحفظ: | Balance after saving: | new |
| بيتسجل باسمك ومعاه السبب. | Kept with your name and the reason. | new |

**Customer accounts**

| Arabic | English | |
|---|---|---|
| لسه ما طلبش | No orders yet | new |
| آخر طلب | last order | new |
| دخول بجوجل | Signs in with Google | new |
| عنده حساب من | account since | new |
| طلباته | Their orders | new |
| ضيف أو صحّح الرصيد | Add or correct credit | today's |
| رابط تغيير كلمة المرور جاهز: شغال ٢٤ ساعة ومرة واحدة. | The password link is ready: it works once, for 24 hours. | new |
| رابط تغيير كلمة المرور | Password reset link | today's |
| مفيش حساب بالرقم ده | No account with this number | new |
| مفيش حساب بالاسم ده | No account by that name | new |
| هنا العملاء اللي عملوا حساب بس. اللي طلب من غير حساب تلاقيه في «كل الطلبات». | This screen lists only customers who made an account. Someone who ordered without one is in "All orders". | new |
| دوّر عليه في كل الطلبات | Look for it in All orders | new |
| ضيف أو صحّح رصيد العميل ده | Add or correct this customer's credit | today's |
| الرصيد دلوقتي | balance now | new |
| هتعمل إيه؟ | What to do | new |
| زوّد الرصيد | Add credit | new |
| نقّص الرصيد | Take credit off | new |
| المبلغ (ج.م.) | Amount (EGP) | today's |
| السبب (بيتحفظ مع الرصيد) | Why (kept with the credit) | today's |
| إلغاء | Cancel | today's |
| اتحفظ في محفظة العميل. | Saved in the customer's wallet. | today's |
| احفظ الرصيد | Save the credit | today's |
| حسابات العملاء | Customer accounts | today's |
| العملاء اللي عملوا حساب على الموقع بس. اللي طلب من غير حساب تلاقيه في «كل الطلبات». | Only customers who made an account on the site. Someone who ordered without one is in "All orders". | new |
| لو عميل نسي كلمة المرور: الإدارة هي اللي بتعمله رابط تغيير. | A customer who forgot their password: Management makes them a reset link. | new |
| الاسم أو الموبايل أو الإيميل | Name, mobile or email | today's |
| معروض | Showing | new |
| من | of | new |
| لسه مفيش عملاء عملوا حساب | No customer has made an account yet | new |
| أول ما عميل يعمل حساب على الموقع هيظهر هنا. اللي طلبوا من غير حساب في «كل الطلبات». | A customer shows here once they make an account on the site. Those who ordered without one are in "All orders". | new |
| افتح كل الطلبات | Open All orders | new |

**Roles and names**

| Arabic | English | |
|---|---|---|
| الإدارة | Management | new |
| الحسابات | Finance | new |
| التشغيل | Operations | new |
| المنتجات والتصميمات | Catalogue | new |

**Approvals: the one pretend row**

| Arabic | English | |
|---|---|---|
| سارة | Sara | new |
| سجّل ٣٥٠ ج.م. للطلب POD-1015 | Recorded EGP 350 for order POD-1015 | new |
| المطلوب | Due | today's |
| المبلغ اللي وصل | Amount received | today's |
| ٣٥٠ ج.م. أكتر من المطلوب بأكتر من ٥٪: مش هيتحسب غير لما توافق. لو وافقت، الطلب يبقى مدفوع والـ٢٥ ج.م. الزيادة تتحفظ رصيد في محفظة العميل. | EGP 350 is more than 5% over the amount due: it counts only after you approve. If you do, the order becomes paid and the extra EGP 25 is saved as credit in the customer's wallet. | new |

**Approvals / My requests**

| Arabic | English | |
|---|---|---|
| مستني | Waiting | new |
| اتوافق عليه | Approved | new |
| اترفض | Rejected | new |
| اتسحب | Withdrawn | new |
| اتوافق عليه وما اتنفذش | Approved, not applied | new |
| من | by | new |
| رد الإدارة: | Management's note: | new |
| ملاحظة | Note | new |
| ملاحظة لـ | A note for | new |
| (لو حابب) | (optional) | new |
| تمام: الطلب POD-1015 بقى مدفوع، والزيادة اتحفظت في محفظة العميل. | Done: order POD-1015 is paid and the extra is saved in the customer's wallet. | new |
| تمام: التعديل اتنفذ وظاهر دلوقتي. | Approved: the change is live now. | new |
| وافق | Approve | new |
| ترفض الطلب ده؟ | Reject this request? | new |
| من | from | new |
| مفيش حاجة هتتغير في الموقع، وهو هيشوف إنه اترفض مع ملاحظتك. | Nothing changes on the site, and they will see it was rejected, with your note. | new |
| ارفض الطلب | Reject the request | new |
| اترفض، ومفيش حاجة اتغيرت. | Rejected: nothing was changed. | new |
| ارفض | Reject | new |
| تسحب الطلب ده؟ | Withdraw this request? | new |
| التعديل مش هيتعمل، والإدارة مش هتشوفه. | The change will not be made, and Management will not see it. | new |
| اسحب الطلب | Withdraw the request | new |
| الطلب اتسحب. | The request is withdrawn. | new |
| اسحب الطلب | Withdraw | new |
| اتبعت | Sent | today's |
| مستنية | Waiting | new |
| الكل | All | today's |
| اتردّ عليها | Answered | new |
| مفيش حاجة مستنية موافقتك | Nothing is waiting for your approval | new |
| أي تعديل من الفريق على المنتجات أو الفلوس هيظهر هنا، ومش هيتنفذ غير لما توافق. | Any change the team makes to products or money shows here, and happens only after you approve. | new |
| لسه مفيش طلبات | No requests yet | new |
| طلبات الفريق اللي وافقت عليها أو رفضتها هتفضل هنا. | Requests you approved or rejected stay here. | new |
| مفيش طلبات بالحالة دي | No requests in this state | new |
| جرّب «الكل». | Try "All". | new |
| لسه ما بعتش أي تعديل للموافقة | You have not sent any change for approval | new |
| لما تغيّر حاجة محتاجة موافقة الإدارة هتلاقيها هنا، وهتعرف اتوافق عليها ولا لأ. | When you change something that needs Management's approval you will find it here, with what was decided. | new |
| الموافقات | Approvals | new |
| طلباتي للموافقة | My requests | new |
| تعديلات الفريق على المنتجات والفلوس بتستنى هنا. مفيش حاجة بتتغير في الموقع غير لما الإدارة توافق. | The team's changes to products and money wait here. Nothing changes on the site until Management approves. | new |
| تعديلاتك اللي محتاجة موافقة الإدارة: كل طلب وحصل فيه إيه. | Your changes that need Management's approval: each one and what happened to it. | new |

**Team and roles**

| Arabic | English | |
|---|---|---|
| كل الشاشات | Every screen | new |
| بتوافق على تعديلات الفريق، وبتغيّر أسعار البيع والفريق والإعدادات وبيانات الدفع، وبتضيف أو تصحّح رصيد عميل. | Approves the team's changes; changes selling prices, the team, the settings and the payment details; adds or corrects a customer's credit. | new |
| كل الشاشات، والموافقة على تعديلات الفريق. | Every screen, and approving the team's changes. | new |
| الإنتاج، المراجعة، كل الطلبات، حسابات العملاء، فيلم DTF، المطابع، طلبات الحقوق | Production, Review, All orders, Customer accounts, DTF film, Printing houses, Rights requests | new |
| بيراجع التصميمات وينفّذ الشغل ويشحن على طول. إلغاء طلب بيستنى موافقة الإدارة. | Reviews designs, makes the jobs and ships at once. Cancelling an order waits for Management's approval. | new |
| ما بيشوفش أي فلوس: لا أسعار ولا مبالغ ولا أرباح. | Sees money: prices, amounts or profit. | new |
| مراجعة وتنفيذ وشحن، من غير أي فلوس. | Review, making and shipping; sees no money. | new |
| كل الطلبات بمبالغها، الحسابات، الكوبونات | All orders with their amounts, Accounts, Coupons | new |
| بيأكّد وصول التحويلات، واسمه بيتسجل جنب المبلغ. التكاليف والمصروفات والكوبونات واسترجاع الفلوس بتستنى موافقة الإدارة، وكمان تحويل أكتر من المطلوب بأكتر من ٥٪. | Confirms that a transfer arrived, with their name next to the amount. Costs, expenses, coupons and refunds wait for Management's approval, and so does a transfer more than 5% over the amount due. | new |
| ما بيغيّرش أسعار البيع ولا بيانات الدفع، ولا شغل الطلبات (تنفيذ وشحن). | Changes selling prices or the payment details, or works on orders (making, shipping). | new |
| تأكيد التحويلات، والتكاليف والمصروفات والكوبونات. | Confirming transfers; costs, expenses and coupons. | new |
| المنتجات، التصميمات الجاهزة | Products, Ready designs | new |
| بيضيف ويعدّل منتجات وتصميمات، وبتستنى موافقة الإدارة. | Adds and edits products and designs; they wait for Management's approval. | new |
| ما بيشوفش الطلبات ولا العملاء ولا الحسابات. | Sees orders, customers or accounts. | new |
| المنتجات والتصميمات الجاهزة. | Products and ready designs. | new |
| الفريق والصلاحيات | Team and roles | new |
| الشاشة دي للإدارة بس | This screen is for Management only | new |
| ضيف حد للفريق | Add a team member | new |
| هو اللي بيعمل كلمة السر بتاعته من لينك بيشتغل مرة واحدة بتبعتهوله (صالح ٤٨ ساعة). محدش غيره بيشوفها. | They set their own password from a one-time link you send them (it works for 48 hours). Nobody else sees it. | new |
| الاسم | Name | today's |
| اسم الدخول | Sign-in name | new |
| حروف إنجليزي صغيرة وأرقام، من ٣ لـ ٣٠. | Small English letters and numbers, 3 to 30. | new |
| الدور (ممكن أكتر من واحد) | Role (more than one is fine) | new |
| إلغاء | Cancel | today's |
| ضيفه واعمل لينك التفعيل | Add and make the set-up link | new |
| لينك التفعيل لـ | Set-up link for | new |
| بيشتغل مرة واحدة خلال ٤٨ ساعة. ابعته لصاحبه بس: اللي يفتحه هو اللي بيعمل كلمة السر. | It works once, within 48 hours. Send it only to them: whoever opens it sets the password. | new |
| ابعته على واتساب | Send on WhatsApp | today's |
| انسخ | Copy | new |
| تمام | Done | new |
| متوقف | Turned off | new |
| لسه ما عملش كلمة السر | Has not set a password yet | new |
| شغال | Active | today's |
| توقّف …؟ | Turn off …? | new |
| هيخرج من كل الأجهزة ومش هيقدر يدخل غير لما تشغّله تاني. | They are signed out everywhere and cannot sign in until you turn them on again. | new |
| وقّفه | Turn off | new |
| … اتوقف وخرج من كل الأجهزة. | … is turned off and signed out everywhere. | new |
| تشيل … من الفريق؟ | Remove … from the team? | new |
| الدخول بتاعه هيقف ومش هيرجع، وسجل النشاط هيفضل محتفظ باللي عمله. | Their sign-in stops for good. The activity log keeps what they did. | new |
| شيله من الفريق | Remove from the team | new |
| وقّفه بدل كده | Turn off instead | new |
| اتشال …. | … is removed. | new |
| تعمل لينك تفعيل جديد لـ…؟ | Make a new set-up link for …? | new |
| أي لينك قديم هيقف. ينفع كمان لو نسي كلمة السر: بيعمل واحدة جديدة من اللينك. | Any earlier link stops working. Also for a forgotten password: they set a new one from the link. | new |
| اعمل لينك جديد | Make a new link | new |
| ما ينفعش تشيل دور الإدارة من نفسك أو توقّف نفسك. | You cannot remove your own Management role or turn yourself off. | new |
| بيأكّد وصول التحويلات: ده جزء من دور «الحسابات». | Confirms that transfers arrived: that is part of the Finance role. | new |
| عشان يأكّد وصول التحويلات: اديله دور «الحسابات». | To let them confirm transfers: give them the Finance role. | new |
| لينك تفعيل جديد | New set-up link | new |
| اتحفظ. | Saved. | today's |
| حفظ | Save | today's |
| إنت | You | new |
| اسم الدخول: | Sign-in name: | new |
| آخر دخول | last signed in | new |
| لسه ما دخلش | never signed in | new |
| … يقدر يدخل تاني. | … can sign in again. | new |
| شغّله | Turn on | new |
| تعديل | Edit | today's |
| كل دور بيشوف ويعمل إيه | What each role sees and does | new |
| بيشوف | Sees | new |
| بيعمل | Does | new |
| ممنوع | Never | new |
| كل اللي بيتعمل بيتسجل في «سجل النشاط» باسم صاحبه. | Everything done is recorded in the activity log under the person's name. | new |
| مين بيدخل لوحة التحكم، وكل واحد بيشوف ويعمل إيه. | Who signs in to the dashboard, and what each person sees and does. | new |
| في الفريق | on the team | new |
| لسه مفيش حد في الفريق | Nobody is on the team yet | new |
| ضيف أول واحد واختار له دور. هو اللي بيعمل كلمة السر بتاعته من لينك بتبعتهوله. | Add the first person and pick a role. They set their own password from a link you send. | new |

**Activity log**

| Arabic | English | |
|---|---|---|
| اتعمل | Done | new |
| اتبعت للموافقة | Sent for approval | new |
| اترفض | Refused | new |
| حصلت مشكلة | Failed | new |
| النهارده، | Today, | new |
| دخول طوارئ | Emergency sign-in | new |
| (دخول الطوارئ) | (emergency sign-in) | new |
| كل الفريق | Everyone | new |
| الكل | All | today's |
| النهارده | Today | new |
| آخر ٧ أيام | Last 7 days | new |
| اختار أيام | Choose days | new |
| سجل النشاط | Activity log | new |
| كل حاجة اتعملت في لوحة التحكم: مين، وإمتى، وإيه، وحصل إيه. الأحدث الأول. | Everything done in the dashboard: who, when, what and how it ended. Newest first. | new |
| اللي عملته في لوحة التحكم. الأحدث الأول. | What you did in the dashboard. Newest first. | new |
| الشخص | Person | new |
| نزّل ملف إكسل | Download for Excel | new |
| من | From | today's |
| يوم/شهر/سنة | dd/mm/yyyy | new |
| لحد | To | new |
| ، بتوقيت القاهرة | , Cairo time | new |
| مفيش حاجة متسجلة في الأيام دي | Nothing is recorded for these days | new |
| غيّر الأيام أو الشخص. | Change the days or the person. | new |
| اعرض الكل | Show everything | new |
| لسه مفيش حاجة متسجلة | Nothing is recorded yet | new |
| أي حاجة تتعمل في لوحة التحكم هتتسجل هنا باسم صاحبها. | Anything done in the dashboard is recorded here under the person's name. | new |
| أي حاجة تعملها في لوحة التحكم هتتسجل هنا. | Anything you do in the dashboard is recorded here. | new |

**Rights requests**

| Arabic | English | |
|---|---|---|
| مفتوح | Open | new |
| خلص | Handled | new |
| اتبعت | Sent | today's |
| خلص | handled | new |
| صاحب الحق | Rights holder | new |
| الرابط | Link | new |
| التواصل | Contact | today's |
| إيميل | Email | new |
| اتصال | Call | new |
| واتساب | WhatsApp | today's |
| افتح التصميم في «تصميمات جاهزة» | Open the design in Ready designs | new |
| لو معاه حق: اطلب من الإدارة توقّف التصميم أو تمسحه قبل ما تعلّم الطلب إنه خلص. | If they are right: ask Management to pause or delete the design before you mark the request handled. | new |
| ملاحظتك | Your note | new |
| ملاحظتك (الفريق بس اللي بيشوفها) | Your note (only the team sees it) | new |
| اتعلّم إنه خلص. | Marked handled. | new |
| علّم إنه خلص | Mark handled | new |
| الطلب اتفتح تاني. | The request is open again. | new |
| افتحه تاني | Open again | new |
| طلبات الحقوق | Rights requests | new |
| حد بيقول إن تصميم بيستخدم شغله أو اللوجو بتاعه من غير إذن. راجع التصميم ورد عليه، وبعدين علّم الطلب إنه خلص. | Someone says a design uses their work or logo without permission. Check the design and reply, then mark the request handled. | new |
| حد بيقول إن تصميم بيستخدم شغله أو اللوجو بتاعه من غير إذن. راجع الرابط ورد عليه؛ الإدارة هي اللي بتوقّف التصميم. | Someone says a design uses their work or logo without permission. Check the link and reply; Management pauses the design. | new |
| مفتوحة | Open | new |
| خلصت | Handled | new |
| الكل | All | today's |
| مفيش طلبات مفتوحة | No open requests | new |
| مفيش طلبات هنا | No requests here | new |
| كل الطلبات اتردّ عليها. | Every request has been handled. | new |
| مفيش طلبات حقوق | No rights requests | new |
| لما حد يبعت طلب من صفحة «الحقوق وطلبات الإزالة» في الموقع هيظهر هنا. | When someone sends a request from the site's "Rights and takedown requests" page it shows here. | new |

**Private preview**

| Arabic | English | |
|---|---|---|
| تفتح الموقع للكل دلوقتي؟ | Open the site to everyone now? | new |
| أي حد معاه العنوان هيقدر يشوف الموقع ويطلب، وجوجل يقدر يظهّره في البحث. | Anyone with the address will be able to see the site and order, and Google can list it. | new |
| افتح الموقع للكل | Open the site to everyone | new |
| الموقع بقى مفتوح للكل. | The site is open to everyone. | new |
| ترجّع الموقع خاص؟ | Make the site private again? | new |
| المدعوين اللي في القائمة (الشغالين) وإنت والفريق بس هتقدروا تدخلوا. أي حد تاني هيشوف صفحة «قريبًا». | Only the invited people on the list (those turned on), you and the team will get in. Everyone else sees an "Opening soon" page. | new |
| رجّع الموقع خاص | Make the site private | new |
| الموقع بقى خاص. | The site is private. | new |
| الموقع دلوقتي | The site is now | new |
| خاص: للمدعوين بس | Private: invited people only | new |
| مفتوح للكل | Open to everyone | new |
| المدعوين (وإنت والفريق) بس يقدروا يفتحوه. أي حد تاني بيشوف صفحة «قريبًا»، وجوجل مش بيظهّره في البحث. | Only invited people (and you and the team) can open it. Everyone else sees an "Opening soon" page, and Google does not list it. | new |
| أي حد يقدر يشوف الموقع ويطلب. لينكات الدعوة مش محتاجة دلوقتي. | Anyone can see the site and order. Invitation links are not needed now. | new |
| رجّع الموقع خاص | Make the site private again | new |
| اسم المدعو | Their name | new |
| اسم المدعو، مثلًا: منى | Their name, e.g. Mona | new |
| كود من اختيارك | Your own code | new |
| كود من ٦ لـ ٢٤ حرف إنجليزي أو رقم | 6 to 24 English letters or digits | new |
| كود من اختيارك | Choose the code yourself | new |
| الدعوة جاهزة واللينك اتنسخ. ابعته على واتساب. | The invitation is ready and the link is copied. Send it on WhatsApp. | new |
| اعمل لينك دعوة | Make an invitation link | new |
| متوقف | Turned off | new |
| فتح اللينك | Opened the link | new |
| لسه ما فتحش اللينك | Has not opened it yet | new |
| توقّف دخول …؟ | Turn off …'s access? | new |
| اللينك بتاعه هيبطل يشتغل على طول، وتقدر ترجّعه بعدين. | Their link stops working at once; you can let them in again later. | new |
| وقّف الدخول | Turn off | new |
| دخول … اتوقف. | …'s access is turned off. | new |
| تشيل دعوة …؟ | Remove …'s invitation? | new |
| اللينك بتاعه هيبطل يشتغل على طول ومش هيرجع. لو عايز تدخّله تاني هتعمل له دعوة جديدة. | Their link stops working at once, for good. To let them in again you make a new invitation. | new |
| شيل الدعوة | Remove the invitation | new |
| وقّف الدخول بدل كده | Turn off instead | new |
| دعوة … اتشالت. | …'s invitation is removed. | new |
| الكود: | Code: | today's |
| آخر زيارة | last visit | new |
| … يقدر يدخل تاني. | … can get in again. | new |
| رجّع الدخول | Let in again | new |
| واتساب | WhatsApp | today's |
| اللينك اتنسخ. | Link copied. | new |
| انسخ اللينك | Copy the link | new |
| شيل | Remove | new |
| الافتتاح الخاص | Private preview | new |
| الموقع خاص ولا مفتوح للكل، ومين المدعوين قبل الافتتاح. كل مدعو له لينك باسمه. | Whether the site is private or open to everyone, and who is invited before it opens. Each person has a link of their own. | new |
| المدعوين | Invited people | new |
| لسه مفيش حد مدعو | Nobody is invited yet | new |
| اكتب اسم واعمل له لينك دعوة، وابعته على واتساب. | Type a name, make an invitation link and send it on WhatsApp. | new |
| الدعوات بتتستخدم لما الموقع يبقى خاص. تقدر تجهّزها من دلوقتي. | Invitations are used while the site is private. You can prepare them now. | new |

**Backups**

| Arabic | English | |
|---|---|---|
| تمسح النسخة دي من السيرفر؟ | Delete this backup from the server? | new |
| نسخة | The backup of | new |
| النسخ اللي نزّلتها على جهازك بتفضل عندك. | Copies you downloaded to your device stay with you. | new |
| امسح النسخة | Delete the backup | new |
| النسخة اتمسحت من السيرفر. | The backup is deleted from the server. | new |
| بنعمل النسخة الاحتياطية: | Making the backup: | new |
| تقدر تكمّل شغلك، وهتظهر هنا أول ما تخلص. | You can carry on working; it shows here when it is ready. | new |
| النسخ الاحتياطي | Backups | new |
| ملف واحد فيه كل اللي الموقع حافظه: الطلبات، العملاء، الكوبونات، الفريق، التصميمات وملفات الطباعة، صور المنتجات وسجل النشاط. | One file with everything the site has saved: orders, customers, coupons, the team, designs and print files, product photos and the activity log. | new |
| على السيرفر: | On the server: | new |
| اعمل نسخة احتياطية دلوقتي | Make a backup now | new |
| الملف فيه أسامي العملاء وأرقامهم وعناوينهم: احفظه في مكان خاص (مش لينك متشارك)، وامسح النسخ القديمة. | The file holds customers' names, phone numbers and addresses: keep it somewhere private (not a shared link), and delete old copies. | new |
| التحميل بدأ: شوف التحميلات في المتصفح. | The download started: see your browser's downloads. | new |
| نزّل | Download | new |
| حذف | Delete | today's |
| مفيش نسخة احتياطية على السيرفر | No backup on the server | new |
| اعمل واحدة، وبعدين نزّلها واحفظها في مكان آمن. | Make one, then download it and keep it somewhere safe. | new |
| النسخ بتفضل على السيرفر ٣ أيام (آخر نسختين) وبعدين بتتمسح: نزّلها واحفظها في مكان آمن، زي فولدر خاص على السحابة وعلى الكمبيوتر بتاعك. | Backups stay on the server for 3 days (the newest 2), then they are deleted: download them and keep them somewhere safe, for example a private cloud folder and your computer. | new |
| الملف مافيهوش إيه؟ | What is not in the file? | new |
| كود الموقع وكلمات السر مش جوه الملف: دول محفوظين عند اللي بيدير الاستضافة. | The site's code and its passwords are not in the file: whoever runs the hosting keeps them. | new |
| للمبرمج: الكود على GitHub، وكلمات السر والمفاتيح في إعدادات Hostinger. | For the developer: the code is on GitHub; passwords and keys are in Hostinger's settings. | new |

**Dialog and toast**

| Arabic | English | |
|---|---|---|
| إلغاء | Cancel | today's |
| تراجع | Undo | today's |
| اتحفظت أسعار التوصيل، والموقع بيستخدمها دلوقتي. | Delivery prices saved: the site uses them now. | new |
| التوصيل يبقى مجاني لكل الطلبات؟ | Make delivery free on every order? | new |
| «مجاني من» مكتوب فيها صفر: أي طلب، مهما كان صغير، هيتشحن من غير ما العميل يدفع توصيل. | "Free from" is 0: every order, however small, ships with no delivery charge to the customer. | new |
| احفظ والتوصيل مجاني | Save: delivery is free | new |

**Shared pieces**

| Arabic | English | |
|---|---|---|
| شريف | Sherif | new |
| مستني موافقة الإدارة | Waiting for Management | new |
| تسحب الطلب ده؟ | Withdraw this request? | new |
| التعديل مش هيتعمل، والإدارة مش هتشوفه. | The change will not be made, and Management will not see it. | new |
| اسحب الطلب | Withdraw the request | new |
| الطلب اتسحب. | The request is withdrawn. | new |
