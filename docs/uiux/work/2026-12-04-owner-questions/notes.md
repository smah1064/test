# Owner questions sheet: how each picture was made (task 2026-12-04-owner-questions)

UI designer, 4 Dec 2026. Quick decision mock-ups, not final designs.

## Method

- **Local copy only.** Branch `uiux/design-work`, `PREVIEW_LOCK=off PORT=4313 ADMIN_PASSWORD=pw node server.js`, on a
  **copy** of the study's data folder (`data-ui` copied to `data-q` in the scratchpad, so the study's data stays as it
  was). The live site was never opened. Nothing in `src/` or `public/` was edited. The server is stopped.
- **Data (all test data):** orders POD-1001 to 1003 paid, POD-1004 waiting for payment with two items in review
  (from the study); added for this sheet: POD-1005, a ready design (`sq-not-lazy`) ordered as a guest through the shop,
  waiting for payment; POD-1006, a mug, paid and still in review (through the shop's API). Names and phone numbers are
  invented; thumbnails are flat test colours and a library design.
- **Capture:** Playwright (Chromium), phone 360 px wide, touch, `deviceScaleFactor` 2, Arabic, dashboard signed in as a
  Management team member. The window was made taller where the crop is below the first screen, so fixed bars stay
  outside the crop. Each crop is the full 360 px width.
- **AFTER:** the same page in the same state, changed at run time only (`page.evaluate` for texts and order,
  `page.addStyleTag` for CSS), then the same area captured again.
- **Blue ring** (`#1d4ed8`): drawn on the picture afterwards (sharp), not in the page. Same spot in BEFORE and AFTER.
- **Files:** `img/qNN-before.webp`, `img/qNN-after.webp` (largest 69 KB), embedded in `index.html` as data URIs.
  `sheet-01.png` … `sheet-16.png`: the finished page at 390 px wide, scale 2, with the three folds opened; cut only between cards, pairs or list rows, so a BEFORE and its AFTER are always on the same piece.
- **Checks on `index.html`** (opened offline at 360, 390 and 1366 px): 13 cards, no sideways scroll, smallest text
  16 px, 35 pictures all loaded, no console errors, no network requests.

## Per question

| # | BEFORE (selector / area) | AFTER: what was changed at run time |
|---|---|---|
| 1 | «الحسابات» → «الأرباح»: `#acc-over .acc-kwrap` + `#acc-over .acc-st` | In `.acc-st`: sales 37,535 → 36,325 and «٦ طلبات، ٨ قطع» → «٤ طلبات مدفوعة، ٥ قطع»; a new `.acc-line` «لسه ما اتدفعش … ١٬٢١٠ ج.م.» (existing row component); customers' shipping 375 → 225; gross profit 36,325; net 33,925; the note's «٨ قطع» → «٥ قطع». All numbers worked out from the six test orders (the two unpaid ones are 685 + 525). «حسب المنتج» and the order list below would change too; they are outside the crop |
| 2 | «المراجعة»: `.rv-part-h[data-rv-part=mine]` + `.rv-item` (3 cards; today's order is oldest first: 1004, 1004, 1006) | The paid card (POD-1006) moved first; one pill added to each card's first line using the dashboard's own pills and words: `.pill.pay-paid` «مدفوع», `.pill.pay-pending` «مستنية الدفع»; the sub-line's «الأقدم الأول.» → «المدفوع الأول، وبعده الأقدم.» (`ux.md` §4, a draft); the second sentence is left as today, because it is question 4's |
| 3 | Shop home and dashboard «اليوم», first screen (360 × 780), side by side | Rough dark sample: `filter: invert(1) hue-rotate(180deg)` on each piece of the page, pictures turned back, page background `#0e1014`. **Not a design**: no colour was chosen; it only shows the direction |
| 4 | «كل الطلبات» → «افتح الطلب» on POD-1001: top of `#na-panel` to the end of `.dpay` | `.dpay p.small`: «الطلب دخل قائمة الطباعة.» → «الطلب مستني يتبعت.» (the rest of the sentence unchanged). The 11 texts in the card are the "New" rows of `ux-admin.md` §7 about printing; rows already in the approved plan are left out |
| 5 | Home: `.hm-trust` and the opened question «هشوف التصميم قبل ما يتطبع؟» (two crops, stacked) | `[data-i18n="hm.trust2.proofS"]`: «قبل ما نطبع» → «قبل ما يتطبع»; in the answer «ومش بنطبع غير…» → «ومش بيتطبع غير…». The other nine new wordings in the list are my drafts, not shown in a picture |
| 6 | Product page (title, `.pp-hero p`, price line) and the cart item (`.cart-item`), stacked; the ring is on the description and the item details only | `:root{--ink-3:#697081}`. Computed colour checked: `rgb(123,131,148)` → `rgb(105,112,129)` on both |
| 7 | Home: `.hm-trust` | `[data-trust-days="title"]`: «توصيل خلال يومين» → «توصيل خلال يومين عمل». **Checked first: today's tile says «يومين»** (`hm.days.two`, `i18n.js:89`), so it is not done yet |
| 8 | Order page of POD-1005 (ready design): the item card with `.item-approved` | `.item-approved span`: «✓ وافقت عليها يوم … (النسخة ١)» → «✓ تصميم جاهز» |
| 9 | A specimen card put into the real home page (site's own Cairo): one line at 400, 500, 600, 700, 800, 900 | The same lines at 400, 400, 700, 700, 700, 700. The two specimens are pixel-identical. Also measured on real screens: every element's weight forced to 400 or 700 (49 elements on home, 85 on the T-shirt page, 137 on «اليوم»): **0 pixels differ** on all three full-page captures |
| 10a | Cart: the item's action row and the «الاسم» / «رقم الموبايل» fields, stacked | CSS: fields `min-height:44px; font-size:16px`; `.btn, .btn-sm, .chip` `min-height:44px` (centred). Measured: fields 40.3 → 44 px, 14 → 16 px text; «حذف» 32.8 → 44, share 30 → 44, «⋯» 32.8 → 44. No sideways scroll |
| 10b | Dashboard top, search box focused (Tab, then focus) | `.na-search input:focus{outline:2px solid var(--accent);outline-offset:2px}` (the ring `admin-shell.css:29` already uses). Before: `2px solid #ffc6b8`, border grey |
| 10c | «المخزن» home: the two `button.btn-link` (background `#efefef`, 2 px outset border, 21 to 22 px high) | Drawn as plain links: no background, no border, 44 px high |
| 11a | `/book`: `.bk-panel` from the title to the photo field | One `.pill.queued` directly under the blurb (`#bk-blurb`), above the first field: «الكتاب مطبوع بالإنجليزي.» (`ux.md` §5; no mention of an Arabic edition). The ring is on the blurb area in both pictures. Drawn as a pill for now: a draft. `ux.md` also shortens the hint further down the form (outside the crop, not drawn) |
| 11b | `/account` of a customer who ordered as a guest (POD-1005), then signed up with the same mobile: «لسه مفيش طلبات.» | **Not a run-time page edit:** in my scratch data only, POD-1005 was given the account's id (what the fix would do), the server restarted, and the same page captured. The order card is drawn by today's code |
| 12 | Dashboard «اليوم», first 640 px | The same file twice: a rename of colours changes no pixel |
| 13 | New captures of today's screens, BEFORE only: (a) order panel of POD-1002; (b) «الإنتاج», top and the last group «مستني الدفع» joined with a "…" gap; (c) «كل الطلبات» with the connection off; (d) cart, «تأكيد الطلب» pressed with an empty form; (e) the «المزيد» sheet | No AFTER: each is a design task of its own |

## The proposed grey (question 6): a proposal, for the design-system specialist to confirm

Same hue and saturation as `--ink-3` (`#7b8394`, hue 221°, saturation 10%), lightness lowered until 4.5:1 is reached.
WCAG 2.x relative-luminance formula.

| Colour | On white `#ffffff` | On the shop page `#f6f7f9` | On the dashboard page `#f3f4f7` |
|---|---|---|---|
| Today `#7b8394` | 3.81 | 3.55 | 3.46 |
| `#6a7283` (nearest that passes white and the shop page) | 4.83 | 4.51 | 4.39 (fails) |
| **Proposed `#697081`** (nearest that passes all three) | **4.96** | **4.63** | **4.51** |

I propose `#697081` rather than `#6a7283` because the same token is used on the dashboard page, the palest of the
three. (The 28 Nov specimen's `#646b7a` gives 5.35 / 4.99 / 4.86: also fine, a little darker.) About 17 places write
`#7b8394` by hand instead of the token and would not follow a token change by themselves.

## Tokens and components used in the mock-ups

Nothing new. Existing only: `.acc-line` (q1), `.pill.pay-paid` / `.pill.pay-pending` (q2), `.pill.queued` (q11a),
`--accent` for the focus ring (q10b), `--ink-3` value change (q6, a proposal). The sheet itself (`index.html`) is a
working paper in system fonts, not a site screen.

## What could not be shown truthfully, or only partly

- **Q3:** the dark picture is a colour-inverted sample, not a designed dark theme.
- **Q5:** two of the eleven texts are shown in a picture; the other nine are listed as words. All new wordings
  except «قبل ما يتطبع» are drafts.
- **Q10:** three of the batch are pictured. Not pictured: the editor's load-failure message, the «الورش» / «خامة»
  wording, phone Back (a still cannot show it), the English «Today» cards, the orders table columns.
- **Q11b:** made by changing my scratch data, as said above, not the page.
- **Q13e:** a still picture cannot show Back; the picture only shows where it happens.
- **Q1:** only the summary card is mocked; the per-product list, the order list, «الإحصائيات» and Finance's «اليوم»
  would follow the same rule and are not drawn.
- Phone and Arabic only; no English or computer-width versions were made for this sheet.

## Noticed on the way (not in the 13 questions)

- The cart's express option reads «سريع · خلال يومين» and then «عمل» on the next line at 360 px; it does say
  "working days", but breaks badly.
- Context7 could not be reached from this session (proxy refused the host); no library documentation was needed.
- Commit `ce8ffac` ("Owner questions sheet (in progress)") appeared on the branch while I worked; it was not made by
  me. The files in this folder have changed since.

## Revision after QA (4 Dec, `qa.md` and the UX designer's `ux.md`)

The 13 numbers are unchanged. Pictures made again: `q06-before/after` (ring on the description only, not the
price) and `q11a-before/after` (final line with its full stop, same spot ringed). All other pictures are as before.

- **Card 1:** "What changes" names the screens that follow the same rule and are not drawn («الإحصائيات», Finance's
  «اليوم», the per-product and order lists); a caption explains cost 0 / «هامش ١٠٠٪» and why «لسه ما اتدفعش» shows twice.
- **Card 2:** the top line and the marks are said to be drafts; the card says the rest of the top line is question 4's.
- **Card 4:** retitled to "the 14 team texts that speak of printing at our place"; the fold is split as `ux.md` §2
  (5 print list / queue, 5 other print words, 1 Finance role line, 3 more found) with its corrected drafts; "drafts,
  final words come back to you" added.
- **Card 5:** the plan's history is a note above the pictures ("a yes here changes that part of the plan"); twelve
  texts including the email; six more listed as "also found, same kind"; `ux.md` §3's drafts; the title says
  "neutral words such as…". The card says a yes covers what is listed in the fold (the twelve and the six), as
  `ux.md` recommends. The two «…مخصوص ليك» email lines are left to #253 and are not on the sheet.
- **Card 6:** the value "awaits the design-system specialist's confirmation".
- **Card 9:** "this one is ours to settle; ignore it if you like".
- **Card 10:** a fold lists the «الورش» / «خامة» fixes of `ux.md` table 1a (today → new) and the four word pairs of
  table 1b (37 more lines); for the new-item example the batch shows the words-only fallback, with "the example
  follows the chosen kind" as an option; "No new look" and "All 44 px" are softened (44 px **high**; share and «⋯»
  stay about 35 px wide).
- **Card 11a:** `ux.md` §5's line and place; the caption says draft.
- **Checked for the UX designer:** the long Finance chip «موردين (خامات سادة ومستلزمات إنتاج وتغليف)» at 360 px is
  327 px wide (244 today) inside the chip row, which already scrolls sideways; the page itself does not scroll. It
  fits, but takes almost the whole row; the bare «موردين» fallback of `ux.md` is tidier. Rows 3 to 12 of card 10 and
  the longer card 4 sentences were not drawn on their screens.
- **Checks on the revised page** (offline, 360 / 390 / 1366 px, folds open): 13 cards, no sideways scroll, smallest
  text 16 px, 35 pictures, no console errors, no network requests.

## Card 6 after the design-system specialist's confirmation (4 Dec)

The confirmed hint grey is **`#646b7a`** (`docs/uiux/work/2026-12-04-reference-update/ds.md`: 5.35 on white, 4.99 on
`#f6f7f9`, 4.86 on `#f3f4f7`; it also passes on the tinted rows where `#697081` fell under 4.5). It replaces my
proposal `#697081` everywhere above. `img/q06-after.webp` was made again with `:root{--ink-3:#646b7a}` (computed
colour checked: `rgb(100,107,122)` on the product description and the cart item details), same crops and rings;
`img/q06-before.webp` was captured again and is pixel-identical to the earlier one. Card 6's caption, table and note in
`index.html` now give the confirmed value. New: `q6-confirmed.png` (390 px wide, scale 2, 1,539 px tall = 3,078
device pixels): the same two crops with today's `#7b8394`, the first proposal `#697081` and the confirmed `#646b7a`,
each with its ratio on white. The sheet pictures were not cut again, so `sheet-07.png` and `sheet-08.png` still show
card 6 with `#697081`.
