# Lens "cleaner": the few causes behind a crowded, loud or uneven dashboard

Task 2026-12-04-admin-panel, reading "cleaner". UI designer, 4 Dec 2026. Material: `brief.md`, `study/decisions-digest.md`,
`study/findings-all.md` (313 findings with the cross-checks), `study/verify/process-order.md` §B,
`study/verify/process-stock-money.md` §1B and §2B, `study/visual.md`, and the league tables of `study/atlas.md`. Nothing new
is found here and nothing was photographed: every number carries the id of the finding (or the atlas table) it comes from.
Where a cross-check corrected a number, the corrected number is used and marked "(cross-check)".

"Cleaner" here means the brief's yardstick: less on each screen (only what this role needs now), one clear main action per
decision, quiet secondary information, the same spacing, sizes and colours everywhere, fewer versions of the same part. Not a
new style: the colours, the Cairo font, the cards and the accent for the one main action stay (digest §1, #67 body, 29 Nov).

How the causes follow the work. The order of the work (process-order §B, 16 lines; stock §1B, 12 lines; money §2B, 12 lines)
runs: paid («كل الطلبات» → payment box) → reviewed («المراجعة») → sent («الإنتاج» → «إرسال للمطبعة/الورشة», with the hand-over
slip in «المخزن») → at the printer or workshop («عند المطابع والورش») → back and checked («الإنتاج» → «رجعت ومستنية الفحص»;
«المخزن» → «المطابع والورش» → «استلام من مطبعة أو ورشة») → gathered and shipped («تجميع وشحن الطلبات», order panel) →
problems and returns («مشاكل العملاء», «الموافقات»); money beside it («الموردين والمطابع والورش», «الخزنة والبنوك», «الحسابات»).
The heaviest screens on the atlas are exactly the ones on the main line of that work: «الإنتاج» (visual score 14.6 / 14.9),
«عند المطابع والورش» (12.0 / 10.8), «كل الطلبات» (11.2 / 9.4), «المخزن › صرف» (10.3 / 9.4), «الموافقات» (9.3 / 10.7). The calm ones
are off it or rare («مشاكل العملاء» 4.0, «حسابات العملاء» 4.3, the job panel 4.2). So clutter costs most where the work is
daily.

---

## 1. The visual reading's patterns, tested against the other ten reports

| pattern (visual.md §3) | findings of other reports it explains | where the walkers or the cross-check contradict it | what the visual reading missed here |
|---|---|---|---|
| P1 every row carries its own filled button | BO-14 (150 buttons on a page of 50 products), OR-24 (two rare buttons on each of 13 customer rows), BO-21 («حذف» on every coupon row), MO-15 («ادفع» on every account, even «خالص»), PR-12 (22 main-action buttons in «الإنتاج», Operations' view), WD-10 (the send label breaks at the slash) | VS-01's cross-check: 32 filled buttons for Management, not 28 (27 orange + 5 dark); two filled on one row in only 5 of 23 rows, Management only; Operations never sees two; and he approved "Buttons as now" for these rows (#251, 4 Dec), so the cure changes an approval. BO-14 says the product row is approved; VS-09 says it breaks #67 small call B (see §5) | a row button offered where it cannot apply («ادفع» on a settled account, MO-15) |
| P2 one state said several ways | PR-23 (a job's card says «متأخر» as a tag and «متأخرة: معادها كان…» as a line), WH-13 (a receipt's success said in the fresh draft and in a toast), OR-12 (the order panel's five-box timeline repeats its head) | none; VS-06's possible approval of the pink rows (board picture, `37b51b0`, 30 Nov) was not checked by anyone | the opposite fault, worse for "one thing, one name": one state given different names on different screens (WD-02, OR-03; §2 below) |
| P3 the normal state tagged on every row | BO-15 («من غير تكاليف» on 111 of 121 products, so the exception is the norm), MO-16 and WD-11 (the long kind tag «مورد (خامات سادة ومستلزمات إنتاج وتغليف)» on every supplier row and chip, cut at 360), BK-24 («لوحده» on 15 of 19 receipt rows), BO-24 (a standing count «٥٧ تصميمات موقوفة» under «محتاج منك دلوقتي») | VS-07 itself marks two of its tags approved: the state tags of «كل الطلبات» (#30 C2, 28 Nov; #67) and «جاهز للصرف» (wh-4, 3 Dec) | stale tags and sentences that no longer match the state (OR-01, WD-01, OR-11, DO-16) |
| P4 the main action has three looks | VS-04's cross-check (the approved picture ni-w4a had both buttons outlined; the build made the override dark), OR-25 (two filled reply buttons in «مشاكل العملاء»), MO-19 and MO-07 (a red main button ready before it can work), BK-09 (a dark full-width «مفتوح ↓» that names a state) | none | the loudest button is often one that cannot succeed now (OR-02: ship live on all 12 unshipped orders, refused each time, cross-check; DO-10; DO-02 and PR-06: Operations filled the film and was refused) or one that does something else than its words (DO-04: the foot's send button only folds the form) |
| P5 navigation stacked before the work on phones | WH-06 (10 tabs, 3 visible at 360), WH-08 (first to-do at y 684), WH-22 (three lines before the strip), MO-14 (first money figure at 490 px of 780), BK-11, BK-29 (books tabs on three lines at 1366), IA-20 (12, 10 and 7 tabs; 13 chips) | the warehouse home's first to-do: y 763 (VS-11, Management) against y 684 (WH-08); not cross-checked | rare or other people's blocks above the daily work: the warehouse block before the team's requests in «الموافقات» (BO-01, first team card at y 2,254, cross-check), set-once parts among daily tabs (MO-13), programmer notes above the houses (PR-26, WD-23), a setting under the order list (OR-23) |
| P6 tabs and chips drawn four ways | IA-20, BO-19 (the editor's six chips slide with no arrows), BK-29, DO-18 (ten state chips, «اتشحنت» 471 px off screen) | the cure needs one of two approved tab answers to change (digest §7.3: #183 / #229 against #186 / #229 point 4): IA-20 and BO-19 say the same | — |
| P7 number tiles drawn four ways, numbers in five colours | WH-08 (two tiles say 26 side by side) | none | tiles whose number is not what their list shows (MO-06: tile 5, list 7; DF-12: card 1, board 4) |
| P8 equal weight on «اليوم» | DF-13 and IA-12 (18 cards, the first step of the work 13th), DO-15 (3 of Operations' 13 cards are stock he cannot buy), BO-24, VS-18 / DF-23 / IA-22 (Finance's home opens with production counts) | VS-02's cross-check: the 18 / 13 / 10 are each role's full set, live only because the test data holds every state; and 14 against 9 is a counting fault, not a wording one (also DO-06, IA-03). P8's "pieces against jobs" is wrong: both count pieces, the extra 5 are pieces of unpaid orders (IA-03 cross-check) | cards that open a list showing a different number (DF-03, IA-04, DO-05); the three reports disagree on whether Finance's production line is approved (§5) |
| P9 tall rows on phones | OR-08 (13.7 screens, finished and test orders first), OR-12 (the order panel 2.1 to 3.1 screens in every state), PR-12 and DO-13 («الإنتاج» 10.8 screens, 8,389 px), BK-07 («الخزنة والبنوك» 8,348 px), BO-13 (475 log lines) | none | the cause is often not the row but "everything since the start": all orders, all movements, all log lines, with no default narrowing |
| P10 many sizes, small text | none of the other reports measured type | — | — |
| P11 boxes inside boxes, leads before lists | MO-21 (a «جديد» banner takes a third of the expense form), BO-28, PR-26, WD-23 (setting names shown to Management and Marketing) | none | a lead that promises what the screen does not hold (PR-15: «وقدامك السعر والمواعيد», no price there) |
| P12 small targets | MO-23 (32 to 39 px on the payables screens), OR-22 (the phone link 89 × 27), BK-30 (report lines 25 to 28 px), PR-25 (109 × 15 px link), BO-27 (22 × 22 tick box), WH-17 (the item grid 38 × 29), BK-26 (20 × 20 radios) | none | — |

What the visual reading missed, in one list (all from the other reports): words that repeat or change (WD-01 to WD-39), numbers
that disagree between screens (§2), states shown with stale sentences (OR-01, WD-01, DO-09, OR-11, DF-17, DO-16), the same record
listed or edited in two or three places (IA-01, BK-05, BK-06, BK-13, BK-14, IA-08, PR-10), and blocks that are not today's work
sitting above it (BO-01, DF-05, MO-13, WH-09, WH-10).

---

## 2. Facts that show different numbers or different names on different screens

"Right" says which value the cross-check or the record supports. "Not settled" means no cross-check ruled on it.

| # | fact | screens | values | which is right | ids |
|---|---|---|---|---|---|
| 1 | Pieces waiting to be sent | «اليوم» «الأرقام» line; «اليوم» card; «الإنتاج» chip | 14 / 9 / 9 | 9. The 14 adds 5 pieces of five unpaid orders (POD-1022, 1025, 1026, 1027, 1028); the plan says the card follows «الإنتاج»'s split (`docs/no-inhouse/plan.md:62`) (cross-check) | DO-06, IA-03, VS-02 |
| 2 | Late at printers and workshops | «اليوم» card; «الإنتاج» chip «متأخر»; the board's tile; menu badge | 1 / 1 / 4 / 4 | Both are true counts of two different things: 4 = 1 late + 3 at risk for the customer's day (cross-check). The fault is one name for two counts | DF-12, PR-07, IA-03 |
| 3 | Jobs at printers and workshops | «الإنتاج» group; the board «برة»; Finance's «الأرقام» | 12 / 14 / 12 | Not settled | PR-10, VS-18 |
| 4 | Waiting for Management | «اليوم» card; menu badge; the page's chip | 9 / 9 / «مستنية ٧» (team only) (BO-04). Cross-check of IA-03: the page holds 7 (4 team + 3 warehouse); the badge goes 6 → 7 after the page is opened | Not settled: the two reports and the cross-check give three sets | BO-04, IA-03 |
| 5 | Stock running low | «المخزن» home tile; «الأصناف» chip; «اليوم» cards; hidden «المخزون» | 26 lines / 10 items / 2 + 4 + 1 / 7 items | Three different counts (lines, items with a low size, items), not one fact counted wrong (IA-01 cross-check: three numbers, not four) | WH-11, IA-01, DF-11 |
| 6 | Money we hold | «الخزنة والبنوك» «الإجمالي في كل الأماكن»; «خلاصة الفلوس» «الفلوس كلها النهارده»; «اليوم» | 117,695 / 118,410 (BK-05); «خلاصة الفلوس» +215 over «اليوم», the sub-box (IA-09) | IA-03's cross-check calls the money pair wrong: two labels, two totals, the sub-box of 215 named on screen. BK-05's gap (715) and IA-09's (215) do not agree with each other; not settled | BK-05, IA-09, IA-03 |
| 7 | The month's result | «الأرباح والطلبات»; «خلاصة الفلوس» | «صافي الربح ١٣٬٨٢٩» / «مكسب ديسمبر … −٧٬٥٩٥»; «المصروفات» 300 / 9,300; «اتدفع الشهر ده ١٩٬٠٩٥» / «الإيرادات ٢٬١٦٥» / «مبيعات ١٬٩١٠» | Both views are approved (D-4, 1 Dec): not a fault. What is missing is the reason on the screen (written only on «التقارير») | BK-16, DF-21 |
| 8 | Pieces sold this month | «الأرباح والطلبات» head; its rows; «الإحصائيات» | «١١ قطعة» / 100 / 107; «الإحصائيات» also 16 orders | The 11 counts order lines, called pieces (cross-check) | MO-02, MO-11 |
| 9 | Unpaid orders | «الأرباح والطلبات» tile; the list it opens; «اليوم» cards «تحويلات مستنية مراجعة ٢» and «طلبات لسه ما اتدفعتش ٣» | 5 / 7 / both cards open «الكل ٧» | The list's 7 = 5 open unpaid + 2 cancelled (IA-04 cross-check) | MO-06, IA-04, DF-03, OR-08 |
| 10 | New orders | «اليوم» card; «كل الطلبات» chip | «طلبات جديدة ١٠» / «جديدة ١٠», the chip also holding unpaid orders and a remake | The card's wording is approved (#240 C2, 3 Dec); the chip counts something else under the same word | OR-13 |
| 11 | An order's stage | list chips; row pill and panel head; search | «قيد التنفيذ», «اتشحنت», «اتسلّمت», «اتلغت» / «تم الشحن», «تم التسليم», «اتلغى»; POD-1021 «جاهزة للشحن» in search and «قيد التنفيذ» once opened; chip «مستنية العميل» lists a row «محتاجة مراجعة» | The chips are approved (#67); the row and panel words are not. High for the order's words (cross-check) | WD-02, OR-03, WD-21 |
| 12 | A paid order's next step | payment box; panel head | «الطلب مستني يتبعت» on shipped and delivered orders / «تم الشحن», «تم التسليم» | The sentence is his (card 4 row 4, live #259); showing it after the send is the fault (cross-check) | OR-01, WD-01, DO-09 |
| 13 | Whether a screenshot was sent | payment box title; the screenshot under it | «العميل لسه ما رفعش صورة تحويل» / the screenshot of 2 Dec (POD-1022) | The screenshot | OR-11, DF-17 |
| 14 | A blank after the send made the slip | job row in «الإنتاج»; «المطابع والورش» «آخر الإيصالات»; the slip's card | «جاهز للصرف» (DO-16) / WS-0004 listed as a done hand-over «−٣» / «مستني يتسلّم» | The card ("waits"). The listing as done is confirmed; the job row's stale line was not seen by WH-02's cross-check (see §5) | WH-02, DO-16 |
| 15 | The customer's day | orders, the board, «اليوم», the payment box | «ميعاد التوصيل», «ميعاد التسليم», «معاد العميل», «الاستلام المتوقع» | One name; which is the words specialist's call | WD-06 |
| 16 | An order's number | rows; dialogs; approvals; WhatsApp; wallet; cash rows; a printer's page; job rows | «POD-1013», «١٠١٣», «#POD-1013», «#١٠٠٥», «الطلب رقم ١٠٠٥», «طلب #١٠٣٣», «#١٠٠٨», and the same row saying «POD-1008 … طلب ١٠٠٨» | «POD-1004» form (#77, 29 Nov) | OR-17, BK-23, MO-24, WD-12 |
| 17 | An expense's type | «المصروفات» form; Management's card in «الموافقات» | 14 types / 10; «كهربا ومية ونت» arrives as «أخرى» | The form's 14 | DF-02, MO-10 |
| 18 | The printer's or workshop's price | «الأسعار والتكاليف» / a house's price list | «سعر المطبعة/الورشة» names both an estimate and the real price | Two names needed | MO-05 |
| 19 | A maker | cash rows; nine texts; «المطابع والورش»; job card | «مورد» on 6 payment rows, 3 to printers or workshops; «مطبعة» alone; «بتطبع ٨ منتجات» for CNC and embroidery; «المكان» and “the house” | «المطبعة / الورشة» (his rule, 30 Nov) | BK-01, WD-03, PR-20, PR-21, PR-22, WH-20, WD-33 |
| 20 | The order's making state in «صرف» | «صرف» rows; every other team text | «مستني الطباعة», «بيتطبع دلوقتي» / «مستني يتبعت» (#259) | «مستني يتبعت» | WD-05, WH-14, DF-18 |
| 21 | One word for two or three things | across screens | «إيصال» (money receipt / hand-over slip), «مرتجع» (goods / bounced cheque / refund), «تغليف» (kind / step), «رف» (gathering shelf / stock shelf), «طلب» (order / request), «منتج» (a piece), «الحسابات» (role and screen), «مستلزمات وتغليف» (two kinds on one tag) | Two names each; the words specialist's call | WD-07, WD-08, WD-15, PR-08, WD-18, WD-16, IA-10, DF-24, WH-21, WD-34 |
| 22 | Two words for one thing | across screens | «الربح» / «المكسب»; «التصنيف» / «القسم»; three spellings of sublimation; «شكاوي العملاء» / «مشاكل العملاء»; «إعدادات التوصيل والدفع» / «أسعار التوصيل»; «التصميمات» / «تصميمات جاهزة»; English “bill” / “invoice”, “credit” / “balance” / “wallet”, two Englishes for «استلمناها» | The approved menu names where there is one («مشاكل العملاء» #90; «تصميمات جاهزة» #67) | WD-24, WD-25, WD-26, WD-17, IA-24, DO-28, BO-23, WD-39, WD-36, WD-37, WD-27, WD-31, WD-35 |
| 23 | Salaries this month | «اعتمد الشهر» question; what was booked | 12,500 / 17,980 | 17,980; only when pressed within about 0.7 s (cross-check): a timing fault, placed in no cause | BK-02 |

---

## 3. The causes (8)

Atlas numbers are Management, Arabic, 360 × 780 unless marked. "Main buttons" = `primary` in the atlas; "dark" = `darkButtons`.

### C1. Every row carries its own buttons, so the buttons, not the names, make the list

The cause in one line: actions are put on each row instead of in the one panel the row opens, so a list of 30 rows shows
30 to 150 buttons and no single next step stands out.

- **Findings (7):** VS-01, VS-09, BO-14, OR-24, BO-21, VS-22, WD-10. Related, placed elsewhere: MO-15 (C4), VS-10 (C5).
- **Screens and numbers:** «الإنتاج» 27 main buttons + 5 dark on one page (atlas), 32 filled (VS-01 cross-check), «التفاصيل
  والملفات» ×23, 34 targets under 44 px; Operations 22 main buttons (atlas; PR-12). «المنتجات» 49 dark «تعديل», 48 «إيقاف مؤقت»
  (VS-09), 150 buttons on a page of 50 (BO-14), 9.84 screens. «حسابات العملاء» two rare buttons on each of 13 rows (OR-24).
  «الموردين…» rows 215 px with two full-width buttons (VS-22). «كل الطلبات» «افتح الطلب» ×33 (VS-10). «المواسم» three buttons ×14
  (visual P1). On a phone each is full width and 44 to 48 px tall.
- **Rule, checkable on any screen:** no filled button is repeated on rows; a row has at most one outlined button in view, the rest
  behind «⋯»; the row itself opens its panel. Count: filled buttons on rows = 0.
- **Design-system part to reuse:** `.na-row` (the row opens `.na-panel`), `.btn` for the one row action, `.pm-menu` «⋯» for the
  rare ones, `.btn-primary` only in the panel.
- **Touches what he approved:** **changes what he approved** for «الإنتاج» rows ("Buttons as now", #251, 4 Dec, per VS-01's
  cross-check) and for the dark «اصرف» under each paid piece (wh-4, W-69, 3 Dec); **changes what he approved** for «افتح الطلب» on
  every order row (#67, #74, 29 Nov). Restores #67 small call B (29 Nov: «وقف البيع» in the row's «⋯») for «المنتجات».

### C2. The loudest button is not the next step, and the main button has three looks

The cause in one line: the filled button is put on an override, on an action that cannot succeed yet, or on a toggle, and the
"main" look is drawn three ways (accent, dark, solid green / red), so the eye cannot trust the colour.

- **Findings (17):** VS-04, VS-05, VS-08, VS-12, VS-13, OR-02, DO-10, DO-04, PR-05, DO-02, PR-06, MO-07, MO-19, OR-25, BK-09,
  DF-20, BK-25.
- **Screens and numbers:** «الموافقات» five yes / no styles on one page, 4 main + 2 dark (VS-13); its loudest button «خليها علينا»
  is the override of his rule N-3 (VS-04; the approved picture ni-w4a had both outlined, cross-check). The order panel: «سجّل إنه
  اتشحن» live on all 12 unshipped orders and refused each time (OR-02 cross-check), while «سجّل تحويل وصل» is pale until an amount is
  typed (VS-05, DF-20); 2 main buttons on the waiting-payment panel (atlas). The job panel: the foot's «📤 إرسال للمطبعة/الورشة»
  folds the form, never sends (DO-04 cross-check; PR-05 dropped for DO-03 / DO-04); the next step is fourth of six actions
  (VS-12). «فيلم DTF»: Operations fills the film and is refused (DO-02, PR-06). Matching an invoice: the red «احفظ وطابق» ready
  before any number (MO-07); the bill reader's red «صوّر الفاتورة» with no reader set up (MO-19). 21 of 62 places have a dark
  action (VS-08); a dark full-width «مفتوح ↓» names a state (BK-09). «مشاكل العملاء» two filled reply buttons (OR-25).
- **Rule:** one filled button per screen or panel, and it is the next step this role can complete now; an action that cannot
  succeed yet is folded or not shown; the main look is `.btn-primary` only; `.btn-dark` only for a chosen state; in a decision the
  recommended answer is filled and the override or reject is outlined.
- **Design-system part:** `.btn-primary`, `.btn`, `.btn` + `.na-danger`, `details.na-fold`, `.na-actions` (next step first).
- **Touches what he approved:** **changes what he approved** for the dark actions of «المخزن» (#202 C3, 3 Dec, wh-1 to wh-5) and the
  books' «+ شيك جديد», «+ صندوق جديد», «+ إيصال بإيدك», «+ أصل جديد» (#142, 1–2 Dec). Keeps #67 small call A («سجّل الشحن» opens
  the panel in place, 29 Nov) and #90 (WhatsApp is the main reply, 30 Nov). VS-04 restores ni-w4a (3 Dec).

### C3. Colour and tags mark the normal and repeat the obvious, so the exception does not stand out

The cause in one line: tags, tints and short texts are added to say what is already normal or already said (by the title, the
icon, the tab, a neighbour), and a late or failing thing gets five signals, so colour stops ranking.

- **Findings (17):** VS-02, VS-06, VS-07, VS-23, VS-24, BK-22, PR-23, BO-15, BO-24, BK-24, MO-16, WD-11, WD-12, WH-13, WH-15,
  PR-18, BK-12.
- **Screens and numbers:** pills on one page: «الإنتاج» 71 in 12 colour pairs, «كل الطلبات» 71 in 10, «عند المطابع والورش» 36 in 7
  (atlas), with 13 text colours and 15 fills, the most of any place (VS-06). «على الموقع» ×48 and ×51, «مدفوع» ×26, «شغال» ×8,
  «خامة سادة» + «بنخزّنه» ×10 (×291 on the count sheet), «جاهز للصرف» ×5 (VS-07); «من غير تكاليف» on 111 of 121 products (BO-15);
  «لوحده» on 15 of 19 receipts (BK-24); the long kind tag cut at 329 px of 360 (WD-11, MO-16). A late job: five or six signals
  (VS-06), and «متأخر» twice on one card (PR-23). «اليوم»: 18 cards in three tints by kind, 7 red (VS-02; full sets of the test
  data, cross-check), and a standing count under "needs you now" (BO-24). Said twice: «جرد» ×5 on «الخزنة والبنوك» (VS-24, BK-22);
  two banners repeating the cheque rows' tags (VS-23); 8 cards repeating the books' tabs (BK-12); the order number twice on a job
  row (WD-12); a receipt's success in the draft and a toast (WH-13); six file ticks repeating the links (PR-18); «مفيش زيادة في أي
  مكان» on each of 26 to-buy lines (WH-15).
- **Rule:** a tag marks only what is not normal; one signal per fact (one red tag + the date in red, no row fill); a tint ranks
  today's urgency, not a card's kind; no text repeats what the title, tab, icon or a neighbouring tag says; at most 3 pill colour
  pairs on a screen (neutral, amber, red; visual §2.1 target).
- **Design-system part:** `.na-tag` (red, amber, neutral), `.na-need` with `.urgent` only when late or a customer waits, one
  `.na-note` line.
- **Touches what he approved:** **changes what he approved** for the state tags on «كل الطلبات» (#30 C2, 28 Nov; #67, 29 Nov), the
  «جاهز للصرف» tag (wh-4, 3 Dec), the «اليوم» cards' look (#67, 29 Nov) and the 30 Nov board picture if it drew the pink rows
  (`37b51b0`, not checked). Consistent with #251 ("«⚡ سريع» and «متأخر» only", 4 Dec).

### C4. What is not today's work comes first

The cause in one line: navigation rows, place rows, leads, notes, settings, rare blocks and other people's work are stacked
above the first useful row, so on a phone the work starts in the second screen.

- **Findings (22):** VS-11, VS-19, WH-06, WH-08, WH-09, WH-10, WH-22, WH-23, WH-04, BO-01, DF-05, MO-13, MO-14, MO-15, MO-21, BK-11,
  OR-07, OR-23, PR-19, PR-26, WD-23, BO-28.
- **Screens and numbers (y of the first useful row on 360 × 780; target 400, visual §2.1):** «المخزن» home 763 (VS-11) or 684
  (WH-08), «الأصناف» 658, «التحويلات» 739, «استلام» 778, the item card 1111, «التقارير» 1232 (visual P5); three lines before the strip
  (WH-22), 10 tabs with 3 visible (WH-06); the supplies form 3 screens down «صرف» (WH-09); the count fields 1.5 screens under the
  printable slip (WH-10); transfers under to-buy lines (WH-23). «الحسابات»: first figure at 490 with the approval note repeated on
  every part (MO-14); set-once parts among daily ones (MO-13); monthly reports in view, dated work behind (BK-11). «الموردين…»: first
  account at about 630 (MO-15), «+ فاتورة شراء» at 520 (VS-22). «الموافقات»: the team's requests start at y 2,254 (360) and 1,649
  (1366) under the warehouse block (BO-01, cross-check; DF-05 gives 3,712, see §5); a returned piece's decision ~3.6 screens down
  (WH-04). The order panel of a cancelled order opens on a live payment box, the cancel notice last at y 1352 (OR-07). Leads of 110 to
  184 characters (VS-19). Setting names for the programmer above the houses (PR-26, WD-23) and in Marketing's messages (BO-28); a
  setting under 33 orders at y 10,423 (OR-23); a banner taking a third of a form (MO-21); 388 px of 780 left for the job card
  (PR-19). 34 of 62 places carry at least one tab strip (visual P5).
- **Rule:** on 360 × 780 the first useful row starts by y 400: one title line, one navigation line (tabs or place, not both), one
  filter line; the lead behind «ⓘ»; settings, rare blocks and notes for the programmer never above the work; a panel opens on the
  part that fits the record's state.
- **Design-system part:** the warehouse's «ⓘ» (#229), `.na-sheet` for the place («📍 كل الأماكن ▾»), `.na-chips` on one sliding
  line, `details.na-fold`.
- **Touches what he approved:** the warehouse's parts, their order and the strip (#202 C3, 3 Dec; #229) and the places' look (W-82,
  W-90, 3 Dec): **changes what he approved** if the place row or the parts' order moves. The four daily parts of «الحسابات» (#67 small
  calls C, F): **changes what he approved** (MO-13). The books row (#229 point 4, #186): touched. The warehouse cards in «الموافقات»
  (W-53, W-71, 3 Dec) were placed there; their ORDER on the page was never decided (DF-05). Extends #229's «ⓘ» to other screens.

### C5. Everything at once, for everyone

The cause in one line: lists open on all records since the start, panels show every section in every state, and a role's home
shows other roles' work, so pages are long and the role's own few rows are buried.

- **Findings (21):** VS-10, VS-18, DF-13, IA-12, DF-23, IA-22, DO-15, IA-30, OR-08, OR-12, PR-04, PR-12, DO-13, BK-07, BK-18, BK-26,
  BO-12, BO-13, BO-18, MO-12, WH-16.
- **Screens and numbers (screens tall at 360, atlas):** «سجل النشاط» 55.66 (475 lines, BO-13); «كل الطلبات» 13.7, a card 325 px,
  2.4 orders a screen, finished and test orders first (VS-10, OR-08); «الإنتاج» 10.8 to 11.24, 8,389 px, one order's pieces in four
  groups with the order view ~8 screens down (PR-04, PR-12, DO-13); «الخزنة والبنوك» 10.76, 8,348 px, «ⓘ حدود الموافقة» at y 8,190
  (BK-07); «الفريق والصلاحيات» 8.2 (BO-12); «إعداد الدفاتر» 6.4 (BK-18); «الإحصائيات» 5.5 to 6.9 (MO-12); «المرتبات» 4 screens with
  the advance form always open (BK-26); the order panel 2.1 to 3.1 in every state (OR-12); the product editor's first group 2.6 with a
  42-row code table (BO-18). Roles: Management's «اليوم» 18 cards over 3.64 screens, the first step of the work 13th (DF-13, IA-12);
  Operations 3 of 13 cards are stock he cannot act on (DO-15); Finance's home opens with production counts (VS-18, DF-23, IA-22) and
  sees the board's red badge with nothing to do (IA-30); a returned piece gets the full stock card (WH-16).
- **Rule:** a list opens on what this role acts on now, the rest one chip away; a row is at most three lines on a phone; a page holds
  at most about 3 phone screens before «اعرض أكتر»; a panel shows the sections of the record's current state first and folds the
  rest; a role's «اليوم» shows only cards that role can act on.
- **Design-system part:** `.na-row` (three lines), `.na-chips`, `details.na-fold`, `.na-pages`, `.na-need`.
- **Touches what he approved:** the «اليوم» card sets (#67 body, 29 Nov; #240 C2, 3 Dec) and the two running-low cards (#202 C17, 3 Dec):
  **changes what he approved** where cards move between roles. The «الأرقام» line for "all who see orders" (`8a828da`, 30 Nov; #129,
  1 Dec) against "Finance only money" (#67, 29 Nov): two approvals that pull apart (§5). The groups of «الإنتاج» (#240 C2; open
  conflict §7.1 of the digest): show him both. Rows ending with «افتح الطلب» (#67, #74): **changes what he approved**.

### C6. The same part is drawn several ways

The cause in one line: screens built by several chats each drew their own tabs, chips, tiles, type sizes, boxes, decision pairs and
empty / loading / failed lines, so the same thing looks different from screen to screen, and the phone rules (44 px, no sideways
scroll) are kept on some and not others.

- **Findings (37):** VS-03, VS-14, VS-15, VS-16, VS-17, VS-20, VS-21, VS-25, IA-20, IA-25, IA-26, BO-19, BO-27, BK-15, BK-29, BK-30,
  MO-22, MO-23, OR-06, OR-22, OR-26, PR-25, WH-17, WH-26, WD-09, WD-13, WD-14, WD-19, WD-20, WD-21, WD-22, WD-28, WD-29, WD-30, WD-38,
  DO-18, DO-21.
- **Screens and numbers:** tabs four looks, chips three plus a pink ring on «الإنتاج» (VS-15, VS-21); tiles four components, numbers
  in up to five colours (VS-14); 8 to 14 font sizes in a first screen, median 10, and 60 of 62 places with five or more texts under 13 px
  (VS-16); boxes three deep on «الموافقات», «الشيكات», the item card (VS-20); targets under 44 px: the item card 131, «الإنتاج» 34,
  «قائمة الشراء» 34 (atlas), payables 32 to 39 px (MO-23), 27 px phone link (OR-22), 25 px report lines (BK-30), 15 px link (PR-25),
  22 px tick (BO-27), 38 × 29 cells (WH-17, VS-17); «استلام» 453 px wide at 360 for Management and Finance (VS-03 cross-check);
  a failed load said five ways (WD-13), four of them with no next step (BK-15, MO-22, OR-26, WH-26); loading six ways (WD-30); 147 empty
  lines, 37 with a next step (WD-14); delete four words (WD-19), take back four verbs (WD-09), formal nouns beside verbs (WD-20), formal
  pills (WD-21); raw dates and two digit systems (WD-22, WD-38, DO-21); quotation marks and spellings (WD-28, WD-29); one icon for two
  screens (IA-25); one chip that leaves the screen (IA-26); a picture viewer with no ✕ (OR-06); stage boxes 2 + 2 + 1 (VS-25).
- **Rule:** one part per job (one tab part, one filter-chip part, one tile part, one decision pair, one failed / empty / loading line
  with a next step), the 7-step type scale with nothing under 12 px, every target at least 44 px on a phone, no page wider than its
  screen. Check: count distinct versions of each part on a screen = 1.
- **Design-system part:** `.na-chips`, `.na-num` (number in `--ink`, tint only on the tile that needs attention), `.na-panel`, the card
  13 c "couldn't load, try again" line (his yes, 4 Dec, design task). **Needs the design system specialist:** one tab part distinct from
  filter chips (`.na-tabs`, design-system §5 #11) and the 7-step type scale (§5 #16).
- **Touches what he approved:** one tab pattern changes one of two approved answers for long tab rows (digest §7.3: arrows #183 /
  #229, against three tabs and «المزيد» #186 / #229 point 4): **changes what he approved**, show him both. The 44 px and no-sideways rules
  are his (`SCREENS-BRIEF.md`, 29 Nov): restoring them changes nothing he approved.

### C7. One fact shows different numbers or different names on different screens

The cause in one line: each screen counts and names things its own way (and some sentences are not updated when the state moves),
so the same order, job, stock line or sum reads differently from one screen to the next and the eye has to reconcile them.

- **Findings (64):** counts: IA-03, DO-06, DF-12, PR-07, WH-11, BO-04, MO-02, MO-06, DF-03, IA-04, DO-05, BK-16, DF-21, OR-13;
  states and stale sentences: OR-03, WD-02, OR-01, WD-01, DO-09, OR-11, DF-17, DO-16, WH-02; names: WD-06, OR-17, BK-23, MO-24, MO-05,
  DF-02, MO-10, BK-01, WD-03, WD-04, WD-05, WH-14, DF-18, PR-20, PR-21, PR-22, WH-20, WD-33, WD-07, WD-08, WD-15, WD-16, PR-08, WD-18,
  IA-10, IA-24, BO-23, DO-28, WD-17, WD-24, WD-25, WD-26, WD-27, WD-31, WD-34, WD-35, WD-36, WD-37, WD-39, DF-24, WH-21.
- **Screens and numbers:** the table in §2 (23 facts). The worst on the main line of the work: 14 against 9 on «اليوم» (row 1), 1
  against 4 late (row 2), the order's stage in two word sets (row 11), «الطلب مستني يتبعت» on delivered orders (row 12), cards that open
  a list with another number (row 9; DF-03 cross-check: 2 and 3 both open the same 7).
- **Rule:** one fact has one name and one count everywhere: a card's number equals the count on the list it opens; a state's word comes
  from one list for chips, rows, panel and search; a sentence that describes a state changes when the state changes; two different
  counts get two different names.
- **Design-system part:** none: this is the words specialist's glossary and the main chat's counting. The design only shows one
  label per fact.
- **Touches what he approved:** the order chips' words (#67, 29 Nov) and the «طلبات جديدة» card (#240 C2, 3 Dec) keep their words;
  the payment box's sentence is his (card 4 row 4, #259, 4 Dec): hiding it after the send changes none of his words. The two views of
  profit are approved (D-4, 1 Dec): label them, do not merge them. «POD-1004» (#77) and his maker wording (30 Nov) are the target.

### C8. One record or one control lives in two or three places

The cause in one line: the same record is listed, counted or edited on more than one screen (often one per chat that built it),
so the screens repeat each other and then drift apart.

- **Findings (19):** IA-01, DF-11, BO-03, WH-01, BK-05, IA-09, BK-06, BK-13, BK-14, BO-16, BO-17, BO-09, IA-08, MO-08, MO-11, PR-10,
  DO-08, IA-21, OR-16.
- **Screens and numbers:** stock: the hidden «المخزون» still opened by three «اليوم» cards and the gift dialog, with its own count,
  waste and new item (IA-01, DF-11; a count there turned 82 into 125, IA-01 cross-check); each product's own piece count beside the
  warehouse's (BO-03); the old issue beside the hand-over slip, badge «صرف ٦» (WH-01, confirmed). Money: where the money is, in four
  places (IA-09, BK-05); the same records in «الإيصالات» and «الخزنة والبنوك», 80+ rows, 10.7 screens (BK-06); the approval limit set
  from three screens (BK-13); partners' money in two (BK-14); sales and profit on «الإحصائيات» and «الأرباح» with other words, chips
  (5 against 6) and counts (MO-11); selling prices in the editor and in «الأسعار والتكاليف» (BO-16). Makers: «المطابع والورش» on four
  screens plus a group of «الإنتاج», one house over three screens (IA-08); a house's data on a screen Finance cannot open (MO-08); the
  same jobs in «الإنتاج» and the board with two rules and two wordings (PR-10, DO-08). Reports in four places (IA-21). Two search boxes
  on one screen (OR-16). Pausing in the row, in «الإتاحة» and in the log group (BO-17); six to seven Save bars per product (BO-09).
- **Rule:** each record has one home where it is listed and changed; every other screen shows a one-line summary that links there; one
  setting, one control.
- **Design-system part:** `.na-panel` (open the record's home in place), a link row (`.na-row` with «←»).
- **Touches what he approved:** the board of its own (#122, `37b51b0`, 30 Nov), «الفلوس» with «الموردين…» and «الخزنة والبنوك»
  (`780817d`, 29 Nov), ONE «الحسابات» with the books (#142, 1 Dec), «المخزون» hidden for whoever sees «المخزن» (W-19, 2 Dec), the
  limit behind «ⓘ حدود الموافقة» (#75), Save in view (#67): **changes what he approved** wherever a screen loses its list. Finishing the
  no-printing-in-house plan (W-93, #202 C14, 3 Dec) removes the old issue (WH-01) without changing an approval.

### Summary of the causes

| cause | findings | where it bites most (atlas, 360) |
|---|---|---|
| C1 buttons on every row | 7 | «الإنتاج» 27 main + 5 dark; «المنتجات» 49 dark |
| C2 loudest button not the next step; three main looks | 17 | «الموافقات» 5 decision styles; order panel ship live on 12 unshipped orders |
| C3 colour and tags mark the normal, repeat the obvious | 17 | «الإنتاج» 12 pill pairs; «عند المطابع والورش» 13 text colours, 15 fills |
| C4 what is not today's work comes first | 22 | «المخزن» first row y 658 to 1232; «الموافقات» y 2,254 |
| C5 everything at once, for everyone | 21 | «كل الطلبات» 13.7 screens; «الإنتاج» 10.8; «سجل النشاط» 55.7 |
| C6 the same part drawn several ways | 37 | 4 tab looks, 3 chip looks, 4 tiles, 8 to 14 sizes; item card 131 small targets |
| C7 one fact, different numbers or names | 64 | «اليوم» 14 / 9; late 1 / 4; order stage in two word sets |
| C8 one record in two or three places | 19 | «المخزون» hidden but opened; four money places; three house screens |
| **placed** | **204 of 313** | |

---

## 4. Findings that fit none of my causes (109)

These are about "easier" (steps, taps, batches, Back, search) or "more organized" (who gets which card, the menu, missing states), or
they are faults of the work itself (a wrong count saved, a refusal at the end), not clutter or unevenness.

BK-02, BK-03, BK-04, BO-02, DF-01, DO-01, DO-03, IA-02, IA-05, IA-06, MO-01, MO-03, MO-04, OR-04, OR-05, PR-01, PR-02, PR-03, WH-03,
WH-05, BK-08, BK-10, BK-17, BK-20, BK-21, BO-05, BO-06, BO-07, BO-08, BO-10, BO-11, BO-20, DF-04, DF-06, DF-07, DF-08, DF-09, DF-10,
DF-14, DF-15, DF-16, DO-07, DO-11, DO-12, DO-14, DO-17, DO-19, DO-24, IA-07, IA-11, IA-13, IA-14, IA-15, IA-16, IA-17, IA-18, IA-19,
MO-09, MO-18, MO-25, OR-09, OR-10, OR-14, OR-15, PR-09, PR-11, PR-13, PR-14, PR-15, PR-16, WH-07, WH-12, BK-19, BK-27, BK-28, BK-31,
BO-22, BO-25, BO-26, DF-19, DF-22, DF-25, DO-20, DO-22, DO-23, DO-25, DO-26, DO-27, IA-23, IA-27, IA-28, IA-29, MO-17, MO-20, MO-26,
MO-27, MO-28, OR-18, OR-19, OR-20, OR-21, OR-27, PR-17, PR-24, WD-32, WH-18, WH-19, WH-24, WH-25.

Two of them touch "cleaner" at the edge and are left out on purpose: PR-15 (a lead that promises prices the screen does not hold; a
wrong promise, not clutter) and BK-17 (accountant words with no gloss; plain words, not repetition).

---

## 5. Where the reports contradict each other

1. **Filled buttons on «الإنتاج».** VS-01: 28, up to two filled per row. PR-12: 22 main-action buttons. Atlas: 27 main + 5 dark
   (Management), 22 (Operations). Cross-check of VS-01: 32 for Management (27 orange + 5 dark); two filled on only 5 of 23 rows,
   Management only; Operations never sees two. The cross-check supports 32 for Management and 22 for Operations: the reports counted
   different roles.
2. **Is the «الإنتاج» row approved?** VS-01: "partly" (only the dark «اصرف», wh-4). Cross-check: he approved "Buttons as now" for
   these rows (#251, 4 Dec): the cure changes an approval. The cross-check wins.
3. **«المنتجات» rows.** BO-14 marks its proposal "changes what he approved (the row with Edit and Pause)". VS-09 says the pause button
   on the row breaks #67 small call B («وقف البيع» in the row's «⋯», 29 Nov), so moving it restores an approval. The digest supports
   VS-09 (§1 CA). Neither was cross-checked.
4. **The override on «الموافقات».** VS-04 "changes what he approved? No". Cross-check: stronger: the approved picture (ni-w4a, 3 Dec) had
   both buttons outlined; the build made «خليها علينا» dark, and one tap moved the cost to us with no question and no Undo.
5. **«مستني يتبعت» 14 against 9.** VS-02 and visual P8 send it to the words specialist as "pieces against jobs". IA-03 and DO-06,
   both cross-checked: a counting fault; both count pieces, the extra 5 are pieces of unpaid orders. The cross-check wins: 9 is right.
6. **The paid order's sentence.** OR-01 says "not approved"; WD-01 marks it approved. Cross-check: the sentence is his (card 4 row 4,
   live #259, 4 Dec); showing it after the send is the fault.
7. **Finance's «الأرقام» line.** VS-18: "No: he approved Finance only money (#67)". DF-23: "yes: «الأرقام» one line (#129, 1 Dec)".
   IA-22: "Yes: «الأرقام» for all who see orders (`8a828da`, 30 Nov)". The digest holds both approvals (§1 SH). Two of his decisions
   pull apart: show him both, do not pick (his rule, 30 Nov).
8. **«الموافقات», where the team's requests start.** BO-01: y 2,254 at 360 (cross-checked, same numbers). DF-05: y 3,712 of 5,518
   (not cross-checked; another state of the data after its own walk). The cross-check supports BO-01's.
9. **«الموافقات», how many wait.** BO-04: 9 on «اليوم», 9 on the menu, 7 on the page (team only). IA-03's cross-check: the page holds 7
   (4 team + 3 warehouse) and the badge goes 6 → 7 after the page is opened. Not settled.
10. **The warehouse home's first to-do.** VS-11 / visual P5: y 763 (Management). WH-08: y 684. Neither cross-checked; possibly the same
    page with a different tile count. Not settled.
11. **Running low.** IA-01: counted four ways. Cross-check: three (7 items, 10 items with a low size, 26 lines). WH-11 gives the same
    three plus the «اليوم» cards' 2 + 4 + 1.
12. **Money totals.** BK-05: 117,695 against 118,410 (715 apart). IA-09: «خلاصة الفلوس» is 215 over «اليوم» (the sub-box). IA-03's
    cross-check calls the money pair wrong: two labels, two totals, the sub-box named on screen. The reports disagree on the figure;
    the cross-check says the screens explain it.
13. **The job row after a send with the slip.** DO-16: the row still says «جاهز للصرف». WH-02's cross-check: not seen (two roles, two
    orders, after 1.5 s and after reload). DO-16 was not cross-checked. The cross-check does not support the stale row.
14. **Cards that open the whole list.** IA-02: nine cards. Cross-check: eight.
15. **Printer-only texts.** WD-03: nine texts. Cross-check: eight in its table, six seen on screen, two more it missed.
16. **The sideways page.** VS-03: the receipt form is wider than the screen, for every role. Cross-check: one line in the bill-matching
    table does not wrap (`admin-warehouse-in.js:446`); Management and Finance only; the storekeeper's page is fine.
17. **The job panel's send form.** PR-05 (a "standardize"). Cross-check: drop it; its first half is DO-03 (a fault: the panel jumps to
    its top 0.17 s after opening, new since #261) and its second half is DO-04, which the cross-check calls a design question, not a
    fault (`admin.js:1323` does it on purpose).
18. **«اليوم» card counts.** VS-02, DF-13 and IA-12 agree on 18 / 13 / 10. VS-02's cross-check: these are each role's full set, live
    only because the test data holds every state; a real day shows fewer.
19. **The ship button on an unpaid order.** VS-05: two main actions, the payment's pale. OR-02: two red buttons. Cross-check: "two red"
    is Management's and Finance's view only, and the payment button is really off until an amount is typed; for Operations the shipping
    form is the only main action.

---

## 6. Summary

Of 313 findings, 204 fit eight causes of clutter and unevenness; 109 are about steps, places or faults and belong to the other two
readings. The single biggest cause by count is C7 (64): one fact reads differently on different screens, which no visual tidy-up
can fix: it needs one count and one word list. The biggest cause by what the eye meets is C1 + C2 (24 together): the buttons on every
row and a loud button that is not the next step, worst on «الإنتاج», «المنتجات», «الموافقات» and the order panel, all on the main line
of the work. C3 to C5 (60) say the same thing from three sides: colour that does not rank, the work pushed below navigation and notes,
and every record shown to every role. C6 (37) is what happens when six chats draw their own parts; two of its cures need the design
system specialist (a tab part and the type scale). None of the eight needs a new colour or a new style; the ones that change an approval
are marked with what, when and where.
