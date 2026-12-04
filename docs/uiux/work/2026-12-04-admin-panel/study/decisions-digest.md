# Decisions digest: what the owner approved or decided about the dashboard

Task 2026-12-04-admin-panel. Checked 4 Dec 2026, 12:50 Cairo, against the issues, the decision files and today's code (`13c7d58`). Read this INSTEAD of `ledger-history.md`. How it was checked: `verify/ledger-history.md`.
"He" is the owner («الإدارة», Management). `#67 C2` = comment 2 on issue 67 (a chat's record of his words). D-n = `docs/accounting/decisions.md`; W-n = `docs/warehouse/decisions.md`; N-n = `docs/no-inhouse/plan.md`; "card n" = `../2026-12-04-owner-questions/owner-decisions.md`. A short hex code is a commit message. Dates are 2026.
**[A]** = he approved or decided it. You may propose changing it only when marked **"changes what he approved (what, date, source)"**. Never call it a fault.

## 1. Approved and binding, by area
### All areas: the look, the frame, who sees what
- [A] Today's look stays: same colours, fonts, radii, buttons; "Only the structure changes". He turned down three bolder looks. (#67 body, 29 Nov; `docs/uiux/review-2026-11-28/README.md`, 28 Nov)
- [A] The 29 Nov redesign, whole: "I like the redesign", "Yes for all" (24 screens, 207 pictures, built in five stages). No real control, required step or safety check is removed. (#67 body, C1–C5; `SCREENS-BRIEF.md`)
- [A] Shared parts on every screen: one toolbar (search, chips, one main action), list rows, tags, a toast with Undo, in-page dialogs only; side panels for an order, a job, a product; lists first, forms behind "+". (#67 body, 29 Nov)
- [A] Phones: 360 px, no sideways scroll, controls 44 px or taller, right to left mirrored (`SCREENS-BRIEF.md`, 29 Nov). Light only, no dark mode (card 3); Arabic in two weights (card 9); hint grey `#646b7a` (card 6, live #258). All 4 Dec.
- [A] Lists in two shades: "easier to the eyes, one row and one row with a different colour" (#67 C3, 29 Nov). Always Cairo time (#64, 29 Nov). English times with am / pm (#183, 2 Dec).
- [A] Who sees what: Operations never sees amounts. Finance: wallets read only, never a person's pay, may confirm payments. Catalogue: selling prices locked. Marketing: no costs, profit or books. Storekeeper: quantities only unless Management ticks more. (`b5c177d` 25 Nov; #67 decision 6; #68 C1 29 Nov; D-7, #139 C1 1 Dec; W-14 2 Dec)
- [A] Management only: selling prices, customers' credit, the team, the places, payroll, the decision on a returned piece, backups. A team member's catalogue or money change waits in «الموافقات». (`de9a63c`, `b5c177d` 25 Nov; #30 C2 28 Nov; #202 C21 3 Dec)
- Build quality he set: check the biggest case; a button's words never break inside a word (#145, `7d8c54b`, 1–2 Dec). A money box never saves "1,5" silently: it asks «قصدك ١٫٥٠ ج.م.؟» (#76 C2, 29 Nov).
### SH: menu, phone bar, «اليوم», search
- [A] A side menu in groups; each role sees only what `src/roles.js` allows. Group names: «الطلبات», «أدوات الإنتاج», «الكتالوج», «الفلوس», «الإدارة والإعدادات» (#67 body, 29 Nov) and «التسويق» (his decision 7, #139 C1, 1 Dec).
- Today's menu for Management: «اليوم», then 23 entries in six groups, in this order (`public/admin.html`; `admin.js` `applyShell`):
  - «الطلبات»: «الإنتاج», «عند المطابع والورش», «المراجعة», «كل الطلبات», «مشاكل العملاء», «حسابات العملاء», «الإحصائيات»
  - «أدوات الإنتاج»: «فيلم DTF», «المطابع والورش», «المخزن»
  - «الكتالوج»: «المنتجات», «تصميمات جاهزة»
  - «التسويق»: «التسويق», «الكوبونات»
  - «الفلوس»: «الحسابات», «الموردين والمطابع والورش», «الخزنة والبنوك»
  - «الإدارة والإعدادات»: «الموافقات», «الفريق والصلاحيات», «سجل النشاط», «طلبات الحقوق», «الافتتاح الخاص», «النسخ الاحتياطي»
- [A] His menu decisions since 29 Nov: «الكوبونات» moved into «التسويق» (#139 C1, 1 Dec). ONE «الحسابات» for the daily money and the books (#142 C2, C4, 1 Dec). «صندوقي» and «مرتبي» are cards on «اليوم»: "No new menu items" (#142 C4). Finance's stock screen moved into «المخزن» (answer 19, W-19, 2 Dec); the older entry «المخزون» is hidden for whoever sees «المخزن».
- [A] «عند المطابع والورش» is its own entry, with a late-jobs badge and a stopwatch icon ("yes send it", #122; `37b51b0`, 30 Nov). «مشاكل العملاء» has an open-reports badge (#90, 30 Nov). «الفلوس» holds «الموردين والمطابع والورش» and «الخزنة والبنوك» (`780817d`, 29 Nov). The logo opens the website, «لوحة التحكم» opens «اليوم» (`d18adce`, 30 Nov).
- [A] «المخزن» sits in «أدوات الإنتاج» after «المطابع والورش», as in picture wh-1, approved with the warehouse pictures (#202 C3, 3 Dec; `docs/warehouse/pictures/wh-1-home-ar-1366.png`). That picture shows today's whole menu down to «الكوبونات»; the menu was not the question he was asked.
- No words of his on WHERE «الإحصائيات» and «مشاكل العملاء» sit in the menu: the records approve the screens (`377a704`, `ded1e7b`).
- [A] Phone bar: the role's four daily screens, and «المزيد» opening the rest as a sheet (#67 body, C1, 29 Nov). Management and Operations: «اليوم», «الإنتاج», «المراجعة», «كل الطلبات». Catalogue: «اليوم», «المنتجات», «تصميمات جاهزة». Finance: «اليوم», «كل الطلبات», «الحسابات», «الخزنة والبنوك» (his change, #75, 29 Nov).
- Marketing's bar («اليوم», «التسويق», «الكوبونات») and the storekeeper's («اليوم», «المخزن», «الإنتاج») came with the roles (`admin.js:443`). No record that he saw them, or «اليوم» for these two roles.
- [A] «اليوم» is each role's home: "needs you now" cards that open the filtered list, a few numbers, the latest orders, shortcuts. Operations sees no money, Finance only money, Catalogue its own work (#67 body, 29 Nov).
- [A] On «اليوم» since: the quiet cards fold into «✓ كل ده تمام دلوقتي (N)»; a complaints card (#90, 30 Nov). The «الأرقام» card: no amounts, opens «الإحصائيات» (`8a828da`, 30 Nov); one line on phones ("the third" option, #129, 1 Dec; Catalogue's too, #134). Cards «معادها بعد معاد العميل» and «عينات وصلت» (#123, 30 Nov). Finance's cards (`7a7a972`, 29 Nov).
- [A] «اليوم» after no printing in house: no box of pieces "being made"; «طلبات جديدة» counts only orders with nothing sent (#240 C2, 3 Dec). Two "running low" cards, blanks and production supplies (#202 C17, 3 Dec). «مرتجعات مستنية قرارك» for Management only (#202 C22, C23, 3 Dec). A shipped order past its day shows under «طلبات متأخرة» (#93 C2, 30 Nov).
- [A] One search box on every screen: orders, customers, products (#67 body). «كل الطلبات» search also finds product codes (#150, 1 Dec).
### OR: orders, the order panel, customer problems and accounts
- [A] An order is ONE side panel with all its real buttons; «سجّل الشحن» opens it in place (#67 body, small call A, 29 Nov). «التفاصيل والملفات» opens inside it, read only, with «ارجع للطلب» (`397e674`, 2 Dec). «صفحة العميل» opens a 30-minute team view with no amounts for roles without them (`f5c5111`, 25 Nov).
- [A] The payment box lives in the order's panel: the screenshot, the amount due, the time left, "Amount received", a line saying what will happen. A line above the filters of «كل الطلبات» for transfers to check; state pills (#30 C2, 28 Nov). The screenshot is read for the team; «استخدم المبلغ ده» only fills the box (`19553a4`, 30 Nov).
- [A] A recorded amount cannot be corrected: the person confirms once more; more than 5% over by a team member waits in «الموافقات» (#30 C2). Who confirms: Management and Finance: "Finance role is enough" (#68 C1, 29 Nov).
- [A] The payment cycle: an unpaid order is held (24 hours "for now", a setting); less than the total: it waits with a fresh hold; more: the extra is credit; the delivery date counts from confirmed payment; the customer cannot cancel after paying (#30 C1, 28 Nov).
- [A] Wallets: only Management adds or corrects, with two buttons «زوّد الرصيد» / «نقّص الرصيد» (#67 decision 6, small call J). Credit by mobile is hidden until the mobile is confirmed, labelled «بنفس رقم الموبايل، ومش متأكدين إنه صاحب الحساب» (#57 C5, C9, 29 Nov–1 Dec).
- [A] «كل الطلبات»: one toolbar, state chips with counts, rows ending with the state and «افتح الطلب», no «الإشعارات» column (#67; #74, 29 Nov). Product codes: always three parts, under each size on the job card and in the order panel; customers never see them (#136, #137, #150, 1 Dec).
- [A] A team member's cancel or refund waits for Management (#9 C2, 28 Nov). Every order is marked delivered in the end (#93 C2, 30 Nov). Built rule, no words of his: ship or deliver is refused while any piece is not done (#245 C4, 3 Dec).
- [A] «مشاكل العملاء»: «رد على واتساب» is the main action; «اقفلها من غير إجراء» is a link that asks «ليه؟» (#90, 30 Nov). Order numbers as «POD-1004» (#77, 29 Nov). "Make it again" stays «بنعملها تاني» until the new piece ships (#80 C1, 29 Nov).
### PR: «الإنتاج», the job card, «المراجعة»
- [A] One name, «الإنتاج», in the menu and as the page title (#67 decision 1, 29 Nov).
- [A] The groups, in today's order: «مستني يتبعت», «عند المطابع والورش», «رجعت ومستنية الفحص» (the three names: "yes for all", #240 C2, 3 Dec), then «تجميع وشحن الطلبات» (#42, 28 Nov), then «مستني الدفع» LAST, its count at the top jumping to it (#67 decision 3, 29 Nov; see section 7). No «ابدأ / خلص».
- [A] The buttons at the top are filters: «الكل» first, the pressed one marked, «اعرض الكل»; late shows the day it was due (`e3a5fb4`, 30 Nov).
- [A] Job rows: tags «⚡ سريع» and «متأخر» only; plain lines; the order number opens the order; the printer's or workshop's name opens «عند المطابع والورش»; the group's name is not repeated; express and late first ("Yes for the new production rows", #251, 4 Dec, live).
- [A] The job card is a side panel: the files one tap away, the recommended file first, the address folded, no payment line, the picture enlargeable (#67 decision 2, small call G). One «موصى به» per labelled group of files (#160, 2 Dec). A lantern job shows «ملف الورشة كامل (ZIP)» first (#84, 29 Nov).
- [A] Every job carries its kind: «طباعة / حفر / قص ليزر / CNC / تطريز» (#4 C7, C10, 29 Nov). A job can be split into parts and steps at different places (`006c02f`, 30 Nov); a names list is split with it (#119 C2, 1 Dec).
- [A] Under each paid piece: the warehouse's line and button (W-69, pictures wh-4 and wh-5, 3 Dec). «على حساب مين؟» when a job is made again: the printer or workshop by default, "ours" only by Management (N-3; #202 C15, 3 Dec).
- [A] Gathering: every row shows the order's progress and its shelf «رف»; «تجميع وشحن الطلبات» lists orders, complete (one ship button, «قائمة التعبئة») and waiting (#42, 28 Nov).
- [A] «المراجعة»: two parts, «مستنية مراجعتك» and «مستنية العميل»; approving asks «وافق برضه؟» when the check found problems (#67 decision 7). Review comes before payment; paid cards first, with «مدفوع» / «مستنية الدفع» (card 2, 4 Dec, live #257).
- [A] A job whose customer accepted a design warning goes to Review first (#39, 28 Nov). An approved job can be sent back to Review, and a photo can be replaced there (`1105b5a`, `9ad743e`, 25 Nov). A "sample first" job says so on the job itself, with no separate sample step (choice A, #35 C1, 29 Nov).
### HO: printers and workshops
- [A] «عند المطابع والورش» is a board of its own: count tiles, chips, search, jobs grouped by printer or workshop with its record, a five-step bar, one action per row, the job in the shared side panel (`37b51b0`, 30 Nov). Step words: «استلمناها», «سليمة ✓» / «فيها مشكلة», «جاهزة للاستلام» (#123, 30 Nov).
- [A] Several printers and workshops per product; none is "main", none ticked before you pick; set per product, no group lists; the send panel compares them (#143, 1 Dec; it replaced his 29 Nov choice by group). Each product shows its photo, its name links to it (#143 C1).
- [A] That list is folded by product group for reading only, with «⚠ محتاجين مطبعة أو ورشة (N)» first ("Both yes", #157, #158, 1–2 Dec). Its title «مين يطبع كل منتج» is the 29 Nov picture's.
- [A] Price lists by making method (`0fb2bcb`, 30 Nov). Embroidery cost is separate and set in the dashboard (#159, 1 Dec). Pack quantities read «٣ باكوهات (٣٠٠ نسخة)» on the work plan and the board (#118 C3, 1 Dec).
- [A] «فيلم DTF» is kept, as a film SENT to a DTF printer: the agreed day, a note, «شوف الفيلم PDF», then «اختار ورشة الكبس» (N-4; #240 C2, C3, 3 Dec).
### WS, WM: «المخزن»
- [A] A storekeeper role «المخزن» whose ticks Management sets; the 21 answers stand (#202 body, 2 Dec). The parts as drawn: «الرئيسية», «الأصناف», «استلام», «صرف», «الورش» (named «المطابع والورش» since #261), «جرد», «قائمة الشراء», «ملصقات QR», «التقارير»: "Yes to ur recommendations for now" (#202 C3, 3 Dec).
- [A] Several places of ours: «التحويلات» shows only with two places or more; «⚙️ الأماكن» is Management's; places are ticked per person (#202 C9, C11; W-82, W-90, 3 Dec).
- [A] Every stock item has a saved kind, never guessed: «خامة سادة», «مستلزمات إنتاج», «تغليف», and «منتج جاهز (مرتجع)» from returns only ("Main chat's 4 kinds", #202 C19; W-95, 3 Dec). One blank per product (#230, 3 Dec).
- [A] Production supplies go to a NAMED printer or workshop and count as used that day ("Used on hand-over", #202 C19, 3 Dec). No «غرفة الطباعة». A returned piece: Management alone decides, kept or waste (#202 C21–C23, 3 Dec).
- [A] No printing in house, the warehouse's part: 16 proposals and 11 screens, "Yes, approved" (#202 C14, W-93, 3 Dec), live since #261. Its words for printers and workshops: "Keep the ui/ux wording" (#261 C1, 4 Dec).
- [A] Phones: the open tab slides into view with arrows; the lead text sits behind «ⓘ» ("Yes 1 to 4", #229, 3 Dec). Finance keeps bills, prices and the stock value; Operations sees quantities only (W-19, W-24, 2 Dec).
### MD: daily money and «الإحصائيات»
- [A] «الحسابات», four daily parts: «الأرباح والطلبات», «الأسعار والتكاليف», «المصروفات», «إعدادات التوصيل والدفع»; paid and not paid lead; one Save bar in prices (#67 body, small calls C, F). Finance proposes delivery prices, Management's own change applies at once (#67 decision 5; #16).
- [A] Sales and profit count an order only once it is paid; «لسه ما اتدفعش» is its own line (card 1, 4 Dec; live #260, D-74). The two views of profit are both kept (D-4, 1 Dec). Profit is marked «تقريبي» when costs are missing, in «الإحصائيات» too (#126 C1, 1 Dec).
- [A] «الإحصائيات»: totals against the period before, four ready lists, each product's trend, an Excel file; counts for all who see orders, money only for those who see amounts (`377a704`, 30 Nov). The default period stays «الشهر ده» ("Owner's choice", #123 C1, 1 Dec).
### BK: the books, cash and banks
- [A] The books are a second row of tabs inside «الحسابات» (#142, 1 Dec). On phones: THREE tabs and «المزيد» on one line, the open tab always among them (#229 point 4, 3 Dec: it replaced "the 4 most used" of 1 Dec). Row 1 folds to one line while a books tab is open, the lead behind «ⓘ» ("Send 1 and 2", #186, D-59, 2 Dec).
- [A] Payroll is Management's only; Finance sees one salaries total (D-7, 1 Dec). Sub-boxes for the staff Management chooses; a box expense over 5,000 needs approval; «ابدأ الدفاتر من جديد» wipes both parts (#142 C1–C4). «+ أصل جديد» stays, and bills get «ده أصل (ماكينة)» (#142 C9–C13, 2 Dec).
- [A] «الخزنة والبنوك»: each place's balance, every movement, counts (`780817d`, 29 Nov). A team member's money move over the limit (EGP 5,000, set by Management) waits, as a grey row «مستني موافقة الإدارة» in no total; the limit sits behind «ⓘ حدود الموافقة» (#75, 29 Nov).
- [A] Work in progress is account 1320 ("Yes 1", #184, D-57, 2 Dec). The books take the typed estimate at shipping ("Books take the estimate", #249, D-75, live 4 Dec). A bill's difference with what was counted is a line in «مستني منك» (#202 C4, 3 Dec).
### PY: what we owe
- [A] «الموردين والمطابع والورش»: suppliers and every printer or workshop as accounts; bills, payments, returns; statements with a running balance, Excel, print and a read-only WhatsApp link (`780817d`, 29 Nov). Statement columns without «(مدين)» / «(دائن)» (#75, 29 Nov).
- [A] A printer's or workshop's account has only «سجّل فاتورتهم»; a third choice «مش موافقين على الفرق»; additions over the limit wait for Management ("yes for all", #240 C2, D-72, 3 Dec). A bill line that is not a stock item asks «نوعها» on the line ("Ask on the line", #202 C24, 3 Dec).
- [A] The bill reader: for the payables permission only; its later phases are approved too ("Send main chat later phases as well", #103, 30 Nov).
### CA: catalogue
- [A] «المنتجات»: 50 at a time, «محتاجة نظرة» chips, «وقف البيع» in the row's "⋯" (#67 small call B). The editor in six groups with Save in view; Catalogue's prices locked, with «ابعت للإدارة» (#67 body, 29 Nov).
- [A] «تصميمات جاهزة»: a gallery; pause, bring back and remove for many at once with Undo; "tick all" acts after one question (#67 small call H). A grey loading tile ("2a", #110, 30 Nov).
### MK: marketing
- [A] «التسويق»: one screen with inner tabs, for Management and a «التسويق» role; ten pictures approved (#139 C1, C2, 1 Dec). On phones the open tab slides into view with arrows ("Yes for all", #183, 2 Dec). «طريق الشراء» counts a path (#170, 2 Dec).
- [A] «الكوبونات»: the list first, a short form behind «+ كوبون», «حدود وشروط» folded, pausing asks first (#67 small calls D, E, 29 Nov).
### AD: management and settings
- [A] The six settings screens share one pattern; role cards say «بيشوف» / «بيعمل» / «ممنوع» (#67 body, 29 Nov). Six roles today: Marketing (1 Dec) and the storekeeper (2 Dec) were added to the four.
- [A] Everything that waits for Management is in «الموافقات»: the team's requests, and the warehouse's decisions (count differences, gaps, waste) as cards that count on its badge (W-53, W-71, 3 Dec).

## 2. His standing rules that bite on the dashboard
- Payment: prepayment only, Vodafone Cash or InstaPay for now. No cash on delivery in any screen, filter, state or text (removed 1 Dec; `CLAUDE.md`).
- No printing in house (3 Dec): everything is made at a printer or workshop and comes back to us to be checked, packed and shipped. No screen may assume our own machines. The one handwork at our place: «لزقها لي», at packing (`CLAUDE.md`; N-1 to N-8).
- Nothing is made without a customer's order: "No, never" (3 Dec; `CLAUDE.md`; #202 C19). A house's mistake is charged to the house by default (N-3).
- Three kinds of stock, never under one word: «خامات سادة» (blanks), «مستلزمات إنتاج» (production supplies), «تغليف» (packaging). No plain «خامات» or "materials". A ready-made piece exists only as a returned item, «منتج جاهز (مرتجع)» (3 Dec; `CLAUDE.md`).
- Wording: «مورد / الموردين» only for sellers; makers are «المطبعة / الورشة», «المطابع والورش», never only «مطبعة» where workshops are meant (30 Nov; `CLAUDE.md`). «الإدارة», never «صاحب الموقع»; «العميل», never «الزبون»; «الموقع», never «المتجر»; never «محل»; «واتساب» (28 Nov; #41; `docs/uiux/README.md`).
- Making words: team texts are neutral («مستني يتبعت», live #259). "Produced", «بينتج», is for five customer texts only ("Only the 5 from #246", 3 Dec): do not copy it into team texts.
- The two protected Management accounts (`src/owners.js`) show no buttons in «الفريق والصلاحيات»; the server refuses any change to them (30 Nov; `CLAUDE.md`). By design, not a fault.
- A picture first, code only after his yes (30 Nov). Pictures come from this account; all code stays with the main chat (4 Dec; `CLAUDE.md`; #252).
- One answer per decision: check this digest, the issue and `CLAUDE.md` before any question to him; two different answers are shown to him, never picked from (30 Nov; `CLAUDE.md`).
- Ask him before sending anything to the main chat (28 Nov). What is sent carries everything he approved, pictures included: "They should see all what I approved. Always do that" (29 Nov; `docs/uiux/README.md`). The 1 Dec exception for a `[MERGE]` that only builds what he approved is the «marketing» chat's (#139 C5), not ours.
- Think every flow through as a whole cycle: "less, more, late, missing, cancelled" (28 Nov; `docs/uiux/README.md`). Paid credits: always ask first (28 Nov; `CLAUDE.md`).

## 3. Do not ask him again
- The Marvel licence (`CLAUDE.md`, 27 Nov). Who owns the designs he sends: "I OWN THE DESIGNS I SEND YOU. NEVER ASK AGAIN." (#176, 2 Dec).
- The WhatsApp code and the payment company: "Dont keep asking me those 2 questions" (29 Nov; `docs/uiux/README.md`). Do not list them as pending either.
- The three redesign options of 28 Nov, and the phone's "same design on more products" icon button (#110, 30 Nov): do not raise them.
- Express "2 working days" on every product (#161, 2 Dec; site-study answers, 4 Dec). The home tile «توصيل خلال يومين» (card 7, 4 Dec).
- The marketing plan's decisions, and the WhatsApp button on the site, which is a yes (#139 C1, C4, 1 Dec). The accounting answers (#142 body, C2, 1 Dec). The warehouse's 21 answers (#202 body, 2 Dec).
- Making for stock (#202 C19, 3 Dec). The two views of profit and the work-in-progress account: not reopened by #260 (D-4, D-57).
- Whether to do card 13's five design tasks: he said yes (4 Dec). Only the ORDER inside «الإنتاج» goes back to him, as a picture (section 7).

## 4. Declined
- Three bolder redesigns (28 Nov). Dark mode, for now (card 3, 4 Dec). «يومين عمل» on the home tile: "No" (card 7, 4 Dec).
- A payment-confirming permission of its own: "Finance role is enough" (#68 C1, 29 Nov). A "never free" tick for delivery: "leave it as it is" (#47 C4, 29 Nov).
- Printers chosen by product group: "There are no group lists any more" (#143, 1 Dec). A labelled "more products" button on phones (#110, 30 Nov).
- Ready-made pieces added or bought by hand; a «غرفة الطباعة»; stock jobs (#202 C19, C21, 3 Dec). Cash on delivery (1 Dec).
- VAT and tax numbers in the finance screens: "Nothing about VAT or tax numbers for now" (`780817d`, 29 Nov).
- Another wording for «الزيادة اتحفظت رصيد لطلبك الجاي» (#98 body). A different default period in «الإحصائيات» (#123 C1, 1 Dec).
- Shop side: the header search reaching ready designs (#29 C1, 29 Nov).

## 5. Live since this morning (4 Dec; study them as built, do not raise them again)
- #251 (08:27, `49d110b`) «الإنتاج»: the new job rows, as in section 1 PR. A late job's row is about 220 px on a 360 px phone. The group order did not change.
- #257 «المراجعة»: «مدفوع» / «مستنية الدفع» on each card, paid first then oldest, sub-line «المدفوع الأول، وبعده الأقدم.» The customer's order page says «✓ تصميم جاهز».
- #259 every dashboard screen: the "print queue" texts say «مستني يتبعت»; Finance's role line is «(إرسال للمطابع والورش، وفحص، وشحن)»; the activity log says «الإنتاج».
- #260 (D-74) «الحسابات», «الإحصائيات», the «الأرقام» card: unpaid prepaid orders are out of sales, costs and profit; new line «لسه ما اتدفعش». The words «… طلبات مدفوعة» and «مش محسوبين في المبيعات ولا في الربح» are drafts, open to the UX designer.
- #256 wording («المطابع والورش», no plain «خامة») in the role ticks, the activity log, Finance's chips; phone Back closes the «المزيد» sheet first; a focus ring in the accent colour; «المخزن»'s two text links, 44 px; English «اليوم» cards fit 360 px; «كل الطلبات» at 1366: order and customer columns at least 220 and 200 px.
- #258 (06:41, `f5126ba`) every screen: the hint grey `--ink-3` is `#646b7a`. #255 (open): only `--muted` and `--danger` were defined; nothing visible.
- #254 shop only: «الكتاب مطبوع بالإنجليزي.»; a guest's orders join the account on the same browser with the same mobile. No dashboard screen changed.
- #261 (Warehouse chat, merged) «المخزن»: «مكان التسليم» (was «مكان الإنتاج»); the waste form is for damage with us only; a gap at a printer or workshop is charged to it, and only Management can make it our waste, from «الموافقات»; the tab «المطابع والورش»; about 60 texts say «المطبعة/الورشة».
- #261 the job's send panel: «الخامة السادة اللي رايحة معاها» makes the hand-over slip (it waits for the place's storekeeper to press «سلّم» when the sender lacks the tick). A job back with no slip is flagged «اتسلّم للمطبعة/الورشة من غير إيصال» on the order's card and in «المخزن».
- #249 (D-75) the books take the typed cost at shipping and correct it when the real cost arrives.
- QA fixes, 06:41 to 10:12: #247 an embroidery-only job is priced as embroidery; #248, #262 «جمّع واشحن» rows on a phone; #250 a bill line on a phone; #263, #269 gifts and kept returns in the books and the stock.

## 6. Sent or planned, and not built yet
- Card 13's five design tasks (his yes, 4 Dec; a picture of each before any code): a. the order panel shows where each piece is (spec: `../2026-12-04-order-panel-pieces/`); b. «الإنتاج» and waiting-for-payment (section 7); c. "couldn't load, try again" on lists; d. checkout errors (shop); e. phone Back between dashboard screens.
- By the issues, none of a to e is built: #251, #256 and #257 did other things (step 2e checks on screen). Today Back closes dialogs, sheets and open panels only (`public/js/common.js`, `backStep`; #141; #256).
- #255 items 1 and 2: the colour token names, file by file (nothing visible).
- #103: the bill reader's later phases (share from WhatsApp, QR, expense receipts, payment slips), approved 30 Nov. #102 phase 0, the trial on real bills, waits for him.
- #38 and #98 point 3 wait for the SMS code; #24 and #30 (card payment, the launch switch) wait for the payment company. Do not ask (section 3).
- Open with him today, not ours to ask: #266 (a real cost typed by hand in «الأرباح والطلبات» is never booked; two options); #267 (the «أخرى» estimate of a kept returned piece).

## 7. Open conflicts between two of his decisions (he decides; nobody here picks)
1. **Where «مستني الدفع» sits in «الإنتاج».** 29 Nov, decision 3: "«مستني الدفع» sits at the end of Production, with its count in the top row jumping to it" (#67 body). 4 Dec, card 13 b: his yes to a design task, "«الإنتاج» shows waiting-for-payment first, with the customer's name"; the card showed a BEFORE picture only, did not say that "last" was his own decision, and promised "Nothing is built until you approve each picture."
   Today it is the last of five groups, with no customer name, and its count is a chip at the top (`public/admin.html:202-222`; `admin.js:2040`). #251 and #257 did not touch it. The picture must show both orders and carry "changes what he approved (decision 3, 29 Nov, #67)".
2. **Guest orders.** 28–29 Nov: attach "by phone only together with the SMS check"; "neither interim change" (#38 body, C1). 4 Dec: yes to attaching on the same phone with the same mobile (site-study answer 3), live as #254 with a same-browser proof. The record does not show that he was reminded of the earlier answer. Do not widen it (for example by mobile alone) without showing him both.
3. **A long row of tabs on phones: two approved answers.** The open tab slides into view with arrows (Marketing #183; the warehouse #229). Three tabs and «المزيد», with a folding first row (the books: #229 point 4, #186). Making them one pattern changes one of the two: show him.
4. **Records that lag; not conflicts.** D-22 still says "four" (replaced by #229 point 4). "Check in dark mode" in `docs/handoff/qa-security.md:86` means the phone set to dark: the pages stay light (card 3; `reference/standards.md:14`). The title «مين يطبع كل منتج» sits beside a lead that says «مين بيعمل كل منتج» (`public/admin.html:346`).

## 8. Who owns which screens, and what is open on them
| Owner (account) | Screens and files | Open issues there |
|---|---|---|
| Main chat (main). It also merges, tests and deploys for everyone. | The shell, «اليوم», «الإنتاج», «المراجعة», «كل الطلبات» and the order panel, «مشاكل العملاء», «حسابات العملاء», «الإحصائيات», «عند المطابع والورش», «فيلم DTF», «المطابع والورش», «المنتجات», «تصميمات جاهزة», the daily part of «الحسابات», «الموردين والمطابع والورش», «الخزنة والبنوك», «الكوبونات», the six settings screens (`public/admin.html`, `public/js/admin.js`, `i18n.js`, `src/app.js`) | #255 (part built); #271 («قائمة التعبئة»); #38, #98 point 3, #24, #30 (waiting); #102, #103 |
| Warehouse chat (second) | «المخزن» and its parts; the send panel's blanks block; the warehouse's cards in «الموافقات» and on «اليوم» (`admin-warehouse*.js`, `src/warehouse*.js`, `src/wh-*.js`; lines marked `// wh:` in shared files) | #265, #267, #268; #212 to #227, #233 (3 Dec, never closed) |
| Accounting chat (second) | The books row of «الحسابات» (eight tabs); the «صندوقي» and «مرتبي» cards (`admin-books*.js`, `src/ledger.js`, `src/acct-*.js`) | #266 (his decision), #270 |
| Marketing chat (second) | «التسويق» (`admin-marketing.js`, `src/marketing*.js`) | none |
| Print shop; CNC & laser; Superhero licence (main) | No menu screen of their own: production rules and job files, lanterns and layered pieces, licensed collections (`src/licensed.js`), through the main chat's files | none on the dashboard |
| QA, Security, Code check (second) | They test and report; no screen | — |
| UI/UX (third, this account) | Designs and specs only, on `uiux/design-work`; never `src/` or `public/` | this task |

Source: `docs/handoff/README.md` and each chat's brief; the issues as read at 12:50 Cairo. 143 issues are open, but 116 of them carry a "live" or "fixed" comment and were never closed (#67 is one): an open issue is not an open decision.
