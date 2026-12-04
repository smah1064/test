# Visual audit (VS): what makes the dashboard look cluttered or uneven

Task 2026-12-04-admin-panel, audit VS. UI designer, 4 Dec 2026. Material: the atlas only (`atlas/metrics.json`, the contact
sheets, the full-size pictures and their text dumps in the scratchpad), commit `13c7d58`, golden test data. No server was
started and nothing was photographed again. Pictures cited are cropped into `shots/visual/`. All names are test data.

(Written as I go; sections 1 and 3 are filled last.)

## 1. In ten lines: what "cluttered" is here

_to be written_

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
