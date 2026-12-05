# UX spec, the dashboard's side: finishes on letterheads and folders, the black folder card (#340)

**For:** the chief of staff, then the UI designers (frames list in section 13), then the main chat's build file.
**Written:** 5 Dec 2026, by the UX designer (dashboard side). **Group 7 of the brief**, plus what the team needs to run
such an order: the plan between makers, the warehouse and the check when it comes back.
**Names:** exactly those in `names.md` (this folder). **Decisions:** `docs/finishes/plan.md` section 1 and `CLAUDE.md`
("Finishes on paper", 5 Dec 2026) are decided and not asked again here.

What this spec is not: no layouts, no colours, no new components (every part names today's component to reuse). No
code. Library documentation was **not** checked: the Context7 server does not connect from this helper (proxy 403), so
everything about how the site behaves was read in the code itself (section 11).

Words used here: a **pass** is one finish, or one foil colour of a foil finish: one run at the printer or workshop,
one file, one priced line (`names.md` section 3, thirteen pass ids). A **maker** is a printer or workshop
(«المطبعة / الورشة», «المطابع والورش»); never «مورد».

---

## 1. Users and goal

| Who (role) | Device | What they do here | What they see |
|---|---|---|---|
| **Operations** «التشغيل» (`review.view`, `review.work`, `production`, `files`, `houses.view`) | phone mostly, desktop at the desk | checks the finishes in «المراجعة», sends the job with its files, plans the steps if two makers, checks the pieces when they come back | everything except amounts |
| **Management** «الإدارة» (all rights) | phone and desktop | all of the above, plus prices, costs and "who pays" when a remake is our mistake | everything |
| **Finance** «الحسابات» (`payables`, `costs.edit`, `orders.amounts`, `wh.items`, `wh.mode`, `wh.prices`) | desktop mostly | types each maker's price per finish from the quote, reads the cost lines per finish on an order, puts a charge right when the bill comes | prices and costs; not the send or the review |
| **Warehouse** «المخزن» (`wh`, `wh.qty`) | phone, standing | counts the black folder card, hands it over with the job | counts, no prices |

**Goal.** A letterhead or folder with several finishes reaches the right maker with **one file per pass that cannot be
mixed up with another**, in a stated order of work; the team sees what the customer chose and accepted before it is
made; each pass has its own price at the maker and its own cost line on the order; the black folder card is counted as
a blank of its own; and when the pieces come back the team knows what to look at for each pass.

**What they already know.** Today's job card, send panel, «خطة الشغل», «المراجعة», the maker's page with «قايمة
أسعارها», the order's cost box in «الحسابات» and «المخزن» → «الأصناف». Nothing here asks them to learn a new screen:
every part is an addition inside one of those.

## 2. Sample data for the pictures

The customer's-side spec was not in this folder when this was written, so these two orders are ours. If the
customer's-side spec names its own sample order, use its numbers and names instead and keep the passes below.
All names are made up. **Every price, pack size above 500 / 250, coverage figure and number of days is a sample**:
write “sample” / «عينة» beside the frame (outside the screen), as the brief asks.

**Order A, the biggest case (QA's).** #1052 · customer «سما للاستشارات» / “Sama Consulting”.
«ورق مراسلات (ليترهيد)» / “Letterhead Paper” · white · **5,000 sheets** · one side, «الأمام» / “Front”.

| # in the order of work | Pass (id) | Arabic · English | Coverage (sample) | Maker's price for the pack of 5,000 (sample) |
|---|---|---|---|---|
| 1 | printing | الطباعة · Printing | | 4,500 EGP (0.90 a sheet, today's list) |
| 2 | `spotuv` | لمعة مسطّحة · Flat gloss | 34% | 1,500 EGP |
| 3 | `raisedgloss` | لمعة بارزة 3D · 3D raised gloss | 4% | 3,000 EGP |
| 4 | `raisedfoil-gold` | فويل بارز ذهبي · Raised foil, gold | 2% | 4,000 EGP |
| 5 | `raisedfoil-holo` | فويل بارز هولوجرام · Raised foil, holographic | 1% | 4,500 EGP |
| 6 | `hotfoil-silver` | بصمة فويل فضي · Hot foil, silver | 3% | 2,500 EGP |
| 7 | cutting | القص · Cutting | | in the print price |

Total at one maker: 20,000 EGP. Three foil colours (gold, holographic, silver), both foil kinds, both glosses.
One warning the customer accepted: flat gloss covers 34% of the side (over 30%). One more for the pictures:
hot foil, silver has lines thinner than the printer's limit (the limit is a sample until the printer's test).

**Order B, the black folder.** #1053 · customer «مكتب نور الهدى للمحاماة» / “Nour El Hoda Law Office”.
«فولدرات شركات» / “Presentation Folders” · «كارت أسود» / “Black card” · **1,000 folders** · one side, «من بره» /
“Outside”. No ink, so no print file.

| # | Pass (id) | Arabic · English | Coverage (sample) | Maker's price for the pack of 1,000 (sample) |
|---|---|---|---|---|
| 1 | `hotfoil-gold` | بصمة فويل ذهبي · Hot foil, gold | 3% | 2,200 EGP |
| 2 | `hotfoil-white` | بصمة فويل أبيض · Hot foil, white | 6% | 2,000 EGP |
| 3 | cutting and folding | التقطيع والتطبيق · Cutting and folding | | 3,000 EGP (sample; see 10.1 point 7) |

Blank: «كارت أسود للفولدرات» / “Black folder card”, 1,000 cards from our stock (sample: one card a folder).

**Makers.** «مطبعة النور» / “Al Nour Press”: printing, flat gloss, 3D raised gloss, raised foil, hot foil (does
everything; the one-maker frames). «ورشة السلام للتشطيب» / “Al Salam Finishing Workshop”: hot foil only (the
two-maker frames: Al Nour then does everything except hot foil).

## 3. Journeys

### 3.1 From payment to shipping, one maker (the default)

1. The customer pays in advance (Vodafone Cash or InstaPay). The order shows in «اليوم» and «كل الطلبات» as today.
2. The item stops at «المراجعة» with the reason “Has finishes” (question M2). **Operations** opens the Review card
   (from «اليوم», «المراجعة», the search by order number, or the notification): she sees the finishes per side with
   their coverage, the foil colours and any warning the customer accepted (section 6), and approves as today, or
   sends it back to the customer, or opens it in the editor (`rv.shopEdit`).
3. Approved, the item is in «الإنتاج». Operations opens its job card (side panel, #78): the pill “5 finishes”, the
   new row «ترتيب الشغل», the print file and the finish files, one row per pass (section 4.1).
4. She presses «إرسال للمطبعة/الورشة». In the send panel she picks a maker under «لمين؟» (only makers that do all of
   the item's work are offered), the channel, the agreed day; the finish files are listed and always go (4.2).
5. «إرسال». The server makes every file first; if one fails nothing is sent. WhatsApp opens with the message (4.3),
   or the email goes. One charge is written on the maker's account with a line per pass (section 8).
6. If the black card is ours, the hand-over slip is made with the send as today (`wh.sd.*`, section 9).
7. The maker brings the pieces back. Operations presses «استلمناها», reads the check lines per pass (section 10),
   then «سليمة ✓», or «فيه مشكلة: يتعاد» and says where the problem is and who pays.
8. Packing and shipping as today. When the order ships the maker's charge moves to cost as today.

### 3.2 Two makers (a finish done somewhere else)

1. In the job card, «خطة الشغل» says the item goes as a whole. Operations presses «ضيف مرحلة» (5.2).
2. Step 1: «طباعة ورق» at Al Nour, with the passes Al Nour does. Step 2: «تشطيبات», with the hot foil pass.
   Every pass must be in a step before the plan can be saved.
3. She sends step 1. Only step 1's files go. The pieces come back to us and are checked (today's rule: each step
   returns to us before the next).
4. She sends step 2: only its finish file goes; the message tells the workshop what is already on the sheets.
5. Back, checked, «سليمة ✓». If the workshop spoiled the printed sheets: «فيه مشكلة: يتعاد» → “From the first
   step” (5.4; question M3).

### 3.3 The way back and the way in

- Phone Back from the send panel returns to the job card; from the job card to the list it was opened from
  («اليوم», «الإنتاج», the order page, search): today's panel behaviour (#78), unchanged.
- Closing the send panel before «إرسال» sends nothing and keeps nothing (as today).
- A send cannot be undone (the message has gone). The way out is today's: «فيه مشكلة: يتعاد», or `back.open`
  «في مشكلة في الملف ده؟» to send the item back to «المراجعة» (needs `review.work`).
- Prices: Finance opens «الموردين والمطابع والورش» → the maker → «قايمة أسعارها» → «أسعار التشطيبات» (section 7).
  Back is `fin.back`.
- Costs: «الحسابات» → the order → the cost box (section 8). Warehouse: «المخزن» → «الأصناف» (section 9).
