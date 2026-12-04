# Site study, part 2: the dashboard (`/admin`) as it is on 4 Dec 2026

UX designer, UI/UX account. A study, not a redesign: what each role does in the dashboard, where the journeys work,
where they break or confuse. Nothing here changes the site.

**How it was done.** A local copy of branch `uiux/design-work` (same code as live) on port 4312 with its own data
folder; a team of seven made through the shop's own API (Management «منى», Finance «سارة», Operations «أحمد»,
Catalogue «كريم», storekeeper «حسن», Marketing «ندى», plus the emergency sign-in); two houses (a printer and a
workshop); ten orders placed through the shop's API (a T-shirt of 75 pieces in 10 size and colour lines, an order of
8 different items, long Arabic and English names), seven with a transfer screenshot. Then the journeys were walked
with Playwright at 1366 × 800 and 360 × 780, Arabic and English. Screenshots are in `shots-admin/` (40 files, webp).

**What was really walked, and what was only read.**

| Walked on the running copy | Only looked at (screen opened, action not completed) | Not reached |
|---|---|---|
| Payment: full, less, more than 5% over (to approval), «ما وصلش», no screenshot | Printer's invoice matching, pay a printer, return / discount, new supplier, purchase bill (forms opened, not saved) | Hand-over slip of blanks with a send (no stock items in the copy) |
| Review: approve (phone) | Staff: add and edit forms (not saved) | «فيلم DTF» sent to a DTF printer (no DTF item waited) |
| Send to a printer by WhatsApp, the five steps, «استلمناها», «سليمة ✓», the «فيه مشكلة» question | Warehouse: all nine parts opened empty; new item form | Returned ready-made pieces, a customer's return, counts, waste, receiving a delivery |
| Gather and ship: the shipping fields, the "no tracking number" question, marked shipped | Product editor (Catalogue role), not sent for approval | Refund, cancel, customer problems with content |
| Search, «المزيد», phone Back, offline, slow loading, a second role's menu for every role | Books: every part opened; books not started | The two protected accounts (not in the local data; by design they show no buttons) |

One caution about my own method: two "faults" I first saw (the order panel not refreshing after a payment or after
«سجّل إنه اتشحن») were caused by my script clicking without moving the focus. With real clicks and taps both work
(`shots-admin/05-payment-recorded-1366-ar.webp`). They are **not** findings.

**Corrected after the QA cross-check (4 Dec, `qa.md` §8, A1 to A10).** F6 now says what each picture shows and
names #184; F8 has the list picture; F3 is split in two and names #141; F5, F20 and F27 are toned down; F13 and
F29 are moved to "noted, not raised" (both were approved before) and their two questions are gone; the dark-mode question (now question 3) is
corrected; §7 says which words are already in the approved plan. Pictures 39 and 40 were added: both were taken
on the same local copy during the study (39 before any payment was recorded) and are not new runs.

---

## 1. Map of the dashboard

The menu as Management sees it (`public/admin.html:118-150`, labels `public/js/i18n-admin-shell.js`). On a phone the
bottom bar holds 3 to 4 of these and «المزيد» opens the rest as a sheet (`28-more-sheet-360-ar.webp`).

| Group | Screen (Arabic / English) | What it is for | Who uses it (from `src/roles.js:76-98`, checked by signing in as each) |
|---|---|---|---|
| | «اليوم» / Today | What needs this person now, the counts, latest orders, shortcuts. Different per role | Everyone |
| «الطلبات» | «الإنتاج» / Production | The work in five groups: «مستني يتبعت», «عند المطابع والورش», «رجعت ومستنية الفحص», «تجميع وشحن الطلبات», «مستني الدفع» | Operations, Management |
| | «عند المطابع والورش» / At printers & workshops | Every job that is out, per house: step, agreed day, late or not; the job's own panel | Operations, Finance, Management |
| | «المراجعة» / Review | Designs waiting for our approval before making | Operations, Management |
| | «كل الطلبات» / All orders | Every order, filters, the order panel (payment, items, shipping, notes) | Operations, Finance, Management |
| | «مشاكل العملاء» / Customer problems | Problems customers reported on delivered orders | Operations, Finance, Management |
| | «حسابات العملاء» / Customer accounts | Customers who made an account, their credit | Operations, Finance, Management |
| | «الإحصائيات» / Statistics | Orders, pieces, sales, late work, best and worst sellers | Operations (no money), Finance, Management |
| «أدوات الإنتاج» | «فيلم DTF» / DTF film | Nest DTF pieces on a film to send to a DTF printer | Operations, Management |
| | «المطابع والورش» / Printers & workshops | Add a house, and say which house makes which product | Operations, Management |
| | «المخزن» / Warehouse | Nine parts: «الرئيسية، الأصناف، استلام، صرف، الورش، جرد، قائمة الشراء، ملصقات QR، التقارير» | Storekeeper, Operations (quantities), Finance (with prices), Management |
| «الكتالوج» | «المنتجات» / Products | Products, prices, colours and sizes, availability, photos | Catalogue, Management |
| | «تصميمات جاهزة» / Ready designs | The library of ready designs, uploads | Catalogue, Management |
| «التسويق» | «التسويق» / Marketing | Visitors, sources, carts, messages, campaigns, occasions | Marketing, Management |
| | «الكوبونات» / Coupons | Discount codes | Marketing, Finance, Management |
| «الفلوس» | «الحسابات» / Accounts | 12 parts in two rows: «الأرباح والطلبات، الأسعار والتكاليف، المصروفات، إعدادات التوصيل والدفع» and the books «خلاصة الفلوس، الصناديق الفرعية، الإيصالات، الشيكات، المرتبات، الشركاء والأصول، التقارير، إعداد الدفاتر» | Finance, Management (salaries, partners, setup: Management only) |
| | «الموردين والمطابع والورش» / Suppliers, printers & workshops | What we owe each supplier and each house, bills, payments, statements, a house's price list and its jobs | Finance, Management |
| | «الخزنة والبنوك» / Cash and banks | Cash box, bank, Vodafone Cash, InstaPay: balances and every move | Finance, Management |
| «الإدارة والإعدادات» | «الموافقات» / Approvals (others see «طلباتي للموافقة») | Team changes waiting for Management | Management decides; everyone sees their own |
| | «الفريق والصلاحيات» / Team and roles | People, roles, the storekeeper's ticks | Management |
| | «سجل النشاط» / Activity log | Who did what and when | Everyone (own lines); Management all |
| | «طلبات الحقوق» / Rights requests | Take-down requests | Operations, Management |
| | «الافتتاح الخاص» / Private preview | Site private or open, invited people | Management |
| | «النسخ الاحتياطي» / Backups | Make and download a backup | Management |

What each role's menu really shows (signed in as each): Finance 13 entries, no «الإنتاج» or «المراجعة»; Operations
12; Catalogue 5; storekeeper 4 («اليوم، المخزن، طلباتي للموافقة، سجل النشاط»); Marketing 4.

---

## 2. The journeys, step by step

### 2.1 An order: paid → approved → sent → back and checked → packed → shipped

1. **A new order arrives** unpaid (status «جديدة», payment «مستنية الدفع»; with a screenshot «تحويل للمراجعة»). It
   appears on «اليوم» («تحويلات مستنية مراجعة», «طلبات جديدة»), in «كل الطلبات» (a yellow line at the top: «الدفع: ٧
   تحويلات للمراجعة، ٣ طلبات مستنية الدفع ← اعرضهم»), and at the very bottom of «الإنتاج» under «مستني الدفع».
2. **Payment is confirmed** (2.2). The order panel then reads «✓ اتدفع ٥٢٥ ج.م. بالتحويل. الطلب دخل قائمة الطباعة…».
3. **Review** («المراجعة»): items the automatic check flagged, big quantities, uploads. Operations opens a card
   («افتح ▾»), sees the proof, the pieces, the file check, and chooses «✓ وافق على الطباعة», «✎ اطلب تعديلات من
   العميل» or «🖌 عدّل التصميم في المحرر». Success: «اتوافق عليه: الطلب دلوقتي في طابور الطباعة.» Items that need no
   review go straight to step 4.
4. **«الإنتاج» → «مستني يتبعت»**: one row per item, each with «التفاصيل والملفات» and «📤 إرسال للمطبعة/الورشة».
   The send form (inside the job card): «لمين؟» (the houses), «الإرسال عبر» (email or WhatsApp), «الملفات المرسلة»,
   «هتبقى جاهزة يوم (المعاد المتفق عليه)», «محتاج عينة», a note. The button reads «اختار مطبعة أو ورشة الأول» until a
   house is chosen, then «إرسال» (off until a day today or later is chosen). WhatsApp opens with the ready message;
   the card says «اتبعتت ✓ … اتفتح واتساب برسالة لـ مطبعة النور: اضغط إرسال هناك. افتح واتساب تاني».
5. **«عند المطابع والورش»**: the job, its house, the five-step strip «اتبعتت ← استلموها ← شغالين ← جاهزة للاستلام ←
   رجعت عندنا». The job's panel has «اسألهم على واتساب (رسالة جاهزة)», «غيّر المعاد», «اكتب ملاحظة», the next steps,
   «ضيف صورة العينة» and «استلمناها». Each step answers with a toast («اتسجل: جاهزة للاستلام.»).
6. **«رجعت ومستنية الفحص»**: «سليمة ✓» or «فيه مشكلة: يتعاد» (asks what the problem is and who pays; the house by
   default). Success: «تيشيرت كلاسيك خلص. طلب ١٠٠٢ جاهز للشحن.» with «تراجع» (undo).
7. **«تجميع وشحن الطلبات»**: an order shows when every piece is back (a multi-item order waits on a shelf: «طلب
   ١٠٠٦: ١ من ٢ خلصوا · رف ١»). «سجّل الشحن (شركة ورقم التتبع)» opens the order panel at the shipping fields; «قائمة
   التعبئة» prints the packing list.
8. **Shipped**: «سجّل إنه اتشحن». With no tracking number it asks «لسه مفيش رقم تتبع. تسجّل إنه اتشحن برضه؟…». Then
   «سجّل إنه اتسلّم».

Ways in: «اليوم» cards, the search box (order number, mobile, name, product, item code), the bottom bar. Way back:
the ✕, Escape, and the phone's Back close the open job card or order panel (checked). See findings F3a and F3b for where
Back does not behave.

### 2.2 Confirming a prepayment (Vodafone Cash / InstaPay)

1. Finance or Management opens the order («كل الطلبات» → «افتح الطلب», or «راجع الدفع» on «الإنتاج», or the «اليوم»
   card). Operations has no payment buttons.
2. The payment box: the customer's screenshot (opens large), «طريقة الدفع», «المطلوب», «محجوز لحد … (فاضل ٤٧ ساعة
   و٥٧ دقيقة)», the field «المبلغ اللي وصل» and the buttons «سجّل تحويل وصل» / «ما وصلش».
3. Typing an amount explains what will happen before anything is saved, and the button takes the amount:
   full → «المبلغ كامل: الطلب هيبقى مدفوع ويدخل قائمة الطباعة.» / «وصل ٥٢٥ ج.م.»; less → «أقل من المطلوب: هيتسجل ١٠٠
   ج.م.، وفاضل ٤٢٥ ج.م. على العميل. الطلب مش هيتطبع، والعميل معاه ٤٨ ساعة جديدة يكمّل.»; more than 5% over, by
   Finance → «… مش هيتحسب غير لما الإدارة توافق من «الموافقات».» / «ابعته للموافقة».
4. A question confirms: «متأكد إن اللي وصل ٥٢٥ ج.م.؟ المبلغ مش بيتغيّر بعد التأكيد، واسمك بيتسجل جنبه.» with «الفلوس
   وصلت فين» (cash box, bank, Vodafone Cash, InstaPay; Vodafone Cash chosen).
5. Done: the panel turns to «✓ اتدفع… أكّده: سارة، ٤ ديسمبر…», the message «اتسجل: الطلب اتدفع ودخل قائمة الطباعة.»,
   and «الخزنة والبنوك» gets «دفعة من عميل، طلب #١٠٠٢ … +٥٢٥ ج.م.» in the chosen place.
6. «ما وصلش» asks «تقول للعميل إن التحويل لسه ما وصلش؟ الطلب هيفضل محجوز لحد آخر وقته.» → «قول للعميل», and the box
   keeps «اتقال للعميل «لسه ما وصلش» يوم …».
7. Over 5%: Finance gets a toast «اتبعت للإدارة للموافقة…» with a link to «طلباتي»; Management's card shows the
   amount due, the amount that arrived, the place, and what approving does («… الـ٥٧٥ ج.م. الزيادة تتحفظ رصيد في محفظة
   العميل.») with «وافق» / «ارفض» (`37-approvals-360-ar.webp`).

### 2.3 The warehouse (blanks, production supplies, packaging, returned items)

The look was approved on 3 Dec; this is only how the journey reads today. All nine parts were opened empty.

1. «الرئيسية»: five counts, «مطلوب النهارده», «قرب يخلص», «بتوعنا عند المطابع والورش», «آخر الأذونات».
2. «الأصناف» → «+ صنف جديد»: name, unit, kind («خامة سادة / مستلزمات إنتاج / تغليف»), warning level, code, place, how
   it is supplied.
3. «استلام»: a receiving note; the storekeeper counts what is in front of them and never sees the bill's numbers;
   «↩ مرتجع من عميل» is here too.
4. «صرف»: issue to packing from the Production card; «صرف مستلزمات إنتاج» to a house by name; «صرف تغليف»; «رجوع
   مستلزمات».
5. «الورش»: what of ours is at the houses, hand-over and receive-back slips.
6. «جرد»: weekly and full blind counts, waste. 7. «قائمة الشراء». 8. «ملصقات QR». 9. «التقارير» (stock value,
   an item's moves, houses' waste, slow items, count sheet).

### 2.4 Printers & workshops: jobs and costs

1. «المطابع والورش» (Operations): add a house (name, WhatsApp or email, notes), then «مين يطبع كل منتج»: for each
   of 121 products, tick the houses and the work each does.
2. A job's cost is taken from the house's price list at the moment it is sent. With no price it is recorded at zero
   and flagged «شغل من غير سعر» on «اليوم» (Finance), on the house's row and on each job.
3. «الموردين والمطابع والورش» → a house → «كشف حساب»: what we owe, jobs this month, «قايمة أسعارها» («+ سعر جديد»),
   «شغل اتبعتلها» (each job: «من غير سعر: حدده», «عندها» / «رجعت»), the statement, «سجّل فاتورتهم» (their invoice is
   matched against our jobs, never typed as a new bill), «ادفع», «مرتجع / خصم».

### 2.5 The books

«الحسابات» → the second row. Until Management picks a start day in «إعداد الدفاتر», «خلاصة الفلوس», «الإيصالات»,
«الشركاء والأصول» and «التقارير» show «حدد تاريخ بداية الدفاتر … افتح «إعداد الدفاتر»». Setup: opening balances per
money place, equipment, who owes us, what we owe, the partners' capital with a live balance line («✓ متوازن…»), the
approval limit, expense headings, repeated expenses, closing months, a manual entry.

### 2.6 Team and permissions

«الفريق والصلاحيات»: the people (name, roles, state, last sign-in, «وقّفه», «تعديل»); «ضيف حد للفريق» (name, sign-in
name, one or more roles, then a set-up link valid 48 hours); «كل دور بيشوف ويعمل إيه» (sees / does / never, per
role); the storekeeper's 13 switches with «رجّع زي البداية» and «احفظ»; who covers the storekeeper.

### 2.7 Catalogue

Catalogue signs in to their own «اليوم» (products live, paused, without a photo, best and worst sellers, 57 paused
designs to look at). «المنتجات» → «تعديل» opens the product on six tabs («الاسم والصور، الأسعار، الألوان والمقاسات،
الإتاحة والمخزون، الطباعة، السجل ووقف البيع»); a line at the top says «تعديلاتك على المنتج بتتبعت للإدارة، وبتظهر
على الموقع بعد ما توافق» and the button is «ابعت للإدارة».

---

## 3. States found, per journey

| Journey / screen | Empty | Loading | Error | Success | No permission | Offline | Biggest case |
|---|---|---|---|---|---|---|---|
| «اليوم» | Good: «كل ده تمام دلوقتي (١٠)» lists what was checked. **Storekeeper's is nearly blank (F10)** | Not seen (fast) | Toast | n/a | Each role gets its own cards | Toast only | Fine at 360 |
| «الإنتاج» | Each group has its own line. «قائمة الشغل فاضية. الطلبات الجديدة هتظهر هنا لوحدها.» is the first line while 10 orders wait for payment in the last group; the top filter does show «مستني الدفع ١٠» (F5) | Not seen | Toast | Toast with «تراجع» | Operations sees «مستني الدفع» with no button | Toast; the groups stay as they were | 15 rows = 2,657 px at 1366, 4,956 px at 360; the 10-line T-shirt row is 541 px at 360 |
| Payment box | «العميل لسه ما رفعش صورة تحويل. لو الفلوس وصلتك من غير صورة، سجّلها من هنا برضه.» | Button off while saving | Wrong text in the amount: toast; **letters typed: no hint at all (F21)** | Inline line + the box turns green | Operations: no field, no buttons | Toast | Fine |
| «المراجعة» | Good | Not seen | Toast | Toast, the card leaves the list | Finance has no tab | Toast | 12 cards, readable at 360 |
| Send form | «لسه مفيش مطبعة أو ورشة متحددة بتعمل المنتج ده… دي كلهم: حدّد مين بيعمله» | «جارٍ الإرسال…» on the button (`i18n.js:1756`, read in code) | Button stays off with a line under it («اختار اليوم اللي…») | «اتبعتت ✓» + «ابعت تاني» | n/a | not tried | A long house name wraps well |
| «عند المطابع والورش» | Good: «مفيش شغل برة… أي شغلانة تتبعت… هتظهر هنا لحد ما ترجع وتتفحص.» | Not seen | Toast | Toast per step | Finance reads only | Toast | 5 jobs, fine |
| Order panel / shipping | n/a | «جاري الحفظ…» | Inline under the fields (the link check «لينك التتبع لازم يبدأ بـ http:// أو https://» was read in the code, `i18n-admin-shipping.js:45`, not triggered with a real tap) | Inline | Finance: no ship buttons; Operations: no amounts | Toast | 8 items: 2,131 px at 360, nothing sideways |
| «كل الطلبات» | Good | Not seen | Toast | n/a | n/a | **After the toast goes the page looks simply empty, no "try again" (F11)** | Fine |
| «المخزن» | Every part has a helpful empty line | «بيحمّل…» | Not reached | Not reached | Storekeeper: no prices, by the ticks | **Stays on «بيحمّل…» for ever (F11)** | Not reached (no stock) |
| «الموردين والمطابع والورش» | Good | Not seen | Inline | Not saved | Operations has no tab | Inline «مفيش اتصال بالإنترنت…» (the best of the four) | 121 products in one dropdown (F15) |
| «الحسابات» | Good; books not started say so and link to setup | «بنحسب…» | Not seen | Not saved | Three parts say «الإدارة بس» | Toast | 12 parts fold to «More ▾» at 360 (`38-accounts-360-en.webp`) |
| «الفريق والصلاحيات» | n/a | Not seen | Not triggered | Not saved | Management only | not tried | 2,818 px tall at 1366, 4,940 px at 360 |
| Search | «مالقيناش حاجة لـ«zzzz»» | Not seen | n/a | Results grouped | n/a | not tried | Fine |

Sideways scroll: **none on any of the 23 screens** at 360 in English or Arabic (measured). Chip rows scroll inside
themselves by design.

---

## 4. Findings

Severity: high = breaks an owner rule or stops or misleads a daily task; medium = costs time or causes mistakes;
low = polish. Effort is rough: small (words or a few lines), medium (one screen), large (several screens or data).

### High

**F1. The dashboard still tells the team that we print.** After a payment and after an approval the team reads
"the print queue", and Operations is described as the one who makes the work. Owner rule: no printing in house;
`docs/no-inhouse/plan.md` §3.5 already lists some of these as to be changed, and they are still live.
- Seen: `05-payment-recorded-1366-ar.webp` («الطلب دخل قائمة الطباعة», «اتسجل: الطلب اتدفع ودخل قائمة الطباعة.»),
  `16-order-panel-8-items-360-ar.webp`, `25-team-add-roles-1366-ar.webp` («التشغيل: مراجعة وتنفيذ وشحن»),
  `26-team-roles-and-ticks-1366-ar.webp`, `32-team-roles-1366-en.webp` ("makes the jobs"), `35-warehouse-home-1366-en.webp`
  ("Zero stock never stops printing"), `22-warehouse-issue-1366-ar.webp` («عشان الطباعة متقفش»).
- Code: `public/js/i18n.js:2336, 2337, 2348, 2354, 2081, 2055, 1134`; `public/js/i18n-review.js:143`;
  `public/js/i18n-admin-shell.js:202`; `public/js/i18n-admin-roles.js:41, 47, 52`;
  `public/js/i18n-admin-warehouse.js:58`; `public/js/i18n-admin-warehouse-out.js:65`;
  `public/js/i18n-admin-warehouse-count.js:126, 132` (waste reason "a misprint", which plan §3.2.5 says goes).
- Already in the approved plan and only waiting to be built (not new words for the owner): the Operations role
  texts (plan §3.5), the waste reason "a misprint" (§3.2.5), the process notes of F25 (§3.1.8). **Not in the
  plan, so new words for him:** every «قائمة الطباعة» / «طابور الطباعة» line (the payment box, the approval
  toast), «مش هتتطبع غير لما…», «بيوقّف الطباعة», «عشان الطباعة متقفش». §7 marks each line.
- Affects: everyone, mostly Operations and Finance. Effort: small (words only). Suggested words in §7.

**F2. Printers are left out: «الورش» alone where printers and workshops are meant.** Owner wording rule (30 Nov):
never one of the two where both are meant.
- Seen: the Warehouse part «الورش» / "Workshops" and its texts «مفيش حاجة بتاعتنا عند ورشة دلوقتي», «لسه مفيش تسليم
  لورش», «التسليم بيتعمل من لوحة «ابعت للورشة» في الإنتاج» (the real button is «إرسال للمطبعة/الورشة»)
  (`23-warehouse-workshops-tab-1366-ar.webp`, `20-warehouse-home-360-ar.webp`); the storekeeper's switches «يسلّم
  للورش ويستلم منها» and «فرق ورشة (بايظ / ناقص)» (`26-team-roles-and-ticks-1366-ar.webp`); and «يصرف للإنتاج»,
  which the plan (§3.5) merges into handing over to printers and workshops.
- Code: `public/js/i18n-admin-warehouse.js:20, 128`; `public/js/i18n-admin-warehouse-ws.js:10, 12, 99`;
  `public/js/i18n-admin-warehouse-items.js:196`; `src/roles.js:46, 48, 381-384` (the last four are activity-log lines).
- Affects: storekeeper, Operations, Management. Effort: small. (The warehouse *look* is approved; this is wording only.)

**F3a. On a phone, Back with the «المزيد» sheet open leaves the dashboard.** This extends #141 (open on GitHub,
its fix live at cb2ec3a): the rule there and in the checklist (#141, #244) is that Back closes the open sheet,
dialog or panel first. #141 made it so for the job card and the order panel (checked: both close). The «المزيد»
sheet was missed: with it open, Back left `/admin` altogether.
- Seen on the running copy at 360; `28-more-sheet-360-ar.webp` shows the sheet only (a still cannot show Back).
- Code: the job card and order panel add their history step through `POD.backStep` (`public/js/admin.js:2069`,
  `public/js/common.js:1560-1564`); the sheet (`public/js/admin.js:538-564`) never calls it.
- Affects: everyone on a phone (Operations and the storekeeper most). Effort: small. It restores an approved
  rule, so it is a fix, not a new feature.

### Medium

**F3b. Moving between screens adds nothing to the phone's history.** After two screen changes the history length
stayed 3, so Back from «الإنتاج» leaves the dashboard instead of returning to «اليوم». Coming back does reopen the
last screen, which softens it. This is not part of #141 and was never approved either way: it is a change in how
the dashboard works, so it needs a picture and the owner's yes before any code.
- Code: no screen change adds a history step. The only history calls in `public/js/admin.js` are `replaceState`
  (`:748-749` for `#rights`, `:5034`) and the panels' `POD.backStep` (`:2069`); the product editor adds its own
  (`public/js/admin-products.js:1121`).
- Affects: everyone on a phone. Effort: medium.

**F4. The order panel does not say where each piece is.** Each item shows only «في الانتظار» or «بيتعمل». Not the
house's name, not the agreed day, not that it is back and waiting for the check: the navy T-shirt of POD-1010 was
back at our place and still read «بيتعمل». Someone answering a customer has to leave the order and look in
«الإنتاج» or «عند المطابع والورش».
- Seen: `16-order-panel-8-items-360-ar.webp` (only «بيتعمل» and «في الانتظار» on the items; that the T-shirt was
  already back is from the run, not visible in this picture). Code: `public/js/i18n.js:1986-1988`.
- Affects: Operations, Management, Finance. Effort: medium.

**F5. On «الإنتاج» the payments waiting for Management are the last group.** With ten unpaid orders (seven with a
screenshot) the first thing in the list is «قائمة الشغل فاضية. الطلبات الجديدة هتظهر هنا لوحدها.», then three more
empty groups, then «مستني الدفع». The screen is not silent about them: the filter line at the top shows «مستني
الدفع ١٠», and rows whose customer sent a screenshot carry the tag «تحويل للمراجعة». What is left: the group is
last, its rows carry no customer name, and the red «راجع الدفع» is the same on every row. («اليوم» and «كل
الطلبات» do lead to them well.)
- Seen: `02-production-all-empty-payment-last-1366-ar.webp`. Affects: Management, Finance. Effort: small.

**F6. Sales and profit include orders that are not paid yet.** Two pictures, two states of the same local data:
- Before any payment was recorded (`39-accounts-nothing-paid-1366-ar.webp`): «اتدفع الشهر ده ٠ ج.م.», «لسه ما
  اتدفعش ٤٢٬٤١٠ ج.م.», and under them «المبيعات (شامل الشحن) ١٠ طلبات ٤٢٬٤١٠» and «صافي الربح (تقريبي) ٤٢٬٤١٠».
  «الإحصائيات» and Finance's «اليوم» showed the same 42,410 in that run (read on screen, no picture kept), while
  «التسويق» said «٠ طلب مدفوع» and «بعد الافتتاح الطلب بيتحسب لما يتدفع (الدفع مقدّم)».
- After the payments (`27-accounts-profit-1366-ar.webp`, `38-accounts-360-en.webp`): «اتدفع الشهر ده ٤٢٬٠٨٥»,
  «لسه ما اتدفعش ٣٢٥», sales still 42,410. So the unpaid 325 is inside the sales and the profit.

What is already decided, and stays: «الأرباح والطلبات» counts by order date and the books count a sale on the day
its order ships (`docs/accounting/decisions.md` D-4, 1 Dec); #184 (Management, 2 Dec, "Yes 1") made a job's cost
follow its sale so the two views agree (D-57). Neither decision says whether an order with no payment at all is a
sale in the quick view. Under prepayment such an order can simply lapse after its hold. The two top tiles are
clear; the lines under them do not say that unpaid orders are inside.
- Affects: Management, Finance. Effort: medium (small if only a line is added saying how much of the sales is
  unpaid). Needs a decision, asked on top of D-4 and #184, not as a fresh one (question 1; still open with the owner).

**F7. One send per item.** POD-1010 has 8 items: 8 rows, 8 red buttons, 8 times the send form, even when several go
to the same printer on the same day. The form also has two buttons with nearly the same words: the bar at the
bottom «📤 إرسال للمطبعة/الورشة» only opens or closes the form (a second press hides it), and the real one inside is
«إرسال».
- One main send action on every unsent row is what the approved plan and its pictures show (plan §3.1.3, #240):
  that is not a fault. The finding is the two near-identical buttons. Sending several items together is an idea
  for later, not a defect.
- Seen: `07-production-operations-1366-ar.webp`, `10-send-panel-1366-ar.webp`. Affects: Operations. Effort: small
  (the two buttons); large and a new feature (sending several together).

**F8. A house with unpriced work reads «خالص».** In the list both houses carry the yellow tag «شغل من غير سعر» and
the green «خالص» ("Settled", `public/js/i18n-admin-finance.js:40`) on the same row; inside a house, «علينا ليها
دلوقتي ٠ ج.م.» sits above five jobs marked «من غير سعر: حدده». "We owe nothing" is not known yet.
- Seen: `40-suppliers-list-settled-1366-ar.webp` (the list, both tags), `17-printer-account-1366-ar.webp` (the
  zero above the unpriced jobs). Affects: Finance, Management. Effort: small.

**F9. The Review list does not say which orders are paid.** POD-1005, 1007 and 1008 were unpaid and sat in
«مستنية مراجعتك» with nothing to tell them from paid ones, sorted only by age. Operations can spend the morning on
work that may never be paid. (Whether review should wait for payment is the owner's call: question 2.)
- Seen: `06-review-open-360-ar.webp`. Affects: Operations. Effort: small (a mark, or paid first).

**F10. The storekeeper's «اليوم» is almost empty.** It shows only «آخر تعديلاتك: مفيش تعديلات مستنية.» Nothing about
what is expected today, what is low, what is at the houses; all of that is one tap away on the Warehouse home.
- Seen: `24-storekeeper-today-360-ar.webp`. Affects: storekeeper. Effort: small to medium.

**F11. With no connection, three screens behave three ways.** «كل الطلبات»: a red toast, then an empty page with
blank counts and no "try again" (`29-offline-orders-360-ar.webp`). «المخزن»: «بيحمّل…» for ever. «الموردين
والمطابع والورش»: a clear line in the page. None offers a retry button.
- Affects: everyone on a phone. Effort: medium.

**F12. New stock item: the example is a blank, the chosen kind is production supplies.** The name field suggests
«مثلًا تيشيرت قطن سادة (كلاسيك)» while «مستلزمات إنتاج» is already selected. A blank T-shirt saved in a hurry lands
in the wrong kind: exactly the mix the owner's rule forbids.
- Seen: `21-warehouse-new-item-1366-ar.webp`. Code: `public/js/i18n-admin-warehouse-items.js:142`.
- Affects: storekeeper, Finance. Effort: small (no kind chosen until the person picks, or the example follows the kind).

**F14. The role cards still list the old stock screen.** Operations and Finance are shown as seeing «المخزن،
المخزون» / "Warehouse, Stock". The second is the older screen, gone from the menu but still reached from the
Warehouse home by «شاشة المخزون القديمة (الوصفات) ←».
- Seen: `26-team-roles-and-ticks-1366-ar.webp`, `32-team-roles-1366-en.webp`. Code: `public/js/i18n-admin-shell.js:29`.
- Affects: Management. Effort: small.

**F15. Pricing a house's work is slow.** 121 products had no cost and 7 jobs no price. A price is added one product
at a time from a dropdown of 121 names; each unpriced job is priced one at a time.
- Seen: `17-printer-account-1366-ar.webp`. Affects: Finance. Effort: medium.

**F16. Production rows still carry the tags reported in #251.** «في الانتظار» and «طباعة» sit on every row under a
heading that already says «مستني يتبعت», on posters and mugs too. Already approved by the owner on 4 Dec and sent;
noted only as still true today.
- Seen: `08-production-360-ar.webp`, `31-production-360-en.webp`. Not counted as new.

### Low

| # | Finding | Evidence | Who | Effort |
|---|---|---|---|---|
| F17 | «فيه مشكلة»: the "who pays" choice is a dropdown cut off at 360 («على حساب المطبعة/الورشة (مطبعة النو…»); for Operations it holds a single choice | `14-problem-who-pays-360-ar.webp` | Operations | small |
| F18 | The same choice says «والخامة اللي باظت على حسابهم»: plain «الخامة» | `public/js/i18n.js:1974` | Operations | small |
| F19 | Activity-log and approval lines say «خامة جديدة», «بيانات خامة», «خامات منتج», «جرد خامة» / "New material" | `src/roles.js:316, 326-329` | Management | small |
| F20 | Still true, wording only (noted on 2 Dec in `docs/uiux/review-2026-12-02-0030`; not new). «{amount}: مفيش تحصيل عند الاستلام» / "nothing to collect on delivery" offers nothing, it only names a way to pay that no longer exists. The `'cod'` checks read orders from before 1 Dec (`docs/accounting/decisions.md` D-5) and should stay. Not seen on any screen I opened. One line in a wording batch at most | `public/js/i18n.js:2084`, `public/js/admin.js:967, 2576`, `src/notify.js:204, 417, 907` | all | small |
| F21 | Amount field: the grey example («525») looks like a filled-in value while the button is off; letters typed give no hint | `03-order-panel-transfer-waiting-1366-ar.webp` | Finance | small |
| F22 | «المطابع والورش» shows hosting words to the team: «الإعدادات BREVO_API_KEY و MAIL_FROM في Hostinger» | `34-printers-workshops-setup-1366-ar.webp`, `public/js/i18n-admin-tools.js:52` | Operations | small |
| F23 | «مين يطبع كل منتج» / "Who prints each product" covers workshops too (laser, CNC, embroidery) | `34-…webp`, `public/js/i18n.js:1731`, `public/js/i18n-admin-tools.js:24` | Operations | small |
| F24 | A purchase bill's tick «ده أصل (ماكينة)» / "(a machine)"; already in the approved plan (§3.3.5: examples that are not our own machines), not built yet | `19-purchase-bill-1366-ar.webp`, `public/js/i18n-admin-finance.js:252, 259` | Finance | small |
| F25 | In Review the note «طريقة الطباعة: … اطبع طبقة الأبيض أولًا» reads as an order to our own operator; on the job card the same note is labelled «(للمطبعة/الورشة)». Already in the approved plan (§3.1.8), not built yet | `06-review-open-360-ar.webp` | Operations | small |
| F26 | A house's job lines: Latin digits inside Arabic («مج سيراميك 325 مل»), and the 75-piece, 10-size job reads «تيشيرت كلاسيك M» | `17-printer-account-1366-ar.webp` | Finance | small |
| F27 | The long menu name «الموردين والمطابع والورش» is the only one that wraps to two lines; it stays inside its dark pill, tight against the bottom edge. (Corrected: I first wrote that it spills under the pill; the picture does not show that. A different thing from #116, the person's name at the foot of the menu) | `17-printer-account-1366-ar.webp` | Finance | small |
| F28 | The dashboard stays light on a phone set to dark | `36-production-dark-phone-360-ar.webp` | phone users | large (question 3; still open with the owner) |
| F30 | Before a house is chosen the send form shows «الإيميل (مفيش إيميل)» and «واتساب (مفيش رقم)», both greyed, as if something were wrong | `10-send-panel-1366-ar.webp` | Operations | small |
| F31 | Chip and tag shortened: «موردين (خامات سادة ومستلزمات)» drops «إنتاج» and packaging | `public/js/i18n-admin-finance.js:18, 26` | Finance | small |
| F33 | Two busy texts are formal Arabic, not the site's Egyptian: «جارٍ الإرسال…», «جاري الحفظ…» (elsewhere «بيحمّل…», «بنحسب…») | `public/js/i18n.js:1756`, `public/js/i18n-admin-shipping.js:33` | all | small |
| F32 | English tags "Queued" and "Print" on rows under "Waiting to be sent" | `30-production-1366-en.webp` | Operations | small (with #251) |

Counts: **3 high (F1, F2, F3a), 12 medium (F3b, F4-F12, F14, F15), 16 low (F17-F28, F30-F33)**. Not counted:
F16 (below) and the two notes that follow it.

### Noted, not raised (approved before; nothing to ask)

- **F13. Menu names that are close** («عند المطابع والورش», «المطابع والورش», «الموردين والمطابع والورش»;
  «الحسابات» as a screen and as the Finance role's name). The menu and its names came with the dashboard redesign
  the owner approved on 29 Nov (#67), and the clock icon was added on 30 Nov to tell the two «…المطابع والورش»
  screens apart (#122). Kept only as a note for whoever next works on the menu.
  (`01-today-management-1366-ar.webp`)
- **F29. A job counts as "sent" the moment WhatsApp opens.** Built and reviewed as approved
  (`docs/uiux/review-2026-11-30-evening/E/FINDINGS.md:30`); the card says so and offers «ابعت تاني». No change
  proposed. (`11-send-done-1366-ar.webp`)

---

## 5. The top 10, in order

1. **F1** Words that say we print («قائمة الطباعة», «طابور الطباعة», «تنفيذ», "never stops printing"). Small.
2. **F2** «الورش» alone in the Warehouse, the storekeeper's switches and the activity log. Small.
3. **F3a** Phone Back leaves the dashboard from the «المزيد» sheet (the part #141 missed). Small, a fix. **F3b**, screens adding no history, is a separate medium change that needs a picture first.
4. **F4** The order panel does not say where each piece is. Medium.
5. **F6** Unpaid orders are inside sales and profit (asked on top of D-4 and #184; the owner's answer is still open). Medium.
6. **F5** On «الإنتاج» the payments group is last, with no customer names (the top filter does count them). Small.
7. **F12** New stock item: example and chosen kind disagree (blanks vs production supplies). Small.
8. **F8** A house with unpriced jobs reads «خالص» in the list and «٠ ج.م.» inside. Small.
9. **F11** No-connection states differ and none offers a retry. Medium.
10. **F7** Two near-identical send buttons in the send form. Small. (Sending several items together is an idea for later, not a fault.)

---

## 6. What works well and should not change

- **The payment box.** It explains the result before saving, names the amount on the button, asks where the money
  arrived, records who confirmed, sends a big overpayment to Management and files the money in the right place of
  «الخزنة والبنوك» by itself. The best-written part of the dashboard (`03`, `04`, `05`).
- **«اليوم» per role.** Each role gets its own cards, and «كل ده تمام دلوقتي (١٠)» names what was checked instead of
  showing ten zeros (`01`).
- **The five groups of «الإنتاج»** and the job's five-step strip: the journey reads in the order the work happens
  (`07`, `12`, `13`).
- **«فيه مشكلة: يتعاد»** puts the house's responsibility first, as the owner decided, and «سليمة ✓» can be undone.
- **Shipping guards.** The question when there is no tracking number (seen). The link check and Arabic digits
  turned to 0-9 in the tracking number are in the code (`public/js/admin.js:3012-3016, 3059`); I did not see them
  fire with a real tap.
- **Matching a house's invoice** instead of typing a second bill, with the explanation at the top (`18`).
- **Blanks, production supplies and packaging are kept apart** nearly everywhere: the item kinds, the expense
  headings, the bill lines, the accounts 1310 / 1330 / 1340, «اليوم»'s two "running low" lines.
- **«مورد» is used correctly**: suppliers only for sellers; houses are «مطبعة/ورشة» on every money screen.
- **Empty states** almost everywhere say what is missing and what to do next.
- **Phones.** No sideways scroll on any of 23 screens in either language; the order panel with 8 items and the job
  card with 10 quantity lines hold together at 360; «الحسابات» folds its 12 parts neatly (`38`).
- **Approvals.** The requester sees their own request and can withdraw it; Management's card says what approving
  will do (`37`).
- **The team screen** explains each role in three plain lines (sees, does, never).

---

## 7. Wording: suggested replacements for F1, F2, F18, F19

Suggestions only, in the site's own words where they exist. Same keys, no new ones. The last column says whether
the change is already in the approved plan (`docs/no-inhouse/plan.md`, approved 3 Dec, #240: nothing to ask, only
to build) or is a new word the owner has not seen (goes to him in one wording batch, with a picture). Also in the
plan already and not repeated in the table: the waste reason "a misprint" goes (§3.2.5), the process notes become
notes for the printer or workshop (§3.1.8, F25), the machine example on a purchase bill changes (§3.3.5, F24).

| Key (file:line) | Today | Suggested English | Suggested Arabic | In the approved plan? |
|---|---|---|---|---|
| `dpay.hint.full` (`i18n.js:2336`) | «…ويدخل قائمة الطباعة.» | “Full amount: the order becomes paid and is ready to be sent to a printer or workshop.” | «المبلغ كامل: الطلب هيبقى مدفوع ويبقى جاهز يتبعت لمطبعة أو ورشة.» | New |
| `dpay.hint.less` (`i18n.js:2337`) | «…الطلب مش هيتطبع…» | “Less than due: {amount} is recorded and {left} is left. The order isn't made yet, and the customer gets a fresh {h} hours for the rest.” | «أقل من المطلوب: هيتسجل {amount}، وفاضل {left} على العميل. الطلب مش هيتعمل لسه، والعميل معاه {h} ساعة جديدة يكمّل.» | New (same pattern as §3.3.5 «بيتعمل عادي») |
| `dpay.done.paid` (`i18n.js:2348`) | «…ودخل قائمة الطباعة.» | “Recorded: the order is paid and waits to be sent.” | «اتسجل: الطلب اتدفع ومستني يتبعت.» | New |
| `dpay.paidFrom` (`i18n.js:2354`) | «الطلب دخل قائمة الطباعة…» | “The order is waiting to be sent. Delivery counts from the payment: {date}.” | «الطلب مستني يتبعت. ميعاد التوصيل بيتحسب من الدفع: {date}.» | New |
| `pay.receivedDone` (`i18n.js:2081`) | «…والشغل راح لقايمة الطباعة.» | “Marked paid: the jobs are waiting to be sent.” | «اتعلّم مدفوع، والشغل مستني يتبعت.» | New |
| `pay.waitingHelp` (`i18n.js:2055`) | «…مش هتتطبع غير لما…» | “Paid in advance and not paid yet: not sent to be made until you mark the money received.” | «طلبات بالدفع المقدّم لسه ماتدفعتش: مش هتتبعت تتعمل غير لما تعلّم إن الفلوس وصلت.» | New |
| `rv.approved` (`i18n-review.js:143`) | «…في طابور الطباعة.» | “Approved: it now waits to be sent to a printer or workshop.” | «اتوافق عليه: دلوقتي مستني يتبعت لمطبعة أو ورشة.» | New |
| `rv.mineLine` (`i18n-admin-shell.js:202`) | «…بتتطبع قبل ما توافق عليها.» | “Oldest first. Nothing here is made before you approve it.” | «الأقدم الأول. مفيش حاجة هنا بتتعمل قبل ما توافق عليها.» | New |
| `role.operations.help` (`i18n-admin-roles.js:41`) | «مراجعة وتنفيذ وشحن…» | “Review, sending to printers & workshops, checking and shipping; sees no money.” | «مراجعة، وبعت للمطابع والورش، وفحص، وشحن، من غير أي فلوس.» (the plan's own words, §3.5) | In the plan (§3.5), its own words |
| `role.operations.does.work` (`:47`) | «…وينفّذ الشغل ويشحن…» | “Reviews designs, sends the work and takes it back, and ships at once. …” | «بيراجع التصميمات، ويبعت الشغل ويستلمه، ويشحن على طول. …» | In the plan (§3.5), its own words |
| `role.finance.never.prices` (`:52`) | «…(تنفيذ وشحن).» | “…or works on orders (sending, checking, shipping).” | «…ولا شغل الطلبات (بعت وفحص وشحن).» | New (follows §3.5; the plan does not name this line) |
| `wh.lead.home` (`i18n-admin-warehouse.js:58`) | «صفر مخزون عمره ما بيوقّف الطباعة…» | “Zero stock never stops an order: a warning, and the item goes on the “to buy” list.” | «صفر مخزون عمره ما بيوقّف طلب: بيطلع تنبيه والصنف يدخل قائمة الشراء.» | New |
| `wh.out.usedSub` (`…-out.js:65`) | «…عشان الطباعة متقفش» | “…taken by itself so the order isn't held up” | «…اتخصمت لوحدها عشان الطلب ما يقفش» | New |
| `wh.tab.ws` (`i18n-admin-warehouse.js:20`) | «الورش» / “Workshops” | “Printers & workshops” | «المطابع والورش» | New (owner wording rule, 30 Nov) |
| `wh.home.noneOut` (`:128`) | «…عند ورشة دلوقتي.» | “Nothing of ours is at a printer or workshop now.” | «مفيش حاجة بتاعتنا عند مطبعة أو ورشة دلوقتي.» | New (same rule) |
| `wh.ws.howTo` (`…-ws.js:12`) | «…لوحة «ابعت للورشة»…» | “A hand-over is made from the job's “Send to printer or workshop” form in Production: its slip then shows here.” | «التسليم بيتعمل من «إرسال للمطبعة/الورشة» في الإنتاج، وإيصاله بيظهر هنا.» | New (same rule) |
| `wh.tick.workshop` (`…-items.js:196`, `src/roles.js:48`) | «يسلّم للورش ويستلم منها» | “Hand over to and receive back from printers & workshops” | «يسلّم للمطابع والورش ويستلم منها» | In the plan (§3.5 names the tick «يسلّم للمطابع والورش») |
| `house.paysHouse` (`i18n.js:1974`) | «…والخامة اللي باظت على حسابهم» | (English is already right) | «على حساب المطبعة/الورشة ({house}): تتعاد ببلاش، والخامة السادة اللي باظت على حسابهم» | New (blanks rule, 3 Dec) |
| `src/roles.js:326-329, 316` (activity-log labels) | «خامة جديدة», «بيانات خامة», «خامات منتج» / “A product's recipe”, «جرد خامة» | “New stock item”, “Stock item details”, “A product's blanks”, “Stock count” | «صنف جديد»، «بيانات صنف»، «الخامات السادة بتاعة منتج»، «جرد صنف» | New. These are the words the same routes already write in their own summary lines (`src/app.js:11574, 11583`), so label and summary would agree |

---

**On «خامات منتج» (the recipe label), checked before suggesting.** A product's recipe can hold blanks only:
`stock.cleanRecipe` refuses anything else with `recipeBlanksOnly` (`src/stock.js:283-287`: no per-side lines, no
returned ready-made piece, no item whose kind is not `blank`), and `src/material-kinds.js:8` says the blank is
"the only kind a product's recipe takes". Production supplies go to a printer or workshop by name, and packaging
is its own kind. So "A product's blanks" / «الخامات السادة بتاعة منتج» does not mix the kinds; it is today's
label («خامات منتج», plain «خامات») that breaks the rule. My first Arabic, «خامات منتج السادة», read badly, so
it is replaced by the words the route itself writes in the activity log (`src/app.js:11583`). The English label
"A product's recipe" is fine as it is and may stay.

---

## 8. Open questions, with my recommendation

All three are still **open with the owner** (`owner-decisions.md`, 4 Dec: "Not decided"). Each is asked once, by
the chief of staff, with the history named.

1. **Should an order with no payment yet count in sales and profit?** (F6) What is already decided and not
   reopened: «الأرباح والطلبات» counts by order date, the books count a sale on the shipping day
   (`docs/accounting/decisions.md` D-4), and a job's cost follows its sale (#184, Management, 2 Dec, D-57). The
   question is only the part those leave open: an order nobody has paid for. Recommendation: no. Count it from
   its payment, as «التسويق» already does, and show unpaid orders only in «لسه ما اتدفعش»; or, as the smallest
   step, keep the numbers and add one line under them saying how much of the sales is not paid yet. Owner's
   decision: it changes his numbers.
2. **Should a design be reviewed before its order is paid?** (F9) Recommendation: keep reviewing (the customer may
   pay any minute), but mark unpaid cards and list paid ones first.
3. **Dark mode for the dashboard on phones** (F28): wanted, or light only? Today neither the shop nor the
   dashboard has a dark look (no `prefers-color-scheme` anywhere in `public/`), while the checklist asks for
   "light and dark mode" (`docs/uiux/reference/review-checklist.md:6`) and QA's brief says many of the team use
   dark mode on their phones (`docs/handoff/qa-security.md:86`). So this is not a small "shop only" edit, as I
   first wrote: that was wrong. Recommendation: ask it once together with the shop's dark mode (also open); until
   he answers, the checklist line means "still readable on a phone set to dark", which the dashboard is
   (`36-production-dark-phone-360-ar.webp`).

Taken out after the QA cross-check, nothing to ask: menu names (F13: approved with the redesign, #67 and #122);
when a job counts as sent (F29: built as approved, and I proposed no change); F16 / #251 (already approved and
sent).

---

## 9. What I checked in the code, so the journeys match how the site really works

- Roles and what each may do: `src/roles.js:16-98` (permissions, the storekeeper's ticks at `:41-55`).
- The menu: `public/admin.html:118-150`; which role sees which screen: `public/js/admin-roles.js:51, 101`.
- Payment: `public/js/admin.js:2586-2663` (the box), `:3148-3183` (recording, the "where did it arrive" question);
  server `src/app.js:5245-5256` (customer says paid), `:5376-5400` (screenshot), `:6889` (marking paid).
- Why my first payment test misled me: `public/js/admin.js:2106-2108` (the panel is not redrawn while the cursor is
  in one of its fields).
- Sending: `src/app.js:11946-11975` (a day is required, today or later; not for an unpaid or cancelled order; email
  or WhatsApp); the form `public/js/admin.js:1222, 1273, 1332`.
- Steps at the house and coming back: `src/app.js:6461-6473, 6517-6524`; the check and who pays `:6623-6640`
  («علينا إحنا» is Management's only, `:6629-6630`).
- Shipping: `public/js/admin.js:3029-3075` (not shipped while a piece is not back, #245).
- Houses: `src/app.js:11864-11900`, `src/dispatch.js:90-103`.
- Phone Back and history: `public/js/admin.js:538-564` (the sheet), `:2069` and `public/js/common.js:1560-1564`
  (the panels' Back step, #141), `:748-749, 5034` (`replaceState` only); `public/js/admin-products.js:1121, 2969`.
- What a recipe may hold: `src/stock.js:273-291`, `src/material-kinds.js:4-11`; the recipe route `src/app.js:11577-11585`.
- How sales are counted, as decided: `docs/accounting/decisions.md` D-4, D-5, D-57 (#184).
- Earlier work read so nothing fixed is raised again: `docs/handoff/uiux.md` §6,
  `docs/uiux/review-2026-12-04-0030/README.md`, `docs/uiux/admin-review-2026-11-28/README.md`,
  `docs/no-inhouse/plan.md`, `CLAUDE.md`.
