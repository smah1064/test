# Lens: "more organized" (where things live)

Task 2026-12-04-admin-panel. UX designer, 4 Dec 2026, about 15:40 to 16:30 Cairo.

**What this is.** One reading of the study, through the owner's third word: "organized" means "things sit where people
look for them; one thing has one name and one place; the menu and the screens follow the order of the work and the
roles" (`brief.md`, yardsticks). Nothing here is new: every number is a finding's, quoted with its id, or a line of the
three checked flows. Where a cross-check corrected a finding, the corrected number is used and the finding is marked
"(cc)". Read: `brief.md`, `study/decisions-digest.md`, `study/findings-all.md` (all 313), `study/ia.md` (whole),
`verify/process-order.md` §B, `verify/process-stock-money.md` §1B and §2B. No server, no pictures.

**Words.** M = Management, F = Finance, O = Operations, C = Catalogue, S = storekeeper, Mk = Marketing. "Screens down"
= phone screens of 780 px at 360 px wide. "Another group" = another heading of the side menu.

---

## 1. Each role: what is on the menu, the bar and «اليوم», and what is not where the work is

Menus and bars as walked in `ia.md` §1 (24 screens in 6 groups for Management; «المزيد» holds 22 entries, 1,347 px in
a 640 px sheet). «اليوم» card counts are each role's full set (VS-02 (cc): the test data holds every state).

| Role | Menu · bar · «اليوم» today | Daily work NOT there (or not where it lands) | There, but never needed by this role | Lives in two or three places | Set once, sitting among daily things | Under the wrong heading | One job across several tabs or screens |
|---|---|---|---|---|---|---|---|
| **Management** | 24 screens, 6 groups. Bar «اليوم · الإنتاج · المراجعة · الطلبات · المزيد». «اليوم»: 18 cards over 3.6 screens (IA-12, DF-13) | His inbox «الموافقات» is the first entry of the LAST group, below the fold at 1366 and below the first screen of «المزيد» (IA-07); inside it the team's requests start 2.9 screens down (BO-01 (cc)), the returned piece 2.4 screens down (WH-04 (cc)); the books' «مستني منك» (box spends to review, monthly expenses) reaches no card (BK-03 (cc)) | Operations' queues among his decisions on «اليوم» (DF-13); 3 low-stock cards he cannot act on that day (DF-13) | «الموافقات» count: card, badge and chip differ (BO-04, IA-03 (cc)); a printer or workshop over three screens (IA-08); balances in four places (IA-09); selling prices in two editors (BO-16); the approval limit set from three screens (BK-13) | «الافتتاح الخاص», «النسخ الاحتياطي», «سجل النشاط» as menu entries beside «الموافقات» (BO-26); «إعداد الدفاتر» mixes once-only, monthly and rare in 6.4 screens (BK-18); «إشعارات الطلبات» under 33 orders at y 10,423 (OR-23) | «الموافقات» and «طلبات الحقوق» under «الإدارة والإعدادات» (IA-07, IA-29); «المخزن» under «أدوات الإنتاج» (IA-11); «الإحصائيات» in the daily «الطلبات» group (IA-21) | Month end over 2 screens and 4 tabs, no list (BK-20); a returned piece: card → «الموافقات» top, also 4 screens down «المخزن» home (WH-04 (cc)) |
| **Operations** | 14 screens. Bar «اليوم · الإنتاج · المراجعة · الطلبات · المزيد». «اليوم»: 13 cards | «عند المطابع والورش», used all day, only in «المزيد» (DO-17); his own requests waiting have no card (DO-14); nothing lists shipped-not-delivered (DO-19); the check button 7.0 screens below where its card lands (IA-02 (cc), DO-07) | 3 low-stock cards he cannot buy or receive (DO-15); the film's send button that refuses him (PR-06 (cc), DO-02); the shortcut «ابعت شغل لمطبعة أو ورشة» lands on the list of houses where nothing is sent (IA-06 (cc)); «الإحصائيات» for one thing (lateness) 2 screens down (MO-12) | A job's steps in «الإنتاج» AND on the board, two rules, two words (DO-08, PR-10); DTF pieces in «مستني يتبعت» AND in «فيلم DTF» (PR-06) | «المطابع والورش» (rarely changed) among the daily tools (IA-08) | «طلبات الحقوق» (his work) among backups (IA-29); «فيلم DTF» under «أدوات الإنتاج», away from «الإنتاج» | Approve in «المراجعة» → find the row again in «الإنتاج» (DO-20); a problem's «افتح الطلب» → «كل الطلبات», problem 3 taps away (OR-14); search during a send loses the send (DO-11) |
| **Finance** | 13 screens. Bar «اليوم · الطلبات · الحسابات · الخزنة والبنوك · المزيد». «اليوم»: 10 cards | Transfers to check land in a list of 7 mixed with unpaid and cancelled (IA-04 (cc), DF-03); no card for money owed back (OR-05 (cc), IA-15, DF-07); no card for cheques due or late (BK-03 (cc), DF-06); bills and payments, weekly, through «المزيد» (MO-27); «الشيكات» behind the books' «المزيد» (BK-11) | Production counts in her «الأرقام» (VS-18, DF-23, IA-22); the board and its red badge, no action (IA-30); «المزيد» with three one-entry groups (IA-28) | Balances in four places, totals differ (IA-09, BK-05); movements listed twice (BK-06); partner money in two places (BK-14); month's result two names, two figures (BK-16, DF-21); sales and profit in «الإحصائيات» and «الأرباح والطلبات» on different bases (MO-11) | Delivery prices, transfer details, hold hours as a daily tab of «الحسابات» row 1 (MO-13); the courier cost in the prices toolbar (MO-25) | A house's details editable only on «المطابع والورش», which she cannot open (MO-08) | Refund: «الأرباح والطلبات» shows «لازم يرجع», the button is in «كل الطلبات» (IA-15); an expense: three screens in three groups (2B line 5) |
| **Catalogue** | 5 screens. Bar «اليوم · المنتجات · التصميمات · المزيد» | A price proposal has no place: "talk to Management" (BO-07); a refused change's reason 3 taps away (DO-26); rights requests about designs never reach him (BO-10) | «٥٧ تصميمات موقوفة» as daily "needs you" (BO-24) | — | — | «طلباتي للموافقة» and «سجل النشاط» under «الإدارة والإعدادات» (IA-27); room on the bar unused (DO-27) | Adding a ready design: shop editor → share → copy → back → paste (BO-20, DO-24) |
| **Storekeeper** | 4 screens. Bar «اليوم · المخزن · المزيد». «اليوم»: no cards | All of it: «اليوم» has no set for the role (IA-05 (cc), DF-04, WH-07); the slip waiting for «سلّم» is the 4th to-do, 1,149 px down «المخزن › الرئيسية», and its tab has no count (IA-05 (cc), WH-02 (cc)); nothing tells him a job came back (WH-03 (cc)); his count differences' answer never comes back (DF-08); search finds nothing for him (DF-09, IA-16) | A tab text sending him to «الإنتاج», which he cannot open (IA-18) | Hand-over shown three ways that disagree (WH-02 (cc), DO-16); "running low" in three numbers (WH-11, IA-01 (cc)) | 10 tabs, 3 visible at 360; his daily «المطابع والورش» (6th) and «جرد» (7th) off screen; «التحويلات» for a one-place keeper (WH-06) | «المخزن» under «أدوات الإنتاج», the only entry of that group for him (IA-11) | Supplies form 3 screens down «صرف» under the old order cards (WH-09); waste at the bottom of «جرد» (WH-18); the return count 1.5 screens under the slip (WH-10) |
| **Marketing** | 5 screens. Bar «اليوم · التسويق · الكوبونات · المزيد». «اليوم»: no cards | Occasions, abandoned carts, coupons ending: known inside «التسويق», on no card (IA-14, DF-14, BO-11) | «الأدوات» tab with no control for her (BO-11); a programmer's e-mail notice (BO-28) | — | — | «التسويق» is her role, group and screen (IA-10) | — |

---

## 2. «ia.md» tested against the other ten reports

### 2.1 Findings of the other reports that are really "it is in the wrong place" or "it exists twice"

- **Wrong place (move):** BK-03, DF-06, DF-11, DO-15, DO-17, BO-10, BO-17, MO-08, MO-27, OR-23, PR-15, WH-09, WH-18,
  BO-26, BK-11, BO-15, BO-24, VS-18, DF-23, DF-25, DO-27. Twenty-one, from seven reports; eight of them are «اليوم»
  or bar contents (the role's home), the rest are a part sitting on a page or under a heading where its user does not look.
- **Exists twice (merge / standardize of the same thing):** BK-05, BK-06, BK-13, BK-14, BK-16, BO-04, BO-09, BO-16,
  DF-12, DF-21, DO-06, DO-08, MO-11, OR-13, OR-16, PR-07, PR-09, PR-10, WH-02, DO-16, WH-11, WH-23, DF-01, WH-01.
  Twenty-four. The largest cluster is money (seven BK and MO findings), then a job's steps (DO-08, PR-09, PR-10), then
  stock (DF-01, WH-01, WH-02, DO-16, WH-11).
- **Landing in the wrong place (a way in that does not lead to the work):** DF-03, DO-05, DO-07, BK-09, MO-06, DO-20,
  OR-14, DF-10, DO-11. These confirm IA-02 from four other reports.

### 2.2 Claims of «ia.md» that the walkers or the cross-checks contradict

1. **IA-02 "nine cards"**: eight (cross-check). The check button is 7.0 screens down, not 7.1. «مستني يتبعت» is harmless
   (its group is first). The finding stands, smaller.
2. **IA-02 lists «طلبات مستنية قطعة» among the cards that open «الإنتاج» on «الكل».** PR-04's cross-check says the
   chip and the «اليوم» card of that name open the order's card with all its pieces. IA-02's own cross-check did not
   test that card. PR-04's cross-check is the only test of it; it supports "it lands".
3. **IA-04 "Finance cannot see which order has a screenshot"**: wrong (cross-check). Every row has a payment pill
   («تحويل للمراجعة») in view at 360. What is missing is only a filter for transfers to check.
4. **IA-05 "the slip is signalled nowhere he looks first"**: corrected. It is on «المخزن › الرئيسية» › «مطلوب النهارده»,
   4th line, 1,149 px down (three taps). WH-02's cross-check also found the to-do with «سلّم». The finding holds for
   «اليوم» and the bar only.
5. **IA-01 "four counts of running low"**: three (cross-check). A third way into the hidden «المخزون» exists, from
   «المخزن › الرئيسية», and the recipes live only there: the hidden screen is used more than IA-01 says.
6. **IA-03, the money pair** («١١١٬٧٦١» against «١١١٬٩٧٦»): wrong as a contradiction (cross-check): two labels, two
   totals, the 215 sub-box named on screen. IA-09 (not cross-checked) rests on the same pair; it stands as "four places
   say where the money is", not as "the totals disagree".
7. **IA-06 high**: low after the cross-check (the first card already opens the send buttons).
8. **§5 point 5, "one search … opens the order in place"** (to keep): DF-10 and DO-11 (walkers, medium, not
   cross-checked) say a search result moves you to «كل الطلبات» and leaves you there; OR-14 says the same of a problem's
   «افتح الطلب». IA walked Management and Finance from «اليوم»; DF-10 came from «الموافقات», DO-11 from an open send
   panel. Not settled: neither side was cross-checked. Both may be true (in place over «اليوم»; a screen change elsewhere).
9. **§5 point 2, "the badges are the same in the menu, the bar and «المزيد»"**: true of the three badges, but the
   cross-check of IA-03 saw Management's approvals badge go from 6 to 7 once the page was opened (the page holds 7), and
   BO-04 saw 9 against a chip of 7. The badge agrees with itself, not with the page it opens.
10. **IA-08 puts a house's prices in «أدوات الإنتاج»** ("what it makes and its prices"). PR-15 and MO-08 (two walkers,
    not cross-checked, in agreement) say «المطابع والورش» shows no price; the price list and credit days are on the
    house's account under «الفلوس». The split is still three screens in two groups, but the prices sit with the money.
11. **IA's "the menu is not deep"** is supported by every walker: no finding asks for fewer menu levels; the long
    distances are inside pages (DO-03 (cc): 4,682 px of scroll per send at 360; PR-04 (cc): gathering 7.3 screens down).

---

## 3. The three checked flows, line by line: where each line is done today, and how far from the line before

"Distance" uses four steps: **same** (same screen or panel), **tab** (another tab or group of the same screen, or
screens of scroll), **group** (another menu group), **role** (another person's screen). The two flows checked by
`verify/` are quoted, not redrawn.

### 3.1 The order (`verify/process-order.md` §B, 16 lines)

| # | Who | Where it is done today | Distance from the line before | What makes it far (finding) |
|---|---|---|---|---|
| 1 | Customer | Site. Appears in «كل الطلبات» and in «الإنتاج» › «مستني الدفع» (the last of five groups) | — | «مستني الدفع» is last (decision 3, 29 Nov) against his 4 Dec yes to "first" (digest §7.1, open) |
| 2 | Customer | «اليوم» card «تحويلات مستنية مراجعة» (F, M) | group + role | The card is Management's 13th of 18 (IA-12) |
| 3 | Finance | Card → «كل الطلبات» (all 7, unpaid and cancelled mixed) → «افتح الطلب» → payment box. Over 5%: «الموافقات» | group (from «اليوم») · then role + group for the 5% case | IA-04 (cc), DF-03: no transfer filter; OR-21: the 800-on-675 approval on the 4th screen of «الموافقات» (y 3,258) |
| 4 | Operations | «المراجعة» › «مستنية مراجعتك» | role | J02: 3 taps, fine |
| 5 | Customer | Back to «المراجعة» | same | An approval tells nobody (§B line 5) |
| 6 | Operations | «الإنتاج» › «مستني يتبعت» › job card › send form | tab (another screen, same group) | DO-20: approval ends on a toast, the row must be found; DO-03 (cc): form 977 px down, every choice throws the card to its top, 4,682 px per send; DO-04: the foot button folds the form |
| 7 | Storekeeper | «المخزن» › «الرئيسية» › «مطلوب النهارده» (4th line, 1,149 px) or tab «المطابع والورش» (6th of 10) | role + group | IA-05 (cc): nothing on «اليوم»; WH-02 (cc): the tab has no count, the waiting slip is listed as done; WH-06 |
| 8 | Operations (today Management only) | «فيلم DTF» (group «أدوات الإنتاج»), send 3.4 screens down | group | PR-06 (cc): refused for Operations; the same pieces also in «مستني يتبعت» with «إرسال» |
| 9 | Operations | «عند المطابع والورش» (in «المزيد» on his phone) | tab (same group; «المزيد» on a phone) | DO-17; DO-05 (cc): cards open on the last chip or «الكل», the sample 2,735 px down |
| 10 | Operations, then storekeeper, then Management | «استلمناها» in «الإنتاج» (2.9 screens down) or on the board (4 taps); the count in «المخزن» › «المطابع والورش»; the gap in «الموافقات» | tab, then role + group, then role + group | DO-08: two rules for «استلمناها»; WH-03 (cc): nothing tells the storekeeper; WH-10: the count 1.5 screens under the slip |
| 11 | Operations | «الإنتاج» › «رجعت ومستنية الفحص» | tab (from the board) or 7.0 screens of scroll (from the card) | IA-02 (cc), DO-07: the group starts at 5,214 px |
| 12 | Operations | «الإنتاج» › «تجميع وشحن الطلبات» | same screen, 7.3 screens down | PR-04 (cc): one order's pieces in four groups |
| 13 | Operations | «قائمة التعبئة», then the order panel «سجّل إنه اتشحن» | same (panel in place) | PR-02: refused from a stale copy until reload |
| 14 | Operations | Bar «الطلبات» → chip «اتشحنت» → order → «سجّل إنه اتسلّم» | tab (another screen) | DO-19: no card; J07: 4 taps |
| 15 | Customer, Operations; Finance or Management | «مشاكل العملاء»; refund in the order panel (Finance) | tab; role for the money | OR-14: «افتح الطلب» leaves the problem; OR-05 (cc): no card for money owed back |
| 16 | Whoever receives, then Management | «المخزن» › «استلام» › «مرتجع من عميل»; card «مرتجعات مستنية قرارك» → «الموافقات» | group, then role + group | WH-04 (cc): the card lands at the top, the piece 2.4 screens down; also 4 screens down «المخزن» home |

**Count:** 16 lines; 7 lines change role (2, 3, 4, 7, 10, 15, 16), 6 change menu group (2, 3, 7, 8, 10, 16), and 6
have their control more than 2 screens below where the way in lands (6, 8, 10, 11, 12, 16). The work crosses three of
the six menu groups («الطلبات», «أدوات الإنتاج», «الإدارة والإعدادات») plus «اليوم», in an order the menu does not
follow (IA-13).

### 3.2 Stock (`verify/process-stock-money.md` §1B, 12 lines)

| # | Who | Where today | Distance | What makes it far |
|---|---|---|---|---|
| 1 | Finance | Supplier: «الموردين والمطابع والورش» («الفلوس»); item: «المخزن» › «الأصناف» › «صنف جديد» («أدوات الإنتاج») | — (one line, two groups) | — |
| 2 | Storekeeper, Management | «المخزن» › «جرد» (7th tab, off screen at 360); «الموافقات» | tab, then role + group | WH-06 |
| 3 | Dashboard | «المخزن» › «قائمة الشراء» (8th tab); the job says «مستني الخامة السادة» | tab | WH-08: the home's «قرب يخلص» list repeats «قائمة الشراء»; WH-23: «التحويلات» opens with it again |
| 4 | Not decided | «قائمة الشراء» → «ابعت القايمة واتساب» | same | — |
| 5 | Finance | «الموردين والمطابع والورش» › «فاتورة شراء» (through «المزيد» on her phone) | group + role | MO-27, J15: 3 taps |
| 6 | Storekeeper | «المخزن» › «استلام» | group + role | J22: 2.4 screens down |
| 7 | Finance | «المخزن» › «استلام» › «مطابقة الفاتورة على الاستلام» | same screen, other role | Finance works inside the storekeeper's tab; VS-03 (cc): «استلام» scrolls sideways at 360 for M and F only |
| 8 | Operations | «الإنتاج» › send panel › «الخامة السادة اللي رايحة معاها» | group + role | DF-01 (cc), WH-01: the old «صرف» still issues the same blank, no slip |
| 9 | Storekeeper | «المخزن» › «الرئيسية» › «مطلوب النهارده», or tab «المطابع والورش» › «سلّم» | group + role | IA-05 (cc), WH-02 (cc), DO-16 |
| 10 | Storekeeper | «المخزن» › «صرف» › «صرف مستلزمات إنتاج وتغليف» | tab | WH-09: 3 screens down, under the old order cards; 9 taps |
| 11 | Storekeeper, Management | «المخزن» › «المطابع والورش» › the slip › «استلام من مطبعة أو ورشة»; «الموافقات» | tab, then role + group | WH-03 (cc), WH-10 |
| 12 | Storekeeper, Management | «جرد»; waste at the bottom of «جرد» (y 1,642); «استلام» › «مرتجع من عميل»; «الموافقات»; «اليوم» card | tab, then role + group | WH-18; WH-04 (cc) |

**Count:** 12 lines, the storekeeper's lines (2, 6, 9, 10, 11, 12) all in one screen but in five of its ten tabs; the
others jump to «الفلوس» (1, 5), «الطلبات» (8) and «الإدارة والإعدادات» (2, 11, 12). His «اليوم» leads to none of them.

### 3.3 Money (`verify/process-stock-money.md` §2B, 12 lines)

| # | Who | Where today | Distance | What makes it far |
|---|---|---|---|---|
| 1 | Management | «الحسابات» › «الإعدادات», «الأسعار والتكاليف» (row 1, among the daily parts); the limit on «الخزنة والبنوك» | — (two screens) | MO-13; BK-13: the limit is set from three screens |
| 2 | Finance | «اليوم» → «كل الطلبات» → order | group | IA-04 (cc), DF-03 |
| 3 | Dashboard | «الحسابات» › «الأرباح والطلبات»; «اليوم» «الأرقام» | group | MO-11: the same sales in «الإحصائيات» on another base |
| 4 | Finance | «الموردين والمطابع والورش» (in «المزيد») and «الخزنة والبنوك» (on the bar) | tab (two screens, same group) | MO-27 |
| 5 | Finance, Management | «الحسابات» › «المصروفات» (form 838 px down, J14); «الموافقات» (team part 2.9 screens down); the answer in «طلباتي للموافقة» | tab, then role + group, then group | BO-01 (cc); BO-08: the asker is never told |
| 6 | Operations; Finance | «الإنتاج» send; «اليوم» «شغل من غير سعر» | group + role | — |
| 7 | Finance | «الموردين والمطابع والورش» › the account › «سجّل فاتورتهم» | group | MO-08: the house's details editable only on «المطابع والورش» (another group, closed to her); MO-07: the period starts last month |
| 8 | Storekeeper, Management | «المخزن» › «المطابع والورش»; «الموافقات» | role + group, twice | WH-03 (cc) |
| 9 | Finance | «الموردين والمطابع والورش» › «ادفع» | same | — |
| 10 | Finance, Management | «كل الطلبات» › order › «سجّل استرجاع فلوس»; «الموافقات» | group (from «الفلوس» to «الطلبات»), then role + group | OR-05 (cc), IA-15: the only sign is inside «الأرباح والطلبات» |
| 11 | Finance; Management | «الحسابات» row 2 (three tabs and «المزيد» on a phone); «الخزنة والبنوك» › «إيداع / سحب» | tab | BK-11: «الشيكات» behind «المزيد»; BK-14: partner money in two places; BK-06: movements listed twice |
| 12 | Management | «الحسابات» › «التقارير»; «إعداد الدفاتر» › «قفل الشهور» (4–5 screens down) | tab | BK-18, BK-20: no month-end list, 2 screens and 4 tabs |

**Count:** 12 lines; money work happens in five places of the menu («اليوم», «كل الطلبات», «الحسابات» with 12 tabs,
«الموردين والمطابع والورش», «الخزنة والبنوك») plus «الموافقات», and the same balances, movements and results are shown
in two to four of them (IA-09, BK-05, BK-06, BK-16).

---
## 4. The causes of disorder

Eight causes. Each finding is placed under ONE cause (its main one); 185 of 313 are placed. A finding marked (cc) is
counted with its cross-check's correction. "Approved" lines name what a fix would touch; a cause that proposes changing
it is marked **changes what he approved (what, date, source)**.

### C1. «اليوم» counts the work but does not lead to it, and its numbers are not the numbers of the place it opens (20 findings)

- **Cause in one line:** every way in (a card, a chip, a returning visit) opens the top of a whole list, and the
  same name carries a different count on the card, the badge and the page.
- **Findings:** DF-03, DO-05, IA-02, IA-04, IA-06, DO-07, BK-09, MO-06, IA-03, DO-06, DF-12, PR-07, BO-04, WH-11,
  OR-09, MO-04, MO-26, OR-08, IA-26, IA-23.
- **Roles and screens:** M, O, F (S for "running low"); «اليوم», «الإنتاج», «عند المطابع والورش», «كل الطلبات»,
  «الموافقات», «الحسابات», «الموردين والمطابع والورش».
- **Today's numbers:** 8 cards open the whole list (IA-02 (cc)); the check button 7.0 screens below the landing (IA-02
  (cc); DO-07: group at 5,214 px); the sample 2,735 px down the board (DO-05 (cc)); the transfers card and the unpaid
  card open the same 7 orders, 2 of them cancelled (DF-03, IA-04 (cc)); «مستني يتبعت» 14 on «الأرقام» against 9 on the
  card (DO-06 (cc): 5 pieces of unpaid orders); late 1 on the card against 4 on the board and the badge (DF-12, PR-07,
  IA-03 (cc)); approvals 9 / 9 / 7 (BO-04) and 6 / 7 (IA-03 (cc)); running low 26 lines, 10 items, 2 + 4 + 1 cards
  (WH-11); a chip left on hides 4 of 10 accounts, the chip at x = −399 (MO-04 (cc)); «كل الطلبات» opens on all orders,
  13.7 screens (OR-08).
- **Direction:** each card opens its own chip, group or part with the first matching row in view; one counting rule
  per name, or two labels where two counts are really different; a list opened from somewhere else starts clean.
- **Approved:** restores #67 ("cards that open the filtered list", 29 Nov); no change to an approval. The card name
  «طلبات جديدة» is #240 C2 (3 Dec) if OR-13's renaming is taken (C8).

### C2. Each role's home and bar are not built from that role's day (41 findings)

- **Cause in one line:** «اليوم» card sets exist for four roles and mix everyone's queues; what a role must do next
  is missing from its home and bar, and what it cannot act on is there.
- **Findings:** IA-05, DF-04, WH-07, IA-14, DF-14, BO-11, BK-03, DF-06, OR-05, DF-07, IA-15, DO-19, WH-03, DF-08,
  BO-08, DO-14, DO-26, DO-15, VS-18, DF-23, IA-22, BO-24, IA-30, DF-13, IA-12, VS-02, DO-17, MO-27, IA-18, DF-25,
  DO-27, IA-28, IA-27, BK-11, WH-06, DF-09, IA-16, BO-07, BO-10, PR-06, DO-02.
- **Roles and screens:** all six; «اليوم», the phone bar, «المزيد», «المخزن» tabs, the books' tab row.
- **Today's numbers:** storekeeper and Marketing: no card set at all (`admin-today.js:115-128`, IA-05, IA-14);
  Management 18 cards over 3.6 screens, transfers the 13th (IA-12, DF-13); signals with no card anywhere: money owed
  back (OR-05 (cc)), shipped not delivered (DO-19), a job back for the storekeeper to count (WH-03 (cc)), the answer to
  a request (BO-08, DF-08, DO-26: 3 taps), cheques due and box spends (BK-03 (cc): 986 px down «خلاصة الفلوس»);
  cards for work the role cannot do: 3 low-stock cards of Operations' 13 (DO-15), production counts on Finance's
  «الأرقام» (VS-18, DF-23, IA-22), the film's send button that refuses Operations (PR-06 (cc)); the board, used all day
  by Operations, behind «المزيد» (DO-17); storekeeper's «المزيد» holds 2 entries (DF-25), Catalogue's 2 (DO-27);
  storekeeper's daily tabs 6th and 7th of 10, 3 visible (WH-06).
- **Direction:** one «اليوم» set per role, in that role's order of work, each card opening the work; every hand-off
  between roles (slip, return, refund, answer, film) raises a card for the receiver; cards a role cannot act on
  move to its quiet line; a bar holds the role's daily screens.
- **Approved:** **changes what he approved** where it touches: the «اليوم» cards (#67 body, 29 Nov; the low-stock
  cards #202 C17, 3 Dec; «الأرقام» for all who see orders, `8a828da`, 30 Nov), Operations' bar (#67, 29 Nov, if the
  board goes on it, DO-17), Finance's bar (#75, 29 Nov, if MO-27 is taken as a bar change), the books' three tabs
  (#229 point 4, 3 Dec: keeps "three and «المزيد»", changes which three, BK-11), the «المخزن» strip order (#202 C3,
  wh-1; #229, WH-06). The storekeeper's and Marketing's «اليوم» and bars were never shown to him (digest SH): new.
  Who sends a DTF film is not decided (PR-06): his answer.

### C3. Decisions of different kinds share one unsorted page, at the bottom of the menu (9 findings)

- **Cause in one line:** «الموافقات» is Management's daily inbox, but it sits in the last menu group and lists the
  warehouse's records first, the team's requests after, the returned piece in between, with chips that filter half.
- **Findings:** BO-01, DF-05, WH-04, OR-21, IA-07, VS-13, BO-05, BO-06, OR-04.
- **Roles and screens:** M (and every asker); «الموافقات», the order panel, the menu and «المزيد».
- **Today's numbers:** first team card at y 2,254 at 360 (2.9 screens) and 1,649 at 1366 (BO-01 (cc)); y 3,712 of
  5,518 in DF-05's data; returned piece 2.4 screens down (WH-04 (cc)); the extra-payment approval on the 4th screen,
  y 3,258 (OR-21); «الموافقات» first entry of the last group, below the 1366 fold and below the first screen of
  «المزيد» (IA-07); five yes / no styles on one page (VS-13); a waiting cancel shows nothing on the order (OR-04 (cc));
  cards without what they replace or a picture (BO-05, BO-06).
- **Direction:** one list sorted by what someone waits on (a customer, a team member, then the warehouse's records),
  chips by kind with counts that match «اليوم»; the menu entry right under «اليوم» for Management; the waiting
  request also shown on the thing itself (the order, the product).
- **Approved:** the warehouse cards belong in «الموافقات» (W-53, W-71, 3 Dec), their order was never decided: no
  change. Moving the entry **changes what he approved (the 29 Nov menu groups, #67)**; IA's question 1.

### C4. Set-once, rare and report things sit among the daily ones, under headings named for kinds of tool (17 findings)

- **Cause in one line:** the menu groups and the tab rows are sorted by what a thing is («أدوات الإنتاج»,
  «الإدارة والإعدادات», «الحسابات») rather than by how often and by whom it is used, so settings, rare screens and
  reports sit beside the daily work and daily work sits among settings.
- **Findings:** MO-13, BK-18, OR-23, BO-26, IA-29, IA-21, IA-11, OR-24, BO-12, BK-12, PR-26, WD-23, BO-28, BO-17,
  MO-25, IA-13, IA-20.
- **Roles and screens:** M, F, O, S, Mk; the menu, «الحسابات» row 1, «إعداد الدفاتر», «كل الطلبات», «المطابع والورش»,
  «الفريق والصلاحيات», «حسابات العملاء», the product editor, «التسويق».
- **Today's numbers:** «الحسابات» 12 tabs in two rows, «المخزن» 10, «التسويق» 7 (IA-20); «الحسابات» row 1 has the
  delivery and payment settings as one of four daily parts, under four names (MO-13); «إعداد الدفاتر» 6.4 screens,
  the monthly lock 4–5 screens below once-only opening balances still editable (BK-18); «إشعارات الطلبات» at y 10,423
  under 33 orders (OR-23); three rare Management screens as menu entries beside «الموافقات» (BO-26); «طلبات الحقوق»
  among backups (IA-29); «الإحصائيات» in the daily group while reports live in four places (IA-21); «المخزن» the only
  entry of «أدوات الإنتاج» for F and S (IA-11); «الطلبات» group not in the order of the work (IA-13); «الفريق
  والصلاحيات» 8.2 screens (BO-12); rare row actions on all 13 customer rows (OR-24); programmer's setting names shown at
  the top of «المطابع والورش» and to Marketing (PR-26, WD-23, BO-28).
- **Direction:** split every menu and every tab row into "daily" first and "set up / reports / rare" last; settings
  out of the daily tabs and lists into one set-up place; group headings that name the work, not the tool.
- **Approved:** **changes what he approved**: the group names and order (#67 body, 29 Nov; «التسويق» #139 C1, 1 Dec),
  «المخزن» in «أدوات الإنتاج» (picture wh-1, #202 C3, 3 Dec), the four daily parts of «الحسابات» (#67 small calls C and
  F, 29 Nov), the «الطلبات» order (29 Nov menu; #122 put the board 2nd, 30 Nov). No words of his on where «الإحصائيات»
  and «مشاكل العملاء» sit (digest).

### C5. One thing is kept in two to four places (22 findings)

- **Cause in one line:** screens were added by several chats for their own part, so one printer or workshop, one
  job's steps, the money's balances and movements, a product's price, stock levels and reports each live in two to four
  places, with different counts and words.
- **Findings:** IA-08, MO-08, PR-15, PR-10, DO-08, PR-09, IA-09, BK-05, BK-06, BK-14, BK-13, BO-16, MO-11, IA-01,
  DF-11, BO-15, MO-21, OR-16, BO-09, BK-16, DF-21, WH-23.
- **Roles and screens:** all but Marketing; «عند المطابع والورش» / «المطابع والورش» / «الموردين والمطابع والورش» /
  «المخزن › المطابع والورش»; «الإنتاج» and the board; «الخزنة والبنوك» / «خلاصة الفلوس» / «الصناديق الفرعية» /
  «الإيصالات» / «الشركاء والأصول»; «المخزن» and the hidden «المخزون»; the product editor and «الأسعار والتكاليف».
- **Today's numbers:** «المطابع والورش» names four places and a group inside «الإنتاج»; one house over three screens in
  two groups (IA-08), its details editable only where Finance cannot go (MO-08), its prices not where the lead promises
  (PR-15); the same jobs 12 at houses against «١٤ برة», two rules for «استلمناها» (11 rows against 2) (PR-10, DO-08);
  where the money is: four places (IA-09), two totals 117,695 / 118,410 (BK-05), movements twice, 80+ rows and 10.7
  screens with no search on one of them (BK-06), partner money twice (BK-14), the approval limit from three screens
  (BK-13), the month's result two names and two figures (BK-16, DF-21), sales and profit in two screens on two bases
  (MO-11); stock in «المخزن» and the hidden «المخزون» reached from three «اليوم» cards, the gift dialog and «المخزن›
  الرئيسية» (IA-01 (cc), DF-11); selling prices in two editors (BO-16); costs "needing a look" in «المنتجات», typed in
  «الحسابات» (BO-15); two search boxes on one screen (OR-16); 6–7 Save bars per product (BO-09).
- **Direction:** one home per thing, opened from every place that mentions it: one page per printer or workshop with
  jobs out, what it makes and its prices, what we owe; one place for balances and one list of movements; one editor
  per price; one stock screen; other places link to it, read only.
- **Approved:** **changes what he approved**: the board as its own entry (#122, `37b51b0`, 30 Nov), «الفلوس» holding
  payables and cash (`780817d`, 29 Nov), the books inside «الحسابات» with «خلاصة الفلوس» (#142, 1 Dec), the
  «المخزن» tab name (#261, 4 Dec), the limit on «الخزنة والبنوك» (#75, 29 Nov). Retiring «المخزون» finishes W-19
  (2 Dec), no change.

### C6. The old in-house stock path still runs beside the hand-over slip (9 findings)

- **Cause in one line:** «صرف» still lists and issues blanks of jobs that go to a printer or workshop, so one blank has
  two ways out, and the slip's state is told three different ways.
- **Findings:** DF-01, WH-01, WD-05, DF-18, WH-14, WH-02, DO-16, WH-09, WH-18.
- **Roles and screens:** S, O, M; «المخزن» › «صرف», «الرئيسية», «المطابع والورش», «جرد»; the job row in «الإنتاج».
- **Today's numbers:** «صرف ٦» badge and the home row «٦ قطعة مدفوعة مستنية صرف للإنتاج» push the old way daily, also
  for jobs already at a printer (WH-01 (cc): OUT-0009 on POD-1019); the send then makes no slip (DF-01 (cc)); a waiting
  slip listed as done «−3» while its card says it waits, the tab with no count (WH-02 (cc)); the supplies form 3
  screens down, under the old order cards, 9 taps (WH-09); waste at y 1,642 of «جرد» (WH-18); the rows still say
  «مستني الطباعة», «بيتطبع دلوقتي» (WD-05, DF-18, WH-14).
- **Direction:** blanks of made jobs leave only on the slip; «صرف» keeps supplies, packaging and plain or returned
  pieces, with the supplies form first; the slip has one state, shown the same on the job row, the tab and the home.
- **Approved:** restores his "Yes, approved" for no printing in house (W-93, #202 C14, 3 Dec, picture ni-w3); «صرف» was
  approved as drawn (#202 C3, 3 Dec) and W-95 point 4 disagrees with W-93 (DF-01's cross-check): show him both records.
  The dark «اصرف» on job rows was drawn in wh-4 (W-69, 3 Dec).

### C7. A page's order is not the order of the work: the next step lies screens away or on another screen, and the way back loses the place (37 findings)

- **Cause in one line:** pages are laid out by sections that came first in the code, not by the step the person is
  on, so the next action is screens down or on another screen, and leaving to look something up loses the place.
- **Findings:** PR-04, DO-20, OR-14, DF-10, DO-11, DF-16, PR-03, DO-12, DO-13, PR-12, DO-03, PR-05, DO-04, PR-11,
  VS-12, OR-02, VS-05, DO-10, OR-12, OR-10, IA-17, PR-13, WH-10, WH-08, BK-07, BK-26, DF-19, WH-13, MO-15, VS-22,
  WH-15, MO-12, PR-18, BO-20, DO-24, BK-20, OR-07.
- **Roles and screens:** O most, then S, F, M, C; «الإنتاج», the job card and its send form, the order panel, the
  board's job panel, «المراجعة», «مشاكل العملاء», «المخزن» home and tabs, «الخزنة والبنوك», «المرتبات»,
  «الإحصائيات», «تصميمات جاهزة».
- **Today's numbers:** «الإنتاج» 10.8 screens, 101 things to tap (PR-12), gathering 7.3 screens down, one order's
  pieces in four groups (PR-04 (cc)); the send form 977 px down the card, thrown back to the top at every choice,
  4,682 px per send at 360 (DO-03 (cc), PR-05); one piece at a time: 26 taps for a three-piece order (PR-03 (cc));
  the order panel the same order in every state, 2.1–3.1 screens, ship button live on all 12 unshipped orders (OR-12,
  OR-02 (cc)), the payment's result 1,336–1,560 px from the payment box (OR-10); the job panel's next step 4th of six
  (VS-12); after approving a design or a payment the person must find the next item again (DO-20, DF-16); a problem's
  order 3 taps away (OR-14); «الموافقات» reopens at the top, the decision 4 screens away (DF-10); «المخزن» home's first
  to-do at y 684 (WH-08); the return count 1.5 screens under the printable slip (WH-10); «الخزنة والبنوك» 8,348 px, the
  limit at y 8,190 (BK-07); the month's end over 2 screens and 4 tabs in no order (BK-20); a ready design made in the
  shop's editor and pasted back (BO-20, DO-24); Back leaves the dashboard (IA-17, card 13 e in flight).
- **Direction:** each page and panel opens on the step at hand and puts the next action where the last one ended;
  sections in the order of the work and of the state; a look-up opens over the current screen and returns to it.
- **Approved:** **changes what he approved** where it touches the «الإنتاج» group order (#240 C2, 3 Dec; #42, 28 Nov;
  decision 3, 29 Nov, already in conflict with card 13 b, digest §7.1), the job card as a side panel with its foot
  (#67 decision 2), the order panel "with all its real buttons" (#67 small call A; OR-02 keeps every button, each in
  its state), the warehouse pictures wh-1 and wh-5 (#202 C3, 3 Dec; WH-08, WH-10), the #251 rows (4 Dec). Card 13 a,
  b and e are in flight: draw with them, do not raise them again.

### C8. One thing has several names, and one name several things (30 findings)

- **Cause in one line:** each chat named its own part, so a state, a day, a paper, a role and a screen have two to
  five names, and one word («الحسابات», «المطابع والورش», «إيصال», «مرتجع», «طلب», «رف», «تغليف») means two or three things.
- **Findings:** IA-10, OR-03, WD-02, OR-13, WD-06, WD-07, WD-08, WD-15, WD-16, WD-17, WD-18, IA-24, MO-05, BO-23,
  DO-28, WD-33, WD-24, WD-25, WD-39, WD-36, WD-37, PR-08, MO-02, OR-17, BK-23, MO-24, WD-12, WD-27, WD-26, WD-31.
- **Roles and screens:** all; chips, pills, panel heads, cards, the menu, role names, tabs.
- **Today's numbers:** an order's stage in two word sets, one order «جاهزة للشحن» in search and «قيد التنفيذ» when
  opened (OR-03 (cc), WD-02 (cc)); one group of orders under three names and counts (OR-13); the customer's day four
  names (WD-06); the order number five ways (OR-17; BK-23, MO-24, WD-12); «الحسابات» is a role and a screen, close to
  «حسابات العملاء»; «التسويق» is role, group and screen; «المخزن» role and screen (IA-10); «إيصال» two papers (WD-07);
  «مرتجع» three things (WD-08); «طلب» order and request (WD-18); «رف» shelf and stock (PR-08); «تغليف» kind and step,
  33 keys (WD-15); «قطعة» counts order lines, 11 against 100 (MO-02 (cc)); one tab two names by role (IA-24); one price
  name for an estimate and a real price (MO-05).
- **Direction:** one table of names, from the order of the work, used by every chip, pill, card, tab and menu entry
  in both languages; roles named for people's jobs, screens for things.
- **Approved:** **changes what he approved**: the group names (#67, 29 Nov; #139 C1, 1 Dec) and role names, the chips
  of «كل الطلبات» (#67, 29 Nov; «في الشغل» for «قيد التنفيذ» would change one, WD-02 (cc)), the card «طلبات جديدة»
  (#240 C2, 3 Dec). The «الإنتاج» group names stay (#240 C2: "yes for all").

---

## 5. What any new menu must satisfy (the tests, drawn from the findings)

Not a menu. A candidate passes only if every test holds for every role, at 360 and 1366.

1. **Lands on the work.** Every «اليوم» card, badge and shortcut opens the filtered list, group or part it counts,
   with the first matching row in view (C1: IA-02, DF-03, DO-05, DO-07, WH-04). Target: 0 screens of scroll from the
   landing to the first action (IA-02's own target for J05).
2. **One count per name.** The number on a card, a badge, a chip and a page title is the same number, or the two carry
   different labels (C1: IA-03, DO-06, DF-12, BO-04, WH-11).
3. **Every role has a home.** Each of the six roles has its own «اليوم» set in its order of work; no card a role
   cannot act on is under «محتاج منك دلوقتي» (C2: IA-05, IA-14, DO-15, VS-18).
4. **Every hand-off is signalled to the receiver.** Slip to hand over, job back to count, return to decide, money owed
   back, an answer to a request, a film to send: each is a card on the receiver's «اليوم» (C2: WH-03, OR-05, BO-08,
   DF-08, PR-06; flows 3.1 lines 7, 10, 16; 3.3 line 10).
5. **Daily first, set-up last.** In the menu, in every tab row and on every page, the daily parts come before settings,
   rare screens and reports; no setting sits inside a daily list or tab (C4: MO-13, BK-18, OR-23, BO-26, IA-20).
6. **Management's inbox is one tap from anywhere.** «الموافقات» sits right under «اليوم» and leads with what a customer
   or a team member waits on (C3: IA-07, BO-01, DF-05).
7. **One home per thing.** A printer or workshop, a balance, a price, a stock item, a report has one place; every other
   mention links to it (C5: IA-08, IA-09, BK-06, BO-16, IA-01). No screen hidden from the menu is still a landing.
8. **The menu follows the work.** Within the orders' part: paid → review → send → at printers and workshops → back and
   checked → gathered → shipped → problems (brief yardstick; IA-13; flow 3.1).
9. **One name, one place, one meaning.** No screen shares its name with a role or a group; no word names two places
   (C8: IA-10, IA-08 «المطابع والورش» ×4).
10. **The bar is the role's day.** Each bar holds the role's daily screens (Operations uses the board all day, DO-17;
    the storekeeper's and Catalogue's «المزيد» hold two entries, DF-25, DO-27); «المزيد» has no one-entry headings
    (IA-28).
11. **Shared screens stay in one place for everyone** (IA's question 3), so the team can say where a thing is.
12. **What he approved and what is open is shown, not decided:** the menu groups (#67), «المخزن»'s place (wh-1), the
    board's own entry (#122), Finance's bar (#75), Operations' bar (#67), and the two open tab patterns (digest §7.3)
    are each marked "changes what he approved" on the sheet; «مستني الدفع»'s place (digest §7.1) goes to him with both
    answers.

---

## 6. Findings that fit none of my causes

128 ids. They are faults, wording-rule breaches, look and spacing, and safety (undo, questions), which other lenses
("easier", "cleaner") cover; none is about where a thing lives.

BK-01, BK-02, BK-04, BK-08, BK-10, BK-15, BK-17, BK-19, BK-21, BK-22, BK-24, BK-25, BK-27, BK-28, BK-29, BK-30, BK-31,
BO-02, BO-03, BO-13, BO-14, BO-18, BO-19, BO-21, BO-22, BO-25, BO-27, DF-02, DF-15, DF-17, DF-20, DF-22, DF-24, DO-01,
DO-09, DO-18, DO-21, DO-22, DO-23, DO-25, IA-19, IA-25, MO-01, MO-03, MO-07, MO-09, MO-10, MO-14, MO-16, MO-17, MO-18,
MO-19, MO-20, MO-22, MO-23, MO-28, OR-01, OR-06, OR-11, OR-15, OR-18, OR-19, OR-20, OR-22, OR-25, OR-26, OR-27, PR-01,
PR-02, PR-14, PR-16, PR-17, PR-19, PR-20, PR-21, PR-22, PR-23, PR-24, PR-25, VS-01, VS-03, VS-04, VS-06, VS-07, VS-08,
VS-09, VS-10, VS-11, VS-14, VS-15, VS-16, VS-17, VS-19, VS-20, VS-21, VS-23, VS-24, VS-25, WD-01, WD-03, WD-04, WD-09,
WD-10, WD-11, WD-13, WD-14, WD-19, WD-20, WD-21, WD-22, WD-28, WD-29, WD-30, WD-32, WD-34, WD-35, WD-38, WH-05, WH-12,
WH-16, WH-17, WH-19, WH-20, WH-21, WH-22, WH-24, WH-25, WH-26.

Near-misses, left out on purpose: VS-11, VS-19, WH-22, MO-14 (titles and leads before the first row: "cleaner");
BO-14, VS-09 (buttons on every row: "cleaner"); DO-01 and PR-01 (the film lists unpaid and cancelled pieces: a fault
and his prepayment rule); OR-01, WD-01, DO-09 (a paid order says «مستني يتبعت» forever: wording of an approved line).

---

## 7. Where the reports contradict each other

1. **Approvals: where the work starts on the page.** BO-01: first team card y 2,254 at 360 (confirmed by its
   cross-check); DF-05: y 3,712 of 5,518; IA J19: 3.6 screens; WH-04: the returned piece 3.6 screens, corrected to 2.4
   (y 1,852) by its cross-check; IA J20: ≥ 2.2. Different data states; the cross-checks support BO-01 and WH-04 (cc).
2. **Approvals: the count.** IA-03: card 6, chip 4; BO-04: card 9, badge 9, chip 7; DF-05: card 8, chip 5. IA-03's
   cross-check: the page holds 7 (4 team + 3 warehouse), the badge goes from 6 to 7 once the page is opened. All agree
   the numbers differ; the cross-check supports "the card counts before the page loads the warehouse's part".
3. **Where the money's sub-box sits.** IA-09: «اليوم» against «خلاصة الفلوس» differ by 215; BK-05: 117,695 against
   118,410 (715) between «الخزنة والبنوك» and the books. IA-03's cross-check: the 215 pair is two labelled totals, not
   a contradiction. BK-05 was not cross-checked. Both agree on the cause (with or without the sub-boxes).
4. **Does «طلبات مستنية قطعة» land?** IA-02 says it opens «الإنتاج» on «الكل»; PR-04's cross-check says the card and the
   chip open the order's card with every piece. Only PR-04's cross-check tested it: it lands.
5. **Does search open an order in place?** ia.md §5 point 5 (Management, Finance, from «اليوم»): yes, keep it. DF-10
   and DO-11 (from «الموافقات», from an open send): it moves you to «كل الطلبات» and leaves you there; OR-14 the same
   from a problem. None cross-checked. Not settled; both may hold by starting point.
6. **Where a printer's or workshop's prices live.** IA-08: «أدوات الإنتاج» holds "what it makes and its prices". PR-15
   and MO-08: no price on «المطابع والورش»; the price list and credit days are on its account under «الفلوس». Two
   walkers agree; none cross-checked.
7. **The job row after a send with a slip.** DO-16 (medium, not cross-checked): the row still says «جاهز للصرف».
   WH-02's cross-check: not seen, on two roles and two orders, after 1.5 s and after reload. The cross-check supports
   "the row changes".
8. **The slip's signal for the storekeeper.** IA-05: nowhere he looks first; WH-02's and IA-05's cross-checks: on
   «المخزن› الرئيسية» › «مطلوب النهارده», 4th line, with «سلّم». The cross-checks win; the gap is «اليوم» and the bar.
9. **What the stock flow approved.** DF-01's cross-check: W-93 (3 Dec, picture 3) narrows «صرف»; W-95 point 4 disagrees.
   Two records of his, shown together (C6).
10. **«الإحصائيات» against «الأرباح والطلبات».** MO-02 compares 11 lines with 107 pieces; its cross-check says the bases
    differ (16 orders against 11 paid) and cannot match until someone decides which orders the statistics count. MO-11
    makes the same point. A question, not a count error.
11. **Proposals that pull apart.** Where «طلبات الحقوق» goes: beside «مشاكل العملاء» for Operations (IA-29, IA-13,
    candidates A and C) against «الكتالوج» for Catalogue (BO-10, his question 2). Finance's bar: candidate B swaps
    «الخزنة والبنوك» for the payables screen, MO-27 asks for a card instead and no bar change. Long tab rows: slide with
    arrows (#183, #229) against three tabs and «المزيد» (#186, #229 point 4); WH-06 offers both; digest §7.3 says show
    him both. None is for this lens to pick.
12. **Severities lowered by cross-checks** (the finding stands, smaller): IA-06 high → low; IA-02, IA-04, IA-05,
    BO-01, DF-03, DO-05, OR-02, PR-04, PR-05 high → medium. OR-01's "changes what he approved? no" is wrong: the line is
    card 4 row 4 (4 Dec, #259).
