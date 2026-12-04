# Ledger: what the owner already approved or decided about the dashboard

Task 2026-12-04-admin-panel, groundwork. Written 4 Dec 2026 (Cairo) by the history-ledger specialist of the UI/UX
account. Read this before you call anything in the dashboard a fault, and before you move, rename or merge
anything.

## How to read it

- "He" is the owner. The dashboard calls him «الإدارة» ("Management").
- Every row names a source that I opened. "His words" holds text only where the source gives his own words in
  quotation marks. "—" means the source records the decision in the chat's words only.
- Every issue and comment on GitHub is posted through one login (`smah1064`), by the chats. So an issue is a
  chat's record of what he said, not his own typing.
- "#67 C2" is comment 2 on issue 67; "body" is the issue's first text. D-n is `docs/accounting/decisions.md`,
  W-n is `docs/warehouse/decisions.md`, N-n is `docs/no-inhouse/plan.md`.
- A commit named as a source means I read its message (through GitHub's read-only API), not its code.
- "Today" is the live branch `ccr-ca2b0d23-u6zfx5` at `384824a` (4 Dec, 04:00 Cairo). `public/` and `src/` on
  this branch are the same as that commit. I read the code; I did not run the site and did not open ebda3.me.
- A look that was built but never shown to him is not called "approved" here. Where I could not find a record
  that he saw something, the row says so.
- Area codes are the brief's: SH shell, OR orders, PR production, HO houses, WS warehouse stock, WM warehouse
  moves, MD money daily, BK books, PY payables, CA catalogue, MK marketing, AD admin; GEN general; WORD wording.

## 1. The 29 Nov redesign

### 1.1 What happened

| When (Cairo) | What | Source |
|---|---|---|
| 28 Nov | The dashboard review (findings A1 to A22 and four faults) goes to the main chat. His words: "send all and with explanation of everything". | #43 body; `docs/uiux/admin-review-2026-11-28/README.md` |
| 28 Nov | He looks at three bolder redesign options for the shop and does not like them: today's design is better for him for now. They are parked. | `docs/uiux/review-2026-11-28/README.md`; `docs/uiux/README.md` |
| 29 Nov, morning | The dashboard redesign is shown to him in two parts: the layout (7 pictures in `pictures/`), then every screen (24 screens, 207 pictures in `pictures-all/`, before and after, computer and phone). | `docs/uiux/admin-redesign-2026-11-29/README.md`, `PICTURES.md` |
| 29 Nov, by 12:44 (when #67 was opened) | He approves it. His words: "I like the redesign", then "Yes for all" (to sending it, to the UI/UX chat's suggestions on the seven open questions, and to sending the differences found). He wants it built "in stages". | #67 body |
| 29 Nov, 14:26 to 30 Nov, 12:23 (when the comments were posted) | The main chat builds five stages: 1 the layout (`fc92d42`), 2 Orders (`765412b`), 3 Money (`1262e0a`), 4 Catalogue (`cfbee23`), 5 Production tools, Management and settings (`ae6518a`). "With it, every stage of the redesign is built." | #67 C1 to C5 |
| 29 Nov | The differences between what was built before and what he had approved go out as #68 and are fixed (`1d8861d`). | #68 body, C2 |

Issue #67 is still open on GitHub although all five stages are live.

### 1.2 The principles he approved

From #67 body ("What he approved", point 1) and the redesign's `README.md`. `SCREENS-BRIEF.md` lists the rules
the screens were drawn by, under the heading "The owner's rules (binding)".

1. **Today's look stays.** Same colours, fonts, corner radii and buttons. "Only the structure changes."
   No new colours, no new fonts, no decoration.
2. **A side menu in six groups** on a computer, in place of the 16 tabs. Each role sees only what `src/roles.js`
   allows.
3. **On phones (under about 1000 px):** a bottom bar with the role's four daily screens, and «المزيد» ("More")
   opening the rest as a sheet.
4. **«اليوم» ("Today") for each role:** "needs you now" cards that open the filtered list, a few numbers, the
   latest orders, shortcuts. Operations sees no money. Finance sees only money. Catalogue sees products and
   designs, plus its waiting requests.
5. **One search box on every screen:** orders, customers, products.
6. **Side panels instead of unfolding inside lists:** an order, a job's details and files, a product.
7. **Shared parts on every screen:** one toolbar (search, chips, one main action), list rows, tags, a toast with
   Undo, and in-page dialogs instead of the browser's own boxes.
8. **Lists first, forms behind "+".** The list or the one main action is at the top, not under a form used once
   a month.
9. **Plain words instead of developer words**, and role cards that say what each role sees, does and never does.
10. **Nothing real is removed:** no control, required step or safety check goes. Rearranging, folding rarely
    used things, renaming and restyling were the job (`SCREENS-BRIEF.md`).
11. **Phones:** 360 px wide, no sideways scroll, every control 44 px or taller, right-to-left properly mirrored
    (`SCREENS-BRIEF.md`).

His seven decisions on the open questions and the ten small calls he accepted are rows in section 2.

### 1.3 Screen by screen

"✓" after a picture's name means I opened that file. All files are in
`docs/uiux/admin-redesign-2026-11-29/pictures-all/`. Verdicts: **as approved**, **differently** (how),
**not built**, **changed since** (by what, when).

| Screen | What he approved on 29 Nov | Picture | Built | Today, and what changed since |
|---|---|---|---|---|
| The menu on a computer | Six groups, 16 entries. «اليوم» Today · «الطلبات» Orders: «الإنتاج» Production, «المراجعة» Review, «كل الطلبات» All orders, «حسابات العملاء» Customer accounts · «أدوات الإنتاج» Production tools: «فيلم DTF» DTF film, «المطابع» Printing houses · «الكتالوج» Catalogue: «المنتجات» Products, «تصميمات جاهزة» Ready designs · «الفلوس» Money: «الحسابات» Accounts, «الكوبونات» Coupons · «الإدارة والإعدادات» Management and settings: «الموافقات» Approvals, «الفريق والصلاحيات» Team and roles, «سجل النشاط» Activity log, «طلبات الحقوق» Rights requests, «الافتتاح الخاص» Private preview, «النسخ الاحتياطي» Backups. The logo and «لوحة التحكم» ("Dashboard") at the top, the person's name and role at the bottom. | `today--today-owner-desk-ar.webp` ✓ | Stage 1, `fc92d42`. **As approved**, with small differences the main chat listed: Operations keeps «طلباتي للموافقة» ("My requests for approval"); the account block sits at the bottom of the menu. | **Changed since:** seven groups and 24 entries. Added to Orders: «عند المطابع والورش» ("At printers and workshops", 30 Nov), «مشاكل العملاء» ("Customer problems", 29 Nov evening), «الإحصائيات» ("Statistics", 30 Nov). «المطابع» became «المطابع والورش» ("Printers and workshops", wording rule of 30 Nov). «المخزن» ("Warehouse") added after it (3 Dec). A new group «التسويق» ("Marketing") holds «التسويق» and «الكوبونات», moved from Money (1 Dec). Money gained «الموردين والمطابع والورش» ("Suppliers, printers and workshops") and «الخزنة والبنوك» ("Cash and banks", both 29 Nov). The sources for each are rows 32 to 39 in section 2. |
| The phone's bottom bar and «المزيد» | A bar with the role's four daily screens and «المزيد». Management's bar in the picture: «اليوم», «الإنتاج», «المراجعة» (with its count), «الطلبات», «المزيد». The sheet lists the rest under the same group names. | `today--today-owner-m360-ar.webp` ✓, `today--more-sheet-m360-ar.webp` ✓ | Stage 1. **As approved** (#67 C1: Management and Operations: Today, Production, Review, Orders; Finance: Today, Orders, Accounts, Coupons; Catalogue: Today, Products, Designs). Difference: the sheet has a ✕. | **Changed since:** Finance's fourth is «الخزنة والبنوك» (his decision, 29 Nov, #75). Marketing's bar («اليوم», «التسويق», «الكوبونات») and the storekeeper's («اليوم», «المخزن», «الإنتاج») came with those roles (`public/js/admin.js`, `BAR`). I found no record that these two bars were shown to him. |
| «اليوم» for Management | A greeting with the date. «محتاج منك دلوقتي» ("needs you now") cards: «تصميمات مستنية مراجعتك», «طلبات جديدة», «قطع مستنية التنفيذ», «طلبات جاهزة للشحن»; quiet cards with a tick: «طلبات متأخرة», «موافقات مستنياك», «تحويلات مستنية مراجعة». «نظرة سريعة» ("a quick look"): four numbers. «آخر الطلبات» ("latest orders"). «اختصارات» ("shortcuts"): «ضيف كوبون», «غيّر سعر منتج», «ضيف منتج», «ضيف حد للفريق». | `today--today-owner-desk-ar.webp` ✓, `today--today-owner-m360-ar.webp` ✓ | Stage 1. **As approved.** | **Changed since**, each with its source in rows 39 and 44 to 51: the quiet cards fold into one line (30 Nov); a complaints card (30 Nov); the «الأرقام» ("numbers") card (30 Nov), folded on phones (1 Dec); cards for jobs due after the customer's date and samples that arrived (30 Nov); Finance's cards (29 Nov); the box of pieces being made is gone and «طلبات جديدة» counts only orders with nothing sent (3 Dec); two "running low" cards and the returned-items card (3 Dec); «صندوقي» and «مرتبي» cards (1 Dec). |
| «اليوم» for Operations, Finance, Catalogue | Operations: work cards, no money; numbers such as shelves in use («رفوف مشغولة ٦ من ٢٠»); shortcuts «جهّز فيلم DTF», «ابعت شغل لمطبعة», «دوّر على طلب». Finance: «طلبات لسه ما اتدفعتش», «منتجات من غير تكاليف», four money numbers, shortcuts «سجّل مصروف», «ضيف كوبون», «دوّر على طلب»; its menu has only «كل الطلبات», «الحسابات», «الكوبونات», «طلباتي للموافقة», «سجل النشاط». Catalogue: its waiting changes, products without a photo, paused designs; two counts; «آخر تعديلاتك»; three shortcuts. | `roles--today-operations-desk-ar.webp` ✓, `roles--today-finance-desk-ar.webp` ✓, `roles--today-catalogue-desk-ar.webp` ✓ | Stage 1. **As approved.** | **Changed since:** the same additions as above, by role. Finance's menu grew to 13 entries, Operations' to 12, Catalogue's is 5 (`docs/uiux/work/2026-12-04-site-study/ux-admin.md` §1). «اليوم» for the storekeeper and for Marketing came with those roles; there is no 29 Nov picture of them, and I did not find a picture of either that he approved. |
| Search | One box at the top of every screen: «دوّر برقم الطلب، الموبايل، اسم العميل أو المنتج» ("search by order number, mobile, customer's name or product"). | Seen at the top of every computer picture ✓ (`pictures/admin-6-search-and-tabs.jpg`, not opened) | Stage 1. **As approved.** The same words are in `public/admin.html` today. | A result now scrolls to its row (#71, a QA fix). «كل الطلبات» search also finds product codes (his yes, 1 Dec, #150). |
| «الإنتاج» | Chips with counts at the top. Sections: jobs being made as short rows; jobs waiting, with buttons on the row; a note pointing to Review; «تجميع وشحن الطلبات» ("gather and ship orders") in two columns with the shelves; «مستني الدفع» ("waiting for payment") last, with «راجع الدفع». | `queue--queue-after-desk-ar.webp` ✓, `queue--queue-after-pay-desk-ar.webp` ✓ | Stage 2. **As approved**, with the page title «الإنتاج» (his decision 1). The picture itself still shows «قائمة الشغل» as the page title: it was drawn before he decided. | **Changed since:** the chips are filters (30 Nov, `e3a5fb4`). No printing in house (3 Dec, #240): the groups are now «مستني يتبعت» ("waiting to be sent"), «عند المطابع والورش», «رجعت ومستنية الفحص» ("back, waiting for the check"), «تجميع وشحن الطلبات», «مستني الدفع»; no «ابدأ / خلص» ("start / done"). The warehouse's line under each paid piece (W-69). **Sent, not built:** new job rows (#251), new words (#259). |
| A job's card | A side panel over the list: the name, state and kind tags, the express line, «اعرض الطلب», «المواصفات» (colour and size, print size, method), the picture with «كبّر» ("enlarge"), «ملفات الطباعة» with the recommended file first, «تصميم العميل». Bottom: «ابدأ», «إرسال للمطبعة». The address is folded and the payment line left out. | `jobcard--queue-after-open-desk-ar.webp` ✓ | Stage 2. **As approved**: one panel serves a job or an order. Difference: the dark layer covers the side menu too. | **Changed since:** «ابدأ» is gone (3 Dec). The send panel compares printers and workshops (1 Dec, #143). Split jobs (30 Nov). Codes under each size (1 Dec, #150). «التفاصيل والملفات» opens from any order (2 Dec). |
| «المراجعة» | Two parts: «مستنية مراجعتك (N)» ("waiting for your review") and «مستنية العميل (N)» ("waiting for the customer"), each row with «افتح». On phones the checks come first and the two buttons stay at the bottom. Approving asks «وافق برضه؟» when the automatic check found problems. | `review--review-after-desk-ar.webp` ✓ | Stage 2. **As approved.** | One name for the state, «محتاجة مراجعة» (#72, 29 Nov). **Sent, not built:** paid first, with a paid / waiting pill (#257). |
| «كل الطلبات» | One toolbar (search, «فلاتر أكتر», sort). Chips with counts: «الكل», «محتاجة مراجعة», «مستنية العميل», «جديدة», «قيد التنفيذ», «جاهزة للشحن», «اتشحنت», «اتسلّمت», «متأخرة», «اتلغت». Rows end with the state and «افتح الطلب». Short cards on phones. | `orders--orders-after-desk-ar.webp` ✓ | Stage 2. **Differently** in one point, then fixed: a «الإشعارات» column was left in; removed to match (#74, `e8d1edc`). | Codes in search (#150). The phone's Back closes the open panel first (#141, a QA fix, `cb2ec3a`). **Sent, not built:** the columns at 1366 px (#256). |
| One order | A side panel: number, state and paid tags; «الفاتورة», «صفحة العميل»; the items with their state; address and mobile; «مراحل الطلب» (five steps); shipping company, tracking, expected date; «حفظ», «سجّل إنه اتشحن», «سجّل إنه اتسلّم». | `order--order-after-open-desk-ar.webp` ✓ | Stage 2. **As approved**, with the payment box he approved on 28 Nov (#30). | Codes (#150). «التفاصيل والملفات» for the order's items (2 Dec). **In design:** the order panel's pieces (his yes to card 13, 4 Dec). |
| «حسابات العملاء» | Search; each customer with «ضيف أو صحّح الرصيد», «رابط تغيير كلمة المرور», «طلباته»; the wallet box with its history. | `customers--customers-after-desk-ar.webp` ✓ | Stage 3. **As approved.** | Credit is hidden until the mobile is confirmed, with its own label (#57, 29 Nov to 1 Dec). |
| «فيلم DTF» | Putting several DTF jobs on one film: a lead line, the waiting DTF pieces as a tick list ("3 of 3 picked", «شيل الاختيار»), one main action «إنشاء ملف الفيلم PDF», and «الفيلم بيتعمل إزاي؟» ("how the film is made") folded. | `film--film-after-desk-ar.webp` ✓ | Stage 5. | **Changed since:** #240's addition A names «فيلم DTF» among the screens that lose the making steps (3 Dec). A comment in `public/js/i18n.js` says the film is now "sent to a DTF printer (no printing in house, #240, picture ni-4a / ni-4b)". I did not read the screen's code further. |
| «المطابع» | The list of houses («تعديل», «حذف», «+ إضافة مطبعة») and «مين يطبع كل منتج» ("who prints each product"), chosen per product group (11 groups) with «استثناءات» ("exceptions"). | `houses--houses-after-desk-ar.webp` ✓ | Stage 5. **As approved** (by group). | **Changed since, by his later decisions:** the name «المطابع والورش» (30 Nov); price lists by making method (30 Nov); each product has its own list of several printers and workshops, none is "main", no group lists (1 Dec, #143); the list is folded by group for reading (1 to 2 Dec, #158). |
| «المنتجات» and the editor | Search by name or code, a state filter, «+ منتج جديد». Category chips with counts. «محتاجة نظرة» ("needs a look") chips: no photo, no costs, sizes to check. 50 at a time. Rows with «تعديل», «إيقاف مؤقت» and "⋯". The editor: a back link «كل المنتجات», the product's head with «شوفه على الموقع» and «منتج جديد من ده», and six groups: «الاسم والصور», «الأسعار», «الألوان والمقاسات», «الإتاحة والمخزون», «الطباعة», «السجل ووقف البيع»; Save in view; one Save for all changed prices; Catalogue's locked prices and «ابعت للإدارة». | `products--products-after-desk-ar.webp` ✓, `product-editor--product-editor-after-desk-ar.webp` ✓ | Stage 4. **As approved**; the UI/UX check's title says it "matches closely" (#124), its small fixes live at `2e13d8b`. | Product codes (1 Dec, #136, #137). One blank per product (3 Dec, #230). The six group names are the same today (`public/js/i18n-admin-products.js`, `pm.g.*`), «الطباعة» ("printing") included. |
| «تصميمات جاهزة» | A gallery, 50 at a time, with a tick on each card and «علّم على الكل (٧١٤)» ("tick all"); search by the name or the words on the design; chips «الكل», «جديد الأسبوع ده», «على الموقع», «موقوف مؤقتًا», «مش على أي منتج», «الممسوحة»; four filters; «+ تصميم جاهز» and «ارفع تصميمات (ملف مضغوط)». Pause, bring back and remove for many at once, plus Undo; "tick all" acts after one question. | `library--library-after-desk-ar.webp` ✓ | Stage 4. Difference: Undo is offered only when it can put things back exactly. | A grey loading tile until each picture is drawn (30 Nov, #110). |
| «الحسابات» | Four parts: «الأرباح والطلبات», «الأسعار والتكاليف», «المصروفات», «إعدادات التوصيل والدفع». Period chips. Paid and not paid lead. «المبيعات والربح» with «تقريبي» ("approximate") tags. The orders table with «التكاليف». | `accounts--accounts-after-desk-ar.webp` ✓ (prices, expenses, settings not opened) | Stage 3. **As approved**, with differences the main chat listed: rows in two shades (his later rule), the browser's date picker, Arabic digits only in the coupon, credit and price boxes, Finance's part called «التوصيل». | **Changed since:** the books joined as a second row of eight parts (1 Dec decision, live 2 Dec, #142). The first row folds on phones (2 Dec, #186). **Sent, not built:** sales and profit count only paid orders (#260). |
| «الكوبونات» | The list first: chips «الكل», «شغالة», «متوقفة أو منتهية»; each coupon in words, with «إيقاف مؤقت», «تعديل», «حذف»; a short form behind «+ كوبون», with «حدود وشروط» ("limits and conditions") folded; pausing asks first. | `coupons--coupons-after-desk-ar.webp` ✓ | Stage 3. | Moved from «الفلوس» to the «التسويق» group (1 Dec, #139 decision 7). |
| «الموافقات», «الفريق والصلاحيات», «سجل النشاط», «طلبات الحقوق», «الافتتاح الخاص», «النسخ الاحتياطي» | One pattern for all six. Approvals: chips «مستنية (N)» and «الكل»; each request as a card in words (who, role, when, what), a note box, «✓ وافق», «✕ ارفض». Team and roles: the people with role and state tags, «وقّفه», «تعديل», «+ ضيف حد للفريق», and four role cards («الإدارة», «التشغيل», «الحسابات», «المنتجات والتصميمات»), each with «بيشوف» (sees), «بيعمل» (does), «ممنوع» (never). Activity log: a person filter, period chips, «نزّل ملف إكسل», rows grouped by day with the time, who, and one result tag. | `approvals--approvals-after-desk-ar.webp` ✓, `staff--staff-after-desk-ar.webp` ✓, `activity--activity-after-desk-ar.webp` ✓ (rights, preview, backups not opened) | Stage 5. Differences: Finance's role card lists more; the activity log has no search box or kind filter of its own ("the dashboard's search at the top serves"). | The two protected Management accounts show no buttons (30 Nov). Six roles now: Marketing (1 Dec) and the storekeeper (2 Dec) were added. The warehouse's cards count in «الموافقات» (W-53, W-71). |

**Screens with no 29 Nov picture** (added after the redesign): «عند المطابع والورش», «مشاكل العملاء»,
«الإحصائيات», «المخزن», «التسويق», «الموردين والمطابع والورش», «الخزنة والبنوك», and the books inside «الحسابات».
Each one's own approval is in section 2.

**Built differently from the 29 Nov pictures**, as the main chat's stage notes say: Undo is offered only where it
can put things back exactly (#67 C4); Arabic digits are in the coupon, credit and price boxes, not in every number
box, and date boxes stay the browser's (#67 C3); the activity log has no search box or kind filter of its own
(#67 C5). I found no screen of the 29 Nov set that was left unbuilt.

**Pictures I opened (23 of 207):** the ✓ files above. For the rest I relied on `PICTURES.md` and the three
module READMEs. `orders/` has no `README.md`.

## 2. The ledger: one row per decision

The last column says what the row forbids or requires if the dashboard is reorganized. "Conflict n" points to
the list after the tables (2.2), where two sources disagree. Dates are 2026.

### 2.1 The rows

#### General rules (GEN)

| # | Area | What he decided or approved | His words, where recorded | Date | Source | Still in force? | What it forbids or requires for a reorganization |
|---|---|---|---|---|---|---|---|
| 1 | GEN | Today's look stays. The three bolder redesign options he was shown for the shop are parked. | — (the record: he "does not like them: today's design is better for him for now") | 28 Nov | `docs/uiux/review-2026-11-28/README.md`; `docs/uiux/README.md`; `SCREENS-BRIEF.md` | yes ("for now"; wait for him to return to it) | Change the structure, not the look: same colours, fonts, radii and buttons. Never bring the three options back. |
| 2 | GEN | The dashboard redesign of 29 Nov, whole: the layout and all 24 screens, built in stages. | "I like the redesign"; "Yes for all" | 29 Nov | #67 body; the redesign's `README.md` | yes, with the later changes in 1.3 | This is the base line. Moving away from the ideas in 1.2 changes an approval: say so and show him. |
| 3 | GEN | The redesign's working rules: no real control, required step or safety check is removed; phones at 360 px with no sideways scroll and 44 px controls; in-page dialogs only. | — (the UI/UX chat listed them as "The owner's rules (binding)") | 29 Nov | `SCREENS-BRIEF.md` | yes | Rearranging, folding and renaming are allowed. Removing a control or a check is not. |
| 4 | GEN | A picture first; code only after his yes, for anything new he will see. | "Why waste tokens and do all the coding and show me to say yes or no. After you study it, you should do the creative first to show me for approval; if I approve it then you do coding." | 30 Nov | `CLAUDE.md` | yes | Every proposal of this task reaches him as a picture. Fixes that restore what he approved are not new features. |
| 5 | GEN | One exception he made himself: the Warehouse chat could start coding before he answered. | "Can you start coding and when i reply back you do the changes?" | 2 Dec | #202 C2 | for that work only | Not a general permission to build before a picture. |
| 6 | GEN | Ask him before sending anything to the main chat; the routine checks are excepted. | "dont send to main chat before asking me first, keep this as a general rule and send to all chats (except the normal daily routine of checking)" | 28 Nov | `CLAUDE.md`; #36 | yes; its reach is recorded two ways (conflict 2) | No `[DESIGN]` issue from this task without his OK. |
| 7 | GEN | A `[MERGE]` issue for work that only builds what he already approved needs no new OK. Anything new still does. | "No need to ask before opening a [MERGE] issue for work that only builds what you already approved (approved pictures or plan), with its tests passing." "Still ask for anything new: a new feature, a change to a decision, a request for your time, or work beyond the approved pictures." (quoted in the comment as his decision) | 1 Dec | #139 C5 | yes | A reorganization is new work and changes decisions: ask. |
| 8 | GEN | One answer per decision across chats. Check the issue and `CLAUDE.md` before asking. Two different answers are shown to him, not picked from. | — | 30 Nov | `CLAUDE.md` | yes | Check this ledger before any question to him. 2.2 lists the pairs to show him. |
| 9 | GEN | New features' pictures come from the UI/UX account; all code stays with the main chat. | "Only ui/ux on the third account" | 4 Dec | #252; `CLAUDE.md`; `docs/handoff/uiux.md` | yes | This task delivers HTML designs and specs, never edits to `src/` or `public/`. |
| 10 | GEN | Whatever goes to the main chat carries everything he approved, pictures included. | "They should see all what I approved" | 29 Nov | #30; #42; `docs/uiux/README.md` | yes | A `[DESIGN]` issue links the approved pictures, the decisions and the wording. |
| 11 | GEN | Prepayment only. Cash on delivery was removed from the site on 1 Dec. | — | 1 Dec | `CLAUDE.md`; #144 ("live since `dbd7bba`") | yes | No screen, filter, state or text may offer or assume cash on delivery. |
| 12 | GEN | No printing in house. | "There is no print in house. All products are done either at printhouse(s) or workshop(s)." | 3 Dec | `CLAUDE.md`; #240 body; `docs/no-inhouse/plan.md` | yes | No screen may assume our own machines or a printing room. The flow is: send, at the printer or workshop, back and checked, gathered and shipped. |
| 13 | GEN | Nothing is made without a customer's order. | "Why an item is produced and not for a customer. It shouldn't."; "No, never" | 3 Dec | `CLAUDE.md`; #202 C19 | yes | No "make for stock" entry, button or report. |
| 14 | GEN | Always Cairo time. | — (the record: "owner's rule, 29 Nov: always Cairo time") | 29 Nov | #64 body | yes | Every date and time on every screen. |
| 15 | GEN | Light only for now: no dark mode, shop and dashboard. | — (his "Yes" to card 3) | 4 Dec | `docs/uiux/work/2026-12-04-owner-questions/owner-decisions.md` | yes (conflict 16) | Draw light only. |
| 16 | GEN | Arabic text is designed with two weights only, regular and bold. | — (his "Yes" to card 9) | 4 Dec | the same file | yes | Two weights in every new picture. |
| 17 | GEN | A darker grey for small hint text: `--ink-3` from `#7b8394` to `#646b7a`. | "Yes for all" | 4 Dec | the same file; #258 | yes; sent, not built | Use `#646b7a` for hints in new pictures. |
| 18 | GEN | Lists show their rows in two shades. | "easier to the eyes, one row and one row with a different colour" | 29 Nov | a comment in `public/css/admin-shell.css`; #67 C3 ("the owner's later rule"); commit `ded1e7b` | yes | Keep the alternating shades in every list. |
| 19 | GEN | The test standard Management set: the biggest case in every run; "works but looks broken" is a bug; squeezed counts as broken. | — (the brief's own title) | 1 to 2 Dec | #145 body, C2; commit `7d8c54b` ("buttons never break inside a word … Management, 2 Dec") | yes | Draw and check every new screen with the biggest real case (a 32-page booklet, 100 names, long names). A button's words never break inside a word. |
| 20 | GEN | One rule for every money box in the dashboard: a comma amount such as "1,5" is not saved silently; the screen asks «قصدك ١٫٥٠ ج.م.؟» ("did you mean EGP 1.50?"). | — | 29 Nov | #76 C2 | yes | Any new money field follows the same check. |
| 21 | GEN | English times use a 12-hour clock with am / pm. | "Yes for all" | 2 Dec | #183 (live `3b57797`) | yes | — |
| 22 | GEN | This task's request. | "I need you to study the ui/ux of the admin panel very carefully, make it easier, cleaner, and more organized"; "Make sure you understand the process well" | 4 Dec | `docs/uiux/work/2026-12-04-admin-panel/status.md` | yes | The mandate is to study and propose. Nothing of this task is approved yet. |

#### Wording (WORD)

| # | Area | What he decided or approved | His words, where recorded | Date | Source | Still in force? | What it forbids or requires for a reorganization |
|---|---|---|---|---|---|---|---|
| 23 | WORD | «الإدارة» / "Management", never «صاحب الموقع» / "the owner". | «بلاش كلمة "صاحب الموقع" خليها كلمة "الإدارة"» | 28 Nov | #41 body | yes | Role names and every text. |
| 24 | WORD | «واتساب» with its logo, never «واتسابي». «العميل», never «الزبون». «الموقع», never «المتجر». Never «محل». | — | 28 Nov | #37; #43 C1; `docs/uiux/README.md` | yes | Every label of a reorganized menu or screen. |
| 25 | WORD | «مورد / الموردين» ("supplier") only for sellers of blanks, production supplies and packaging. Whoever makes the work is «المطبعة / الورشة», plural «المطابع والورش» ("printer / workshop"). Never only «مطبعة» where workshops are meant too. | — | 30 Nov | `CLAUDE.md`; commit `ccb8521` | yes | Menu and screen names keep «المطابع والورش». The 29 Nov pictures' «المطابع» is replaced (conflict 24). |
| 26 | WORD | Blanks «خامات سادة» and production supplies «مستلزمات إنتاج» are two things; packaging «تغليف» is the third. Never one word for both. | "I need to differentiate between 2 things in general: مستلزمات انتاج such as threads, paper rolls, etc, and خامات ساده / blank material such as blank t shirt, blank mug, etc. That's in general, every where, a rule." | 3 Dec | `CLAUDE.md`; #202 C16, C17 | yes | No menu entry, tab, filter, card or report named plain «خامات» or "materials". |
| 27 | WORD | Ready-made pieces exist only as returned items, «منتج جاهز (مرتجع)». | "Ready made products only for returned items. An item that is made and returns that is a ready made product. What happens to it?" | 3 Dec, evening | #202 C21; `CLAUDE.md` | yes (conflict 5) | No "add a ready-made piece" action anywhere. |
| 28 | WORD | The team's words in the dashboard are neutral, and every job carries its kind: «طباعة» / «حفر» / «قص ليزر» / «CNC» / «تطريز». | — ("At the owner's yes") | 29 Nov | #4 C7, C10 | The kind labels: yes. The words approved then («قائمة الشغل», «ابدأ», «خلص», «مستني التنفيذ», «بيتعمل دلوقتي») are replaced by rows 73 and 29 (conflict 23) | Keep the kind label on every job. Do not bring back "start / done". |
| 29 | WORD | The dashboard's 14 team texts that speak of printing at our place are reworded (for example «مستني يتبعت»). Finance's role line becomes «(إرسال للمطابع والورش، وفحص، وشحن)». | "Yes for 1 to 3"; "Yes for all" | 4 Dec | the 4 Dec `owner-decisions.md` (card 4); #259 | yes; sent, not built | Use the new texts in every new picture. |
| 30 | WORD | Customer texts about making say "produced": «بينتج» / «بتنتج». Only the five texts of #246. | "Yes, but i prefer to use the word: produced بتنتج"; "«بينتج» بدل من «بيتنتج»"; "Only the 5 from #246" | 3 Dec | #246 and its comments; `docs/uiux/README.md` | yes (conflict 6) | These are the shop's words. Do not spread them to team texts. |

#### The shell: menu, phone bar, «اليوم», search (SH)

| # | Area | What he decided or approved | His words, where recorded | Date | Source | Still in force? | What it forbids or requires for a reorganization |
|---|---|---|---|---|---|---|---|
| 31 | SH | The side menu in six groups, with the names in 1.3. | "I like the redesign"; "Yes for all" | 29 Nov | #67 body; `today--today-owner-desk-ar.webp` | yes for the idea and the group names; the entries grew (rows 32 to 39) | The group names «اليوم», «الطلبات», «أدوات الإنتاج», «الكتالوج», «الفلوس», «الإدارة والإعدادات» are approved. Renaming, merging or splitting a group changes an approval. |
| 32 | SH | «عند المطابع والورش» is its own entry in «الطلبات», with a count of late jobs. Its icon is a clock kind, built as a stopwatch (the plain clock is «سجل النشاط»'s; the truck stays with «الموردين والمطابع والورش»). | "yes send it" (the icon) | 30 Nov | commit `37b51b0`; #122; commit `fa039da` | yes | The two near-named entries were approved as two. The 4 Dec site study filed "close menu names" as noted, not as a fault. |
| 33 | SH | «مشاكل العملاء» is a screen in «الطلبات», with the count of open reports as a badge. | "Yes for all" (the badge and the actions) | 29 to 30 Nov | commit `ded1e7b`; #90 | yes | Keep the badge. I found no record that its place in the menu was shown to him on its own. |
| 34 | SH | «الإحصائيات» is a screen in «الطلبات». | — (commit: "Management's approved picture (30 Nov)") | 30 Nov | commit `377a704` | yes | Counts for everyone who sees orders; money only for those who see amounts. I did not see that picture, so I cannot say it showed the menu. |
| 35 | SH | «الفلوس» gains «الموردين والمطابع» (now «الموردين والمطابع والورش») and «الخزنة والبنوك». | — (commit: "As the owner asked and approved (designs of 29 Nov)") | 29 Nov | commit `780817d` | yes | Both stay money screens. |
| 36 | SH | «المخزن» sits in «أدوات الإنتاج» after «المطابع والورش». The older «الخامات والمخزون» entry is hidden for whoever opens «المخزن». | — | 2 to 3 Dec | W-19; commit `dc95f8a`; `public/js/admin.js` (`applyShell`, "picture wh-1") | yes (conflict 19) | One stock screen. |
| 37 | SH | A new group «التسويق» with one Marketing screen (inner tabs); «الكوبونات» moves into it from «الفلوس». | "a new «التسويق» group with one Marketing screen (inner tabs); «الكوبونات» moves into it from the Money group" (recorded as his decision 7) | 1 Dec | #139 C1; a comment in `public/admin.html` | yes (conflict 18) | Coupons are a marketing screen now. Moving them back reverses his decision. |
| 38 | SH | One «الحسابات» entry for the daily money and the books, with two rows of tabs. | — (recorded: "**Menu:** merge «المحاسبة» and «الحسابات» into one place.") | 1 Dec | #142 C2, C4 | yes | He chose one place. Giving the books a menu entry of their own changes his answer: ask. |
| 39 | SH | A team member's own sub-box and payslip are two cards on «اليوم», «صندوقي» and «مرتبي». | — (recorded: "two cards on their «اليوم» screen, «صندوقي» and «مرتبي». No new menu items.") | 1 Dec | #142 C4 | yes | No menu entries for them. |
| 40 | SH | The logo opens the website; «لوحة التحكم» opens «اليوم». | — (commit: "Management, 30 Nov") | 30 Nov | commit `d18adce`; a comment in `public/admin.html` | yes | Keep both links. |
| 41 | SH | On phones: a bottom bar with the role's four daily screens, and «المزيد» for the rest. | "Yes for all" | 29 Nov | #67 body, C1; `today--today-owner-m360-ar.webp`; `today--more-sheet-m360-ar.webp` | yes | The bar and the sheet stay. The four screens of Management, Operations and Catalogue are as approved; changing them changes an approval. |
| 42 | SH | Finance's phone bar shows «الخزنة والبنوك» instead of «الكوبونات». | — (recorded under "His decisions") | 29 Nov, about 19:00 | #75 body | yes (`BAR.finance` today: Today, Orders, Accounts, Cash; conflict 4) | Keep it. |
| 43 | SH | «اليوم» is each role's home: "needs you now" cards that open the filtered list, a few numbers, the latest orders, shortcuts. Operations sees no money, Finance only money, Catalogue its own work. | "Yes for all" | 29 Nov | #67 body; the «اليوم» pictures in 1.3 | yes | Every role keeps an «اليوم». A card opens a filtered list, not a new screen. |
| 44 | SH | «اليوم»: the quiet cards fold into one line, «✓ كل ده تمام دلوقتي (N)»; the complaints card counts every open report. | "Yes for all" | 30 Nov, about 02:45 | #90 | yes | Keep the fold. |
| 45 | SH | «اليوم»: the «الأرقام» card: open orders, work orders, pieces, jobs out at printers and workshops, period chips, «كل الإحصائيات» opening Statistics, no amounts. Catalogue has its own version. | — (commits: "Management's approved picture (30 Nov)"; "Management's approved picture and refinements") | 30 Nov to 1 Dec | commits `8a828da`, `7cab218` | yes | Keep it. Never amounts on it. |
| 46 | SH | «اليوم» on phones: «الأرقام» folds into one line at the top. | — (he "chose the third" of three options) | 1 Dec | #129; `docs/uiux/decisions-2026-12-01/README.md` | yes | Keep the one-line fold on phones. |
| 47 | SH | «اليوم» cards for work due after the customer's date («معادها بعد معاد العميل») and for samples that arrived («عينات وصلت»); "late" includes late at the printer or workshop. | "yes send all of them" | 30 Nov | #123 | yes | Keep. |
| 48 | SH | Finance's cards on «اليوم»: suppliers past their due date, jobs with no price, stock running low, the money in each place. | — (commit: "As the owner decided (29 Nov 2026)") | 29 Nov | commit `7a7a972`; #75 body | yes; the stock card is now two cards (row 50) | Keep. |
| 49 | SH | «اليوم» after "no printing in house": the box of pieces being made goes; «طلبات جديدة» counts only orders with nothing sent. | "yes for all" (the stage 0 pictures, with his additions) | 3 Dec | #240 C2 (addition 3) | yes | «اليوم» never shows work "being made by us". |
| 50 | SH | «اليوم» shows two "running low" cards: blanks, and production supplies. | "Yes for all 3" (and the picture's 7 points) | 3 Dec | #202 C17 | yes | Two cards, never one "materials" card. |
| 51 | SH | A card on «اليوم» for Management only: «مرتجعات مستنية قرارك» ("returned items waiting for your decision"). | "Yes" (the returned-items picture) | 3 Dec | #202 C22, C23 | yes | Management only. |
| 52 | SH | One search box on every screen: orders, customers, products. | "Yes for all" | 29 Nov | #67 body | yes | One global search. Do not replace it with a search per screen. |
| 53 | SH | Side panels for an order, a job and a product; one toolbar per screen; list rows; tags; a toast with Undo; in-page dialogs only. | "Yes for all" | 29 Nov | #67 body | yes | Any new screen uses these parts. |

#### Orders (OR)

| # | Area | What he decided or approved | His words, where recorded | Date | Source | Still in force? | What it forbids or requires for a reorganization |
|---|---|---|---|---|---|---|---|
| 54 | OR | Payments in the dashboard: a line above the filters of «كل الطلبات» (transfers to check, orders waiting for payment), state pills, and the payment box inside the order's panel (the screenshot, the amount due, the time left, "Amount received", a line saying what will happen, "Not received"). | — (approved designs) | 28 Nov | #30 C1, C2; `docs/uiux/payment-step-2026-11-28/README.md` | yes; since 30 Nov the customer's screenshot is also read in the background for the team (commit `19553a4`: "Management's yes, 30 Nov") | The payment box stays in the order's panel. Transfers to check stay reachable from «كل الطلبات». |
| 55 | OR | Who may confirm a payment: Management and whoever has the Finance role. | "Finance role is enough" | 29 Nov | #68 body, C1 | yes (conflict 1) | Confirming stays with Management and Finance. The name of who confirmed is recorded. |
| 56 | OR | A recorded amount cannot be corrected, so the person confirms once more. More than 5% over by a team member waits in «الموافقات». He is alerted when a transfer waits. | — | 28 Nov | #30 C2 | yes | Keep the second confirmation and the hand-off to Approvals. |
| 57 | OR | Customers' wallets: Finance sees them read only; Operations never; only Management adds or corrects credit, with two buttons «زوّد الرصيد» / «نقّص الرصيد». | "Yes for all" (decision 6, small call J) | 29 Nov | #67 body; #68 body; #65 C1 | yes | Wallets follow the money permission, not the customers permission. |
| 58 | OR | «ضيف أو صحّح الرصيد» shows whenever credit can exist. | "Yes for all" | 30 Nov | #90 | yes | — |
| 59 | OR | Credit by mobile number is hidden until the mobile is confirmed; the dashboard labels it «بنفس رقم الموبايل، ومش متأكدين إنه صاحب الحساب». | — | 29 Nov to 1 Dec | #57 C5, C9 | yes (a security issue on it is open: #98) | Keep the label. |
| 60 | OR | An order is one side panel with all its real buttons; «سجّل الشحن» opens it in place. | "Yes for all" (small call A) | 29 Nov | #67 body; `order--order-after-open-desk-ar.webp` | yes | The order opens over the list from any screen. No jump to another screen to ship. |
| 61 | OR | «التفاصيل والملفات» of an order's items opens inside the order's panel, read only, with «ارجع للطلب». | — (commit: "Management, 2 Dec") | 2 Dec | commit `397e674` | yes | Keep. |
| 62 | OR | Product codes: plain numbers, automatic, fixed, always three parts. They show under each size on the job card and in the order's panel, and «كل الطلبات» search finds them. Customers never see them. | "always 3 parts"; "Yes to 1 and 2 and 3" | 1 Dec | #136; #137; #150; commit `b962ffb` (the explanation line on every product: "Management kept it, 1 Dec") | yes (conflict 17) | Codes stay where he approved them. |
| 63 | OR | Cancel, refund and team notes on an order; a team member's cancel or refund waits for Management. | — ("as the owner decided") | 28 Nov | #9 C2 | yes | Keep the wait. |
| 64 | OR | «مشاكل العملاء»: «رد على واتساب» is the main action; «اقفلها من غير إجراء» is a link that asks «ليه؟». | "Yes for all" | 30 Nov | #90; commit `ded1e7b` ("with the approved design") | yes | Keep the order of the actions. |
| 65 | OR | Guest orders and accounts. | — | 28 to 29 Nov, then 4 Dec | #38 body, C1; `docs/uiux/work/2026-12-04-site-study/owner-decisions.md`; #254 | two records (conflict 9) | Do not design «حسابات العملاء» around either until he says which stands. |
| 66 | OR | «كل الطلبات» rows end with the state and «افتح الطلب»; no «الإشعارات» column. | — ("The owner OK'd sending these two points") | 29 Nov | #74 | yes | No notifications column. |
| 67 | OR | The team can see an order through a 30-minute link with no amounts. | — (commit: "owner's decision") | 25 Nov | commit `f5c5111` | unclear: I did not check that it still exists | Check before you rely on it or remove it. |

#### Production and Review (PR)

| # | Area | What he decided or approved | His words, where recorded | Date | Source | Still in force? | What it forbids or requires for a reorganization |
|---|---|---|---|---|---|---|---|
| 68 | PR | One name, «الإنتاج», in the menu and as the page title. | "Yes for all" (decision 1) | 29 Nov | #67 body | yes (conflict 22) | Do not rename it. «قائمة الشغل» is gone. |
| 69 | PR | Job rows are short; the files are one tap away in the side card. | "Yes for all" (decision 2) | 29 Nov | #67 body | yes for the short rows and the card; "jobs being made" no longer exists (row 73) | Rows stay short. |
| 70 | PR | «مستني الدفع» sits at the end of «الإنتاج», with its count at the top jumping to it. | "Yes for all" (decision 3) | 29 Nov | #67 body; `queue--queue-after-pay-desk-ar.webp` | yes: it is the last of five groups today (conflict 8) | Moving it first changes decision 3: show him both. |
| 71 | PR | Gathering: work stays item by item; every row shows the order's progress and its shelf; «تجميع وشحن الطلبات» lists orders (green and complete with one ship button and «قائمة التعبئة»; amber and waiting with none); shelves «رف», 20 by default. | — (approved design) | 28 Nov | #42; `docs/uiux/order-gathering-2026-11-28/README.md` | yes, except its in-house branch (conflict 11) | Gather-and-ship stays part of «الإنتاج». Shelves stay. |
| 72 | PR | The buttons at the top of «الإنتاج» are filters: «الكل» first, the pressed one marked, a line with «اعرض الكل»; late shows the day it was due. | — (commit: "Management's approved picture, 30 Nov") | 30 Nov | commit `e3a5fb4` | yes | They filter; they do not only scroll. |
| 73 | PR | «الإنتاج» after "no printing in house": three groups, «مستني يتبعت», «عند المطابع والورش», «رجعت ومستنية الفحص»; no «ابدأ / خلص»; the same on the job card, «اليوم» and «فيلم DTF». | "yes for all" (the stage 0 pictures, addition A) | 3 Dec | #240 C2 (addition A) | yes | The three names are approved. No making step of ours. Today the screen adds «تجميع وشحن الطلبات» and «مستني الدفع» after them (rows 71, 70). |
| 74 | PR | New job rows: two tags only («⚡ سريع», «متأخر»), plain lines, no repeat of the group's name, the order number opens the order, the printer's name opens its place; express and late first. | "Yes for the new production rows" | 4 Dec | #251 | yes; sent, not built | Use these rows in every new picture of «الإنتاج». |
| 75 | PR | The job card folds the address and leaves out the payment line; its picture can be enlarged on phones. | "Yes for all" (small call G) | 29 Nov | #67 body; `jobcard--queue-after-open-desk-ar.webp` | yes | — |
| 76 | PR | Under each paid piece in «الإنتاج», the warehouse's line and its button. | — (W-69: pictures wh-4 and wh-5 "approved by Management on 3 Dec 2026") | 3 Dec | W-69 | yes | The blank's state stays on the job row. |
| 77 | PR | A job can be split into steps at different places (the work plan). | — (commit: "Management, 30 Nov") | 30 Nov | commit `006c02f` | yes | The job card and the send panel must carry steps. |
| 78 | PR | «المراجعة» in two parts («مستنية مراجعتك», «مستنية العميل»); approving asks «وافق برضه؟» when the check found problems. | "Yes for all" (decision 7) | 29 Nov | #67 body; `review--review-after-desk-ar.webp` | yes | Keep the two parts and the second question. |
| 79 | PR | «المراجعة» keeps reviewing before payment; paid first, with «مدفوع» / «مستنية الدفع» pills. | — (his "Yes" to card 2) | 4 Dec | the 4 Dec `owner-decisions.md`; #257 | yes; sent, not built | Do not hide unpaid work from Review. |
| 80 | PR | A job whose customer accepted a design warning goes to Review first. An approved job can be sent back to Review. A photo can be replaced in Review. | — | 25 to 28 Nov | #39 body; commits `1105b5a`, `9ad743e` | yes | Keep the three. |
| 81 | PR | "Sample first" orders: choice A. | — ("with the owner's choice A (29 Nov)") | 29 Nov | #35 C1 | yes | The sample step stays visible on the job. |
| 82 | PR | A gift copy of an item still in Review. | — | 30 Nov | #99 body; #88 C2 | two records (conflict 10) | — |
| 83 | PR | The next design tasks, in this order: the order panel, the order of «الإنتاج», a "couldn't load" state, checkout errors, the phone's Back. | — (his "Yes" to card 13, "in that order") | 4 Dec | the 4 Dec `owner-decisions.md`; `status.md` | yes | Already agreed work: fold it in, do not re-ask. |

#### Printers and workshops (HO)

| # | Area | What he decided or approved | His words, where recorded | Date | Source | Still in force? | What it forbids or requires for a reorganization |
|---|---|---|---|---|---|---|---|
| 84 | HO | «عند المطابع والورش», the board: count tiles, chips, search, jobs grouped by printer or workshop with its record, a five-step bar, one action per row, the job in the shared side panel, read only without the production permission. | — (commit: "as Management approved (30 Nov)") | 30 Nov | commit `37b51b0` | yes | The board is an approved screen of its own. Folding it into «الإنتاج» changes an approval. |
| 85 | HO | One word per step: «استلمناها», «سليمة ✓» / «فيها مشكلة», «جاهزة للاستلام». | "yes send all of them" | 30 Nov | #123 | yes | Keep the words. |
| 86 | HO | Several printers and workshops per product. None is "main" and none is ticked before you pick. Set per product only; no group lists. Each is marked with the kind of work it does. The send panel compares them. | — (recorded: "None is "main"", "Set per product only", "There are no group lists any more") | 1 Dec | #143 body, C1, C2 | yes (conflict 3) | It replaces decision 4 of 29 Nov (by group, with exceptions). No default printer. |
| 87 | HO | «مين يطبع كل منتج» is folded by product group, with «⚠ محتاجين مطبعة أو ورشة (N)» first. | "Those 2 ideas are ok"; "Both yes" | 1 to 2 Dec | #157; #158 | yes | Groups are for reading only. The choice stays per product. |
| 88 | HO | Price lists by making method, with prices per step. | — (commit: "prices per step: yes") | 30 Nov | commit `0fb2bcb` | yes | — |
| 89 | HO | Embroidery cost is separate from printing and set in the dashboard. | "Embroidery cost is separate from printing and should be set in the admin panel." | 1 Dec | #159 | yes | — |
| 90 | HO | «لزقها لي» ("stick it on for me"): we stick the UV DTF wrap on the glass at packing. | "We stick it, not the printer or the workshop." | 3 Dec | #240 C4; `CLAUDE.md` | yes | The one handwork at our place. It is a packing step. |
| 91 | HO | A house's mistake is charged to the house by default. | — | 3 Dec | `CLAUDE.md`; `docs/no-inhouse/plan.md` | yes | — |

#### Warehouse (WS, WM)

| # | Area | What he decided or approved | His words, where recorded | Date | Source | Still in force? | What it forbids or requires for a reorganization |
|---|---|---|---|---|---|---|---|
| 92 | WS | The warehouse plan: 21 answers; a storekeeper role «المخزن»; Management ticks the storekeeper's permissions. | — ("These stand; please don't ask him again") | 2 Dec | #202 body; W-3; W-14 | yes | Do not re-ask the 21. |
| 93 | WS | The nine warehouse screens as drawn: «الرئيسية», «الأصناف», «استلام», «صرف», «الورش», «جرد», «قائمة الشراء», «ملصقات QR», «التقارير». | "Yes to ur recommendations for now ( i might change chanfe decisionn later) beside the open the question i will answer later" | 3 Dec | #202 C3 | yes ("for now") | The nine parts are approved screens. |
| 94 | WS | Four screens with no first picture are approved as built: reports, waste, customer return, the stock item form. | "1 is ok" | 3 Dec | #202 C4; W-75 | yes | — |
| 95 | WS | Several places of ours. «التحويلات» ("transfers") is a new part, shown only with two places or more. «الأماكن» is Management's, behind «⚙️ الأماكن» next to the place switcher. Places are ticked per person. | "The warehouse can be more than 1 place."; "Looks fine to me." | 3 Dec | #202 C9, C11; W-82; W-90; `public/js/admin-warehouse.js` | yes | Keep the switcher and the Management-only button. |
| 96 | WS | Finance's «الخامات والمخزون» moves into «المخزن». Finance keeps bills, prices and the stock value; Operations sees quantities only. | — | 2 Dec | W-19; W-24 | yes | One stock screen. What each role sees is set by ticks. |
| 97 | WS | On phones the warehouse's open tab slides into view, with arrows; the lead text goes behind «ⓘ». | "Yes 1 to 4" | 3 Dec | #229 | yes | The same pattern as Marketing (row 137). The books use another (rows 111, 115, 116). |
| 98 | WM | The warehouse's part of "no printing in house": 16 proposals and 11 screens. | "Yes, approved" | 3 Dec | #202 C14; W-93 | yes; part is sent and not built (#261) | — |
| 99 | WS | Every stock item has a kind, and nothing is guessed. | "Main chat's 4 kinds" | 3 Dec | #202 C17, C19; W-95 | yes (conflict 20) | The kinds: «خامة سادة», «مستلزمات إنتاج», «تغليف», and the returned ready-made piece (row 27). |
| 100 | WM | Production supplies are issued to a named printer or workshop and count as used that day. «غرفة الطباعة» ("the printing room") is gone. | "Used on hand-over" | 3 Dec | #202 C17, C19 | yes (conflict 13) | No "printing room" anywhere. |
| 101 | WM | A returned item: Management alone decides, kept or waste. Kept, it can fill a matching new paid order or be a gift, never sold at a discount. | "Yes" (the picture) | 3 Dec | #202 C21 to C23; `CLAUDE.md` | yes | The decision is Management's card only. |
| 102 | WS | One blank per product. | "A, one blank per product" | 3 Dec | #230; #202 | yes | — |

#### Daily money and Statistics (MD)

| # | Area | What he decided or approved | His words, where recorded | Date | Source | Still in force? | What it forbids or requires for a reorganization |
|---|---|---|---|---|---|---|---|
| 103 | MD | «الحسابات», the four daily parts as drawn: paid and not paid lead; one Save bar in prices with "N not saved yet"; the "shipped: collected / due" tile dropped. | "Yes for all" (small calls C, F) | 29 Nov | #67 body; `accounts--accounts-after-desk-ar.webp` | yes | The four parts are approved. |
| 104 | MD | Delivery prices: Finance may propose a change that waits for Management; Management's own change applies at once. | "Yes for all" (decision 5) | 28 to 29 Nov | #67 body; #16 C1 | yes | Keep the proposal path. |
| 105 | MD | Free delivery always applies from some order amount; no "never free" tick. | — (recorded: "leave it as it is") | 29 Nov | #47 C4 | yes | Declined: do not add the tick. |
| 106 | MD | «الإحصائيات»: totals against the period before, four ready lists, every product with its trend, one product's details, an Excel file. The default period stays «الشهر ده». | "B" (the default period) | 30 Nov to 1 Dec | commit `377a704`; #123 C1 | yes | Do not change the default period. |
| 107 | MD | Sales and profit count an order only once it is paid; unpaid orders go on their own line, «لسه ما اتدفعش». | "Yes for 1 to 3"; "Yes for all" | 4 Dec | the 4 Dec `owner-decisions.md` (card 1); #260 | yes; sent, not built | It applies to «الحسابات», «الإحصائيات», Finance's «اليوم» and the lists. |
| 108 | MD | The two views of profit are both kept: today's «الأرباح والطلبات» stays, and the books follow accounting rules. | — (the plan's choice; D-4 gives no words of his) | 1 Dec | D-4; #260 ("not reopened") | yes | Do not merge them. |
| 109 | MD | Express delivery stays "2 working days" on every product. | — (recorded: "keep 2 business days for everything and everywhere (option 1)") | 2 Dec; 4 Dec | #161 C1, C2; the 4 Dec site-study `owner-decisions.md` | yes; "Please don't ask again" (conflict 14) | Do not raise it. |

#### The books, cash and banks (BK)

| # | Area | What he decided or approved | His words, where recorded | Date | Source | Still in force? | What it forbids or requires for a reorganization |
|---|---|---|---|---|---|---|---|
| 110 | BK | The accounting plan's answers. Sub-boxes for any staff member Management chooses; a box expense over 5,000 needs approval first. | — ("These stand; please don't ask him again") | 1 Dec | #142 C1, C2, C4 | yes | Do not re-ask. |
| 111 | BK | The books on phones: the tabs show the four most used and «المزيد» opens the rest. The four are «خلاصة الفلوس», «الصناديق الفرعية», «الإيصالات», «التقارير». | — (recorded: "**Phones:** no extra picture needed. The tabs show the 4 most used, and «المزيد» opens the rest.") | 1 Dec | #142 C4; D-22 | yes | — |
| 112 | BK | Payroll is Management's only; Finance records cheques; the accounting team sees one salaries total, never a person's pay. | — | 1 Dec | #142 C3, C4; D-7 | yes | No screen may show a person's pay to Finance. |
| 113 | BK | «ابدأ الدفاتر من جديد» ("start the books again") wipes both parts. | — | 1 Dec | #142 C3 | yes | A destructive action: keep it out of the daily path. |
| 114 | BK | The books' five stages are built and tested locally and go live together. Everything is documented. | "For the 5 stages, i would want to work locally, test them throughly and you to deploy them at one time once stage 5 is finished and all finished"; "I need that every thing the accounting in other chat does to code to be documented very well. So other human beings later can understand how its built and the reasoning behind it" | 1 Dec | #142 C6, C7 | done (the books are live at `db4a4df`, 2 Dec) | A large change can go live in one piece when he asks for it. |
| 115 | BK | On phones the first row of «الحسابات» folds into one line; the lead goes behind «ⓘ». | "Send 1 and 2" | 2 Dec | #186; D-59 | yes | Keep. |
| 116 | BK | On phones the books' «المزيد» sits on the tabs' line. | "Yes 1 to 4" | 3 Dec | #229 (point 4) | yes | — |
| 117 | BK | «+ أصل جديد» ("new asset") stays as built, and the bills' form gets a «ده أصل (ماكينة)» ("this is an asset, a machine") choice. | "D-50: keep «+ أصل جديد» as built."; "Agree about d50" | 2 Dec | #142 C9, C10, C12, C13 | yes (conflict 15) | — |
| 118 | BK | Work in progress has its own account (1320). | "Yes 1" | 2 Dec | #184; D-57 | yes | Not reopened by #260. |
| 119 | BK | The books take the estimate. | "Books take the estimate" | 3 to 4 Dec | #249 C1 | yes; not built yet | — |
| 120 | BK | «الخزنة والبنوك»: each place's balance, every movement, counts. Finance records everything; a team member's money move over the limit (EGP 5,000 by default, set by Management) waits for Management. | — (commit: "As the owner asked and approved (designs of 29 Nov), with his decisions") | 29 Nov | commit `780817d` | yes | Keep the limit and the wait. |
| 121 | BK | A money move waiting for Management shows as a grey row «مستني موافقة الإدارة», in no total; the limit sits behind «ⓘ حدود الموافقة». | — ("The owner approved sending all five points") | 29 Nov | #75 | yes | Keep. |

#### Suppliers, printers and workshops as accounts (PY)

| # | Area | What he decided or approved | His words, where recorded | Date | Source | Still in force? | What it forbids or requires for a reorganization |
|---|---|---|---|---|---|---|---|
| 122 | PY | «الموردين والمطابع والورش»: suppliers and every printer or workshop as accounts; bills, payments, returns; statements with a running balance, Excel, print and a read-only WhatsApp link. | — (commit: "As the owner asked and approved (designs of 29 Nov)") | 29 Nov | commit `780817d` | yes | One screen for what we owe, with the two kinds named apart (row 25). |
| 123 | PY | Statement columns drop «(مدين)» / «(دائن)». | — (recorded under "His decisions") | 29 Nov | #75 | yes | Do not bring the brackets back. |
| 124 | PY | The finance review's "what works well and should stay": the statement, the supplier's price suggested on the bill line, the limit approval, Operations seeing quantities only, Today's finance cards, no sideways scroll, in-page dialogs. | — (the UI/UX chat's list, in an issue he approved for sending) | 29 Nov | #75 body | yes | Not his words: a list he saw, not seven decisions. |
| 125 | PY | The bill reader: only for people with the payables permission (Management and Finance); VAT as part of the full total; photos may go to Claude. Later phases go to the main chat too. | "Send main chat later phases as well" | 30 Nov | #102; #103 | yes; some phases are not built (section 4) | — |
| 126 | PY | A printer's or workshop's account has only «سجّل فاتورتهم» (no «فاتورة جديدة»); a third choice «مش موافقين على الفرق»; additions over Management's limit wait for his OK. | "yes for all" (additions 4 to 6) | 3 Dec | #240 C2; D-72 | yes | — |
| 127 | PY | A bill line asks its kind on the line itself («نوعها»). | "Ask on the line" | 3 Dec | #202 C24 | yes (a phone fault on it is open: #250) | Never guess the kind. |

#### Catalogue (CA)

| # | Area | What he decided or approved | His words, where recorded | Date | Source | Still in force? | What it forbids or requires for a reorganization |
|---|---|---|---|---|---|---|---|
| 128 | CA | «المنتجات»: 50 at a time; «محتاجة نظرة» chips; «وقف البيع» ("stop selling") one tap further, in the row's "⋯". | "Yes for all" (small call B) | 29 Nov | #67 body; `products--products-after-desk-ar.webp` | yes | — |
| 129 | CA | The product editor in six groups with Save in view; Catalogue's prices locked, with «ابعت للإدارة». | "Yes for all" | 29 Nov | #67 body; commit `de9a63c` ("Owner-only prices", 25 Nov) | yes | Only Management changes selling prices. |
| 130 | CA | «تصميمات جاهزة» as a gallery, with pause, bring back and remove for many at once and Undo; "tick all 700+" acts after one question. | "Yes for all" (small call H) | 29 Nov | #67 body | yes | — |
| 131 | CA | A grey loading tile until each ready design's picture is drawn. | "2a" | 30 Nov | #110 | yes | — |
| 132 | CA | On phones the "same design on more products" button stays an icon, as built. | — (recorded: "Do not change it") | 30 Nov | #110 (decision 1b); `docs/uiux/README.md` | yes; "Don't raise it again" | — |
| 133 | CA | The Marvel licence is confirmed; licensed collections go public only when he says "publish". | — | 27 Nov | `CLAUDE.md` | yes; do not ask again | — |

#### Marketing (MK)

| # | Area | What he decided or approved | His words, where recorded | Date | Source | Still in force? | What it forbids or requires for a reorganization |
|---|---|---|---|---|---|---|---|
| 134 | MK | The marketing plan's decisions. | — ("These stand; please don't ask him again") | 1 Dec | #139 C1 | yes | Do not re-ask. |
| 135 | MK | Who sees Marketing: Management and a new «التسويق» role, with no costs, profit or books. | — (recorded: "Management plus a new «التسويق» role") | 1 Dec | #139 C1 (decision 4) | yes | — |
| 136 | MK | The ten pictures of the Marketing screen. | — (recorded: "Approved") | 1 Dec | #139 C2 | yes | Its inner tabs are approved screens. |
| 137 | MK | On phones the open Marketing tab slides into view, with arrows where there are more. | "Yes for all" | 2 Dec | #183; #201 (live `f5eaa5a`) | yes | The same pattern as the warehouse (row 97). |
| 138 | MK | «الكوبونات»: the list first, a short form, «حدود وشروط» folded; pausing a coupon asks first. | "Yes for all" (small calls D, E) | 29 Nov | #67 body | yes | — |
| 139 | MK | The WhatsApp button on the site. | "yes, build it now and finish stage 2" | 1 Dec | #139 C3, C4 | yes (conflict 7) | — |

#### Management and settings (AD)

| # | Area | What he decided or approved | His words, where recorded | Date | Source | Still in force? | What it forbids or requires for a reorganization |
|---|---|---|---|---|---|---|---|
| 140 | AD | Roles: Management, Finance, Operations, Catalogue; a team member's catalogue and money changes wait for Management; an activity log; Operations never sees amounts. | — (commit message) | 25 Nov | commit `b5c177d`; `SCREENS-BRIEF.md` | yes; two roles added since (rows 135, 92) | Operations never sees money on any screen, old or new. |
| 141 | AD | The two protected Management accounts show no buttons, and the server refuses any change to them. | — | 30 Nov | `CLAUDE.md`; commits `1d00c17`, `a5d3e16`, `c1afdfd` | yes | «الفريق والصلاحيات» keeps them button-free. |
| 142 | AD | The management screens share one pattern; role cards say what each role sees, does and never does; plain words. | "Yes for all" | 29 Nov | #67 body; `staff--staff-after-desk-ar.webp` | yes | — |
| 143 | AD | The warehouse's decisions (count differences, gaps, waste) are cards in «الموافقات» and count on its badge. | — (the Warehouse chat, building approved pictures) | 3 Dec | W-53; W-71 | yes | One place for everything that waits for Management. |
| 144 | AD | Backups and the private preview's codes are Management's. | — (commit messages) | 25 Nov | commits `4f17168`, `c005c06` | yes | — |

### 2.2 Where two sources disagree

Both sides are shown. I did not pick. Where he himself gave the later answer, the note says so; that is his
choice, not mine.

| # | About | One source says | The other says | Note |
|---|---|---|---|---|
| 1 | Who confirms payments | 28 Nov: "owners, and team members the owners choose (a permission of its own)" (#30 C2). | 29 Nov: "Finance role is enough" (#68 C1). | The later one is his own answer to this very question, and it is how it is built. |
| 2 | How far "ask before sending to the main chat" reaches | `CLAUDE.md`: "owner's general rule for all chats". | #36 body: he clarified it "was meant for this claude account and chats within it" (the second account only). | #139 C5 (1 Dec) then narrowed what needs asking (row 7). `CLAUDE.md` itself says: ask him if in doubt. |
| 3 | How printers and workshops are chosen | 29 Nov, decision 4: "Printing houses are chosen by product group, with single exceptions" (#67). | 1 Dec: "Set per product only… There are no group lists any more" (#143). | He gave both. The later stands. #158 then folded the list by group, for reading only. |
| 4 | Finance's phone bar | #67 C1, as built at stage 1: Today, Orders, Accounts, Coupons. | #75: "Finance's phone bar: «الخزنة والبنوك» instead of Coupons" (his decision, 29 Nov evening). | The later is his. Today's code has it. |
| 5 | Ready-made pieces | #202 body (2 Dec) and the picture approved on 3 Dec had them as a kind of stock. | #202 C19 (3 Dec): "Remove ready-made pieces". Then #202 C21 (3 Dec, evening): "Ready made products only for returned items." | Three answers in two days, all his. The last is in `CLAUDE.md`. |
| 6 | Customer texts about printing | `docs/no-inhouse/plan.md` §3.4 (3 Dec) lists the customer texts that change. | #259 (4 Dec): his yes to changing the shop's other "we print" texts too; its title says it "changes plan §3.4". Also: "produced" is his word, but "Only the 5 from #246". | Three wordings are in play for the shop. Not a dashboard matter, but do not copy any of them into team texts. |
| 7 | The WhatsApp button on the site | 28 Nov: no. #139 C4 calls it "his earlier "no" to a WhatsApp button on the site (28 Nov, UI/UX chat)". | 1 Dec: "yes, build it now and finish stage 2" (#139 C3). | He gave both. The later stands, and C4 adds "Please don't ask him again". |
| 8 | Where «مستني الدفع» sits in «الإنتاج» | 29 Nov, decision 3: "«مستني الدفع» sits at the end of Production" (#67). It is last today. | `status.md` (4 Dec) lists a design item from his yes to card 13: "«الإنتاج» showing waiting-for-payment first". | Card 13 itself says "«الإنتاج» order". I found no words of his that reverse decision 3. Show him both before moving it. |
| 9 | Guest orders | #38 C1 (29 Nov): "neither interim change. Leave it as it is until the SMS one-time code is built". | 4 Dec site-study answer 3: yes, guest orders attach to a new account on sign-up (sent as #254, which itself points at #57). | Both are his. #254 is open with no comment. |
| 10 | A gift copy of an item still in Review | #99 body: "the owner chose to leave it" (allowed). | #88 C2: "Management decided (30 Nov): turn the fix on" (blocked, live `dc4aacb`). | #99 C1 says a question to him was open on this. The #88 record is the later one. |
| 11 | Gathering and work made in house | The 28 Nov gathering design assumed some items are made by us: "Finished items wait in-house, and some come back from outside printing" (`docs/uiux/order-gathering-2026-11-28/README.md`). | 3 Dec: "There is no print in house." `docs/no-inhouse/plan.md` §3.5: "the "in-house" answer is replaced by N-1". | The rest of the gathering design stands (row 71). |
| 12 | The 4 Dec site-study answers | An earlier version of `owner-decisions.md` (commit `5543d12`) recorded three points as answered: sales before payment, review before payment, dark mode. | The current file says that was the chief of staff's misreading. | He answered all three later the same day (rows 107, 79, 15), so the end state is clear. |
| 13 | DTF film at a printer | The approved Warehouse picture 7a said the film "stays ours at the printer until used". | #202 C19: "Used on hand-over"; "that line is withdrawn". | His later answer. |
| 14 | Express "2 working days" | #161 C1 (2 Dec, 01:50): "keep 2 business days for everything and everywhere (option 1)". | #161 C2 (2 Dec): "Management will check … later. No change until then. Please don't ask again". 4 Dec: it "stays on every product" (site-study answer 1). | No change in any reading. `docs/handoff/main.md` also calls it his decision of 28 Nov. |
| 15 | How a machine enters the books (D-50) | The accounting chat wrote: "the bills' form does not change" (its own words, #142 C12 says). | The main chat recorded: keep «+ أصل جديد», and add «ده أصل (ماكينة)» to the bills' form after the release. | #142 C12: asked which stands, he chose both. C13: live at `3b57797`. |
| 16 | Dark mode | #145 C2 (Management, 2 Dec), the testers' brief: "Phones in dark mode too". | 4 Dec, card 3: light only for now, no dark mode, shop and dashboard. | The later is a design decision; the earlier is a test instruction. Nobody has said the brief was withdrawn. |
| 17 | Product codes | #136: "a part is left out when the product has one colour or one size". | #136 C3 and #137: "always 3 parts". | His later decision the same day. |
| 18 | Where «الكوبونات» lives | 29 Nov pictures: in «الفلوس». | 1 Dec, decision 7: it moves to «التسويق». | His later decision. |
| 19 | Where stock lives in the menu | #74 (29 Nov): «الخامات والمخزون» under «الفلوس» for those who see money, under «أدوات الإنتاج» for the others. | W-19 (2 Dec): it moves into «المخزن». | The later is his answer 19 on #202. |
| 20 | The word for a stock kind | His earlier answer in the Warehouse chat: "B", a kind named «خامة». | #202 C19: "Main chat's 4 kinds"; «خامة سادة» and «مستلزمات إنتاج» never share a word. | His later answer. The picture `ni-w7c-material` is withdrawn. |
| 21 | Making for stock | #202 C13, "Also settled": ready-made pieces "are made at a printer or workshop as a stock job". | #202 C19: "Why an item is produced and not for a customer. It shouldn't."; "No, never". | His later answer. |
| 22 | The page title of «الإنتاج» | The approved picture `queue--queue-after-desk-ar.webp` shows «قائمة الشغل». | Decision 1 of the same day: one name, «الإنتاج». | The picture was drawn before the decision. Built as decided. |
| 23 | The team's making words | 29 Nov (#4 C10): «ابدأ», «خلص», «مستني التنفيذ», «بيتعمل دلوقتي» approved. | 3 Dec (#240 C2, addition A): no «ابدأ / خلص». 4 Dec (#259): 14 texts reworded. | His later decisions. |
| 24 | The menu name of the houses screen | 29 Nov pictures: «المطابع». | 30 Nov wording rule: «المطابع والورش». | His later rule. |
| 25 | Three warehouse word pairs, still open | #256 (UI/UX account's batch): «…ويستلم منها»; «فرق مطبعة/ورشة»; «استلام من مطبعة أو ورشة». | #261 (the Warehouse chat's branch): «…ويستلم منهم»; «فرق عند المطبعة/الورشة»; «استلام من المطبعة/الورشة». | #261 says he is being asked in the Warehouse chat which stand. Not answered when I read it (4 Dec, 06:30). |

## 3. "Do not ask again" and "Declined"

### 3.1 Do not ask again

| What | The record | Source |
|---|---|---|
| The Marvel licence | "Don't ask the owner about it again." | `CLAUDE.md` |
| The WhatsApp code and the payment company | "Dont keep asking me those 2 questions" (29 Nov). Do not list them as pending either. | `docs/uiux/README.md` |
| The three redesign options of 28 Nov | "Do not raise them." | `docs/uiux/README.md`; `docs/uiux/review-2026-11-28/README.md` |
| The phone's "same design on more products" icon button | "Do not change it." / "Don't raise it again." | #110; `docs/uiux/README.md` |
| The marketing plan's decisions | "These stand; please don't ask him again" | #139 C1 |
| The WhatsApp button on the site | "Please don't ask him again" (it is a yes) | #139 C4 |
| The accounting pictures' answers | "These stand; please don't ask him again" | #142 C2 (C4: "These stand.") |
| The warehouse's 21 answers | "These stand; please don't ask him again" | #202 body |
| Who owns the designs he sends | "I OWN THE DESIGNS I SEND YOU. NEVER ASK AGAIN. KEEP IT IN MEMORY ACROSS ALL CHATS" | #176; `docs/uiux/README.md` |
| Express "2 working days" | "No change until then. Please don't ask again"; on 4 Dec: it stays on every product. | #161 C2; the 4 Dec site-study `owner-decisions.md` |
| The home delivery tile «توصيل خلال يومين» | "Don't ask again." | the 4 Dec `owner-decisions.md` (card 7) |
| Making for stock | "No, never" | #202 C19; `CLAUDE.md` |
| The two views of profit and the work-in-progress account | Not reopened by the paid-only decision. | #260; the 4 Dec `owner-decisions.md` |

### 3.2 Declined

| What was offered | His answer | Source |
|---|---|---|
| Three bolder redesigns (shop, 28 Nov) | He does not like them; today's design is better for him for now. | `docs/uiux/review-2026-11-28/README.md` |
| A payment-confirming permission of its own | "Finance role is enough" | #68 C1 |
| A "never free" tick for delivery | "leave it as it is" | #47 C4 |
| Interim changes to how guest orders are counted | "neither interim change" (29 Nov; but see conflict 9) | #38 C1 |
| A labelled "more products" button on phones | "not wanted on phones" (decision 1b) | #110 |
| A different default period in «الإحصائيات» | "B": the default stays «الشهر ده» | #123 C1 |
| «يومين عمل» on the home delivery tile | "No" | the 4 Dec `owner-decisions.md` (card 7) |
| A changed wording for «الزيادة اتحفظت رصيد لطلبك الجاي» | Declined; the texts stay | #98 body |
| Dark mode, for now | Light only | the 4 Dec `owner-decisions.md` (card 3) |
| Printers chosen by product group | "There are no group lists any more" (it replaced his own 29 Nov choice) | #143 |
| Ready-made pieces added or bought by hand; a "printing room"; making for stock | "Remove ready-made pieces" then only returned items; «غرفة الطباعة» gone; "No, never" | #202 C17, C19, C21 |
| Cash on delivery | Removed from the site on 1 Dec | `CLAUDE.md` |
| VAT and tax numbers in the finance panel | "Nothing about VAT or tax numbers for now (owner, 29 Nov)" | commit `780817d` |

## 4. Sent to the main chat and not built yet

Do not propose these as new. Each is already his decision or his OK. #251 and #254 to #261 were open with no
comment when I read them (4 Dec, about 06:30 Cairo). None of the rows below is in the live branch (`384824a`).

| Issue | Screen | What changes | His OK |
|---|---|---|---|
| #251 | «الإنتاج», the job rows | Two tags only («⚡ سريع», «متأخر»); plain lines; the group's name is not repeated on the row; the order number opens the order; the printer's or workshop's name opens its place; express and late first. | "Yes for the new production rows" (4 Dec) |
| #254 | The shop's kids' book card; accounts | The card says the book is printed in English; guest orders attach to an account on sign-up (conflict 9). | "Yes for 1 to 3"; card 11 |
| #255 | The code, no visible change | A clean-up of colour names. | card 12 |
| #256 | Several | Fixes that restore what was approved: the editor's load failure; «المطابع والورش» and «خامات سادة» wording in the warehouse, the role ticks, the activity log and Finance's chips; 44 px shop controls; the phone's Back from the «المزيد» sheet and the shop search; a focus outline; two warehouse links as plain grey buttons; English «اليوم» cards too wide at 360 px; the columns of «كل الطلبات» at 1366 px. | card 10; "Yes for 1 to 3" |
| #257 | «المراجعة»; the customer's order page | Paid first, then the oldest, with «مدفوع» / «مستنية الدفع» pills; the order page says «✓ تصميم جاهز» for ready designs. | cards 2 and 8 |
| #258 | Every screen | The hint grey `--ink-3` becomes `#646b7a`. | card 6; "Yes for all" |
| #259 | The dashboard's team texts; the shop | 14 "print queue" texts go neutral (for example «مستني يتبعت»); Finance's role line; the shop's "we print" texts. | cards 4 and 5; "Yes for all" |
| #260 | «الحسابات», «الإحصائيات», Finance's «اليوم», the lists | Sales and profit count an order only once it is paid; unpaid on its own line. | card 1; "Yes for all" |
| #261 (the Warehouse chat's `[MERGE]`, opened 4 Dec, 06:17) | «المخزن»; the job's send panel; «الموافقات»; the order card | The sending place «مكان التسليم»; the waste form for damage with us only; a gap at a printer or workshop is charged to it, and Management alone can make it our waste; the send panel's hand-over slip (stages 1 to 3); a job back with no slip is flagged «خلصت من غير إيصال»; about 60 warehouse texts say «المطبعة/الورشة». It overlaps #256's wording rows (conflict 25). | "Yes" (4 Dec, in the Warehouse chat, as #261 records) |
| #249 | The books | The books take the estimate; the main chat "builds it in the next batch". | "Books take the estimate" |
| #103, later phases | The bill reader in «الموردين والمطابع والورش» | Sharing a bill from WhatsApp (2c), reading a QR (2d), expense receipts (3a), supplier payment slips (3b). Phase 0, the trial on real bills, waits for him (#252 lists it as open with him). | "Send main chat later phases as well" (30 Nov) |

**In design, not sent** (his yes to card 13, 4 Dec, in this order): the order panel's pieces; the order of
«الإنتاج»; a "couldn't load, try again" state; checkout errors (shop); the phone's Back between screens.
`status.md` folds the dashboard ones into this task.

**Open faults with no decision of his** (do not present as approved or as decided): #247 (an embroidery-only
item is never priced), #248 (the «جمّع واشحن» card squeezed on a phone), #250 (a bill line's kind cut on a phone),
#253 (three customer texts still say «بيتطبع»), #120 (cancelling an order whose work is out), #98 (credit and the
confirmed mobile).

## 5. The ten decisions that most constrain a reorganization

1. **The look stays; only the structure may change** (rows 1, 2, 3). He turned down bolder looks once, and
   approved the dashboard on the promise "Only the structure changes". A reorganization that needs new colours,
   fonts or decoration is outside what he has agreed to.
2. **The 29 Nov frame is approved** (rows 31, 41, 43, 52, 53): a grouped side menu, a phone bar with four daily
   screens and «المزيد», «اليوم» for each role, one search, side panels. These are the things an "easier,
   cleaner, more organized" proposal is most tempted to redo, and each is an approval. Improve inside the frame,
   or show him the frame changing.
3. **He has already made four menu decisions since** (rows 36 to 39): one «الحسابات» for daily money and the
   books; a «التسويق» group that holds «الكوبونات»; one stock screen, «المخزن»; and no menu entries for a
   person's own box and payslip. Regrouping the money, stock or marketing screens touches his own words.
4. **No printing in house, and nothing made without an order** (rows 12, 13, 73, 49). «الإنتاج» is: waiting to
   be sent, at printers and workshops, back and waiting for the check, then gather and ship. No screen, card or
   word may show us making anything.
5. **«مستني الدفع» is last in «الإنتاج», and Review happens before payment** (rows 70, 79; conflict 8). Any
   new order for «الإنتاج» must be shown against decision 3, and unpaid work must stay visible in Review.
6. **Printers and workshops are chosen per product, none is "main", and «عند المطابع والورش» is a board of
   its own** (rows 84, 86, 87, 32). The two near-named menu entries were approved as two.
7. **Who sees what** (rows 55, 57, 112, 129, 140, 141). Operations never sees money. Finance sees wallets read
   only and never a person's pay. Only Management changes selling prices, credit, the team and the places. Two
   Management accounts are protected. Any regrouping must work for six roles with very different menus: 24 entries
   for Management, then 13, 12, 5, 4 and 4 (the 4 Dec site study's count, `ux-admin.md` §1).
8. **The three wording rules** (rows 23, 25, 26, 27): «الإدارة»; «المطابع والورش» against «الموردين»; blanks
   against production supplies against packaging. Every new group name, tab name or card title has to pass them.
9. **Phones** (rows 3, 15, 16, 46, 97, 111, 115, 137): 360 px, no sideways scroll, 44 px controls; long rows
   of tabs show the most used and slide or fold the rest; «الأرقام» folds on «اليوم»; light only; two weights.
   He approved two answers to a long row of tabs: the open tab slides into view with arrows (Marketing, the
   warehouse), and the four most used show with «المزيد» while a row folds (the books). Making them one pattern
   changes one of the two approvals: show him.
10. **How anything reaches him and the main chat** (rows 4, 6, 7, 8, 9, and section 4). A picture first; his OK
    before sending; one answer per decision; all code with the main chat. And eleven items are already on their
    way: design on top of them, not instead of them.

## 6. What I could not read or confirm

- **His own messages.** I only have what the chats wrote down. Where a quotation is given, it is as the source
  quotes him.
- **The local copy of the repository is shallow** (history from 2 Dec). For 25 Nov to 1 Dec I read commit
  messages of the dashboard's files through GitHub's read-only API (360 commits), not the code changes.
- **Pictures the main chat showed him in its own chat** (the Statistics screen, «عند المطابع والورش», the
  «الأرقام» card, the finance panel's designs of 29 Nov, the accounting and warehouse pictures): I read the
  records that say he approved them, and did not open those pictures. So I cannot say whether any of them showed
  the menu with the new entry in place.
- **The phone bars of Marketing and the storekeeper**, and «اليوم» for those two roles: I found no record that
  he was shown them.
- **184 of the 207 approved pictures** were not opened; for those screens I relied on `PICTURES.md` and the
  module READMEs. `admin-redesign-2026-11-29/orders/` has no `README.md`.
- **The pictures of the 28 Nov review (#43)** are not in this branch.
- **Not read in full:** `docs/warehouse/how-it-works.md`, `glossary.md`, `stages.md`, `noinhouse-pictures.md`,
  `places-plan.md`; `docs/accounting/README.md`, `how-it-works.md`, `stages.md`, `glossary.md`;
  `docs/marketing/README.md`; `docs/uiux/review-2026-11-30-evening/E/FINDINGS.md` and `F/FINDINGS.md`. Four
  review folders have no README (`review-2026-11-29-1430`, `-2030`, `-stage2`, `review-2026-11-30-evening`).
  Their decisions reached me through the issues (#123, #124, #202, #142).
- **`docs/warehouse/decisions.md` on this branch stops short:** it has no W-94 and no W-96 to W-99. Those are
  on the Warehouse chat's branch (#261 lists them).
- **Issues read through their decision lines only**, not whole: #100, #101, #109, #111, #119, #126, #127, #133,
  #144, #159, #160, #162, #164, #167, #170, #171, #174, #176, #181, #199, #205, #209, #230, #234, #241, and the
  QA issues with no owner decision. #80 ("make it again") holds decisions of his of 29 Nov that I did not turn
  into a row, because I read only their headings.
- **Whether each approved thing still looks as approved on the screen.** I read `public/admin.html` and
  `public/js/admin.js` for the menu, the bars and the search, and took the rest from the 4 Dec site study
  (`ux-admin.md` §1). I did not run the site, so "today" in 1.3 is the code's and the issues' word, not a
  screen I saw.
- **Row 67** (the 30-minute link): not checked in the code. **«فيلم DTF» after 3 Dec:** only a code comment read.
- **The no-in-house plan's stage 5 (warehouse) and stage 6 (docs):** stage 5 is the content of #261 (not live);
  stage 6 I did not check.
- **The search cross-check:** twelve searches of the issues (admin, dashboard, لوحة, الإنتاج, المخزن, الحسابات,
  "[DESIGN]", "[PLAN]", "Management's decision", owner approved, "Yes for all", "don't ask"). They found no
  dashboard issue with a decision of his that is missing here, and one new issue, #261.
