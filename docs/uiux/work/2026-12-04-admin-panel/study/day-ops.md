# A working day of Operations, and of Catalogue, job by job (audit DO)

Task 2026-12-04-admin-panel. UX designer, 4 Dec 2026, afternoon (Cairo). Code: branch `uiux/design-work` at
`e2bb6e9` (today's live dashboard `13c7d58` merged in, plus this account's study files). Data: my own copy of the final
golden data (`/tmp/claude-0/s/648517087483/scratchpad/admin/day-ops/data`, fresh copy before each run that wrote),
server on port 4431, stopped at the end. Signed in as أحمد (`ahmed`, Operations) and كريم (`karim`, Catalogue); for the
hand-offs also حسن (`hassan`, storekeeper) and سارة (`sara`, Finance).

How: one Playwright script per role (`day.js`) that walks each job with real taps (`locator.tap()` at 360 × 780,
`click()` at 1366 × 800), logs every tap, every typed field, the screen and panel after each tap, and the scroll the
person needs (the distance between where a button was and where it had to be brought into view). Two smaller scripts
(`checks.js`, `check2.js`, `check3.js`) test a second way everything that looked broken. Scripts and logs:
`/tmp/claude-0/s/648517087483/scratchpad/admin/day-ops/` (`day-ahmed-360.jsonl`, `day-ahmed-1366.jsonl`,
`day-karim-360.jsonl`, `day-karim-1366.jsonl`, `checks.jsonl`). Pictures: `shots/day-ops/` (WebP, scale 1, under
150 KB; the numbers restart with each run, so the name after the number is what counts; files named `…-ERR…` are from
script runs that failed on my own selectors and are not evidence).

Arabic, right to left, throughout. "px of scroll" is CSS pixels; one phone screen is 780 px (about 716 px above the
bottom bar). Approved things are taken from `study/decisions-digest.md`; what went live this morning is studied as built.

The atlas (`atlas/`, `study/atlas.md`) did not exist yet when I worked, so I measured myself.

---

## 1. The day of each role

### Operations («التشغيل»), one person, mostly on a phone

What Operations may do (`src/roles.js:91`): see orders (no amounts), review designs, production, files, printers and
workshops (see and edit), customers (see), rights requests, see stock quantities, count, report waste. Not: payments,
cancels and refunds without Management, sending a DTF film (below), handing blanks over (unless Management ticks it).

Menu (seen): «اليوم»; «الطلبات»: «الإنتاج», «عند المطابع والورش» (badge ٤), «المراجعة» (٢), «كل الطلبات», «مشاكل
العملاء» (١), «حسابات العملاء», «الإحصائيات»; «أدوات الإنتاج»: «فيلم DTF», «المطابع والورش», «المخزن»; «الإدارة
والإعدادات»: «طلباتي للموافقة» (١), «سجل النشاط», «طلبات الحقوق» (١). Phone bar: «اليوم», «الإنتاج», «المراجعة ٢»,
«الطلبات», «المزيد» (`02-ahmed-more.m360.ar.webp`; `public/js/admin.js:443`).

| # | Job | Trigger: how they learn it is needed | How often |
|---|---|---|---|
| O1 | Look at «اليوم»: what needs me now | Signing in, morning; coming back between jobs | Several times a day |
| O2 | Review a design and approve it (or ask for changes) | Card «تصميمات مستنية مراجعتك» and the bar badge; a customer's new version goes as WhatsApp to Management's number only (`notify.js:481`, process-order §4 #4) | Daily, a few |
| O3 | Send a paid job to a printer or workshop (pick the house, agree the day by phone, send the files on WhatsApp or email, the blanks slip) | Card «مستني يتبعت» (counts paid jobs only) | Daily, the biggest job: every piece of every order |
| O4 | Put DTF pieces on one film and send it | Shortcut «جهّز فيلم DTF» on «اليوم»; pieces waiting in «فيلم DTF» | A few times a week |
| O5 | Chase a late job (ask the house, agree a new day) | Card «متأخرة عند المطابع والورش», badge on «عند المطابع والورش»; card «معادها بعد معاد العميل» | Daily |
| O6 | Record what the house said (they took it, working on it, ready) | A WhatsApp or phone call from the house; the board's «ما أكدوش» count. Nothing in the dashboard tells him the house answered | Several a day |
| O7 | Look at a sample photo and say it is fine | Card «عينات وصلت» (the photo arrives on WhatsApp first and is added by us, process-order E9) | Weekly, for jobs marked "sample first" |
| O8 | Take a piece back from a house and check it: fine | The house or a driver at the door; card «رجعت ومستنية الفحص» | Daily, many |
| O9 | The check finds a problem: make it again, on whose account | At the check | Weekly |
| O10 | Pack and ship a complete order (packing list, courier, tracking number) | Card «طلبات جاهزة للشحن» | Daily |
| O11 | Mark an order delivered | Nothing: the courier's site, the customer; the order turns «متأخرة» after its expected day (process-order step 17) | Daily |
| O12 | Answer a customer's problem | Card «مشاكل من العملاء», the menu badge; WhatsApp to Management's number | A few a week |
| O13 | A customer calls about an order in the middle of another job | Phone call | Several a day |
| Weekly / rare | Count stock («جرد»), set up a printer or workshop and who makes which product («المطابع والورش»), answer a rights request («طلبات الحقوق»), ask Management to cancel an order («طلباتي للموافقة») | The «المخزن» home, a new house, a message, a customer | Weekly or rarer |

### Catalogue («المنتجات والتصميمات»), mostly on a computer, sometimes a phone

What Catalogue may do (`src/roles.js:93`): products and ready designs (see, change, uploads). Every change waits for
Management in «الموافقات»; selling prices are locked. Menu: «اليوم»; «الكتالوج»: «المنتجات», «تصميمات جاهزة»;
«الإدارة والإعدادات»: «طلباتي للموافقة», «سجل النشاط». Phone bar: «اليوم», «المنتجات», «التصميمات», «المزيد», and
«المزيد» holds only the last two (`02-karim-more.m360.ar.webp`).

| # | Job | Trigger | How often |
|---|---|---|---|
| C1 | Look at «اليوم»: my changes waiting, products with no photo, paused designs | Signing in | Daily |
| C2 | Add a new product (start from a similar one) | Management's plan; a new product line | Weekly or rarer |
| C3 | Pause a product for a season or a stock problem (waits for Management) | Season, a blank running out, Management | Weekly |
| C4 | Add one ready design made in the shop's editor | A design idea, an occasion | Several a week |
| C5 | Upload many designs at once (ZIP) | A batch from the designer | Weekly |
| C6 | Bring paused designs back, or remove them | Card «تصميمات موقوفة مؤقتًا» (٥٧) | Seasonal |
| C7 | See Management's answer to a change, and redo a refused one | «آخر تعديلاتك» on «اليوم» says «اترفض»; the toast after a change has «طلباتي» | After each change |

---

## 2. The jobs table (walked at 360 × 780, Arabic)

Taps = taps on the screen inside the dashboard (a select or a radio counts as one). Screens = dashboard screens plus
panels. Switches = moves between menu screens, plus moves out of the dashboard (WhatsApp, a new tab, the shop's
editor). Scroll is measured by the script.

| Job | Role | Trigger | Path | Taps | Screens | Fields typed | Switches | Must remember | The hard spot |
|---|---|---|---|---|---|---|---|---|---|
| O1 Morning look | Ops | sign-in | «اليوم» | 0 | 1 | 0 | 0 | which cards are really his | 13 cards under «محتاج منك دلوقتي», page 2,301 px (3 screens); the folded «الأرقام» line says «١٤ مستني يتبعت» right above the card «٩ مستني يتبعت» (DO-06); 3 of the 13 cards are stock warnings he cannot act on (DO-15) |
| O2 Approve a design | Ops | card «تصميمات مستنية مراجعتك» | «اليوم» → card → «المراجعة» → «افتح ▾» → «✓ وافق على الطباعة» | 3 | 2 | 0 (note optional) | 1 | — | Only a toast after approving, no way on to send it (DO-20) |
| O3 Send one job | Ops | card «مستني يتبعت» | «اليوم» → card → «الإنتاج» → «📤 إرسال للمطبعة/الورشة» on the row → panel (form «لمين؟» starts ~800 px down) → the house → panel jumps back to the top → scroll down → «هتبقى جاهزة يوم» date → scroll → «إرسال مع إيصال الخامة السادة (قطعة واحدة)» → WhatsApp opens → press send there → back | 4 (+1 in WhatsApp) | 3 (+WhatsApp) | 1 | 2 (WhatsApp out and back) | the day agreed with the house by phone | **4,772 px of scroll** for one job (6 screens); the foot's main button closes the form (DO-03, DO-04) |
| O4 DTF film | Ops | shortcut «جهّز فيلم DTF» | «اليوم» → shortcut → «فيلم DTF» → day → «ابعت الفيلم للمطبعة» | 2 | 2 | 1 | 1 | — | Refused at the end: «الدور بتاعك مش فيه الحاجة دي. اسأل الإدارة.» (DO-02). The list holds a cancelled and an unpaid order's pieces, ticked (DO-01) |
| O5 Chase a late job | Ops | card «متأخرة عند المطابع والورش» | «اليوم» → card → «عند المطابع والورش» → «اسألهم» (WhatsApp, ready message) → … their answer by phone … → open the job → «غيّر المعاد» → day → «احفظ المعاد» | 5 | 3 (+WhatsApp) | 1 | 2 | what the house answered | The day dialog opens on the old, past day «11/30/2026» (DO-21) |
| O6 Record a step | Ops | the house's call or message | «اليوم» → a board card (no plain way in from «اليوم») → «عند المطابع والورش» → chip «مستني تأكيد» → open the job → «استلموا الشغلانة» | 4 | 3 | 0 | 1 | what the house said, until he records it | The board is not on the bar; from «اليوم» only a late or sample card opens it (DO-17) |
| O7 Look at a sample | Ops | card «عينات وصلت» | «اليوم» → card → board (not filtered) → scroll 2,697 px → «شوف العينة» → «العينة تمام» | 3 | 3 | 0 | 1 | — | The card does not filter the board; after any chip was used the counted job is not on screen at all (DO-05) |
| O8 Piece back, check fine | Ops | the house at the door; card «رجعت ومستنية الفحص» | board → chip «جاهزة للاستلام» → «استلمناها» → chip «رجعت ومستنية الفحص» → «سليمة ✓» | 5 (counting the card to reach the board) | 2 | 0 | 1 | the shelf (named once in the toast) | One by one: forty pieces = eighty taps (DO-12) |
| O9 Piece back, problem | Ops | at the check | «اليوم» → card «رجعت ومستنية الفحص» → «الإنتاج» at the TOP → scroll 5,589 px → «فيه مشكلة: يتعاد» → text + «على حساب مين؟» → «فيه مشكلة: يتعاد» | 3 | 2 | 1 | 1 | — | The card opens «الإنتاج» 7 screens above its group (DO-07); the same action is «فيها مشكلة» on the board (DO-08) |
| O10 Pack and ship | Ops | card «طلبات جاهزة للشحن» | «اليوم» → card → «الإنتاج», group «تجميع وشحن الطلبات» → «قائمة التعبئة» (a new browser tab) → back → «سجّل الشحن (شركة ورقم التتبع)» → order panel → company, tracking → «سجّل إنه اتشحن» | 4 | 3 (+a tab) | 2 | 2 | the tracking number from the courier; «لزقها لي» | Fine at 1366 (0 scroll); on a phone 400 px. The panel then says «الطلب مستني يتبعت» on the shipped order (DO-09) |
| O11 Mark delivered | Ops | none | bar «الطلبات» → chip «اتشحنت» (off screen, slide the chip row) → «افتح الطلب» → «سجّل إنه اتسلّم» | 4 | 2 | 0 | 1 | which parcels arrived (courier's site) | No list of "shipped, not yet marked delivered" (DO-19); the chip is 471 px off screen (DO-18) |
| O12 Answer a problem | Ops | card «مشاكل من العملاء» | «اليوم» → card → «مشاكل العملاء» → the report → reply → «ابعت الرد» | 3 | 3 | 1 | 1 | — | Works well |
| O13 A call during a send | Ops | phone | (mid-send) close the panel (house and day lost) → search box → phone number → first result → order panel in «كل الطلبات» → close → stays in «كل الطلبات» | 6 to answer, then 5 + 1 typed + ~1,500 px to resume | 4 | 1 (+1 again) | 2 (+1 to go back) | the half-done send: house, day | The search is under the panel; nothing brings him back (DO-11) |
| C1 Morning look | Cat | sign-in | «اليوم» | 0 | 1 | 0 | 0 | — | Short and clear (1,154 px); a refused change shows «اترفض» without the reason (DO-26) |
| C2 New product | Cat | a new line | shortcut «منتج جديد» → dialog «منتج جديد», «ابدأ من» a similar product → editor | 2+ | 3 | 1+ | 1 | — | Not walked past the chooser (the editor is CA's area) |
| C3 Pause a product | Cat | season, stock | bar «المنتجات» → scroll 897 px → «إيقاف مؤقت» on the row → reason «مش موسمه» → «إيقاف مؤقت» | 4 | 2 | 0 | 1 | — | Works well: the row then says «تعديلك مستني الإدارة» and the toast offers «طلباتي» |
| C4 Add one ready design | Cat | a design | (outside: the shop's editor → make it → «مشاركة» → copy the link) → «اليوم» shortcut «تصميم جاهز جديد» → paste the link → name Arabic, name English, section, product → «ضيف للموقع» | 2 (+ the editor) | 2 (+the shop) | 3 + 2 selects | 2 (shop and back) | the share link (copied) | Two places and a copy-paste for one design (DO-24); «ضيف للموقع» though it waits for Management (DO-25) |
| C6 Bring paused designs back | Cat | card «تصميمات موقوفة مؤقتًا» (٥٧) | «اليوم» → card (opens filtered) → «علّم على الكل» → «اظهرهم (٥٧)» → the one question | 3–4 | 2 | 0 | 1 | — | Works well |
| C7 Read Management's answer | Cat | «اترفض» on «اليوم» | «المزيد» → «طلباتي للموافقة» → chip «اتردّ عليها» | 3 | 3 | 0 | 1 | which change was refused | The reason is three taps from where he sees «اترفض» (DO-26) |

Not walked: C5 (ZIP upload: needs a real ZIP of designs; the CA audit covers it), the product editor past its chooser,
O-weekly jobs (count, set-up, rights). Pictures for each row: `01-O1-today.m360.ar.webp`, `02-O2-review-open`,
`03-O2-review-confirm`, `01-O3-after-house`, `02-O3-sent`, `06-O4-film`, `07-O4-film-sent`, `08-O5-housejobs`,
`09-O5-job-panel`, `10-O5-change-day`, `11-O6-steps`, `03-O7-sample`, `14-O8-received`, `15-O8-checked`,
`16-O9-problem-form`, `17-O10-gather`, `19-O10-ship-panel`, `20-O10-shipped`, `04-O11-orders`, `05-O11-delivered`,
`01-O12-problem`, `07-O13-panel-search`, `08-O13-results`, `09-O13-order`, `10-O13-back`; `01-C1-today`,
`02-C2-editor`, `02-C3-pause-dialog`, `03-C3-after`, `04-C4-design-form`, `09-C5-paused`, `10-C5-ticked`,
`11-C6-answered` (all `.m360.ar.webp`).

### At 1366 × 800 (each role's three most common jobs)

| Job | 360 | 1366 | What differs on a computer |
|---|---|---|---|
| O3 Send one job | 4 taps, 1 typed, 4,772 px scroll | 4 clicks, 1 typed, 2,773 px | The panel is a side panel over the list; the form still starts below the picture and files, and still jumps to the top after the house is picked (`02-O3-after-house.d1366.ar.webp`). The search box stays visible but is covered by the scrim (`10-O13-panel-search.d1366.ar.webp`) |
| O8 Piece back and check | 5 taps, 48 px | 5 clicks, 0 px | The board's groups fit; the same one-by-one buttons |
| O10 Pack and ship | 4 taps, 2 typed, 400 px | 4 clicks, 2 typed, 0 px | The order panel shows the shipping box without scrolling |
| O1 «اليوم» | 13 cards, 3 screens | 13 cards in 3 columns, one screen and a half (`01-O1-today.d1366.ar.webp`) | The «الأرقام» card is open on a computer, so the mismatch «١٤» vs «٩» sits in two different cards |
| C1 «اليوم» | 1,154 px | one screen | — |
| C6 Paused designs | 3 taps | 3 clicks (`03-C5-paused.d1366`, `04-C5-ticked.d1366`) | The bulk bar says «اظهرهم على الموقع (٥٧)», longer words than on the phone («اظهرهم (٥٧)») |
| C3 Pause a product | 4 taps | not walked (my script's phone-bar selector failed at 1366; the row's buttons are the same) | — |

On a computer the work is mostly the same number of clicks with far less scrolling. The step that stays costly on both
is the send panel (DO-03), and the interruption (DO-11), because the panel covers the search on both.

---

## 3. The busy day, and the interruptions

### Ten times the work (estimated from the measured rows; I did not seed thirty orders)

«الإنتاج» today: 23 job rows, 8,389 px at 360 (rows 170 to 334 px, most about 200). Group heads at 190
(«مستني يتبعت»), 2,366 («عند المطابع والورش»), 5,214 («رجعت ومستنية الفحص»), 5,721 («تجميع وشحن الطلبات») and
7,759 px («مستني الدفع») (`checks.jsonl` V3; `01-V3-queue-full.m360.ar.webp`). With ten times the rows the page is
about 80,000 px (100 phone screens). «عند المطابع والورش» today: 15 jobs, 5,641 px.

| Busy day | What it costs today | What gives way first |
|---|---|---|
| Thirty jobs to send | 30 × (4 taps + 1 date + ~4,800 px scroll + 1 WhatsApp trip) = 120 taps, 30 dates, 30 trips out of the dashboard, ~143,000 px of scroll (about 185 phone screens), on a computer ~83,000 px | No way to send several jobs to the same house together: one panel, one date, one WhatsApp message per piece (DO-12). The send panel's scrolling (DO-03). «الإنتاج» has filter chips but no search and no house filter of its own (DO-13) |
| Forty pieces back at once (say from four houses) | 40 × «استلمناها» + 40 × «سليمة ✓» = 80 taps, each redrawing the list; plus a chip tap each time the group changes | No "we took everything this house brought" and no tick-several-then-«سليمة ✓» (DO-12). Pieces of one film are received one by one (process-order E24) |
| Ten orders to ship | 10 × (4 taps + 2 typed); the packing list opens a new tab each time | Acceptable; the tracking number is typed by hand each time (nothing to paste from) |
| Ten late jobs | 10 × («اسألهم» + a call + «غيّر المعاد» + day) | Acceptable; grouped by house, so one call can cover a house's jobs. The day dialog always opens on the old day (DO-21) |
| Twenty orders to mark delivered | 20 × 4 taps, after finding each in «اتشحنت» | No list of "shipped more than N days ago, not marked delivered" (DO-19) |

### Interruptions

Walked (O13, both widths): Operations is in the middle of a send (house picked) when a customer calls about her order.

1. The header search is covered: at 360 the panel is full screen (`covered: pill queued`); at 1366 the scrim covers
   it (`07-O13-panel-search.m360`, `10-O13-panel-search.d1366`).
2. He closes the panel: the house and day he chose are lost.
3. Search by the phone number: three results in under 1.5 s (two orders, one customer), the right ones
   (`08-O13-results.m360.ar.webp`). This part is good.
4. The order opens in its panel, but on «كل الطلبات», not where he was (`09-O13-order.m360.ar.webp`). Closing it
   leaves him on «كل الطلبات» (`10-O13-back.m360.ar.webp`).
5. To get back: bar «الإنتاج», find the row again (about 1,500 px down), «📤 إرسال» again, the house again, scroll,
   the day again.

Answering the call: 6 taps, 1 typed. Getting back: about 5 taps, 1 typed, 1,500 px plus the send panel's scroll again.
Phone Back between dashboard screens is not built (it is card 13 e, in flight: digest §6), so I do not raise Back
itself; the loss of the half-done send and the landing on another screen are what I raise (DO-11).

The house's call (O6) is the other daily interruption: there is no fast way from «اليوم» to the board unless a late or
sample card is showing (DO-17).

---

## 4. The hand-offs

| From | To | How the second learns | What can fall between (seen) |
|---|---|---|---|
| Finance (payment recorded) | Operations | The card «مستني يتبعت» counts paid jobs only (`app.js:9780`) | The «الأرقام» line on the same screen counts unpaid ones too: «١٤ مستني يتبعت» vs «٩» (DO-06). Nothing says "just paid" |
| Operations (send, with the blanks slip) | Storekeeper | The «المخزن» home: «⏳ إيصال اتعمل مع الإرسال، مستني يتسلّم · سلّم» (`02-V8-hassan-warehouse.m360.ar.webp`) | The storekeeper's «اليوم» has no work cards at all, only «صندوقي» and «مرتبي» (`01-V8-hassan-today.m360.ar.webp`). Operations' row still says «جاهز للصرف» after the slip was made (`checks.jsonl` V8sent) (DO-16) |
| Operations (film built) | Management (sends the film) | Nothing. Operations is refused at the last button (`07-O4-film-sent.m360.ar.webp`) | A film Operations prepared waits for nobody (DO-02) |
| Operations (sends to a house with no price) | Finance | Finance's card «شغل من غير سعر» (٢) (`checks.jsonl` V9finance) | Works |
| The house (progress, ready, sample) | Operations | Nothing in the dashboard; WhatsApp or a call; then he records the step by hand | A job nobody moves stays «مستني تأكيدهم» (process-order §4 #7). The «ما أكدوش» count (٥) is the only trace |
| Operations (cancel request) | Management, then back | Management: «الموافقات». Operations: only «طلباتي للموافقة» inside «المزيد», with a badge there; no card on his «اليوم» (Finance and Catalogue have «تعديلاتك مستنية الإدارة»: `admin-today.js:116-118`) | He does not see the answer unless he opens «المزيد» (DO-14). The refund after a cancel is Finance's, and Finance is not told (process-order §4 #12) |
| Operations (shipped) | The customer, then back | Nothing comes back from the courier | Marking delivered rests on memory until the order turns «متأخرة» (DO-19) |
| Operations (rights request answered) | Management (pauses the design) | Management's own screens | Catalogue, who looks after the designs, is not on this path at all (no «طلبات الحقوق» in its menu): a paused design shows up in its «تصميمات موقوفة مؤقتًا» count with no word of why. Seen as menus only, not walked |
| Catalogue (a change) | Management, then back | Management: «الموافقات». Catalogue: the toast with «طلباتي», the row's «تعديلك مستني الإدارة», «اليوم» «آخر تعديلاتك» | A refusal's reason is in «المزيد» → «طلباتي للموافقة» → «اتردّ عليها» only (DO-26) |
| Customer's problem | Operations, then Finance or Management | The card «مشاكل من العملاء» for Operations, Finance and Management | Works for the reply; a refund asked from it waits for Management (process-order §4 #13, not walked) |

---

## 5. Findings

Ordered by severity, then by how often the job comes. "Pictures" are in `shots/day-ops/`.

| id | screen / part | kind | what (one line) | evidence | roles | severity | effort | changes what he approved? | proposal |
|---|---|---|---|---|---|---|---|---|---|
| DO-01 | «فيلم DTF», «قطع DTF المستنية» | fault | The film's list holds pieces of an order that cancelled itself for not paying (POD-1003) and of an unpaid order (POD-1025), all ticked by default («٥ من ٥ مختارة») | `10-ahmed-film.m360.ar.webp`; `GET /api/admin/dtf-items` lists POD-1003 (order `cancelled`, reason `notPaid`) and POD-1025 (payment `awaiting`); `src/app.js:12313-12329` (`dtfOpen` checks only `queued`/`printing`), unlike `app.js:9780` (`!x.unpaid`) | Ops, Mgmt | high | small | no | List only pieces of paid, live orders; an unpaid one as a grey line «مستني الدفع» that cannot be ticked; a cancelled one not at all. Breaks prepayment and "nothing made without an order" today |
| DO-02 | «اليوم» shortcut «جهّز فيلم DTF»; «فيلم DTF», «ابعت الفيلم للمطبعة» | fault | Operations is offered the film and its send button, fills it, and is refused at the end: «الدور بتاعك مش فيه الحاجة دي. اسأل الإدارة.»; nobody is told a film is waiting | `06-O4-film.m360.ar.webp`, `07-O4-film-sent.m360.ar.webp`; `admin-today.js:104`, `:116` (Ops' shortcut); `POST /api/admin/dtf-film/send` is not in `ROUTES` so it is Management's (`roles.js:4-5`, route `app.js:12180`); process-order §8 got the same 403 | Ops, Mgmt | high | small | no | Owner question 1. If yes: let Operations send, as every single job. If no: the button reads «ابعت للإدارة توافق» and the film waits in «الموافقات» with a count |
| DO-03 | Job panel, send form | shorten | The form «لمين؟» starts about 800 px below the panel's top; choosing the house redraws the panel back to the top (scroll 885 → 0 within 100 ms), so the day and the send button have to be found again: 4,772 px of scroll per job at 360, 2,773 at 1366 | `01-O3-after-house.m360.ar.webp`, `02-O3-after-house.d1366.ar.webp`; `check2.js`: `beforeHouse 885, after100ms 0`; panel 3,185 / 542 px (`day-ahmed-360.jsonl` O3) | Ops | high | medium | no | Opened from «📤 إرسال», open the panel at the form; keep the place when a choice redraws; the day and the send in the panel's fixed foot |
| DO-04 | Job panel, fixed foot «📤 إرسال للمطبعة/الورشة» | fault | The foot's main-coloured button does not send: it opens or closes the form; pressed while the form is open, it closes it | `01-X1-after-foot-send.m360.ar.webp`, `02-X1-after-foot-send.m360.ar.webp`; `check2.js`: `.send-panel` 1 → 0 after one tap, back after a second | Ops | high | small | no | The foot button is the real send («إرسال مع إيصال الخامة السادة»), greyed with the reason («اختار مطبعة أو ورشة الأول») until house and day are set |
| DO-05 | «اليوم» cards «عينات وصلت», «متأخرة عند المطابع والورش», «معادها بعد معاد العميل» | fault | The cards open «عند المطابع والورش» with whatever chip was pressed last; after «مستني تأكيد» the sample counted on the card is not on the screen | `02-V1-sample-tile-stale-filter.m360.ar.webp`; `checks.jsonl` V1 (`pressed: مستني تأكيد (٥)`, `sampleBtnVisible: false`), V1b; `admin-today.js:44`, `:47` (`go: { tab: 'housejobs' }`, no chip) | Ops, Mgmt | high | small | no | Each card opens the board on its own chip («متأخر», «العينة وصلت», …), as «طلبات جاهزة للشحن» already opens its group |
| DO-06 | «اليوم», «الأرقام» (folded line) and card «مستني يتبعت» | fault | Two numbers for «مستني يتبعت» on one screen: «١٤» in the line, «٩» on the card (the line counts unpaid pieces) | `01-O1-today.m360.ar.webp`; `src/stats.js:501` (no paid check) vs `src/app.js:9780` (`!x.unpaid`) | Ops, Mgmt | high | small | no | Count it one way everywhere (paid, as «الإنتاج»), or call the line's number what it is |
| DO-07 | «اليوم» card «رجعت ومستنية الفحص» | shorten | It opens «الإنتاج» at the top; its group starts at 5,214 px (seven screens down): 5,589 px of scroll to the first «فيه مشكلة» | `checks.jsonl` V3 (group heads); `day-ahmed-360.jsonl` O9; `admin-today.js:43` (`go: { tab: 'queue' }`) vs `:39` (`at: 'gather'`) | Ops, Mgmt | medium | small | no | Open «الإنتاج» at that group (or its chip), as the shipping card does; or open the board's «رجعت ومستنية الفحص» chip |
| DO-08 | «الإنتاج» group «عند المطابع والورش» and the board | standardize | The same steps live in two places with two rules and two wordings: in «الإنتاج» every job at a house has «استلمناها» (11, even unconfirmed or late ones), on the board only ready ones (2); «فيه مشكلة: يتعاد» vs «فيها مشكلة» | `03-ahmed-queue.m360.ar.webp`, `04-ahmed-housejobs.m360.ar.webp`; `checks.jsonl` V6; buttons `[data-house-back]` ×11, `[data-hj-act]` ×2 | Ops | medium | small | no | One rule (a main «استلمناها» only once ready; otherwise a quiet link) and one wording on both |
| DO-09 | Order panel, payment box | wording | «الطلب مستني يتبعت. ميعاد التوصيل بيتحسب من الدفع: …» shows on every paid order, also shipped and delivered ones | `03-V7-order-POD-1006.m360.ar.webp` (shipped), `05-O11-delivered.m360.ar.webp` (delivered); `admin.js:2713-2714`, `i18n.js:2358` | Ops, Fin, Mgmt | medium | small | no | «اتدفع. ميعاد التوصيل: …» with no stage in it (the stage is already the pill at the top) |
| DO-10 | Order panel, shipping box | disclose | An unpaid order with nothing made (POD-1028) shows «سجّل إنه اتشحن» in the main colour and «سجّل إنه اتسلّم»; the refusal comes after the tap | `04-V7-order-POD-1028.m360.ar.webp`, `03-X2-unpaid-ship-refused.m360.ar.webp` | Ops, Mgmt | medium | small | no | Show the shipping box only when every piece is done; before that one quiet line «يتشحن لما كل القطع تخلص» |
| DO-11 | Every panel; header search | other | During a send, the search is covered by the panel; closing it loses the house and day; a found order opens on «كل الطلبات» and leaves him there | `07-O13-panel-search.m360.ar.webp`, `10-O13-panel-search.d1366.ar.webp`, `10-O13-back.m360.ar.webp`; `day-ahmed-360.jsonl` O13 | Ops, all | medium | medium | no (card 13 e, Back, is in flight) | Keep a half-done send as it was when the panel closes; open a searched order over the current screen and close back to it |
| DO-12 | «الإنتاج» send; board receive and check | shorten | No way to act on several at once for the two biggest repeated jobs: 30 sends = 120 taps, 30 dates, 30 WhatsApp trips; 40 pieces back = 80 taps | Jobs table O3, O8; §3 | Ops | medium | large | no | Tick several jobs for one house → one panel, one day, one WhatsApp message; on the board, a house's «استلمنا كله» and tick-several-then «سليمة ✓» |
| DO-13 | «الإنتاج» | other | No search and no house filter of its own (the board has both); 23 rows are 8,389 px, a busy day ~80,000 | `01-V3-queue-full.m360.ar.webp`; `checks.jsonl` V3 | Ops | medium | small | no | The board's search line and a house filter in «الإنتاج» too |
| DO-14 | «اليوم» for Operations | state | No card for his own requests waiting for Management (Finance and Catalogue have «تعديلاتك مستنية الإدارة»); his cancel of POD-1025 shows only in «المزيد» → «طلباتي للموافقة» | `admin-today.js:116` (no `myPending`) vs `:117-118`; `13-ahmed-approvals.m360.ar.webp` | Ops | medium | small | no | Add «تعديلاتك مستنية الإدارة» to Operations' cards, as for Finance and Catalogue |
| DO-15 | «اليوم» for Operations, «محتاج منك دلوقتي» | move | 3 of the 13 cards are stock running low («خامات سادة» ٢, «مستلزمات إنتاج» ٤, «تغليف» ١), which Operations cannot buy or receive, and whose own line says orders go on | `01-O1-today.m360.ar.webp`; `admin-today.js:116`; `roles.js:91` (no `wh.receive`, `wh.items`) | Ops | medium | small | yes: the running-low cards on «اليوم» (#202 C17, 3 Dec) | For Operations put them in the folded «✓ كل ده تمام دلوقتي», or one quiet line; keep them as they are for Management and Finance |
| DO-16 | Job row after a send with the slip; storekeeper's «اليوم» | state | After the send made the hand-over slip, Operations' row still says «📦 على الرف ٢٤، محجوزين ليه ١ · جاهز للصرف»; the storekeeper sees the slip only on «المخزن»'s home, not on his «اليوم» | `checks.jsonl` V8sent; `01-V8-hassan-today.m360.ar.webp`, `02-V8-hassan-warehouse.m360.ar.webp` | Ops, Storekeeper | medium | small | no | The row says «في الإيصال: مستني حسن يسلّمها»; a «سلّم للمطابع والورش (N)» card on the storekeeper's «اليوم» (that screen is RM's) |
| DO-17 | Phone bar for Operations | move | «عند المطابع والورش», used all day (steps, receive, check, chase), is only in «المزيد»; from «اليوم» it opens only through a late or sample card | `02-ahmed-more.m360.ar.webp`; `admin.js:443`; jobs O5 to O8 | Ops | medium | small | yes: Operations' bar «اليوم، الإنتاج، المراجعة، كل الطلبات» (#67, 29 Nov) | Owner question 2: the board on the bar in place of «كل الطلبات» (search and «المزيد» still reach the orders) |
| DO-18 | «كل الطلبات», state chips at 360 | other | Ten chips in one sliding row; only «الكل» and «محتاجة مراجعة» are on screen, «اتشحنت» starts 471 px off it | `04-O11-orders.m360.ar.webp`; `day-ahmed-360.jsonl` O11 chips | Ops, all | low | small | no | Two rows of chips on a phone, or the working ones first |
| DO-19 | Delivering | state | Nothing lists "shipped, not marked delivered yet"; it rests on memory until the order turns «متأخرة» | jobs O11; process-order step 17 | Ops | medium | small | no | A chip or card «اتشحنت ومستنية تأكيد الاستلام» after the expected day minus one |
| DO-20 | «المراجعة», after «✓ وافق على الطباعة» | shorten | Only a toast «اتوافق عليه: دلوقتي مستني يتبعت لمطبعة أو ورشة.»; to send it he goes to «الإنتاج» and finds the row | `03-O2-review-confirm.m360.ar.webp` | Ops | low | small | no | The toast carries «ابعتها دلوقتي», opening that job's send |
| DO-21 | «عند المطابع والورش», «غيّر المعاد»; order panel dates | other | The new-day dialog opens on the old, past day; dates read «11/30/2026», «mm/dd/yyyy» in the Arabic screens | `10-O5-change-day.m360.ar.webp`, `03-X2-unpaid-ship-refused.m360.ar.webp` | Ops | low | small | no | Start the dialog on tomorrow; the chosen day written out in Arabic under the field |
| DO-22 | Send form, «الإرسال عبر» | state | Before a house is picked, «الإيميل (مفيش إيميل)» is already ticked and «واتساب (مفيش رقم)» shows "no number" | `03-ops-send-03-panel.m360.ar.webp`; `walk1.jsonl` fields | Ops | low | small | no | No way shown until a house is picked; then that house's own |
| DO-23 | Send form, «لمين؟» | shorten | When only one printer or workshop makes the product this way, it is still not picked («مفيش واحدة متعلّمة لوحدها … وإنت اللي بتختار») | `01-ops-send-04-house.m360.ar.webp`; `walk1.jsonl` | Ops | low | small | yes: "none ticked before you pick" (#143, 1 Dec) | Owner question 3: with one possible house, pick it |
| DO-24 | «تصميمات جاهزة», «تصميم جاهز جديد» | shorten | One design needs the shop's editor: make it, «مشاركة», copy the link, come back, paste, name it twice, section, product | `04-C4-design-form.m360.ar.webp` (its own hint says so); `day-karim-360.jsonl` C4 | Cat | medium | medium | no | A button «اعمله في المحرر» that opens the editor and comes back with the link filled in |
| DO-25 | «تصميمات جاهزة», the add button | wording | The button says «ضيف للموقع» («Add to the shop»), but the design waits for Management, as the screen's own line says | `04-C4-design-form.m360.ar.webp`; `i18n.js:285`; `roles.js:263` (`approve: true`) | Cat | low | small | no | «ابعت للإدارة» / "Send to Management", as in the product editor |
| DO-26 | Catalogue's «اليوم», «آخر تعديلاتك» | state | A refused change shows «اترفض» but not Management's reason; the reason is 3 taps away («المزيد» → «طلباتي للموافقة» → «اتردّ عليها») | `01-C1-today.m360.ar.webp`, `11-C6-answered.m360.ar.webp` | Cat (Ops, Fin too) | low | small | no | Under a refused line, Management's reply in one quiet line |
| DO-27 | Catalogue's phone bar | remove | «المزيد» holds only «طلباتي للموافقة» and «سجل النشاط»; five places would all fit on the bar | `02-karim-more.m360.ar.webp`; `admin.js:443` | Cat | low | small | yes: Catalogue's bar «اليوم، المنتجات، تصميمات جاهزة» (#67, 29 Nov) | Five tabs, no «المزيد» («تسجيل الخروج» and the language in the header's own menu) |
| DO-28 | Catalogue's phone bar | wording | The bar says «التصميمات», the menu and title «تصميمات جاهزة» | `explore-karim-360-ar.jsonl` (bar vs menu); checklist 5 | Cat | low | small | no | One name; if «تصميمات جاهزة» is too long for the bar, the menu and title follow the bar's |

Counts: high 6 (DO-01 to DO-06), medium 13 (DO-07 to DO-17, DO-19, DO-24), low 9 (DO-18, DO-20 to DO-23, DO-25 to
DO-28). Total 28.

Looked at and not raised: approving a design whose check has only warnings asks nothing (the «وافق برضه؟» question is
for «فيه مشاكل», `admin.js:4405-4414`, decision 7); the toast «تاريخ البداية بعد تاريخ النهاية» my script read on
every screen is a hidden element, never on screen (`03-C3-after.m360.ar.webp`).

---

## 6. What works well and must stay

Operations:
- «اليوم»'s cards open the right list in one tap for the main jobs: «مستني يتبعت», «تصميمات مستنية مراجعتك», «مشاكل من
  العملاء», «طلبات جاهزة للشحن» (opens at its group). Approving a design is 3 taps; answering a problem 3 taps.
- The board «عند المطابع والورش»: jobs grouped by house with its record (on time %, average days), the ready WhatsApp
  messages «اسألهم» / «فكّرهم», one action per row. Receive and check: 5 taps, no scroll even on a phone.
- The job's own history «اللي حصل», with who and when, and the house's note (`09-O5-job-panel.m360.ar.webp`).
- The header search by phone, order number or name: three right results at once (`08-O13-results.m360.ar.webp`).
- Refusals in plain words beside the button, naming the piece («لسه ما خلصش: تيشيرت كلاسيك (في الانتظار)…»).
- The problem dialog at the check: «على حساب مين؟» on the house by default (N-3).
- The send form compares the houses (jobs now, on time, last time), and says which make the product another way.

Catalogue:
- «تصميمات موقوفة مؤقتًا» opens filtered; «علّم على الكل» then «اظهرهم (٥٧)»: three taps for 57 designs.
- The pause dialog: a reason, an optional note, an optional day to come back by itself.
- After every change: the toast with «طلباتي», and the row's tag «تعديلك مستني الإدارة» (`03-C3-after.m360.ar.webp`).
- «اليوم» short and quiet: two cards, the rest folded under «✓ كل ده تمام دلوقتي».

---

## 7. The five changes that would save each person the most

Operations (savings from the jobs table, at 360; a busy day is §3):

1. **The send panel opens at the form, keeps its place, and sends from its foot** (DO-03, DO-04): about 4,000 px less
   scroll per job (5 screens) and no closing the form by mistake. 30 sends: about 140 screens of scrolling saved.
2. **Send several jobs for one house at once** (DO-12): 30 sends to six houses from 120 taps, 30 days typed, 30
   WhatsApp trips to about 55 taps, 6 days, 6 trips.
3. **Each «اليوم» card opens its own filter or group** (DO-05, DO-07): 2,700 to 5,600 px less per visit, and the
   counted job is always on screen (today it can be missing).
4. **Receive and check several pieces at once on the board** (DO-12): 40 pieces from 80 taps to about 10.
5. **A call does not cost the work in hand** (DO-11, with DO-17): today 6 taps to answer plus about 5 taps, 1 typed
   and 1,500 px to resume, the choices lost; after, about 3 taps to answer and 0 to resume.

Catalogue (its day is short; I found four changes with a real saving):

1. **A design from the editor comes back by itself** (DO-24): no copy-paste and one trip out instead of two, for every
   single design.
2. **Management's reason under a refused change on «اليوم»** (DO-26): 3 taps to 0, and nothing to look for.
3. **All five places on the bar** (DO-27): «طلباتي للموافقة» from 2 taps to 1.
4. **Honest words** (DO-25, DO-28): «ابعت للإدارة» on the design form, one name for «تصميمات جاهزة»: no taps saved,
   no surprise.
5. Nothing else found with a measurable saving in what I walked (C2's editor and C5's ZIP were not walked).

---

## 8. Questions only the owner can answer

1. **May Operations send a DTF film to the printer, as they send every other job?** Today they can prepare it but only
   Management can send it, and Operations finds out at the last button. Recommendation: yes (DO-02). If no, the button
   becomes «ابعت للإدارة توافق».
2. **On Operations' phone bar, «عند المطابع والورش» in place of «كل الطلبات»?** The board is used all day; the orders
   stay one tap away through the search and «المزيد». Recommendation: yes. Changes what he approved (Operations' bar,
   #67, 29 Nov) (DO-17).
3. **When only one printer or workshop can make a product, may the send form pick it already?** Recommendation: yes;
   with two or more, none is picked, as he decided. Changes what he approved (#143, 1 Dec) (DO-23).

---

## What I covered and what I did not

Covered: Operations' thirteen daily jobs walked with real taps at 360 (Arabic), the three most common at 1366; the
busy day as an estimate from measured rows; the interruption by a call, at both widths; Catalogue's daily jobs (C1, C3,
C4, C6, C7) at 360 and three at 1366; the hand-offs to the storekeeper and Finance, signed in as them; second checks of
every high finding (DO-01 by the API, DO-02 by the route table, DO-03/04 by `check2.js`, DO-05 by `checks.js`, DO-06 by
both code paths).

Not covered: English (no job walked in English); the product editor past its chooser (C2) and the ZIP upload (C5);
weekly jobs (count, house set-up, rights requests); what the packing list tab shows (it opened a new tab that the test
browser could not render); thirty real orders (the busy day is computed, not seeded); real WhatsApp sending.
