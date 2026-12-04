# Measured values (task 2026-12-04-site-study, UI designer)

All values are **MEASURED** on a local copy of the site (branch `uiux/design-work`, 4 Dec 2026) with Playwright
(Chromium), not read from the CSS.

- **Sizes:** `getBoundingClientRect()` and `getComputedStyle()` of the first visible element (range = smallest to
  largest of all visible ones). Phone = 360 × 780, touch, `isMobile`. AR = Arabic (Cairo), EN = English (system font).
- **Contrast:** WCAG 2.x relative-luminance formula on the computed text colour against the nearest non-transparent
  background (alpha blended down to white). Needed: 4.5:1 for text, 3:1 for large text (24 px, or 18.66 px bold) and
  for focus rings.
- **Focus rings:** one `Tab` press (keyboard mode), then `element.focus()`; outline read from `getComputedStyle()`;
  ring colour compared with the background around the element.
- Dashboard signed in as a Management team member (not the emergency sign-in).
- All sizes are CSS pixels. The pictures in `shots-ui/` are at mixed scales (eight overview pictures at twice the
  size: 720 px wide for phones, 2732 px for computers; the rest 360 and 1366 px), so do not measure from a picture.
- Not measured: the checklist's biggest case (booklet × 100, calendar, names list of 100) and the dialogs.
- Not new: the hint-text contrast (§4) and the cart's button heights (§1) were already in the 28 Nov review
  (`docs/uiux/review-2026-11-28/audit/visual.md:47, 112, 167`) and are still true.

## 1. Components at 360 px

| Component | Where measured | Arabic | English | Notes |
|---|---|---|---|---|
| `.btn` (plain), shop | `#dp-edit` on the ready-design page; "Invoice" on the order page | **40.3 px** high, 14 px / 600, padding 9 × 14, radius 10 | **37 px** high | under 44 px in both; EN is 3 px shorter (no line-height set, no min-height) |
| `.btn.btn-primary`, shop | sign-in "تسجيل الدخول", cart bar `#bar-go`, "ابدأ التصميم" | 40.3 px | 37 px | same as plain `.btn` |
| `.btn-lg` | `#place-order`, `#dp-add`, hero buttons | 51.2 px, 16 px / 600, padding 13 × 20, radius 12 | 48 px | fine |
| `.btn-sm`, shop | cart item actions, "اطلب ده تاني", zoom / 3D buttons | **32.8 px**, 13 px / 600, padding 6 × 10, radius 8 | **30 px** | cart share button 36 × 30, "⋯" 36 × 33 (AR) / 36 × 30 (EN) |
| `.btn-sm.lang-toggle` | shop header | **57.5 × 28.1 px**, 12.5 px | 55.6 × 33 px | smallest button on the site |
| `.btn` / `.btn-sm`, dashboard | every dashboard screen measured (19) | 44 px (48 where the label wraps) | 44 px | `.btn` 14 px / 600, radius 10; `.btn-sm` 13 px / 600, radius 8 |
| `.btn-icon` | editor undo / redo (phone) | 48 × 44 | 48 × 44 | 40 × 40 at 1366 |
| Editor: controls under 44 px on phones | text sheet and buy bar | sliders 16 px high, tick lines 22 px, guarantee link 336 × 18, size line `#buy-sum` 103 × 21 | sliders 16, tick lines 22, guarantee link 336 × 18, `#buy-sum` 121 × 19 | the tools and buttons are 44 px or more; these are not |
| `.chip` (category filter) | `/designs`, product page "ready designs" filter | **36.8 px** high, 13 px / 600, padding 8 × 14, radius 999 | **34 px** | under 44 px |
| `.chip` (size) | ready-design page | 44 px, padding 6 × 12, radius 8 | 44 px | |
| `.chip` in the dashboard | «كل الطلبات» filters | 44 px, 13 px / 600, padding 6 × 10, **radius 8** | 44 px | the shop's chip, square-ish |
| `.na-chip` | problems, accounts, cash, printers & workshops, stock, activity, approvals, coupons, products, ready designs, statistics, marketing | **44 px**, 14 px / 600, padding 4 × 12, **radius 999** | 44 px | 36 px at 1366; count `small` 11.67 px (12.5 px in products and ready designs) |
| Production filter `#stats .stat` | «الإنتاج» | 44 px, radius 999; chosen one has a **3 px `#e64980` (pink) ring** | 44 px | 36 px at 1366 |
| Warehouse tab `.whm .part` | «المخزن» | 44 px, 14.5 px / 700, padding 0 × 16, radius 12 | 44 px | |
| Accounts tab `.acc-part` | «الحسابات» | 44 to 47.7 px, 13.5 px / 700, radius 10, fixed 77.5 px wide | 44 px | |
| `.na-row` | staff, cash, customers, products | padding **12 × 12**, text 14.5 px; title `b` 15.5 px / 700; `small` 13.5 px `#4a5160` | same | activity log rows: padding 10 × 12, title 13.5 px |
| `.na-tag` | staff, accounts, activity, products | 22.1 to 23.5 px high, 13 px / 700, padding 2 × 9, radius 999 | same | |
| `.pill` | orders, production, review | 23.4 px high, 12 px / 700 (12.5 px in production), padding 3 × 9 | same | |
| `.na-card` | accounts, staff, stock | padding 16, radius 14, 1 px `#e3e6ec`, no shadow | same | |
| `.na-need` | «اليوم» | padding 12, radius 14; number 30 px / 800 accent; title 15.5 px / 700; text 13.5 px | same | in EN the cards are **336.8 px wide in a 328 px column** (see ui.md F7) |
| Field (`input`, `select`), shop | checkout `#name`, `#phone`; sign-in | **40.3 px** high, **14 px** text, padding 9 × 11, radius 10 | **37 px**, 14 px | `select#governorate` 48 px (AR) / 39 px (EN); designs search 44 px / 16 px |
| Field, dashboard | top search, list searches | 44 px, 15 px, radius 12 | 44 px | |
| Swatch `.swatch` | product, ready design | 40 × 40 | 40 × 40 | 30 × 30 at 1366 (editor) |
| Shop header `.site-header` | every shop page | **111 px** high (logo row + category chips row), sticky | 111 px | header buttons (search, account, cart) 44 × 44; logo link 52 × 34 (AR), 83 × 34 (EN) |
| Cart's sticky bar | `/cart` | 57.3 px | 57.3 px | header + bar = 168 px of 780 (21.5%) |
| Editor tool `.tool` (phone) | `/editor` | 71.2 × 47.2 px, label **10.5 px** / 600 | 71.2 × 45 | top bar `.ed-top` 56 px; "Add to cart" 168 × 48 |

## 2. The dashboard's bottom bar (`#na-bottom`, 360 × 780)

| Property | Value (AR = EN) |
|---|---|
| Height | **61 px** (60 px + 1 px top border `#e3e6ec`); sits at y = 719 to 780; no safe-area padding in the test browser (inset 0) |
| Background | `#ffffff` |
| Buttons | 5 × **72 × 60 px**, padding 8 / 2 / 6 / 2 |
| Label | **12 px / 700**; chosen `#ca3d1a` on white = 5.01:1; others `#4a5160` on white = 7.96:1 |
| Icon | 22 × 22 px |
| Badge | 18 × 17.3 px, 11.5 px / 700, white on `#ca3d1a` = 5.01:1 |
| Focus | 2 px solid `#ca3d1a`, offset 2 px = 5.01:1 against white |

## 3. Text sizes

| What | Value |
|---|---|
| `body` | 16 px; Arabic line-height 23.2 px (1.45), English `normal` |
| Running text actually used | shop: 14 and 16 px (hero paragraph 16, cards 14, hints 13); dashboard: 14 to 14.5 px rows, 13.5 px secondary |
| Page titles | shop `h1` 32 px / 700 (line 36.8); dashboard title 26 px; «اليوم» greeting 24 px on phones |
| **Smallest text, shop** | **10 px**: effect names in the editor's text sheet (`.fx-chip small`); 10.5 px: editor tool labels (`.tool span`); 11 px: product names in the ready-design product strip (`.dp-product span`), "saved" mark in the editor |
| **Smallest text, dashboard** | **10.5 px**: product codes under quantities (`.qty-sku`, orders and production); 11 px: «الإدارة بس» marks (`.mg`, `.ac-mgmt`) |
| Different sizes on one phone screen | home 11 (12, 12.5, 13, 13.5, 14, 14.5, 15, 16, 22, 24, 32); «اليوم» 13; editor text sheet 11 |

## 4. Contrast of the main text / background pairs

| Pair (use) | Colours | Ratio | Result |
|---|---|---|---|
| Main text on the shop page (`--ink` on `--bg`) | `#171a21` on `#f6f7f9` | 16.24 | pass |
| Main text on a card | `#171a21` on `#ffffff` | 17.41 | pass |
| Main text on the dashboard page | `#171a21` on `#f3f4f7` | 15.83 | pass |
| Secondary text (`--ink-2`) on white / on `--bg` | `#4a5160` | 7.96 / 7.43 | pass |
| **Hint text (`--ink-3`) on white** | `#7b8394` on `#ffffff` | **3.81** | **fail** (text up to 16 px) |
| **Hint text on the shop page** | `#7b8394` on `#f6f7f9` | **3.55** | **fail** |
| **Hint text on the dashboard page** | `#7b8394` on `#f3f4f7` | **3.46** | **fail** |
| Accent text on white (links, chosen bottom-bar item) | `#ca3d1a` on `#ffffff` | 5.01 | pass |
| Accent text on the shop page (hero words, size-guide link) | `#ca3d1a` on `#f6f7f9` | 4.67 | pass |
| Accent number on the urgent card | `#ca3d1a` on `#fff0eb` | 4.51 | pass (30 px) |
| White on accent (main button) | `#ffffff` on `#ca3d1a` | 5.01 | pass |
| White on dark (chosen chip, dark button) | `#ffffff` on `#171a21` | 17.41 | pass |
| **Success text (`--ok`) on white** («✓ تصميم جاهز», approved line) | `#138a4a` on `#ffffff` | **4.41** | **fail** (just under) |
| **"Paid" pill** | `#138a4a` on `#e3f5ea` | **3.89** | **fail** (12 px) |
| **Warning text (`--warn`) on white** (job panel note) | `#b26b00` on `#ffffff` | **4.20** | **fail** (13.5 px) |
| Error / remove text (`--bad`) | `#c62828` on `#ffffff` | 5.62 | pass |
| Tag green / amber / blue (`.na-tag`; these pass, the "paid" pill above does not) | `#0f5c2e` on `#dcf3e4`; `#6b4a00` on `#fff1c2`; `#1f3a8a` on `#e7ecff` | 6.94 / 7.15 / 8.79 | pass |
| Review pill | `#6b2fb3` on `#f3e8ff` | 6.63 | pass |
| Neutral pill | `#4a5160` on `#eef1f6` | 7.03 | pass |
| Guarantee green | `#0f6b3a` on `#eef8f1` | 6.07 | pass |
| Footer text | `#bebec0` on `#16181d` | 9.59 | pass |
| Disabled main button («بعتّ التحويل», «سجّل تحويل وصل», «احفظ») | `#e59e8d` on `#ca3d1a` | 2.29 | exempt (disabled), but hard to read |
| Zero-count Production filters | `#9b9fa8` on `#ffffff` | 2.64 | exempt (disabled) |
| Accent link on the browser's default button grey (warehouse, ui.md F8) | `#ca3d1a` on `#efefef` | 4.35 | fail |

## 5. Focus rings

| Where | Ring (computed) | Ratio against its surroundings | Result |
|---|---|---|---|
| Shop and dashboard **fields** (`input`, `select`, `textarea`) | `2px solid #ffc6b8`, offset 0 | **1.50** on white, 1.40 on `--bg`, **1.36** on the dashboard page | **fail** (3:1 needed) |
| ...same fields, the border | shop fields and the orders search: border turns `#ca3d1a` (5.01 on white), which carries the focus. Dashboard top search and the list searches (customers, products, stock, ready designs, statistics): border **stays `#e3e6ec`**, so only the pale ring shows | | **fail** where the border does not change |
| Tick boxes in the cart (`#sel-0`) | `2px solid #ffc6b8`, offset 2 + 3 px white shadow | 1.50 | fail |
| «كل الطلبات» filter chips (`.chip` in the dashboard) | `2px solid #ffc6b8`, offset 2 | 1.36 | fail |
| `.btn`, `.btn-primary`, `.btn-sm`, `.link-btn`, shop `.chip`, `.na-chip`, `.swatch`, `.na-need`, warehouse `.part`, product cards | **none of their own**: the browser's default ring (`outline: auto`, drawn dark with a white edge in Chromium; other browsers differ) | 17 to 19 (dark ring) | passes in Chromium, not ours to control |
| Shop search button, dashboard bottom bar, accounts tabs `.acc-part`, product category chips | `2px solid #ca3d1a`, offset 2 (search button −2) | 5.01 on white, 4.67 on `--bg`, 4.55 on the dashboard page | pass |
| Production filter `.stat` | browser default ring, plus the pink chosen ring `0 0 0 3px #e64980` | | pass, two rings at once |

Three different focus looks are on screen today: the browser's default, 2 px accent, and 2 px `#ffc6b8`.

## 6. Differences from the declared values in `design-system.md`

| Entry in the reference | Measured |
|---|---|
| §1.5 "a plain `.btn` … about 36 to 40 px (computed)" | 40.3 px Arabic, 37 px English at 360 px in the shop; 44 px everywhere in the dashboard |
| §2.3 row 71 "`.na-chip` 36 px on computers, 44 px on phones" | confirmed: 36.0 and 44.0 |
| §2.3 row 62 "bottom bar 60 px tall + safe area" | 61 px with its border; buttons 72 × 60 |
| §1.5 "`.na-row` 12 × 16 (12 on phones)" | 12 × 12 at 360 px; 10 × 12 in the activity log |
| §2.1 row 4 "`.btn-icon` 36 × 36: under the 44 px rule on phones" | where it is used on phones (editor undo / redo) it is 48 × 44; 40 × 40 at 1366 |
| §2.1 row 17 "`.chip` radius 8; `.cat-chips .chip` round" | confirmed; the round ones are 36.8 / 34 px high, the square ones 44 px |
| §5 row 15 "`#ffc6b8` about 1.5:1 on white" | 1.50 on white, 1.36 on the dashboard page |
| §1.1 "`--ink-3` 3.8:1 on white" | 3.81 on white, 3.55 on `--bg`, 3.46 on the dashboard page |
| §5 row 1 "no dark mode" | confirmed: with the browser set to dark, `body` stays `#f6f7f9` with `#171a21` text |
| §5 row 22 editor borders on the outer edge in Arabic | confirmed at 1366: `.tools` at x 1290 to 1366 has `border-right` 1 px (the screen edge); `.panel` at x 0 to 320 has `border-left` 1 px (the screen edge) |
