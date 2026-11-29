# Module `production`: Production, Review, DTF film, Printing houses

Mock-up only, laid over the seeded local dashboard inside the approved shell. Nothing here is wired into the shop.
**Redone on 29 Nov on the shop's latest code** (the main chat has built the order-gathering design in the real
queue): Production is no longer drawn from sample rows. It is today's real screen, real data and real buttons, with
the new layout laid over it. Roles: Management and Operations. **Operations sees no money on any of the four
screens** (checked with a real Operations login in the pictures).

- `mod.css`, `mod.js`: the module (added after `shell.css` / run after the shell is up).
- `draw.js <job>`: the pictures. Jobs: `before-desk`, `before-m360`, `queue-desk`, `queue-desk2`, `queue-m360`,
  `queue-en`, `pay`, `empty`, `review-desk`, `review-m360`, `film`, `film2`, `houses`, `houses2`
  (`timeout 280 flock -w 240 ../../browser.lock node draw.js <job>`; each run is under a minute).
- `out/`: 55 pictures. List at the end.

How it works now:
- **Production** and **Review**: the page's own elements stay and do the work. `mod.css` restyles them into the
  shell's layout; `mod.js` adds three things the real screen lacks (below), built from copies of the page's own nodes
  so every press still reaches the page's own handlers.
- **DTF film** and **Printing houses**: drawn again by `mod.js` from the dashboard's own answers; the real markup
  stays in the page, hidden.

---

## 1. Production (tab `queue`, menu «الإنتاج»; the page's own title «قائمة الشغل» / "Work queue" is kept)

### What is real now (built by the main chat; I only restyled it)

Order progress and shelf on every row; "one item: ships as soon as it is finished"; the printing-house states
(«عند المطبعة», «استلمته من المطبعة», «رجع من المطبعة: محتاج فحص», «سليم: خلص» / «فيه مشكلة: يتعاد»); the "finished, put
it on shelf N" toast with «تراجع»; «تجميع وشحن الطلبات» as orders (green complete with one ship button and the packing
list, amber waiting with no ship button); shelves in use with «غيّر العدد»; "every shelf is taken" and "cancelled:
empty shelf N" notes; the kind of job (طباعة / حفر / قص ليزر / CNC / تطريز); the "waiting for payment" list; the counts
at the top. All wording on the screen is the page's own (`gather.*`, `house.*`, `proc.*`, `admin.now.*`).

### What my layer changes

| What changed | Answers |
|---|---|
| **«بيتعمل دلوقتي» is rows like the rest.** Today each job being made is a card 572 px tall on a computer and 1,337 px on a phone (picture, every fact, every file, four buttons). Now it is one row (91 / 161 px) with «التفاصيل والملفات» and «خلص». Two jobs being made no longer push the waiting list two screens down. | first screen = the work; A4, A9-style length |
| **The job card is a side panel** (the shell's order panel; full screen on a phone) instead of unfolding inside the list or filling the card: the design picture large and enlargeable, a calm list of facts (colour and size, print size, method with its switch and hints), the print files with the recommended one first, "customer and address" folded, «في مشكلة في الملف ده؟» as a quiet last row, and the job's own buttons fixed at the bottom («ابدأ» becomes «خلص» in the same place). Every part is the page's own (all product kinds keep their facts and files); «إرسال للمطبعة» opens its real form inside the card. | brief (calm, readable card), A3 |
| **The picture opens large from every thumbnail** (rows, the job card, the order cards), with a close button and a second tap for double size. Today's tap-zoom has no close button and no second size, and the order cards' thumbnails do not open. | A13 |
| The counts at the top are the shell's chips in one line (one sideways row on a phone) instead of seven cards; each still jumps to its list. | A4, one toolbar |
| Lists are the shell's rows in one white box; the express line is the list's first line; the amber order tag (green when the order is complete) as in the approved picture. | consistency |
| «تجميع وشحن الطلبات» in two columns on a computer, with the approved green and amber borders; items' thumbnails open large. | approved look |
| The line "N jobs wait for review" sits under the waiting list (it was above everything, in pink). | calm |
| **«مستني الدفع» moves to the end of the screen** (its count stays in the first row and jumps to it). On this screen the daily work is making and shipping; checking a transfer belongs to All orders and Today. Unpaid orders stay out of making and shipping, as the server already does. Nothing is removed: «راجع الدفع» is still there for those allowed. | owner's decision on payment; question 2 |
| The page's own toast, packing list and small forms get the shell's look (rounded, 44 px buttons, the Undo as a real button). | A6, A8 |
| Phones: no sideways scroll; every control 44 px or taller (measured on the queue, the job card and the packing list: none under 44); buttons side by side, four buttons as two by two. | A8 |

Nothing of the real screen is hidden except the inline details panel (the card replaces it) and the big cards'
bodies (their parts are in the card).

### Still missing or different from the approved pictures (for the main chat's work in progress, issue 42)

1. A finished one-item order's tag in "gather and ship" reads «قطعة واحدة: تتشحن أول ما تخلص» although it is finished
   (`gatherCard` uses `gather.single`); the approved picture says «قطعة واحدة: جاهز» / "One item: ready".
2. A row at a printing house keeps the pill «في الانتظار» and the button «إرسال للمطبعة» next to «استلمته من المطبعة»;
   the approved row shows «عند المطبعة» in place of the status and no send button. The same for "back: to check".
3. "Out for 2 days" is grey text after the house's name; approved: a blue tag. The date it was sent is a separate
   green line under the row; approved: one line «مطبعة النور، اتبعت ٢٦ نوفمبر».
4. The order tag writes «طلب ١٠١٤: ١ من ٢ خلصوا، رف ٢»; approved «طلب POD-1014 · …». (The real one avoids «·» beside
   Arabic digits, which is right; the bare number is fine. Noted, not a fault.)
5. The order card puts the customer on a second line and "waiting for one item since…" at the bottom; approved: in
   the heading. An amber card's waiting item shows no house name or date.
6. The packing list is a dialog (approved: opens inside the card). Fine as it is; its heading has no «·» count line.
7. «سجّل الشحن» jumps to All orders with the order's box open. Inside the shell it should open the shell's order
   panel on its shipping boxes (the orders module), so shipping stays on this screen.
8. «اعرض الطلب» is missing on jobs being made (the big card has no such link), so the job card has it only for
   waiting jobs.
9. The express line above the waiting list is styled as a pill (one long yellow lozenge); my CSS makes it the
   list's first line. A look point only.
10. Late jobs have a count at the top but no mark on the row.

## 2. Review (tab `review`)

| What changed | Answers |
|---|---|
| The list is in two parts with their own headings: «مستنية مراجعتك (٢)» first, «مستنية العميل (١)» after it. The intro card is gone; its one useful sentence is the first heading's small line. | A5 |
| Computer: kept as it is (proof beside checks, decision, history), in the shell's card look. One move: the **decision sits right under the automatic check's verdict**, the history after it. | "works well", A10 idea |
| Phone: an open item fills the screen like the shell's order panel. Order: header (number, state, «اقفل») → the verdict («فحص ملف الطباعة · فيه مشاكل») → the proof → the note box → history → corrected file → proof link. **«وافق على الطباعة» and «اطلب تعديلات» are fixed at the bottom** the whole time the item is open. | A10 |
| Phone rows are compact (the «افتح» button in the corner, the whole row opens it): 3 items fit in 984 px. | A9-style length |
| The real buttons do the work: pressing «اطلب تعديلات» with no note still refuses with «اكتب العميل محتاج يعدّل إيه.» and puts the cursor in the note (picture `review-after-changes`). | safety check kept |

Measured on the phone (360 × 740), first design waiting for the shop: before, the verdict 271 px and «وافق على
الطباعة» 587 px below the item's top, the item itself under the intro card and another item; after, the verdict
139 px from the top of the screen and both actions on screen at all times (the open item is 1,945 px long).

## 3. DTF film (tab `film`)

| What changed | Answers |
|---|---|
| One toolbar: a short line of what the screen is for and the one main action «إنشاء ملف الفيلم PDF» (full width on a phone, above the list). The long explanation is folded («الفيلم بيتعمل إزاي؟», today's text unchanged). | first screen = the list and the action |
| Rows are `.na-list` rows with a 44 px tick; the heading counts «٣ من ٣ مختارة» with «اختار الكل» / «شيل الاختيار». Express first, with its mark. | A8 |
| After building: a green line «✓ الفيلم F1: بطول ٦٣ سم. تم التحميل.» above the list and «على الفيلم F1» on the rows (today's texts). | A6 |
| Empty state in Egyptian Arabic: «مفيش قطع DTF مستنية» (was «لا توجد طلبات DTF في الانتظار» in the review; the code says «مفيش طلبات DTF مستنية» now). | A17 |

## 4. Printing houses (tab `houses`)

| What changed | Answers |
|---|---|
| The add form is behind the main action «+ إضافة مطبعة»; the houses are the first thing on the screen, as rows with what each prints («بتطبع ١١ منتج»). | A12 |
| **«مين يطبع كل منتج» is by group**: one row and one dropdown per product group (11 groups in place of 119 dropdowns). «استثناءات» opens the group's products; each says «زي المجموعة: مطبعة النور» until it is changed, and a changed one is marked (amber box, and the group row says «استثناءين»). Every change answers with a toast and «تراجع». | A12 |
| Delete asks in the shell's dialog, naming the house and how many products lose it. | A7-style, no browser box |
| The "email is not set up" line says what to do in plain words; the setting names are a small second line (Management only). Operations reads «الإدارة تقدر تظبطه.» (the only difference between the two roles in this module). | A19 |

Page length: 3,688 → 1,597 px on a computer, 9,480 → 2,600 px on a phone (same data in both).

---

## The daily jobs, counted

Clicks = presses on a control; boxes = fields typed. "Before" is today's real screen on the same copy and the same
data (measured; the lab's two sign-in bars add about 120 px on a computer and 200 px on a phone to "before").

| Job | Before (today) | After |
|---|---|---|
| Where the first «خلص» button is when the screen opens | computer 995 px, phone 1,906 px | computer 299 px, phone 340 px |
| Where the first «ابدأ» button is | computer 1,847 px, phone 3,699 px | computer 587 px, phone 883 px |
| Where «تجميع وشحن الطلبات» starts | computer 2,181 px, phone 4,324 px | computer 1,008 px, phone 1,740 px |
| The whole screen (2 being made, 4 waiting, 3 orders gathering) | computer 2,988 px, phone 5,273 px | computer 1,621 px, phone 2,852 px |
| One-item order: open the files, start, done | 3 clicks; after "start" the job jumps into a big card higher up | 3 clicks, all in the card: «ابدأ» turns into «خلص» in the same place |
| See the design large on a phone | tap the thumbnail; tap anywhere to close; one size | tap any thumbnail or the card's picture; ✕ to close; tap again for double size |
| Ship a complete order | 1 click, then a second screen (All orders) | the same today (see item 7 above) |
| Review: open and approve | 3 clicks; on a phone the approve button is 587 px below the item's top | 3 clicks; on a phone the two actions never leave the screen |
| Review: ask for changes with a note | 3 clicks, 1 box | 3 clicks, 1 box (the note is asked for the same way) |
| DTF film: build a film of everything waiting | 1 click | 1 click |
| Printing houses: say who prints all 119 products | 119 dropdowns = 238 clicks | 11 dropdowns = 22 clicks, plus 3 clicks for each exception |

---

## New or changed wording

Production now uses the page's own words everywhere (no new texts for rows, tags, toasts, order cards, packing
list). Only the job card adds five:

### Production (the job card and the large picture)

| Arabic | English | Note |
|---|---|---|
| المواصفات | What to make | heading over the facts |
| العميل والعنوان | Customer and address | fold (the page's own address, phone and email lines inside) |
| كبّر · كبّر الصورة | Enlarge · Open the picture large | on the picture |
| دوس على الصورة عشان تكبّرها أكتر · دوس تاني عشان ترجع | Tap the picture to make it bigger · Tap again to fit | under the large picture |
| إغلاق | Close | the card's ✕ (today's word) |

Wording on the real screen I would change (not changed in the pictures, they show the page's words):
«الطلبات الجديدة ستظهر هنا تلقائيًا.» (formal, A17) → «الطلبات الجديدة هتظهر هنا لوحدها.»; English status "Queued" next
to the count "Waiting" (one word for one state); and item 1 of the list above.

### Review

| Arabic | English | Note |
|---|---|---|
| مستنية مراجعتك ({٢}) | Waiting for your review ({2}) | heading |
| الأقدم الأول. مفيش حاجة هنا بتتطبع قبل ما توافق عليها. | Oldest first. Nothing here prints before you approve it. | its small line (replaces the intro card) |
| مستنية العميل ({١}) | Waiting for the customer ({1}) | heading |
| مفيش حاجة مطلوبة منك غير لو العميل اتأخر. | Nothing for you to do unless the customer is slow. | its small line |
| مفيش حاجة مستنية مراجعتك — التصميمات اللي محتاجة قرارك هتظهر هنا. | Nothing is waiting for your review — Designs that need your decision show here. | when only the second part has items |
| اطلب تعديلات | Ask for changes | the button's short form on phones (full: «اطلب تعديلات من العميل») |

### DTF film

| Arabic | English | Note |
|---|---|---|
| اختار قطع DTF اللي هتتطبع مع بعض، وإحنا نرصّها على فيلم عرضه 56 سم. | Choose the DTF items to print together; they are nested on 56 cm film. | lead line (the width is the shop's setting) |
| قطع DTF المستنية | DTF items waiting | heading |
| {٣} من {٣} مختارة · اختار الكل · شيل الاختيار | {3} of {3} chosen · Choose all · Choose none | |
| الفيلم بيتعمل إزاي؟ | How the film is made | fold with today's long text |
| مفيش قطع DTF مستنية — أي قطعة طريقة طباعتها DTF بتظهر هنا لوحدها. | No DTF items are waiting — Any item printed by DTF shows here by itself. | empty |

### Printing houses

| Arabic | English | Note |
|---|---|---|
| المطابع اللي بنبعتلها شغل، ومين يطبع كل مجموعة منتجات. | The printing houses we send work to, and who prints each group of products. | lead line |
| إضافة مطبعة | Add a printing house | main action (today's form title) |
| الإرسال: {واتساب} · بتطبع {١١ منتج} · مفيش منتجات عليها | Sent by {WhatsApp} · Prints {11 products} · No products yet | tags on a house |
| ملاحظات — الفريق بس اللي بيشوفها | Notes — Only the team sees these | was «ملاحظات (تظهر لك فقط)» |
| اكتب اسم المطبعة الأول. | Write the printing house's name first. | refusal line |
| {٤١} من {١١٩} منتج ليهم مطبعة | {41} of {119} products have a printing house | beside «مين يطبع كل منتج» |
| اختار مطبعة لكل مجموعة مرة واحدة. لو منتج بيتطبع في مكان تاني، افتح «استثناءات» وغيّره لوحده. المطبعة بتتختار لوحدها لما تبعت شغل، وتقدر تغيّرها وقت الإرسال. | Choose a printing house once per group. If one product is printed elsewhere, open "Exceptions" and change it alone. The house is picked by itself when you send a job, and you can still change it then. | replaces today's help |
| المجموعة · مين يطبعها | Group · Who prints it | column heads |
| استثناءات · استثناء واحد · استثناءين · {٣} استثناءات | Exceptions · 1 exception · 2 exceptions · {3} exceptions | button and tag |
| {١٣ منتج} · لسه من غير مطبعة | {13 products} · no printing house yet | group's small line |
| كل منتجات «{ملابس}» عند {مطبعة النور}، إلا اللي تغيّره هنا. | Every product in "{Apparel}" goes to {Al Nour}, except what you change here. | top of the opened group |
| المجموعة لسه من غير مطبعة. تقدر تحدد مطبعة لمنتج لوحده هنا. | This group has no printing house yet. You can set one for a single product here. | same, group not set |
| زي المجموعة: {مطبعة النور} / زي المجموعة: غير محدد | Same as the group: {Al Nour} / Same as the group: not set | a product's first choice |
| «{إكسسوارات}»: {٥ منتجات} بقوا عند {مطبعة النور}. {استثناء واحد زي ما هو.} | "{Accessories}": {5 products} now go to {Al Nour}. {1 exception stays as before.} | toast |
| «{…}» بقت من غير مطبعة. | "{…}" has no printing house now. | toast |
| {كاب}: {ورشة تطريز الأمل} (استثناء). · {كاب}: من غير مطبعة (استثناء). · {كاب} رجع زي مجموعته. | {Cap}: {…} (an exception). · {Cap}: no printing house (an exception). · {Cap} follows its group again. | toasts |
| حذف {مطبعة النور}؟ — {١٦ منتج} مربوطين بيها هيبقوا من غير مطبعة، وهتحتاج تختار لهم مطبعة تانية. الحذف مالوش رجوع. | Delete {Al Nour}? — {16 products} set to it will have no printing house, and will need another one. This cannot be undone. | dialog (today a browser box) |
| احذف المطبعة · {…} اتحذفت. · {…}: اتحفظت. | Delete the printing house · {…} was deleted. · {…}: saved. | |
| الإرسال بالإيميل لسه مش متظبط، فالشغل بيتبعت بواتساب بس دلوقتي. عشان يشتغل: اطلب من اللي ظبط الاستضافة يشغّل خدمة الإيميل. — للي هيظبطها: الإعدادات BREVO_API_KEY و MAIL_FROM في Hostinger. | Email sending is not set up yet, so jobs go by WhatsApp only for now. To turn it on, ask whoever set up the hosting to switch on the email service. — For that person: the settings BREVO_API_KEY and MAIL_FROM in Hostinger. | Management; Operations: «…الإدارة تقدر تظبطه.» / "Management can set it up." |
| مفيش مطابع لسه — ضيف أول مطبعة من زرار «إضافة مطبعة». | No printing houses yet — Add the first one with "Add a printing house". | empty |

---

## Pretend (what in the pictures is not the seeded data)

**Production: nothing is pretend any more.** The rows, tags, shelves, toasts, order cards and packing list are the
real screen's. What I added to the throwaway copy, with the same requests the page's own buttons send (start, done,
send to a printing house, "it came back"; in `draw.js`, `seedQueue`):
- POD-1007 item 2: started and finished again, so the order gets its shelf (1) under the new code.
- POD-1014: item 1 finished (shelf 2), item 2 started.
- POD-1010: item 2 finished (shelf 3), item 1 sent to «مطبعة النور» by WhatsApp.
- POD-1015: sent to «مطبعة النور», then "it came back" (waits for its check).
- A team member «أحمد» with the Operations role (username `ahmed`), for the two Operations pictures: they are taken
  after signing out and in again as him.
- `queue-*-pay.*` only: the copy runs with the launch switch on (payment in advance), a wallet number saved
  (01000000000) and one new order POD-1016 (ندى فؤاد, a mug, EGP 325, by transfer, not paid) placed through the
  shop's own API. `draw.js` turns the switch on by wrapping the shop's `createApp` before `lib.js` loads it; no file
  of the shell, the lab or the shop is changed.
- In every other picture the copy runs as seeded, with cash on delivery (the lab's setting). The real details panel
  shows the payment line there; my job card leaves it out (question 5).
- Presses in the pictures are real: "done" on POD-1014 (the toast and the second green card are the server's answer),
  the packing list, the send form, the large picture.

**Review**: nothing pretend. Real screen, real buttons, real data (the seeded print files are flat blue).

**DTF film**: real, on the throwaway copy: the three T-shirts were switched to DTF through the shop's API (the seed
has no DTF item), in "before" and "after" alike; the film (F1, 63 cm) was really built by the page's own button.
`film-after-empty` is the seed as it is.

**Printing houses**: real data added to the throwaway copy through the API, the same in "before" and "after": a
third house «ورشة تطريز الأمل» (name, number and note invented) and 41 product choices (clothes → مطبعة النور,
except cap and denim jacket → ورشة تطريز الأمل; home → Delta Sublimation). The group's own choice is worked out in
the mock-up from what most of its products have. Changes made on the screen (group dropdown, exceptions, add,
edit, delete) touch the page's copy only; "16 products" in the delete picture includes 5 set a moment earlier.

---

## What the real build needs

**Production** (the server and the data are done; what is left is the page):
- `admin.js`: `card()` drawn as a row (as `row()` does) with the details in a panel; the panel itself (one function
  that places today's `spec()`, `printFiles()`, `previewFile()`, `sendPanel()`, `backPanel()` in the shell's order
  panel and keeps it open across refreshes); the large picture (close button, second size, the order cards'
  thumbnails); the ten points under "still missing or different".
- `admin.html`: the order of the queue's blocks (waiting for payment last, the review line under the waiting list).
- CSS only: everything else on this screen (chips, lists, tags, order cards in two columns, the toast and dialogs).
- No server work.

**Review**: almost all CSS (`review.css`, phone rules for the open item and the fixed actions; the decision above
the history). `admin.js`: `renderReview` draws the two headings and sorts the two parts (the mock-up does it with
`order`, which leaves the keyboard order as today); one new text for the short button.

**DTF film**: `admin.html` and the row markup in `renderFilm` (`admin.js`); "choose all / none" and the count are
new, small. No server work.

**Printing houses**: server: a printing house per group, with products overriding it (resolution: the product's
own choice, else its group's, else none; a new product follows its group) and one route to save a group's choice.
`admin.js`: `renderHouses`, the form behind the button, the delete dialog (today still the browser's own box, line
898). `admin.html`: the tab's markup.

### Parts added in `mod.css` (all named `na-…`)

`.na-jrow` (a job being made, as a row), `.na-job` with `.na-job-h`, `.na-job-sub`, `.na-job-top`, `.na-shot`,
`.na-job-files`, `.na-job-send` (the job card, inside the shell's `.na-order` panel with its `.na-card`, `.na-fold`
and `.na-actions`), `.na-zoom` (picture opened large), `.na-mod` (a rebuilt screen's wrapper), `.na-sec` (heading
with its count, then a list), `.na-lead`, `.na-txt` / `.na-l1` (a row's lines), `.na-scrim.top` (scrim under a
dialog), `.na-picks` / `.na-pick`, `.na-row.na-tick` (film row), `.na-count`, `.na-linkish`, `.na-row.na-plain`,
`.na-sel`, `.na-map-head`, `.na-map-in`, `.na-map-p` (who prints each group), `.na-form-card` / `.na-form-acts`.
On Production the shell's parts are applied to the page's own classes (`.queue-row`, `.stat`, `.gather-card`,
`.notice`, `#toast-root`, `dialog.pack-list`) under `body.na #tab-queue`, not by renaming them.

### For the shell (found while building; my `mod.css` works around each, say if you take them over)

1. **Phones: today's CSS keeps `.page-head` stuck to the top** (`styles.css`, `z-index: 30`), so on any scrolled
   phone screen the page title slides over the shell's top bar, in a lighter band. `mod.css` sets it
   `position: static; background: transparent` under 1000 px (a rule that touches every tab while my CSS is loaded).
2. **The page's own toast (`#toast-root`)** is centred with `left: 50%`, so on a phone a long line wraps in half the
   screen's width, and it sits under the shell's bottom bar. `mod.css` gives it the full width, the shell's toast
   look and `bottom: 88px` on phones (every tab, while my CSS is loaded).
3. The page's own dialogs (`dialog.ask-form`, `dialog.pack-list`) get the shell's dialog look in `mod.css`.
4. `.na-chips` inside `.na-toolbar` needs `min-width: 0` on phones, or the chip row widens the page.
5. `details.na-fold > summary` shows no arrow (it is `display: flex`); my folds add ▾ / ▴.
6. `.na-order`: with the panel's 24 px bottom padding, content shows in a strip under the sticky `.na-actions`;
   `.na-job` sets the padding to 0.
7. `mod.js` wraps `window.__naGo` and listens for menu presses to redraw its screen; presses on Production that lead
   to another screen (ship, "show the order", "check the payment", "open in Review") move the shell's menu with them.

---

## Open questions for the owner

1. «بيتعمل دلوقتي» as short rows with the details in a side card, instead of today's big cards that show everything
   at once. OK? (On the print floor some like the big card always open: say if you want it as a choice.)
2. «مستني الدفع» at the end of the Production screen, with its count at the top. OK, or should it leave this screen
   and live only in All orders and Today?
3. The page's title here is «قائمة الشغل» and the menu says «الإنتاج». One name for both?
4. «سجّل الشحن» from this screen: open the order's panel in place (courier and tracking number) instead of jumping
   to All orders?
5. The job card does not show the payment line (every order in production is paid at launch) and folds the
   customer's address (it is on the packing list and in the order). OK?
6. Review on a phone: «وافق على الطباعة» is one tap at the bottom. When the automatic check says «فيه مشاكل»,
   should it ask "approve anyway?" first? (Not drawn.)
7. Printing houses by group with single exceptions: is this the way you want it? New products would follow their group.

## Defects I know are in the pictures

- A row with four buttons (back from the printing house: details, send, checked, problem) squeezes its text on a
  computer, most in English (`queue-after.desk.en`, row POD-1015).
- The facts in the job card are all semi-bold, as on today's screen; the long "how to print it" sentence reads heavy.
- Scrolled pictures (`queue-after-printed.desk`, `queue-after-packing.desk`, `queue-after-pay.desk`,
  `houses-after-group.desk`, `houses-after-exceptions.*`) start mid-page: the first thing under the top bar belongs
  to the list above.
- `queue-after-ready.m360`: the count's jump lands with the heading under the top edge (the page's own scroll).
- The large-picture hint says «دوس» ("tap") on a computer too.
- English pictures show the seeded Arabic names of customers and printing houses.
- Review: the open item's header on a phone keeps today's «اقفل ▴» button as its close; the purple line says
  «إبداع لازم يراجع…» (today's text).
- The phone keyboard was not tested: whether the fixed actions stay above it depends on the phone's browser.
- Not drawn: an empty Production screen (it needs every order shipped; the page's own empty texts are restyled),
  all shelves taken, a cancelled order holding a shelf, name lists / books / embroidery in the job card (the seed
  has mugs and T-shirts only).

## Pictures (`out/`)

- Production, before (today's real screen): `queue-before.{desk,m360}.ar`, `queue-before-open.{desk,m360}.ar`
  (details open on a waiting row), `queue-before-pay.desk.ar` (launch switch on).
- Production, after: `queue-after.{desk,m360}.ar`, `queue-after.desk.en`, `queue-after-fold.m360.ar` (first screen),
  `queue-after-open.{desk,m360}.ar`, `queue-after-open.desk.en`, `queue-after-open-full.m360.ar` (the whole job
  card), `queue-after-open-making.desk.ar` (a job being made), `queue-after-zoom.{desk,m360}.ar`,
  `queue-after-printed.{desk,m360}.ar` (the real toast and Undo), `queue-after-packing.{desk,m360}.ar`,
  `queue-after-send.desk.ar` (send to a printing house, inside the card), `queue-after-ready.m360.ar` (the count's
  jump), `queue-after-operations.desk.ar` and `queue-after-open-operations.desk.ar` (a real Operations login),
  `queue-after-pay-top.desk.ar`, `queue-after-pay.{desk,m360}.ar` (launch switch on).
- Review: `review-before.{desk,m360}.ar`, `review-before-open.{desk,m360}.ar`; `review-after.{desk,m360}.ar`,
  `review-after-open.{desk,m360}.ar`, `review-after-open.desk.en`, `review-after-open-full.m360.ar` (the whole open
  item), `review-after-changes.m360.ar` (ask for changes with no note).
- DTF film: `film-before.{desk,m360}.ar`; `film-after.{desk,m360}.ar`, `film-after.desk.en`,
  `film-after-built.desk.ar`, `film-after-empty.desk.ar`.
- Printing houses: `houses-before.{desk,m360}.ar`; `houses-after.{desk,m360}.ar`, `houses-after.desk.en`,
  `houses-after-exceptions.{desk,m360}.ar`, `houses-after-group.desk.ar` (toast after a group choice),
  `houses-after-add.desk.ar`, `houses-after-delete.desk.ar`.
