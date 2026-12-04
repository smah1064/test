# The atlas: every dashboard screen, for every role, photographed and measured

Task 2026-12-04-admin-panel. Made by `lab/atlas.js` on the local copy of the golden test data (commit `13c7d58` and the code in the working folder on 4 Dec 2026). Nothing here is from the live site. All names and numbers are test data.

## 1. How to run it

```
cp -r <golden> <data copy>
PREVIEW_LOCK=off PORT=4433 DATA_DIR=<data copy> ADMIN_PASSWORD=pw node server.js      # from the repository root
node lab/atlas.js --port 4433 --out <raw folder>                          # the whole plan
node lab/atlas.js --port 4433 --out <raw folder> --role finance --width 360 --lang ar    # one run
node lab/atlas.js --out <raw folder> --collect    # rebuild atlas/metrics.json from the run folders
node lab/atlas.js --out <raw folder> --sheets     # contact sheets into atlas/sheets/
node lab/atlas.js --out <raw folder> --report     # this file
```

Roles: management, finance, operations, catalogue, storekeeper, marketing (`--role` also takes mgmt, ops, store). Widths 360 (360 x 780) and 1366 (1366 x 800). Languages ar, en. The plan: every role in Arabic at both widths, then Management in English at both widths. Each run is a fresh browser context signed in through the sign-in screen with the role's own name (`lab/accounts.md`). The menu is read from the page (`#na-nav`, entries not hidden for that role); on a phone each screen is opened from the bottom bar or from «المزيد», as a person does. Every strip of tabs (`role=tablist`) on a screen is walked, one level inside the other (the nine-plus parts of «المخزن», «الحسابات», «التسويق»), and the «المزيد ▾» window of the books strip on a phone. The part that is already showing when a screen opens is the screen's own picture and is not taken twice. Panels: three orders (waiting for payment POD-1027, at a workshop and late POD-1007, shipped POD-1006), a job's panel, the product editor, a stock item's card, a supplier's page and a house's page. Before each picture, `code` boxes and invitation links are covered with a grey box (private-preview invitations).

Where things are:

- Raw pictures and dumps (not in the repository): `/tmp/claude-0/s/648517087483/scratchpad/admin/atlas/out/<role>/<width>/<lang>/<nn>-<place>.webp` and `.json`. WebP, scale 1, quality 60, cut at 3,120 px tall on a phone and 2,400 px on a computer (the true height is in the numbers). Panels are taken with the window made as tall as the panel's own scroll.
- In the repository: `atlas/metrics.json` (one record per place per run), `atlas/sheets/` (contact sheets), this file.
- The dump `<nn>-<place>.json` holds `meta` (the same record as metrics.json), `texts` (every visible text in reading order, with its y position, size and weight) and `controls` (label, kind button / link / tab / field / select / toggle, width, height, `primary`, `dark`, `first` = in the first screenful, y).

How a specialist finds one place for one role (example: Finance, phone, «الحسابات» books part «الشيكات»):

```
R=/tmp/claude-0/s/648517087483/scratchpad/admin/atlas/out
ls $R/finance/360/ar | grep cheques                       # the picture (.webp) and the dump (.json)
node -e "const m=require('./atlas/metrics.json').find(r=>r.role=='finance'&&r.width==360&&r.lang=='ar'&&r.place.includes('cheques'));console.log(m)"   # the numbers
node -e "const d=require(process.argv[1]);console.log(d.texts.map(t=>t.text).join('\n'))" $R/finance/360/ar/<nn>-accounts--cheques.json   # the texts
```

What the numbers mean (all taken from the page): `screens` = true height / window height; `tapFirst` / `tapAll` = visible things that can be tapped in the first screenful / on the whole page (links, buttons, tabs, fields, selects, toggles, rows that act as buttons); `primary` = buttons styled as the main action (`btn-primary` or the accent fill); `fontSizesFirst`, `fontWeightsFirst`, `textColorsFirst`, `bgColorsFirst` = different values showing in the first screenful; `pills` / `pillPairs` = pills or tags and their different text-on-fill colour pairs (filter chips are not counted); `minTap` and `under44` = smallest tap target (the smaller side) and how many are under 44 px (read it at the phone width); `fields`; `wordsFirst`; `sideways` = the page scrolls sideways; `cutOff` = texts cut off (hidden overflow and scrollWidth greater than clientWidth, only elements that hold text themselves); `tabStrips`, `tabsMax`, `tabsOverflow`; `settleMs` = time from the tap to the last change on the page or the last request (the page then stayed still for half a second). `status`: ok, empty (almost no words), loading (still showing a loading text after waiting), error (a request failed or the page raised an error), failed (the place could not be opened).

## 2. Coverage

| role | width | lang | pictures | failed | not ok | menu screens | parts | panels |
|---|---|---|---|---|---|---|---|---|
| catalogue | 1366 | ar | 6 | 0 | 0 | 5 | 0 | 1 |
| catalogue | 360 | ar | 6 | 0 | 0 | 5 | 0 | 1 |
| finance | 1366 | ar | 41 | 0 | 0 | 13 | 21 | 7 |
| finance | 360 | ar | 41 | 0 | 0 | 13 | 21 | 7 |
| management | 1366 | ar | 62 | 0 | 0 | 24 | 30 | 8 |
| management | 1366 | en | 62 | 0 | 0 | 24 | 30 | 8 |
| management | 360 | ar | 62 | 0 | 0 | 24 | 30 | 8 |
| management | 360 | en | 62 | 0 | 0 | 24 | 30 | 8 |
| marketing | 1366 | ar | 11 | 0 | 0 | 5 | 6 | 0 |
| marketing | 360 | ar | 11 | 0 | 0 | 5 | 6 | 0 |
| operations | 1366 | ar | 30 | 0 | 3 | 14 | 11 | 5 |
| operations | 360 | ar | 30 | 0 | 3 | 14 | 11 | 5 |
| storekeeper | 1366 | ar | 17 | 0 | 0 | 4 | 12 | 1 |
| storekeeper | 360 | ar | 17 | 0 | 0 | 4 | 12 | 1 |

Total: 458 pictures in 14 runs; 62 different places (a place is counted once however many roles reach it); 0 places failed to open.

Places per role (Arabic, phone): catalogue 6, finance 41, management 62, marketing 11, operations 30, storekeeper 17.

### Places that failed to load, were empty or raised errors

| role | width | lang | place | status | why / errors | picture |
|---|---|---|---|---|---|---|
| operations | 1366 | ar | order-waiting-payment | error | HTTP 403 /api/admin/orders/0b2d80d6-5d82-4cdd-b13f-922da70af933/proofs/1 | `operations/1366/ar/07-order-waiting-payment` |
| operations | 1366 | ar | order-in-production | error | HTTP 403 /api/admin/orders/789698a6-fdae-4e26-9012-31e8e792c277/proofs/1 | `operations/1366/ar/08-order-in-production` |
| operations | 1366 | ar | order-shipped | error | HTTP 403 /api/admin/orders/7907ae78-6d87-448d-af18-b9b0d2655e9f/proofs/1 | `operations/1366/ar/09-order-shipped` |
| operations | 360 | ar | order-waiting-payment | error | HTTP 403 /api/admin/orders/0b2d80d6-5d82-4cdd-b13f-922da70af933/proofs/1 | `operations/360/ar/07-order-waiting-payment` |
| operations | 360 | ar | order-in-production | error | HTTP 403 /api/admin/orders/789698a6-fdae-4e26-9012-31e8e792c277/proofs/1 | `operations/360/ar/08-order-in-production` |
| operations | 360 | ar | order-shipped | error | HTTP 403 /api/admin/orders/7907ae78-6d87-448d-af18-b9b0d2655e9f/proofs/1 | `operations/360/ar/09-order-shipped` |

## 3. League tables

Rows are one place as seen by one role. Source: `atlas/metrics.json`, Arabic pages only (English is listed in section 5). Ties are in menu order.

### 3.1 Phone width (360 px): top 15

#### Tallest pages

| # | role | place | height px | screens | picture |
|---|---|---|---|---|---|
| 1 | management | warehouse--rep--sheet | 95821 | 122.85 | `management/360/ar/28-warehouse--rep--sheet` |
| 2 | finance | warehouse--rep--sheet | 95820 | 122.85 | `finance/360/ar/24-warehouse--rep--sheet` |
| 3 | management | activity | 43416 | 55.66 | `management/360/ar/59-activity` |
| 4 | storekeeper | warehouse--rep--sheet | 32420 | 41.56 | `storekeeper/360/ar/14-warehouse--rep--sheet` |
| 5 | operations | warehouse--rep--sheet | 32420 | 41.56 | `operations/360/ar/26-warehouse--rep--sheet` |
| 6 | operations | activity | 14716 | 18.87 | `operations/360/ar/29-activity` |
| 7 | management | warehouse--rep | 12525 | 16.06 | `management/360/ar/24-warehouse--rep` |
| 8 | finance | warehouse--rep | 12524 | 16.06 | `finance/360/ar/20-warehouse--rep` |
| 9 | management | orders | 10686 | 13.7 | `management/360/ar/06-orders` |
| 10 | finance | orders | 10377 | 13.3 | `finance/360/ar/04-orders` |
| 11 | operations | orders | 10300 | 13.21 | `operations/360/ar/06-orders` |
| 12 | catalogue | library | 9254 | 11.86 | `catalogue/360/ar/04-library` |
| 13 | management | library | 9177 | 11.77 | `management/360/ar/32-library` |
| 14 | management | queue | 8766 | 11.24 | `management/360/ar/02-queue` |
| 15 | management | cash | 8392 | 10.76 | `management/360/ar/56-cash` |

#### Most things to tap in the first screenful

| # | role | place | tap first | tap all | main buttons | picture |
|---|---|---|---|---|---|---|
| 1 | finance | warehouse--items | 34 | 64 | 1 | `finance/360/ar/12-warehouse--items` |
| 2 | management | warehouse--items | 34 | 66 | 1 | `management/360/ar/16-warehouse--items` |
| 3 | management | warehouse--rep--slow | 34 | 34 | 0 | `management/360/ar/27-warehouse--rep--slow` |
| 4 | finance | warehouse--rep--slow | 33 | 33 | 0 | `finance/360/ar/23-warehouse--rep--slow` |
| 5 | management | warehouse--qr | 33 | 71 | 0 | `management/360/ar/23-warehouse--qr` |
| 6 | management | warehouse--rep--moves | 33 | 33 | 0 | `management/360/ar/25-warehouse--rep--moves` |
| 7 | management | accounts--prices | 33 | 80 | 0 | `management/360/ar/42-accounts--prices` |
| 8 | finance | warehouse--qr | 32 | 70 | 0 | `finance/360/ar/19-warehouse--qr` |
| 9 | finance | warehouse--rep--moves | 32 | 32 | 0 | `finance/360/ar/21-warehouse--rep--moves` |
| 10 | finance | accounts--prices | 32 | 80 | 0 | `finance/360/ar/28-accounts--prices` |
| 11 | management | products | 32 | 222 | 1 | `management/360/ar/30-products` |
| 12 | management | library | 32 | 221 | 1 | `management/360/ar/32-library` |
| 13 | management | warehouse--rep--ws | 31 | 31 | 0 | `management/360/ar/26-warehouse--rep--ws` |
| 14 | catalogue | products | 30 | 220 | 1 | `catalogue/360/ar/02-products` |
| 15 | finance | warehouse--rep--ws | 30 | 30 | 0 | `finance/360/ar/22-warehouse--rep--ws` |

#### Most different text sizes and colours in the first screenful (sizes + text colours)

| # | role | place | sizes | weights | text colours | fill colours | picture |
|---|---|---|---|---|---|---|---|
| 1 | management | housejobs | 10 | 4 | 13 | 15 | `management/360/ar/03-housejobs` |
| 2 | finance | housejobs | 9 | 4 | 13 | 14 | `finance/360/ar/02-housejobs` |
| 3 | operations | housejobs | 10 | 4 | 12 | 14 | `operations/360/ar/03-housejobs` |
| 4 | storekeeper | warehouse--items | 14 | 4 | 8 | 6 | `storekeeper/360/ar/03-warehouse--items` |
| 5 | finance | warehouse--items | 14 | 4 | 7 | 7 | `finance/360/ar/12-warehouse--items` |
| 6 | management | warehouse--items | 14 | 4 | 7 | 7 | `management/360/ar/16-warehouse--items` |
| 7 | operations | warehouse--items | 14 | 4 | 7 | 7 | `operations/360/ar/16-warehouse--items` |
| 8 | storekeeper | warehouse--tr | 13 | 4 | 7 | 7 | `storekeeper/360/ar/06-warehouse--tr` |
| 9 | storekeeper | warehouse--ws | 13 | 4 | 7 | 7 | `storekeeper/360/ar/07-warehouse--ws` |
| 10 | storekeeper | warehouse--count | 13 | 4 | 7 | 6 | `storekeeper/360/ar/08-warehouse--count` |
| 11 | storekeeper | warehouse--buy | 13 | 4 | 7 | 6 | `storekeeper/360/ar/09-warehouse--buy` |
| 12 | storekeeper | warehouse--rep--sheet | 12 | 4 | 8 | 8 | `storekeeper/360/ar/14-warehouse--rep--sheet` |
| 13 | finance | warehouse--rep | 13 | 4 | 7 | 7 | `finance/360/ar/20-warehouse--rep` |
| 14 | operations | warehouse--buy | 13 | 4 | 7 | 7 | `operations/360/ar/22-warehouse--buy` |
| 15 | management | warehouse--rep | 13 | 4 | 7 | 8 | `management/360/ar/24-warehouse--rep` |

#### Most buttons styled as the main action

| # | role | place | main buttons | in first screen | picture |
|---|---|---|---|---|---|
| 1 | management | queue | 27 | 3 | `management/360/ar/02-queue` |
| 2 | operations | queue | 22 | 3 | `operations/360/ar/02-queue` |
| 3 | management | approvals | 4 | 0 | `management/360/ar/57-approvals` |
| 4 | management | housejobs | 3 | 0 | `management/360/ar/03-housejobs` |
| 5 | operations | housejobs | 3 | 0 | `operations/360/ar/03-housejobs` |
| 6 | storekeeper | warehouse--out | 2 | 0 | `storekeeper/360/ar/05-warehouse--out` |
| 7 | management | order-waiting-payment | 2 | 1 | `management/360/ar/07-order-waiting-payment` |
| 8 | management | warehouse--out | 2 | 0 | `management/360/ar/18-warehouse--out` |
| 9 | management | marketing--tools | 2 | 1 | `management/360/ar/39-marketing--tools` |
| 10 | management | accounts--settings | 2 | 1 | `management/360/ar/44-accounts--settings` |
| 11 | management | accounts--payroll | 2 | 0 | `management/360/ar/50-accounts--payroll` |
| 12 | management | accounts--setup | 2 | 0 | `management/360/ar/52-accounts--setup` |
| 13 | management | staff | 2 | 1 | `management/360/ar/58-staff` |
| 14 | management | backup | 2 | 2 | `management/360/ar/62-backup` |
| 15 | catalogue | products | 1 | 1 | `catalogue/360/ar/02-products` |

#### Most pills and tags, and most colour pairs among them

| # | role | place | pills | colour pairs | picture |
|---|---|---|---|---|---|
| 1 | management | queue | 71 | 12 | `management/360/ar/02-queue` |
| 2 | operations | queue | 71 | 12 | `operations/360/ar/02-queue` |
| 3 | management | orders | 71 | 10 | `management/360/ar/06-orders` |
| 4 | operations | orders | 71 | 10 | `operations/360/ar/06-orders` |
| 5 | finance | orders | 70 | 9 | `finance/360/ar/04-orders` |
| 6 | management | housejobs | 36 | 7 | `management/360/ar/03-housejobs` |
| 7 | operations | housejobs | 31 | 7 | `operations/360/ar/03-housejobs` |
| 8 | operations | stock-item-card | 14 | 7 | `operations/360/ar/27-stock-item-card` |
| 9 | management | stock-item-card | 14 | 7 | `management/360/ar/29-stock-item-card` |
| 10 | management | warehouse--items | 52 | 6 | `management/360/ar/16-warehouse--items` |
| 11 | operations | warehouse--items | 52 | 6 | `operations/360/ar/16-warehouse--items` |
| 12 | finance | housejobs | 35 | 6 | `finance/360/ar/02-housejobs` |
| 13 | management | parties | 23 | 6 | `management/360/ar/53-parties` |
| 14 | storekeeper | stock-item-card | 13 | 6 | `storekeeper/360/ar/15-stock-item-card` |
| 15 | finance | stock-item-card | 13 | 6 | `finance/360/ar/25-stock-item-card` |

#### Most words in the first screenful

| # | role | place | words first | fields | picture |
|---|---|---|---|---|---|
| 1 | management | warehouse--rep | 135 | 1 | `management/360/ar/24-warehouse--rep` |
| 2 | finance | warehouse--rep | 133 | 1 | `finance/360/ar/20-warehouse--rep` |
| 3 | management | approvals | 133 | 6 | `management/360/ar/57-approvals` |
| 4 | finance | warehouse--out | 127 | 1 | `finance/360/ar/14-warehouse--out` |
| 5 | management | queue | 122 | 1 | `management/360/ar/02-queue` |
| 6 | operations | queue | 122 | 1 | `operations/360/ar/02-queue` |
| 7 | finance | accounts--prices | 122 | 3 | `finance/360/ar/28-accounts--prices` |
| 8 | management | warehouse--rep--sheet | 122 | 1 | `management/360/ar/28-warehouse--rep--sheet` |
| 9 | finance | warehouse--rep--sheet | 120 | 1 | `finance/360/ar/24-warehouse--rep--sheet` |
| 10 | finance | coupons | 119 | 1 | `finance/360/ar/26-coupons` |
| 11 | finance | warehouse--buy | 118 | 27 | `finance/360/ar/18-warehouse--buy` |
| 12 | management | warehouse--buy | 118 | 27 | `management/360/ar/22-warehouse--buy` |
| 13 | operations | warehouse--out | 117 | 1 | `operations/360/ar/18-warehouse--out` |
| 14 | operations | housejobs | 114 | 2 | `operations/360/ar/03-housejobs` |
| 15 | finance | warehouse--tr | 114 | 1 | `finance/360/ar/15-warehouse--tr` |

#### Most tap targets under 44 px

| # | role | place | under 44 | in first screen | smallest px | picture |
|---|---|---|---|---|---|---|
| 1 | management | stock-item-card | 131 | 5 | 29 | `management/360/ar/29-stock-item-card` |
| 2 | finance | stock-item-card | 130 | 4 | 29 | `finance/360/ar/25-stock-item-card` |
| 3 | storekeeper | stock-item-card | 42 | 0 | 29 | `storekeeper/360/ar/15-stock-item-card` |
| 4 | operations | stock-item-card | 42 | 0 | 29 | `operations/360/ar/27-stock-item-card` |
| 5 | management | queue | 34 | 3 | 15 | `management/360/ar/02-queue` |
| 6 | operations | queue | 34 | 3 | 15 | `operations/360/ar/02-queue` |
| 7 | management | warehouse--buy | 34 | 8 | 34 | `management/360/ar/22-warehouse--buy` |
| 8 | finance | warehouse--buy | 33 | 7 | 40 | `finance/360/ar/18-warehouse--buy` |
| 9 | storekeeper | warehouse--buy | 29 | 4 | 40 | `storekeeper/360/ar/09-warehouse--buy` |
| 10 | operations | warehouse--buy | 29 | 4 | 40 | `operations/360/ar/22-warehouse--buy` |
| 11 | management | houses | 24 | 0 | 18 | `management/360/ar/14-houses` |
| 12 | operations | houses | 24 | 0 | 18 | `operations/360/ar/14-houses` |
| 13 | management | warehouse--rep | 17 | 10 | 23 | `management/360/ar/24-warehouse--rep` |
| 14 | management | warehouse--in | 16 | 6 | 32 | `management/360/ar/17-warehouse--in` |
| 15 | finance | warehouse--rep | 16 | 9 | 23 | `finance/360/ar/20-warehouse--rep` |

#### Slowest to settle

| # | role | place | ms | picture |
|---|---|---|---|---|
| 1 | management | order-shipped | 1349 | `management/360/ar/09-order-shipped` |
| 2 | finance | order-shipped | 1319 | `finance/360/ar/07-order-shipped` |
| 3 | finance | stock-item-card | 1304 | `finance/360/ar/25-stock-item-card` |
| 4 | finance | order-waiting-payment | 1281 | `finance/360/ar/05-order-waiting-payment` |
| 5 | management | order-in-production | 1271 | `management/360/ar/08-order-in-production` |
| 6 | management | order-waiting-payment | 1267 | `management/360/ar/07-order-waiting-payment` |
| 7 | operations | order-in-production | 1267 | `operations/360/ar/08-order-in-production` |
| 8 | operations | order-shipped | 1266 | `operations/360/ar/09-order-shipped` |
| 9 | finance | order-in-production | 1264 | `finance/360/ar/06-order-in-production` |
| 10 | operations | order-waiting-payment | 1258 | `operations/360/ar/07-order-waiting-payment` |
| 11 | management | stock-item-card | 1200 | `management/360/ar/29-stock-item-card` |
| 12 | storekeeper | stock-item-card | 1050 | `storekeeper/360/ar/15-stock-item-card` |
| 13 | operations | stock-item-card | 1020 | `operations/360/ar/27-stock-item-card` |
| 14 | management | library | 632 | `management/360/ar/32-library` |
| 15 | finance | accounts--cheques | 487 | `finance/360/ar/35-accounts--cheques` |

#### Pages that scroll sideways (2 of 167)

| role | place | what sticks out | picture |
|---|---|---|---|
| finance | warehouse--in | (inner container) | `finance/360/ar/13-warehouse--in` |
| management | warehouse--in | (inner container) | `management/360/ar/17-warehouse--in` |

#### Pages with cut-off texts (3 of 167)

| role | place | cut texts | first examples | picture |
|---|---|---|---|---|
| finance | problems | 1 | يوسف عبد الرحمن [prb-name] | `finance/360/ar/08-problems` |
| management | problems | 1 | يوسف عبد الرحمن [prb-name] | `management/360/ar/10-problems` |
| operations | problems | 1 | يوسف عبد الرحمن [prb-name] | `operations/360/ar/10-problems` |

#### Longest strips of tabs (and of filter chips)

| # | role | place | kind | tabs | overflows | first labels |
|---|---|---|---|---|---|---|
| 1 | finance | accounts--prices | filter chips | 13 | yes | الكل١٢١ / من غير تكاليف١١١ / ملابس١٣ / المنزل٢٨ |
| 2 | management | houses | filter chips | 13 | yes | الكل / ملابس / المنزل / إكسسوارات |
| 3 | management | accounts--prices | filter chips | 13 | yes | الكل١٢١ / من غير تكاليف١١١ / ملابس١٣ / المنزل٢٨ |
| 4 | operations | houses | filter chips | 13 | yes | الكل / ملابس / المنزل / إكسسوارات |
| 5 | catalogue | products | filter chips | 12 | yes | كل الأقسام١٢١ / ملابس١٣ / المنزل٢٨ / إكسسوارات٥ |
| 6 | management | products | filter chips | 12 | yes | كل الأقسام١٢١ / ملابس١٣ / المنزل٢٨ / إكسسوارات٥ |
| 7 | finance | warehouse | tabs | 10 | yes | الرئيسية / الأصناف / استلام ٢ / صرف ٦ |
| 8 | finance | warehouse--items | tabs | 10 | yes | الرئيسية / الأصناف / استلام ٢ / صرف ٦ |
| 9 | finance | warehouse--in | tabs | 10 | yes | الرئيسية / الأصناف / استلام ٢ / صرف ٦ |
| 10 | finance | warehouse--out | tabs | 10 | yes | الرئيسية / الأصناف / استلام ٢ / صرف ٦ |
| 11 | finance | warehouse--tr | tabs | 10 | yes | الرئيسية / الأصناف / استلام ٢ / صرف ٦ |
| 12 | finance | warehouse--ws | tabs | 10 | yes | الرئيسية / الأصناف / استلام ٢ / صرف ٦ |
| 13 | finance | warehouse--count | tabs | 10 | yes | الرئيسية / الأصناف / استلام ٢ / صرف ٦ |
| 14 | finance | warehouse--buy | tabs | 10 | yes | الرئيسية / الأصناف / استلام ٢ / صرف ٦ |
| 15 | finance | warehouse--qr | tabs | 10 | yes | الرئيسية / الأصناف / استلام ٢ / صرف ٦ |

### 3.2 Computer width (1366 px): top 10

#### Tallest pages

| # | role | place | height px | screens | picture |
|---|---|---|---|---|---|
| 1 | management | activity | 30717 | 38.4 | `management/1366/ar/59-activity` |
| 2 | finance | warehouse--rep--sheet | 19038 | 23.8 | `finance/1366/ar/24-warehouse--rep--sheet` |
| 3 | management | warehouse--rep--sheet | 19038 | 23.8 | `management/1366/ar/28-warehouse--rep--sheet` |
| 4 | operations | activity | 7394 | 9.24 | `operations/1366/ar/29-activity` |
| 5 | storekeeper | warehouse--rep--sheet | 6663 | 8.33 | `storekeeper/1366/ar/14-warehouse--rep--sheet` |
| 6 | operations | warehouse--rep--sheet | 6663 | 8.33 | `operations/1366/ar/26-warehouse--rep--sheet` |
| 7 | management | cash | 5500 | 6.88 | `management/1366/ar/56-cash` |
| 8 | finance | cash | 5486 | 6.86 | `finance/1366/ar/39-cash` |
| 9 | management | queue | 5046 | 6.31 | `management/1366/ar/02-queue` |
| 10 | operations | queue | 5038 | 6.3 | `operations/1366/ar/02-queue` |

#### Most things to tap in the first screenful

| # | role | place | tap first | tap all | main buttons | picture |
|---|---|---|---|---|---|---|
| 1 | management | accounts--prices | 80 | 330 | 1 | `management/1366/ar/42-accounts--prices` |
| 2 | management | library | 65 | 245 | 1 | `management/1366/ar/32-library` |
| 3 | management | accounts--setup | 65 | 90 | 2 | `management/1366/ar/52-accounts--setup` |
| 4 | management | products | 62 | 246 | 1 | `management/1366/ar/30-products` |
| 5 | finance | accounts--prices | 60 | 316 | 1 | `finance/1366/ar/28-accounts--prices` |
| 6 | management | accounts--receipts | 58 | 73 | 0 | `management/1366/ar/47-accounts--receipts` |
| 7 | management | accounts--reports | 55 | 60 | 0 | `management/1366/ar/51-accounts--reports` |
| 8 | catalogue | library | 54 | 225 | 1 | `catalogue/1366/ar/04-library` |
| 9 | management | accounts--expenses | 54 | 55 | 1 | `management/1366/ar/43-accounts--expenses` |
| 10 | management | accounts--payroll | 53 | 65 | 2 | `management/1366/ar/49-accounts--payroll` |

#### Most different text sizes and colours in the first screenful (sizes + text colours)

| # | role | place | sizes | weights | text colours | fill colours | picture |
|---|---|---|---|---|---|---|---|
| 1 | finance | housejobs | 10 | 4 | 14 | 17 | `finance/1366/ar/02-housejobs` |
| 2 | management | housejobs | 10 | 4 | 14 | 17 | `management/1366/ar/03-housejobs` |
| 3 | storekeeper | stock-item-card | 14 | 4 | 10 | 7 | `storekeeper/1366/ar/15-stock-item-card` |
| 4 | operations | stock-item-card | 14 | 4 | 10 | 8 | `operations/1366/ar/27-stock-item-card` |
| 5 | management | accounts--partners | 15 | 4 | 9 | 10 | `management/1366/ar/50-accounts--partners` |
| 6 | operations | housejobs | 10 | 4 | 13 | 16 | `operations/1366/ar/03-housejobs` |
| 7 | finance | parties | 12 | 4 | 11 | 11 | `finance/1366/ar/36-parties` |
| 8 | management | accounts--cheques | 11 | 4 | 12 | 15 | `management/1366/ar/48-accounts--cheques` |
| 9 | management | parties | 12 | 4 | 11 | 11 | `management/1366/ar/53-parties` |
| 10 | storekeeper | warehouse--items | 13 | 4 | 9 | 7 | `storekeeper/1366/ar/03-warehouse--items` |

#### Most buttons styled as the main action

| # | role | place | main buttons | in first screen | picture |
|---|---|---|---|---|---|
| 1 | management | queue | 27 | 5 | `management/1366/ar/02-queue` |
| 2 | operations | queue | 22 | 5 | `operations/1366/ar/02-queue` |
| 3 | management | approvals | 4 | 0 | `management/1366/ar/57-approvals` |
| 4 | management | housejobs | 3 | 0 | `management/1366/ar/03-housejobs` |
| 5 | operations | housejobs | 3 | 0 | `operations/1366/ar/03-housejobs` |
| 6 | storekeeper | warehouse--out | 2 | 1 | `storekeeper/1366/ar/05-warehouse--out` |
| 7 | management | order-waiting-payment | 2 | 1 | `management/1366/ar/07-order-waiting-payment` |
| 8 | management | warehouse--out | 2 | 1 | `management/1366/ar/18-warehouse--out` |
| 9 | management | marketing--tools | 2 | 2 | `management/1366/ar/39-marketing--tools` |
| 10 | management | accounts--settings | 2 | 2 | `management/1366/ar/44-accounts--settings` |

#### Most pills and tags, and most colour pairs among them

| # | role | place | pills | colour pairs | picture |
|---|---|---|---|---|---|
| 1 | management | queue | 75 | 12 | `management/1366/ar/02-queue` |
| 2 | operations | queue | 75 | 12 | `operations/1366/ar/02-queue` |
| 3 | management | orders | 75 | 10 | `management/1366/ar/06-orders` |
| 4 | operations | orders | 75 | 10 | `operations/1366/ar/06-orders` |
| 5 | finance | orders | 73 | 10 | `finance/1366/ar/04-orders` |
| 6 | management | housejobs | 40 | 8 | `management/1366/ar/03-housejobs` |
| 7 | finance | housejobs | 38 | 8 | `finance/1366/ar/02-housejobs` |
| 8 | operations | housejobs | 35 | 8 | `operations/1366/ar/03-housejobs` |
| 9 | operations | stock-item-card | 18 | 7 | `operations/1366/ar/27-stock-item-card` |
| 10 | management | stock-item-card | 18 | 7 | `management/1366/ar/29-stock-item-card` |

#### Most words in the first screenful

| # | role | place | words first | fields | picture |
|---|---|---|---|---|---|
| 1 | management | marketing--occasions | 337 | 1 | `management/1366/ar/38-marketing--occasions` |
| 2 | marketing | marketing--occasions | 307 | 1 | `marketing/1366/ar/07-marketing--occasions` |
| 3 | operations | warehouse | 306 | 1 | `operations/1366/ar/15-warehouse` |
| 4 | finance | warehouse | 292 | 1 | `finance/1366/ar/11-warehouse` |
| 5 | storekeeper | warehouse | 287 | 1 | `storekeeper/1366/ar/02-warehouse` |
| 6 | management | warehouse | 287 | 1 | `management/1366/ar/15-warehouse` |
| 7 | management | warehouse--out | 286 | 5 | `management/1366/ar/18-warehouse--out` |
| 8 | operations | warehouse--items | 285 | 2 | `operations/1366/ar/16-warehouse--items` |
| 9 | storekeeper | warehouse--out | 281 | 5 | `storekeeper/1366/ar/05-warehouse--out` |
| 10 | operations | warehouse--ws | 276 | 1 | `operations/1366/ar/20-warehouse--ws` |

#### Most tap targets under 44 px (for reference; the 44 px rule is read on the phone)

| # | role | place | under 44 | smallest px | picture |
|---|---|---|---|---|---|
| 1 | management | accounts--prices | 324 | 18 | `management/1366/ar/42-accounts--prices` |
| 2 | finance | accounts--prices | 310 | 18 | `finance/1366/ar/28-accounts--prices` |
| 3 | management | products | 189 | 18 | `management/1366/ar/30-products` |
| 4 | catalogue | products | 169 | 18 | `catalogue/1366/ar/02-products` |
| 5 | management | library | 134 | 18 | `management/1366/ar/32-library` |

#### Slowest to settle

| # | role | place | ms | picture |
|---|---|---|---|---|
| 1 | management | library | 1381 | `management/1366/ar/32-library` |
| 2 | management | order-shipped | 1287 | `management/1366/ar/09-order-shipped` |
| 3 | management | order-waiting-payment | 1280 | `management/1366/ar/07-order-waiting-payment` |
| 4 | operations | order-waiting-payment | 1280 | `operations/1366/ar/07-order-waiting-payment` |
| 5 | operations | order-in-production | 1270 | `operations/1366/ar/08-order-in-production` |
| 6 | finance | order-shipped | 1268 | `finance/1366/ar/07-order-shipped` |
| 7 | finance | order-in-production | 1266 | `finance/1366/ar/06-order-in-production` |
| 8 | management | order-in-production | 1265 | `management/1366/ar/08-order-in-production` |
| 9 | operations | order-shipped | 1265 | `operations/1366/ar/09-order-shipped` |
| 10 | finance | order-waiting-payment | 1257 | `finance/1366/ar/05-order-waiting-payment` |

#### Pages that scroll sideways (0 of 167)

| role | place | what sticks out | picture |
|---|---|---|---|

#### Pages with cut-off texts (3 of 167), top 10

| role | place | cut texts | first examples | picture |
|---|---|---|---|---|
| operations | housejobs | 2 | طباعة DTG وكبس أفلام DTF على التيشيرتات والهوديز … [hj-gmeta] | طباعة DTG وكبس أفلام DTF … | `operations/1366/ar/03-housejobs` |
| finance | stats | 1 | اقتراح [] | `finance/1366/ar/10-stats` |
| management | stats | 1 | اقتراح [] | `management/1366/ar/12-stats` |

#### Longest strips of tabs (and of filter chips)

| # | role | place | kind | tabs | overflows | first labels |
|---|---|---|---|---|---|---|
| 1 | finance | accounts--prices | filter chips | 13 | no | الكل١٢١ / من غير تكاليف١١١ / ملابس١٣ / المنزل٢٨ |
| 2 | management | houses | filter chips | 13 | no | الكل / ملابس / المنزل / إكسسوارات |
| 3 | management | accounts--prices | filter chips | 13 | no | الكل١٢١ / من غير تكاليف١١١ / ملابس١٣ / المنزل٢٨ |
| 4 | operations | houses | filter chips | 13 | no | الكل / ملابس / المنزل / إكسسوارات |
| 5 | catalogue | products | filter chips | 12 | no | كل الأقسام١٢١ / ملابس١٣ / المنزل٢٨ / إكسسوارات٥ |
| 6 | management | products | filter chips | 12 | no | كل الأقسام١٢١ / ملابس١٣ / المنزل٢٨ / إكسسوارات٥ |
| 7 | finance | warehouse | tabs | 10 | no | الرئيسية / الأصناف / استلام ٢ / صرف ٦ |
| 8 | finance | warehouse--items | tabs | 10 | no | الرئيسية / الأصناف / استلام ٢ / صرف ٦ |
| 9 | finance | warehouse--in | tabs | 10 | no | الرئيسية / الأصناف / استلام ٢ / صرف ٦ |
| 10 | finance | warehouse--out | tabs | 10 | no | الرئيسية / الأصناف / استلام ٢ / صرف ٦ |

## 4. Each role: average and worst of each number

Format: average / worst (the place that is worst). Arabic only. Counts over every place the role reaches.

### Phone (360)

| role | places | screens | tap first | main btns | sizes | text colours | fills | pills | pill pairs | under 44 | fields | words first | cut texts | settle ms |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| catalogue | 6 | 4.9 / 11.86 (library) | 16.7 / 30 (products) | 0.5 / 1 (products) | 7.5 / 11 (today) | 5.7 / 7 (today) | 6.3 / 9 (products) | 12.8 / 52 (products) | 2.3 / 4 (products) | 0.2 / 1 (library) | 3.2 / 7 (library) | 79.8 / 91 (approvals) | 0 / 0 (today) | 139.8 / 444 (library) |
| finance | 41 | 7.2 / 122.85 (warehouse--rep--sheet) | 19.8 / 34 (warehouse--items) | 0.2 / 1 (order-waiting-payment) | 9.7 / 14 (warehouse--items) | 5.9 / 13 (housejobs) | 6.1 / 14 (housejobs) | 22.4 / 360 (warehouse--rep--sheet) | 2.7 / 9 (orders) | 7.5 / 130 (stock-item-card) | 2.6 / 27 (warehouse--buy) | 97 / 133 (warehouse--rep) | 0 / 1 (problems) | 229.4 / 1319 (order-shipped) |
| management | 62 | 7.3 / 122.85 (warehouse--rep--sheet) | 19.8 / 34 (warehouse--items) | 1.1 / 27 (queue) | 10.2 / 14 (warehouse--items) | 5.6 / 13 (housejobs) | 6.4 / 15 (housejobs) | 27 / 480 (activity) | 3.4 / 12 (queue) | 6.8 / 131 (stock-item-card) | 3.8 / 27 (warehouse--buy) | 93.3 / 135 (warehouse--rep) | 0 / 1 (problems) | 206.4 / 1349 (order-shipped) |
| marketing | 11 | 2.5 / 4.98 (marketing--occasions) | 15.9 / 23 (marketing--campaigns) | 0.3 / 1 (marketing--messages) | 9 / 12 (marketing--carts) | 5.6 / 8 (coupons) | 5 / 9 (coupons) | 4.1 / 14 (marketing--occasions) | 1.5 / 3 (today) | 0.3 / 3 (marketing--messages) | 1.5 / 5 (marketing--messages) | 87.7 / 111 (marketing) | 0 / 0 (today) | 124.5 / 255 (marketing--occasions) |
| operations | 30 | 5.6 / 41.56 (warehouse--rep--sheet) | 15.8 / 28 (warehouse--items) | 1.1 / 22 (queue) | 10.2 / 14 (warehouse--items) | 6 / 12 (housejobs) | 6.9 / 14 (housejobs) | 21.7 / 149 (activity) | 3.6 / 12 (queue) | 5.9 / 42 (stock-item-card) | 3.6 / 27 (warehouse--buy) | 94.8 / 122 (queue) | 0 / 1 (problems) | 253.4 / 1267 (order-in-production) |
| storekeeper | 17 | 6.1 / 41.56 (warehouse--rep--sheet) | 19.2 / 27 (warehouse--items) | 0.3 / 2 (warehouse--out) | 11.4 / 14 (warehouse--items) | 6.2 / 8 (warehouse--items) | 5.5 / 8 (warehouse--rep--sheet) | 19.4 / 120 (warehouse--rep--sheet) | 2.4 / 6 (stock-item-card) | 7.1 / 42 (stock-item-card) | 3.9 / 27 (warehouse--buy) | 88.5 / 112 (warehouse) | 0 / 0 (today) | 176.7 / 1050 (stock-item-card) |

### Computer (1366)

| role | places | screens | tap first | main btns | sizes | text colours | fills | pills | pill pairs | under 44 | fields | words first | cut texts | settle ms |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| catalogue | 6 | 2.7 / 5.57 (library) | 32.2 / 54 (library) | 0.5 / 1 (products) | 10 / 13 (today) | 7 / 8 (products) | 8 / 10 (products) | 15.7 / 53 (products) | 3.3 / 5 (products) | 58.3 / 169 (products) | 3.2 / 7 (library) | 140.2 / 177 (approvals) | 0 / 0 (today) | 220.7 / 1091 (library) |
| finance | 41 | 2.7 / 23.8 (warehouse--rep--sheet) | 34.2 / 60 (accounts--prices) | 0.2 / 1 (order-waiting-payment) | 10.7 / 13 (today) | 8.1 / 14 (housejobs) | 9 / 17 (housejobs) | 25.3 / 363 (warehouse--rep--sheet) | 3.7 / 10 (orders) | 38 / 310 (accounts--prices) | 8.5 / 242 (accounts--prices) | 199.4 / 292 (warehouse) | 0 / 1 (stats) | 165.4 / 1268 (order-shipped) |
| management | 62 | 3.3 / 38.4 (activity) | 41.6 / 80 (accounts--prices) | 1.2 / 27 (queue) | 10.8 / 15 (accounts--partners) | 8.2 / 14 (housejobs) | 8.7 / 17 (housejobs) | 31.2 / 485 (activity) | 3.6 / 12 (queue) | 53.4 / 324 (accounts--prices) | 7.7 / 242 (accounts--prices) | 206.5 / 337 (marketing--occasions) | 0 / 1 (stats) | 169.6 / 1381 (library) |
| marketing | 11 | 1.4 / 1.91 (marketing--messages) | 23.4 / 34 (marketing--campaigns) | 0.3 / 1 (marketing--messages) | 10.5 / 12 (marketing--carts) | 7.6 / 10 (marketing--tools) | 7.7 / 10 (coupons) | 5.2 / 15 (marketing--occasions) | 2.5 / 4 (today) | 19.3 / 37 (marketing--occasions) | 1.5 / 5 (marketing--messages) | 171.4 / 307 (marketing--occasions) | 0 / 0 (today) | 45.3 / 80 (marketing--campaigns) |
| operations | 30 | 2.5 / 9.24 (activity) | 29.5 / 45 (warehouse--items) | 1.1 / 22 (queue) | 10.5 / 14 (stock-item-card) | 8 / 13 (housejobs) | 8.6 / 16 (housejobs) | 25.3 / 157 (activity) | 3.8 / 12 (queue) | 28.2 / 109 (queue) | 3.5 / 27 (warehouse--buy) | 193.7 / 306 (warehouse) | 0.1 / 2 (housejobs) | 211.6 / 1280 (order-waiting-payment) |
| storekeeper | 17 | 2.2 / 8.33 (warehouse--rep--sheet) | 26 / 38 (warehouse--qr) | 0.3 / 2 (warehouse--out) | 11.3 / 14 (stock-item-card) | 8.1 / 11 (warehouse--rep) | 7.6 / 11 (warehouse) | 19.4 / 120 (warehouse--rep--sheet) | 2.4 / 6 (stock-item-card) | 13.1 / 38 (warehouse--buy) | 3.9 / 27 (warehouse--buy) | 196.2 / 287 (warehouse) | 0 / 0 (today) | 103.3 / 733 (stock-item-card) |

## 5. Management in English

Same places, English interface (left to right). What changes most from Arabic, by width: the pages that grow or shrink, and the pages that scroll sideways or cut texts only in English.

### Phone (360): 62 pictures

| place | height ar | height en | cut ar | cut en | sideways en only | tap first ar / en | picture |
|---|---|---|---|---|---|---|---|
| warehouse--rep--sheet | 95821 | 89075 | 0 | 0 |  | 29 / 29 | `management/360/en/28-warehouse--rep--sheet` |
| activity | 43416 | 44873 | 0 | 0 |  | 11 / 11 | `management/360/en/59-activity` |
| marketing--occasions | 4360 | 5419 | 0 | 0 |  | 21 / 19 | `management/360/en/38-marketing--occasions` |
| warehouse--rep | 12525 | 11569 | 0 | 0 |  | 29 / 29 | `management/360/en/24-warehouse--rep` |
| products | 7675 | 8400 | 0 | 0 |  | 32 / 32 | `management/360/en/30-products` |
| library | 9177 | 9628 | 0 | 0 |  | 32 / 32 | `management/360/en/32-library` |
| approvals | 3714 | 4023 | 0 | 0 |  | 8 / 6 | `management/360/en/57-approvals` |
| orders | 10686 | 10407 | 0 | 0 |  | 21 / 21 | `management/360/en/06-orders` |
| accounts--setup | 5027 | 5269 | 0 | 0 |  | 16 / 16 | `management/360/en/52-accounts--setup` |
| warehouse--items | 4706 | 4480 | 0 | 0 |  | 34 / 34 | `management/360/en/16-warehouse--items` |

English pages that scroll sideways: 3 (stats, warehouse--in, stock-item-card). English pages with cut-off texts: 2.

### Computer (1366): 62 pictures

| place | height ar | height en | cut ar | cut en | sideways en only | tap first ar / en | picture |
|---|---|---|---|---|---|---|---|
| activity | 30717 | 28810 | 0 | 0 |  | 36 / 36 | `management/1366/en/59-activity` |
| accounts--prices | 4929 | 4141 | 0 | 0 |  | 80 / 81 | `management/1366/en/42-accounts--prices` |
| warehouse--rep--sheet | 19038 | 18327 | 0 | 0 |  | 42 / 42 | `management/1366/en/28-warehouse--rep--sheet` |
| cash | 5500 | 5062 | 0 | 0 |  | 49 / 49 | `management/1366/en/56-cash` |
| marketing--occasions | 1488 | 1793 | 0 | 0 |  | 49 / 46 | `management/1366/en/38-marketing--occasions` |
| warehouse--rep | 3733 | 3483 | 0 | 0 | yes | 42 / 42 | `management/1366/en/24-warehouse--rep` |
| staff | 3622 | 3809 | 0 | 0 |  | 44 / 46 | `management/1366/en/58-staff` |
| warehouse--buy | 3145 | 2986 | 0 | 0 |  | 45 / 45 | `management/1366/en/22-warehouse--buy` |
| customers | 1529 | 1395 | 0 | 0 |  | 38 / 41 | `management/1366/en/11-customers` |
| accounts | 2027 | 1893 | 0 | 0 |  | 48 / 48 | `management/1366/en/41-accounts` |

English pages that scroll sideways: 2 (stats, warehouse--rep). English pages with cut-off texts: 1.

## 6. Notes and limits

- Menu screens reached per role (read from the page, not from a list): catalogue 5, finance 13, management 24, marketing 5, operations 14, storekeeper 4. These counts can differ from the older map in `ux-admin.md` §1 because the menu follows the code as it is today.
- A strip of tabs is a `role=tablist`. Filter chips (`.na-chips`) are not tabs: they are counted and measured (`chipStrips`) but each chip is not opened. Parts inside a part (for example «التقارير» inside «المخزن») are walked one level down; «المخزن» has ten parts on a computer (the nine named in the brief plus «التحويلات»).
- The part showing when a screen opens is the screen's own picture, so it has no second picture.
- Pictures are cut at 3,120 px (phone) and 2,400 px (computer); `trueHeight` and `screens` are the real height. The very tall pages are the count sheet of «المخزن > التقارير» (ورقة الجرد) and «سجل النشاط».
- Panels are measured on the panel only (the page behind is dimmed). Their numbers are not comparable with whole pages without that in mind.
- `cutOff` counts only elements that hold text themselves and hide their overflow or show «…». Text clipped by a parent, or cut with a line limit, is not counted. `sideways` is the page itself; scrolling strips (tabs, chips, tables inside their own scroll box) are not counted as sideways.
- One run takes the pictures once; a place that was still loading was measured again after 3 s. Times (`settleMs`) come from a machine shared with other work: read them as order of size.
- Test data only. Private-preview codes and links are covered with a grey box in the pictures and replaced in the dumps. Nothing was changed on the server by the walk (it only opens, searches and reads).

