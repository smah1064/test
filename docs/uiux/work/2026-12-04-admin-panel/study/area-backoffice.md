# Area BO (backoffice): catalogue, marketing and administration

Task 2026-12-04-admin-panel. UX designer, 4 Dec 2026 (13:20–14:10 Cairo). Read with `brief.md` and
`study/decisions-digest.md`. Pictures: `shots/backoffice/` (cited as `shots/…`). Atlas rows: `atlas/metrics.json`.

## 1. What I covered, and what I did not

**Code:** the working tree at `f62fd22` when I started; `HEAD` moved to `3719097` while I worked (another chat's
commit; nothing under `public/` or `src/` of my screens was re-read after it). Server: my own copy of the final golden
data on port 4419, Playwright Chromium, real taps (`locator.tap`) at 360 × 780, clicks at 1366 × 800.

| Screen / part | Roles walked (360) | 1366 | States reached | From |
|---|---|---|---|---|
| «المنتجات» list | Catalogue, Management | Management | full list (121), search, one result, "waiting" tag, banner | walk + atlas |
| Product editor, six groups | Catalogue (all six measured), Management | Management (first, prices, log) | clean, unsaved, sent for approval, locked prices | walk |
| Pause a product (dialog) | Catalogue | – | dialog, sent | walk |
| «منتج جديد» chooser | Catalogue | – | open | walk |
| «تصميمات جاهزة» | Catalogue, Management | atlas | list, search, pause (sent), new-design form, zip upload panel | walk + atlas |
| «طلبات الحقوق» | Management, Operations (atlas) | atlas | one open, marked done, empty «مفيش طلبات مفتوحة» | walk |
| «التسويق», 7 tabs | Marketing, Management (atlas) | atlas | overview, campaign link made, occasion → message, tools | walk + atlas |
| «الكوبونات» | Marketing, Finance | atlas | list, new (sent), pause ask (sent), delete ask | walk |
| «الموافقات» | Management | Management | waiting, approved, rejected with note | walk |
| «طلباتي للموافقة» | Catalogue, Finance, Marketing (atlas) | atlas | waiting, answered, withdraw button | walk |
| «الفريق والصلاحيات» | Management | atlas | list, add form (error «اختار دور واحد على الأقل»), turn off ask, remove ask, protected rows | walk |
| «سجل النشاط» | Management (filtered by person) | atlas | 475 lines, one person | walk + atlas |
| «الافتتاح الخاص» | Management | atlas | open site, make-private ask, remove-invite ask | walk |
| «النسخ الاحتياطي» | Management | atlas | one backup, make, delete ask, «الملف مافيهوش إيه؟» open | walk |

English: taken from the atlas (management, 360 en) for every main screen; no sideways scroll; one cut text in
«الأدوات» («Customers’ phone numbers», atlas `cutSamples`). I did not walk English by hand.

**Not done, and why:** a loading state and a "couldn't load" state (nothing slow on a local copy; I did not cut the
network); the photo session for a new product (needs a camera and the calibration card); a real zip upload (no
artwork file I could use); sending a WhatsApp offer list (the send button stayed disabled after my tap on
«واتساب (قائمة…)»; it may have toggled the channel off, so I do NOT call it a fault); finishing a new team member (I
stopped at the form's own error, so no set-up link was ever shown or copied); an approval that ends «اتوافق عليه
ومتنفذش» (needs two people changing one product at once). No invitation code or link appears in this report or in any
picture (codes are masked on screen before every picture).

## 2. The jobs (360 × 780, Arabic)

Taps = taps and choices; scrolls = how many 70 % screen scrolls a person needs to bring the next control into view;
screens = screens, panels or dialogs opened. Logs: `/tmp/claude-0/s/648517087483/scratchpad/admin/backoffice/logs/*.json`.

| Job | Role | Taps | Screens | Fields typed | Scrolls | Must remember / look up | Exceptions walked | The hard spot |
|---|---|---|---|---|---|---|---|---|
| Change a product's description, send it | Catalogue | 3 (bar, «تعديل», «ابعت للإدارة») | 2 (list, editor) | 2 (search, text) | 2 | nothing | rejected with a note (seen by him) | each section has its own Save: a change in two sections becomes two requests (BO-09) |
| Pause a product for a season | Catalogue | 3 (row «إيقاف مؤقت», reason, confirm) | 1 + dialog | 1 (search) | 0 | nothing | rejected | the dialog says it «هيختفي من الموقع» and the button says «إيقاف مؤقت», but it only goes for approval (BO-02) |
| Pause a ready design | Catalogue | 2 | 1 | 1 | 2 | nothing | – | no question, no Undo; Management then sees it with no picture (BO-06) |
| Propose a new selling price | Catalogue | – | – | – | – | «كلّم الإدارة»: outside the dashboard | – | no way to send it (BO-07) |
| Add a ready design | Catalogue | 2 to the form | 1 + the shop's editor | 3 + a pasted link | 1 | make it in the shop's editor, «مشاركة», copy the link, come back, paste | – | the job leaves the dashboard and back (BO-20) |
| Learn what Management decided | Catalogue / Finance / Marketing | 3 («المزيد», «طلباتي للموافقة», «اتردّ عليها») or 0 on «اليوم» | 1 | 0 | 1 | to look | rejected, approved | nothing tells them; Operations has no card at all (BO-08) |
| Approve a team member's change | Management | 2 («اليوم» card, «وافق») | 2 | 0 | **6** | nothing | approved | the team's requests start 2.9 screens down, under the warehouse block (BO-01) |
| Refuse with a note | Management | 3 (note, «ارفض», confirm) | 1 + dialog | 1 | 0 after the above | nothing | – | the card shows the new text only, not what it replaces (BO-05) |
| Find who changed a product | Management | 3 («المزيد», «سجل النشاط», person) | 1 | 0 | 2 | WHO did it (no search by product) | – | 475 lines, filters by person and day only (BO-13) |
| Turn a member off | Management | 4 («المزيد», «الفريق…», «وقّفه», confirm) | 1 + dialog | 0 | 4 | – | remove instead: Edit → «شيله من الفريق» → confirm | fine; the screen is 8.2 phone screens long (BO-12) |
| Add a team member | Management | 5 (to the form, roles, «ضيفه واعمل لينك التفعيل») | 1 | 2 | 3 | send the link to the person outside the dashboard | no role ticked: «اختار دور واحد على الأقل.» | not finished (section 1) |
| Make and download a backup | Management | 4 («المزيد», «النسخ…», make, «نزّل») | 1 | 0 | 2 | where to keep the file | delete: confirm says downloaded copies stay | fine |
| Close a rights request | Management / Operations | 3 + note | 1 | 1 | 2 | find the design yourself unless the request had a link; Operations must ask Management to pause it | – | wrong place and wrong people (BO-10) |
| Make the site private again | Management | 4 | 1 + dialog | 0 | 2 | – | cancel | fine (rare) |
| New coupon | Marketing | 3 (bar, «كوبون جديد», «ابعته للموافقة») | 1 | 2 | 1 | – | waits; seen on «اليوم» | fine; the button says where it goes |
| Pause a coupon | Finance | 4 («المزيد», «الكوبونات», pause, confirm) | 1 + dialog | 0 | 2 | – | delete ask offers «وقّفه مؤقتًا بدل كده» | the ask says «العملاء مش هيقدروا يستخدموه», but it waits (BO-02) |
| Make a campaign link | Marketing | 4 (bar, tab, where, «اعمل الرابط») | 1 | 1 | 3 | – | – | tab 5 of 7 behind the arrow on a phone |
| From an occasion to an offer message | Marketing | 2 (tab, «اعمل رسالة عروض») | 1 | 0 | 1 | – | – | good: it jumps to «الرسائل» with the text filled |

## 3. Screen by screen (phone numbers from the atlas: height in screens · things to tap in the first screen · main-action buttons · smallest target)

- **«المنتجات»** (Management 9.8 · 32 · 1 · 44 px; Catalogue 9.7 · 30 · 1 · 44). Banner «تعديل واحد مستني موافقتك» + «افتح
  الموافقات» (Catalogue: «شوف طلباتي»); a second search box under the header's; «كل الحالات» select and «منتج جديد»;
  12 category chips sliding sideways; «محتاجة نظرة: من غير تكاليف ١١١» (Management only; Catalogue reads «✓ مفيش منتج
  ناقصه حاجة»); 50 rows of about 131 px, each with a dark «تعديل», «إيقاف مؤقت» and «⋯». 1366: 5.0 screens.
- **Product editor** (`shots/c1-edit-desc-*`): header card (picture, name, state, «شوفه على الموقع», «منتج جديد من ده»), six
  group chips sliding sideways with no arrows, then one group. Measured at 360 for Catalogue: «الاسم والصور» 2,018 px
  (2.6 screens: name, description, category, product code, a 42-row SKU table shown 18 rows, Save, photos), «الأسعار»
  923 (read only for Catalogue: «لو شايف سعر محتاج يتغيّر كلّم الإدارة»), «الألوان والمقاسات» 1,830 (two Saves), «الإتاحة
  والمخزون» 1,173 (state, «إيقاف مؤقت», «وقف البيع», stock counts), «الطباعة» 2,957 (3.8 screens, two Saves), «السجل ووقف
  البيع» 1,174 (log, «وقف البيع», «الغي كل تعديلاتي»). Six Save bars for Catalogue on one product (seven for
  Management, with prices).
- **«تصميمات جاهزة»** (11.8 · 26–32 · 1 · 22 px). Search, «ارفع ملف مضغوط», «تصميم جاهز», five state chips, four selects
  and «إعداد العرض» sliding sideways, «علّم على الكل (٧٣١)» (22 px box), two-column cards with «إيقاف مؤقت» and «⋯».
- **«طلبات الحقوق»** (1.0 · 12 · 1 · 44). Chips «مفتوحة / خلصت / الكل», one card: who, when, message, right holder,
  contact, «إيميل», note, «علّم إنه خلص». Operations' line: «الإدارة هي اللي بتوقّف التصميم».
- **«التسويق»** (Marketing 2.4 · 21 · 0 · 44; Management 2.6). Seven tabs (arrows at 360), six period chips, «⬇ Excel»,
  number tiles, «طريق الشراء», sources. «الأدوات» for Marketing: 1.9 screens, **no control at all** (three lines read
  «الإدارة بس تقدر تغيّره»). «المواسم»: 5.0 screens, two buttons per occasion.
- **«الكوبونات»** (Marketing 2.3 · 16 · 1 · 44; Finance 2.1). Three chips, «كوبون جديد», rows with «إيقاف مؤقت / شغّله»,
  «تعديل», «حذف» side by side; a waiting coupon shows «اسحب الطلب».
- **«الموافقات»**, Management (4.8 · 8 · 4 · 44; 1366: 3.1). Lead line, then «المخزن: مستني قرارك» (a house gap that reads
  «مش مستني قرار», a transfer gap, a waste line, a returned piece), then chips «مستنية / الكل», then the team's cards
  (from y ≈ 2,254 px at 360, 1,649 px at 1366), each with a note box, «وافق», «ارفض».
- **«طلباتي للموافقة»** (1.0–1.7 · 7–10 · 0 · 44). Lead, chips «مستنية / اتردّ عليها / الكل», cards with state, what,
  Management's note «رد الإدارة», «اسحب الطلب».
- **«الفريق والصلاحيات»** (8.2 · 10 · 2 · 22 px). «ضيف حد للفريق», ten people (2 protected without buttons, by design),
  six role cards «بيشوف / بيعمل / ممنوع» (y 1,626–3,450), the storekeeper's places, what he sees, 14 permission
  switches with «احفظ», and stand-ins (y 3,550–6,250).
- **«سجل النشاط»** (Management 55.7 screens; 1366: 38.4). Person select, four day chips, 475 lines, «نزّل ملف إكسل» at the
  very end (y ≈ 43,270).
- **«الافتتاح الخاص»** (1.8 · 12 · 1 · 44). State «مفتوح للكل», «رجّع الموقع خاص», the invite form, four guests (codes masked).
- **«النسخ الاحتياطي»** (1.0 · 10 · 2 · 44). Lead, count and last copy, «اعمل نسخة احتياطية دلوقتي», privacy line, one copy
  with «نزّل» and «حذف» of equal size, keeping rule, «الملف مافيهوش إيه؟». No restore in the dashboard.

## 4. Findings

| id | screen / part | kind | what (one line) | evidence | roles | severity | effort | changes what he approved? | proposal |
|---|---|---|---|---|---|---|---|---|---|
| BO-01 | «الموافقات» | reorder | The team's requests (the daily part) start 2.9 phone screens down, under the warehouse block, which opens with a card that is «مش مستني قرار»; the chips «مستنية / الكل» sit below that block and filter only the team part | `shots/m1-approve-02-approvals.m360.ar.webp` (first screen all warehouse); first team card at y 2,254 (360) and 1,649 (1366); 6 scrolls to «وافق» (log m1) | Management | high | medium | no (W-53, W-71 put the warehouse cards here, not their order) | One list of everything waiting, chips by kind with counts on top (المنتجات والتصميمات / الفلوس / الكوبونات / المخزن / المرتجعات); items already charged fold into «اتسجل وتقدر تغيّره (n)» |
| BO-02 | Pause dialogs (product, coupon) for a team member | wording | The question promises an immediate effect («هيختفي من الموقع فترة», «العملاء مش هيقدروا يستخدموه») and the button says «إيقاف مؤقت» / «وقّفه مؤقتًا», yet nothing changes until Management approves | `shots/c2-pause-product-02-pause-dialog.m360.ar.webp`, `shots/f1-coupon-pause-02-ask.m360.ar.webp`; the toast after says «اتبعت للإدارة للموافقة» | Catalogue, Finance, Marketing | high | small | no | For roles whose change waits: a line «هيتبعت للإدارة، ومفيش حاجة هتتغير لحد ما توافق» and the button «ابعت للإدارة» (as the editor's Save already says) |
| BO-03 | Product editor «الإتاحة والمخزون»; list filter «المخزون قليل أو خلص» | other | Each product keeps its own count of «القطع اللي في المخزن» per colour and size, which hides the product at 0; it is not the warehouse's blank count, and "pieces of the product in stock" contradicts "ready-made only as returns" and "nothing made without an order" | `public/js/i18n-admin-products.js:177-203`; `admin-products.js:1647-1662`; `logs/w1.json` group «الإتاحة والمخزون» | Catalogue, Management | high | medium | no | Ask him (question 1): let a product's availability follow its blank in «المخزن» and drop the typed count, or rename it «أقصى عدد يتطلب» with no «المخزن» in its words |
| BO-04 | «اليوم» card, menu badge, page chip | standardize | Three numbers for "waiting": «٩ موافقات مستنياك» on «اليوم», «الموافقات ٩» in the menu, «مستنية ٧» on the page (team only); returns are a fourth card | `logs/w5.json` x1-counts (same moment) | Management | medium | small | no | One count everywhere, and the kind chips of BO-01 add up to it |
| BO-05 | «الموافقات» card of a product change | state | The card shows only the new value («الوصف: …») and the unchanged English, never what it replaces; Management must open the product elsewhere to judge | `logs/w2.json` m1 step 3 | Management | medium | medium | no | Two lines per field: «كان» / «هيبقى»; long texts folded |
| BO-06 | «الموافقات» card of a ready design | state | A design pause reads «تصميم جاهز: … : إيقاف · متوقف: أيوه» with no picture and no link | `shots/m3-design-card-01-design-card.m360.ar.webp` (`img:false`) | Management | medium | small | no | The design's thumbnail (as for photo requests, `admin-approvals.js:190`) and «افتح التصميم» |
| BO-07 | Product editor «الأسعار» | shorten | Catalogue can only read prices: «لو شايف سعر محتاج يتغيّر كلّم الإدارة», so a price proposal goes by phone or chat and leaves no record | `shots/c1-edit-desc-10-group-1.m360.ar.webp` | Catalogue | medium | medium | maybe: "Catalogue's prices locked, with «ابعت للإدارة»" (#67 body, 29 Nov) | Ask him (question 3): a «اقترح السعر ده» that waits in «الموافقات» like any change |
| BO-08 | «طلباتي للموافقة»; «اليوم» | state | The asker is never told the answer: Catalogue, Finance and Marketing see «آخر تعديلاتك» on «اليوم» (no "new" mark); Operations has no card; the page itself is in «المزيد» under «الإدارة والإعدادات» | `shots/c5-see-answers-01-today.m360.ar.webp`; atlas operations/01-today (no card); process-order §4 row 15 | Catalogue, Finance, Marketing, Operations | medium | small | no | A card «اتردّ على طلباتك (n)» on every asker's «اليوم», with Management's note, until opened |
| BO-09 | Product editor, Save bars | merge | Six to seven Save bars per product, two in «الألوان والمقاسات» and two in «الطباعة»; a team member's change in two sections becomes two separate requests for Management | `admin-products.js:1207-1214`, `1235`; `logs/w1.json` editorGroups (saves per group) | Catalogue, Management | medium | medium | changes what he approved ("Save in view", six groups, #67 body, 29 Nov) | One Save for the whole product (still in view), one request with every changed field |
| BO-10 | «طلبات الحقوق» | move | The request goes to Operations and Management under «الإدارة والإعدادات»; Operations cannot open or pause the design («الإدارة هي اللي بتوقّف التصميم»); Catalogue, who looks after the designs, does not see it | `src/roles.js:77,79` (rights for Operations, not Catalogue); atlas operations/30-rights; `admin-rights.js:12` | Operations, Catalogue, Management | medium | medium | no | Ask him (question 2): put it in «الكتالوج» beside «تصميمات جاهزة», for Catalogue, with «وقّف التصميم» on the card (a team member's pause waits as usual) |
| BO-11 | «التسويق» for Marketing; Marketing's «اليوم» | remove / state | Marketing's «اليوم» has only «آخر تعديلاتك» (no numbers, nothing "needs you"), while «المواسم» knows «ابدأ الإعلان: ١٥ ديسمبر» and «السلات» knows abandoned carts; the «الأدوات» tab has no control for Marketing | atlas marketing/01-today; `shots/k4-tools-readonly-01-tools.m360.ar.webp`; atlas marketing/08 (0 controls) | Marketing | medium | medium | no | «اليوم» cards: next occasion to start, carts left, coupons waiting or ending; hide «الأدوات» from Marketing (one read-only line in «نظرة عامة») |
| BO-12 | «الفريق والصلاحيات» | disclose | 8.2 phone screens: the people take 2, then six role cards (2.3 screens) and the storekeeper's places, 14 switches and stand-ins (3.5 screens); place ticks save at once, switches need «احفظ» | atlas management/360/58-staff (y 1,626–6,251) | Management | medium | medium | partly: role cards «بيشوف / بيعمل / ممنوع» (#67 body, 29 Nov) | Role cards folded behind «كل دور بيشوف ويعمل إيه»; the storekeeper's settings inside his own row (or «⚙️» in «المخزن»), one way of saving |
| BO-13 | «سجل النشاط» | shorten | 475 lines at once (55.7 phone screens for Management), many «دخل»; filters only person and day: no "what" (order, product, money) and no search; «نزّل ملف إكسل» at the very end | atlas management/360/59-activity; `logs/w3.json` m4 | Management | medium | medium | no | A kind chip row and a search for an order or product code; sign-ins folded; Excel beside the filters |
| BO-14 | «المنتجات» rows | shorten | Every row carries a dark «تعديل», «إيقاف مؤقت» and «⋯» (150 buttons on a page of 50); rows about 131 px, the page 9.8 screens | atlas management/360/30-products (picture `management/360/ar/30-products.webp`, first 780 px) | Catalogue, Management | medium | small | changes what he approved (the row with Edit and Pause, #67 stage 4, 29 Nov) | The whole row opens the editor; «إيقاف مؤقت» goes into «⋯» beside «وقف البيع»; about half the height |
| BO-15 | «المنتجات» «محتاجة نظرة» | remove | «من غير تكاليف ١١١» (111 of 121) shows to Management as "needs a look"; costs are typed by Finance in «الحسابات ← الأسعار والتكاليف» | atlas management/360/30-products (y 409) | Management | low | small | partly: the «محتاجة نظرة» chips (#67 small call B) | Keep the chip for what Catalogue fixes here (no photo, sizes to check); costs as a line in «الأسعار والتكاليف» |
| BO-16 | Product editor «الأسعار» (Management) | merge | Selling prices can be changed here and in «الحسابات ← الأسعار والتكاليف» («نفس الحسابات ← الأسعار»): one thing in two places | `logs/w5.json` deskPrices | Management | low | medium | no | One editor (the product's); the other shows them read only with «غيّرها من المنتج» |
| BO-17 | Product editor «السجل ووقف البيع» | move | «وقف البيع» and «الغي كل تعديلاتي» (undoes name, colours, sizes, print, stock, photos and state at once) sit under a "log" group; pausing lives in the row and in «الإتاحة» | `logs/w5.json` deskLog; `shots/x2-desk-04-log.d1366.ar.webp` | Management, Catalogue | low | small | no | Name the group «وقف البيع والسجل», with the two dangerous buttons last and apart |
| BO-18 | Product editor «الاسم والصور» | disclose | The 42-row SKU table (18 shown) sits between the description and the photos; the first group is 2.6 screens | `shots/c1-edit-desc-04-editor-open.m360.ar.webp`; atlas catalogue/03 (y 1,123–1,812) | Catalogue | low | small | no | Fold «أكواد المنتج (SKU)» to one line; photos right after the text |
| BO-19 | Product editor group chips | standardize | The six chips slide sideways with no arrows («الألوان والم…» cut at 360), while «التسويق» tabs have arrows | `shots/c1-edit-desc-07-sent.m360.ar.webp` | Catalogue, Management | low | small | open conflict 3 in the digest (two approved tab patterns) | Decide with conflict 3; do not pick here |
| BO-20 | «تصميم جاهز» form | shorten | Adding a design: open the shop's editor, «مشاركة», copy the link, come back, paste into «رابط المشاركة»; then pick one of 36 category chips | `logs/w5.json` designForm; `shots/c6-new-design-01-form.m360.ar.webp` | Catalogue | medium | medium | no | «افتح المحرر» from the form that comes back with the link filled |
| BO-21 | «الكوبونات» rows | standardize | «حذف» is a full button on every row next to «تعديل»; products and designs keep removal in «⋯» | atlas marketing/09-coupons | Marketing, Finance, Management | low | small | partly (#67 small calls D, E) | «حذف» into «⋯» (its good question with «وقّفه مؤقتًا بدل كده» stays) |
| BO-22 | «الكوبونات» list | reorder | Order is waiting, then active, paused, used up, expired mixed (OLDSALE, ended in Nov, between two live ones) | atlas marketing/09-coupons | Marketing, Finance | low | small | no | Waiting, then working, then «متوقفة أو منتهية» folded |
| BO-23 | Menu and bar names | wording | Catalogue's bar says «التصميمات» for «تصميمات جاهزة»; the role is «المنتجات والتصميمات» in a group named «الكتالوج»; the Finance role is «الحسابات», also a screen | atlas catalogue/360 bar; staff page | all | low | small | no (WD's area decides) | One name each; pass to WD |
| BO-24 | «اليوم», Catalogue | other | «٥٧ تصميمات موقوفة مؤقتًا: راجعها ورجّعها أو امسحها» sits under «محتاج منك دلوقتي» every day: a standing count, not today's work | atlas catalogue/01-today | Catalogue | low | small | no | Move it to the quiet line; "needs you" only for a pause whose return day passed |
| BO-25 | Pause reasons | wording | «مشكلة مع المورّد» is the only "someone else" reason; a printer's or workshop's problem has no choice | `shots/c2-pause-product-02-pause-dialog.m360.ar.webp` | Catalogue, Management | low | small | no | Add «مشكلة مع المطبعة/الورشة» |
| BO-26 | «الافتتاح الخاص», «النسخ الاحتياطي», «سجل النشاط» | move | Three rare Management screens are menu entries of their own beside the daily «الموافقات» | digest §1 SH (menu); atlas paths | Management | low | small | changes what he approved (the menu groups, #67 body, 29 Nov) | One «إعدادات الموقع» entry holding the three, last in the menu |
| BO-27 | «تصميمات جاهزة» | other | «علّم على الكل (٧٣١)» box is 22 × 22 px (under 24) | atlas management/360/32-library `minTap` 22 | Catalogue, Management | low | small | no | 44 px row as on the cards |
| BO-28 | «التسويق ← الرسائل» | wording | «الإيميل لسه مش متظبط على الموقع (إعدادات Brevo في Hostinger)» is for the programmer, shown to Marketing | atlas marketing/05 (y 939) | Marketing | low | small | no | «الإيميل لسه مش شغال: كلّم الإدارة» for Marketing |

Counts: high 3, medium 12, low 13 (28).

## 5. What works and must stay

1. **The waiting state is said where the work is:** the row tag «تعديلك مستني الإدارة», the editor's banner «اللي على
   الموقع دلوقتي هو اللي قبل التعديل», the Save foot «اتبعت للموافقة: مستني الإدارة» and the toast with «طلباتي»
   (`shots/c2-pause-product-04-pause-after.m360.ar.webp`, `c1-edit-desc-07-sent`).
2. **Approve is one tap and says what happened** («تمام: التعديل اتنفذ وظاهر دلوقتي»); refuse asks once, carries a note,
   and the asker reads it as «رد الإدارة» (`shots/m2-reject-*`, `c5-see-answers-03-answered`).
3. **Dangerous actions ask well and offer the safer one:** remove a member («سجل النشاط هيفضل محتفظ باللي عمله», and
   turn-off instead); delete a coupon («وقّفه مؤقتًا بدل كده»); delete a backup («النسخ اللي نزّلتها على جهازك بتفضل
   عندك»); remove an invitation. No browser boxes anywhere (no native dialog in any walk).
4. **«طلباتي للموافقة»** with «مستنية / اتردّ عليها / الكل» and «اسحب الطلب», and «آخر تعديلاتك» on «اليوم» for
   Catalogue, Finance and Marketing.
5. **«الكوبونات» rows say what a coupon earned** («اتستخدم مرة في طلب مدفوع، مبيعاتها …»), and a team member's form ends
   with «ابعته للموافقة», naming where it goes.
6. **«المواسم» → «اعمل رسالة عروض»** opens «الرسائل» with the text ready; the pause dialog's reasons and return day.
7. The two protected accounts show no buttons (by design); role cards «بيشوف / بيعمل / ممنوع» say plainly what each role
   may do.

## 6. Questions only the owner can answer (checked against the digest: none answered)

1. A product's own stock count («القطع اللي في المخزن» per colour and size) sits beside the warehouse's blank count.
   Should a product's availability follow its blank in «المخزن» instead, and the typed count go? **Recommend yes.**
2. Should «طلبات الحقوق» move to «الكتالوج», be seen by Catalogue, and let Catalogue ask to pause the design from the
   request (it waits for you like any design pause)? **Recommend yes.**
3. Should Catalogue be able to propose a new selling price that waits in «الموافقات», instead of «كلّم الإدارة»?
   **Recommend yes** (prices stay locked; you still decide).

## 7. Three ways to reorganize this part

**A. One inbox for decisions.** «الموافقات» becomes one list of everything waiting, with kind chips whose counts add up
to the one number on «اليوم» and in the menu; items already charged fold away; each card shows «كان / هيبقى» and a
picture. Askers get «اتردّ على طلباتك (n)» on «اليوم». Saves: approving 6 scrolls → 0–1; learning an answer 3 taps
→ 1; one number instead of three. (BO-01, 04, 05, 06, 08)

**B. «الكتالوج» owns its work.** «المنتجات», «تصميمات جاهزة» and «طلبات الحقوق» together; product rows open on a tap,
pause in «⋯»; the editor in the order of daily use (text and photos, availability, colours and sizes, print, prices,
stop and log), the SKU table folded, ONE Save per product that sends one request. Saves: a two-section change 2
requests → 1; the list about 9.8 → 5 phone screens; the first group 2.6 → about 1.5 screens. (BO-09, 10, 14, 17, 18)

**C. Settings out of the daily way.** Under «الإدارة والإعدادات»: «الموافقات» first; «الفريق والصلاحيات» with role
cards folded and the storekeeper's settings inside his row; one «إعدادات الموقع» for «الافتتاح الخاص», «النسخ
الاحتياطي» and «سجل النشاط» (with kind chips and search). Marketing's «الأدوات» hidden for Marketing, its «اليوم» given
cards. Saves: the team page 8.2 → about 2.5 screens; finding a change in the log from 55 screens to one filtered list;
three menu entries → one. (BO-11, 12, 13, 26)
