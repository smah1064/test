# Daily UX review, 6 Dec 2026 (lean)

**Checked:** local copy of the code at `8ad84e35` (live lines `09d7d8a1`, `cb8639da`, `ad0dedfa`), test orders made the way the repo's own remake tests make them. Not the live site. Nothing posted, nothing fixed.

**Verdict: as approved.** The remake by piece (#337, first half and R2) is built the way the notes say. I found no broken journey, no missing state, no tap target under 44 px, nothing sideways at 360. The three things below are small. #286, #354 and #366 are fine.

## The top 3 worth fixing

| # | What | Where | Picture | Why it matters | Effort | Who |
|---|---|---|---|---|---|---|
| 1 | The order number in the remake dialog's title breaks at its hyphen on a phone: «POD-» / «1002» (names list and photo set). The T-shirt dialog keeps it whole. | Management's «اعملها تاني» dialog, Arabic 360 | `img/337-remake-names-ar-360.png`, `img/337-remake-photos-ar-360.png` (shirt, fine: `img/337-remake-shirt-ar-360.png`) | The first thing Management reads is hard to read. Already filed by the other QA as #378 (low); still there. Not in the build note (the note says the title isolates the number, `inBrackets`). | small | main chat |
| 2 | Her sheet says «١٠٠ كارت، ٦٠ قطعة» under a names list of 60 names. Each name is one pack of 100, so the sheet counts packs as «قطعة» while the list rows below say «باكو ١٠٠ كارت». | Her sheet «مشكلة في قطعة», Arabic 360 | `img/337-sheet-names-ar-360.png` | She is told "60 pieces" for 6,000 cards. Not in the note (it draws only the question and the ticks). The wording belongs to the item's summary line, older than #337. | small | main chat (UI/UX can give the words) |
| 3 | The several-orders send panel title says «ابعت ٣ قطع» over rows that read «٢٠٠ نسخة», «٣ قطع», «١٠٠ نسخة». | «الإنتاج» send panel, Arabic 360 | `img/286-send-panel-ar-360.png` | Row and title count different things. This is already designed and approved in `2026-12-06-several-orders-count` (title becomes «ابعت ٣ شغلانات…»); it is not live yet, so this is a reminder, not a new finding. | small | main chat (build the approved note) |

## 1. #337 «اعملها تاني», remake by piece

Read first: the issue's two "Live at" comments (`09d7d8a1`: her sheet, Management's step, part B; `cb8639da`: R2 names and photos; the left-out part: a work plan's part of a names list is remade whole) and the other QA's R2 re-test. Not repeated: functions, money, files, #377, #378.
Local test data: T-shirt (2 black M, 3 black L, printer price 70), 60 names (60 packs of 100), 12 photos (photo 3 has 5 copies). Arabic, 360 px, phone.

**Her sheet, T-shirt (R0/R1).** As approved. Note line (part 2): «كام واحدة فيها المشكلة؟» under «أنهي قطعة؟», hint, one row per size with «من ٢», − n + stepper. The picture `img/337-sheet-pieces-ar-360.png` shows 1 and 2 chosen. Steppers 44 × 44, numbers in Arabic digits, «ابعت لإبداع» stuck at the foot, scroll width 360 = window 360. The hint «اختار من كل لون ومقاس» shows with one colour and two sizes; the note says it shows "only when there are several colour and size lines": a size line counts, so this is as built, not a difference. Her report card after sending: «القطع: أسود M ×١، L ×٢» (`img/337-report-card-ar-360.png`), as the note's recipe.

**Her sheet, names list and photo set (R2).** As approved. «أنهي أسماء فيها المشكلة؟» / «أنهي صور فيها المشكلة؟», search, «كلهم فيهم المشكلة», the count box «اخترت اسمين من ٦٠: …», «شيل الكل», rows 44 px or taller (measured: no row under 44), photo rows with the thumbnail, size and copies («٥ نسخ»). Dual form read right on real numbers: «اسمين», «٣ صور من ١٢». Pictures: `img/337-sheet-names-ar-360.png`, `img/337-sheet-photos-ar-360.png`. Only difference: top 3, row 2.

**Management's step (R1/R3/R4).** As approved. T-shirt: «العميل اختار: أسود M ×١، L ×٢», stepper «تتعمل تاني», total «هتتعمل تاني: ٣ قطع من ٥», then «على حساب مين؟», then the charge «الحساب علينا: +٢١٠ ج.م. (٣ × ٧٠ ج.م.)» (3 × 70 is right), button «اعمل ٣ قطع تاني» (the order the note's "(f)" asks for). Names: «هتتعمل تاني: اسمين من ٦٠», button «اعمل اسمين تاني». Photos: «٣ صور (٣ نسخ) من ١٢», button «اعمل ٣ صور تاني». Dialog bottom stays inside the screen, buttons stay in view, nothing sideways, no target under 44 px. Pictures: `img/337-remake-shirt-ar-360.png`, `img/337-remake-names-ar-360.png`, `img/337-remake-photos-ar-360.png`. Difference: top 3, row 1.
The photo count box wraps to three lines at 360 («هتتعمل تاني: ٣ صور (٣ نسخ) / من ١٢ / (٢، ٦، ١١)»): readable, not a fault.

**Her order page after the remake.** As approved, in the passive words Management accepted (note, "Changed since the pictures" (b)). Card «القطع الجديدة» with «تيشيرت كلاسيك (أسود M ×١، L ×٢): بيتعملوا تاني دلوقتي»; the item line «بتتعمل تاني: …»; the status line «دلوقتي: القطع الجديدة بتتعمل (اسمين)» for two names. Same lines for names («منى سامي، يوسف عادل») and photos («الصور ٣ (٥ نسخ)، ٧، ١٢»). Pictures: `img/337-order-after-remake-ar-360.png`, `img/337-order-after-names-ar-360.png`. The picture the note kept (older active words «بنعمل …») differs from the live words; that is the accepted change, not a finding.

**Not checked (#337):** English and 1366 twins (nothing looked wrong in Arabic 360, and the other QA covered them), Operations' view (no «علينا إحنا», no amounts), the check card in «الإنتاج» and «عند المطابع والورش» ticks, the queue row and band, the printer's WhatsApp text, the e-mails, a second remake, a work plan's part (left out by the main chat), an order not yet delivered.

## 2. #286 send panel, pack rows

As approved. Local order: 2 packs of 100 cards, 1 pack, 3 T-shirts. Rows read «أبيض مطفي، ١٠٠ كارت، ٢٠٠ نسخة» and «…، ١٠٠ نسخة»; the T-shirt reads «أسود، M، ٣ قطع». Scroll width 360 = 360. `img/286-send-panel-ar-360.png`. The «٢٠٠ نسخة» wraps to a second line at 360, readable.
Not checked: the pens example («٢٠ قطعة» for 2 packs of 10 pens): I found no pen product in the catalogue, so I tested business cards only. English and 1366 not looked at.

## 3. #354 job-count words

As approved, checked on real numbers through the site's own counting function, for both the job count and «آخر … شغلانات»:
1 «شغلانة واحدة» / «آخر شغلانة» · 2 «شغلانتين» / «آخر شغلانتين» · 3 «٣ شغلانات» · 8 «٨ شغلانات» / «آخر ٨ شغلانات» · 10 «١٠ شغلانات» · 11 «١١ شغلانة» · 12 «١٢ شغلانة» · 100 «١٠٠ شغلانة» · 102 «١٠٢ شغلانة» · 103 «١٠٣ شغلانات». The code shows «ولا شغلانة» for 0.
Not checked: a real printer card with those numbers on screen (my test printer has no history, so the panel draws it without facts). No picture for this item.

## 4. #366 `.btn-whatsapp`

As approved. Dark green words `#052e16` on `#25d366`: contrast 7.5 to 1 (hover `#1ebe5b`: 6.1 to 1), above 4.5. Seen on her order page in Arabic 360, light and dark scheme: identical. The site has no dark style sheet (no `prefers-color-scheme` rule), so "dark" is the same picture. `img/366-whatsapp-light-ar-360.png`, `img/366-whatsapp-dark-ar-360.png`. Not checked: the same button inside Management's «مشاكل العملاء» panel (min 48 px per the CSS, not measured).

## Method

Playwright against a copy at port 4406 with open rate limits (my wrapper, scratch folder only; nothing in the repo changed). Measured in the page: scroll width against window width, every stepper, tick row and dialog button for height under 44 px, dialog bottom against screen height, page errors (none). 12 pictures, each opened before citing.
