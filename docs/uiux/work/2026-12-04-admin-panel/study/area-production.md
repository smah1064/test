# Area audit PR: production and the houses

Task `2026-12-04-admin-panel`, audit PR (production). UX designer, 4 Dec 2026.
Screens: «الإنتاج» ("Production") and its groups, the job card and every action on it, «المراجعة» ("Review"),
«عند المطابع والورش» ("At printers & workshops") and its job panel, «فيلم DTF» ("DTF film"), «المطابع والورش»
("Printers & workshops"). The house = a printer or workshop (the code's word).

## 1. What I covered, and what I could not

**Code:** branch `uiux/design-work` at `be44bb1` (started at `740ce13`). `src/`, `public/` and `server.js` are the
same as the live commit `13c7d58` (`git diff 13c7d58 HEAD -- src public server.js` is empty).
**Data:** my own copy of the final golden data (`…/admin/production/data`), server on port 4412, stopped at the end.
Jobs walked with real taps (`locator.tap`) by four scripts that log every step: `…/admin/production/inv.js`,
`jobs.js`, `jobs2.js`, `jobs3.js`, `jobs4.js`; logs `inv.log`, `jobs.log` to `jobs4.log`, texts in `inv-texts/`
(all under `/tmp/claude-0/s/648517087483/scratchpad/admin/production/`). Pictures: `shots/production/` (cited
below by their number only, e.g. **[17]** = `17-film.m360.ar.webp`). The atlas held only Management's rows when I
read it; its numbers for these five screens agree with mine (e.g. «الإنتاج» 11.24 phone screens for Management,
mine 11.2).

| Screen | Operations (ahmed) | Management (mona) | Finance (sara) | Storekeeper, Catalogue, Marketing |
|---|---|---|---|---|
| «الإنتاج» | 360 ar (all groups, the late filter, 6 job cards, send form, packing list), 1366 ar, 360 en | 360 ar, first screen | not in menu (checked) | not in menu (checked) |
| Job card + actions | send, came back, fine, redo, ship, plan job, all walked 360 ar; 1366 ar card and form; 360 en card | – | – | – |
| «المراجعة» | list, one design, approve, ask for changes (with and without note), the empty part; 1366 ar; 360 en | – | not in menu | not in menu |
| «عند المطابع والورش» | list, job panel, steps by hand, ask on WhatsApp, change the day, sample; 1366 ar; 360 en | – | 360 ar, read only | not in menu |
| «فيلم DTF» | 360 ar, send (refused, 403), 1366 ar, 360 en text | 360 ar, send twice (refused both times, see PR-01) | not in menu | not in menu |
| «المطابع والورش» | 360 ar, 360 en text | 360 ar, 1366 ar | not in menu | not in menu |

**States reached:** full lists; a filter with few rows (late, **[12]**); empty part («مفيش حاجة مستنية مراجعتك»,
after approving, `jobs.log`); a refusal (Operations sending a film: «الدور بتاعك مش فيه الحاجة دي. اسأل الإدارة.»);
server errors on the film (cancelled, unpaid); success toasts with «تراجع» ("Undo"); the 15-second redraw while
typing (nothing lost, `jobs2.log`).
**Not reached, and why:** loading and "couldn't load" (the local server answers too fast; not forced); an empty
«الإنتاج» (the data always has jobs); the biggest case of a 20-piece order (none in the data; the 8-piece order
POD-1008 was walked to the end instead); a cancelled order with a job still at a house (none in the data); the
Finance and Management views of the job card's price (the houses have prices only in the money screen, area PY);
«خطة الشغل» edited (opened only). English was read on the main screens from their texts and two pictures, not walked.

## 2. The jobs

Operations on a phone (360 × 780), Arabic. "Taps" include typing into a field (one tap each) and the bar or menu
taps when the job starts from another screen; "scrolls" = times the next control was off screen before it was
tapped (logged by the script). Counted in the logs unless marked *computed* (from the walked unit counts).

| Job | Role | Taps | Screens / panels | Fields typed | Must remember or look up elsewhere | Exceptions walked | The hard spot |
|---|---|---|---|---|---|---|---|
| Approve one design (POD-1024) | Ops | 3 (2 scrolls) | Review list, the open design | 0 | – | warning on the file («فيه تحذيرات») | The card just vanishes: no line says it went to «مستني يتبعت» (`jobs.log`) |
| Ask the customer for changes (POD-1023) | Ops | 4 (2 scrolls) | Review list, the design | 1 note | what to tell the customer | pressed the button before writing: «اكتب العميل محتاج يعدّل إيه.» **[51]** | The button sits in the bottom bar, the note box is two screens up |
| Send one job (POD-1016) | Ops | 4 + close (4 scrolls) | «الإنتاج», job card | 1 (the agreed day) | the day agreed with the house by phone; then press send inside WhatsApp | blank missing on our shelf («مستني الخامة السادة»); one house only offered | The form starts 976 px down the card, under specs and 6 file links; the card's own footer button of the same name closes it (PR-05) |
| Send with the blanks slip (POD-1030) | Ops | 4 + close | same | 1 | – | – | Works in the same send: the button says «إرسال مع إيصال الخامة السادة (قطعة واحدة)» (good, #261) |
| Move a job's steps by hand (POD-1014) | Ops | 2 (menu) + 1 + 3 + close = 7 (3 scrolls) | «المزيد», «عند المطابع والورش», job panel | 0 | what the house said on WhatsApp | sent → received → being made → ready | One tap and one save per step; the screen is behind «المزيد» |
| Late job: ask, change the day (POD-1007) | Ops | 1 + 1 (WhatsApp) + 3 (day) = 5 | job panel, a dialog | 1 | the new day from the house | late 4 days, past the customer's day | Fine; nothing tells the customer (process E10) |
| Sample arrived (POD-1015) | Ops | 2 + close | job panel | 0 | – | sample first | Fine |
| It came back «استلمناها» (POD-1020) | Ops | 1 (1 scroll) | «الإنتاج» | 0 | – | express | Finding the row in an 11-screen page |
| Check: fine «سليمة ✓» (POD-1018) | Ops | 1 | «الإنتاج» | 0 | the shelf (said once, in the toast) | – | Toast names the shelf and offers Undo (good) |
| Check: problem «فيه مشكلة: يتعاد» (POD-1020) | Ops | 2 + 1 field | «الإنتاج», dialog **[57]** | 1 reason | telling the house what was wrong (outside) | redo at the house's cost | Then a full second send (4 taps + 1 field) |
| Ship a complete order (POD-1021) | Ops | 4 + close (2 scrolls) | «الإنتاج», order panel **[58]** | 2 (courier, tracking) | booking the courier (outside) | – | Fine when the order is fresh; see PR-02 |
| Three-piece order POD-1010, paid → shipped | Ops | **26** + **5 more** after a refused ship = 31 (14 scrolls) | «الإنتاج», 3 × job card, order panel twice, a page reload | 5 (3 days, courier, tracking) | the same house and day three times; that the order is complete | stale refusal of the ship (PR-02) | Three sends, three WhatsApp messages to the same house, three «استلمناها», three «سليمة ✓» |
| Eight-piece order POD-1008, the rest (1 send, 5 back, 6 checks, ship) | Ops | 21 + 5 after reload (9 scrolls) | «الإنتاج», job card, order panel | 3 | which of the 8 is where (spread over 4 groups) | mixed stages, 3 houses | 12 single taps on rows scattered over the page |
| Eight-piece order, whole, paid → shipped | Ops | *computed* ≈ 52 (8 sends × 4, 8 back, 8 checks, ship 4) | same | 10 | same | – | No way to act on several pieces at once |
| DTF film: send | Ops | 2 (menu) + 3 + 1 field, then refused | «فيلم DTF» | 1 | – | refusal «الدور بتاعك مش فيه الحاجة دي» **[61]** | The whole form and button are shown to a role that cannot send |
| DTF film: send | Mgmt | 2 + 3 + 1 field, refused twice | «فيلم DTF» | 1 | which ticked piece is cancelled or unpaid | cancelled POD-1003 and unpaid POD-1025 pre-ticked **[17]**, **[68]** | PR-01 |
| Pack an order («قائمة التعبئة») | Ops | 1 + ticks (not saved) | dialog **[11]** | 0 | «لزقها لي» (only inside the wrap's size text) | UV DTF wrap on a glass, POD-1017 | Nothing says "stick this wrap on that glass" |

## 3. Screen by screen (phone first)

Numbers at 360 × 780 for Operations unless said: height in screens / things to tap in the first screenful /
main-action (orange) buttons / smallest target. Panels are measured on their own scrolling body.

**«الإنتاج»** (Ops and Management; Finance, storekeeper, Catalogue, Marketing: not in their menu). 10.8 screens
(Mgmt 11.2) / 24 / 22 main buttons in all, 3 in the first screen / smallest the link «تفاصيل كل مكان ←», 109 × 15 px.
1366: 6.3 screens / 45 / 22. In order: the filter chips (10 at 1366; on a phone a sideways strip, cut at the
edge **[01]**): «الكل», «مستني مراجعتك ٢ ↗», «متأخر ١», «مستني الدفع ٥», «مستني يتبعت ٩», «عند المطابع والورش ١٢»,
«رجعت ومستنية الفحص ٢», «طلبات جاهزة للشحن ٢», «طلبات مستنية قطعة ١». Then the groups, approved order: «مستني يتبعت»
(9 rows: «التفاصيل والملفات» + «📤 إرسال للمطبعة/الورشة» each; the warehouse line «📦 على الرف ٢٢، محجوزين ليه ١ /
جاهز للصرف» under paid pieces; a review line «فيه شغلانتين مستنيين مراجعة…» + «افتح في المراجعة»), «عند المطابع
والورش» (12 rows, «استلمناها» each, except the two plan pieces of POD-1011, which have none), «رجعت ومستنية الفحص»
(2 rows, «سليمة ✓» + «فيه مشكلة: يتعاد»), «تجميع وشحن الطلبات» (order cards, «الرفوف المستخدمة: ٢ من ٢٠»,
complete cards with «سجّل الشحن (شركة ورقم التتبع)» + «قائمة التعبئة»), «مستني الدفع» last. Job rows (#251) **[02]**:
name with «⚡ سريع» / «متأخر»; line 1 order number (opens the order), colour, size, «طلب ١٠٠٨: ٢ من ٨ خلصوا، رف ٢»;
line 2 the house (opens «عند المطابع والورش»), the kind, the step, days out; line 3 in red only when late. A late row
is about 220 px. Filter «متأخر»: 1.1 screens **[12]**.

**The job card** (side panel; full screen on a phone, header and footer fixed). Visible body only 388 to 629 px of
780 (header + footer take 150 to 390 px). In order: name, kind, order progress, «POD-1016، منتج ١ من ١», «اعرض
الطلب», the warehouse line; the picture; «المواصفات»; the making method; the code; «ملفات الطباعة» (6 to 7 download
links, «موصى به» first); «تصميم العميل»; «خطة الشغل»; «العميل والعنوان» (folded); «⚠ في مشكلة في الملف ده؟»;
footer: the one main action. Heights: to send 2.5 panel-screens **[03]**, with the send form open 6.4 **[04]**,
at a house and late 2.9 **[06]**, back 2.4 **[07]**, to redo 3.5 **[08]**, a plan job 2.5 **[09]**. 1366: 1.5, with
the form 3.9 **[33]**.
*The send form* (inside the card, from 976 px down, 2006 px tall **[05]**): «لمين؟» (the houses that make this
product with this method, each with jobs out, on-time share, last time; the others named in one line; «مفيش
واحدة متعلّمة لوحدها…»), «الإرسال عبر» (e-mail / WhatsApp), «الملفات المرسلة» (6 ticks, all on), «هتبقى جاهزة يوم
(المعاد المتفق عليه)» with «العميل لازم يستلم الاثنين، ٧ ديسمبر», «محتاج عينة…», «📦 الخامة السادة اللي رايحة معاها»
(#261: from, who hands it over, the blank, shelf count, short), «ملاحظة للمطبعة/الورشة (اختياري)», then «إرسال».
After sending: «اتفتح واتساب برسالة لـ … اضغط إرسال هناك.» and «افتح واتساب تاني»; the card's head turns to «عند
المطبعة/الورشة» **[67]**.

**«المراجعة»** (Ops, Management). List 1.3 screens / 9 / 0 main buttons / smallest 44 px **[13]**. Two parts:
«مستنية مراجعتك (٢)» with «المدفوع الأول، وبعده الأقدم…» (#257), «مستنية العميل (١)». Each card: order, «منتج ١ من ١»,
state, «مدفوع» / «مستنية الدفع», product and pieces, customer and mobile, why it is here, date, «افتح ▾». One design
open: full screen, 2.8 screens, fixed bottom bar «✓ وافق على الطباعة» (main) and «✎ اطلب تعديلات» **[14]**; inside:
the print check, the proof, the file, «القرار» (note, buttons), «🖌 عدّل التصميم في المحرر», «سجل الموافقات», «ملف طباعة
متصلّح», «لينك البروفة للعميل». 1366: 1 screen **[34]**.

**«عند المطابع والورش»** (Ops and Management act; Finance reads, with amounts in the panel; behind «المزيد» on the
phone for all). 7.2 screens / 21 / 3 / 44 px **[15]**; 1366: 3.1 **[35]**. Lead line; count tiles «١٤ برة، ٤
متأخرة، ٥ ما أكدوش، ٢ جاهزة، ٢ رجعت»; chips «الكل، متأخر (٤)، مستني تأكيد (٥)، شغال (٥)، جاهزة للاستلام (٢)، رجعت
ومستنية الفحص (٢)، العينة وصلت (١)»; jobs grouped by house (name, what it does, jobs out, «في المعاد ١٠٠٪», «متوسط
١٫٢ يوم», «أعاد ١ من ٢ الشهر ده», «واتساب»), each job: what, code, order and customer, pieces, step or late, «بعد معاد
العميل», sent, agreed day, customer's day, one action («اسألهم», «استلمناها», «شوف العينة», «سليمة ✓» / «فيها
مشكلة»). Job panel 1.7 screens **[16]**: the five-step bar, the facts, «اللي حصل» (history), the sample, then the
actions at the bottom («اسألهم / فكّرهم على واتساب (رسالة جاهزة)», «غيّر المعاد», «اكتب ملاحظة», the next step as the
main button, the later steps, «استلمناها»). Finance: same list, «للقراءة بس» in the panel **[22]**.

**«فيلم DTF»** (Ops and Management). 2.4 screens / 12 / 1 main button at the very bottom / checkboxes 22 px **[17]**;
1366: 1.3 **[36]**. Lead; «شوف الفيلم PDF»; «قطع DTF المستنية ٥ من ٥ مختارة», «شيل الاختيار»; each piece ticked, with
«في الانتظار»; «ابعت الفيلم»: the film, «المطبعة» (the DTF printers; the rest named), «الإرسال عبر», the agreed day,
«رسالة للمطبعة (اختياري)», «كل منتج على الفيلم هيتعلّم إنه عند المطبعة.», «ابعت الفيلم للمطبعة»; «الفيلم بيتعمل إزاي؟».

**«المطابع والورش»** (Ops can edit a house, Management can also delete it). 5.7 screens / 11 / 1 / 18 px
**[18]**, **[19]**; 1366: 3.3 **[37]**. «إضافة مطبعة أو ورشة»; the e-mail notice (Management's version names
`BREVO_API_KEY` and `MAIL_FROM` in Hostinger, `i18n-admin-tools.js:52`); the six houses («الإرسال: واتساب», «بتطبع ٨
منتجات», contacts, a note, «تعديل», «حذف»); «مين يطبع كل منتج»: «١٢١ منتج، منهم ١٠٠ من غير مطبعة أو ورشة», 13 group
chips, then «⚠ محتاجين مطبعة أو ورشة (١٠٠)», a row per product with «＋ مطبعة أو ورشة». No prices anywhere on it.

## 4. Findings

| id | screen / part | kind | what (one line) | evidence | roles | severity | effort | changes what he approved? | proposal |
|---|---|---|---|---|---|---|---|---|---|
| PR-01 | «فيلم DTF», the list and «ابعت الفيلم للمطبعة» | fault | Pieces of a cancelled order (POD-1003, «ملغي: ما اتدفعش») and of an unpaid order (POD-1025) are listed as «في الانتظار» and ticked by default; the server then refuses the whole film («الطلب ده اتلغى.», then «الطلب ده لسه ماتدفعش: علّمه مدفوع الأول.») without saying which piece, and the red message covers the send button. Any unpaid or cancelled DTF order blocks every film | **[17]** (5 of 5 ticked), **[68]** (toast over the button), `jobs3.log`, `jobs4.log`; `src/app.js:12313-12325` (`dtfOpen` checks only the item's status, not the order's payment or cancel), `public/js/admin.js:174` (new items start ticked) | Mgmt, Ops | high | small | no | List only paid, not cancelled pieces (or show the others greyed, unticked, with «مستني الدفع» / «اتلغى»); a refusal names the order and unticks it |
| PR-02 | «تجميع وشحن الطلبات» → order panel → «سجّل إنه اتشحن» | fault | After checking the last pieces «سليمة ✓», the card turns complete and offers «سجّل الشحن», but the ship box refuses: «لسه ما خلصش: ١. كاب (بيتعمل)…» (an old copy of the order); after reloading the page the same order ships | `jobs3.log` (POD-1010, POD-1008 refused), `jobs4.log` (both ship after reload) **[66]**; `public/js/admin.js:3114-3122` (`shipReady` reads the cached order), `:160` (cache filled once) | Ops, Mgmt | high | small | no | Load the order fresh before this check (or let the server decide, it already refuses unfinished orders: `notMadeYet`) |
| PR-03 | «الإنتاج», send / «استلمناها» / «سليمة ✓» | shorten | Every action is one piece at a time: a three-piece order took 26 taps, 5 fields and 14 scrolls, with three WhatsApp messages to the same house; the eight-piece order about 52 taps. Nowhere can several pieces be ticked | §2; `jobs3.log`; `src/app.js:11946` (one item per send, process step 7a) | Ops | high | large | no | Tick several jobs (one order or one house): one send with one message and one day, one «استلمناها» for a trip, then each piece checked |
| PR-04 | «الإنتاج», the whole page | reorder | One order's pieces are spread over four groups and the order view («تجميع وشحن الطلبات») sits about 8 phone screens down; to answer "what is next and who has it" for POD-1008 Operations scrolls 11 screens or opens each piece | **[02]** (POD-1008 in «مستني يتبعت», «عند المطابع والورش», «رجعت…», gathering); queue text `inv-texts/queue.360.ar.txt` | Ops, Mgmt | high | medium | the group order (#240 C2, 3 Dec; #42, 28 Nov; digest PR) | An order's line (pieces, where each is, next step) reachable from the top, e.g. the filter «طلبات مستنية قطعة» first, or order lines folded inside each group. Overlaps card 13 a (order panel pieces) |
| PR-05 | Job card, the send form | standardize | The form opens 976 px down the card (two panel-screens of specs and 6 file links first); the footer button «📤 إرسال للمطبعة/الورشة», same name as sending, closes the form (typed values are kept); the real send is a plain «إرسال» at the form's end | **[04]**, **[05]**, **[05b]**; `jobs2.log` ("send form still open after footer tap: 0"); `public/js/admin.js:1316-1318` | Ops, Mgmt | high | small | no | Open the card at the form when it was opened for sending; while it is open the footer button IS the send («ابعت لـ {house}»), disabled until a house and a day are set |
| PR-06 | «فيلم DTF» and «مستني يتبعت» | fault | Operations see the film form and «ابعت الفيلم للمطبعة» but are refused («الدور بتاعك مش فيه الحاجة دي. اسأل الإدارة.»); the same DTF pieces also sit in «مستني يتبعت» with «إرسال» and nothing on their row says "goes on a film" | **[61]**, `jobs3.log`; `src/roles.js:534` (no row for `/api/admin/dtf-film/send`, falls to Management only); POD-1010 rows **[30]** | Ops | high | small | no (route never decided; question 1) | Give Operations the film send (question 1), or hide the button with «الإدارة بتبعت الفيلم»; tag DTF rows «للفيلم» with a link to «فيلم DTF» |
| PR-07 | «الإنتاج» chip «متأخر» vs «عند المطابع والورش» tile, chip and menu badge | standardize | "Late" is two numbers: «متأخر ١» in «الإنتاج», «متأخر (٤)» and the menu badge 4 on «عند المطابع والورش», which counts "late or after the customer's day" | **[30]** (chip 1, badge 4), `inv-texts/housejobs.360.ar.txt`; `i18n-admin-house-jobs.js:17` («متأخرة أو بعد معاد العميل»), `:29` | Ops, Mgmt | medium | small | no | Two names on both screens: «متأخرة» (past the agreed day) and «بعد معاد العميل» (at risk); the badge says which |
| PR-08 | «الإنتاج», job rows and the card | wording | «رف» means two things on one row: the order's gathering shelf «رف ٢» and the warehouse's stock «📦 على الرف ٢٢، محجوزين ليه ١» (22 blanks in stock), even on a job already sent | `inv-texts/queue.360.ar.txt` (POD-1019 at «السلام» still shows «على الرف ٢٢ … جاهز للصرف»); `i18n.js` `gather.shelf`; `i18n-admin-warehouse-out.js:16-20` (`wh.out.shelfFor`, `wh.out.waitShelf`) | Ops | medium | small | no | Stock line «في المخزن ٢٢، محجوز ليه ١»; keep «رف» for the gathering shelf only; hide the issue line once the blank went on the slip |
| PR-09 | «الإنتاج» row and card of a plan job (POD-1011, film step out) | state | A job sent as part of a plan has no «استلمناها» on its row nor in the card's plan cell; the card offers only a link «عند المطابع والورش» | `inv-texts/queue.360.ar.txt` (POD-1011 rows have no action), `jobs4.log` (plan buttons), **[09]** | Ops | medium | small | no | The same «استلمناها» / «سليمة ✓» in the plan cell and on the row |
| PR-10 | «الإنتاج» vs «عند المطابع والورش» | merge | The same jobs in two screens that disagree: 12 at houses vs «١٤ برة»; «فيه مشكلة: يتعاد» vs «فيها مشكلة»; steps by hand only in the second, «استلمناها» and the check in both; the help link to it is «تفاصيل كل مكان ←» | **[30]**, **[35]**; `i18n.js:1800`, `i18n-admin-house-jobs.js:176-178`; `admin.js:1696` | Ops, Mgmt | medium | medium | the board of its own (`37b51b0`, 30 Nov) | Say the split in the names: «الإنتاج» to act, «عند المطابع والورش» to follow and chase; same counts (jobs), same words |
| PR-11 | «عند المطابع والورش», job panel | shorten | Steps move one per tap and save (sent → received → being made → ready: 3 taps, the third needs a scroll), the panel's actions sit at its bottom, and the screen itself is behind «المزيد» on a phone (2 taps) | `jobs2.log` (7 taps for POD-1014), **[53]**, **[64]** | Ops | medium | small | the five-step bar (#123, 30 Nov) | Tap the step heard on the bar itself (one tap, Undo); the actions at the top of the panel |
| PR-12 | «الإنتاج», length | disclose | 10.8 phone screens, 22 main-action buttons, 101 things to tap; the late filter alone is 1.1 screens | **[02]**, `inv.log`; atlas Management 11.24 | Ops, Mgmt | medium | medium | the group order stays (#240 C2) | Groups folded to their heading and count, the first non-empty one open; the chips stay as today |
| PR-13 | «المراجعة», one design | state | Approve gives no word of where the job went (the card disappears); «اطلب تعديلات» in the fixed bar fails until a note is typed in a box two screens up | `jobs.log` (no toast after approve), **[50]**, **[51]**; `admin.js:4296-4304` | Ops | medium | small | no | After approve a toast «اتنقلت لـ مستني يتبعت» with «تراجع»; «اطلب تعديلات» opens the note box, focused, with its own send |
| PR-14 | Gathering card and «قائمة التعبئة» | state | «لزقها لي» shows only inside the wrap's size text («… · لزقها لي على كوباية من نفس الأوردر»); nothing says "stick this wrap on that glass" or records it was done; the list's ticks are not saved | **[11]** (POD-1017); `admin.js:1747-1775`; process E23 | Ops | medium | small | no (#271 open on the packing list) | A line on the card and the list: «الزق الستيكر على الكوباية دي قبل التغليف», a tick that is saved |
| PR-15 | «المطابع والورش» | move | The lead promises «وقدامك السعر والمواعيد», but no price is on this screen nor a link to where it is set (a house's price list is in «الموردين والمطابع والورش», a money screen); Operations never see amounts, so for them the promise is wrong | `inv-texts/houses-mgmt.360.ar.txt` line 51; `i18n-admin-tools.js:57` (`pr.lead`); digest "Operations never sees amounts" | Mgmt, Ops | medium | small | no | Each house: «قايمة الأسعار ←» to its page in «الموردين والمطابع والورش» for those who may see amounts; Operations' lead without the price |
| PR-16 | Send by WhatsApp | state | The job is marked "sent" when WhatsApp was only opened; the person must remember to press send there | **[67]** («اتفتح واتساب… اضغط إرسال هناك»); process step 7a | Ops | medium | medium | no | The job stays «اتفتحت رسالة: اتبعتت؟» until a tap «أيوه اتبعتت» (one tap) |
| PR-17 | Send form, «الإرسال عبر» | state | Before a house is picked both ways read as missing: «الإيميل (مفيش إيميل)», «واتساب (مفيش رقم)» | `inv-texts/sendform-full.txt`; `admin.js:1248` | Ops | low | small | no | Show «الإرسال عبر» only after a house is picked |
| PR-18 | Send form, «الملفات المرسلة» | disclose | Six file ticks, all on, repeat the file links above; with the blanks block the form is 2006 px | **[05]**; `jobs2.log` | Ops | low | small | no | Fold to «٦ ملفات ✓ · غيّر» |
| PR-19 | Job card on a phone | other | Fixed header and footer leave 388 to 629 px of 780 for the card; the late card shows 388 px **[41]** | `inv.log` (panel body heights) | Ops | low | medium | the side panel (#67 decision 2) | A one-line header once scrolled |
| PR-20 | «المطابع والورش», house card | wording | «بتطبع ٨ منتجات» for every house, the CNC and embroidery workshops too | **[19]**; `i18n-admin-tools.js:16` (`tl.h.prints`) | Mgmt, Ops | low | small | no | «بتعمل ٨ منتجات» |
| PR-21 | «مين يطبع كل منتج», bulk action | wording | «شيل مطبعة من كلهم» / "Remove a printer from all": «مطبعة» alone where workshops are meant | `i18n-admin-tools.js:85` (`pr.bulkRemove`) | Mgmt, Ops | low | small | no | «شيل مطبعة أو ورشة من كلهم» / "Remove a printer or workshop from all" |
| PR-22 | Job card, specs | wording | «طريقة الطباعة (للمطبعة/الورشة)» and «ملفات الطباعة» on CNC, engraving and embroidery jobs | `inv-texts/06-card-late-away.360.ar.txt` (CNC job); `i18n.js:2089`, `:2092` | Ops | low | small | no | «طريقة الشغل» / «ملفات الشغل» (or by the job's kind) |
| PR-23 | Job card, tags | wording | One card says «متأخر» (tag) and «متأخرة: معادها كان…» (line) for the same job | **[06]**; `i18n.js:1809` | Ops | low | small | no | One form, «متأخرة» |
| PR-24 | «المراجعة», print check | wording | The warning quotes with “ ” in Arabic («الصورة “” دقتها ٩٦ DPI…»); the name was empty in the test data | **[14]**; `i18n-review.js:77` | Ops | low | small | no | «الصورة «{name}»…», and no quote marks when there is no name |
| PR-25 | «الإنتاج», help link | other | «تفاصيل كل مكان ←» is 109 × 15 px | `inv.log` (smallest target) | Ops | low | small | no | A 44 px link, or drop it: the house name on each row already opens the screen |
| PR-26 | «المطابع والورش», e-mail notice | remove | Management sees the setting names `BREVO_API_KEY`, `MAIL_FROM` and Hostinger at the top of the screen, above the houses | **[19]**; `i18n-admin-tools.js:52` | Mgmt | low | small | no | Keep one line «الإرسال بالإيميل مش شغال، بيتبعت واتساب»; the setting names in a fold |

Severity count: 26 findings: high 6 (PR-01 to PR-06), medium 10 (PR-07 to PR-16), low 10 (PR-17 to PR-26).

## 5. What works well and must stay

1. **The check toast**: «اسم مكتب خشب خلص. حطّه على رف ٢. طلب ١٠٠٨: ٣ من ٨ خلصوا.» with «تراجع»; at the last piece
   «طلب ١٠١٠ كمل: ٣ من ٣، جهّزه للشحن.» (`jobs3.log`). It says where the piece goes and how far the order is.
2. **The new job rows (#251)**: three short lines, the order number and the house name as links, late in red with
   both days **[02]**. Read fast, one main button each.
3. **The send panel's comparison and the customer's day**: each house with jobs out, on-time share, last time;
   «العميل لازم يستلم …» beside the agreed day; and since #261 the blanks slip in the same send («إرسال مع إيصال الخامة
   السادة (قطعة واحدة)»), one step instead of two **[67]**.
4. **«عند المطابع والورش» as a chasing board**: by house with its record, «بعد معاد العميل» before it is late, a
   ready WhatsApp message («اسألهم» / «فكّرهم»), «غيّر المعاد» in one dialog **[65]**, the sample in the panel.
5. **«المراجعة»'s fixed decision bar** on a phone (approve main, ask for changes second) and the paid pill with paid
   first (#257) **[14]**, **[13]**. And the redo dialog with «على حساب مين؟» defaulting to the house **[57]**.

Also good: the 15-second redraw keeps the scroll place and what was typed (`jobs2.log`); a sample not yet fine greys
«استلمناها» with its reason.

## 6. Questions only the owner can answer

Checked against the digest (§1 PR, HO; §3; §4): none of these was answered.

1. **May Operations send a DTF film themselves** (today only Management can, though Operations see the button and
   are refused)? Recommendation: **yes** (they send every other job; PR-06).
2. **May one send carry several pieces of the same order to the same printer or workshop**, in one WhatsApp message
   with one agreed day? Recommendation: **yes** (PR-03: a three-piece order from 26 taps to about 14).
3. **When only one printer or workshop is set to make a product, may it be picked already in the send panel?**
   This changes what he approved («none ticked before you pick», #143, 1 Dec). Recommendation: **yes, only when there
   is exactly one** (saves one tap and a scroll on every such send; the four sends walked today all offered one house).

## 7. Ways to reorganize this part

**A. Order first.** «الإنتاج» lists orders, each with its pieces and where each is (to send, at which house since
when, back, on the shelf), and the next action for the order: «ابعت الباقي», «استلمناها», «افحص», «سجّل الشحن».
«عند المطابع والورش» stays the chasing board. Saves: the three-piece order from 26 to about 14 taps (one send of
3 pieces = 4, one trip back = 1, 3 checks, ship 4) and the scrolling to find rows; answers "what next, who has it"
without opening pieces. Large effort; changes the approved group order (#240 C2).

**B. Keep the groups, add ticks.** Each group gets «اختار» (select): tick jobs, then one action for all (send to one
house, came back, fine). Groups fold to their heading. Saves: three-piece order to about 16 to 19 taps; eight-piece
from about 52 to about 25; the page from 10.8 screens to about 2 with one group open. Medium effort; no approved
order changes.

**C. One screen to act, one to follow.** «الإنتاج» keeps only what needs a tap from us now (to send, came back
today, to check, to ship); everything simply "out" lives in «عند المطابع والورش», with the steps moved on the bar in
one tap and the same late counts. Saves: «الإنتاج» from 10.8 to about 5 screens (the 12 "away" rows leave it), one
definition of late, and 2 to 3 taps per step move. Medium effort; changes where «عند المطابع والورش» rows show
today (#240 C2 group 2).
