# Admin panel (`/admin`): usability review

28 Nov 2026. A local throwaway copy of the shop, cash-on-delivery wording as today (`prepay: false`), signed in
as the owner with the shared password. Seeded with 15 orders in every state (new, express, in review, sent back
to the customer, coupon, printing, printed, shipped, delivered and paid, cancelled; dates spread over six
weeks), one customer account, two coupons, two printing houses, three expenses. Looked at on a computer
(1366 x 800) and a phone (360 x 740), in Arabic and in English. All pictures are in `LAB/admin-audit/shots/`;
numbers per tab are in `shots/tour.<profile>.<lang>.json`, step-by-step logs in `shots/j*.log` and `m1*.log`.

How sure: every finding below was seen in a picture or measured on the page unless it says "from the code".
Two bars at the top of my pictures ("emergency owner login", "password easy to guess") come from the lab's
sign-in; a personal login with a good password shows neither. Where they change a number I give both.

---

## The five things that would help the owner most

1. **Make "shipped" one safe step.** The print queue has its own "تم الشحن" button. One click on the last
   item marks the whole order shipped with no courier, no tracking number, no question, no message, and nothing
   in the panel takes it back (from the code: it also sends the customer the "on its way" email when email is
   on). The right place, with courier and tracking number, is two tabs away. (A1)
2. **Show the whole order in one place.** Today an order is split over three screens: the Orders row (name,
   phone, governorate, total), the "customer page" in a new browser tab (items, sizes, coupon, sums) and the
   queue's job card (street address, the customer's note). Once the order is shipped the job card is gone and
   the street address and the customer's note cannot be found anywhere in the panel. (A3)
3. **Fix the price table's Save button.** In Accounts → "الأسعار والتكاليف" each row's Save button sits
   outside the visible table on a computer (and about 880 px sideways on a phone). A typed price stays in
   the box, looks done, is not saved, and leaving the tab gives no warning. (A2)
4. **Give the phone its screen back.** The 16 tabs take six rows on a phone, 228 px on every tab, and are not
   fixed: the first job button in the queue is 1,792 px down, and changing tab means scrolling back to the
   top. Almost every button is 33 px high (30 in English), boxes 40. A one-line row for the daily tabs
   (queue, review, orders) with the rest behind "more", and 44 px controls, would fix most of it. (A4, A8)
5. **One line that says what needs doing now, and one number for money that came in.** The opening screen
   counts items by print state but not: new orders, orders that are late, orders not paid. The red badge on
   Review counts designs that wait for the customer as well as designs that wait for the owner. In Accounts no
   figure says what was actually paid this month. (A5, A11)

---

## The daily jobs, counted

Clicks = taps on a control. Boxes = fields typed. Scroll = how far down the page the thing is when the tab
opens (one computer screen = 800 px, one phone screen = 740 px). Counted in Arabic; English is the same.

| Job | Computer | Phone (360) | Decisions | Dead ends / traps |
|---|---|---|---|---|
| (a) New order: find, check, start, printed, shipped with tracking number | 6 clicks, 3 boxes, 2 tabs. The item is the last row of the waiting list, 1,760 px down (2.2 screens) | 6 clicks, 3 boxes. First "start printing" button 1,792 px down (2,355 with the two bars); the order's own row 3,202 px (4.3 screens); the order box is 934 px tall | 2: which "shipped" button; tracking before or after | 1: the queue's own "تم الشحن" ends the order without a tracking number and cannot be undone |
| (b) Design waits for review: open, approve | 3 clicks | 3 clicks; the decision is 1,345 px below the top of the open item | 1: which of the listed items wait for me | 0 |
| (b) … send back with a note | 3 clicks, 1 box | 3 clicks, 1 box | same | 0 (no note: a clear line "اكتب العميل محتاج يعدّل إيه.") |
| (c) Find one order by number or phone, see its state | 2 clicks, 1 box | 2 clicks, 1 box; search box 607 px down (767 with bars), the order card 457 px tall | 0 | 0 |
| (c) … see everything about it | 5 clicks, 1 box, 2 tabs and a new browser tab | same | 1: where is which part | 1: street address and customer's note are only in the queue job card; after shipping, nowhere |
| (d) Change a price, in Products | 4 clicks, 2 boxes (tab, search, "تعديل", "الأسعار" link, price, "حفظ") | same; the price box is 3,043 px down but the section links stay on screen | 0 | 0 |
| (d) Change a price, in Accounts → prices | 3 clicks, 1 box, plus scrolling to the row (no search; mug is 1,610 px down a 10,274 px page) and scrolling the table sideways to find Save | Save is ~880 px sideways inside the card | 1: two places change the same price | 1: Save not on screen, no warning when leaving |
| (d) Add a product photo | 4 clicks, 1 box, the file chooser; saved at once ("الصور اتحفظت") | same | 0 | 0 |
| (e) Make a coupon | 2 clicks, 2 boxes (code, value). Save is 991 px down, under 9 optional boxes and 11 tick boxes | Save is 1,999 px down (form is 2 screens long) | 0 | 0 |
| (f) "How much came in this month?" | 1 click; numbers on the first screen (503 px) | 1 click; numbers 869 px down with bars, about 710 without | 1: which of 7 cards | 1: no figure for money actually paid |

Notes on (a), as the panel leads you: Queue opens by default → scroll to the item → "التفاصيل والملفات"
(address, phone, payment, files open in place, 566 px) → "ابدأ الطباعة" (no message; the row leaves the list
and a big card appears higher up, about 600 px above where you clicked) → "تمت الطباعة" (no message; the card
goes, the item is now at the very bottom under "مطبوع وجاهز للشحن", 1,994 px down) → scroll to the top for the
tabs → "كل الطلبات" → type the number → "الشحن والدفع" → courier, tracking number → "سجّل إنه اتشحن" → green
line "اتسجل إن الطلب اتشحن". An order with two products needs "start" and "printed" twice (+2 clicks each).

---

## Findings

Pictures are in `shots/`. "admin.js" = does the fix touch `public/js/admin.js` (the main chat's file).

### High

**A1. The queue's "تم الشحن" ships an order with one unguarded click.** Tab: القائمة (Queue), with كل الطلبات.
- Wrong: every row under "مطبوع وجاهز للشحن" has a plain button "تم الشحن". Pressing it on the last item
  marks the whole order shipped: no courier, no tracking number, no "are you sure", no message (measured: no
  toast, no dialog). Afterwards the order's box shows "تم الشحن" with empty courier and tracking boxes and only
  "حفظ" and "سجّل إنه اتسلّم"; the item has left the queue, so no button anywhere undoes it. The words on the
  button are the same as the status label, so it reads like a state, not an action. From the code (email was
  off in the lab): this click also sends the customer the "on its way" email, once, without a tracking number.
  The order box's own button for the same thing is called differently ("سجّل إنه اتشحن") and, from the code,
  asks first when items are not printed yet.
- Loses: customers told "shipped" with nothing to track; an order marked shipped by a slip of the finger that
  the team cannot put back; two buttons that look alike and are not.
- Pictures: `j1-a4-toship.desk.ar.png` (the button), `j1-c3-box-1015-after-queue-ship.desk.ar.png` (the order
  afterwards), `j1-c6-box-1007-shipped.desk.ar.png` (the same order type shipped the proper way).
- Fix idea: the queue button opens the order's shipping boxes (courier, tracking) in place, or at least asks
  "ship without a tracking number?"; give the box an "لسه ما اتشحنش" button like the one delivered has; one
  name for the action.
- Effort: small to medium. admin.js: yes.

**A2. Prices table: the Save button is off the screen.** Tab: الحسابات → الأسعار والتكاليف.
- Wrong: on a computer the card is 1,158 px wide and the table 1,221 px; each row's "حفظ" sits at x 53–102
  while the card starts at x 103, so it is fully cut off until the table is scrolled sideways (no cue that it
  can be). On a phone the button is about 880 px sideways. A typed price turns the row cream and stays in the
  box; going to another tab and back keeps the typed value and asks nothing (measured: no dialog), so it looks
  saved and is not. The page is 10,274 px long with 119 rows, 539 boxes and no search.
- Loses: the owner changes a price, sees it in the box, and customers keep paying the old price.
- Pictures: `j5-prices-save-column.desk.ar.png`, `j6-price-row-edited.desk.ar.png`,
  `j5-prices-save-column.m360.ar.png`.
- Fix idea: keep Save in view (under the product name, or a fixed column), a line "N أسعار لسه ما اتحفظتش" with
  one Save, a warning on leaving (the Products editor already has all three). A search box like Products has.
- Effort: small. admin.js: yes for the warning and the row; the button's place can be CSS only.

**A3. "Everything about one order" is in three places, and the address disappears.** Tabs: كل الطلبات, القائمة.
- Wrong: the Orders row shows number, dates, name, phone, governorate, thumbnails about 40 px wide, total, state. The
  "الشحن والدفع" box adds the timeline, shipping boxes, payment and team notes, but not the street address, not
  the customer's own note from checkout, not the products' names, sizes and colours, not the coupon. Those
  need "صفحة العميل" or "الفاتورة" (each a new browser tab, a link that lasts 30 minutes), and even they show
  only "name, city, governorate". The street address and the customer's note exist only in the queue's job
  card, which has no search and which loses the item once it is shipped. For a shipped order I found no
  screen in the panel that shows the street address (read in the code as well: the address is drawn only in
  the job card).
- Loses: the courier calls about an address, or the customer calls about "my order": the owner cannot answer
  from one screen, and for a shipped order cannot answer at all.
- Pictures: `j1-c5-box-1007-filled.desk.ar.png`, `j5-customer-page.desk.ar.png`, `j5-invoice.desk.ar.png`,
  `j1-a2-details.desk.ar.png` (the only place with the address).
- Fix idea: put the same facts list the job card has (address, phone as a call link, note, payment, coupon)
  and the item lines (name, colour, size, state) at the top of the order's box; a "show the order" link on
  queue rows.
- Effort: medium. admin.js: yes (the data is already in the orders answer).

**A4. On a phone the tabs take the first screen, on every tab.** All tabs.
- Wrong: 16 tabs wrap into six rows, 228 px. With a personal login the first screen is: header, title, tabs
  down to 366 px, then four number cards; with the two bars the tabs end at 526 px. The tab row is not fixed
  (only the header is), so after working down a list the owner scrolls back up to change tab: 2.4 screens in
  the queue, 11 in Orders. Nothing separates the three daily tabs from setup tabs such as backup, staff or
  private preview. On a computer the tabs are two rows (73 px), which is fine.
- Loses: on the phone every visit starts with scrolling, and each change of tab costs a trip to the top.
- Pictures: `m1-queue-nobars.m360.ar.png`, `tab-queue.m360.ar.sheet1.png`, `tab-orders.m360.ar.sheet1.png`.
- Fix idea: on small screens one row that stays on screen: القائمة, المراجعة (with its badge), كل الطلبات,
  and "المزيد" opening the other thirteen, grouped (catalogue; money; settings). No new look needed.
- Effort: medium. admin.js: little or none (the buttons keep their `data-tab`); mostly `admin.html` and CSS.

**A5. No screen says "this is what needs you now".** Tabs: القائمة, المراجعة, كل الطلبات.
- Wrong: the opening screen shows four counts of items by print state; one of the four is "تم الشحن ٦", a
  running total nobody acts on. It does not show new orders, late orders or unpaid orders. In my data the
  "late" count was two (one of them wrongly, see the faults below); the only place that says so is the ninth
  chip in Orders. The red badge on المراجعة said
  ٣ when two designs waited for the owner and one for the customer, and still said ٢ when nothing waited for
  the owner; the review list puts the one waiting for the customer first. A new order has no mark; the newest
  orders are the last rows of the waiting list. "لم يُدفع" and "متأخرة" are pale grey or small chips; only
  express (yellow strip and pill) and review (pink strip) look urgent. The Orders tab opens with a card about
  notification settings above the search.
- Loses: the owner has to visit three tabs and read chips to learn what is waiting; late and unpaid orders
  are easy to miss; the badge calls him to a tab where there is nothing for him to do.
- Pictures: `tab-queue.desk.ar.fold.png`, `j2-b5-approved.desk.ar.png` (badge ٢, nothing to review),
  `tab-review.desk.ar.p1.png`, `j6-orders-late.desk.ar.png`.
- Fix idea: replace the four cards with links that filter: "جديدة N", "مستنية مراجعتك N", "متأخرة N", "جاهزة
  للشحن N" (and at launch "مستنية الدفع N"); badge counts only what waits for the shop; in Review list those
  first under their own heading; move the notification card to the bottom or fold it.
- Effort: medium. admin.js: yes.

### Medium

**A6. Queue buttons answer with silence.** Tab: القائمة.
- Wrong: "ابدأ الطباعة", "تمت الطباعة", "تم الشحن" show no message; the thing clicked vanishes and reappears in
  another section, off screen on a phone (after "start": a card about 600 px higher; after "printed": the
  bottom of the page). Review, coupons, prices and photos all confirm with a line or a toast; the queue does
  not. Only "printing" has a way back ("إرجاع للقائمة"); "printed" and "shipped" have none on the screen.
- Loses: "did it take?" on a phone, and a second tap on whatever row slid under the finger.
- Pictures: `j1-a3-started.m360.ar.png`, `j1-a5-after-queue-shipped.desk.ar.png`.
- Fix idea: a toast with the order number and "تراجع" for a few seconds. Effort: small. admin.js: yes.

**A7. Cancel and refund are asked in the browser's own pop-up boxes.** Tab: كل الطلبات → the order's box.
- Wrong: "إلغاء الطلب" opens a browser prompt for the reason. "سجّل استرجاع فلوس" opens two prompts in a row
  (amount, then a note): the order total is not on screen while typing, the figure is not repeated back, and I
  found no way to correct or remove a refund once recorded. "إلغاء الطلب" is a plain white button and the
  widest one in the box (1,100 px on a computer, full width on a phone), right above the team notes; on a new
  order the red main button is "سجّل إنه اتشحن" although nothing is printed. After a cancel the box still
  offers "حفظ / سجّل إنه اتشحن / سجّل إنه اتسلّم" with "shipped" in red, and the way back is labelled "رجّع
  الطلب", which also reads as "return the order". "سجّل إنه اتدفع" is one click with no question (it can be
  undone, fine).
- Loses: a refund of 1000 typed for 100 stays in the books; a cancelled order that still invites shipping.
- Pictures: `j5-box-new-order.desk.ar.png`, `j5-box-cancelled.desk.ar.png`, `j5-box-refunded.desk.ar.png`.
- Fix idea: a small form in the box (reason; amount with the order total beside it, then "تسجيل استرجاع ١٠٠
  ج.م.؟"); hide the shipping buttons on a cancelled order; "رجّع الطلب للشغل"; cancel as a quiet red text
  button at the bottom. Effort: medium. admin.js: yes.

**A8. Controls are under 44 px on phones almost everywhere.** All tabs.
- Wrong (measured at 360 px, Arabic; height): small buttons 33 px (tabs, "الشحن والدفع", "افتح", "تعديل",
  "حذف", the three shipping buttons side by side), main buttons 40, text boxes 40, date boxes 42, chips 33,
  photo arrows and ✕ 27–29, tick boxes in ready designs 18, section links in the product editor 29. In
  English they are smaller still (buttons 30, boxes 37). Share of controls under 44 px, tabs not counted:
  orders with a box open 31 of 44, coupons 29 of 30, accounts 27 of 27, product editor 70 of 74. Only the
  queue's three row buttons pass on a phone (their words wrap onto two lines, 52 px).
- Loses: wrong taps, worst where neighbours do different things: "حفظ / سجّل إنه اتشحن / سجّل إنه اتسلّم" and
  "إيقاف مؤقت / وقف البيع / تعديل".
- Pictures: `j1-c5-box-1007.m360.ar.part2.png`, `tab-products.m360.ar.sheet1.png`, log `m1.m360.ar.log`.
- Fix idea: under 700 px give `.btn-sm`, chips, boxes and selects inside the panel a 44 px minimum height and
  8 px gaps. Effort: small. admin.js: no (CSS).

**A9. Orders on a phone: 1.6 orders per screen, the first one two screens down.** Tab: كل الطلبات.
- Wrong: the table becomes cards (good), but each card is 457 px: six stacked label-and-value blocks,
  including "الإشعارات: لا يوجد" on every order. Above the list sit the notification-settings card, the
  search, nine chips in four rows, "فلاتر أكتر" and the sort: the first order starts at 1,015 px (1,175 with
  bars). Fifteen orders make a page of 8,397 px (11 screens). The search hint is cut off ("…المنتج، التتب").
  On a computer the same notification column says "لا يوجد" on all 15 rows.
- Loses: finding yesterday's order on the phone is a long scroll; the daily screen leads with a setup matter.
- Pictures: `tab-orders.m360.ar.sheet1.png`, `tab-orders.m360.ar.sheet2.png`, `tab-orders.desk.ar.p1.png`.
- Fix idea: card in three lines (number + state pills; name + phone; thumbnails + total), notifications only
  when something was sent, chips in one sideways-scrolling row, the settings card folded or last.
- Effort: small to medium. admin.js: yes for the row; the card move is `admin.html`.

**A10. Review on a phone: the decision is two screens under the proof.** Tab: المراجعة.
- Wrong: on a computer the open item is good: proof on one side; checks, history and decision on the other.
  At 360 px they stack with the proof first, so the note box is 1,345 px and the approve button 1,442 px
  below the top of the item (1,970 px in all), after the picture, the print file and the size table. The
  automatic check's verdict ("مشكلة: ملف الطباعة ١٢٠٠ × ١٠٥٠…") comes after the pictures too.
- Loses: on the phone the owner scrolls past everything before he can act, and reads the warning last.
- Pictures: `j2-b2-open-1.m360.ar.png`, `j2-b2-open-2.m360.ar.png`, `j2-b2-open-1.desk.ar.png`.
- Fix idea: on phones show the checks first, then the proof, then the decision; or keep "وافق / اطلب تعديلات"
  fixed at the bottom while an item is open. Effort: small. admin.js: no for the order (CSS in `review.css`).

**A11. Accounts does not say what was paid.** Tab: الحسابات → الأرباح والطلبات.
- Wrong: seven cards. "المبيعات (شامل الشحن) ٦٬١١٠ ج.م." is every order placed this month except cancelled,
  paid or not. "اتشحن (فلوس محصلة/مستحقة) ١٬٤٢٥" mixes collected with still owed. The orders actually marked
  paid this month (800 EGP in my data) appear nowhere. In the table the column "العميل دفع" shows the total of
  orders that are not paid. "صافي الربح ٣٬٣٦٠" is in green while a pink line says 16 products have no costs,
  i.e. the profit is not real yet (the warning is good; the green number still wins the eye). The seventh
  card is built on cash on delivery, which goes away at launch.
- Loses: the owner's plainest question, "how much came in", has no answer on the screen.
- Pictures: `tab-accounts.desk.ar.p1.png`, `tab-accounts.desk.ar.p2.png`, `tab-accounts.m360.ar.sheet1.png`.
- Fix idea: first card "اتدفع الشهر ده" with "لسه ما اتدفعش" under it; rename the column "قيمة الطلب"; show
  profit in grey with "تقريبي" until costs are filled in. Effort: medium. admin.js: yes, and the server's
  report (`src/accounting.js`) for the paid figure.

**A12. Very long pages: add forms on top, hundreds of rows under them.** Tabs: تصميمات جاهزة, المنتجات,
المطابع, الحسابات → الأسعار.
- Wrong: ready designs draws all 717 rows at once: 96,847 px on a computer (121 screens), 131,232 px on a
  phone, 3,567 controls; the list itself starts about 1,130 px down, under the zip upload, a switch and the
  add form; row pictures are drawn one by one as rows come on screen (the second and third were still blank
  about a second after opening, `tab-library.desk.ar.p1.png`). Products lists all 119
  (13,700 px; 23,789 px on a phone). Printing houses ends with 119 dropdowns, each "— غير محدد —", set one at
  a time (3,588 px; 9,480 px on a phone). Search and chips exist in designs and products and work.
- Loses: slow, heavy pages on a phone; the thing looked for is far below things used once a month.
- Pictures: `tab-library.desk.ar.p1.png`, `tab-houses.desk.ar.p1.png`, `tab-products.desk.ar.p1.png`.
- Fix idea: 50 at a time with "اعرض كمان" as Orders already does; fold the add forms behind a "+ إضافة"
  button as Products does; in houses one dropdown per group ("كل الملابس") above the single ones.
- Effort: medium. admin.js: yes (designs, houses); products is `admin-products.js`.

**A13. On a phone a design cannot be enlarged in the queue or in Orders.** Tabs: القائمة, كل الطلبات.
- Wrong: thumbnails are about 55 px in queue rows and about 40 px in Orders. The big picture appears only when a mouse
  hovers (from the code: only where the device has hover); the "التفاصيل والملفات" panel has text and download
  buttons, no picture. So on a phone "check it" means judging a 55 px thumbnail or downloading a PDF, until
  the job is started and gets its big card. How sure: read in the code and seen in the pictures; I did not
  try it with a real finger.
- Pictures: `j1-a2-details.m360.ar.png`, `tab-queue.m360.ar.sheet2.png`.
- Fix idea: tap a thumbnail to open it large; show the picture inside the details panel. Effort: small.
  admin.js: yes.

**A14. The "العملاء" tab holds only people with an account.** Tab: العملاء.
- Wrong: 15 orders from 15 people, one row in the tab (its small heading does say "حسابات العملاء"). Typing a
  guest's phone answers "مفيش عملاء." with no hint that Orders finds the same number.
- Loses: the natural first try for "find by the customer's phone" is a dead end.
- Picture: `j6-customer-guest-search.desk.ar.png`, `tab-customers.desk.ar.p1.png`.
- Fix idea: name the tab "حسابات العملاء"; when nothing matches: "مفيش حساب بالرقم ده. دوّر عليه في كل
  الطلبات" as a link carrying the search. Effort: small. admin.js: no for the words; yes for the link.

**A15. Tables that scroll sideways inside their card, with no sign of it.** Tab: الحسابات (phone).
- Wrong: the page itself never scrolls sideways (0 px on all 16 tabs, both languages: good). But inside
  Accounts the "حسب المنتج" table is 381 px in a 326 px card and the orders table 778 px: on opening, the
  profit column is out of sight and the first hidden column is sliced mid-letter. The prices table is 1,221
  px (see A2). Orders solved the same problem with cards.
- Pictures: `tab-accounts.m360.ar.sheet2.png`.
- Fix idea: the same card treatment as Orders, or freeze the first column and fade the cut edge.
- Effort: small to medium. admin.js: no if CSS only.

**A16. Small grey text.** All tabs.
- Wrong: most text in the panel is 13 px, a good share 12 and some 11 (queue: 1,340 characters at 13 px, 139
  at 12, 116 at 11). The grey used for second lines (`#7b8394`) gives a contrast of 3.8 to 1 on white and
  3.5 to 1 on the page's grey; 4.5 to 1 is the usual floor for small text. That grey carries things the owner
  reads all day: the customer's phone, the order date, the governorate, "لسه", help lines. The stylesheet's
  own comment aims at 4.5 to 1 for the orange; the grey was not held to it.
- Pictures: `tab-orders.desk.ar.p1.png`, `tab-review.m360.ar.sheet1.png`.
- Fix idea: inside the panel use the darker grey (`#4a5160`) for facts (phone, dates) and keep the light one
  for hints only; 14 px floor on phones. Effort: small. admin.js: no (CSS).

### Low

**A17. Two voices of Arabic, three words for the customer, two for the site.**
- Formal lines among Egyptian ones: "لا توجد طلبات DTF في الانتظار", "اختر قطع DTF التي ستُطبع معًا",
  "لا يوجد شيء جاهز للشحن", "قائمة الطباعة فارغة / الطلبات الجديدة ستظهر هنا تلقائيًا", "لا توجد طلبات بعد",
  "غير مفعّل", "لا يوجد", "الإرسال بالإيميل غير مُعدّ بعد". The same state is "لم يُدفع" on the pill and "لسه ما
  اتدفعش" on its button. Products says "الزبون / الزباين", the rest "العميل". Ready designs and the prices
  help say "المتجر" ("أضف للمتجر", "شوف المتجر", "بيتغير في المتجر فورًا") where the rest says "الموقع".
  Nothing in the panel says «محل» (searched all the panel's texts).
- Pictures: `tab-film.desk.ar.p1.png`, `tab-library.desk.ar.p1.png`, `j3-d3-editor.desk.ar.p1.png`.
- Fix: wording pass. Effort: small. admin.js: no (text files).

**A18. The same thing under different names and places.**
- Shipping: "تم الشحن" (queue) and "سجّل إنه اتشحن" (order). Pausing: "إيقاف مؤقت" (products, designs) and
  "إيقاف" (coupons). Removing: "حذف" (coupons, houses) and "امسح" (designs). Save sits at the end of the form
  (coupons, houses), at the end of each section (products), beside the box (shipping cost), at the far end of
  the row (prices), and photos save by themselves. Feedback is a toast in some places, a line by the button
  in others, nothing in the queue (A6).
- Fix: one word per action; a line by the button plus a toast everywhere. Effort: small. admin.js: partly.

**A19. Words meant for a developer.** "ADMIN_PASSWORD", "أضف BREVO_API_KEY و MAIL_FROM في Hostinger", "عن
طريق owner" inside an Arabic sentence (the lab's sign-in name; a real name on a personal login), product
codes in typewriter letters next to every name. Pictures: `tab-houses.desk.ar.p1.png`,
`j5-box-cancelled.desk.ar.png`. Fix: say what to do in plain words, keep the code name in a "details" line.
Effort: small. admin.js: no.

**A20. Direction and digits.** The activity log shows "POD-1010#" (the # jumps behind the number) in Arabic.
Review writes "px ١٠٥٠ × ١٢٠٠ ،DPI ١٣٩". Digits are mixed on one screen: Arabic-Indic for money, dates and
counts; 0-9 for order numbers, phones, print sizes and inside every number box ("450" in a box, "٤٥٠ ج.م." on
the card beside it). The print sizes in 0-9 are on purpose and right for the print floor; the boxes could
show the page's digits. Mirroring itself is correct on every tab. Pictures: `tab-activity.desk.ar.p1.png`,
`j2-b2-open-2.m360.ar.png`. Effort: small. admin.js: no for the log (`admin-activity.js`).

**A21. English details.** State pills are capitalised unevenly ("Not Paid", "In Production" beside "In
review", "New"): the pill style capitalises every word. "Sign out" breaks onto two lines at 360 px. Controls
are 3 px lower than in Arabic. No Arabic text left in the English page other than customers' own names and
one deliberate example. Pictures: `tab-orders.desk.en.p1.png`, `tab-orders.m360.en.sheet1.png`. Effort: small.
admin.js: no.

**A22. The coupon form shows everything at once.** Two boxes are needed; nine more, eleven category ticks
and two switches come before Save, which is below the first screen on a computer and two screens down on a
phone. Its help line is good ("سيب أي حد فاضي لو مش عايز حد"). Picture: `tab-coupons.desk.ar.p1.png`,
`tab-coupons.m360.ar.sheet1.png`. Fix: code, type, value, Save; the limits behind "حدود وشروط". Effort: small.
admin.js: no (`admin.html`).

Count: 5 high, 11 medium, 6 low.

---

## Functional faults I tripped over (not in the QA list)

- **Cancelled orders show a raw text key.** The state pill reads "Ship.Status.Cancelled" in Arabic and in
  English, on the row and in the box. `tab-orders.desk.ar.p2.png`, `j5-box-cancelled.desk.ar.png`.
- **Delivery prices card opens empty.** On first opening Accounts the three boxes under "أسعار التوصيل للعملاء"
  are empty (still empty after 3.5 s); pressing "حفظ" answers "اكتب رقم (٠ لو مفيش)", which invites typing 0.
  They fill (75, 1500, 100) only after pressing a period chip or a sub-tab. The card also has no inner
  padding: its title touches the border. `j2-f2-delivery-card.desk.ar.png`, log `m1.m360.ar.log`.
- **The "متأخرة" chip counts a cancelled order** (POD-1005 in my data). `j6-orders-late.desk.ar.png`.
- **A cancelled order's box still offers save, shipped and delivered.** I did not press them.

Met from the QA list, one line each: the job card and order box say "الدفع عند الاستلام" (expected with the
switch off; at launch the Accounts card "فلوس محصلة/مستحقة" needs new words too); approving a design whose
check says "مشكلة" goes to print with no question.

---

## What works well and should stay

- **Express orders**: a yellow strip above the waiting list with the first due day, a pill on the row, and
  they sit first. The clearest "urgent" in the panel.
- **Review on a computer**: proof, checks with "مشكلة / تحذير" labels, approval history and the decision side
  by side; sending back without a note is refused with a plain line; a toast says what happened.
- **Orders search and chips**: number, phone, name; chips with counts; "ظاهر ١ من ١٥ طلب" and "شيل الفلاتر";
  an empty result says what was searched for. Filters survive a language switch.
- **No sideways page scroll at 360 px** on any of the 16 tabs in either language; the Orders table turns
  into cards.
- **Product editor**: section links that stay on screen, a Save per section that wakes only when something
  changed, "لسه ما اتحفظش" and "تراجع" (and, from the code, a warning on leaving). Photos save at once and
  say so.
- **"وقف البيع"**: a real dialog that says what happens, what is kept, and offers "وقّفه مؤقتًا بدل كده".
  The best confirmation in the panel; a model for cancel and refund.
- **Delete questions** name the thing and the consequence ("حذف الكوبون WELCOME50؟ الطلبات اللي استخدمته هتفضل
  بخصمها"); deleting a ready design can be taken back from "الممسوحة".
- **Empty states in the newer tabs** (approvals, backups, private preview, staff) are short and friendly.
- **The order's timeline** (five steps with times) and the line that says whether the customer will get an
  email.
- **The page keeps its place**: filters and the open tab stay through a language switch (seen); the open tab
  on reload and a half-typed shipping box through the 15-second refresh (from the code).

---

## Not tested, and why

- **Prepayment switch on**: the brief asked for `prepay: false`. All payment wording seen is today's.
- **Name-list orders, embroidery, books, photo sets, packs**: making them through the API needs their own
  files; not cheap, so the review and queue were seen with mugs and T-shirts only (review reason: print file
  too small). The DTF film tab was seen empty.
- **Sending to a printing house, customer emails, WhatsApp, the notifications column with real sends**: email
  and WhatsApp are not set up in the lab; I only looked at the send panel (`s1-send-panel.desk.ar.png`).
- **Team members' views** (operations, finance, catalogue), approvals with requests in them, rights requests
  with content, a made backup, zip upload of designs, the photo-product wizard, private-preview invitations:
  seen empty or on first screen only.
- **A real phone and a real Arabic browser**: the phone is an emulated 360 x 740 screen, so touch behaviour is
  inferred (A13). Date boxes showed "mm/dd/yyyy" and the browser's own "fill out this field" bubble came in
  English: that is this test browser's language, not the shop's, so not reported.
- **Many orders**: 15 orders only; "50 at a time" in Orders not reached. The 15-second refresh was not timed
  against typing.
- **Seeded pictures**: order previews are the shop's own product photos with a name laid over, uploaded
  through the API, not real mock-ups; print files are flat colour.
- One slip to own: I ran a single read-only `git log` in `/home/user/test` while looking for a cause.
  Nothing was changed.

## Files

- `seed.js`, `backdate.js`: make the data (`data/seed`); `lab.js`, `pw.js`: shop and browser helpers.
- `tour.js <profile> <lang> --full`: every tab, first screen and whole page, with numbers.
- `j1.js` (a, c), `j2.js` (b, e, f), `j3.js` and `j4.js` (d), `j5.js` and `j6.js` (risky actions, deletes,
  filters), `m1.js` (phone measurements), `s1.js` (send panel). Each run goes through `flock ../browser.lock`
  and takes 40 to 75 seconds.
