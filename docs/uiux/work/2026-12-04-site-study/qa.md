# Site study cross-check (task 2026-12-04-site-study, part: cross-check)

Design QA reviewer, 4 Dec 2026. I judged and routed; I did not change the three reports, the site or GitHub.

**Reviewed:** `ui.md` + `measurements.md` (UI designer), `ux-shop.md` and `ux-admin.md` (UX designer), with
`shots-ui/`, `shots-shop/`, `shots-admin/`.
**Against:** `CLAUDE.md`, `docs/handoff/uiux.md` §6, `docs/uiux/README.md`, `docs/uiux/reference/*`,
`docs/uiux/review-*` and `decisions-*`, `docs/no-inhouse/plan.md`, `owner-decisions.md` (as it stands at commit
194e160), and the 251 issues of smah1064/test (titles read; #3, #107, #141, #161, #184, #246, #253 read in full,
read only).

**How I checked.** I opened 21 screenshots and read them, opened every cited `file:line` for the findings in §4,
recomputed 11 contrast ratios with the WCAG formula from the colour codes, and read `styles.css:1-95` for the
button and field sizes. I did not start the site, so the reports' pixel measurements are confirmed only where the
CSS or a picture shows them (said per row in §4).

**Note on the owner's answers.** `owner-decisions.md` changed three times while I worked. I used its last state:
his "Yes for 1 to 3" is for the **shop** study's questions 2, 3 and 4 (express stays; an Arabic kids' book is
planned and the card says "printed in English" meanwhile; guest orders attach on sign-up). The dashboard's
questions (F6, F9, F28) are **open**.

---

## 1. Verdicts

| Report | Verdict | Why |
|---|---|---|
| `ui.md` + `measurements.md` | **Pass with fixes** | The measurements hold wherever I could re-check them (all 11 contrast ratios exact; `.btn`, `.btn-sm` and field paddings and sizes match `styles.css:60-88`; F7, F8, F9 are plain in the pictures). Fixes: it calls one finding (F5) a broken rule when the screens were approved by the owner; its own top 10 note contradicts F1's row; two statements in "what looks good" contradict its own findings; one count is wrong; it does not say that F1 and F3 are known since 28 Nov (§8, U1 to U8). The checklist's biggest case (booklet, calendar) and the dialogs were not covered, and it says so. |
| `ux-shop.md` | **Pass with fixes** | Both high findings hold in the picture and in the code. Journeys are walked with their states; what was not walked is listed. Fixes: finding 11 and question 1 go against what Management approved in the plan (§3.4) and answered on #246; finding 12 is already issue #253; question 2 had been decided twice on #161 with "please don't ask again"; two wrong cross-references; several findings are older ones not marked "still true" (§8, S1 to S9). |
| `ux-admin.md` | **Pass with fixes** | The three high findings hold (picture and code). The owner-rule checks (blanks / supplies, «مورد», printers and workshops) are careful and the code lines are exact. Fixes: F6's text does not match its picture and ignores the accounting decisions (#184); F8's and F27's pictures do not show what is claimed; F3's code statement is inexact and does not name #141; question 5 says the checklist could say "shop only" though the shop has no dark mode either; F13 and F29 question things the owner already approved (§8, A1 to A10). |

No report fails: no owner rule is broken by a recommendation except the ones named in §5 (which must be taken out
before the owner sees them), and no high finding turned out wrong.

---

## 2. Duplicates and overlaps, merged

| Merged item | In `ui.md` | In `ux-shop.md` | In `ux-admin.md` | One statement |
|---|---|---|---|---|
| M1 Tap targets and fields under 44 px in the shop | F2, F3, F19 (high) | 7 (medium), §6 sizes | none (dashboard is 44 px: ui §1, ux-admin §3) | Shop only. One cause: `.btn`, `.btn-sm`, `.chip` and fields have no minimum height (`styles.css:60-88`); English is 3 px shorter. Keep ui.md's numbers (`measurements.md` §1); ux-shop's list agrees to the pixel (58×28, 36.8 ≈ 37, 40.3 ≈ 40). Severity: **high** (fields and cart actions are on the way to paying). |
| M2 Phone Back does not close what is open | none | 6 (medium): header search | F3 (high): «المزيد» sheet, and screens add no history | The same rule (#141, live at cb2ec3a) missed in two places: `site-search.js` and the sheet in `admin.js:538-564` never call `POD.backStep` (`common.js:1560`). The screen-to-screen history in the dashboard is a separate, bigger change. |
| M3 Words that say we print | none | 11, 12 (customer texts) | F1, F23, F25, F24 (team texts) | **Two different things; do not merge them for the owner.** Team texts: an owner rule, and partly already in the approved plan (§3.5, §3.2.5, §3.1.8). Customer texts: the plan says several **stay** (§3.4) and #253 already covers «بيتطبع مخصوص ليك». See §5. |
| M4 Blanks / production supplies / printers and workshops wording | none | "checked and clean" | F2, F12, F18, F19, F31 | One wording pass on the dashboard for the owner's rules of 30 Nov and 3 Dec. |
| M5 No loading / failure / offline state, no "try again" | F14 (tiles) | 1, 4 | F11 | The shop's editor dead-end (1) is the serious one and stays its own item. The rest is one pattern: every list keeps silent or stuck when the load fails. |
| M6 Dark mode | Q4, inventory row 1 | "no dark mode to study" | F28, Q5 | One question to the owner, for the shop and the dashboard together (§7 Q3). |
| M7 Guarantee line cut in the phone editor | F10 (part) | 21 | none | One low item. |
| M8 Too many buttons on cards and rows | F5 | 26 | F7 (8 send buttons) | Product page tiles were approved with two 44 px buttons (#3, 28 Nov). The Production row's single main action is the plan's §3.1.3. Not a defect: see §5. |
| M9 Long pages and wasted width | F15, F16 | 8, 25, 30 | none | Layout rework. Borders on the redesign the owner parked on 28 Nov: backlog only. |
| M10 Very small text | F10 | sizes in §6 | none | ui.md only; ux-shop adds the 18 px guarantee link. |
| M11 Latin digits in Arabic | Q3 (pay box, deliberate) | 18 (amount «525», "likely on purpose") | F26 (house job lines) | Pay box: deliberate (copy and paste), consistent with `design-system.md` §4 rule 7. The house's job lines («325 مل») are the only real slip. |
| M12 Review tags on Production rows | none | none | F16, F32 | Already #251 (approved and sent 4 Dec). |
| M13 Filter chips and tabs drawn several ways | F6 | none | F13 (names), §3 | Look (ui F6) and names (ux-admin F13) are different problems; keep apart. |

---

## 3. Contradictions

| # | Between | The contradiction | What stands |
|---|---|---|---|
| C1 | `review-checklist.md` + `standards.md` vs `design-system.md` fact 2 and §5 row 1 | The checklist asks for dark mode on phones; the site has none (`ui.md` §6 "confirmed"; `36-production-dark-phone-360-ar.webp`) | No dark mode exists. Until the owner answers (§7 Q3), reviews check light only. |
| C2 | `ux-admin.md` Q5 vs `design-system.md` fact 2 and `ux-shop.md` §0 | Q5 says the checklist's line "can then say shop only", as if the shop had dark mode | Wrong: neither has it. Also `docs/handoff/qa-security.md:86` says "many of the team use dark mode", which Q5's "little gain" does not weigh. |
| C3 | `ui.md` F5 vs issue #3 and `docs/no-inhouse/plan.md` §3.1.3 | F5 calls an accent button on every design tile and every Production row a break of "the rule" (`design-system.md` §4 row 2) | The rule was written on 4 Dec as part of an inventory; the screens were approved by the owner (two 44 px buttons per tile, 28 Nov; "an unsent item has one main action", 3 Dec). The rule must be reworded, not the screens. |
| C4 | `ui.md` §4 last paragraph vs F1's row and Q2 | "Items 1 to 7 and 10 restore what the design already intends" against "needs a picture because it is used 127 times" and "show the owner one before / after" | F1 changes a look: picture first. |
| C5 | `ui.md` §5 "the tag colours pass contrast (6.6 to 8.8:1)" vs F12 "the paid pill 3.89:1" | Both are status labels | `.na-tag` passes; `.pill.pay-paid` fails (3.89, recomputed). Say which. |
| C6 | `ui.md` §5 "the editor on phones … all 44 px or more" vs its own F3 (sliders 16 px) and `ux-shop.md` §6 (guarantee link 336×18) | | Tools and buttons are 44 px; sliders and the guarantee link are not. |
| C7 | `ui.md` §1 «الحسابات» "14 square tabs in three rows" vs `ux-admin.md` §1 "12 parts in two rows" | | 12 tabs (4 + 8) under two row labels, drawn on three lines at 1366: `27-accounts-profit-1366-ar.webp`. |
| C8 | Severity of the same problem | Tap targets: ui high, shop medium. Back: shop medium, admin high. Guarantee line: ui medium (inside F10), shop low | Merged in §6: tap targets high; Back medium for the search, high for leaving the dashboard; guarantee line low. |
| C9 | `writing-guide.md` ("never that we print or check it ourselves") vs `docs/no-inhouse/plan.md` §3.4 ("What stays as is: … 'we print what you approved', the design check before printing, and the guarantees") | `ux-shop.md` finding 11 follows the guide | The plan is what Management approved (#240). The guide's line is the UI/UX account's own, of 4 Dec. One question for the owner (§7 Q4); the guide is corrected after his answer. |
| C10 | `brief.md` and `writing-guide.md` ("«بيتعمل مخصوص ليك» elsewhere") vs the code (`i18n.js:36`, `:739`, `i18n-size-guide.js:32` still «بيتطبع / بتتطبع») | | The code is behind the rule; #253 has two of the three. |
| C11 | `design-system.md` declared sizes vs `measurements.md` §6 | `.btn-icon` "36 × 36, under 44 on phones" (measured 48 × 44 where it is used on phones); `.na-row` "12 × 16" (12 × 12); bottom bar "60" (61); `.btn` "36 to 40" (40.3 Arabic, 37 English) | The measured values; the design-system specialist updates the file (§8, D1). |
| C12 | `ux-admin.md` F3 "the only `pushState` in the dashboard is the product editor" vs "Back closes the job card and the order panel (checked)" | | Panels use `POD.backStep` (`admin.js:2069`, `common.js:1560-1564`), which adds the history step. The finding is right; the sentence is not. |

---

## 4. Spot-check of the evidence (27 findings: all 8 highs and 19 others)

"Picture" = I opened the image. "Code" = I opened the lines.

| Finding | Checked | Result |
|---|---|---|
| ui F1 hint text contrast (high) | Recomputed: `#7b8394` = 3.81 on white, 3.55 on `#f6f7f9`, 3.46 on `#f3f4f7`. Token at `styles.css:4`. Picture `shots-ui/product.m360.ar.webp` (the description under the title is pale grey) | **Holds.** Known since 28 Nov (`review-2026-11-28/audit/visual.md:47, 112`). |
| ui F2 fields 40.3 / 37 px, 14 px text (high) | Code `styles.css:86-88` (14 px, padding 9 × 11); picture `shots-ui/checkout.m360.ar.webp` | **Holds** for the declared size; the heights are consistent with it (not re-measured). The iPhone zoom is the known behaviour, not seen (the report says so). |
| ui F3 shop controls under 44 px (high) | Code `styles.css:60-76` (no `min-height`; `.btn-sm` 6 × 10, 13 px); picture `shots-ui/cart.m360.ar.webp` | **Holds.** Known since 28 Nov (`visual.md:167`: the same cart buttons at 33 px). |
| ui F4 focus ring | Code `styles.css:92` (`outline: 2px solid #ffc6b8`); recomputed 1.50 and 1.36; picture `shots-ui/focus-search.desk.ar.webp` | **Holds.** |
| ui F5 too many accent buttons | Issue #3 (owner approved the pictures, 28 Nov); plan §3.1.3 | **Weak as a defect**: the look was approved (C3). |
| ui F7 English «Today» cards past the margin | Picture `shots-ui/adm-today.m360.en.webp`: cards end at about 352 px, the search box at about 336 | **Holds.** |
| ui F8 two unstyled buttons in «المخزن» | Picture `shots-ui/wh-link.desk.ar.webp`; `.btn-link` is styled only inside `.wh-rep-body` (`admin-warehouse-qr.css:58`); 4.35 recomputed | **Holds.** |
| ui F9 orders table columns | Picture `shots-ui/adm-orders.desk.ar.webp`: «ص» alone on a line, products column mostly empty | **Holds.** |
| ui F12 `--ok`, `--warn`, paid pill | Recomputed 4.41, 4.20, 3.89, 2.29 | **Holds.** |
| ui F14 no loading look for tiles | Decision 2 of 30 Nov (`decisions-2026-11-30/README.md`, #110): a grey loading tile is what the owner approved for the dashboard's ready designs | **Weak**: a grey box is the approved pattern; only "buttons live under an empty tile" is new (compare #132). |
| shop 1 editor dead-end (high) | Picture `shots-shop/22-load-failures-360-ar.webp` (last screen: "Failed to fetch", an orange button with no words); code `public/js/editor.js:88-93` | **Holds.** |
| shop 2 guest orders missing after sign-up (high) | Picture `shots-shop/16-account-after-signup-360-ar.webp` (order 1001 under «طلبات من الجهاز ده», then «لسه مفيش طلبات»); code `src/app.js:4353-4366` (sign-up claims nothing), `:4507-4510`, `:5816-5842`, `public/js/account.js:468` | **Holds.** The cited ranges are off by a few lines only. Decided by the owner on 4 Dec. |
| shop 3 ticks before fields | Picture `shots-shop/10-checkout-ticks-first-360-ar.webp` | **Holds.** Close to an older one: `review-2026-11-28/audit/buy.md:151-152` (the two ticks asked one at a time). |
| shop 6 Back and the header search | Picture `shots-shop/25-back-search-faq-mug-360.webp` shows the panel open with the page at the top; a still cannot show Back. Code: `site-search.js` has no `popstate` or `backStep` | **Holds by the code**; the picture alone is weak. |
| shop 11 "we print" in customer texts | Code: all eleven lines exist as quoted (`i18n.js:86, 96, 426, 449, 771`; `i18n-aftercare.js:55-56`; `i18n-proof.js:132, 175`; `i18n-view.js:21`; `i18n-photos.js:34`) | **The texts hold; the judgment does not.** Plan §3.4 keeps "we print what you approved", the check before printing and the guarantees. Not "an owner rule broken". |
| shop 12 three verbs | Code `i18n.js:36`, `:739`, `i18n-size-guide.js:32` | **Holds, but two of the three are already #253** (open, filed at the owner's request on 4 Dec). Left over: the size guide's «بتتطبع مخصوص ليك», which #246's last comment lists as «بيتعمل». |
| shop 13 payment not set up | Code `i18n.js:2072` | Holds; rare by the report's own words. |
| admin F1 team texts say we print (high) | Picture `shots-admin/05-payment-recorded-1366-ar.webp` («الطلب دخل قائمة الطباعة»); code: all 16 lines exist as quoted | **Holds.** Role texts, the misprint reason and the process notes are already in the approved plan (§3.5, §3.2.5, §3.1.8) and not yet built; the «قائمة الطباعة» lines are not in the plan. |
| admin F2 «الورش» alone (high) | Picture `shots-admin/23-warehouse-workshops-tab-1366-ar.webp`; code `i18n-admin-warehouse.js:20, 128`, `-ws.js:10, 12, 99`, `-items.js:196`, `src/roles.js:46, 48, 381-384` | **Holds.** |
| admin F3 Back leaves the dashboard (high) | Code: the sheet (`admin.js:538-564`) has no `backStep`; no tab change adds a history step (the only history calls in `admin.js` are `replaceState` for `#rights`, `:748-749`). Picture `shots-admin/28-more-sheet-360-ar.webp` shows the sheet only | **Holds by the code.** One sentence is inexact (C12). It is the part #141 did not cover; #141 is still open on GitHub. |
| admin F4 order panel does not say where each piece is | Picture `shots-admin/16-order-panel-8-items-360-ar.webp`: only «بيتعمل» / «في الانتظار» | **Holds.** That the T-shirt was already back is not shown in the picture. |
| admin F5 Production opens on "empty" | Picture `shots-admin/02-production-all-empty-payment-last-1366-ar.webp` | **Holds, a little overstated**: the filter line at the top does show «مستني الدفع ١٠», and rows with a screenshot carry the tag «تحويل للمراجعة». |
| admin F6 unpaid orders in sales and profit | Picture `shots-admin/27-accounts-profit-1366-ar.webp`: «اتدفع الشهر ده ٤٢٬٠٨٥», «لسه ما اتدفعش ٣٢٥», sales 42,410 | **Holds, but not as written.** The text says "with nothing paid yet"; in the picture almost everything is paid. What the picture proves: the unpaid 325 is inside the 42,410. The report also misses that Management decided how the books and «الأرباح والطلبات» count (#184, 2 Dec; `docs/accounting/decisions.md`). |
| admin F8 «خالص» on a house with unpriced work | Picture `shots-admin/17-printer-account-1366-ar.webp`: «علينا ليها دلوقتي ٠ ج.م.» above five «من غير سعر» jobs. «خالص» is not in this picture (the word exists: `i18n-admin-finance.js:40`) | **Half shown.** Needs the list picture. |
| admin F12 new item: blank example, supplies chosen | Picture `shots-admin/21-warehouse-new-item-1366-ar.webp`; code `i18n-admin-warehouse-items.js:142`. The default kind is the plan's own rule (§3.2.4) | **Holds.** The fix is the example, not the default. |
| admin F20 cash-on-delivery leftover | Code `i18n.js:2084`, `admin.js:2576`, `notify.js:204, 417, 907` | **Weak.** The text says "nothing to collect on delivery" and offers nothing; the `'cod'` checks read old orders. Already noted on 2 Dec (`review-2026-12-02-0030`). |
| admin F27 menu name "spills under its dark pill" | Picture `shots-admin/17-…webp`: the name wraps to two lines inside the pill | **Not shown.** |

Summary: 21 hold (three with a caveat: shop 6 by the code rather than its picture, admin F5 a little overstated,
admin F6 not as written), 4 are weak or only partly shown (ui F5, ui F14, admin F8, admin F20), 1 is not shown
(admin F27), and shop 11 holds as a fact but not as a broken rule.

---

## 5. Already decided, already approved, or already sent: do not raise again

| What | In the reports | Where it was settled | Do |
|---|---|---|---|
| Express "within 2 working days" on every product | ux-shop Q2 | #161: owner, 2 Dec, "keep 2 business days for everything and everywhere", then "Please don't ask again"; plan N-5 (3 Dec); and again on 4 Dec (`owner-decisions.md`) | Never ask again. It was asked a third time today: the check of issues before asking (CLAUDE.md "one answer per decision") was missed. |
| Kids' book in English | ux-shop 14, Q3 | Owner, 4 Dec: an Arabic edition is planned; the card says "printed in English" meanwhile | Decided. The card line is a small change waiting for his OK to send. |
| Guest orders on a new account | ux-shop 2, Q4 | Owner, 4 Dec: yes, attach them | Decided. Waiting for his OK to send. |
| «بيتطبع مخصوص ليك» on the design page, the kids' book and the home lead | ux-shop 12 | #253 (open, filed at his request, 4 Dec) | Not again. Only the size guide's line is new (`i18n-size-guide.js:32`): it can be added to #253 with his OK. |
| «بينتج» in more customer texts | ux-shop 12 | #246: "Only the 5 from #246" (owner, 3 Dec) | Not again. |
| "We print what you approved", the check before printing, "we make it again" | ux-shop 11, Q1 | Plan §3.4 "what stays as is" (Management, 3 Dec, #240) | Not a fault to send. One question at most (§7 Q4), with this history. |
| Production rows' tags | ux-admin F16, F32, Q6 | #251 (approved and sent, 4 Dec) | Not again. |
| Two buttons on every ready-design tile | ui F5 (product page), ux-shop 26 | #3: owner approved the before / after, 28 Nov | Not a defect. |
| One main "send" on every unsent Production row | ui F5 (Production), ux-admin F7 (first half) | Plan §3.1.3 and its pictures (#240) | Not a defect. "Send several together" is a new idea, not a fault. |
| Menu names and the two «…المطابع والورش» screens | ux-admin F13, Q3 | Dashboard redesign approved 29 Nov (#67); the clock icon to tell them apart, 30 Nov (#122) | Do not ask now. |
| A job counts as sent when WhatsApp opens | ux-admin F29, Q4 | Built and reviewed as approved (`review-2026-11-30-evening/E/FINDINGS.md:30`); the report itself recommends no change | Not a question. |
| Grey tile while a design picture is drawn | ui F14 | Decision 2 of 30 Nov (#110) | Not a defect. |
| The look of «المخزن» and its own parts | ui §5, ux-admin 2.3, design-system Q4 | Approved 3 Dec | Wording and the two unstyled links only. |
| "Same design on more products" icon on phones | none (checked: not raised) | Decision 1b, 30 Nov | Fine. |
| The three redesign options of 28 Nov | ui F15, F16; ux-shop 8, 10, 25, 26, 30 touch the same ground (long pages, header, card layout) | Parked by the owner, 28 Nov | Keep as backlog notes; do not present as a redesign. |
| «اختار طريقة الدفع» above a single choice | ux-shop 29 (first part) | Shown on 2 Dec (`review-2026-12-02-0030`, point 3); not approved for sending | Mention once as "still there", not as new. |
| «مفيش تحصيل عند الاستلام» in the dashboard | ux-admin F20 | Noted 2 Dec (same review) | One line in a wording batch at most. |
| Back closes the job card, order panel, dialogs, editor sheets, size guide | ux-shop 6, ux-admin F3 build on it | #141, live at cb2ec3a | Raise only the two places it missed (M2). |
| Sales counted by order date in «الأرباح والطلبات»; in the books on the shipping day | ux-admin F6 | #184, Management 2 Dec ("match them"); `docs/accounting/decisions.md` | The question is still open (§7 Q1), but it must be asked with this decision named, not as a fresh one. |
| The WhatsApp code and the payment company | ux-shop Q6 comes close | `docs/uiux/README.md` (29 Nov): never ask | Q6 is a check for the chief of staff on the live site (view only), never a question to the owner. |
| Delivery tile «يومين» vs «يومين عمل»; «تصميم جاهز» on the order page; booklet editor on phones | ux-shop 20, 15, 9 | Handoff §6 C4, C6, C7: asked before, not answered | One reminder each (§7 Q7), not new questions. |
| Contrast of the hint colour; 44 px in the cart; header chips with no hint at 360 | ui F1, F3; ux-shop 22 | In the 28 Nov whole-site review the owner saw (`audit/visual.md:47, 167`; `audit/discover.md:174`); no issue found for them | May be raised, as "still true since 28 Nov". |

Nothing in the reports offers cash on delivery, an in-house press, stock jobs, or a printer called a supplier
(`ux-shop.md` "checked and clean"; `ux-admin.md` §6). One suggested wording to re-check: §8, A9.

---

## 6. The merged top 15

Effort is for the main chat's build. "Restores" = puts back an approved look or applies a standing owner rule;
the main chat can do it without a picture. "Changes" = a new look or behaviour: picture first, then the owner's
yes. Nothing goes to the main chat without the owner's OK to send it (CLAUDE.md, 28 Nov).

| # | Item (source) | Severity | Effort | Restores or changes | Next step, by whom | Picture |
|---|---|---|---|---|---|---|
| 1 | **The editor dead-ends when the products list can't load**: bare frame, raw "Failed to fetch" on the Arabic page, no retry (ux-shop 1) | High | Small | Restores (every other page has «مفيش اتصال … جرّب تاني»; the editor's own `msg.network` exists) | Chief of staff: owner's OK to send; then the main chat | `shots-shop/22-load-failures-360-ar.webp` |
| 2 | **A guest who orders and then signs up sees "No orders yet"** (ux-shop 2) | High | Medium | Changes a behaviour: **decided by the owner on 4 Dec** (attach them) | UX designer: the states and wording (what the list shows before and after attaching); chief of staff: OK to send | `shots-shop/16-account-after-signup-360-ar.webp` |
| 3 | **The dashboard tells the team that we print**: «قائمة الطباعة», «طابور الطباعة», «تنفيذ», "never stops printing", «مين يطبع كل منتج», notes written for our own operator (ux-admin F1, F23, F24, F25) | High (owner rule: no printing in house) | Small | Restores for the role texts, the misprint reason and the process notes (plan §3.5, §3.2.5, §3.1.8, approved and not built). The «قائمة الطباعة» family is new wording: the owner sees the word table first (§7 Q5) | UX designer: split §7's table into "in the plan" and "new"; chief of staff: the words to the owner | `shots-admin/05-payment-recorded-1366-ar.webp` |
| 4 | **Warehouse and team wording against the owner's rules**: «الورش» alone where printers are meant too; plain «خامة / خامات»; the new-item example is a blank while "production supplies" is chosen; «موردين (خامات سادة ومستلزمات)» (ux-admin F2, F12, F18, F19, F31) | High (two owner rules) | Small | Restores (rules of 30 Nov and 3 Dec). The warehouse's look does not change | Chief of staff: owner's OK to send; main chat with the Warehouse chat | `shots-admin/23-warehouse-workshops-tab-1366-ar.webp` |
| 5 | **Shop fields and controls under 44 px on phones**: checkout and sign-in fields 40 / 37 px with 14 px text; cart actions 33 / 30 px; chips 37 / 34; language button 58 × 28 (ui F2, F3, F19; ux-shop 7) | High | Small to medium | Restores (the owner's 44 px rule; the dashboard and #3 already follow it). Buttons get a little taller, nothing moves | Design-system specialist: the one rule to propose (minimum height, 16 px fields on phones); then the chief of staff | `shots-ui/cart.m360.ar.webp` |
| 6 | **Grey hint text fails contrast across the shop** (3.81 / 3.55:1 at 11 to 16 px), with `--ok`, `--warn` and the "paid" pill just under the line (ui F1, F12) | High | Small | **Changes a look** (one colour, 127 places) | Design-system specialist: the value; UI designer: before / after of the product page and the cart; then the owner | `shots-ui/product.m360.ar.webp` |
| 7 | **Phone Back**: leaves the dashboard from «المزيد»; does not close the shop's header search (ux-admin F3 first part; ux-shop 6) | High in the dashboard, medium in the shop | Small | Restores (#141's rule, two places missed) | Chief of staff: OK to send (can go on #141, still open) | `shots-admin/28-more-sheet-360-ar.webp` |
| 8 | **Back between dashboard screens exits instead of going to the screen before** (ux-admin F3 second part) | Medium | Medium | Changes a behaviour | UX designer: the rule in words (which moves add a step); then the owner | same |
| 9 | **The order panel does not say where each piece is** (house, agreed day, back and waiting for the check) (ux-admin F4) | Medium | Medium | Changes a look | UX designer, then UI designer: a picture; then the owner | `shots-admin/16-order-panel-8-items-360-ar.webp` |
| 10 | **Sales and profit include orders not paid yet** (ux-admin F6) | Medium | Medium | Changes his numbers: **owner's decision, open** (§7 Q1) | Chief of staff: ask, naming #184 | `shots-admin/27-accounts-profit-1366-ar.webp` |
| 11 | **«الإنتاج» opens on «قائمة الشغل فاضية» while payments wait at the bottom; «المراجعة» does not say which orders are paid** (ux-admin F5, F9) | Medium | Small to medium | Changes a look and an order of things; F9 needs his answer (§7 Q2) | UX designer after the answer; UI designer: a picture | `shots-admin/02-production-all-empty-payment-last-1366-ar.webp` |
| 12 | **Lists that stay empty or stuck when loading fails**: the shop's home and designs page; the dashboard's «كل الطلبات» (empty page) and «المخزن» («بيحمّل…» for ever) (ux-shop 4; ux-admin F11) | Medium | Medium | Changes (new states) | UX designer: one pattern (message + «جرّب تاني»); UI designer: a picture | `shots-admin/29-offline-orders-360-ar.webp` |
| 13 | **Checkout asks for the ticks before the empty fields**: two round trips (ux-shop 3) | Medium | Small | Changes a behaviour (the order of the checks) | UX designer: one line of rule; chief of staff: describe it to the owner in words | `shots-shop/10-checkout-ticks-first-360-ar.webp` |
| 14 | **The focus ring on fields cannot be seen** (1.50 and 1.36:1) (ui F4) | Medium | Small | Restores (accessibility; keyboard users only; `design-system.md` §4 rule 12 and `admin-shell.css:29` already have the right ring) | Design-system specialist: the one rule; chief of staff | `shots-ui/focus-search.desk.ar.webp` |
| 15 | **Three small faults on approved dashboard screens**: two unstyled grey buttons in «المخزن»; English «Today» cards 9 px past the margin on phones; «كل الطلبات» columns too narrow at 1366 (ui F8, F7, F9) | Medium | Small | Restores | Chief of staff: OK to send | `shots-ui/wh-link.desk.ar.webp` |

**Next after these** (not in the 15): sign-in errors at the field (ux-shop 5); a house with unpriced work reads
«خالص» (ux-admin F8, after a better picture); the storekeeper's nearly empty «اليوم» (F10); pricing a house's
work one product at a time (F15); the "payment not set up" message at the end of checkout (ux-shop 13); the two
near-identical send buttons (F7, second half); chips and tabs drawn several ways (ui F6); very small text (ui F10).

**Owner rules, checked for all 15:** none offers cash on delivery, an in-house press or work without an order;
items 3 and 4 enforce the wording rules; every "changes" item waits for a picture or his word.

---

## 7. Questions for the owner, merged (each asked once, with a recommendation)

Removed because already answered: express 2 days (#161, 4 Dec); the kids' book; guest orders. Removed because
not his to answer or already approved: menu names (F13), "when is a job sent" (F29), accent buttons (ui Q1), the
live payment details (ux-shop Q6, a check for the chief of staff), second passes (ui Q5, ux-shop Q5), Arabic
font weights and the warehouse parts (design-system Q2, Q4: the recommendation is "no change").

| # | Question | From | Recommendation |
|---|---|---|---|
| Q1 | Should «الإحصائيات», «الحسابات» and Finance's «اليوم» count an order in sales and profit before it is paid? (He decided on 2 Dec, #184, that the books count the sale on the shipping day and «الأرباح والطلبات» by order date.) | ux-admin F6, Q1 | Count from the payment, as «التسويق» does; unpaid orders only under «لسه ما اتدفعش». |
| Q2 | Is a design still reviewed before its order is paid? | ux-admin F9, Q2 | Yes, but mark unpaid cards and list paid ones first. |
| Q3 | Dark mode, one answer for the shop and the dashboard on phones (the site has none; QA's brief says many of the team use dark mode) | ui Q4; ux-admin F28, Q5; design-system Q1 | Light only for now; take dark mode out of the review checklist until he wants it. It is a large job. |
| Q4 | Customer texts that say "we print" («قبل ما نطبع», «هنطبعه أول ما توافق», «نطبعهالك تاني», eleven in all): the approved plan keeps them (§3.4), and on 4 Dec he asked for «بيتطبع مخصوص ليك» to go (#253). Do these stay? | ux-shop 11, Q1 | Low priority. If asked: the neutral form already on the home page («قبل ما يتطبع»). Until then they stay, and nothing is sent. |
| Q5 | The team's words after a payment and an approval, in place of «قائمة الطباعة» / «طابور الطباعة» | ux-admin F1, §7 | «مستني يتبعت» / "waiting to be sent", the name he already approved for the Production group. Show him the table; he chooses production words himself (as with «بينتج»). |
| Q6 | A darker grey for hint text (after he sees the before / after) | ui F1, Q2 | Yes: it restores readability and adds nothing new. |
| Q7 | Still waiting from before (handoff §6 C4, C6, C7): the home tile «توصيل خلال يومين» → «يومين عمل»; «تصميم جاهز» on the order page for ready designs; the booklet editor's phone layout | ux-shop 20, 15, 9 | Yes to the first two (small wording; the first matches his #161 answer); the third needs a picture. |
| Q8 | His OK to send the "restores" items (1, 3 in part, 4, 5, 7, 14, 15) and the two things he decided today (2, the kids' book card line) to the main chat | CLAUDE.md, 28 Nov | One batch, on existing issues where they exist (#141, #253). |

---

## 8. Issues in the reports themselves (who fixes what)

Severity is for the report's reliability, not for the site.

### `ui.md` / `measurements.md` → **uiux-ui-designer**

| # | Where | Problem and what it should be | Severity |
|---|---|---|---|
| U1 | F5, §4 item 9, Q1 | Presents an approved look as a broken rule. Product-page tiles: #3 (owner, 28 Nov). Production rows: plan §3.1.3. Reword as an observation, or drop; answer Q1 with those two sources | High |
| U2 | §4, last paragraph | Says items 1 to 7 and 10 "restore"; F1's own row and Q2 ask for a picture. F1 is a change of look | Medium |
| U3 | §5 "Status tags … pass contrast (6.6 to 8.8:1)" | Contradicts F12 (the "paid" pill, 3.89:1). Say `.na-tag` passes, `.pill.pay-paid` does not | Medium |
| U4 | §5 "The editor on phones … all 44 px or more"; §1 Editor "Good on phones" | Contradicts F3 (sliders 16 px) and ux-shop §6 (guarantee link 18 px high). Say "tools and buttons" | Low |
| U5 | §1 «الحسابات» "14 square tabs in three rows" | 12 tabs (`27-accounts-profit-1366-ar.webp`; ux-admin §1). Correct the count | Low |
| U6 | F1, F3 | Not marked as known since 28 Nov (`review-2026-11-28/audit/visual.md:47, 112, 167`). Add "still true since 28 Nov" so the owner is not told it is new | Medium |
| U7 | F14 | The grey tile is the pattern approved on 30 Nov (#110). Keep only "buttons are live under an empty tile", or drop | Low |
| U8 | "How it was done" / shots | Pictures are at mixed scales (360, 720 and 2732 px wide) with nothing in the names; and the biggest case of the checklist (booklet × 100, calendar, names list) and the dialogs were not covered. Say the scale; put the uncovered parts into the next pass as a named task, not "the next review" | Low |

### `ux-shop.md` → **uiux-ux-designer**

| # | Where | Problem and what it should be | Severity |
|---|---|---|---|
| S1 | Finding 11, the wording table's first row, Q1, top 10 item 8 | Calls eleven texts a broken owner rule and recommends changing them with "no owner question needed". The approved plan keeps them (§3.4) and #246 limits «بينتج» to five texts. Downgrade to a question (§7 Q4) and take it out of the top 10 | High |
| S2 | Finding 12 | Two of its three texts are #253 (open). Cite it; keep only the size guide's line as new | High |
| S3 | Q2 | Decided on #161 (2 Dec, "please don't ask again") and in plan N-5 before it was asked. Mark as decided; note the miss | High |
| S4 | Q3, Q4, finding 2, finding 14 | Mark as decided by the owner on 4 Dec (`owner-decisions.md`) | Medium |
| S5 | §1 A "see finding 12"; §1 D "Booklet … (finding 11)" | Wrong numbers: the proof tile is finding 11; the booklet is finding 9 | Low |
| S6 | Finding 6 | The picture cannot show Back. Add the code evidence (`site-search.js` never calls `POD.backStep`) and name #141 | Low |
| S7 | Finding 7 | Duplicates ui F2 / F3. Point to `measurements.md` §1 and keep only what is extra (the guarantee link, the quantity box) | Low |
| S8 | Findings 3, 22, 26, 29 | Not marked against earlier work: 3 is close to `audit/buy.md:151` (28 Nov); 22 is `audit/discover.md:174`; 26 goes against the approved #3; 29's first part was shown on 2 Dec (not sent) | Medium |
| S9 | Q6 | Make clear it is a view-only check by the chief of staff, never a question to the owner (the payment-company rule of 29 Nov) | Low |

### `ux-admin.md` → **uiux-ux-designer**

| # | Where | Problem and what it should be | Severity |
|---|---|---|---|
| A1 | F6 | The text says "with nothing paid yet"; the cited picture shows 42,085 paid and 325 unpaid. State what the picture shows, or add the earlier picture. Name #184 and the accounting decisions, so the question is asked on top of them | High |
| A2 | F8 | «خالص» is not in `17-printer-account-1366-ar.webp`. Add the list picture or quote the screen it was read on | Medium |
| A3 | F27 | The picture shows the name wrapped inside the pill, not spilling under it. Correct or drop (compare #116) | Low |
| A4 | F3 | "The only `pushState` in the dashboard is the product editor" is inexact (`admin.js:2069` → `common.js:1560-1564`). Name #141 as the issue this extends, and split the finding in two: the sheet (small, restores) and screen history (medium, a change) | Medium |
| A5 | Q5, F28 | "The checklist's line can then say shop only": the shop has no dark mode either. Add that QA's brief says many of the team use dark mode (`docs/handoff/qa-security.md:86`) | Medium |
| A6 | F5 | Say that the top filter line shows «مستني الدفع ١٠» and that rows with a screenshot carry «تحويل للمراجعة»; the finding stands without the overstatement | Low |
| A7 | F13, Q3; F29, Q4 | Both question what the owner approved (#67, #122; the send flow). Move to "noted, not raised" | Medium |
| A8 | F1 and §7 | Say per line which changes are already in the approved plan (§3.5, §3.2.5, §3.1.8) and which are new words for the owner | Medium |
| A9 | §7, `src/roles.js:328` | «خامات منتج» → «خامات منتج السادة» / "A product's blanks": the English label is "A product's recipe", and a recipe can hold supplies and packaging too. Check what the route saves before suggesting a word, or the suggestion itself mixes the kinds | Medium |
| A10 | F20 | Known since 2 Dec; the `'cod'` checks may be there for old orders. Mark "still true, wording only" | Low |

### `design-system.md` and the reference files → **uiux-design-system**

| # | Where | Problem and what it should be | Severity |
|---|---|---|---|
| D1 | §1.5, §2.1 row 4, §2.3 rows 62 and 71 | Take in the measured values (`measurements.md` §6): `.btn` 40.3 / 37 px; `.btn-icon` 48 × 44 where used on phones; `.na-row` 12 × 12; bottom bar 61 px | Medium |
| D2 | §4 rule 2 | "One `.btn-primary` per screen" does not match approved lists that give each row or card its main action (#3, plan §3.1.3). Reword (one per screen, card or row), or mark it "proposed" | High |
| D3 | §4 rule 4, §5 rows 20 and 27 | Propose, marked "proposed (2026-12-04-site-study)": one minimum height for `.btn`, `.btn-sm`, `.chip` and fields on phones in the shop, and 16 px field text on phones (top 15, item 5) | Medium |
| D4 | §1.1 | Propose values for `--ink-3` (4.5:1 on `#f3f4f7`, the palest page), `--ok` and `--warn` (top 15, item 6); the 28 Nov specimen used `#646b7a` | Medium |
| D5 | `review-checklist.md`, `standards.md` (through the chief of staff) | Dark mode is asked for and does not exist (C1). Change only after the owner's answer to Q3 | Low |
| D6 | `writing-guide.md`, `brief.md` (owned by the UX designer; listed here because it is a reference file) | "Never that we print … it ourselves" goes further than the approved plan §3.4 (C9). **uiux-ux-designer** corrects it after Q4 | Medium |

---

## 9. What I did not check

- No pixel measurement was repeated in a browser; sizes are confirmed by the CSS and the pictures only.
- 21 of the 122 pictures were opened; 27 of the 83 findings were spot-checked.
- GitHub: titles of all issues and seven issues in full; older closed issues were matched by title only, so an
  older duplicate under a different title is possible.
- The live site was not opened.
