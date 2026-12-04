# The dashboard's information architecture: the menu, «اليوم», the phone bar and search, for the six roles

Task 2026-12-04-admin-panel, area IA. UX designer, 4 Dec 2026, about 13:30 to 15:30 Cairo.

**What was studied.** The code at `bb6c2a9`, which has the same `src/` and `public/` as the live commit `13c7d58`
(`git diff --stat 13c7d58 HEAD -- src public` is empty), so this morning's releases (#251, #254, #256 to #261) are in.
A copy of the final golden data on my own server (port 4430, `/tmp/claude-0/s/648517087483/scratchpad/admin/ia/data`),
stopped at the end. I signed in as each of the six roles through the sign-in screen (mona, sara, ahmed, karim,
hassan, nada) at 1366 × 800 and at 360 × 780 (touch). Management was also checked in English. Three scripts did
everything with real taps and clicks (`locator.tap` / `click`, never `element.click()` inside `evaluate`), saving a
picture at each step and a log:

- `shell.js` read each role's menu, the title of every screen, the strips of tabs, the bar, «المزيد», «اليوم» and its
  cards. It then tapped **every live card** on «اليوم» and logged where each one landed, and typed five searches.
  Log: `…/scratchpad/admin/ia/shell-log.json`.
- `depth.js` walked 26 daily jobs from «اليوم» on a phone, counting taps, screens of scrolling and places visited.
  Log: `depth-log.json`.
- `probe.js` tested Back, a place the role may not open, sign-in, the set-up link, the storekeeper's search and
  «المطابع والورش» tab, and the English bar and «المزيد». Log: `probe-log.json`.

Pictures are in `shots/ia/` (101 WebP files, scale 1, all under 150 KB). The rest of the inventory comes from the
atlas (`atlas/metrics.json` and its dumps).

**Not covered.** No paid cancelled order exists in the data, so the refund button (J17) was read in the code, not
tapped. No slip was waiting for the storekeeper's «سلّم», so J23 was read in the code too. The 1366 width was checked
for the menu and the titles only, and the jobs were walked on a phone. English was checked for Management only. I did
not open every dialog of every screen, because the area audits cover those.

---

## 1. The six trees and the phone bars

The menu is defined in `public/admin.html:118-152` (in page order), its words in `public/js/i18n-admin-shell.js:9-84`
and `i18n-admin-marketing.js:9-11`, and who may open what in `public/js/admin-roles.js:48-103`. That file mirrors
`src/roles.js:67-92`. `applyShell` moves «المخزن» after «المطابع والورش» and hides «المخزون» from anyone who sees
«المخزن» (`public/js/admin.js:477-505`). The bars are set in `admin.js:443`, and «المزيد» is built in
`admin.js:536-575`. Each tree below was read from the page while signed in as that role (`shell-log.json` → `menu`,
`bar`, `more`). Badges are as seen in the test data.

```
MANAGEMENT (mona) — 24 screens, 6 groups
اليوم
[الطلبات]            الإنتاج · عند المطابع والورش ٤ · المراجعة ٢ · كل الطلبات · مشاكل العملاء ١ · حسابات العملاء · الإحصائيات
[أدوات الإنتاج]       فيلم DTF · المطابع والورش · المخزن (10 parts)
[الكتالوج]            المنتجات · تصميمات جاهزة
[التسويق]            التسويق (7 parts) · الكوبونات
[الفلوس]             الحسابات (12 parts in 2 rows) · الموردين والمطابع والورش · الخزنة والبنوك
[الإدارة والإعدادات]   الموافقات ٦ · الفريق والصلاحيات · سجل النشاط · طلبات الحقوق ١ · الافتتاح الخاص · النسخ الاحتياطي
Bar: اليوم · الإنتاج · المراجعة ٢ · الطلبات · المزيد   («المزيد»: 22 entries, 1,347 px in a 640 px sheet)

FINANCE (sara) — 13 screens
اليوم · [الطلبات] عند المطابع والورش ٤ · كل الطلبات · مشاكل العملاء ١ · حسابات العملاء · الإحصائيات
[أدوات الإنتاج] المخزن (10 parts) · [التسويق] الكوبونات · [الفلوس] الحسابات (9 parts) · الموردين والمطابع والورش · الخزنة والبنوك
[الإدارة والإعدادات] طلباتي للموافقة ١ · سجل النشاط
Bar: اليوم · الطلبات · الحسابات · الخزنة والبنوك · المزيد

OPERATIONS (ahmed) — 14 screens
اليوم · [الطلبات] الإنتاج · عند المطابع والورش ٤ · المراجعة ٢ · كل الطلبات · مشاكل العملاء ١ · حسابات العملاء · الإحصائيات
[أدوات الإنتاج] فيلم DTF · المطابع والورش · المخزن (9 parts)
[الإدارة والإعدادات] طلباتي للموافقة ١ · سجل النشاط · طلبات الحقوق ١
Bar: اليوم · الإنتاج · المراجعة ٢ · الطلبات · المزيد

CATALOGUE (karim) — 5 screens
اليوم · [الكتالوج] المنتجات · تصميمات جاهزة · [الإدارة والإعدادات] طلباتي للموافقة ١ · سجل النشاط
Bar: اليوم · المنتجات · التصميمات · المزيد

STOREKEEPER (hassan) — 4 screens
اليوم · [أدوات الإنتاج] المخزن (10 parts) · [الإدارة والإعدادات] طلباتي للموافقة · سجل النشاط
Bar: اليوم · المخزن · المزيد   (BAR lists «الإنتاج» too; it is dropped because he may not open it)

MARKETING (nada) — 5 screens
اليوم · [التسويق] التسويق (7 parts) · الكوبونات · [الإدارة والإعدادات] طلباتي للموافقة ١ · سجل النشاط
Bar: اليوم · التسويق · الكوبونات · المزيد
```

**Hidden, still reachable.** «المخزون» (`sh.materials`, Stock, `admin.html:142`) is hidden from the menu for everyone
who sees «المخزن». It still opens from three «اليوم» cards and from the gift dialog (IA-01).

**The parts and tabs that act as places** (from the atlas and `shell-log.json` → `screens[].tabs`):

- «المخزن»: «الرئيسية» · «الأصناف» · «استلام» · «صرف» · «التحويلات» · «المطابع والورش» · «جرد» · «قائمة الشراء» ·
  «ملصقات QR» · «التقارير», which has four inner views. Operations has no «ملصقات QR».
- «الحسابات»: row 1 «الأرباح والطلبات» · «الأسعار والتكاليف» · «المصروفات» · «إعدادات التوصيل والدفع» (Finance sees
  «أسعار التوصيل»); row 2 «خلاصة الفلوس» · «الصناديق الفرعية» · «الإيصالات» · «الشيكات» · «المرتبات» · «الشركاء والأصول» ·
  «التقارير» · «إعداد الدفاتر» (three marked «الإدارة بس»; Finance sees five).
- «التسويق»: «نظرة عامة» · «الزوار والمصادر» · «السلات والعملاء» · «الرسائل» · «الحملات والمؤثرين» · «المواسم» · «الأدوات».
- «الإنتاج», as groups and chips: «مستني يتبعت» · «عند المطابع والورش» · «رجعت ومستنية الفحص» · «تجميع وشحن الطلبات» ·
  «مستني الدفع», with a chip «مستني مراجعتك ↗» that opens «المراجعة».
- Panels: an order (from every list, from search and from «اليوم»'s latest orders); a job, and «التفاصيل والملفات»
  inside it; the send panel («إرسال للمطبعة/الورشة»); a problem («مشكلة في الطلب …»); the product editor; a stock
  item's card; a supplier's page and a printer's or workshop's page (from «الموردين والمطابع والورش»).

---

## 2. The names table

The page title is the menu's own key for every screen and every role (`admin.js:723-728`). The walk found no screen
whose title differs from its menu name (`shell-log.json` → `screens`, all six roles). "Other names" means other words
used for the same place: on the bar, on cards and shortcuts that lead there, inside other screens, or in the role's
name.

| Place | Menu (Arabic / English) | Page title | Other names in use | Roles | Defined at |
|---|---|---|---|---|---|
| Today | «اليوم» / Today | same; greeting «أهلًا، …» | logo link «لوحة التحكم» / Dashboard | all 6 | admin.html:119; i18n-admin-shell.js:11 |
| Production | «الإنتاج» / Production | same | Today «مستني يتبعت», «رجعت ومستنية الفحص», «طلبات جاهزة للشحن»; the role line «(إرسال للمطابع والورش، وفحص، وشحن)» | M, O (storekeeper's bar lists it, but he may not open it) | admin.html:121; shell.js:12; admin.js:443 |
| At printers & workshops | «عند المطابع والورش» / At printers & workshops | same | the same name for a group inside «الإنتاج»; Today «متأخرة عند المطابع والورش», «معادها بعد معاد العميل», «عينات وصلت»; «الأرقام» «عند المطابع والورش»; the board's own tile «متأخرة» | M, F, O | admin.html:122; shell.js:19 |
| Review | «المراجعة» / Review | same | Today «تصميمات مستنية مراجعتك»; «الإنتاج» chip «مستني مراجعتك ↗» | M, O | admin.html:123; shell.js:13 |
| All orders | «كل الطلبات» / All orders | same | bar «الطلبات» / Orders (also the group's name); shortcut «دوّر على طلب» | M, F, O | admin.html:124; shell.js:14-15 |
| Customer problems | «مشاكل العملاء» / Customer problems | same | Today «مشاكل من العملاء» | M, F, O | admin.html:125; shell.js:17 |
| Customer accounts | «حسابات العملاء» / Customer accounts | same | close to «الحسابات» / Accounts | M, F, O | admin.html:126; shell.js:16 |
| Statistics | «الإحصائيات» / Statistics | same | «كل الإحصائيات ←» on «الأرقام»; other reports: «المخزن › التقارير», «الحسابات › التقارير», «التسويق › نظرة عامة» | M, F, O | admin.html:127 |
| DTF film | «فيلم DTF» / DTF film | same | shortcut «جهّز فيلم DTF» | M, O | admin.html:129; shell.js:20 |
| Printers & workshops | «المطابع والورش» / Printers & workshops | same | shortcut «ابعت شغل لمطبعة أو ورشة» (leads here, IA-06); the lead calls it «مين بيعمل كل منتج»; the same name for a tab of «المخزن» | M, O | admin.html:130; shell.js:21 |
| Warehouse | «المخزن» / Warehouse | same | the storekeeper role «المخزن»; the hidden «المخزون» / Stock (IA-01); «الخامات والمخزون» in comments | M, F, O, S | admin.html:144; i18n-admin-warehouse.js:12-13 |
| Stock (hidden) | «المخزون» / Stock (not shown in the menu) | «المخزون» | Today's three "running low" cards; the gift dialog «افتح «المخزون»» | reached by M, F, O | admin.html:142; shell.js:29; i18n-admin-gifts.js:41-42 |
| Products | «المنتجات» / Products | `pm.pageTitle`, same words | role «المنتجات والتصميمات»; shortcuts «ضيف منتج», «منتج جديد» | M, C | admin.html:132; i18n-admin-products.js:12 |
| Ready designs | «تصميمات جاهزة» / Ready designs | same | bar «التصميمات» / Designs | M, C | admin.html:133; shell.js:23-24 |
| Marketing | «التسويق» / Marketing | same | the group is «التسويق»; the role is «التسويق» | M, Mk | admin.html:136; i18n-admin-marketing.js:9-11 |
| Coupons | «الكوبونات» / Coupons | same | shortcut «ضيف كوبون» | M, F, Mk | admin.html:137 |
| Accounts | «الحسابات» / Accounts | same | the Finance role is «الحسابات»; close to «حسابات العملاء»; row names «البيع والمصاريف», «الدفاتر» | M, F | admin.html:139; shell.js:25; i18n-admin-roles.js:31 |
| Suppliers, printers & workshops | «الموردين والمطابع والورش» / Suppliers, printers & workshops | same | a printer's or workshop's page opens from here | M, F | admin.html:140; shell.js:27 |
| Cash and banks | «الخزنة والبنوك» / Cash and banks | same | Today «الفلوس في الخزنة والبنك والمحافظ»; «خلاصة الفلوس» «الفلوس فين؟ من «الخزنة والبنوك»» | M, F | admin.html:141; shell.js:28 |
| Approvals / My requests | «الموافقات» (M) / «طلباتي للموافقة» (others) | same | Today «موافقات مستنياك», «مرتجعات مستنية قرارك», «تعديلاتك مستنية الإدارة»; «المخزن» «٢ مستني الإدارة» | all 6 | admin.html:146; shell.js:69-70; admin.js:406-409 |
| Team and roles | «الفريق والصلاحيات» | same | shortcut «ضيف حد للفريق» | M | admin.html:147 |
| Activity log | «سجل النشاط» | same | — | all 6 | admin.html:148 |
| Rights requests | «طلبات الحقوق» | same | — | M, O | admin.html:149 |
| Private preview | «الافتتاح الخاص» | same | — | M | admin.html:150 |
| Backups | «النسخ الاحتياطي» | same | — | M | admin.html:151 |
| Delivery tab of «الحسابات» | — | — | «إعدادات التوصيل والدفع» (M) and «أسعار التوصيل» (F), with the short forms «الإعدادات» / «التوصيل» | M, F | i18n-admin-accounts.js:16-17 |

M = Management, F = Finance, O = Operations, C = Catalogue, S = storekeeper, Mk = Marketing.

---

## 3. The depth table: 26 daily jobs on a phone, from «اليوم»

"Taps" counts every tap from «اليوم» up to and including the one that does the job (typing is not counted). "Scroll"
is how many screens of scrolling it took to bring the control into view, measured by the script. "Places" counts each
screen, panel or dialog visited. Pictures: `shots/ia/90-…` to `115-…`, one per job (the last step).

| # | Job | Role | Taps | Scroll | Places | Path, and what was seen |
|---|---|---|---|---|---|---|
| J01 | Send a waiting job to a printer or workshop | O | 2 | 0 | 3 | card «مستني يتبعت» → «الإنتاج» (opens on «الكل») → «📤 إرسال للمطبعة/الورشة» → send panel. If our blank goes with it and the sender lacks the tick, the storekeeper still has to press «سلّم» in «المخزن» (a 4th place, another person) |
| J02 | Approve a design | O | 3 | 0 | 2 | card → «المراجعة» → «افتح ▾» → «✓ وافق على الطباعة» |
| J03 | Ask a late printer or workshop | O | 3 | 0.5 | 2 + WhatsApp | card «متأخرة عند المطابع والورش ١» → board on «الكل» (14) → chip «متأخر (٤)» → «اسألهم» |
| J04 | Mark a job back («استلمناها») | O | 2 | 2.9 | 2 | bar «الإنتاج» → «استلمناها», 2.9 screens down. Through «عند المطابع والورش»: More → screen → chip → button = 4 |
| J05 | Check a piece that came back | O | 2 | **7.1** | 2 | card «رجعت ومستنية الفحص ٢» → «الإنتاج» on «الكل» → «سليمة ✓», 7.1 screens down (`94-job05…`) |
| J06 | Ship a ready order | O | 2 (+3 to fill in and save) | 0.2 | 3 | card «طلبات جاهزة للشحن» → «الإنتاج» at «تجميع وشحن الطلبات» → «سجّل الشحن» → order panel |
| J07 | Mark a shipped order delivered | O | 4 | 0 | 3 | bar «الطلبات» → chip «اتشحنت ٤» → «افتح الطلب» → «سجّل إنه اتسلّم». No card on «اليوم» |
| J08 | Answer a customer problem | O | 3 | 0 | 3 | card → «مشاكل العملاء» → the report → «رد على واتساب» (`74-problem-open`) |
| J09 | Send a DTF film | O | 2 | 3.4 | 2 | shortcut «جهّز فيلم DTF» → «ابعت الفيلم للمطبعة», 3.4 screens down. Verify B4 found that sending works for Management only |
| J10 | Find an order by mobile | O | 2 | 0 | 2 | search → type → result → order panel |
| J11 | Look at a sample photo | O | 3 | 0.5 | 3 | card «عينات وصلت ١» → board on «الكل» → chip «العينة وصلت (١)» → «شوف العينة» |
| J12 | Answer a rights request | O | 3 | 0 | 3 | «المزيد» → «طلبات الحقوق ١» (in «الإدارة والإعدادات») → the request |
| J13 | Check a transfer and record what arrived | F | 4 | 0 | 3 | card «تحويلات مستنية مراجعة ٢» → «كل الطلبات», 7 rows mixed with the unpaid ones → «اعرضهم» → «افتح الطلب» → type the amount → «سجّل تحويل وصل» |
| J14 | Record an expense | F | 1 (+form) | 2.3 | 2 | shortcut «سجّل مصروف» → «الحسابات › المصروفات»; the form's first field is 838 px down |
| J15 | Record a supplier's bill | F | 3 | 0 | 3 | «المزيد» → «الموردين والمطابع والورش» → «فاتورة شراء» |
| J16 | Pay a printer or workshop | F | 3 | 0.5 | 3 | «المزيد» → same screen → «ادفع» on the row |
| J17 | Refund a cancelled paid order (from code) | F | 4 | ~1 | 3 | No card; the only reminder is «لازم يرجع» inside «الحسابات › الأرباح والطلبات» (`admin-accounts.js:256`). Bar «الطلبات» → «اتلغت» → «افتح الطلب» → «سجّل استرجاع فلوس» (`admin.js:2977`) |
| J18 | Move money between two places | F | 2 | 0 | 2 | bar «الخزنة والبنوك» → «تحويل بين مكانين» |
| J19 | Approve a team member's request | M | 2 | 3.6 | 2 | card «موافقات مستنياك ٦» → «الموافقات» (chip «مستنية ٤») → «وافق», 3.6 screens down |
| J20 | Decide on a returned piece | M | 2 | ≥2.2 | 2 | card «مرتجعات مستنية قرارك ١» → «الموافقات» at the top. The returned piece is one card among the warehouse's decisions, below the team's requests and a transfer gap (`109-job20…`) |
| J21 | Change a selling price | M | 3 (+typing) | 7.4 to the first field | 2 | shortcut «غيّر سعر منتج» → «الأسعار والتكاليف», a 4,467 px list (5.7 screens) with «دوّر على منتج…» at the top, not focused |
| J22 | Receive a supplier's delivery | S | 3 | 2.4 | 2 | bar «المخزن» → tab «استلام ٢» → «استلم الباقي», 2.4 screens down |
| J23 | Hand a slip over («سلّم») (from code) | S | 3 | — | 2 | bar «المخزن» → tab «المطابع والورش» → «سلّم». Nothing on his «اليوم» says a slip waits (IA-05) |
| J24 | Count stock | S | 3 | 2.1 | 2 | bar «المخزن» → tab «جرد ١» → «جرد جديد» |
| J25 | Add a product | C | 1 | 0.5 | 2 | shortcut «منتج جديد» → product editor |
| J26 | Add a coupon | Mk | 2 | 0 | 2 | bar «الكوبونات» → «+ كوبون» → form |

**What the table says.** The menu is not deep. Every job is one to four taps from «اليوم». The work is made hard by
three other things:

1. Landings that are not filtered (J03, J05, J11, J13, J19, J20, J21). The card names the thing, but the list opens on
   everything.
2. Long pages, where the control sits several screens down (J04, J05, J09, J19, J21, J22).
3. Jobs with no signal at all: the refund (J17), the slip (J23) and marking delivered (J07).

The worst ten are J05, J21, J13, J17, J19, J09, J04, J22, J23 and J07.

---

## 4. Findings

Ordered by severity. The kinds, severities and efforts follow the brief.

| id | screen / part | kind | what (one line) | evidence | roles | severity | effort | changes what he approved? | proposal |
|---|---|---|---|---|---|---|---|---|---|
| IA-01 | «اليوم» stock cards; the hidden «المخزون» | merge | The three "running low" cards and the gift dialog open the old hidden screen «المخزون», a second stock place with its own «جرد», «هالك» and «صنف جديد». It has no highlighted menu entry. "Running low" is counted four ways: cards 2+4+1, «المخزون» 7, «المخزن» «٢٦ قرب يخلص», «الأصناف» chip «قرب يخلص ١٠» | `19-card-management-lowBlanks.m360.ar.webp` (title «المخزون», bar with nothing marked); `31-…`, `49-…`; atlas `management/360/ar/*-warehouse.json` («٢٦ قرب يخلص»), `*-warehouse--items.json` («قرب يخلص ١٠»); `admin-today.js:63-65`; `admin-gifts.js:509`; `i18n-admin-gifts.js:41-42`; `admin.js:486` | M, F, O | high | medium | No. W-19 (2 Dec) already moved this screen into «المخزن»; this finishes that move | Point the cards and the gift dialog at «المخزن › الأصناف» with «قرب يخلص» and the kind's chip. Use one rule for "running low", so every count is the same number. Retire «المخزون». |
| IA-02 | «اليوم» → the lists its cards open | shorten | Nine cards open the whole list instead of what they count: «مستني يتبعت», «رجعت ومستنية الفحص» and «طلبات مستنية قطعة» open «الإنتاج» on «الكل» (the check button is 7.1 screens down); «متأخرة عند المطابع والورش», «معادها بعد معاد العميل» and «عينات وصلت» open the board on «الكل» (14), though those chips exist; «مرتجعات مستنية قرارك» opens the top of «الموافقات»; «منتجات من غير تكاليف ١١١» opens «الأرباح والطلبات» instead of the prices with «من غير تكاليف» | `shell-log.json` → `cardWalk` (all roles); `11-card-management-toMake`, `12-…houseBack`, `07-…houseLate`, `09-…sampleArrived`, `15-…returnsWaiting`, `76-nocosts-card`; depth J05, J03, J11, J20; `admin-today.js:37-53` (no chip for these); `admin.js:616-650` (`goTo` sets chips for «كل الطلبات» only) | M, O, F | high | medium | No. It restores #67 (29 Nov): "cards that open the filtered list" | Each card opens its own chip, group or part, with the first matching row in view. Bring J05 from 7.1 screens to 0. |
| IA-03 | «اليوم», «الأرقام», the board, «خلاصة الفلوس» | standardize | The same name shows a different number in another place: «مستني يتبعت ١٤» on «الأرقام» against «٩» on the card (both on one screen at 1366); «متأخرة عند المطابع والورش ١» against the board's «متأخرة ٤» and the menu badge ٤; «الفلوس في الخزنة والبنك والمحافظ ١١١٬٧٦١» on «اليوم» against «الفلوس كلها النهارده ١١١٬٩٧٦» in «خلاصة الفلوس»; «موافقات مستنياك ٦» against the chip «مستنية ٤» | `01-menu-management.d1366.ar.webp` (14 and 9 on one screen); `07-card-management-houseLate.m360.ar.webp`; atlas `*-accounts--home.json`; `app.js:9780-9787` (pieces) against `stats.numbersOf`; `admin-house-jobs.js:71-82` (late = late or after the customer's day); verify/process-order A7 #3 | M, F, O | high | medium | No | One name, one number. Where two counts really differ (pieces against jobs, with or without the sub-boxes, late against at risk), give each its own label. |
| IA-04 | «اليوم» → «كل الطلبات» (payment) | shorten | «تحويلات مستنية مراجعة ٢» and «طلبات لسه ما اتدفعتش ٣» open the same list, «الكل ٧», with both kinds mixed. Finance cannot see which order has a screenshot without opening each one, and this is the first step of the whole work | `26-card-finance-transfers.m360.ar.webp`, `28-card-finance-unpaidOrders.m360.ar.webp`; `admin-today.js:42`, `49` (both `pay:'unpaid'`) | F, M | high | small | No | The transfers card opens only orders with a screenshot to check, and the unpaid card opens only the others. |
| IA-05 | «اليوم», storekeeper | state | His «اليوم» is empty apart from «صندوقي», «مرتبي» and «آخر تعديلاتك», because no set of cards exists for his role. Meanwhile «المخزن › الرئيسية» lists «مطلوب النهارده»: 2 bills to receive, a transfer on the way, 6 paid pieces to issue, the weekly count, 2 waiting for Management. A slip waiting for his «سلّم» is signalled nowhere he looks first | `58-today-storekeeper.m360.ar.webp`; `admin-today.js:115-128` (SETS: owner, operations, finance, catalogue only); atlas `storekeeper/360/ar/*-warehouse.json`; verify/process-order A1 line 13 | S | high | medium | No. The digest says he never saw this role's «اليوم» | His «اليوم» shows the «مطلوب النهارده» cards, each opening its part of «المخزن», with «إيصال مستني تسلّمه» first. |
| IA-06 | «اليوم» shortcut, Operations | wording | «ابعت شغل لمطبعة أو ورشة» opens «المطابع والورش», the list of houses with «تعديل» and «حذف», where nothing can be sent. Sending is done in «الإنتاج» | `shell-log.json` → operations `quick`; `admin-today.js:105`; atlas `*-houses.json` | O | high | small | No | Point it at «الإنتاج» on «مستني يتبعت», or drop it, since the first card already does this. |
| IA-07 | Menu: «الموافقات» | move | Management's daily inbox (6 waiting, the warehouse's decisions, returned pieces) is the first entry of the last group, among backups and the private preview. At 1366 it is below the menu's fold. On a phone it is in «المزيد» below the first screen (22 entries, 1,347 px) | `01-menu-management.d1366.ar.webp`; `78-more-management-top.m360.ar.webp`; `admin.html:145-146` | M | medium | small | Yes: the 29 Nov menu (#67, `shell.js:57-58` of the redesign) | Put «الموافقات» right under «اليوم» for Management (with its badge), and first in «المزيد». |
| IA-08 | «عند المطابع والورش», «المطابع والورش», «الموردين والمطابع والورش», «المخزن › المطابع والورش» | merge | Four places carry «المطابع والورش», plus a group of the same name inside «الإنتاج». One house is split over three screens in two groups: its jobs (the board), what it makes and its prices («أدوات الإنتاج»), and what we owe it («الفلوس» → its page). «المطابع والورش» is changed rarely but sits among the daily tools | menus in `shell-log.json`; atlas `*-houses.json`, `*-parties.json`, `*-house-page.json`, `*-warehouse--ws.json`; `admin.html:122`, `130`, `140` | M, F, O, S | medium | large | Yes: #122 (30 Nov, own board), `780817d` (29 Nov, «الفلوس»), #261 (tab name) | One house page with three parts (jobs out, what it makes and its prices, what we owe), opened from every one of these places. «المطابع والورش» moves to the set-up group. The «المخزن» tab is named for what it holds (our blanks at the houses). |
| IA-09 | «الخزنة والبنوك», «الحسابات › خلاصة الفلوس», «› الصناديق الفرعية», «اليوم» | merge | Four places say where the money is. «خلاصة الفلوس» repeats the four balances of «الخزنة والبنوك» under «الفلوس فين؟», and its total differs from the one on «اليوم» (+215, the sub-box) | atlas `management/1366/ar/45-accounts--home.json`, `56-cash.json`, `46-accounts--boxes.json`; `shell-log.json` → nums | M, F | medium | medium | Yes: #142 (1 Dec), `780817d` (29 Nov) | One place for balances («الخزنة والبنوك», with the sub-boxes as one line). «خلاصة الفلوس» links to it instead of repeating it. One total, labelled "with" or "without" the sub-boxes. |
| IA-10 | Names of roles, groups and screens | rename | One word names two or three things: Finance's role and the screen are both «الحسابات»; «الحسابات» and «حسابات العملاء» (Accounts / Customer accounts); Marketing's role, group and screen are all «التسويق» (in English the More sheet reads "Marketing / Marketing"); the storekeeper's role and the screen are both «المخزن»; the bar's «الطلبات» is also the group's name; there are two «التقارير» tabs | `i18n-admin-roles.js:30-37`; `i18n-admin-shell.js:14-16`, `25`, `80`; `i18n-admin-marketing.js:9-11`; `79-more-management.m360.en.webp` | all | medium | small | Yes: the group names (#67, 29 Nov; #139 decision 7, 1 Dec) and the role names | Name roles after people's jobs and screens after things, so that no screen shares its name with a role or a group. Give the words area (WD) the list to settle. |
| IA-11 | Menu: «المخزن» in «أدوات الإنتاج» | move | The warehouse is not a production tool. For Finance and the storekeeper it is the only entry in that group, and for Finance it is about stock value | `23-menu-finance.d1366.ar.webp`, `57-menu-storekeeper.d1366.ar.webp`; `admin.js:483-486` | F, S, M, O | medium | small | Yes: picture wh-1, #202 C3 (3 Dec) | Give «المخزن» its own group, between the order work and the money. |
| IA-12 | «اليوم», Management | reorder | 18 live cards over 3.6 phone screens (2,841 px). They are not in the order of the work: «تحويلات مستنية مراجعة», the first step, is the 13th; late comes before new | `02-today-management.m360.ar.webp`; `admin-today.js:115` | M, O | medium | small | Yes: the card sets of #67 (29 Nov) | Cards in the order of the work (transfers → review → to send → late at houses → back to check → ready to ship), then problems and approvals, then stock and money. Folding as today. |
| IA-13 | Menu: the «الطلبات» group | reorder | The order is «الإنتاج», «عند المطابع والورش», «المراجعة», «كل الطلبات», «مشاكل العملاء», «حسابات العملاء», «الإحصائيات», while the work runs paid («كل الطلبات») → reviewed → sent → at houses → shipped → problems | `admin.html:121-127` | M, F, O | medium | small | Yes: the 29 Nov menu (Production, Review, All orders); #122 put the board 2nd | «كل الطلبات», «المراجعة», «الإنتاج», «عند المطابع والورش», then «مشاكل العملاء», «طلبات الحقوق», «حسابات العملاء». |
| IA-14 | «اليوم», Marketing | state | Empty apart from «آخر تعديلاتك»: there is no set for the role | `62-today-marketing.m360.ar.webp`; `admin-today.js:115-128` | Mk | medium | medium | No (never shown to him, per the digest) | A few cards from «التسويق» (abandoned carts, occasions coming up, coupons waiting for approval), or open on «التسويق › نظرة عامة». |
| IA-15 | Refund after a cancel | state | Nobody is told that a paid, cancelled order needs its money back. The only sign is the «لازم يرجع» line inside «الحسابات › الأرباح والطلبات»; the button is in the order panel | `admin-accounts.js:256`; `admin.js:2977`; `admin-today.js:117`; process-order line 11 | F | medium | small | No | A Finance card «فلوس لازم ترجع (N)» that opens those orders. |
| IA-16 | Search | state | The storekeeper's and Marketing's box promises «دوّر برقم الطلب، الموبايل، اسم العميل أو المنتج», finds nothing, and opens nothing (no "nothing found"). No one can search stock items, printers or workshops, suppliers, coupons or ready designs: «الهرم» finds customers' orders, not the printer | `73-store-search.m360.ar.webp`; `shell-log.json` → search; `app.js:9907-9960` | S, Mk, all | medium | medium | In part: "one search: orders, customers, products" (#67, 29 Nov) | Words that fit the role, and «مالقيناش» always. Search stock items for whoever opens «المخزن», and printers, workshops and suppliers for whoever opens them. |
| IA-17 | The phone's Back | other | As built: Back closes an open panel or «المزيد» (#256), then leaves the dashboard. From «كل الطلبات», reached through «الإنتاج», the second Back went to the website's home page | `70-back-order-open.m360.ar.webp`, `71-back-after-two.m360.ar.webp`; `probe-log.json` → back; `common.js:1566-1590` | all | medium | medium | No. It is card 13 e (4 Dec), not built yet | Already in hand as card 13 e. Recorded here as built today. |
| IA-18 | Storekeeper's bar and his «المطابع والورش» tab | other | The bar is «اليوم», «المخزن» and «المزيد», and «المزيد» holds only «طلباتي للموافقة» and «سجل النشاط». The tab tells him «التسليم بيتعمل من «إرسال للمطبعة/الورشة» في الإنتاج», a screen he cannot open | `59-more-storekeeper.m360.ar.webp`; `72-store-ws.m360.ar.webp`; `admin.js:443` | S | medium | small | Partly: his bar came with the role; the digest has no record of the owner seeing it | Bar: «اليوم», «استلام», «صرف», «المخزن» (or a scan). Rewrite the text for the storekeeper: "the person who sends the job makes the slip; you press «سلّم»". |
| IA-19 | Set-up link | state | An expired or used link shows the full form. The person learns it is bad only after typing a new password twice | `81-setup-bad-link.m360.ar.webp`; `admin.js:5084-5116`; `i18n-admin-roles.js:219` | new team members | medium | small | No | Check the link when the page opens, and show «اللينك ده خلص…» instead of the form. |
| IA-20 | Strips of tabs on a phone | standardize | «الحسابات» has 12 tabs in two rows, «المخزن» 10 (they overflow at 360), «التسويق» 7; the filter chips run to 13 (prices, houses) | `atlas.md` §3.1 "Longest strips"; `shell-log.json` → screens.tabs | M, F, O, S, Mk | medium | medium | Yes, and open: two approved patterns (digest §7.3: #183 / #229 against #186 / #229 point 4) | Show him both patterns. Do not pick one here. |
| IA-21 | Menu: «الإحصائيات» and the reports | move | Reports are in four places («الإحصائيات», «المخزن › التقارير», «الحسابات › التقارير», «التسويق › نظرة عامة»). «الإحصائيات» sits in the daily «الطلبات» group | `admin.html:127`; tabs in `shell-log.json` | M, F, O | low | small | No words of his on its place (digest) | Move «الإحصائيات» to the end of the menu, beside the other reports, or keep it last in its group. Link each report to the others. |
| IA-22 | «اليوم», Finance | remove | Finance's «الأرقام» shows production counts («١٤ مستني يتبعت، ١٢ عند المطابع والورش، ٢ رجعت») that she never acts on | `24-today-finance.m360.ar.webp`; `admin-today.js:324-338` | F | low | small | Yes: «الأرقام» for "all who see orders" (`8a828da`, 30 Nov) against "Finance only money" (#67) | Show «الأرقام» to the roles that move jobs. |
| IA-23 | A place the role may not open | state | A saved screen or a link (`/admin#rights` for the storekeeper) silently becomes «اليوم», and the address keeps `#rights` | `probe-log.json` → opsSavedAccounts, storeRightsLink; `admin-roles.js:108` | all | low | small | No | One quiet line on «اليوم»: «الصفحة دي مش ضمن صلاحياتك». Clear the address. |
| IA-24 | «الحسابات», the delivery tab | rename | One tab, two names by role: «إعدادات التوصيل والدفع» (Management) and «أسعار التوصيل» (Finance). Every daily tab also has a long and a short label | `i18n-admin-accounts.js:16-17`; atlas tab labels | M, F | low | small | Yes: small calls C, F (#67) | One name for both roles, with Management's extra parts inside. |
| IA-25 | Menu icons | standardize | «الإحصائيات» and «التسويق» use the same chart icon | `admin.html:127`, `136` (`data-icon="chart"`) | M | low | small | No | Give «التسويق» an icon of its own. |
| IA-26 | «الإنتاج», the chips | standardize | «مستني مراجعتك ↗» is the only chip that leaves the screen; all the others filter | atlas `management/360/ar/*-queue.json` controls | M, O | low | small | No (the place of «مستني الدفع» is digest §7.1 and is not raised here) | Make it a link under the chips («٢ مستنية مراجعتك في «المراجعة» ←»). |
| IA-27 | Menu for the five non-Management roles | move | For them «الإدارة والإعدادات» heads only their own requests and the log | `54-more-catalogue`, `59-more-storekeeper`, `63-more-marketing` | F, O, C, S, Mk | low | small | Yes: the 29 Nov menu | Put «طلباتي للموافقة» and «سجل النشاط» under the person's menu («حسابي»), or drop the group heading for them. |
| IA-28 | «المزيد», Finance | disclose | Three groups of one entry each («أدوات الإنتاج: المخزن», «التسويق: الكوبونات», «الفلوس: الموردين والمطابع والورش») | `25-more-finance.m360.ar.webp` | F | low | small | No | No group headings over a single entry. |
| IA-29 | Menu: «طلبات الحقوق» | move | A complaint about a design's rights, handled by Operations, sits among backups and the private preview | `admin.html:149`; `i18n-admin-rights.js:5` | O, M | low | small | Yes: the 29 Nov menu | Beside «مشاكل العملاء». |
| IA-30 | Menu: «عند المطابع والورش» for Finance | remove | Finance sees the board and its red badge ٤ but cannot move a job | `25-more-finance.m360.ar.webp`; `admin-roles.js:50` (`orders.view`) | F | low | small | No | The badge only for those who move jobs. Keep the board read-only for Finance if she needs it. |

Count: **6 high, 14 medium, 10 low.**

---

## 5. What is well organized and must stay

1. **One name from the menu to the title.** For all 24 screens, in both languages, the page title is the menu entry's
   own words (`admin.js:723-728`; no difference found for any role).
2. **Each role sees only its own.** A group heading shows only over something the role may open. The badges are the
   same in the menu, the bar and «المزيد» (`admin.js:464-468`, `490-495`, `592-595`). The two short bar words
   («الطلبات», «التصميمات») keep the bar on one line.
3. **The menu is shallow.** Every daily job is one to four taps from «اليوم» (section 3). The cards and shortcuts are
   the fastest way in. Keep them as the way in, and fix where they land (IA-02).
4. **Panels in place.** The order, the job, the problem and the send panel open beside the list. Back closes them and
   «المزيد» without leaving (#256, seen in `probe-log.json`).
5. **One search everywhere.** It finds an order by number, mobile, name, product code or coupon code, and opens the
   order in place (`shell-log.json` → search, Management and Finance). Catalogue's «اليوم» also shows the model of a
   card that lands exactly: «تصميمات موقوفة مؤقتًا ٥٧» opens on the chip «موقوف مؤقتًا ٥٧» (`56-card-catalogue-pausedDesigns`).

---

## 6. Three candidate menus

All three keep today's look, the panels, search, the badges and the bars' rule ("the role's daily screens, then
«المزيد»"). All three include the landing fixes IA-01 to IA-06, which need no menu change and serve every candidate.
The recomputed depth below counts those fixes in. Numbers are taps / screens of scroll / places.

### A. By the order of the work (one menu, filtered by role)

```
اليوم
الموافقات ٦                          (Management; others: «طلباتي للموافقة» under «حسابي»)
[الطلبات]   كل الطلبات · المراجعة · الإنتاج · عند المطابع والورش · فيلم DTF
[العملاء]   مشاكل العملاء · طلبات الحقوق · حسابات العملاء
[المخزن]    المخزن
[الفلوس]    الحسابات · الخزنة والبنوك · الموردين والمطابع والورش
[الكتالوج]  المنتجات · تصميمات جاهزة
[التسويق]   التسويق · الكوبونات
[التقارير والإعداد]  الإحصائيات · المطابع والورش · الفريق والصلاحيات · سجل النشاط · الافتتاح الخاص · النسخ الاحتياطي
```

| Job | Today | A |
|---|---|---|
| J05 Check a returned piece | 2 / 7.1 / 2 | 2 / 0 / 2 |
| J21 Change a price | 3 / 7.4 / 2 | 3 / 0 / 2 (search focused) |
| J13 Check a transfer | 4 / 0 / 3 | 3 / 0 / 3 |
| J17 Refund | 4 / ~1 / 3, no signal | 3 / 0 / 2 (card) |
| J19 Approve a request | 2 / 3.6 / 2 | 2 / ≤1 / 2 |
| J09 DTF film | 2 / 3.4 / 2 | 2 / 3.4 / 2 (page length, not menu) |
| J04 «استلمناها» | 2 / 2.9 / 2 | 2 / 2.9 / 2 |
| J22 Receive a delivery | 3 / 2.4 / 2 | 2 / ~1 / 2 (storekeeper card) |
| J23 Hand a slip over | 3 / — / 2, no signal | 2 / 0 / 2 (card) |
| J12 Rights request | 3 / 0 / 3 (in «المزيد», last group) | 3 / 0 / 3 (in «المزيد», «العملاء») |

- **Changes from what he approved:** the order of «الطلبات» (29 Nov; #122); «الموافقات», «طلبات الحقوق» and
  «المطابع والورش» move out of «الإدارة والإعدادات» / «أدوات الإنتاج» (29 Nov menu); «المخزن» leaves «أدوات الإنتاج»
  (picture wh-1, #202 C3, 3 Dec); «أدوات الإنتاج» disappears; «الإحصائيات» moves.
- **Cost for the main chat:** small for the menu (reorder `admin.html:119-151`, two group keys, `applyShell`'s two
  moves). Medium for the landing fixes and the storekeeper's cards.

### B. By role: one group per team, named after the team's work

```
اليوم
[التشغيل]   المراجعة · الإنتاج · عند المطابع والورش · فيلم DTF · كل الطلبات · مشاكل العملاء · طلبات الحقوق
[المخزن]    المخزن
[الحسابات]  الحسابات · الخزنة والبنوك · الموردين والمطابع والورش · حسابات العملاء
[الكتالوج]  المنتجات · تصميمات جاهزة
[التسويق]   التسويق · الكوبونات
[الإدارة]   الموافقات · الإحصائيات · المطابع والورش · الفريق والصلاحيات · سجل النشاط · الافتتاح الخاص · النسخ الاحتياطي
A staff member with one role sees their group flat, with no heading; Management sees all six.
Bars: Finance «اليوم · الطلبات · الحسابات · الموردين والمطابع والورش» (in place of «الخزنة والبنوك»);
storekeeper «اليوم · استلام · صرف · المخزن».
```

| Job | Today | B |
|---|---|---|
| J05 Check a returned piece | 2 / 7.1 / 2 | 2 / 0 / 2 |
| J21 Change a price | 3 / 7.4 / 2 | 3 / 0 / 2 |
| J13 Check a transfer | 4 / 0 / 3 | 3 / 0 / 3 |
| J17 Refund | 4 / ~1 / 3 | 3 / 0 / 2 |
| J19 Approve a request | 2 / 3.6 / 2 | 2 / ≤1 / 2 |
| J09 DTF film | 2 / 3.4 / 2 | 2 / 3.4 / 2 |
| J04 «استلمناها» | 2 / 2.9 / 2 | 2 / 2.9 / 2 |
| J22 Receive a delivery | 3 / 2.4 / 2 | 1 / ~1 / 2 (bar «استلام») |
| J23 Hand a slip over | 3 / — / 2 | 2 / 0 / 2 |
| J15 / J16 Supplier's bill, paying a house | 3 / 0 / 3 (through «المزيد») | 2 / 0 / 2 (on the bar) |

- **Changes from what he approved:** the group names and order (#67, 29 Nov; «التسويق», #139); Finance's bar (#75,
  29 Nov: «الخزنة والبنوك» on it); «المخزن» out of «أدوات الإنتاج» (wh-1); the group names match the role names, so
  IA-10 has to rename the roles.
- **Cost for the main chat:** medium. Every role's menu changes, «applyShell» gains the flat mode, and `BAR` changes
  for two roles.

### C. The smallest change from today

```
اليوم
[الطلبات]   كل الطلبات · المراجعة · الإنتاج · عند المطابع والورش · مشاكل العملاء · طلبات الحقوق · حسابات العملاء · الإحصائيات
[أدوات الإنتاج]  فيلم DTF · المطابع والورش
[المخزن]    المخزن
[الكتالوج]  المنتجات · تصميمات جاهزة
[التسويق]   التسويق · الكوبونات
[الفلوس]    الحسابات · الموردين والمطابع والورش · الخزنة والبنوك
[الإدارة والإعدادات]  الموافقات (moved to the top of «المزيد» and pinned under «اليوم» on a computer for Management) ·
             الفريق والصلاحيات · سجل النشاط · الافتتاح الخاص · النسخ الاحتياطي
```

| Job | Today | C |
|---|---|---|
| J05 Check a returned piece | 2 / 7.1 / 2 | 2 / 0 / 2 |
| J21 Change a price | 3 / 7.4 / 2 | 3 / 0 / 2 |
| J13 Check a transfer | 4 / 0 / 3 | 3 / 0 / 3 |
| J17 Refund | 4 / ~1 / 3 | 3 / 0 / 2 |
| J19 Approve a request | 2 / 3.6 / 2 | 2 / ≤1 / 2 |
| J09 DTF film | 2 / 3.4 / 2 | 2 / 3.4 / 2 |
| J04 «استلمناها» | 2 / 2.9 / 2 | 2 / 2.9 / 2 |
| J22 Receive a delivery | 3 / 2.4 / 2 | 2 / ~1 / 2 |
| J23 Hand a slip over | 3 / — / 2 | 2 / 0 / 2 |
| J12 Rights request | 3 / 0 / 3 | 3 / 0 / 3 (higher in «المزيد») |

- **Changes from what he approved:** «المخزن» gets its own group (wh-1, #202 C3); «طلبات الحقوق» moves (29 Nov
  menu); the order inside «الطلبات» (29 Nov; #122); «الموافقات» is pinned for Management (29 Nov menu).
- **Cost for the main chat:** small. Reorder a few `admin.html` lines, add one group key, and add one pinned entry.

**Common to all three.** The menu alone moves few numbers: today's depth is in the landings and in the long pages. The
jobs that stay long in every candidate (J09 film, J04 «استلمناها») are page length, for the production area's audit.

---

## 7. Questions only the owner can answer

1. **«الموافقات» to the top.** «الموافقات» is Management's daily inbox, and today it sits in the last group, below the
   fold. Should it move right under «اليوم» for Management? This changes the 29 Nov menu. Recommendation: **yes**.
2. **The storekeeper's and Marketing's «اليوم».** Both are empty today. Should each show its own "needed now" cards:
   for the storekeeper, the ones «المخزن › الرئيسية» already lists, with a slip waiting for «سلّم» first; for
   Marketing, carts, occasions and coupons waiting? Recommendation: **yes**.
3. **One menu filtered by role.** Should the dashboard keep one menu for everyone, each role seeing its part (candidates
   A or C), rather than a separate menu per team (B)? Recommendation: **yes**. Every shared screen then stays in one
   place for everyone, and that is what lets the team talk about "where" a thing is.

Checked first: none of these is answered in `decisions-digest.md`, in `CLAUDE.md` or in #67's record of the 29 Nov
menu. Question 1 changes an approved layout. Questions 2 and 3 were never put to him.
