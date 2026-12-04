# Area WH: «المخزن» (the warehouse), its parts, and the decision on a returned piece

Task 2026-12-04-admin-panel. UX designer, 4 Dec 2026, about 13:30–14:15 Cairo. Code at `f62fd22`
(`git rev-parse --short HEAD`; the brief names `13c7d58`, this is later and includes #261).

## 1. What I covered, and what I could not

**Running copy:** my own copy of the final golden data, port 4414, stopped at the end. Six walk scripts with real taps
(`locator.tap`, phone context 360 × 780, touch on), each saving a picture per step and a step log:
`/tmp/claude-0/s/648517087483/scratchpad/admin/warehouse/walk1.js` … `walk6.js` (helpers `lib.js`). Pictures:
`shots/warehouse/<job>-<nn>-<state>.m360.ar.webp` (41 files, all under 150 KB; named by job instead of screen number so
each walk reads in order). Inventory and measurements of every part at 360 and 1366 come from the atlas
(`atlas/metrics.json`, dumps in `…/scratchpad/admin/atlas/out/<role>/<width>/<lang>/`).

| Screen / part | Storekeeper | Operations | Finance | Management | 360 | 1366 | Arabic | English | States reached |
|---|---|---|---|---|---|---|---|---|---|
| «الرئيسية» (home) | walked | atlas | atlas | atlas | yes | atlas | yes | atlas (Mgmt) | full, slip waiting, after a hand-over |
| «الأصناف», item card, returned pieces, new item | walked | atlas | walked (new item) | atlas | yes | atlas | yes | atlas | search, card, cell tapped, returned-piece filter and card, new-item form |
| «استلام» (receive, customer return) | walked | atlas | atlas | atlas | yes | atlas | yes | atlas | draft, filled, saved, «من غير فاتورة» |
| «صرف» (issue, supplies, packaging) | walked | atlas | atlas | atlas | yes | atlas | yes | atlas | supplies to a house saved |
| «المطابع والورش» (slips) | walked | – | atlas | atlas | yes | atlas | yes | atlas | slip waiting, handed over, back with one spoiled |
| «جرد» (counts, waste) | walked | atlas | atlas | atlas | yes | atlas | yes | atlas | spot count partly saved, differences waiting, waste form open |
| «قائمة الشراء» | walked | atlas | atlas | atlas | yes | atlas | yes | atlas | full list, WhatsApp tapped |
| «ملصقات QR» | walked | not allowed (no tab) | atlas | atlas | yes | atlas | yes | atlas | sizes unfolded |
| «التقارير» (4–5 tabs) | atlas | atlas | atlas | atlas | atlas | atlas | yes | atlas | each tab |
| «التحويلات» (10th tab, several places) | atlas | atlas | atlas | atlas | atlas | atlas | yes | atlas | list |
| Send with the blanks slip (in «الإنتاج») | – | walked | – | – | yes | – | yes | – | sent, slip waiting |
| Returned piece: decision; «الموافقات» | – | – | – | walked | yes | – | yes | – | waiting, kept |

**Not covered, and why:** a «couldn't load» state (read in code only: §3, WH-21); offline; the places page
«⚙️ الأماكن» and a transfer walk (another area's places work; atlas only); Finance matching a receipt to a bill (read
in `verify/process-stock-money.md` S14 only); printing and the QR camera (no printer or camera in the sandbox; `print`
stubbed); the WhatsApp message itself (the popup is blocked offline); English and 1366 were not walked, only taken from
the atlas; Catalogue and Marketing have no «المخزن» (no menu item), so their "not allowed" state is the menu itself.

## 2. The jobs, counted at 360 × 780 (from «اليوم» after sign-in; a pick from a list = 2 taps)

| Job | Role | Taps | Screens / panels | Fields typed | Must remember or look up | Exceptions walked | The hard spot |
|---|---|---|---|---|---|---|---|
| SK1 See today's work | storekeeper | 1 | «اليوم» → «المخزن» | 0 | That «اليوم» holds nothing for him | – | «اليوم» shows only «صندوقي», «مرتبي», «آخر تعديلاتك» (`sk1-01`); in «المخزن» the first to-do starts at y 604, its button under the bar (`sk1-02`) |
| SK2 Receive a bill's goods | storekeeper | 6 | 2 (home → «استلام» with the bill chosen) | 3 | Nothing (blind count, good) | less, more (entered «من غير فاتورة»), wrong item (add by search) | Success message lands inside a new «مسودة» for the next bill (`sk2-02`); no field for pieces arrived damaged |
| SK3 Hand over a slip after Ops sent the job | storekeeper | 3 | 2 (home → «المطابع والورش») | 0 | That the job was sent (only the home row says so) | – | «سلّم» twice; the tab has no count; right after, the return form for the same slip shows under it (`sk3-02`, `sk3-03`) |
| SK4 Count our blanks back from a house | storekeeper | 5 (+1 to slide the strip) | 2 | 1 (of 4 per line) | That the parcel came back: nothing tells him | spoiled 1 → charged to the house at once | «استلم منهم» opens the printed slip first; the four fields are ~1.5 screens down (`sk4-02-ws-back-open`) |
| SK5 Give production supplies to a house | storekeeper | 9 | 2 | 1 | Which house; which of 13 supplies (not filtered by house) | – | The form is ~3 screens down «صرف», under the order cards (`sk5-02-bulk-open`) |
| SK6 This week's spot count | storekeeper | 8 (+1 strip) | 2 | 5 | – | two differences → wait for Management | «جرد» is the 7th of 10 tabs, off screen |
| SK7 Record waste with us | storekeeper | ≈9 (form opened, not saved) | 2 | 2 (qty, reason) + photo | – | – | Waste lives at the bottom of «جرد» (y 1642) (`sk7-01`) |
| SK8 A customer's return | storekeeper | ≈6 (form opened) | 2 | 1 (order number) | The order number, from the parcel | – | Inside «استلام», ~2 screens down |
| SK9 How many of X are on the shelf | storekeeper | 5 | 3 (list, card, cell) | 1 | – | – | Size × colour cells 38 × 29 px (`sk9-04`) |
| SK10 Send the to-buy list to a supplier | storekeeper / Finance | 3 (+1 strip) | 2 | 0 | Who orders (nobody named) | – | List is 7.8 screens for 26 lines |
| OP1 Send a job with its blanks slip | Operations | 5 | «الإنتاج» → send panel (≈4,100 px) | 1 (agreed day) | The day agreed by phone | – | After the send the job row still says «جاهز للصرف» (`op1-04`) |
| M1 Decide a returned piece | Management | 2 | «اليوم» → «الموافقات» | 0 | What the piece looks like (no picture) | keep; waste is one tap, final | The card is ~3.6 screens down the page it opens (`m1-02` vs keep at scrollY 2843) |
| M2 Approve a count difference | Management | 3 | «المزيد» → «الموافقات» | 0 | – | – | Works; the gaps that "do not wait" sit in the same list |
| F1 Add a new blank | Finance | 4 to the form + ≈14 fields | 3 («المزيد» → «المخزن» → «الأصناف» → form) | 2–6 | Shelf in each of 3 places | – | 1,800 px form; kind is a saved choice (good) |

## 3. Screen by screen (phone numbers from the atlas, 360 Arabic: height in screens · things to tap in the first screenful · dark main-action buttons · smallest target)

- **Header and strip (every part).** «المخزن» (h1), the part's name again (h2) with «ⓘ», «📍 مكانك: المخزن» (the main place is
  also called «المخزن»), then the strip: 10 tabs for the storekeeper, Finance and Management (with «التحويلات»), 9 for
  Operations (no «ملصقات QR»). At 360 only 3 tabs show (strip 1,099 px wide; walk1 log), with ‹ › arrows; at 1366 all ten fit
  on one row. Management also has a place switcher (4 chips) and «⚙️ الأماكن» above the strip. Badges: «استلام», «صرف»,
  «التحويلات», «جرد», «قائمة الشراء»; never «المطابع والورش» for a waiting slip (`admin-warehouse.js:48`).
- **«الرئيسية».** 4 tiles (items, running low, lines to buy, ours at houses; Mgmt/Finance add the stock value), «مطلوب
  النهارده» (one row per to-do with one button), «قرب يخلص» (6 rows), «بتوعنا عند المطابع والورش», «آخر الأذونات»; Management
  also «مرتجعات مستنية قرارك» at y 3,163. SK 5.3 · 17 · 2 · 44; Mgmt 6.6 · 23 · 3 · 34.
- **«الأصناف».** Search with scan, kind chips with counts («الكل», «خامات سادة», «مستلزمات إنتاج», «تغليف», «منتجات جاهزة
  (مرتجعة)», «قرب يخلص», «بيتشترى مع الطلب»), item rows. «+ صنف جديد» for Finance/Management only. SK 5.9 · 27 · 0 · 40.
  Item card: tiles (shelf, reserved, available, in transit, at houses), the size × colour grid, legend, supply mode, last 5
  moves. SK 3.9 · 21 · 1 · 29 (cells 38 × 29); Mgmt 5.7 screens, 131 targets under 44 px. The returned piece's card is the
  same card (in-transit tile, supply mode, limits, "no moves yet") (`sk12-02`).
- **«استلام».** «إذن استلام» (supplier, bill, who received, blind-count note, lines, add item, photo, «احفظ مسودة» /
  «سجّل الاستلام», what happens after), «مرتجع من عميل», «وصلت ومستنية فاتورة», «فواتير بضاعتها لسه ماوصلتش كلها», «آخر أذونات
  الاستلام». SK 4.7 · 20 · 1 · 32 (the ✕ beside each line is 32 × 32).
- **«صرف».** «على كارت الإنتاج» (order cards with «اصرف ٣», «اصرف برضه»), «إذن صرف» (who took it, «سجّل الصرف»), «اتصرف بدون
  إذن», «صرف مستلزمات إنتاج» / «صرف تغليف» / «رجوع مستلزمات», «آخر أذونات الصرف». SK 5.7 · 19 · 5 · 40.
- **«المطابع والورش».** «إيصالات مستنية تتسلّم» (when any), «بتوعنا عند المطابع والورش» grouped by house with «استلم منهم» /
  «الإيصال», a line saying the hand-over is made from the send, «آخر الإيصالات». SK 2.3 · 19 · 1 · 44.
- **«جرد».** 4 tiles (spot count, next full count, differences waiting, first full count), the open count's lines (blind),
  «بعد ما يتسجل», «هالك» with its form and the last waste, then «الجرد» list with «جرد جديد» (70 × 44, y 2,104). SK 3.4 · 19 · 0 · 44.
- **«قائمة الشراء».** Chips (all, for paid orders, running low), «اطبع», a rule box, per supplier «ابعت القايمة واتساب» and a
  quantity field per line. SK 7.8 · 24 · 0 · 40; 29 targets under 44.
- **«ملصقات QR».** Sheet type, search, item rows with «المقاسات والألوان (٤٢) ▾». «🖨️ اطبع» is dark before anything is chosen.
  SK 5.6 · 27 · 2 · 40.
- **«التقارير».** Tabs «حركة صنف», «هالك المطابع والورش», «الراكد», «ورقة الجرد» (+ the value report for Finance/Management).
  SK 3.8 screens; Finance's first tab 16 screens; «ورقة الجرد» 42 (SK) and 123 (Finance) screens at 360.
- **«التحويلات».** Refill suggestions first (all «شراء» lines today), then transfers with chips. SK 3.5 · 18 · 0 · 40.
- **«الموافقات» (Management).** «المخزن: مستني قرارك»: count differences (per line and all), house gaps marked «مش مستني قرار»,
  a transfer's gap, then «مرتجعات مستنية قرارك» far down.

## 4. Findings

| id | screen / part | kind | what (one line) | evidence | roles | severity | effort | changes what he approved? | proposal |
|---|---|---|---|---|---|---|---|---|---|
| WH-01 | «صرف», home to-do, production row | remove | Blanks of made jobs can still leave by the old issue («على كارت الإنتاج», «اصرف ٣», OUT «صرف للإنتاج», takers), beside the hand-over slip; the badge «صرف ٦» and the home row «٦ قطعة مدفوعة مستنية صرف للإنتاج · اصرف» push it daily, even for jobs already at a house («بيتطبع دلوقتي», POD-1019) | atlas `storekeeper/360/ar/05-warehouse--out.webp` (top cards); `sk3-01-home`; server `/warehouse/out` lists POD-1014 and POD-1019 at a printer; `docs/no-inhouse/plan.md` §3.2 point 3 | storekeeper, Ops (cover), Mgmt | high | medium | No: finishes his plan (W-93, #202 C14, 3 Dec) | Blanks of made jobs leave only on the slip. Take the order cards, «إذن صرف» for jobs and the home row out; «صرف» keeps supplies, packaging and plain or returned pieces |
| WH-02 | Send ↔ «المطابع والورش» ↔ «الإنتاج» | standardize | After Ops sends with a slip, three places disagree: the job row still says «📦 على الرف ١١، محجوزين ليه ٣ · جاهز للصرف»; «آخر الإيصالات» lists WS-0004 as a done hand-over «أحمد … −٣» while the card above says «مستني حسن يسلّمه»; the tab shows no count | `op1-04-sent` and walk5 log; `sk3-02-hand1`; `admin-warehouse.js:48` (tab badge counts only `workshopsDue`) | Ops, storekeeper | high | small | No | One state everywhere: the job row «إيصال مستني يتسلّم»; the slip row marked waiting with no −3 until «سلّم»; the tab counts slips waiting |
| WH-03 | «المطابع والورش», home | state | Nothing tells the storekeeper a job came back from a house; Ops marks it back in «الإنتاج»; a spoiled or missing blank is charged only when he happens to count | `verify/process-stock-money.md` 1D row 5, H5; `src/warehouse-routes.js:404-477` (no such to-do); walk SK4 | storekeeper | high | medium | No | A home row «رجعت من المطبعة/الورشة: عِدّ خامتنا» with «استلم» opening the count form, raised when Ops presses «استلمناها» (order of the two steps: process-stock question 2) |
| WH-04 | Returned piece: «اليوم» → «الموافقات»; «المخزن» home | shorten | The decision card is ~3.6 screens down the page the «اليوم» card opens (under count differences and gaps that "do not wait"), and also 4 screens down «المخزن»'s home; it shows no picture of the piece; «هالك» is one tap, final, no confirm | `m1-02-returns-open` (lands at top), keep at scrollY 2,843 (walk6 log); `admin-warehouse-decide.js:356-364`; atlas Mgmt home y 3,163 | Mgmt | high | small | No | The card opens straight on the returns; show the piece's design picture; «هالك» asks once («تعمل RT-… هالك؟»); one place for the decision |
| WH-05 | No undo for most moves | state | A receipt, an issue, a supplies or packaging note, a house return and a customer return cannot be cancelled or edited; only a hand-over, transfer and count can | `verify/process-stock-money.md` 1C; `src/roles.js:354`, `:388`, `:402`; walk SK2: no cancel on IN-0005 | storekeeper, Finance | high | medium | No | «الغي» on the person's own note the same day (before Finance matches it), else a «تصحيح» note that waits for Management |
| WH-06 | Strip of parts | reorder | 10 tabs, 3 visible at 360; his daily parts «المطابع والورش» (6th) and «جرد» (7th) are off screen; the order is not the order of his day; «التحويلات» shows to a storekeeper of one place | walk1 log (`visible: الرئيسية، الأصناف، استلام`); `sk3-02`; atlas strips | storekeeper | medium | small | Yes: the parts and their order (#202 C3, 3 Dec, picture wh-1) and the sliding strip (#229, 3 Dec) | Daily first for the storekeeper: الرئيسية · استلام · المطابع والورش · صرف · جرد, then the rest; or 4 tabs + «المزيد» as the books (#229 point 4) |
| WH-07 | «اليوم» for the storekeeper | state | A person who is only a storekeeper lands on «اليوم» with no warehouse work on it (petty cash, payslip, my changes) and must tap «المخزن» every time | `sk1-01-today-after-signin`; walk1 log | storekeeper | medium | small | No record he saw this role's «اليوم» (digest SH) | Put «مطلوب النهارده» (the same rows) as his «اليوم» card, each row opening its form |
| WH-08 | «المخزن» home, first screenful | reorder | The first screen is title, part name, place line, strip and 4 number tiles; the first to-do button starts at y 684, under the bar; two tiles say 26 side by side («قرب يخلص», «سطر في قائمة الشراء»), and the «قرب يخلص» list repeats «قائمة الشراء» | `sk1-02-wh-home`; atlas `storekeeper/1366/ar/02-warehouse.webp` | storekeeper, all | medium | small | Touches the home as drawn (wh-1, #202 C3) | «مطلوب النهارده» first; the tiles fold to one quiet line; drop the repeated list |
| WH-09 | «صرف» → «صرف مستلزمات إنتاج» | move | The supplies form is ~3 screens down «صرف», under the order cards, «إذن صرف» and «اتصرف بدون إذن»; 9 taps, 3 scrolls | `sk5-01`, `sk5-02-bulk-open` (scrollY 2,103) | storekeeper | medium | small (with WH-01) | No | With WH-01 done it is the top of «صرف» |
| WH-10 | «المطابع والورش» → «استلم منهم» | reorder | Opens the printable slip first; the four count fields are ~1.5 screens below; «✕ الغي التسليم ده» on the same screen; right after «سلّم» the return form for the slip just handed out shows | `sk4-02-ws-back-open` (fields at y 1,337–1,493, walk2 log); `sk3-03-hand2` | storekeeper | medium | small | Touches picture wh-5 (#202 C3) | Form first, slip behind «الإيصال»; show the return form only when the job is back; cancel behind a "more" control |
| WH-11 | "Running low", three numbers | standardize | Home 26 (lines), item chip «قرب يخلص ١٠» (items), Management's «اليوم» «خامات سادة قربت تخلص ٢» + «مستلزمات إنتاج ٤» + «تغليف ١» | `sk1-02`, `sk9-01`; walk6 log (m1 «اليوم»); `verify` S9 | all | medium | small | Touches the two running-low cards (#202 C17, 3 Dec): they stay, the count changes | One rule and one unit (lines), the same words, each opening «قائمة الشراء» |
| WH-12 | «استلام» exceptions | state | No field for pieces that arrived damaged from the supplier; more than the bill enters silently at list price, told to a person who sees no prices («منهم ٧ من غير فاتورة لسه (بسعر القائمة…)») | `sk2-02-receive-saved`; `i18n-admin-warehouse-in.js` has no damaged text | storekeeper, Finance | medium | medium | No | «وصل بايظ» per line, sent to Finance as a supplier return; the success line in quantities only («٧ زيادة عن الفاتورة: الحسابات هتراجعهم») |
| WH-13 | «استلام» after saving | state | The success message sits inside a fresh «مسودة» for the next bill (the form jumps to INV-G-0092); the toast says it again; a new unsaved form already reads «مسودة» | `sk2-02-receive-saved` | storekeeper | medium | small | No | A done panel: «اتسجل IN-0005», «اطبع ملصقات», «استلم الفاتورة التانية»; «مسودة» only once kept |
| WH-14 | «صرف», «الإنتاج» words | wording | «مدفوع · مستني الطباعة», «مدفوع · بيتطبع دلوقتي», «جاهز للصرف», «صرف للإنتاج» still say we print or issue to our production; #259 changed the rest to «مستني يتبعت» | `i18n-admin-warehouse-out.js:14-15`; `i18n-admin-warehouse.js:141` (`wh.todo.toIssue`); `op1-04-sent` | storekeeper, Ops | medium | small | No (#259 did this elsewhere) | «مستني يتبعت», «عند المطبعة/الورشة»; the job row «إيصال الخامة السادة: مستني يتسلّم / اتسلّم» |
| WH-15 | «قائمة الشراء» | disclose | 26 lines take 7.8 screens; each line repeats «مفيش زيادة في أي مكان», «📍 المخزن», «كل الأماكن: متاح…»; 29 targets under 44 (qty fields 110 × 40) | atlas `storekeeper/360/ar/09-warehouse--buy.webp`, metrics | storekeeper, Finance | medium | small | Touches wh-7 (#202 C3) | One line per item: name · need · quantity; the rule once in the supplier's header |
| WH-16 | Returned piece in «الأصناف» | remove | Its card is the full stock card: in-transit tile, supply mode «بنخزّنه» and who may change it, place limits, "no moves yet" though it came back on an RT | `sk12-02-returned-card` | storekeeper, Mgmt | low | small | No | A short card: from which order, its cost, kept on (date) by Management, gift yes/no, «اعمله هالك» |
| WH-17 | Item card grid | standardize | Size × colour cells are 38 × 29 px (minTap 29; 131 targets under 44 for Management) | `sk9-04-cell-tapped`; metrics `stock-item-card` | all | low | small | Touches wh-2 | Cells at least 44 tall, or one row per colour that opens its sizes |
| WH-18 | Waste | move | Waste with us is recorded at the bottom of «جرد» (y 1,642), not where the damage is found (an item, the home) | `sk7-01-waste-open` | storekeeper | low | small | Touches wh-6 (#202 C3) | «سجّل هالك» also on the item card and as a home action |
| WH-19 | «صرف مستلزمات إنتاج» | other | The supply list is the same 13 items for every house (DTF film offered to the embroidery workshop) | walk3 log (`sk5`, options) | storekeeper | low | small | No | Put the supplies the house used last first |
| WH-20 | Words: printer only | wording | «المطبعة» alone where workshops are meant too: «تكلفتها … + المطبعة {house}» on the returned-piece card; «استخدمها بدل ما تتبعت للمطبعة»; «بيتصرف بالرول للمطبعة» | `i18n-admin-warehouse-count.js:14` (`wh.dec.r.cost`); `i18n-admin-warehouse-out.js:24` (`wh.out.readySame`); `i18n-admin-warehouse-items.js:168` (`wh.items.f.notePh`) | Mgmt, storekeeper | low | small | No | «المطبعة/الورشة» in all three |
| WH-21 | Words: three kinds | wording | One tag «مستلزمات وتغليف» for a note that is either production supplies to a house or packaging to our packing (and «مستلزمات» without «إنتاج») | `i18n-admin-warehouse.js:83` (`wh.note.bulk`); walk3 log «BLK-0005 \| مستلزمات وتغليف» | all | low | small | No | Two tags: «مستلزمات إنتاج» and «تغليف». Every other warehouse text keeps the three kinds apart (grep, §4 note) |
| WH-22 | Header of every part | remove | Three lines before the strip: «المخزن», the part's name again, «📍 مكانك: المخزن» (the place shares the screen's name) | `sk1-02-wh-home` | storekeeper, Ops | low | small | Touches wh-1 | The strip shows the part; one line «المخزن · مكانك: …» |
| WH-23 | «التحويلات» | reorder | Opens with refill suggestions that today are all «شراء» lines (the to-buy list again) before the transfers | atlas `storekeeper/360/ar/06-warehouse--tr.webp` | storekeeper, Mgmt | low | small | Touches pl-pictures (W-85) | Transfers first; suggestions folded, shown only when a place has spare |
| WH-24 | «إذن صرف» takers | other | «استلم» offers «يارا», who has no password yet and cannot sign in | server `/warehouse/out` `takers` (walk notes) | storekeeper | low | small | No | Only active members |
| WH-25 | English | wording | Item names stay Arabic in English («تيشيرت سادة قطن · White XL») | atlas `management/360/en/15-warehouse` | all (English) | low | medium | No | An English name per item (Finance types it in «صنف جديد») |
| WH-26 | Load failure | state | If the warehouse fails to load, the part stays «بيحمّل…» with an error toast only; no try again in place | `admin-warehouse.js:413`, `:545` | all | low (planned) | small | Already planned: card 13 c (4 Dec) | Part of card 13 c |

Note on the three kinds (owner's rule, 3 Dec): a grep of every `public/js/i18n-admin-*.js`, `src/i18n.js` and
`public/admin.html` for «خامة»/«خامات» not followed by «سادة», and for "material(s)" in English values, finds no text
that breaks it; the keys named `material` say «الصنف» / "Stock item" or «الخامة السادة» / "Blank". What is left is WH-21.

## 5. What works well and must stay

1. **Blind counts and blind receiving**: «عِد اللي قدامك، مش اللي في الفاتورة» and «الرقم اللي في السيستم مش هيظهر لك»; the
   storekeeper sees no prices (`sk2-01-receive-filled`, `sk6-01`).
2. **«مطلوب النهارده»**: one row per thing to do, a plain sentence, one dark button that opens the right form with the right
   bill chosen (SK2 is 6 taps end to end) (`sk1-02`).
3. **The slip in the same send** (#261): Operations does one action, the button says what happens («إرسال مع إيصال الخامة
   السادة (٣ قطع)»), the slip names who hands over, and the printed slip carries the day back and the charge rule (`op1`, `sk3-03`).
4. **A gap at a house is charged to it at once**, and Management's card says the amount, where it went and the one way to change
   it («خليها علينا») (walk6 log).
5. **Every move is a numbered note with a name and a time**, and every saved item has a kind chosen from three
   («خامة سادة», «مستلزمات إنتاج», «تغليف»), with kind chips and counts in «الأصناف» (`f1-02-new-item`, `sk9-01`).

Also good: 44 px tabs and buttons in most parts; scan beside every search; the «.whm» look is consistent inside the warehouse.

**The «.whm» family, as facts for the designers (approved 3 Dec, not faults):** its own colour set under `.whm`
(`--ink #171a21`, own red, amber, green, blue, `--brand #ca3d1a`) and a 14.5 px base (`public/css/admin-warehouse.css:5`);
the parts are bordered 12 px-radius buttons, the open one filled dark, counts in a yellow pill (`:9-12`), while «الحسابات»
and «التسويق» use the shared tab strip; cards are 14 px radius (`:16`); its first screenful uses 13 font sizes against 10
on «الحسابات» and «التسويق» (atlas `fontSizesFirst`); main actions are dark buttons (`btn-dark`), not the dashboard's primary
colour (atlas `primary` = 0 on almost every part).

## 6. Questions only the owner can answer (checked against the digest: none answered)

1. **May the storekeeper's phone show his five daily parts first (home, receive, printers & workshops, issue, count) and
   the other five behind «المزيد»?** Recommendation: yes. Changes the strip he approved (#202 C3 and #229, 3 Dec).
2. **Should a person who is only a storekeeper see his «مطلوب النهارده» as his «اليوم» card?** Recommendation: yes (no new
   menu item; the same rows).
3. (Already asked by the process check, `verify/process-stock-money.md` 1E question 2; not repeated, listed here so it is
   asked once: who takes a returned parcel first, the storekeeper's count or Operations' check. WH-03 depends on it.)

## 7. Three ways to reorganize this part

**A. The strip follows the day.** Storekeeper: الرئيسية · استلام · المطابع والورش · صرف · جرد · «المزيد ▾» (الأصناف, قائمة
الشراء, التحويلات, ملصقات QR, التقارير); Finance and Management keep «الأصناف» and «قائمة الشراء» up front. Saves the slide
tap in SK4, SK6, SK10 (1 each) and the hunt for a tab that is off screen. Small.

**B. The home is the inbox.** «مطلوب النهارده» becomes the whole first screen (with "came back from a house", WH-03), each
row opening its form as a full-screen sheet; tiles fold to one line; the same rows are the storekeeper's «اليوم» card.
Saves SK1's tap, one «سلّم» in SK3 (3 → 2), SK4's tab and slip scroll (5 → 3 taps), and Management's 4 scrolls in M1 if
the returns card opens on the returns. Medium.

**C. Two doors: in and out.** «دخل» (from a supplier, back from a house, a customer's return) and «خرج» (to a house on a
slip, production supplies, packaging, waste), with the old issue gone (WH-01). Slips live under «خرج», their return under
«دخل». Ten parts become eight; SK5 loses its 3 scrolls (9 → 6 taps); one place for every way a piece comes back. Changes
the parts he approved (#202 C3). Medium to large.
