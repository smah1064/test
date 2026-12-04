# Area BK: the books inside «الحسابات», and «الخزنة والبنوك»

Task 2026-12-04-admin-panel, audit BK (UX designer). 4 Dec 2026. Code at commit `f62fd22`. Test data: the final golden
data, copied to my own folder, server on port 4417 (stopped). Pictures: `shots/books/` (WebP, scale 1, all under
150 KB). Walk logs: `/tmp/claude-0/s/648517087483/scratchpad/admin/books/{probe,jobs,jobs2,jobs3}.log`.
Atlas rows used: `atlas/metrics.json` places `accounts`, `accounts--home|boxes|receipts|cheques|payroll|partners|reports|setup`, `cash`.
Short names: `bk` = `public/js/i18n-admin-books.js`, `fin` = `public/js/i18n-admin-finance.js`, `af` = `public/js/admin-finance.js`.

Who this is for: the Finance person («الحسابات», sara in the test data), who is not an accountant, and Management
(«الإدارة», mona). Operations, Catalogue, Marketing and the storekeeper have no money screen (atlas: no row for them;
`verify/process-stock-money.md` R2).

---

## 1. What I covered, and what I could not

| Screen / part | Finance 360 | Finance 1366 | Mgmt 360 | Mgmt 1366 | English 360 | States reached |
|---|---|---|---|---|---|---|
| «الحسابات» landing (both tab rows) | walked | shot 60 | walked | atlas | atlas | normal |
| «خلاصة الفلوس» | walked | shot 61 | walked | atlas | shot 57, text | normal; after jobs (below zero, monthly expense due) |
| «الصناديق الفرعية» | walked | atlas | walked (review, reject, new box) | atlas | atlas | normal; reject dialog; Finance without review buttons |
| «الإيصالات» | walked (new, search, open) | shot 62 | walked (cancel) | atlas | atlas | normal; found by search; cancel dialog |
| «الشيكات» | walked (new, deposit, clear, bounce) | shot 63 | atlas | atlas | atlas | normal; "couldn't load" (shot 51) |
| «المرتبات» | not in her tabs (Management only, as decided) | — | walked (approve, pay-all offer, past month, advance) | atlas | atlas | draft, approved, empty past month |
| «الشركاء والأصول» | not in her tabs | — | walked (drawing, new asset form) | atlas | atlas | normal |
| «التقارير» | walked (4 reports, Excel) | atlas | atlas | atlas | atlas | normal |
| «إعداد الدفاتر» | not in her tabs | — | walked (lock month, monthly expense, expense type, asset) | atlas | atlas | normal; locked |
| «الخزنة والبنوك» | walked (transfer, count, deposit/withdraw, over limit, below zero) | shot 64 | walked | atlas | text | normal; waiting row; below zero; "couldn't load" (shot 52) |

Could not, or did not:
- **Loading state**: never caught (the atlas's `loadingSeen` is false everywhere here; local answers are too fast).
- **Photos** on receipts, cheques and box spends: not uploaded (would need files). The payslip PDF and its WhatsApp link: not opened.
- **The sub-box holder's side** («صندوقي» on «اليوم»): not walked (it is «اليوم», area SH); I walked Management's review of it.
- **Year close** and **«ابدأ الدفاتر من جديد»**: read on screen, not run (destructive; the data has no finished year).
- **Long names**: no extra-long names typed; the longest test names (e.g. «شيك دفعناه لـ مالك المحل (إيجار ديسمبر، تجريبي)») wrap onto 2 lines on 360 without cutting (atlas `cutOff` 0 on every row).
- **Past payroll months**: the test data's employees start today (`from: 2026-12-04`, API read), so October and November show no lines. I judged only the wording of that state.
- English at 1366: not looked at.
- A false alarm I dropped: a toast «تاريخ البداية بعد تاريخ النهاية» seen in my first script came from my own mistyped field; checked a second way (visible toasts only, jobs2.log): not on screen.

---

## 2. The jobs (phone 360 × 780, Arabic, real taps)

Start point: «اليوم», signed in. Taps include every field tapped and each pick from a list (2 taps). "Scrolls" = screens
scrolled to reach the next control. Taps on the fixed bottom bar are not scrolls.

| Job | Role | Taps | Screens | Fields typed | Must remember / look up | Exceptions walked | The hard spot |
|---|---|---|---|---|---|---|---|
| F1 Morning: what the books wait for (cheques due) | Finance | 2 | 2 | 0 | That cheques are not on «اليوم»; that «الحسابات» opens on «الأرباح», not the books | one cheque 5 days late | Nothing on «اليوم»; «مستني منك» is 1 screen down (y=986). Shot 30 |
| F2 Record a cheque we received | Finance | 14 | 2 + form | 6 + 1 pick of 57 | Which "account" a customer's cheque belongs to («١٣٥٠ · لينا عند الغير») | — | «الشيكات» is behind «المزيد»; the 9-field form; the account list starts with suppliers (shot 04) |
| F3 Cheque deposited, then cleared | Finance | 7 | 2 | 0 | — | — | Smooth: date and bank asked, filled in (shot 53) |
| F3x A deposited cheque bounces | Finance | 5 | 2 | 0 | — | bounced | Smooth; the row then offers «كلّمهم» (atlas) |
| F4 Receipt by hand, money in (empty boxes sold) | Finance | 6 (8 to change the account) | 2 | 2 | An account number if not «إيرادات تانية» | — | No "from whom" field: the receipt prints «استلمنا من: —» (jobs3.log) |
| F5 Transfer Vodafone Cash → bank, with a fee | Finance | 9 | 1 | 2 + 2 picks | — | fee | Fine |
| F6 Count the cash place (short) | Finance | 4 | 1 | 1 | — | short by 206 | Fine: the form shows the book amount; the row says «عجز ٢٠٦ ج.م.» (shot 64) |
| F7 Find one customer's payment (order 1029) | Finance | 4 | 2 | 1 | That only «الإيصالات» has a search; «الخزنة والبنوك» has none | — | On the cash screen it is one row among 80+ (10.7 screens) |
| F8 Transfer more than InstaPay holds | Finance | 8 | 1 | 1 + 2 picks | — | more than there is | No question; InstaPay at −700 (shot 39); flagged only later on «خلاصة الفلوس» |
| F9 Excel for the accountant, last month | Finance | 4 | 2 | 0 | — | — | Fine |
| F10 A withdrawal over the limit | Finance | 8 | 1 | 1 + 2 picks | — | over the limit | Fine: the button becomes «ابعت للإدارة»; a grey row on top (shot 40) |
| M1 Review two box spends (approve one, reject one) | Management | 8 | 3 | 1 (reason) | That spends wait at all: not on «اليوم», not in «الموافقات» (jobs.log M1b) | rejected | «راجعهم» lands on the top of «الصناديق الفرعية»; the spends are 2 screens lower (shot 41) |
| M2 Open a sub-box for a team member | Management | 10 | 2 | 2 + 1 pick | — | — | Fine |
| M3 December payroll: days and pieces, approve, pay | Management | 10 | 2 | 2 | — | a rejected box spend taken off a salary (85) | The approve question says 12,500; 17,980 was booked (shots 44, 45) |
| M4 Give an advance | Management | 11 (counted on screen, not saved) | 2 | 1 + 2 picks + a 20 px radio | — | — | «+ سلفة» at the top scrolls to a form at the bottom of a 4-screen page |
| M5 A partner takes money | Management | 7 | 2 | 1 | — | — | Fine; also possible from «الخزنة والبنوك» by Finance |
| M6 Lock November | Management | 5 | 2 | 0 | — | — | 5 screens down in «إعداد الدفاتر»; locks at once, no question (shot 48) |
| M7 Cancel a receipt made by mistake | Management | 7 | 2 | 1 | — | cancelled | The dialog's two buttons: «الغي الإيصال» / «إلغاء» (shot 49) |
| M8 Add a monthly expense; it comes due | Management | 11 | 2 | 2 + 1 pick | — | — | 4 screens down in «إعداد الدفاتر»; then it shows in «مستني منك» with «أكّد» (shot 50) |

Short lines: F1 2 taps / 2 screens; F2 14 / 2; F3 7 / 2; F4 6 / 2; F5 9 / 1; F6 4 / 1; F7 4 / 2; F9 4 / 2; F10 8 / 1;
M1 8 / 3; M3 10 / 2; M5 7 / 2; M6 5 / 2; M7 7 / 2.

On Management's phone every books job starts with 4 taps of travel («المزيد» → «الحسابات» (the sheet scrolls) → books
«المزيد» → the tab): «الحسابات» is not on Management's bar (approved, #67), and the books open on the daily row.

---

## 3. Screen by screen (phone first; numbers from the atlas at 360 Arabic unless said)

Columns: height in screens; things to tap in the first screenful; main-action buttons (filled); smallest tap target.

**Frame of «الحسابات» on a phone.** Title, then row 1 «البيع والمصاريف» (4 tabs, folded to one 48 px line while a
books tab is open, #186), then row 2 «الدفاتر» with a «جديد» badge: three tabs and «المزيد ▾» (`admin-books.js:43`:
«خلاصة الفلوس», «التقارير», «الإيصالات», then the open one). The content starts at about y=250. At 1366 both rows show
whole: 4 tabs, then 8 books tabs on two lines with «إعداد الدفاتر» alone on a third, three tagged «الإدارة بس» (atlas
mgmt 1366 #45). Finance lands on «الأرباح» with BOTH rows open (shot 02): 8 tab buttons before any content.

| Screen | Finance | Management | What is on it, in order |
|---|---|---|---|
| «الحسابات» landing («الأرباح») | 3.98 · 20 · 0 · 44 px | 3.83 · 20 · 0 · 44 | the two rows; Finance's lead about approvals; period chips; paid / unpaid; sales and profit; by product; gifts; orders; Excel (area MD) |
| «خلاصة الفلوس» | 3.34 · 12 · 0 · 40 | 4.05 · 12 · 1 («راجعهم») · 40 | 4 tiles (all the money, the month's profit with each partner's share, waiting for review, cheques due); «الفلوس فين؟» (each place again + sub-boxes + total); «مستني منك» (one row per item, one button); «ديسمبر في سطور» (income lines); «الدفاتر الجديدة جوه «الحسابات»»: 8 big cards (Finance 5) repeating the tabs, about 1,000 px |
| «الصناديق الفرعية» | 2.64 · 13 · 0 · 44 | 2.74 · 15 · 2 («+ صندوق جديد», «مفتوح ↓») · 44 | the limit line «أي مصروف لوحده فوق ٥٬٠٠٠ …» + «غيّر الحد»; the boxes table; the open box (received, spent, left, waiting, owed); chips الكل / مستني / اتعتمد / اترفض; spends with «✓ اعتمد» / «✕ ارفض» (Management only) |
| «الإيصالات» | 4.51 · 25 · 1 («+ إيصال بإيدك») · 44 | 4.49 · 25 · 1 · 44 | chips (all, in, out, by hand, waiting); period chips; Excel, new; search; 19+ cards of 132–159 px (all of them at once) |
| «الشيكات» | 2.37 · 16 · 1 («+ شيك جديد») · 44 | 2.35 · 16 · 1 · 44 | lead; tabs received / paid; Excel, new; 4 state totals; two ⏰ strips; cards 134–219 px with the next action on each |
| «المرتبات» | — | 3.95 · 17 · 1 · 20 px (radio) | month chip + past months; «+ سلفة», «+ موظف», Excel; 4 totals; a draft line; one card per person with 2–3 boxes to type; total and «اعتمد الشهر»; the advance form always open; 3 notes |
| «الشركاء والأصول» | — | 2.70 · 14 · 1 · 44 | the line «الصفحة دي للإدارة بس»; each partner (capital, share of each month, balance today, «+ سحب», «+ رأس مال»); machines with «+ أصل جديد» |
| «التقارير» | 1.98 · 23 · 1 («Excel للمحاسب») · 25 px (a row link) | 1.97 · 23 · 1 · 25 | 4 report buttons; print, Excel; period chips; a note on how the books count; the report (each line opens its records) |
| «إعداد الدفاتر» | — | 6.44 · 16 (60 in all) · 2 · 44 | opening balances (still editable, 10 fields) and «✓ متوازن»; the limit; 14 expense types; monthly expenses; lock months; year close; «قيد يدوي» (debit / credit); «⚠ ابدأ الدفاتر من جديد» |
| «الخزنة والبنوك» | 10.70 · 24 · 0 · 44 | 10.76 · 25 · 0 · 44 (EN 11.01, 37 px) | total; 4 place cards each with «جرد»; 7 chips; «تحويل بين مكانين», «إيداع / سحب», «جرد»; every movement since 5 Oct (80+ rows, no search, no period); «ⓘ حدود الموافقة» at the very bottom (y=8190). At 1366: 6.86 screens |

Dialogs measured on the phone (fields): cheque 9 (shot 04, scrolls); receipt by hand 6; transfer 6; deposit / withdraw 5;
count 4 (shows «المفروض حسب الدفتر»); new box 4; new employee 7; partner drawing 4; new asset 6; monthly expense 5;
expense type 2. Cheque deposit / clear / bounce: 1–2, prefilled.

---

## 4. Findings

| id | screen / part | kind | what (one line) | evidence | roles | severity | effort | changes what he approved? | proposal |
|---|---|---|---|---|---|---|---|---|---|
| BK-01 | «الخزنة والبنوك», movement rows | wording | Every payment to a printer or workshop is tagged «مورد» (e.g. «دفعة لـ مطبعة النخبة DTF …» · «مورد»), against his supplier / printer rule | `af:2680` uses `fin.tag.supplier` for every party; `fin:358`; atlas `finance/360/ar/39-cash.json` y=1837–1886, 2324–2373, 2937–2986 | Finance, Mgmt | high | small | no | Tag by kind: «مطبعة/ورشة» for houses (the cheque form already says «(مطبعة/ورشة)»), «مورد» for sellers |
| BK-02 | «المرتبات», «اعتمد الشهر» question | fault | After typing days and pieces, the question says «١٢٬٥٠٠ ج.م. بتتحسب مرتبات الشهر ده» but 17,980 was booked (net 16,895) | shots 44 and 45; API `/books/payroll?month=2026-12` totals.gross 17980; `admin-books-payroll.js:104-105` asks with the totals loaded before the save | Mgmt | high | small | no | Reload the month after saving the typed boxes, then ask with the new total (and the net) |
| BK-03 | «اليوم» ↔ books «مستني منك» | move | What the books wait for reaches nobody's home: Finance's «اليوم» has no card for cheques due or late (one 5 days late), Management's none for box spends to review or monthly expenses to confirm, and «الموافقات» holds neither | atlas `finance/360/ar/01-today.json` and `management/360/ar/01-today.json` (no شيك / صندوق); jobs.log M1b; shot 30 | Finance, Mgmt | high | medium | no («اليوم» cards, #67, stay) | One «اليوم» card per kind in «مستني منك» (cheques due, spends to review, monthly expenses), opening that item |
| BK-04 | «الشيكات», «+ شيك جديد» | shorten | 9 fields; «على حساب مين» is a list of 57: suppliers, printers and workshops, then 47 numbered accounts; no customer; a RECEIVED cheque defaults to the first supplier; «الاسم (من أو لمين)» asks who again | probe.log F-cheque-new; jobs.log F2 (57 options); shot 04; `admin-books-cheques.js:126-149` | Finance | high | medium | no | Received: «من مين» = a search over customers, companies and parties, defaulting to «عميل أو شركة» (1350); paid: suppliers and houses; account numbers behind «حساب تاني»; one name field |
| BK-05 | «خلاصة الفلوس», «الخزنة والبنوك», «الصناديق الفرعية» | merge | Three places talk of money boxes with two different totals: cash 117,695 («الإجمالي في كل الأماكن», without sub-boxes) vs books 118,410 («الفلوس كلها النهارده», with them); «الفلوس فين؟» repeats the four place balances; a place «الخزنة (كاش)» sits inside a screen «الخزنة والبنوك» | jobs2.log EN text; shot 64 vs shot 57 | Finance, Mgmt | medium | small | no | Balances live on «الخزنة والبنوك» only, its total line adding «+ صناديق فرعية ٧١٥»; «خلاصة الفلوس» keeps one total line that opens it |
| BK-06 | «الخزنة والبنوك» list and «الإيصالات» | merge | The same money records are listed twice, drawn two ways: receipts have search, period, Excel and receipt numbers; the cash list has none of them (80+ rows, 10.7 screens on a phone) and shows no receipt number | atlas cash 10.70 screens, receipts 4.51; dumps `39-cash`, `32-accounts--receipts` | Finance, Mgmt | medium | medium | no | One movement list (search, period, place chips, receipt no. on each row); the other screen links to it |
| BK-07 | «الخزنة والبنوك» | disclose | Every movement since 5 Oct at once: 8,348 px on a phone; «ⓘ حدود الموافقة» is the last thing on it (y=8190) | atlas `cash` rows; dump `39-cash` y=8190 | Finance, Mgmt | medium | small | no (the limit stays behind «ⓘ», #75) | This month first, «أقدم» on demand; period and search as in receipts; «ⓘ حدود الموافقة» beside the three buttons |
| BK-08 | «الإيصالات», «+ إيصال بإيدك» | shorten | «عن (الحساب)» is a list of 50 numbered accounts (default «٤٥٠٠ · إيرادات تانية»); no "from / to whom" field, so the printed receipt reads «استلمنا من: —» | jobs.log F4; jobs3.log RECEIPT VIEW; shot 55 | Finance, Mgmt | medium | small | no | Plain choices first («دخل تاني», «سداد من عميل أو شركة», «سلفة رجعت», …), numbers behind «حساب تاني»; a «من مين / لمين» field |
| BK-09 | «خلاصة الفلوس» «راجعهم» → «الصناديق الفرعية» | shorten | «راجعهم» opens the boxes tab at its top; the spends to approve are 2 screens lower, below a dark full-width button «مفتوح ↓» that names a state | shot 41; jobs.log M1 («✓ اعتمد» at y=1542); `bk:297` | Mgmt | medium | small | no | Land on the waiting spends; the toggle reads «شوف المصروفات ↓» / «اقفل»; the approve buttons are the main actions |
| BK-10 | «خلاصة الفلوس» tile, the box card | wording | Finance reads «مستني مراجعتك ٧٨٥ ج.م.» and «مستني مراجعتك (٢)» but cannot review (no buttons) | atlas `finance/360/ar/31-accounts--home.json` y=468, `34-accounts--boxes.json` y=1055; jobs2.log (0 approve buttons) | Finance | medium | small | no | For roles without review: «مستني مراجعة الإدارة» |
| BK-11 | books row on a phone | reorder | The three shown are «خلاصة الفلوس», «الإيصالات», «التقارير» for everyone: monthly reports always in view, while Finance's dated work («الشيكات») and Management's («الصناديق الفرعية», «المرتبات») sit behind «المزيد» | `admin-books.js:43` `PHONE_FIRST`; shots 02, 03; jobs: F2 and M1 each spend 2 taps on «المزيد» | Finance, Mgmt | medium | small | touches #229 point 4 (3 Dec): keeps "three and «المزيد»", changes WHICH three | Per role: Finance «خلاصة الفلوس», «الشيكات», «الإيصالات»; Management «خلاصة الفلوس», «الصناديق الفرعية», «المرتبات» |
| BK-12 | «خلاصة الفلوس», end | remove | «الدفاتر الجديدة جوه «الحسابات»»: 8 cards of 112–123 px (5 for Finance) repeat the tabs just above, one only to say «زي ما هي في الصف الأول … مفيش حاجة بتتكتب مرتين» | dumps `31`/`45-accounts--home` y=1826–2427 / 1990–2996; atlas mgmt 1366 #45 | Finance, Mgmt | medium | small | no record in the digest | Remove; keep the one useful fact («ميزان المراجعة متوازن ✓») as a line under «ديسمبر في سطور» |
| BK-13 | the approval limit | merge | One number is set from three screens: «الخزنة والبنوك» «ⓘ حدود الموافقة» → «غيّر الحد», «الصناديق الفرعية» «غيّر الحد» (it jumps to setup), «إعداد الدفاتر» «حد الموافقة قبل الدفع» | probe.log M-box-limit; `fin:48`, `bk:283`; `verify/process-stock-money.md` 2F M4 | Mgmt | medium | small | changes what he approved (the limit behind «حدود الموافقة» on «الخزنة والبنوك», 29 Nov, #75) | Set it in «إعداد الدفاتر» only; elsewhere the same sentence as words with a link |
| BK-14 | partner money | merge | Money a partner puts in or takes out is recorded in two places: «الشركاء والأصول» (Management only) and «الخزنة والبنوك» → «إيداع / سحب» «الإدارة حطت / سحبت فلوس: …» (Finance too, saved at once) | probe.log F-cash-io options; jobs.log M5 then cash row «الإدارة سحبت فلوس: عزت» (shot 64); `verify/process-stock-money.md` 2A.2 line 11 | Finance, Mgmt | medium | small | no | One place; see question 1 |
| BK-15 | every books tab; «الخزنة والبنوك» | state | When loading fails: a books tab shows its title over a blank page and a red toast that goes away, no «حاول تاني»; the cash screen shows a line, no button | shots 51, 52 | Finance, Mgmt | medium | small | no; it is card 13 c (his yes, 4 Dec, not built) | The card 13 c pattern in place of the content: what failed, «حاول تاني» |
| BK-16 | profit on «الأرباح والطلبات» vs «خلاصة الفلوس» | wording | Two names and two figures for the month's result: «صافي الربح ١٣٬٨٢٩» vs «مكسب ديسمبر … −٧٬٥٩٥» / «صافي المكسب»; «المصروفات» 300 vs 9,300; the reason is written only on «التقارير» | dumps `27-accounts` y=1236, `31-accounts--home` y=306, `33-accounts--reports` y=563 | Finance, Mgmt | medium | small | no: both views stay (D-4, 1 Dec) | One word for both («صافي الربح»), each with one line saying what it counts and a link to the other |
| BK-17 | words a non-accountant meets | wording | Accountant words with no plain gloss, against the glossary's own rule (`docs/accounting/glossary.md:3-5`): «الميزانية» alone, «دفتر الأستاذ», «ميزان المراجعة متوازن ✓» on the home, «حق الشركاء», «الأرباح المحتجزة», «الأصول الثابتة», «إهلاك»; account numbers in Finance's forms; «مدين / دائن» in «قيد يدوي» | dumps `33`, `45`, `51`, `52`; jobs.log F2, F4 | Finance | medium | small | no | Plain word first, as the glossary says («الميزانية (اللي لينا واللي علينا)»); numbers only in the ledger and Excel |
| BK-18 | «إعداد الدفاتر» | reorder | 6.4 screens mixing once-only (opening balances, still open for editing at the top: «لو حفظت تاني بتتغير»), monthly (lock, monthly expenses: 4–5 screens down) and rare (manual entry, start again) | atlas `accounts--setup` 6.44; jobs.log M6 (5 scrolls), M8 (4) | Mgmt | medium | medium | no | Monthly first; opening balances shown as a read-only summary with «عدّل»; manual entry and «ابدأ من جديد» last, folded |
| BK-19 | «إعداد الدفاتر», «اقفل» | state | Locking months happens on one tap, no question, the list pre-set to last month; nothing says what it blocks until after | jobs.log M6 (toast «اتقفل», no dialog); shot 48 | Mgmt | low | small | no | Ask once: «تقفل لحد نوفمبر ٢٠٢٦؟ مفيش حركة بتاريخه هتتسجل لحد ما تفتحه» |
| BK-20 | month end | other | No list of the month's end: count each place, confirm monthly expenses, match houses' invoices, approve and pay salaries, Excel, lock: spread over 2 screens and 4 tabs, in no order | `process-money.md` M29; `verify/process-stock-money.md` 2F M5 | Finance, Mgmt | medium | medium | no | A short «آخر الشهر» list on «خلاصة الفلوس», each line ticked by itself when done and opening its place |
| BK-21 | «الخزنة والبنوك», transfer / payment | state | A place can be driven below zero with no question (InstaPay −700); the warning comes only later, on «خلاصة الفلوس» | shot 39; jobs.log F8; `verify/process-stock-money.md` 2F M8 | Finance, Mgmt | medium | small | no (D-60 is the main chat's choice) | Ask before saving, as the books' forms already do («البنك فيه … كفاية ✓») |
| BK-22 | «الخزنة والبنوك» | remove | «جرد» five times on one phone screen (one per place card, one in the toolbar asking the place again) | shot 11; dump `39-cash` controls | Finance, Mgmt | low | small | no | Keep the per-card «جرد»; drop the toolbar one |
| BK-23 | «الخزنة والبنوك» rows | standardize | Orders read «طلب #١٠٣٣»; every other screen says «POD-1033» | `af:760` `ref = '#'+n`; shot 11 | Finance, Mgmt | low | small | no («POD-1004» form, #77) | Use the same order number form |
| BK-24 | «الإيصالات» rows | wording | 15 of 19 rows end with «لوحده» (= made by itself), which reads as "alone" | `bk:423`; dump `32-accounts--receipts` | Finance, Mgmt | low | small | no | Show only «بإيدك» on hand-made ones; nothing on the rest |
| BK-25 | cancel a receipt | wording | The question's two buttons are «الغي الإيصال» and «إلغاء» | shot 49; `bk:461` | Mgmt | low | small | no | «سيبه» for the dismiss |
| BK-26 | «المرتبات», advance | disclose | «+ سلفة» at the top scrolls to an advance form always open at the bottom of a 4-screen page; its two choices are 20 × 20 px radios | jobs.log M4; atlas payroll minTap 20 (EN 17) | Mgmt | low | small | no | Open it as a dialog like «+ موظف»; whole-row choices of 44 px |
| BK-27 | «المرتبات», past months | wording | «الشهور اللي فاتت ▾» lists next month («يناير ٢٠٢٧»); a past approved month with no lines says «لسه مفيش موظفين: ضيف اللي بيقبضوا» with «+ موظف» | `admin-books-payroll.js:41`; shot 47 | Mgmt | low | small | no | «شهور تانية ▾»; for a past month «مفيش مرتبات متسجلة للشهر ده» |
| BK-28 | counts | wording | «١ صناديق فرعية», «١ صناديق، ٢ مستنيين مراجعة»; English "1 cheques" | dumps `31`/`45-accounts--home` y=355, 1922; jobs2.log EN | Finance, Mgmt | low | small | no | Singular forms («صندوق فرعي واحد», "1 cheque") |
| BK-29 | books row at 1366 | other | 8 books tabs wrap to 2 lines under row 1's 4, «إعداد الدفاتر» alone on a third line; «الإدارة بس» tags on 3 tabs | atlas `management/1366/ar/45-accounts--home.webp` | Mgmt | low | small | no | Set-up as a «⚙» at the row's end; the tag only where Finance could wonder |
| BK-30 | «التقارير» rows; «الصناديق الفرعية» | standardize | Report lines are 25–28 px tall links (e.g. «إيجار» 25 × 28); «غيّر الحد» is a 45 px wide text link | dump `33-accounts--reports` controls; `48-accounts--boxes` | Finance, Mgmt | low | small | no (44 px controls, 29 Nov) | Whole report row tappable at 44 px |
| BK-31 | «+ شيك جديد» | state | The form's «النوع» can be switched to «اللي دفعناها» inside it, but its lead and its default account stay those of the tab it was opened from | `admin-books-cheques.js:131-133` | Finance | low | small | no | Drop «النوع» from the form (the tab says it), or redraw the form when it changes |

Count: high 4 (BK-01 to BK-04), medium 16 (BK-05 to BK-18, BK-20, BK-21), low 11.

---

## 5. What works well and must stay

1. **The cash count** (F6, 4 taps): the form shows what the book says («المفروض حسب الدفتر»), and the row says the
   difference in words and colour («عجز ٢٠٦ ج.م.»). Shot 64.
2. **Over the limit is said, not hidden** (F10): the save button itself becomes «ابعت للإدارة», the toast says what was
   sent, and a grey row «مستني موافقة الإدارة» sits on top, out of the totals (#75). Shot 40.
3. **The cheque's life on its card**: one next action per state («اتودع» → «✓ اتصرف» / «✕ رجع»), date and bank
   pre-filled, «كلّمهم» on a bounced one, alerts 3 days ahead with the bank checked («البنك فيه … كفاية ✓»). Shots 53, 54.
4. **«مستني منك» on «خلاصة الفلوس»**: each item a row with one button («راجعهم», «افتح», «أكّد»), and a place below
   zero explained in plain words with «شوف حركته». Shot 50 and jobs2.log.
5. **«ابدأ الدفاتر من جديد»**: last on its page, Management only, lists what is wiped and what never is, makes a backup
   first, asks for typed words. And a rejected box spend asks the reason and says the consequence (shot 42).

Also good: «التقارير» (four reports, a period, print and one Excel; every line opens its records); payroll after
approval («ادفع» per person and «ادفع لـ ٤ الباقيين، ١٦٬٨٩٥»); hand receipts that keep their number when cancelled.

---

## 6. Questions only the owner can answer

Checked against `study/decisions-digest.md` (sections 1 BK, 3, 4, 7) and `CLAUDE.md`: none is answered there.

1. **May Finance record a partner putting in or taking out money?** Today the partners' page is yours only, but Finance
   can do the same from «الخزنة والبنوك» → «إيداع / سحب», saved at once (BK-14). Recommendation: **no**, the partners'
   lines only from «الشركاء والأصول» (Management). This is the money map's question 2 (`verify/process-stock-money.md`
   2A.2): ask it once, from one chat.
2. **On a phone, may the three books tabs differ by role?** Finance: «خلاصة الفلوس», «الشيكات», «الإيصالات»; you:
   «خلاصة الفلوس», «الصناديق الفرعية», «المرتبات». Keeps your "three and «المزيد»" (#229 point 4, 3 Dec), changes which
   three (BK-11). Recommendation: **yes**.
3. **Set the approval limit in one place only («إعداد الدفاتر»)**, shown elsewhere as a sentence with a link? Changes
   where «غيّر الحد» sits on «الخزنة والبنوك» (#75, 29 Nov) (BK-13). Recommendation: **yes**.

---

## 7. Three ways to reorganize this part

**A. "What waits for me" first.** «خلاصة الفلوس» becomes the books' inbox: «مستني منك» at the top, the month-end list
(BK-20), one total line; the 8 cards and the repeated balances go (BK-05, BK-12). Each «مستني منك» kind is also an
«اليوم» card (BK-03), landing on the item (BK-09). Saves: F1 2 → 1 tap and no scroll; M1 8 → 5 taps, 3 → 1 screens,
about 5 → 1 scrolls; the home from 3.3–4 screens to about 1.5.

**B. One money book.** «الخزنة والبنوك» keeps the place cards and its three actions, and its list becomes THE movement
list with the receipts' search, period and place chips and the receipt number on each row; «الإيصالات» keeps only the
hand receipts and the printed copy (BK-06, BK-07, BK-22, BK-23). Saves: F7 from "know where to search" to 2 taps on the
screen already open; the cash screen from 10.7 to about 2 screens on a phone; one list drawn one way.

**C. By how often.** The books row in the order of the work: daily («خلاصة الفلوس», «الشيكات», «الإيصالات»,
«الصناديق الفرعية»), monthly («المرتبات», «التقارير», with the lock moved next to them), set-up behind «⚙» («إعداد الدفاتر»,
«الشركاء والأصول») (BK-11, BK-18, BK-29); the forms ask for people, not account numbers (BK-04, BK-08). Saves: F2 14 → 10
taps (no «المزيد», no account hunt); F3 and F3x −2 taps each; M6 5 → 0 scrolls; M3 −2 taps on Management's phone.
