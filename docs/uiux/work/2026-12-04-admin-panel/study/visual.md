# Visual audit (VS): what makes the dashboard look cluttered or uneven

Task 2026-12-04-admin-panel, audit VS. UI designer, 4 Dec 2026. Material: the atlas only (`atlas/metrics.json`, the contact
sheets, the full-size pictures and their text dumps in the scratchpad), commit `13c7d58`, golden test data. No server was
started and nothing was photographed again. Pictures cited are cropped into `shots/visual/`. All names are test data.

## 1. In ten lines: what "cluttered" is here

1. Too many things shout at once: on «الإنتاج» 28 filled buttons on one page (orange «إرسال للمطبعة/الورشة» and «استلمناها», dark «اصرف»), up to three buttons on one row; on «المنتجات» 49 dark «تعديل» buttons. The eye cannot find the one next step.
2. «اليوم» for Management has 18 "needs you now" cards of the same size, in three tints that do not rank them; on a computer the numbers card sits above them.
3. One state is said several ways at once: a late job is a pink row, a red bar segment, two red tags and two red date lines (five signals).
4. The normal state gets a coloured tag on every row («على الموقع» 48 times, «مدفوع» 26, «شغال» 8, «خامة سادة» + «بنخزّنه» 10 each), so the tags that matter drown.
5. The main action has three looks: the accent fill (orders, products, team), a dark fill (all of «المخزن», the books' «+ شيك جديد», «+ صندوق جديد»…), and solid green / red («الموافقات»), and a dark fill also marks a chosen tab or chip.
6. On a phone, navigation stacks before work: in «المخزن» the title, part name, place line, place chips and ten tabs end at about y 320; the first item is at y 598 to 778 of a 780 px screen.
7. Tabs, chips and number tiles are each drawn four ways (pills with arrows, a grid of boxes, underlines; four tile kinds with numbers in five colours).
8. Rows are tall for what they say on phones: an order card is about 325 px (2.4 orders a screen, 13.7 screens for 33 orders); a supplier row 215 px for a name and two buttons.
9. Text is set in 8 to 14 sizes in one first screen (median 10), with up to 24 texts under 13 px («كل الطلبات»).
10. Boxes sit inside boxes (card › table › tinted cells; card › option boxes › table), and most screens open with one to three lines of explanation before the first row.

## 2. The measure table

How to read it. One row per place as Management sees it, Arabic. "Score" is a rough clutter index made only to rank:
for each number, the place's value divided by the dashboard's median (font sizes, text colours, fills and taps in the
first screen; pill colour pairs / 3; main buttons and dark buttons / 2, capped at 6; screens tall / median / 2). Higher
is heavier. The other columns are the raw numbers from `atlas/metrics.json` (`fontSizesFirst`, `textColorsFirst`,
`bgColorsFirst`, `pills`, `pillPairs`, `primary`, `primaryFirst`, `darkButtons`, `tapFirst`, `under44`, `screens`), plus
"text under 13 px" counted from each place's dump (`texts` with `first` and `size < 13`). Script:
`/tmp/claude-0/s/648517087483/scratchpad/admin/visual/table.js`.

Two cautions. At 1366 the "targets under 44 px" number is mostly the side menu and links (`minTap` is 18 px on every computer
page) and is not a fault on a computer, so it is given at 360 only. Panels are measured on the panel alone, so their small
numbers are partly because they are narrow.

| # | place | kind | score 360 / 1366 | screens 360 / 1366 | taps 1st screen 360 / 1366 | main btns (all / 1st screen) | dark btns | font sizes 1st 360 / 1366 | text colours 1st 360 / 1366 | fills 1st 360 / 1366 | pills / colour pairs | text under 13 px, 1st screen 360 | targets under 44 px (360) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | queue «الإنتاج» | screen | 14.6 / 14.9 | 11.24 / 6.31 | 24 / 46 | 27 / 3 | 5 | 8 / 10 | 4 / 7 | 5 / 7 | 71 / 12 | 7 | 34 |
| 2 | products «المنتجات» | screen | 11.9 / 11.2 | 9.84 / 4.96 | 32 / 62 | 1 / 1 | 49 | 8 / 10 | 6 / 8 | 11 / 11 | 93 / 5 | 22 | 0 |
| 3 | housejobs «عند المطابع والورش» | screen | 12.0 / 10.8 | 7.66 / 3.24 | 21 / 40 | 3 / 0 | 0 | 10 / 10 | 13 / 14 | 15 / 17 | 36 / 7 | 21 | 0 |
| 4 | warehouse--rep--sheet «المخزن › التقارير › ورقة الجرد» | part | 9.8 / 11.9 | 122.85 / 23.8 | 29 / 42 | 0 / 0 | 1 | 11 / 11 | 6 / 9 | 8 / 10 | 361 / 5 | 11 | 10 |
| 5 | orders «كل الطلبات» | screen | 11.2 / 9.4 | 13.7 / 5.15 | 21 / 38 | 0 / 0 | 0 | 9 / 9 | 10 / 10 | 13 / 14 | 71 / 10 | 24 | 0 |
| 6 | approvals «الموافقات» | screen | 9.3 / 10.7 | 4.76 / 3.06 | 8 / 32 | 4 / 0 | 2 | 11 / 11 | 5 / 10 | 7 / 12 | 11 / 6 | 10 | 0 |
| 7 | warehouse--out «المخزن › صرف» | part | 10.3 / 9.4 | 5.8 / 2.25 | 26 / 43 | 2 / 0 | 5 | 13 / 10 | 5 / 7 | 7 / 9 | 15 / 4 | 17 | 8 |
| 8 | warehouse--rep «المخزن › التقارير» | part | 9.7 / 7.7 | 16.06 / 4.67 | 29 / 42 | 0 / 0 | 1 | 13 / 12 | 7 / 9 | 8 / 9 | 36 / 5 | 14 | 17 |
| 9 | warehouse--in «المخزن › استلام» | part | 8.7 / 8.2 | 6.17 / 2.82 | 26 / 44 | 1 / 0 | 2 | 13 / 11 | 5 / 8 | 7 / 10 | 6 / 5 | 12 | 16 |
| 10 | warehouse--items «المخزن › الأصناف» | part | 8.9 / 7.9 | 6.03 / 3.32 | 34 / 52 | 1 / 1 | 0 | 14 / 13 | 7 / 9 | 7 / 8 | 52 / 6 | 21 | 12 |
| 11 | activity «سجل النشاط» | screen | 6.9 / 9.8 | 55.66 / 38.4 | 11 / 36 | 0 / 0 | 0 | 8 / 9 | 4 / 6 | 5 / 6 | 480 / 4 | 6 | 0 |
| 12 | stock-item-card «A stock item's card» | panel | 8.6 / 8.1 | 5.69 / 4.05 | 30 / 42 | 0 / 0 | 1 | 12 / 13 | 5 / 8 | 8 / 8 | 14 / 7 | 12 | 131 |
| 13 | warehouse «المخزن» | screen | 8.5 / 8.2 | 6.63 / 2.4 | 23 / 41 | 0 / 0 | 3 | 13 / 13 | 5 / 7 | 6 / 11 | 16 / 5 | 15 | 5 |
| 14 | warehouse--qr «المخزن › ملصقات QR» | part | 8.6 / 7.4 | 5.7 / 1.4 | 33 / 50 | 0 / 0 | 2 | 12 / 11 | 6 / 8 | 7 / 9 | 33 / 5 | 12 | 8 |
| 15 | staff «الفريق والصلاحيات» | screen | 7.8 / 8.0 | 8.18 / 4.53 | 10 / 44 | 2 / 1 | 0 | 9 / 10 | 7 / 8 | 8 / 9 | 25 / 5 | 6 | 3 |
| 16 | parties «الموردين والمطابع والورش» | screen | 7.7 / 8.0 | 3.9 / 1.59 | 16 / 53 | 1 / 1 | 0 | 11 / 12 | 8 / 11 | 7 / 11 | 23 / 6 | 12 | 7 |
| 17 | accounts--cheques «الحسابات › الشيكات» | part | 7.0 / 8.4 | 2.35 / 1.27 | 16 / 50 | 0 / 0 | 1 | 10 / 11 | 6 / 12 | 7 / 15 | 9 / 6 | 9 | 0 |
| 18 | warehouse--tr «المخزن › التحويلات» | part | 8.1 / 7.2 | 4.09 / 2.09 | 25 / 37 | 1 / 0 | 1 | 13 / 13 | 6 / 8 | 9 / 10 | 11 / 4 | 15 | 9 |
| 19 | accounts--receipts «الحسابات › الإيصالات» | part | 7.0 / 7.7 | 4.49 / 2.12 | 25 / 58 | 0 / 0 | 1 | 10 / 10 | 5 / 9 | 6 / 10 | 25 / 5 | 9 | 0 |
| 20 | accounts--prices «الحسابات › الأسعار» | part | 6.3 / 8.2 | 5.73 / 6.16 | 33 / 80 | 0 / 0 | 0 | 9 / 11 | 5 / 8 | 6 / 9 | 45 / 3 | 19 | 0 |
| 21 | accounts--payroll «الحسابات › المرتبات» | part | 6.7 / 7.6 | 3.95 / 1.76 | 17 / 53 | 2 / 0 | 0 | 10 / 11 | 5 / 10 | 6 / 10 | 8 / 4 | 11 | 2 |
| 22 | warehouse--count «المخزن › جرد» | part | 7.2 / 6.8 | 3.44 / 1.59 | 26 / 41 | 1 / 0 | 0 | 13 / 13 | 6 / 9 | 7 / 10 | 5 / 4 | 15 | 5 |
| 23 | accounts--boxes «الحسابات › الصناديق الفرعية» | part | 6.3 / 7.4 | 2.74 / 1.46 | 15 / 50 | 0 / 0 | 2 | 11 / 12 | 4 / 9 | 6 / 10 | 10 / 4 | 10 | 0 |
| 24 | warehouse--buy «المخزن › قائمة الشراء» | part | 7.2 / 6.4 | 7.94 / 3.93 | 30 / 45 | 0 / 0 | 0 | 13 / 11 | 6 / 9 | 7 / 9 | 27 / 3 | 16 | 34 |
| 25 | house-page «A printer's / workshop's page» | panel | 6.3 / 7.2 | 3.97 / 2.25 | 14 / 46 | 1 / 1 | 0 | 9 / 12 | 5 / 9 | 6 / 9 | 11 / 5 | 7 | 10 |
| 26 | library «تصميمات جاهزة» | screen | 6.9 / 6.5 | 11.77 / 5.5 | 32 / 65 | 1 / 1 | 0 | 8 / 8 | 4 / 6 | 6 / 7 | 11 / 2 | 11 | 1 |
| 27 | accounts--setup «الحسابات › إعداد الدفاتر» | part | 5.7 / 7.1 | 6.44 / 2.77 | 16 / 65 | 2 / 0 | 0 | 11 / 11 | 4 / 9 | 5 / 8 | 1 / 1 | 9 | 0 |
| 28 | warehouse--ws «المخزن › المطابع والورش» | part | 6.7 / 6.0 | 2.34 / 1.14 | 26 / 38 | 0 / 0 | 1 | 14 / 12 | 5 / 8 | 7 / 10 | 8 / 3 | 13 | 5 |
| 29 | houses «المطابع والورش» | screen | 6.3 / 6.3 | 5.75 / 3.28 | 11 / 32 | 1 / 1 | 0 | 11 / 11 | 7 / 9 | 6 / 8 | 13 / 3 | 7 | 24 |
| 30 | marketing--tools «التسويق › الأدوات» | part | 6.1 / 6.4 | 1.86 / 1 | 17 / 33 | 2 / 1 | 0 | 8 / 11 | 5 / 10 | 7 / 9 | 4 / 3 | 9 | 1 |
| 31 | cash «الخزنة والبنوك» | screen | 6.1 / 6.4 | 10.76 / 6.88 | 25 / 49 | 0 / 0 | 0 | 10 / 12 | 4 / 6 | 6 / 7 | 37 / 2 | 6 | 0 |
| 32 | warehouse--rep--ws «المخزن › التقارير › هالك المطابع والورش» | part | 6.5 / 5.9 | 1.37 / 1 | 31 / 44 | 0 / 0 | 1 | 12 / 10 | 6 / 10 | 7 / 10 | 2 / 2 | 12 | 10 |
| 33 | preview «الافتتاح الخاص» | screen | 6.2 / 6.1 | 1.77 / 1 | 12 / 48 | 1 / 1 | 0 | 11 / 12 | 8 / 9 | 7 / 8 | 5 / 3 | 6 | 0 |
| 34 | accounts--partners «الحسابات › الشركاء والأصول» | part | 5.7 / 6.4 | 2.7 / 1.36 | 14 / 46 | 0 / 0 | 1 | 13 / 15 | 7 / 9 | 7 / 10 | 1 / 1 | 9 | 0 |
| 35 | warehouse--rep--moves «المخزن › التقارير › حركة صنف» | part | 6.3 / 5.7 | 4.23 / 1.42 | 33 / 46 | 0 / 0 | 1 | 11 / 11 | 6 / 11 | 6 / 8 | 1 / 1 | 11 | 10 |
| 36 | coupons «الكوبونات» | screen | 6.0 / 6.0 | 2.05 / 1.15 | 19 / 51 | 1 / 1 | 0 | 9 / 11 | 6 / 8 | 7 / 8 | 8 / 3 | 9 | 0 |
| 37 | stats «الإحصائيات» | screen | 5.8 / 5.8 | 6.91 / 2.32 | 13 / 40 | 0 / 0 | 0 | 9 / 11 | 5 / 8 | 6 / 7 | 6 / 4 | 14 | 0 |
| 38 | supplier-page «A supplier's page» | panel | 5.6 / 5.9 | 2 / 1.31 | 19 / 46 | 1 / 1 | 0 | 9 / 10 | 5 / 7 | 6 / 9 | 3 / 3 | 8 | 4 |
| 39 | accounts--settings «الحسابات › الإعدادات» | part | 5.3 / 6.0 | 2.02 / 1.26 | 18 / 49 | 2 / 1 | 0 | 8 / 11 | 4 / 7 | 5 / 8 | 2 / 2 | 6 | 0 |
| 40 | accounts «الحسابات» | screen | 5.3 / 5.9 | 3.83 / 2.53 | 20 / 48 | 0 / 0 | 0 | 10 / 12 | 5 / 8 | 5 / 8 | 4 / 3 | 6 | 0 |
| 41 | accounts--expenses «الحسابات › المصروفات» | part | 5.1 / 6.1 | 1 / 1 | 21 / 54 | 1 / 1 | 0 | 9 / 12 | 5 / 8 | 5 / 8 | 2 / 2 | 6 | 0 |
| 42 | review «المراجعة» | screen | 5.6 / 5.6 | 1.34 / 1 | 9 / 24 | 0 / 0 | 0 | 7 / 8 | 8 / 9 | 8 / 10 | 7 / 4 | 13 | 0 |
| 43 | marketing--occasions «التسويق › المواسم» | part | 5.4 / 5.6 | 5.59 / 1.86 | 21 / 49 | 0 / 0 | 0 | 8 / 12 | 6 / 8 | 4 / 7 | 15 / 3 | 10 | 14 |
| 44 | accounts--home «الحسابات › خلاصة الفلوس» | part | 5.0 / 6.1 | 4.05 / 1.9 | 12 / 41 | 0 / 0 | 1 | 10 / 13 | 5 / 9 | 4 / 9 | 2 / 2 | 12 | 3 |
| 45 | warehouse--rep--slow «المخزن › التقارير › الراكد» | part | 6.0 / 5.0 | 1.06 / 1 | 34 / 47 | 0 / 0 | 1 | 11 / 10 | 6 / 8 | 6 / 7 | 1 / 1 | 11 | 15 |
| 46 | accounts--reports «الحسابات › التقارير» | part | 4.8 / 6.0 | 1.97 / 1.58 | 23 / 55 | 0 / 0 | 1 | 11 / 11 | 4 / 9 | 4 / 8 | 1 / 1 | 8 | 8 |
| 47 | today «اليوم» | screen | 5.4 / 5.4 | 3.64 / 2.14 | 15 / 38 | 0 / 0 | 0 | 10 / 13 | 6 / 7 | 6 / 7 | 7 / 3 | 6 | 0 |
| 48 | film «فيلم DTF» | screen | 4.9 / 5.9 | 2.42 / 1.35 | 12 / 33 | 1 / 0 | 0 | 10 / 12 | 4 / 7 | 4 / 10 | 7 / 3 | 11 | 8 |
| 49 | marketing--messages «التسويق › الرسائل» | part | 5.4 / 5.2 | 3.55 / 1.91 | 19 / 37 | 1 / 0 | 0 | 12 / 10 | 4 / 6 | 5 / 8 | 6 / 2 | 9 | 3 |
| 50 | product-editor «Product editor» | panel | 5.0 / 5.4 | 2.93 / 2.25 | 19 / 35 | 1 / 0 | 0 | 7 / 10 | 4 / 7 | 6 / 8 | 2 / 2 | 6 | 0 |
| 51 | marketing--campaigns «التسويق › الحملات والمؤثرين» | part | 5.2 / 5.0 | 3.7 / 1.78 | 23 / 36 | 1 / 0 | 0 | 11 / 11 | 4 / 7 | 5 / 8 | 1 / 1 | 8 | 0 |
| 52 | order-waiting-payment «Order panel: waiting for payment (POD-1027)» | panel | 5.4 / 4.5 | 2.44 / 1.88 | 9 / 10 | 2 / 1 | 0 | 8 / 7 | 6 / 6 | 6 / 6 | 3 / 2 | 4 | 1 |
| 53 | rights «طلبات الحقوق» | screen | 4.7 / 5.1 | 1 / 1 | 12 / 36 | 1 / 1 | 0 | 10 / 11 | 4 / 6 | 6 / 6 | 2 / 2 | 8 | 0 |
| 54 | marketing--carts «التسويق › السلات والعملاء» | part | 5.1 / 4.7 | 2.55 / 1.46 | 23 / 35 | 0 / 0 | 0 | 13 / 12 | 4 / 6 | 5 / 8 | 4 / 2 | 12 | 0 |
| 55 | order-in-production «Order panel: at a workshop, late (POD-1007)» | panel | 5.3 / 4.4 | 2.32 / 1.68 | 8 / 8 | 1 / 0 | 0 | 8 / 7 | 8 / 9 | 6 / 7 | 3 / 2 | 4 | 1 |
| 56 | backup «النسخ الاحتياطي» | screen | 4.5 / 4.9 | 1.01 / 1 | 10 / 34 | 2 / 2 | 0 | 9 / 10 | 5 / 7 | 4 / 6 | 1 / 1 | 6 | 0 |
| 57 | marketing «التسويق» | screen | 4.6 / 4.5 | 2.56 / 1.27 | 22 / 35 | 0 / 0 | 0 | 10 / 11 | 5 / 9 | 5 / 7 | 1 / 1 | 12 | 0 |
| 58 | customers «حسابات العملاء» | screen | 4.3 / 4.4 | 4.11 / 1.91 | 13 / 38 | 0 / 0 | 0 | 8 / 10 | 4 / 5 | 5 / 6 | 3 / 2 | 6 | 0 |
| 59 | problems «مشاكل العملاء» | screen | 4.0 / 4.5 | 1 / 1 | 9 / 24 | 0 / 0 | 0 | 10 / 11 | 4 / 6 | 6 / 7 | 2 / 2 | 7 | 0 |
| 60 | marketing--visitors «التسويق › الزوار والمصادر» | part | 4.4 / 4.0 | 3.2 / 1.63 | 22 / 35 | 0 / 0 | 0 | 11 / 10 | 4 / 6 | 4 / 6 | 1 / 1 | 7 | 0 |
| 61 | order-shipped «Order panel: shipped (POD-1006)» | panel | 4.5 / 3.8 | 2.13 / 1.55 | 8 / 8 | 1 / 0 | 0 | 8 / 7 | 7 / 8 | 5 / 6 | 4 / 1 | 6 | 1 |
| 62 | job-panel «A job's panel» | panel | 4.2 / 3.7 | 1.71 / 1.46 | 1 / 2 | 1 / 0 | 0 | 6 / 7 | 6 / 6 | 8 / 8 | 2 / 1 | 5 | 1 |

All 62 places are listed, ranked by the sum of the two scores. The ranking at each width alone is in section 2.3.

### 2.1 What a calm and a heavy screen of this dashboard measure (Management, 360, first screen)

| number | calm (the five calmest working screens: «المراجعة», «مشاكل العملاء», «حسابات العملاء», «الخزنة والبنوك», the prices part folded on a phone) | heavy (the five heaviest: «الإنتاج», «عند المطابع والورش», «المنتجات», «كل الطلبات», «المخزن › الأصناف») | dashboard median | proposed target |
|---|---|---|---|---|
| font sizes | 7 to 10 | 8 to 14 | 10 (11 at 1366) | 8 at most (the 7-step scale of design-system §5 #16, plus 16 px fields) |
| text colours | 4 to 5 (8 on «المراجعة», from its tags) | 6 to 13 | 5 (8 at 1366) | 5 |
| fills (background colours) | 5 to 6 | 7 to 15 | 6 (8 at 1366) | 6 |
| pill colour pairs on the page | 2 to 4 | 5 to 12 | 3 | 3 (neutral, amber, red; green and blue only where they carry a decision) |
| filled buttons (accent + dark) on the page | 0 to 1 | 1 to 54 | 1 | 1 per screen or panel, none repeated on rows |
| taps in the first screen | 9 to 25 | 21 to 34 | 20 (42 at 1366) | 20 at 360 |
| text under 13 px in the first screen | 6 to 13 | 21 to 24 | 10 | only tag and caption text (12 px), nothing under 12 |
| y of the first useful row (360 × 780) | 129 to 280 | 328 to 778 | | 400 (half the screen) |
| targets under 44 px at 360 | 0 | 0 to 131 | 1 | 0 |

### 2.2 Other roles, where they differ

| role | place | 360: screens / taps / sizes / colours / fills / pills | 1366: screens / taps / sizes | what differs |
|---|---|---|---|---|
| Management | «اليوم» | 3.64 / 15 / 10 / 6 / 6 / 7 | 2.14 / 38 / 13 | 18 "needs you now" cards (counted from the dump, numbers of 30 px) |
| Operations | «اليوم» | 2.95 / 15 / 10 / 6 / 6 / 7 | 1.95 / 37 / 13 | 13 cards |
| Finance | «اليوم» | 2.82 / 13 / 9 / 5 / 5 / 6 | 1.81 / 34 / 13 | 10 cards; the «الأرقام» line shows production counts (picture `today.finance.360.ar.webp`) |
| Catalogue | «اليوم» | 1.48 / 9 / 11 / 7 / 5 / 3 | 1.38 / 32 / 13 | 2 cards and a «✓ كل ده تمام» line: calm |
| storekeeper | «اليوم» | 1 / 6 / 7 / 3 / 2 / 0 | 1 / 12 / 11 | three plain cards, no counts: the calmest home |
| Marketing | «اليوم» | 1 / 5 / 6 / 6 / 5 / 3 | 1 / 11 / 9 | one card of recent changes: calm |
| storekeeper | «المخزن» home | first task at y 604 (Management: 763) | | one place, so no place chips: one line shorter (`warehouse.storekeeper.360.ar.webp`) |
| storekeeper | «المخزن › الأصناف» | first item at y 598 (Management: 658) | | same reason |
| Operations | the three order panels | status error (HTTP 403 on the payment picture) | | the atlas marks them `error`; not judged here |

Averages per role (atlas §4): font sizes in the first screen 7.5 (Catalogue) to 11.4 (storekeeper) at 360; pill pairs 1.5
(Marketing) to 3.6 (Operations). The storekeeper's screens are tall and type-heavy (all of «المخزن»), Marketing's and
Catalogue's are the calmest.

### 2.3 Ranking at each width (Management, Arabic; heaviest first, by the score above)

- 360: «الإنتاج» 14.6, «عند المطابع والورش» 12.0, «المنتجات» 11.9, «كل الطلبات» 11.2, «المخزن › صرف» 10.3, «ورقة الجرد» 9.8,
  «المخزن › التقارير» 9.7, «الموافقات» 9.3, «المخزن › الأصناف» 8.9, «استلام» 8.7, «ملصقات QR» 8.6, the stock item's card 8.6,
  «المخزن» 8.5, «التحويلات» 8.1, «الفريق والصلاحيات» 7.8, «الموردين والمطابع والورش» 7.7 … calmest: the job panel 4.2,
  «مشاكل العملاء» 4.0, «حسابات العملاء» 4.3.
- 1366: «الإنتاج» 14.9, «ورقة الجرد» 11.9, «المنتجات» 11.2, «عند المطابع والورش» 10.8, «الموافقات» 10.7, «سجل النشاط» 9.8,
  «كل الطلبات» 9.4, «المخزن › صرف» 9.4, «الشيكات» 8.4, «استلام» 8.2, «المخزن» 8.2, «الأسعار والتكاليف» 8.2 … calmest: the job panel 3.7,
  the shipped order 3.8, «الزوار والمصادر» 4.0.
- English pages scroll sideways where Arabic does not: «الإحصائيات» (both widths), the stock item's card (360), «المخزن › التقارير» (1366)
  (atlas §5). «استلام» scrolls sideways in both languages at 360.

## 3. The patterns: the causes that explain most of what is seen

Counts are from the Management dumps at 360 (script `/tmp/claude-0/s/648517087483/scratchpad/admin/visual/pat.js`) unless
said otherwise. Pictures are in `shots/visual/`.

**P1. Every row carries its own filled action button.** A filled (accent or dark) button repeated on three rows or more:
«الإنتاج» 28 («📤 إرسال للمطبعة/الورشة» ×9, «استلمناها» ×9, «راجع الدفع» ×5, «اصرف» ×5), «المنتجات» 49 (dark «تعديل»), «المخزن › صرف»
5 (dark «اصرف»), «الموافقات» 4 («وافق»). Outlined buttons on every row add to it: «افتح الطلب» ×33, «ضيف أو صحّح الرصيد» and
«رابط تغيير كلمة المرور» ×13 each, «كشف حساب» and «ادفع» ×10 each, «إيقاف مؤقت» ×48, «تعديل / اعمل رابط حملة / اعمل رسالة عروض»
×14 each («المواسم»). 9 places. On a phone each button is full width and 44 to 48 px tall, so the buttons, not the names, make
the rhythm of the list. Picture: `queue.360.ar.webp` (rows with outlined, dark and orange buttons; the orange label wraps on
three lines), `products.1366.ar.webp`.

**P2. A state is shown several ways at once.** A late job on «عند المطابع والورش» and in its panel: pink row (or pink box),
red segment in the step bar, tag «متأخر ٤ أيام», tag «فات معاد العميل», red date, red sentence «العميل كان لازم يستلم…»: five or
six signals for one fact. A shipped order in «كل الطلبات»: «تم الشحن» tag + «مدفوع» tag + the shipping line. A cheque: tag
«اتودع ٢٩ نوفمبر» + tag «⏰ متأخر ٥ يوم» + an amber banner above the table saying it again. 4 places. Pictures:
`housejobs.360.ar.webp`, `job-panel.360.ar.webp`, `accounts--cheques.1366.ar.webp`.

**P3. The normal state gets a coloured tag on every row.** «على الموقع» ×48 («المنتجات») and ×51 («تصميمات جاهزة»), «مدفوع» ×26
(«كل الطلبات»), «شغال» ×8 (team) and ×4 (coupons), «خامة سادة» and «بنخزّنه» ×10 each («الأصناف»; «خامة سادة» ×291 on the count
sheet), «جاهز للصرف» ×5, «مطبعة/ورشة» ×6 (beside an icon that already says it), «مستني» ×6 on «الموافقات» (every card there is
waiting), «محتاجة مراجعة» on every card under the title «مستنية مراجعتك». 10 places. The tags that need attention («من غير
تكاليف», «متأخر») look the same as these. Pictures: `products.360.ar.webp`, `warehouse--items.360.ar.webp`, `staff.360.ar.webp`.

**P4. The main action has three looks, and the dark fill means two things.** Accent fill: «+ منتج جديد», «ضيف حد للفريق»,
«+ فاتورة شراء», «كوبون». Dark fill as the action: every action in «المخزن» («استلم وعِدّ», «استلم», «اصرف», «🖨️ اطبع», «استلم منهم»,
«عِدّه») and the books' «+ شيك جديد», «+ صندوق جديد», «+ إيصال بإيدك», «⬇ Excel للمحاسب», «+ أصل جديد», «راجعهم»: 21 of 62 places have a
dark-filled action (Management, 360), against 1 median accent button. Solid green and solid red: «احتفظ بيها كمنتج جاهز» / «هالك», a green tint «اعتمد الهالك» / red outline «ارفض», and
the WhatsApp green «اسألهم». The same dark fill is also the chosen tab, the chosen chip, the chosen place. On «الموافقات» five
different yes / no styles sit on one page. Pictures: `approvals.360.ar.webp`, `warehouse.360.ar.webp`, `accounts--cheques.1366.ar.webp`.

**P5. Navigation is stacked before the work on phones.** «المخزن» (all 15 parts, reports and the item card): title, part name
with ⓘ, «📍 المكان» line with «⚙️ الأماكن», a row of place chips, then the 10-tab strip; the reports add a third row of chips.
The first item sits at y 658 («الأصناف»), 739 («التحويلات»), 763 (home task), 778 («استلام»), 1111 (the item card's table), 1232
(«التقارير»), on a 780 px screen. «الحسابات» stacks two rows of tabs (4 boxes and 4 boxes) and a period chip row: first useful
amount at y about 400, first product of the prices at 475. «التسويق»: tabs, then period chips, then «Excel». 34 of 62 places carry at least one strip of tabs. Pictures:
`warehouse.360.ar.webp`, `warehouse--items.360.ar.webp`, `warehouse--rep.360.ar.webp`.

**P6. Tabs and chips are drawn four ways, and look alike.** Parts of «المخزن»: round pills with side arrows, dark when chosen.
Parts of «الحسابات»: on phones a grid of rectangles; on computers two rows of boxes with «الإدارة بس» and «جديد» tags inside.
«التسويق»: underlined tabs. Filters: round `.na-chip` (dark when on), the square shop `.chip` in «كل الطلبات», the warehouse `.wchip`
that wraps on four lines in «الأصناف», and a pink ring on the chosen «الكل» in «الإنتاج». A chosen tab and a chosen filter are the
same dark pill, so «المخزن» shows two dark pills stacked (place and part). Design-system §5 #8 and #11. Pictures:
`warehouse.1366.ar.webp`, `accounts.1366.ar.webp`, `orders.1366.ar.webp`, `queue.1366.ar.webp`.

**P7. Number tiles are drawn four ways, with numbers in many colours.** «عند المطابع والورش»: five tiles with numbers in black,
red, amber, blue and green, one tile pink. «المخزن»: amber numbers on two of five tiles. «الموردين…»: red and amber amounts.
«الشيكات»: amber and red amounts. «اليوم»: 30 px accent or amber numbers. Four components (`.na-num`, `.st-tile`, `.hj-tile`,
`.wnum`; design-system §5 #10). 8 places. Pictures: `housejobs.1366.ar.webp`, `parties.360.ar.webp`.

**P8. Equal weight on «اليوم».** 18 cards for Management (13 Operations, 10 Finance), each with a 30 px number, a bold title and
a two-to-three-line explanation, in three tints (accent-soft, amber, white) that follow the card's kind, not how urgent it is
today. The «الأرقام» count «١٤ مستني يتبعت» sits above a card «٩ مستني يتبعت» (two numbers for one name on one screen; pieces
against jobs, for the words specialist). On a computer «الأرقام» (about 300 px) comes before «محتاج منك دلوقتي». Pictures:
`today.360.ar.webp`, `today.1366.ar.webp`.

**P9. Tall rows on phones.** «كل الطلبات»: a card is about 325 px (number, date, expected date, name, mobile, governorate,
thumbnail, product name, two tags, delivery line, «افتح الطلب») = 2.4 orders a screen, 13.7 screens for 33 orders. «المنتجات»
130 px a product (9.84 screens for 50). «الموردين…» 215 px a supplier. «الإنتاج» 170 to 330 px a job. The price on an order card
floats on its own line, aligned with nothing. Pictures: `orders.360.ar.webp`, `parties.360.ar.webp`.

**P10. Many sizes and small text.** 8 to 14 font sizes in a first screen (median 10 at 360, 11 at 1366), half-pixel sizes
(11.3, 11.5, 11.7, 12.1, 12.5, 13.3, 13.5, 14.5, 15.5) on every screen; «المخزن» parts carry 13 or 14 sizes. Texts under 13 px in
the first screen: «كل الطلبات» 24, «المنتجات» 22, «عند المطابع والورش» 21, «الأصناف» 21, «الأسعار» 19. 60 of 62 places have at
least five such texts in the first screen.

**P11. Boxes inside boxes, and leads before lists.** «عند المطابع والورش»: page › house card › table › pink row › tags. «الموافقات»:
card › two option boxes › table with amber cells › amber note › dark button. The item card: card › bordered box › 36 × 29 px
cells, some tinted. «الشيكات»: lead line › grey note box › four tiles › amber banner › green banner › table. Lead texts of 110 to
184 characters before the first row on «الإنتاج» (group lead), «المطابع والورش», «الموافقات», «الشيكات»; «المخزن» already put its lead
behind ⓘ (approved #229) and reads calmer for it. Pictures: `approvals.1366.ar.webp`, `accounts--cheques.1366.ar.webp`.

**P12. Small targets inside the warehouse card and on job rows.** The stock item's card: 125 quantity cells are buttons of 38 × 29
px at 360 (131 targets under 44 px on that place). «الإنتاج»: the order number (66 × 24) and the printer's name (164 to 222 × 24)
are links 24 px tall on every row (34 targets under 44 px). «المخزن › التقارير» 17, «استلام» 16, «الأصناف» 12.

## 4. Screen by screen (read full size at 360 and, where marked, 1366)

Format: **eye lands first** / competes / repeats / does not line up / density / phone before the first useful thing.

**«اليوم» (Management; 360 and 1366; Finance and storekeeper at 360)** `today.360.ar.webp`, `today.1366.ar.webp`, `today.finance.360.ar.webp`
- Eye: 360, the red «٢ تصميمات مستنية مراجعتك» card (right) and the red «١ مشاكل من العملاء» (left): fine. 1366: the «الأرقام» card
  with eight 22 px numbers and four period chips; the cards start at y 525.
- Competes: 18 cards, all 96 px or taller, numbers 30 px, three tints; 7 of them red-tinted. Then «نظرة سريعة» (five tiles), then
  «آخر الطلبات». 3.6 screens.
- Repeats: every card's two-line explanation («ابعتها لمطبعة أو ورشة», «وصلت للحد اللي بننبه عنده…» twice, word for word).
- Two numbers for «مستني يتبعت» on one screen (14 above, 9 in a card).
- Finance: the same «الأرقام» line of production counts (14 / 12 / 2) opens Finance's home.
- Storekeeper and Marketing: one screen, three plain cards: calm.

**«الإنتاج» (360, 1366)** `queue.360.ar.webp`, `queue.1366.ar.webp`
- Eye: the orange «📤 إرسال للمطبعة/الورشة» on the first row; then the next orange one 170 px down: every row pulls equally.
- Competes: 9 filter chips (two lines at 1366, one sideways line on a phone), group title, a three-line lead, then rows with two
  or three buttons (outlined «التفاصيل والملفات», dark «اصرف ٣», orange send). 28 filled buttons on the page, 12 pill colour pairs.
- Repeats: «التفاصيل والملفات» ×23 (the row could open the job card itself; the approved job card is a side panel).
- Lines up badly: at 1366 the orange button moves left when a dark «اصرف» joins the row, so the actions do not form a column; at
  360 the orange label breaks over two or three lines («📤 إرسال / للمطبعة/ / الورشة») while its neighbours are one line.
- The chosen «الكل» chip has a pink ring (design-system §5 #6), unlike every other chip.
- Phone: first row at y 328. Good. A late row is about 220 px (noted in the digest, #251).

**«عند المطابع والورش» (360, 1366)** `housejobs.360.ar.webp`, `housejobs.1366.ar.webp`
- Eye: the pink tile «٤ متأخرة» (good), then the pink rows below.
- Competes: five tiles in five number colours; 7 filter chips; per house a line with four tags (green «في المعاد ١٠٠٪», grey
  «متوسط ١٫٢ يوم», red «أعاد ١ من ٢», amber «ليه علينا ٨٢٠ ج.م.») and a green «واتساب» button; per job a green «اسألهم» or
  «فكّرهم». 13 text colours, 15 fills at 360 (the most of any place).
- Repeats: late said five ways on one row (P2); the green WhatsApp tint on 10 buttons.
- At 1366 the table is calm and lined up; the phone version stacks label / value pairs in two columns that read as a table
  without lines («اتبعت» / «المعاد», «التكلفة» / «الكمية»).

**The job panel (360)** `job-panel.360.ar.webp`
- Eye: the pink box with red dates. Good for a late job, but the title's tag, the bar and the box say it three times more.
- Bottom: six stacked actions (green «اسألهم على واتساب», «غيّر المعاد», «اكتب ملاحظة», orange «جاهزة للاستلام», «استلمناها», and
  «ضيف صورة العينة» higher up). The orange one is the next step; it sits fourth.
- Calm otherwise: the timeline reads well (keep).

**«كل الطلبات» (360, 1366)** `orders.360.ar.webp`, `orders.1366.ar.webp`
- Eye: the amber «الدفع:» box with «اعرضهم» (approved, right).
- Competes: 10 state chips with counts in five colours (amber, grey, blue, red); search; «فلاتر أكتر ▾»; sort.
- Repeats: «افتح الطلب» ×33; «مدفوع» ×26.
- Density: 325 px a card on a phone (P9); 137 px a row at 1366 for four short lines; the thumbnail of the product sits alone in a
  column with its name in grey under it on phones.
- Different part: these chips are the shop's square `.chip`, not the round `.na-chip` of every other list.

**The order panel (360 waiting for payment; 1366 at a workshop)** `order-waiting-payment.360.ar.webp`
- Eye: «الدفع: تحويل مستني مراجعتك» and the picture: right.
- Competes: the pale orange «سجّل تحويل وصل» (it looks disabled) and, two screens lower, a full orange «سجّل إنه اتشحن» with
  four open shipping fields, on an order that is not paid and not made (shipping is refused while a piece is not done, #245).
- The five «مراحل الطلب» boxes sit in a 2 + 2 + 1 grid on a phone; on a computer in one row. Fine at 1366.

**«المراجعة» (360)** `review.360.ar.webp`
- Calm (7 sizes, 9 taps). Eye: the first card. Each card: violet «محتاجة مراجعة» under the heading «مستنية مراجعتك» (said twice),
  green «مدفوع», amber note. The sub-lines under the two headings are bold and nearly as dark as the headings.

**«الموافقات» (360, 1366)** `approvals.360.ar.webp`, `approvals.1366.ar.webp`
- Eye: the first card's bordered option «✓ المطبعة/الورشة تدفع من الأول», then the only filled button «خليها علينا».
- Competes: five decision styles on one page (dark «خليها علينا» / «اعتمد: هالك علينا»; green tint «اعتمد الهالك» + red outline
  «ارفض»; solid green «احتفظ بيها كمنتج جاهز» + solid red «هالك»; orange «وافق» + outline «ارفض» for the team's requests).
- Repeats: «الإدارة بس» on each warehouse card (only Management sees this screen); «مستني» on every request.
- Boxes inside boxes: card › option boxes › table with amber cells › amber note (P11).

**«المخزن» home (360, 1366; storekeeper 360)** `warehouse.360.ar.webp`, `warehouse.1366.ar.webp`, `warehouse.storekeeper.360.ar.webp`
- Eye: two stacked dark pills («كل الأماكن», «الرئيسية»), then the tiles. «مطلوب النهارده», the actual to-do list, starts at y 763
  (360) and at 503 (1366, beside «قرب يخلص»).
- Competes: 5 tiles (two with amber numbers, one with an amber tag «الإدارة والحسابات بس»); each to-do row has its own full-width
  dark button («استلم وعِدّ», «استلم», «اصرف») or an outlined one: dark, outlined, dark, outlined in a column.
- 1366: ten tabs in two lines plus five place chips plus a two-line lead above everything.

**«المخزن › الأصناف» (360)** `warehouse--items.360.ar.webp`
- Eye: the orange «+ صنف جديد» (good), but under it eight filter chips wrap over four lines (`.wchip`, not the one-line sideways
  `.na-chip` row used elsewhere): the first item is at y 658.
- Repeats: «خامة سادة» (blue) and «بنخزّنه» (green) on every blank's row; the big quantity sits alone on its own line at the end.

**The stock item's card (360)**
- Opens as a part under the full warehouse chrome (title, place chips, tabs), not as a panel; its own table starts at y 1111.
- The quantity grid: 125 cells of 38 × 29 px, white, amber or red, inside a bordered box (P11, P12).

**«المخزن › استلام» (360)** `warehouse--in.360.ar.webp`
- The page scrolls sideways at 360 in both languages (atlas `sideways: true`): the title «المخزن» and the left edge are cut; the
  receipt form is wider than the screen.

**«المخزن › صرف» (360)** `warehouse--out.360.ar.webp`
- Each piece: a card with a green «جاهز للصرف» tag and a full-width dark «اصرف ١» under it: the tag and the button say the same.
  This is the approved picture wh-4 (3 Dec).

**«المخزن › التقارير» (360)** `warehouse--rep.360.ar.webp`
- Three layers of navigation (places, parts, five report chips on two lines) and a dark «🖨️ اطبع» before the first number at
  y 1232; the report's green «✅ مطابق للدفاتر» box and tiles then follow.

**«الموردين والمطابع والورش» (360, 1366)** `parties.360.ar.webp`
- 1366 is clean: four tiles, search, chips, the two add buttons, rows with name, kind tag, amount, late tag, two small buttons.
- 360: the orange «+ فاتورة شراء» comes after four tiles, search and chips (y 520); each row is 215 px with «كشف حساب» and «ادفع»
  as two full-width buttons; «مطبعة/ورشة» tag next to the building icon that already says it; red and amber amounts in the tiles.

**A printer's or workshop's page (360)**
- Eye: the orange «سجّل فاتورتهم» (approved as the only main action, #240): right. Then three outlined buttons in a row, four tiles,
  a price table in grey cells, and the jobs list with tags in four colours («عندها» blue, «رجعت» green, «من غير سعر: حدده» amber).

**«الخزنة والبنوك» (1366)** `cash.1366.ar.webp`
- Calm and lined up: four balance tiles, one chip row, three outlined actions, then movement rows with the amount at the end in
  green. «جرد» repeats on each tile and in the toolbar (five times).

**«الحسابات» first part and «الأسعار والتكاليف» (360, 1366)** `accounts.1366.ar.webp`
- Eye at 1366: the two rows of part tabs (4 + 8 boxes, three with «الإدارة بس» tags, one row labelled «جديد»), then the period chips:
  the chosen tab and the chosen period are the same dark pill.
- The money list «المبيعات والربح» itself is clean (label, small grey line, amount at the end). Keep.
- Prices at 360: folded product rows, one line each: clean. At 1366: 13 category chips on two lines, then the editable table
  (80 taps, expected for a price sheet), a disabled pale orange «حفظ» in the sticky bar.

**«الشيكات» (1366)** `accounts--cheques.1366.ar.webp`
- Lead line, grey note box, two chips, «Excel» and a dark «+ شيك جديد», four tiles (amber, black, red, black), an amber banner and a
  green banner, then the table with a blue state tag, a red late tag, a green «✓ اتصرف» and a red «✗ رجع» (12 text colours, 15 fills).

**«المنتجات» and the editor (360, 1366; editor 360)** `products.360.ar.webp`, `products.1366.ar.webp`
- Eye: the amber approval note, then the orange «+ منتج جديد». Then 49 dark «تعديل» buttons down the page.
- Each row: dark «تعديل», outlined «إيقاف مؤقت», «⋯»; green «على الموقع»; amber «من غير تكاليف» on 111 of 121 products.
- The editor is calm: summary card, three tabs, one form at a time; the code table is long but plain.

**«مشاكل العملاء» (1366)** - calm: one row, an empty panel saying «اختار مشكلة من القائمة عشان تشوفها هنا.»

**«الفريق والصلاحيات» (360)** `staff.360.ar.webp`
- Clean rows; green «شغال» on every active member and the role in blue; «تعديل» and «وقّفه» as two full-width buttons on every row
  (the two protected accounts show none, by design).

## 5. Findings

Pictures are in `shots/visual/` (named `<place>.<width>.<lang>.webp`); numbers are from `atlas/metrics.json` and the dumps
(Management, Arabic, 360 unless said). Design-system parts are named as in `docs/uiux/reference/design-system.md` §2.

| id | screen / part | kind | what (one line) | evidence | roles | severity | effort | changes what he approved? | proposal |
|---|---|---|---|---|---|---|---|---|---|
| VS-01 | «الإنتاج», job rows | standardize | Up to three buttons per row, two of them filled (orange send / «استلمناها», dark «اصرف»), 28 filled buttons on the page, so no single next step stands out; the orange label wraps on three lines at 360 and the buttons do not form a column at 1366. | `queue.360.ar.webp` (second column: rows with outlined + dark + orange), `queue.1366.ar.webp`; primary 27, dark 5, «التفاصيل والملفات» ×23, pill pairs 12 (worst of all places) | Management, Operations, storekeeper | high | medium | Partly: the dark «اصرف» on the warehouse line was approved as drawn in wh-4 (W-69, 3 Dec, `docs/warehouse/pictures/wh-4-issue-ar-360.png`); the #251 rows (4 Dec) may show «التفاصيل والملفات», check its picture. | One compact `.btn-primary` per row, only for the step of that group (send in «مستني يتبعت», «استلمناها» at printers); the row itself opens the job card (`.na-panel`, approved) so «التفاصيل والملفات» goes; «اصرف» as an outlined `.btn` on the warehouse line. |
| VS-02 | «اليوم» (Management, Operations, Finance) | reorder | 18 "needs you now" cards of equal size and weight (13 Operations, 10 Finance) in three tints that follow the card's kind, not today's urgency; at 1366 the «الأرقام» card (about 300 px) comes first; «مستني يتبعت» shows 14 above and 9 in a card. | `today.360.ar.webp`, `today.1366.ar.webp`; 18 numbers of 30 px in the dump; 3.64 screens | Management, Operations, Finance | high | medium | Yes, the place of «الأرقام» at 1366 (`8a828da`, 30 Nov) and the cards' look (#67, 29 Nov). | Keep the cards (`.na-need`) but: red tint (`.urgent`) only for late or a customer waiting, every other card white; urgent first; one-line explanation; at 1366 «محتاج منك دلوقتي» first and «الأرقام» folded to one line as on phones (#129). The 14 / 9 wording goes to the words specialist. |
| VS-03 | «المخزن › استلام» (and English pages) | fault | The page scrolls sideways at 360 in Arabic and English (the receipt form is wider than the screen; the title is cut). English also: «الإحصائيات» (360, 1366), the stock item's card (360), «المخزن › التقارير» (1366). | `warehouse--in.360.ar.webp` (page shifted, «المخزن» cut); metrics `sideways: true` for Management and Finance | Management, Finance, storekeeper | high | small | No: it breaks the approved phone rule "no sideways scroll" (`SCREENS-BRIEF.md`, 29 Nov). | Stack the receipt form's fields in one column at ≤ 999 px as `.na-form` does elsewhere; same check on the three English pages. |
| VS-04 | «الموافقات», card «فرق مطبعة/ورشة» | other | The default (the printer or workshop pays, already recorded «✓ من الأول») is a bordered box, and the only filled button on the card is the dark «خليها علينا», the override, so the loudest thing on the card is the choice his rule makes the exception. | `approvals.360.ar.webp` (left column, bottom: dark «خليها علينا»), `approvals.1366.ar.webp`; dump: «خليها علينا» `btn btn-dark` at y 691 | Management | high | small | No: it serves his rule N-3 (3 Dec, a house's mistake is charged to the house by default). | «خليها علينا» as an outlined `.btn` (or `.btn` + `.na-danger`); no filled button when the default is already applied. |
| VS-05 | The order panel, waiting for payment | disclose | On an order that is not paid and not made, the panel ends with a full orange «سجّل إنه اتشحن» and four open shipping fields, while the payment's own «سجّل تحويل وصل» is a pale orange that looks disabled: two main actions, and the stronger one cannot succeed (ship is refused while a piece is not done, #245). | `order-waiting-payment.360.ar.webp` (left: payment box; right: shipping form and orange button) | Management, Finance, Operations | high | small | Partly: «سجّل الشحن» opens the panel in place (#67 small call A, 29 Nov); keep that, fold the form only while it cannot be used. | Fold the shipping block (`details.na-fold`) until every piece is done; one `.btn-primary` in the panel: the payment's while payment waits, the shipping one after. |
| VS-06 | «عند المطابع والورش» and the job panel | standardize | A late job is said five or six ways: pink row or box, red bar segment, «متأخر ٤ أيام», «فات معاد العميل», red date, red sentence; 13 text colours and 15 fills at 360, the most of any place. | `housejobs.360.ar.webp`, `housejobs.1366.ar.webp`, `job-panel.360.ar.webp` | Management, Operations, Finance | medium | small | Possibly the board's 30 Nov picture (`37b51b0`) if it drew the pink rows; the step bar and the tags stay. | One late signal: `.na-tag.red` «متأخر ٤ أيام» plus the date in red; no row fill; the customer's date as a plain line under it; the bar in neutral and green only (the approved production rule «⚡ سريع» and «متأخر» only, #251, applied here too). |
| VS-07 | Lists: «المنتجات», «تصميمات جاهزة», «كل الطلبات», «الأصناف», team, coupons, «الموردين…», «الموافقات», «المراجعة», «صرف» | remove | The normal state carries a coloured tag on every row («على الموقع» ×48 and ×51, «مدفوع» ×26, «شغال» ×8, «خامة سادة» + «بنخزّنه» ×10, «مطبعة/ورشة» ×6, «مستني» ×6, «جاهز للصرف» ×5), so the exceptions do not stand out. | `products.360.ar.webp`, `warehouse--items.360.ar.webp`, `staff.360.ar.webp`; counts from `pat.js` | all | medium | small | Yes for «كل الطلبات» (state tags, #30 C2, 28 Nov; rows ending with the state, #67) and «جاهز للصرف» (wh-4, 3 Dec). | Tag only what is not normal («موقوف», «متوقف», «من غير تكاليف», «مستني الدفع», «مستني الخامة السادة»); the normal state has no tag. Where the kind matters, say it once in the chip or the section title. |
| VS-08 | Main actions across screens | standardize | The main action has three looks: accent (`.btn-primary`), dark (`.btn-dark`, in all of «المخزن» and in the books: «+ شيك جديد», «+ صندوق جديد», «+ إيصال بإيدك», «+ أصل جديد»), solid green / red («الموافقات»); and the dark fill is also the chosen tab and chip. | 21 of 62 places have a dark action; `warehouse.360.ar.webp`, `accounts--cheques.1366.ar.webp`, `approvals.360.ar.webp` | all | medium | medium | Yes: the warehouse look (#202 C3, 3 Dec, wh-1 to wh-5) and the books' screens (#142, 1–2 Dec). | One rule: the screen's one main action `.btn-primary`; other actions `.btn`; `.btn-dark` only for a chosen state. No solid green or red buttons (they are raw colours, design-system §1.2). |
| VS-09 | «المنتجات» rows | move | Every product row has a dark «تعديل», an outlined «إيقاف مؤقت» and «⋯»: 49 dark buttons and 48 pause buttons on one page; he approved stop-selling inside the row's «⋯». | `products.360.ar.webp`, `products.1366.ar.webp`; dark 49 | Management, Catalogue | medium | small | No: it restores #67 small call B (29 Nov: «وقف البيع» in the row's "⋯"). | The row opens the editor (or «تعديل» as an outlined `.btn`); «إيقاف مؤقت» back in `.pm-menu`. |
| VS-10 | «كل الطلبات», phone list | shorten | An order card is about 325 px (2.4 orders a screen, 13.7 screens for 33); 9 to 10 short lines, the price on a line of its own aligned with nothing, «افتح الطلب» on every card; the chips are the shop's square `.chip`. | `orders.360.ar.webp`, `orders.1366.ar.webp` (137 px rows); «افتح الطلب» ×33; 24 texts under 13 px | Management, Finance, Operations | medium | medium | Yes: rows ending with the state and «افتح الطلب» (#67, #74, 29 Nov). | A three-line `.na-row`: number + name, state tag at the end; product + governorate; total + expected date; the whole row opens the panel. Filters as `.na-chips` (design-system §5 #8). |
| VS-11 | «المخزن», every part, phone | disclose | Title, part name, place line, place chips and the 10-tab strip end at about y 320; the first item is at y 598 to 778 and the report's first number at 1232; «الأصناف» filters wrap on four lines; the item card opens under all of it. | `warehouse.360.ar.webp`, `warehouse--items.360.ar.webp`, `warehouse--rep.360.ar.webp`; storekeeper (one place) 60 px less: `warehouse.storekeeper.360.ar.webp` | Management, Finance, Operations, storekeeper | medium | medium | Possibly the places' look (W-82, W-90, 3 Dec): the approved home wh-1 has no place row. The tab strip with arrows and ⓘ stay (#229). | The place as one control in the part's line («📍 كل الأماكن ▾» opening `.na-sheet`); filters in one sideways `.na-chips` line; the item card as a side panel (`.na-panel`, as for an order or a job). |
| VS-12 | The job panel, actions | reorder | Six actions stacked at the foot; the next step (orange «جاهزة للاستلام») is fourth, under green WhatsApp and two outlined buttons, with «استلمناها» under it. | `job-panel.360.ar.webp` (right column) | Management, Operations | medium | small | No (#67 decision 2 set the panel's content, not the order of actions). | `.na-actions`: the next step's `.btn-primary` first and alone; «اسألهم على واتساب», «غيّر المعاد», «اكتب ملاحظة» as `.btn` in one row or behind «⋯». |
| VS-13 | «الموافقات», decisions | standardize | Five yes / no styles on one page (dark; green tint + red outline; solid green + solid red; orange + outline), and «الإدارة بس» and «مستني» tags on every card of a screen only Management sees, all waiting. | `approvals.360.ar.webp`, `approvals.1366.ar.webp`; primary 4, dark 2, pill pairs 6 | Management | medium | small | No. | One decision pair everywhere: `.btn-primary` for the recommended answer, `.btn` + `.na-danger` for reject or waste; drop the two repeated tags. |
| VS-14 | Number tiles («عند المطابع والورش», «المخزن», «الموردين…», «الشيكات», «اليوم») | standardize | Four tile components (`.na-num`, `.st-tile`, `.hj-tile`, `.wnum`) and numbers in up to five colours on one row of tiles. | `housejobs.1366.ar.webp` (black, red, amber, blue, green numbers), `parties.360.ar.webp`, `accounts--cheques.1366.ar.webp` | all | medium | medium | No. | `.na-num` everywhere, the number in `--ink`; the one tile that needs attention gets the `.urgent` or `.warn` tint, as on «اليوم» (design-system §5 #10). |
| VS-15 | Tabs and filter chips | standardize | Tabs drawn four ways (pills with arrows, a grid of boxes, two rows of boxes with tags inside, underlines), chips three ways (`.na-chip`, shop `.chip`, `.wchip`), and a chosen tab looks like a chosen filter. | `warehouse.1366.ar.webp`, `accounts.1366.ar.webp`, `orders.1366.ar.webp`, `queue.1366.ar.webp`; 34 places with tabs | all | medium | large | Yes, one of two approved answers for long tab rows on phones (digest §7.3: #183 / #229 against #186 / #229 point 4): do not pick; show both. | One tab part distinct from filter chips: needs the design system specialist (design-system §5 #11 proposes `.na-tabs`). Filters always `.na-chips`. |
| VS-16 | Type across screens | standardize | 8 to 14 font sizes in a first screen (median 10; «المخزن» parts 13 to 14), half-pixel sizes everywhere, and 60 of 62 places show five or more texts under 13 px in their first screen. | metrics `fontSizesFirst`; dumps; `warehouse--items.360.ar.webp` | all | medium | large | No. | The 7-step scale of design-system §5 #16 (12, 13, 14, 15, 17, 20, 26, + 16 for phone fields): needs the design system specialist; until then nothing under 12 px in new work. |
| VS-17 | The stock item's card; «الإنتاج» row links | other | 125 quantity cells are 38 × 29 px buttons at 360; the order number and the printer's name on job rows are 24 px tall links (34 small targets on «الإنتاج»). | metrics `under44`: item card 131, «الإنتاج» 34; dump classes `wh-tap`, `link-btn small` | Management, storekeeper, Operations | medium | small | No: the approved rule is 44 px on phones (`SCREENS-BRIEF.md`, 29 Nov). | Cells 44 px tall on phones (or the row opens a small sheet to change a quantity); the links get a 44 px tap area (padding), keeping the look. |
| VS-18 | «اليوم» (Finance) | remove | Finance's home opens with the production counts («١٤ مستني يتبعت، ١٢ عند المطابع والورش، ٢ رجعت…»). | `today.finance.360.ar.webp` | Finance | medium | small | No: he approved "Finance only money" on «اليوم» (#67 body, 29 Nov). Check with the roles specialist (RM). | Finance's «الأرقام» line shows money only, or is left out. |
| VS-19 | Lead texts («الإنتاج» groups, «المطابع والورش», «الموافقات», «الشيكات», most screens) | disclose | One to three lines of explanation (110 to 184 characters) before the first row on a phone, every visit. | dumps (lead characters); `queue.360.ar.webp`, `approvals.360.ar.webp` | all | low | small | Extends the warehouse's approved ⓘ (#229, 3 Dec) to other screens. | The lead behind «ⓘ» next to the title, as in «المخزن». |
| VS-20 | «الموافقات», «الشيكات», the item card, «عند المطابع والورش» on phones | standardize | Boxes inside boxes: card › option boxes › table with tinted cells › note; tiles › two coloured banners › table. | `approvals.1366.ar.webp`, `accounts--cheques.1366.ar.webp` | Management, Finance | low | medium | No. | One container level: a `.na-card` with `.na-row` lines; a note as one `.na-note` line; tint only the cell that differs. |
| VS-21 | «الإنتاج», chosen filter | standardize | The chosen «الكل» has a pink ring (`#e64980`), seen on no other chip. | `queue.1366.ar.webp`; design-system §5 #6 | Management, Operations | low | small | No. | The `.na-chip.on` look of every other screen. |
| VS-22 | «الموردين والمطابع والورش», phone | reorder | «+ فاتورة شراء» comes after four tiles, search and chips (y 520); each row is 215 px with two full-width buttons; the «مطبعة/ورشة» tag repeats the icon. | `parties.360.ar.webp` | Management, Finance | low | small | No. | The main action under the title (as on «المنتجات»); «كشف حساب» and «ادفع» side by side at half width; drop the kind tag where the icon says it. |
| VS-23 | «الشيكات» | remove | An amber and a green banner above the table repeat what the rows' tags say (late, enough in the bank). | `accounts--cheques.1366.ar.webp` | Management, Finance | low | small | No. | Keep the row tags («⏰ متأخر ٥ يوم»); the banners go, or become one `.na-note` line only when something is late. |
| VS-24 | «الخزنة والبنوك» | remove | «جرد» five times (on each of four tiles and in the toolbar). | `cash.1366.ar.webp` | Management, Finance | low | small | No. | One «جرد» in the toolbar that asks which place. |
| VS-25 | The order panel, «مراحل الطلب», phone | other | Five stage boxes in a 2 + 2 + 1 grid read out of order on a phone. | `order-waiting-payment.360.ar.webp` (right column, top) | Management, Finance, Operations | low | small | No. | One column of five lines, or the step bar the job uses (`.na-pages` / the house board's bar). |

## 6. What is already clean and must stay

- **«الخزنة والبنوك»** (`cash.1366.ar.webp`): balance tiles, one chip row, outlined actions, movement rows with the amount at the
  end. The model for every money list.
- **The money list of «الحسابات › الأرباح والطلبات»** and the folded product rows of «الأسعار والتكاليف» on a phone (one line each, the
  amount at the end, grey sub-line).
- **«المراجعة»** (`review.360.ar.webp`): one card per job, picture first, one «افتح ▾» per card, paid first (#257). Only the
  repeated «محتاجة مراجعة» tag would go (VS-07).
- **«مشاكل العملاء»**: one list, one open report, the empty panel says what to do.
- **The job panel's timeline «اللي حصل»** (dots, short lines, who and when) and the order panel's payment box (approved #30).
- **The product editor**: summary card, three tabs, one form at a time, Save in view.
- **The storekeeper's, Marketing's and Catalogue's «اليوم»**: one screen, a few plain cards, a «✓ كل ده تمام» line.
- **«الموردين والمطابع والورش» at 1366** and a printer's or workshop's page with one orange «سجّل فاتورتهم» (#240).
- **The bottom bar, the side menu, the header search, the side panel (`.na-panel`)**: the same on every screen.
- **The approved look**: colours, Cairo, radii, the accent for the one main action, list rows in two shades (#67 C3). None of the
  proposals above needs a new colour; VS-15 and VS-16 need the design system specialist for a part and a scale.
- **The warehouse's ⓘ for its lead text and the tab strip that slides the open tab into view** (#229): the calmer way to say
  "what is this screen", proposed for the others in VS-19.

## 7. What I did not read

- Full size not read (judged only from the contact sheets and the numbers): «سجل النشاط», every part of «التسويق», «الكوبونات»,
  «حسابات العملاء», «الإحصائيات», «فيلم DTF», «المطابع والورش», «تصميمات جاهزة», «طلبات الحقوق», «الافتتاح الخاص», «النسخ الاحتياطي»,
  «المخزن» parts «التحويلات», «المطابع والورش», «جرد», «قائمة الشراء», «ملصقات QR» and three of the reports, the books' parts other
  than «الشيكات» («خلاصة الفلوس», «الصناديق الفرعية», «الإيصالات», «المرتبات», «الشركاء والأصول», «التقارير», «إعداد الدفاتر»), the
  supplier's page, «طلباتي للموافقة» (Catalogue, Marketing).
- At 1366 not read full size: «المخزن» parts, the item card, «المراجعة» (rendered, not looked at), the job panel, the editor, the
  team page, Operations' «اليوم» (rendered, not looked at).
- English: only two contact sheets (Management 360, sheets 1 and 2) and the atlas's sideways list; no English page full size.
- Operations' three order panels: the atlas marks them `error` (HTTP 403 on the payment picture); not judged.
- States the atlas does not hold (an empty list, loading, a failed load, a dialog open, the «المزيد» sheet, a filter applied): not
  photographed; no server was started.
- Colour contrast was not measured here (the components specialist's task); "too pale" is not claimed beyond the counts.
- The approved pictures checked: only `docs/warehouse/pictures/wh-4-issue-ar-360.png` and `wh-1-home-ar-360.png`. The #251 rows'
  picture and the 30 Nov board picture were not opened (VS-01, VS-06 say "check").
