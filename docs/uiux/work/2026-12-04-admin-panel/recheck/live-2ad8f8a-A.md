# Re-check A: #286 (cards 4, 21, 23) and the six small fixes, code at 2ad8f8a (local copy)

Reviewer: UI/UX design QA. Date: 5 Dec 2026. Only a local copy was opened (own copy of the golden data). The live site was not opened.

## How it was checked

- Playwright (Chromium), scale 1. Arabic at 1366 and 360; English at 360 (and 1366 for the six fixes' words only). Roles: Operations (all of #286) and Management (the six fixes).
- Read first: the three build files (`c04.md`, `c04b.md`, `c04c.md`) and the main chat's two comments on #286 (what it built, "Live at"). Its stated differences are marked "explained".
- The golden data has the three pieces of POD-1010 (the drawn case) and single pieces of POD-1013, 1016, 1019, 1029, 1030. I sent POD-1010's three pieces once (local copy only, the WhatsApp window had no network, so the message text itself was not read) and sent one POD-1019 piece. Nothing else was changed.
- Not checked: the text of the WhatsApp message (no window content offline), the e-mail chip's refusal, 11+ pieces, a real two-piece slip of one order (the data has none; the two-piece slip was seen only on POD-1029 with POD-1030, two orders), a refused piece.
- Wording scan (Arabic and English, bar, panel, blanks block, result card): no «مورد» for a printer or workshop, no plain «خامات», no cash on delivery. The blanks words are «الخامة السادة» throughout.

## Card 4 (tick, bar, panel top): matches

- Tick on every row of «مستني يتبعت» that has «📤 إرسال للمطبعة/الورشة» (all 9 rows have one): 22 px box, 44 x 44 target, first column, accent colour; spoken name «علّم {product}». Same at 1366 and 360, nothing sideways (page width 360 / 1366).
- Bar: sticky at the foot of the list, `.na-savebar` under the content column at 1366 (not across the side menu); at 360 its bottom edge is exactly the phone bar's top (719). Words exact: «٣ متعلّمين · شيل العلامات · ابعتهم مع بعض»; two pieces «قطعتين متعلّمين», one «قطعة واحدة متعلّمة»; English "3 ticked · Untick all · Send them together". «شيل العلامات» clears the ticks and the bar goes. Buttons 44 px at 1366.
- Panel: «ابعت ٣ قطع لمطبعة أو ورشة واحدة» (two: «ابعت قطعتين…»), «POD-1010، ٣ من ٣ منتجات», «القطع المتعلّمة» with one row per piece (picture, product, colour and size, «قطعة واحدة», order number). The single piece's picture, files, «خطة الشغل», «العميل والعنوان» are not in it. English "Send 3 pieces to one printer or workshop", "POD-1010 · 3 of 3 items", "Ticked pieces", "1 piece" on each row (the designer's proposals, built as drawn).
- One ticked: «ابعتهم مع بعض» opens today's single send. Tested with POD-1019: single panel, send, slip line and «اطبع» as today.
- Focus order: tick, order link, «التفاصيل والملفات», «📤 إرسال…», then the next row. Tick focus ring 2 px accent, offset 1. Panel close button has the name «إغلاق». No control under 44 px in the panel at 360.

## Card 21 (one panel, files per piece, one message, result card): matches (two differences explained)

- Order in the panel: «لمين؟» with «المطابع والورش اللي بتعمل كل القطع دي» (only «مطبعة النخبة DTF (تجريبي)» makes all three; no price cell), «الإرسال عبر» (chips greyed until a place is picked, as today), «الملفات المرسلة» with one group per piece («كاب، كحلي، مقاس واحد» …) and today's chips, «هتبقى جاهزة يوم»، «العميل لازم يستلم …»، the sample tick, «📦 الخامة السادة اللي رايحة معاها» with one line per piece (the cap's «خامتها السادة اتصرفت قبل كده…», the two shirts' «مفيش خامة سادة من مخزننا رايحة معاها…»), the note, «إرسال». Word for word as `c04b.md`.
- Sent: result card «اتبعتت ٣ قطع لـمطبعة النخبة DTF (تجريبي) ✓» · «على الواتساب · هتبقى جاهزة السبت، ١٢ ديسمبر» · «اتفتح واتساب برسالة لـ …: اضغط إرسال هناك.» · «شوف «عند المطابع والورش»» · «افتح واتساب تاني» · «اقفل». The bar goes, the three pieces leave the list (6 rows left of 9). See `img/2ad-A-sent-1366-ar.png`.
- Differs, explained (main chat, answers 1 and 5): sending several pieces by e-mail answers with the red line «القطع مع بعض بتتبعت على الواتساب دلوقتي…» (not drawn, not walked here); ticking two orders is not stopped, and «إرسال» answers «دلوقتي بس قطع طلب واحد تتبعت مع بعض.» in red beside the button (seen with POD-1029 and POD-1030). The picture for these is still ours to draw.
- Differs, explained (main chat, answer 7): «لـ{house}» glued in the result card, as approved.
- No printer or workshop makes all pieces (POD-1029 with POD-1030): the panel lists all six, nothing picked, no help line: as the build file says.

## Card 23 (one slip for several pieces): matches, one case differs (explained)

- POD-1029 with POD-1030 (two pieces with blanks on the shelf): the blanks block turns into the table (blank, needed, on the shelf, on the slip, total) with «إيصال تسليم واحد لـ{house}: قطعتين، من غير أسعار. مستني {who} يسلّمه.» and the button «إرسال مع إيصال الخامة السادة (قطعتين)». Word for word as `c04c.md`. (The send itself was refused for two orders, see above.)
- Result card with a slip, seen on one piece (POD-1019): «اتعمل إيصال التسليم WS-0004 مع الإرسال: … مستني … يسلّمهم.» and «🖨️ اطبع». The several-piece slip result was not seen (no data).
- Differs, explained (main chat, answer 2): a mix of cases not drawn (ticking POD-1013 with POD-1016) opens today's single send for the first ticked piece, the other stays ticked, and nothing tells the team why. The main chat suggests one line; it is for us to draw.

## Findings

1. **Low.** 360, Arabic and English, the bar with 3 ticked (`img/2ad-A-bar-360-ar.png`): the two buttons wrap to two lines and are 61 px high (Arabic: «شيل / العلامات», «ابعتهم مع / بعض»; English 54 px), so the bar is 82 px high. Expected: the picture's one-line buttons, 44 px high, bar about 65 px. No function lost; the bar covers about 20 px more of the list. Owner: UI designer (or the main chat's CSS).
2. **Low.** The existing buttons of the row, «التفاصيل والملفات» and «📤 إرسال…», show only the browser's thin 1 px focus outline when tabbed (1366: black; 360: amber), next to the new tick's 2 px accent ring. Not new in this build and not asked by the build files. Expected: the same 2 px accent ring everywhere. Owner: design-system specialist.
3. **Low.** Arabic and English, one ticked, then "mix" case: no line says why the panel opened for one piece only (explained above; a picture is needed). Owner: UX designer.
4. **Low.** The two refusals (several orders, e-mail) show only after pressing «إرسال», after the team has chosen files and day. Explained by the main chat; the design could stop it earlier. Owner: UX designer.

No high or medium findings.

## The six small fixes

| # | Fix | Result | What was seen |
|---|---|---|---|
| 1 | Late jobs first on a printer's or workshop's page | Fixed | «ورشة المعادي لليزر والـCNC (تجريبي)»: the late job #١٠٠٧ first, then #١٠٠٨ (not late). The other five pages have no mix of late and not late in this data. |
| 2 | Express tag's pop-up | Fixed | «⚡ سريع» now reads «معاد العميل: السبت، ٥ ديسمبر». |
| 3 | «اليوم» queue lines, hover | Fixed | Background stays white on hover (it was `#f7f8fa`); no change of fill. |
| 4 | Queue lines, keyboard focus | Fixed | 2 px solid accent, offset 2 (outside the line). |
| 5 | Focus rings on «التحويل اللي بعده», «حددها», «⋯» | Fixed | «حددها» and «⋯» (real buttons): 2 px accent, offset 2, `:focus-visible` true. «التحويل اللي بعده»: the data has no order with two transfers, so a button with the same markup (`.dpay-next` + `.btn .btn-primary`) was put in the page: 2 px accent, offset 2. Not seen in the real panel. |
| 6 | 16 px above «المخزن» in the computer menu | Fixed | Measured gap between «حسابات العملاء» and «المخزن»: 16 px. |

Pictures: `recheck/img/2ad-A-list-ticked-1366-ar.png`, `2ad-A-bar-360-ar.png`, `2ad-A-sent-1366-ar.png`, `2ad-A-panel-bottom-360-ar.png`.
