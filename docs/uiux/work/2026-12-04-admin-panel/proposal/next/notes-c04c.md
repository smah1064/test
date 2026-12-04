# Card 4c: the hand-over slip for several pieces (UI designer 1)

Spec: `next/c04b-ux.md` (panel point 6 «الخامة السادة اللي رايحة معاها», point 8 the send button, result card point 4),
as narrowed by `next/cards.md` card 21 and `handoff/c04b.md` ("Released only with the slip's own picture").
Model: today's single-piece slip block in the send panel (#261), drawn by today's own module
(`window.AdminWarehouseSend.html()` / `.label()` / `.after()`), asked once for both ticked pieces.

## The order used, and why

- **No order in the golden data fits.** The only paid order with 2 or more pieces waiting to be sent is POD-1010, and
  none of its pieces has a blank of ours to hand over (the reason card 21 shows no slip).
- So, on my scratch copy of the golden data (`ui1/data`; the earlier pictures from that copy were already made and are
  not changed by this), I placed
  **one new order through the shop's own pages/API**, as a customer would: two designs uploaded, cart quote, checkout
  paying by transfer; then **Finance** recorded the payment in the dashboard (orders → payments). No data file was
  edited by hand.
- Result: **POD-1034**, 960 EGP, paid; two pieces, both T-shirts, white, sizes S and M (test designs "Team A",
  "Team B"); a made-up test customer marked «(تجريبي)», made-up phone and address.
- What its data has: both pieces waiting in the queue; both blanks of ours **in stock and reserved, not handed out**:
  S on shelf ٢٤, M on shelf ٢٩, in «المخزن» (the main place). The only printer/workshop offered for both: «ورشة الأمل
  للطباعة والكبس (تجريبي)». Customer's day: Thursday 10 Dec; agreed day typed: Tuesday 8 Dec (no too-late warning).
- The role drawing is **Operations**, who cannot hand blanks over himself (`canHand` false). So the tick is today's
  `wh.sd.tickKeeper` and the slip waits for **the storekeeper** of «المخزن» (his test first name shows in the picture,
  as today's block prints it).

## How each picture was made

Local server on the copy, Playwright Chromium, 360 px, phone, Arabic, scale 2, signed in as Operations. The real queue,
piece S's real send panel, the printer picked for real, the day typed. Run-time changes only, as in c4b: the panel's
top made the several-piece title/sub-line and ticked list (as in c4b-1a), the two file groups, and the blanks block
replaced by **today's module's own output for both jobs at once** (`send-slip?jobs=S,M`, which already takes a list).
Rings drawn afterwards.

1. `next/img/c4c-1-slip.webp`: the blanks block for the two pieces: the tick «…مع الإرسال…» (keeper form), «من»
   المخزن, «بيسلّم» the storekeeper, **two lines** (POD-1034 on each, each blank, ١, its shelf), the line under it
   today's `wh.sd.oneSlip` + `wh.sd.waitsFor` «إيصال تسليم واحد لـورشة الأمل للطباعة والكبس (تجريبي): قطعتين، من غير
   أسعار. مستني … يسلّمه.», then the send button with today's `label()`: «إرسال مع إيصال الخامة السادة (قطعتين)»
   (`wh.sd.sendAndAsk`). Rings: the block and the button.
2. `next/img/c4c-2-sent.webp`: the result card in place of the button row: «اتبعتت قطعتين لـورشة الأمل للطباعة والكبس
   (تجريبي) ✓» (`pq.pick.done`), «على الواتساب · هتبقى جاهزة الثلاثاء، ٨ ديسمبر», `houses.sentWhatsApp`, the slip
   line from today's `after()` + `html()`: «⏳ اتعمل إيصال التسليم WS-0004 مع الإرسال: قطعتين لـورشة الأمل … من المخزن،
   مستني … يسلّمهم.» with «🖨️ اطبع», then «شوف «عند المطابع والورش»» (filled), «افتح واتساب تاني», «اقفل». Fields
   read-only. Ring: the result card. **Nothing was sent and no slip was made**: WS-0004 is only the next number by
   the copy's counter.
3. `c4c-3-warehouse.webp`: **left out.** «المخزن» shows a waiting slip only after one is really made, which needs a
   real send (not allowed here). Today's «الورش» list draws a slip of several lines already (#202), so nothing new
   would be shown, but I could not show it without sending.

## Differences from the spec

- **Result card, slip line:** the spec's point 4 gives `wh.sd.made` for the sending place and `wh.sd.madeWait` only
  for "a second place". Today's block shows **`madeWait` for any slip still waiting**, and Operations' slip always
  waits for the storekeeper, so the picture shows «⏳ … من المخزن، مستني … يسلّمهم.» (today's behaviour, not changed).
  For a sender who can hand over, it would be `wh.sd.made` as the spec says.
- **Send button:** `wh.sd.sendAndAsk` (the "ask the storekeeper" form), which the spec lists as the alternative.
- **Pieces word:** «قطعتين» (two pieces, today's `wh.ws.pc.two`), not the spec's «٣ قطع» example; the order has two.
- **«بيسلّم» and the tick:** the keeper form, because the role is Operations (spec: "as today").
- Not drawn: blanks in two places, a piece with no blank / already issued beside a slip, slip refused before/after.

## What reads badly (report only, words unchanged)

- «لـورشة» : the template's «لـ{house}» joins the kashida to the name; with a long name it reads as one long word and
  wraps over 2–3 lines in the title, the slip rule and the result line.
- The long test name appears four times in the result card (title, WhatsApp line, slip line); the card gets tall.
- In the table the item codes wrap mid-code at 360 («1001-01-/01»), as in today's single slip.
- Shelf: the list row for piece M said «على الرف ٣٠» while the slip block says shelf ٢٩ (the reserved piece). A data
  detail to check, not a design matter.
- «🖨️ اطبع» sits at the end of the slip sentence (today's inline place), so on the phone it lands mid-card, away from
  the buttons below.
