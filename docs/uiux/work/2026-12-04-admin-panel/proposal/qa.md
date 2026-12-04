# Tonight's sheet: the final review (QA reviewer, step 5e)

Task 2026-12-04-admin-panel. 4 Dec 2026, evening. Reviewed: the 35 pictures in `proposal/sheets/` (every one opened),
`cards.md`, the notes, `ds-check.md`, `owner-answers.md`, the digest, the summary, and, where a "changes something you
approved?" line was left open, the 29 Nov pictures themselves. Nothing was edited except this file. The dashboard was
not run.

## Overall verdict: PASS WITH FIXES. It must not go to him as it stands.

No card has to be withdrawn, and only one picture has to be redrawn (card 6, one text). But 18 of the 20 cards carry at
least one sentence that is untrue of its own picture, claims more than is drawn, or says "no" / "possibly" where his
own approved pictures say "yes". The three that would hurt most if he noticed:

1. **Card 13 says "Possibly … we have not checked the picture yet". The picture is in the repository and the answer
   is yes.** His approved 29 Nov row is exactly today's row (green «على الموقع», dark «تعديل», outlined «إيقاف مؤقت»,
   «⋯»): `docs/uiux/admin-redesign-2026-11-29/pictures-all/products--products-after-m360-ar.webp`, and
   `PICTURES.md` line 268.
2. **Card 2 says "No". It is yes.** The chips «مستنية / الكل» at the top and the «مستني» tag on every card are in the
   «الموافقات» picture he approved on 29 Nov (`…/pictures-all/approvals--approvals-after-m360-ar.webp`,
   `money/README.md` line 186). The card replaces the first and removes the second.
3. **Card 10 presents days to pay as something to build. It exists today.** The summary's own Q7 says "Nothing is
   built for this": the days are typed in «عدّل البيانات», and «متأخر» already counts from them. The second AFTER
   picture is today's dashboard with 30 typed in, not a mock-up (`notes-2.md`, C10). He answered "this must be set
   up": he has to be told it can be set tonight.

Also against a rule of his: card 6's new card title says «عِدّ خاماتنا» (plain «خامات»), in the picture and in the text.

## What I checked, and how

- **The sheet as he gets it:** all 35 PNGs, cut into 73 strips at two thirds of full size and read strip by strip;
  six close-ups at full size (card 5 tabs, card 7's second BEFORE, card 4's panel foot, card 16 b's ring, card 1's
  AFTER, card 3).
- **Text on the sheet = `cards.md`:** 268 sentences of the cards compared with the text of `index.html` by script:
  268 found, 0 missing. No picture names, finding ids or file names in what he reads.
- **Every "Today" and "After" sentence** against the card's own pictures, then against the notes of the designer
  who made them.
- **Every "Changes something you approved?" line** against the digest; cards 2, 9 and 13 also against the 29 Nov
  pictures (`docs/uiux/admin-redesign-2026-11-29/`), which nobody had opened.
- **His standing rules** in every card text and every picture (words for makers and sellers, the three kinds of
  stock, prepayment, no printing in house, names and codes).
- **Faults:** each fault a picture shows, against `faults-for-owner.md`; each "also covers" item against the
  faults list.
- **The sheet itself:** Arabic is right to left and unbroken everywhere; smallest text 14 px; nothing cut or
  overlapping except the ring on card 16 b; pictures at natural size. The design-system check's one must-fix
  (card 5's fold arrow) is done: «▾» sits after the title in both AFTER pictures.
- **Not done:** no measurement on the dashboard. Two sentences can be settled only there or on the issue, and are
  marked "re-check" (card 20, row 20.1; card 9, row 9.6).

"Who fixes": UX = UX designer (words); UI 1 / UI 2 / UI 3 = the designer of that card; ASM = assembly.

## Whole sheet (header card and layout)

| # | Where | What is wrong | Exact fix | Must fix | Who |
|---|---|---|---|---|---|
| S1 | Header card, and every "Your yes also covers" | A yes is said to approve "the design", and the cards extend it to screens with no picture. His rule of 30 Nov is a picture first, code after his yes. Several "also" items reach into screens he approved (rows 3.1, 8.2, 9.3, 10.2, 13.2) | Add to the header, as a third box: **"Each card draws one example. Where a card names other screens under "Your yes also covers", your yes approves the rule; each of those screens is still shown to you as a picture before it is built."** | yes | UX, ASM |
| S2 | Header card | Eight cards say "on the separate list" and the sheet never says what that list is | Add: **"Faults we found (things that are broken, not design) are not on this sheet. They come to you as a separate list; three of them went for repair with your yes of this afternoon."** | yes | UX, ASM |
| S3 | Header card | Numbers such as "about 7 phone screens down" are measured, not shown by the pictures, and no card says so | Add: **"Numbers such as "about 7 phone screens down" were measured on the test copy at phone size. The pictures show only the part of each page the card is about."** | yes | UX, ASM |
| S4 | Cards 16, 17, 19, 20, "Effort" | "Small / medium either way" is untrue where one side is "as today" (nothing to build) | See rows 16.3, 17.1, 19.2, 20.2 | yes | UX |
| S5 | Cards 5 (After), 11 (After A), 12 (small print), 13 (Not covered) | A line of English starts with an orphan comma or bracket after an Arabic block («…» then ", so the form…"; "), the confirmation…"; ", the dark «اصرف»…"; "(new),") | Keep the punctuation with the words before the Arabic block, or apply rows 5.4 and 12.3, which avoid the break | no | ASM |
| S6 | Header card | The sheet does not say it is one example per cause | Add: "One card for each of the 12 causes we found; smaller proposals follow your answers." | no | UX, ASM |

## Card 1: pass with fixes

| # | Where | What is wrong | Exact fix | Must fix | Who |
|---|---|---|---|---|---|
| 1.1 | "Your yes also covers" against "Not covered" | The card contradicts itself. "Not covered: cards that open the wrong list. Those are faults." But the "Also" list names exactly those cards: the two payment cards (fault F18), the late and «عينات وصلت» cards (F19), the running-low cards (F17). A yes would approve the repair of three faults. And "filters that are missing today are added" is new parts with no picture | **Your yes also covers:** "Every card, badge and shortcut opens its own filter with the first item in view, and a list opened from the menu starts on «الكل». Also: «مستني يتبعت» and «مرتجعات مستنية قرارك». Where a card has no filter to press today (transfers to check, late, sample arrived, money to give back), the filter is new and comes back to you as a picture first." **Not covered:** "Cards that count wrong or open the wrong list today: the two payment cards, the late and «عينات وصلت» cards, the running-low cards. Those are faults, on the separate list; once repaired they follow this rule." | yes | UX |

Checked and true: BEFORE lands on «الكل», no returned item in view; AFTER has the filter pressed and in view,
today's own line «بتعرض: … (شغلانتين)», two items, the first «سليمة ✓» on the first screen; 7.1 screens measured
(notes-1), 7.0 in the cross-check. "No, it does what you asked on 29 Nov" is right by the digest.

## Card 2: pass with fixes

| # | Where | What is wrong | Exact fix | Must fix | Who |
|---|---|---|---|---|---|
| 2.1 | "Changes something you approved?" | Says "No". The 29 Nov picture of «الموافقات» has the chips «مستنية ٤ / الكل» at the top and «مستني» on every card. The AFTER replaces the chips and removes the tag | "Yes, in two things. The chips «مستنية / الكل» and the «مستني» tag on every card are in the «الموافقات» picture you approved on 29 Nov (#67): the chips become the four group chips and the tag leaves. The team's requests on top is how that picture had them. The warehouse cards were placed in «الموافقات» on 3 Dec; their order on the page was never decided." Show it in the amber box, as cards 7, 8, 10, 11 | yes | UX, ASM |
| 2.2 | No small print | The first BEFORE shows fault F11 (dark «خليها علينا»; his approved picture had both buttons outlined). The page counts ٧ where card 7's and card 11's pictures say ٦ (fault F20) | Add **Small print:** "The first BEFORE picture also shows a fault (the dark button «خليها علينا»; in the picture you approved on 3 Dec both buttons are outlined), and the menu says ٦ where this page counts ٧. Both are on the separate list." | yes | UX |
| 2.3 | Title and After, "chips" | Jargon | "…with one row of filter buttons for the whole page?" and "One row of filter buttons at the top:" | no | UX |
| 2.4 | Both pictures, the returned piece's card | Today's text «+ المطبعة ٧٠ ج.م.» may be one of the texts that say only «المطبعة» where workshops are meant (W2 on the faults list). Cannot be settled from the picture | Re-check on the dashboard; if it is a fixed label, add it to the faults list | no | chief of staff |

Checked and true: first screen all warehouse cards; first team request 2.9 screens down (measured); four chips with
the fourth cut; oldest first; the same 8 cards; «للعلم بس (١)» folded.

## Card 3: pass with fixes

| # | Where | What is wrong | Exact fix | Must fix | Who |
|---|---|---|---|---|---|
| 3.1 | "Your yes also covers" | (a) "a choice never jumps the page" is the repair of fault F10, already sent for repair this afternoon (#279); the spec's small print that said so was dropped. (b) "a look-up opens on top…", the shortcut «ابعتها دلوقتي» and "a phone call…" are three other changes, none in the picture | **Your yes also covers:** "After a save, the result shows where you are looking, with the next item of the same queue. Also: «صرف» and «استلام» show «اتسجّل» in view." **Not covered:** "The send panel jumping back to its top after each choice: a fault, already sent for repair with your yes of this afternoon. A shortcut «ابعتها دلوقتي» after «✓ وافق على الطباعة» in «المراجعة», and keeping the chosen printer or workshop and day when a phone call interrupts a send: each comes back to you as a picture first." | yes | UX |
| 3.2 | Small print | The AFTER's «(فاضل ١)» rests on a faulty count: POD-1026 is already recorded by Finance and waits for Management, yet the list counts it as a transfer to check (F14 and note 7 of the faults list). The small print does not call it a fault | "In the test data the one left is POD-1026. Finance has already recorded it and it waits for your approval of an overpayment, but the list still counts it as a transfer to check: a fault, on the separate list. With that count repaired, nothing would be left in this picture." | yes | UX |
| 3.3 | "Changes something you approved?" | The button is added inside the payment box he approved on 28 Nov (#30); the card names only the side panel | "It adds one button to the payment box you approved on 28 Nov (#30); nothing in the box changes. The order stays one side panel (29 Nov, #67)." | yes | UX |
| 3.4 | "We recommend" | "about 30 transfers" is the study's estimate of a busy day (the summary says frequencies were never measured) | "Yes. On a busy day (we estimate about 30 transfers) Finance never goes back to the list between them." | yes | UX |
| 3.5 | Today | "5 taps, 2 screens and a dialog" is the designer's count of tonight (notes-3); the study's uncross-checked "6 taps, 3 screens" was rightly dropped | Optional: "…takes 5 taps, 2 screens and a dialog (counted tonight on the test copy)." | no | UX |

## Card 4: pass with fixes

| # | Where | What is wrong | Exact fix | Must fix | Who |
|---|---|---|---|---|---|
| 4.1 | After, last sentence | "and one agreed day" is not in the picture: the panel is cut at «الملفات المرسلة», above the day | "…listing the 3 pieces at its top, with the choice of printer or workshop right under them. The panel's agreed day, below the part shown, is then one day for all three." | yes | UX |
| 4.2 | "Changes something you approved?" | Says "No". It adds a tick box to the job rows he approved this morning (#251), which the card never names. "The send panel you approved today (#261, 4 Dec)" is not what the digest says: the panel's comparison is #143 (1 Dec), its blanks block #202 (3 Dec), live today as #261. For several pieces the job card's picture and files (29 Nov, #67) are hidden | "Yes, by adding: a tick box on the job rows you approved this morning (#251, 4 Dec), and a list of the ticked pieces at the top of the send panel (#143, 1 Dec; its blanks block, 3 Dec, #202, live today). "Nothing ticked before you pick a printer or workshop" (#143) is kept. How the job card's picture and files (29 Nov, #67) show for several pieces is not drawn yet." Amber box | yes | UX, ASM |
| 4.3 | "Your yes also covers" | "one «استلمناها» for what one trip brought" is another action on another screen, not drawn | Covered by S1. Better: move it to "Not covered", joined to the sentence about files: "…and one «استلمناها» for what one trip brought. They are not drawn yet and come back to you as a picture before building." | no | UX |

Checked and true: three POD-1010 rows, each with its own send button; the BEFORE panel names one piece and «لمين؟»
starts far down; AFTER: three ticks, the bar «٣ متعلّمين · شيل العلامات · ابعتهم مع بعض», the title and the three
pieces listed; the greyed sending choices are in the small print.

## Card 5: pass with fixes

| # | Where | What is wrong | Exact fix | Must fix | Who |
|---|---|---|---|---|---|
| 5.1 | Today, last sentence | "the storekeeper types every one" reads as all four boxes. Notes-3: one typed box («سليم») per line | "Each line has four boxes, «سليم / بايظ / ناقص / ما اتستخدمش», all empty, and the storekeeper types the count into «سليم» on every line, even when everything came back fine." | yes | UX |
| 5.2 | "Your yes also covers" | "the amount due in a payment" can be read as the amount Finance types when a customer's transfer arrives: a check he approved on 28 Nov (#30). And "pick lists show the right people first" is a second rule with no picture | **Your yes also covers:** "Where the answer is almost always the same and nothing is being counted or checked, one tap gives it, or the box starts with it (for example this month in a period, or the amount due when we pay a bill). The amount received from a customer is still typed by Finance (28 Nov, #30). Blind counts stay blind." **Not covered:** "Choosing the only printer or workshop in advance in the send panel. Putting the right people first in pick lists (a cheque received offers all 57 accounts today): that comes as its own picture." | yes | UX |
| 5.3 | BEFORE against AFTER | Not the same data: the cut tab at the top reads ٦ in the BEFORE and ٧ in both AFTER pictures (the AFTERs were retaken after the test receipt of card 12) | Add to the small print: "The AFTER pictures were taken later on the same copy: one tab's count at the top reads ٧ instead of ٦. Nothing else differs." Or retake `c5-before-1` | no | UX or UI 3 |
| 5.4 | After, first sentence (layout) | Orphan comma at the start of a line | "The slip folds to one line at the top. The form is then on the first screen. The folded line reads «إيصال … · ١ صنف · اتسلّم ٣٠ نوفمبر»." | no | UX |

Checked and true: the slip fills the first screen; four empty boxes; AFTER: slip folded with «▾», the plain button,
«سليم ١» filled by the page's own input, the hint, the accent «سجّل الاستلام» as today.

## Card 6: FAIL until one text is redrawn, then pass with fixes

| # | Where | What is wrong | Exact fix | Must fix | Who |
|---|---|---|---|---|---|
| 6.1 | AFTER picture, first card; After text; the spec's key `sh.n.whBack` | New words «عِدّ خاماتنا»: plain «خامات», against his rule of 3 Dec ("no plain «خامات»"). The English says "blanks" | «رجعت من المطابع والورش: عِدّ خاماتنا السادة». Redraw `c6-after.webp` with it, and the same words in the After text | yes | UI 3 (picture), UX (words) |
| 6.2 | After; "Changes something you approved?" | The quiet line «ناقصين: الحسابات هي اللي بتطلبهم» is his Q5 yes of today. "Drawn next" sends him to card 6 for it, and card 6 never says Q5 | Add to After, after the quiet line: "That line is your Q5 yes of today: the storekeeper sees what is short, Finance orders it." And end "Changes…" with: "It builds on your Q5 and Q6 yeses of today." | yes | UX |
| 6.3 | Small print | "card 1" reads as card 1 of the sheet. And the count in the picture was made the old way (Operations marked the job back first), the opposite of "storekeeper first"; how the arrival is recorded is promised and not drawn | "The first card in the AFTER has a count only because one job was marked as back, by Operations, on a copy; in the test data it would be at 0 and hidden. Not drawn: how the parcel's arrival is recorded when the storekeeper takes it first (today Operations presses «استلمناها»)." | yes | UX |
| 6.4 | Today, second sentence | "Nothing tells them … that goods wait to be received" is true of «اليوم» only; «المخزن» lists it under «مطلوب النهارده» (notes-3) | "Nothing on it tells them that work came back with our blanks to count, or that goods wait to be received; they have to open «المخزن» and look." | yes | UX |
| 6.5 | "Changes something you approved?" | "You have not seen…" is stronger than the record ("no record that he saw") | "No. Our records show no picture of the storekeeper's «اليوم» that you approved; …" | no | UX |

Checked and true: BEFORE shows only the three cards; AFTER shows the three cards and the quiet line on the first
screen, counts ١, ٢, ١, ٢٦; BEFORE and AFTER are the same data. Q6 is used as he gave it, with the reading stated
as a reading.

## Card 7: pass with fixes

| # | Where | What is wrong | Exact fix | Must fix | Who |
|---|---|---|---|---|---|
| 7.1 | Today | "18 cards over about 3.6 phone screens" is untrue. 3.6 screens is the whole page (2,841 px); the cards end at 1,701 px (notes-2), and his two BEFORE pictures together are 2.2 screens long | "The page is about 3.6 phone screens long; its 18 cards fill the first 2.2. Transfers to check are the 13th card, on the second screen." | yes | UX |
| 7.2 | Caption of the second BEFORE | "the last five cards": the picture shows four («شغل من غير سعر», «خامات سادة قربت تخلص», «مستلزمات إنتاج قربت تخلص», «تغليف قرب يخلص») | "the last four cards" | yes | UX, ASM |
| 7.3 | After, last sentence | "460 px shorter": px is jargon for him | "…the card area is more than half a phone screen shorter." | no | UX |
| 7.4 | "Changes something you approved?" | Two sources missing: the complaints card (#90, 30 Nov) and the cards «معادها بعد معاد العميل» and «عينات وصلت» (#123, 30 Nov) also become lines | "Yes: the «اليوم» cards (29 Nov, #67; 30 Nov, #90 and #123; after no printing in house, 3 Dec, #240) and the running-low cards (3 Dec, #202) become lines instead of cards. Their words stay." | no | UX |
| 7.5 | AFTER picture, «شغل الفريق» | The line «تصميمات مستنية مراجعتك» ("your review") sits under "the team's work". He may ask why his review is not with his decisions | Chief of staff's call (the UX designer's note 4). If it stays: add to the small print "The line «تصميمات مستنية مراجعتك» keeps today's words; say if it belongs with your decisions." | no | chief of staff |

Checked and true: 18 cards counted in the two BEFORE pictures; transfers the 13th; AFTER: two cards, 11 lines in
work order with transfers second, 5 lines with the three stock kinds kept apart and «موردين ومطابع وورش»; the fault
(١٤ against ٩) is in the small print and on the list (F12).

## Card 8: pass with fixes

| # | Where | What is wrong | Exact fix | Must fix | Who |
|---|---|---|---|---|---|
| 8.1 | After | "Everything else in the panel stays" is untrue of the picture: the e-mail note under the fields (inside the BEFORE's ring) is gone in the AFTER | "The fields, the e-mail note under them and their three buttons fold to one grey line until every piece is checked: «…». Everything else in the panel stays." | yes | UX |
| 8.2 | "Your yes also covers", the "Also" list | "the pause dialogs" cannot be understood. "The yes/no buttons in «الموافقات» become one pair" touches buttons he approved (29 Nov, 3 Dec), one of which is fault F11, and card 2's AFTER still shows four looks. "The send panel's foot button" changes the panel that went live today | **Your yes also covers:** "One main button per state and role, shown only where it can work; the others hidden, or greyed with the reason. The same on this panel's other states (not paid, shipped, delivered)." **Not covered:** "The send panel's foot button and the yes/no buttons in «الموافقات»: each touches something you approved and comes back to you as its own picture." | yes | UX |
| 8.3 | Today | "the server refuses the press": jargon | "…and the dashboard refuses the press." | no | UX |

Checked and true: four fields, «حفظ», red «سجّل إنه اتشحن», «سجّل إنه اتسلّم» in the BEFORE; one grey line in the
AFTER; the refusal is a built rule (#245); "all 12 orders" is marked as the study's; the amber "Yes" is right.

## Card 9: pass with fixes

| # | Where | What is wrong | Exact fix | Must fix | Who |
|---|---|---|---|---|---|
| 9.1 | Title; "We recommend" | "one name everywhere" is not what the After gives: the payment box keeps «ميعاد التوصيل» | Title: "Should the customer's day have one name on every list, card and sort of the dashboard: «معاد العميل»?" Recommend: "Yes. One name on every list and card." | yes | UX |
| 9.2 | Today and After, "the late cards say «معاد العميل»" | Untrue of card 7's own BEFORE on this sheet: the card «طلبات متأخرة» says «عدّت ميعاد الاستلام المتوقع». The spec changes that line too (`sh.n.lateHint`) and the card does not say so | Today: "…These are two of its four names. The board and the card «معادها بعد معاد العميل» say «معاد العميل»; the card «طلبات متأخرة» says «ميعاد الاستلام المتوقع» in its small line; the payment box says «ميعاد التوصيل»." After: "…and each order «معاد العميل: …». The board already says it; the small line of «طلبات متأخرة» becomes «فات معاد العميل». The payment box keeps «ميعاد التوصيل», inside the sentence you approved this morning." | yes | UX |
| 9.3 | "Your yes also covers" | Far too wide for one example: "one list of names … used by every chip, card, tab and menu entry, in both languages" is a list he has not seen (64 findings behind it). The English name is not given | **Your yes also covers:** "This one name wherever the team's screens show the customer's day, in Arabic and in English ("Customer's day"). The customer's pages keep their own words." **Not covered:** "The other things that have several names (states, papers, the order number): that list comes to you as its own sheet, and nothing else is renamed before you see it. Words you approved stay: «قيد التنفيذ», «الطلب مستني يتبعت», «إيصال», «مين يطبع كل منتج», the group names of «الإنتاج»." | yes | UX |
| 9.4 | "Changes something you approved?" | "We have not checked" can be settled. I opened the 29 Nov phone pictures: the «كل الطلبات» rows have no such line, and «طلبات متأخرة» is shown there without its small line | "Not as far as the records show. The line «الاستلام المتوقع» is not in the «كل الطلبات» picture you approved on 29 Nov, and that picture of «اليوم» does not show the small line of «طلبات متأخرة»." | yes | UX |
| 9.5 | Small print | Fine. Both faults are on the list (notes 2 and 3) | none | no | |
| 9.6 | For the spec, not the sheet | By the code (`admin.js`, `dueDay`), a shipped order's row shows the courier's expected day, not the promised day, under the same words; and the spec's key table renames `ship.eta`, which is the shipping form's field (visible in card 8's BEFORE) | Re-check before any `[DESIGN]` issue, and together with Q4's picture (a newer delivery date) | no | UX |

## Card 10: pass with fixes

| # | Where | What is wrong | Exact fix | Must fix | Who |
|---|---|---|---|---|---|
| 10.1 | "Your yes also covers"; small print | Days to pay are sold as new. They exist: typed in «عدّل البيانات», and «متأخر» already counts from them (summary Q7: "Nothing is built for this"; notes-2: the 30 days were typed in and the page changed by itself). "Set on its page" is not drawn either | **Your yes also covers:** "You said yes to this today (Q7). Each supplier, printer and workshop can already have its own days to pay: they are typed in «عدّل البيانات» (all at 0 in the test copy), and «متأخر» already counts from them. What this card adds is that the page shows them, as in the picture, so an account left at 0 is seen." Add to the small print: "The second AFTER picture is today's dashboard with 30 days typed in; it is not a mock-up." | yes | UX |
| 10.2 | "Your yes also covers", "And the rule: one home for each thing … (for example one place for balances)" | Too wide and unmarked: one place for balances changes «الخزنة والبنوك» (29 Nov) and the books (1 Dec), which the summary itself marks as changes to what he approved | Delete the sentence. Add to "Not covered": "One place for balances and one list of money movements: they change screens you approved on 29 Nov and 1 Dec and come as their own cards." | yes | UX |
| 10.3 | Caption of the first BEFORE; Today | "jobs undated" contradicts the picture: each job shows a date (٢ ديسمبر, ١ ديسمبر, ٢٥ نوفمبر). It is not the agreed day (the AFTER shows 30 Nov and 6 Dec for the same jobs) | Caption: "money first; jobs without their agreed day". Today: "…then its prices and the jobs sent, each with a date that is not its agreed day." | yes | UX, ASM |
| 10.4 | After, "The same page, reordered" | Not only reordered: the job already back (#1021) and the grey note under the list are in the BEFORE and not in the AFTER | After «شغل عندهم دلوقتي (٢)» add: "It lists only the jobs still with them. The job already back (#1021) and the note under the list are not in the AFTER; where they go is not drawn." | yes | UX |

Checked and true: money first in the BEFORE; three bills in red «ميعادها عدّى»; AFTER: kind of work, green «واتساب»,
two jobs with agreed days, «متأخر ٤ أيام» (30 Nov to 4 Dec), the link, «بيعملوا إيه (٥)», prices folded,
«أيام الآجل: ٣٠ يوم», bills not late; "5 of the 6" is from the notes and marked "in the test copy"; the amber "Yes"
and its "Kept" list agree with the digest.

## Card 11: pass with fixes

| # | Where | What is wrong | Exact fix | Must fix | Who |
|---|---|---|---|---|---|
| 11.1 | After, option C | "«الطلبات» (now with customers and statistics)" is untrue: the BEFORE picture shows «مشاكل العملاء», «حسابات العملاء» and «الإحصائيات» already in «الطلبات» | "…then «الطلبات» (the same entries with «كل الطلبات» first, and «طلبات الحقوق» moves in), «أدوات الإنتاج», …" | yes | UX |
| 11.2 | "Your yes also covers" | "and in «المزيد» on phones": he reads on a phone and that list is not drawn | "Daily things first, set-up and reports last, in the menu and in «المزيد» on phones (the same order; the phone list is not drawn); every name and badge stays; each role still sees only its entries." | yes | UX |
| 11.3 | Small print | A and C with no B: he will ask | Add: "The study also had an option B; it is not shown because it was no better than A or C." | no | UX |
| 11.4 | Small print | Where «طلبات الحقوق» sits depends on card 15 (the summary's Q10 says so) | Add: "Where «طلبات الحقوق» sits follows your answer to card 15." | no | UX |

Checked and true: 24 entries in 6 groups counted in the BEFORE; «الموافقات» first of the last group; A and C match
their text entry by entry; ring on «الموافقات ٦» in all three; the amber "Yes, either way" agrees with the digest.

## Card 12: pass with fixes

| # | Where | What is wrong | Exact fix | Must fix | Who |
|---|---|---|---|---|---|
| 12.1 | Today | "has only «اطبع» and «اطبع ملصقات»": the picture shows two icon buttons with no words | "…has only two small buttons, print and print labels: no cancel, no edit." | yes | UX |
| 12.2 | "Changes something you approved?" | A button is added to the receipt rows of «استلام», a screen he approved on 3 Dec; cards 5 says so for its own addition, this card says only "No". "The approval limit (EGP 5,000) stays" has nothing to do with this card | "It adds one button to the receipt rows of «استلام», a warehouse screen you approved on 3 Dec (#202); nothing is removed. "Stock notes cannot be cancelled" was the Warehouse chat's choice, not yours." | yes | UX |
| 12.3 | "Your yes also covers" | The same-day cancel is drawn for a receipt and covers "one's own note" of every kind. For a customer's return that would let the storekeeper undo a piece that waits for Management's decision (his rule of 3 Dec) | After "…a correction that waits for Management." add: "Drawn for a receipt; the same for an issue and a supplies or packaging note. Not covered: a return note, whose piece waits for your decision." | yes | UX |
| 12.4 | Small print (layout) | A line starts with ")," | "Receipt IN-0005 was recorded today on a copy for the picture. Not drawn: a note Finance already matched to the bill, which is greyed too, with the reason «الحسابات طابقته مع الفاتورة»; the confirmation after cancelling; and the line «التصحيح مستني الإدارة». These pictures also show a fault (the plus sign in «٢+» and «١٢+»); it is on the separate list." | no | UX |

Checked and true: IN-0005 of today with no cancel; AFTER 1 the plain «الغي الإذن»; AFTER 2 the one question with
«الغيه» and «لا، سيبه»; AFTER 3 IN-0004 greyed with «ده من يوم تاني» and «اطلب تصحيح»; «مورد» is used only for
sellers.

## Card 13: pass with fixes

| # | Where | What is wrong | Exact fix | Must fix | Who |
|---|---|---|---|---|---|
| 13.1 | "Changes something you approved?" | "Possibly … we have not checked the picture yet." Checked: his 29 Nov picture of this row is today's row | "Yes. The row in the «المنتجات» picture you approved on 29 Nov (#67) is today's row: the green «على الموقع» tag, «تعديل», «إيقاف مؤقت» and «⋯». This card takes the tag and the two buttons off the row. «وقف البيع» behind «⋯» (29 Nov) is kept." | yes | UX |
| 13.2 | "Your yes also covers", the "Also" list | «الموافقات» in a list about "no button repeated on every row" reads as if «وافق / ارفض» go behind «⋯». The rows of «الكوبونات» («إيقاف مؤقت», «تعديل», «حذف») and of «الفريق والصلاحيات» («وقّفه», «تعديل») are as he approved them on 29 Nov; the card changes them without saying so | **Your yes also covers:** "In «المنتجات»: no button repeated on every row; the row opens the product, rare actions behind «⋯»; a tag only for what is not normal; every target a finger high." **Not covered:** "The same rule on «تصميمات جاهزة», «الكوبونات» and «الفريق والصلاحيات»: their rows are also as you approved them on 29 Nov, and each comes as its own picture (the two protected Management accounts keep no buttons). The rows of «كل الطلبات» («افتح الطلب», «مدفوع»), the dark «اصرف» in «المخزن», and the rows of «الإنتاج»." | yes | UX |

Checked and true: 147 buttons, 48 tags, 9.8 screens, then 49 and 7.1 (measured, notes-2); a third of the buttons
and 2.7 screens shorter; «إيقاف مؤقت» above «وقف البيع» in the open list; «من غير تكاليف» stays.

## Card 14: pass

No must-fix. Optional small print: "That Operations is offered the form and then refused is a fault, on the separate
list; your answer decides how it is repaired." It asks what the study left open (Q9), with both outcomes.

## Card 15: pass

No must-fix. Optional: "Where «طلبات الحقوق» sits in the menu (card 11) follows your answer." It asks what the study
left open (Q10).

## Card 16: pass with fixes

| # | Where | What is wrong | Exact fix | Must fix | Who |
|---|---|---|---|---|---|
| 16.1 | After | "(card 13 b)" reads as tonight's card 13 | "…your yes of 4 Dec (question 13 b of this morning's sheet)…" | yes | UX |
| 16.2 | Small print | Not fair to the first decision: the digest records that this morning's question showed only today's screen and did not say that "last" was his own decision. Card 17 carries the equal line; this card does not | Add: "This morning's question showed only today's screen and did not say that "last" was your own decision of 29 Nov." | yes | UX |
| 16.3 | Effort | "Small either way": picture a is built | "None if 29 Nov stands (it is built); small if 4 Dec stands." | yes | UX |
| 16.4 | Picture b | The ring's lower edge runs through the line «فودافون كاش أو إنستاباي، ٦٧٥ ج.م.» of POD-1025 | Redraw the ring in both pictures to end between two rows | no | UI 1 |

Checked and true: a is today (first group «مستني يتبعت»); b has «مستني الدفع» first with a made-up name under each
order; "this one changes your decision of 29 Nov" is on the sheet beside b; no side is picked; the fault (٥ against
٣ and ٢) is in the small print and on the list.

## Card 17: pass with fixes

| # | Where | What is wrong | Exact fix | Must fix | Who |
|---|---|---|---|---|---|
| 17.1 | Effort | "Small either way": the second decision is live | "None if 4 Dec stands (it is live); small if 28 and 29 Nov stand (joining is switched off until the SMS check exists)." | yes | UX |
| 17.2 | First decision | "neither interim change" means nothing without its context | "Join by phone only together with the SMS check, and nothing in between ("neither interim change")." | no | UX |

Both decisions agree with the digest (§7.2), dates and words.

## Card 18: pass with fixes

| # | Where | What is wrong | Exact fix | Must fix | Who |
|---|---|---|---|---|---|
| 18.1 | Title, options, Effort | Both patterns are his approved decisions for different screens, and nothing forces one pattern. The card offers no "keep both", so it is not fair to either decision and he cannot answer "leave it" | Title: "Long rows of tabs on a phone: slide with arrows, three tabs and «المزيد», or keep both as they are?" Add a third block: "**Keep both:** nothing changes; each screen keeps the pattern you approved for it." Effort: "Medium for one pattern everywhere; none to keep both." | yes | UX, ASM |

## Card 19: pass with fixes

| # | Where | What is wrong | Exact fix | Must fix | Who |
|---|---|---|---|---|---|
| 19.1 | First decision, second sentence | "Finance's «الأرقام» would show money only" is in no record, and it would break a third approval («الأرقام»: no amounts, 30 Nov) | "Finance's «اليوم» shows only money. The «الأرقام» line of production counts would leave Finance's home." | yes | UX |
| 19.2 | Effort | "Small either way": the second is as today | "None if 30 Nov stands (as today); small if 29 Nov stands." | yes | UX |

## Card 20: pass with fixes

| # | Where | What is wrong | Exact fix | Must fix | Who |
|---|---|---|---|---|---|
| 20.1 | The two decision blocks | "First decision" and "Second" read as an order in time, and the order looks wrong: "as drawn" is comment 3 of #202 and no printing in house is comment 14, both 3 Dec, so "as drawn" came first. The later warehouse note is the Warehouse chat's, not his words; the card should say so | **Re-check the order on #202 (one look), then:** "**Earlier on 3 Dec (#202):** «صرف» approved as drawn, which lets a made job's blank leave by «صرف». A later note of the Warehouse chat (its words, not yours) keeps that way open. As today, both ways out." "**Later on 3 Dec (#202, no printing in house):** «صرف» is for packing only; a made job's blank leaves only on the hand-over slip. «صرف» would list production supplies, packaging and plain or returned pieces, and the «٦» goes." If the order cannot be confirmed tonight: head the blocks "One decision (3 Dec)" and "The other (3 Dec)" and add "Our records do not show which came later." | yes | UX; chief of staff for the look at #202 |
| 20.2 | Effort | "Medium either way": the "as drawn" side is as today | "None if "as drawn" stands (apart from the fault below); medium if "only the slip" stands." | yes | UX |
| 20.3 | Today | The spec puts «٦ قطعة مدفوعة مستنية صرف للإنتاج» on the home of «المخزن», with «صرف ٦» on the tab; the card says "«صرف» shows" | "«المخزن» shows «٦ قطعة مدفوعة مستنية صرف للإنتاج» and the tab «صرف ٦», so…" | no | UX |

No side is picked. The fault (F4) is in the small print and on the list.

## Header card (card-00) and "Drawn next" (card-21)

- **Header:** pass with fixes: rows S1, S2, S3 (three sentences to add). What is there is right: the example
  answer, "say which of your two decisions stands", and "a yes approves the design only … after you also say
  'send it'" (his rule on the main chat).
- **Drawn next:** pass. Q1 (with the 24-hour hold of 28 Nov), Q2 (with 3 Dec), Q3, Q4 his way (a newer delivery
  date with the reason that the order is running late; nobody types a message), Q5 and Q8 are as he answered.
  Q6 is used in card 6 and Q7 in card 10 (after rows 6.2 and 10.1). Optional last line: "Q6 is in card 6 and Q7
  in card 10."

## Is anything from the summary missing from the sheet?

Every theme has its card (1→1, 2→2, 3→3, 4→4 and 5, 5→6 and 7, 6→8, 7→9, 8→10, 10→11, 11→12, 12→13; theme 9 is
fault F4 plus card 20, by design). Conflicts 1 to 5 are cards 16 to 20; the sixth is left off by ruling. Q9 and Q10
are cards 14 and 15. Four things are missing or hidden that he would need, or would ask about:

1. **Marketing's «اليوم» is empty today and is named nowhere** (theme 5; the summary notes that the Christmas ads
   start on 15 Dec). The spec says "drawn next", but the "Drawn next" card lists only his answers. Add to card 7's
   "Not covered": "Marketing's «اليوم», which shows none of its work today: it comes as its own picture."
   (UX; I would treat it as must-fix: it is one sentence and the date is close.)
2. **That days to pay can be typed in tonight** (row 10.1). Without it he waits for a build he does not need.
3. **The faults list is never introduced on the sheet** (row S2), and three of its faults are already with the main
   chat.
4. **The sheet does not say that it is one example per cause** (row S6): the storekeeper's tab order, the phone
   bars, settings among the daily tabs of «الحسابات» and the other proposals of the summary's last list are not on
   it. He will not miss them tonight, but one line prevents "is this all?".

Not gaps: the biggest number of theme 2 («الإنتاج» is 10.8 screens long) reaches him through card 16 and this
morning's question 13; the wording faults (W1 to W6) are on the faults list.

## For the chief of staff

- **Hold back tonight:** nothing, if the must-fix rows are applied. **Card 6** only if `c6-after.webp` cannot be
  redrawn tonight: a rule of his is broken in the picture and small print cannot excuse our own new words. If it
  is held, "Drawn next" must gain Q6 and the storekeeper's side of Q5.
- **One look needed from you:** #202, comment 3 against comment 14 (row 20.1).
- **Your call:** the design reviews on card 7 (row 7.5); whether "no more pictures" in your brief means before his
  answer tonight or before building. Row S1 assumes the second, because of his rule of 30 Nov.
- **The count of fixes:** 47 must-fix rows (4 for the whole sheet, 43 on 18 cards). All are words for the UX
  designer, each given above ready to paste, except 1 picture (UI 3, one text, row 6.1); the assembly re-runs its two scripts and puts cards 2 and 4 in
  the amber box. Nothing for UI 2. One optional redraw for UI 1 (row 16.4).
- **A pattern worth knowing:** the three worst errors (cards 2, 13, and the hidden hint on card 9) all came from
  "Changes something you approved?" being answered from the digest's one-line summaries, when the 29 Nov pictures
  were a folder away. The digest is right but short; for anything that changes a row, a chip or a tag, the
  picture is the record.
- **For the spec, after tonight:** `sh.n.whBack` (row 6.1); the key table of card 9 (row 9.6); what raises the
  storekeeper's card under "storekeeper first" (row 6.3); where the jobs already back go on card 10's page
  (row 10.4).

## Confirmation (after fixes)

4 Dec 2026, later the same evening. Checked: the rebuilt `cards.md` (read in full, lines 9 to 406), the rebuilt
`index.html` and 23 of the 36 rebuilt pictures (card-00, 01-a/b, 02-a/c, 03, 04-c, 05-c, 06, 07-b, 08, 09-a/b,
10-a/b, 11-b, 12-b, 13-b, 16-b, 17, 18, 19, 20). What I passed before was not reviewed again.

### Verdict: PASS, with one two-word addition on card 9 (row C1 below)

- **All 47 must-fix rows are applied**, with the words given, and none is wrongly applied. A script search for
  31 phrases of the replaced sentences finds no untrue one left in the sheet text. The hits that remain are the
  corrected or untouched uses: "Everything else in the panel stays" on card 8 (now after the e-mail note),
  "either way" on cards 11 and 14, "First / Second decision" on cards 17 and 19 (true in time there), "about 30
  transfers" on card 3 (now "we estimate"), and "the same page, reordered" on card 10 (see 10.4 below).
- **The sheet says what `cards.md` says:** 274 sentences compared with the text of the rebuilt `index.html`: 266
  found by script and the other 8 (the two part headings and the six "Drawn next" lines) found by hand; no file
  names or finding ids in what he reads.
- **Card 6:** the redrawn picture reads «رجعت من المطابع والورش: عِدّ خاماتنا السادة», the same as the After text.
  The rule on blanks holds.
- **The amber box** now carries the "yes" of cards 2, 4, 7, 8, 10, 11 and 13.
- **The header** has the three new lines, and they are true (three faults did go for repair this afternoon).
- **Rows placed differently:**
  - 10.4: the three sentences at the end of After say what was meant: only the jobs still with them are listed,
    job #1021 and the note are not in the AFTER, and where they go is not drawn. "The same page, reordered" stays
    in front of them and is acceptable now that the sentences follow it.
  - 12.3: split correctly. "Drawn for a receipt; the same for an issue and a supplies or packaging note" sits
    under "Your yes also covers", and "a return note, whose piece waits for your decision" under "Not covered".
  - 3.4: the picture reads "Yes."
- **Card 20, now that the order is known:** fair to both. The earlier block carries his own "for now" and says
  the Warehouse chat's note is not his words; the later block says what would change; no side is picked; the
  effort and the fault are stated for both answers. Comment 3 is 2 Dec 23:25 UTC, which is 3 Dec in Cairo, so
  "Earlier on 3 Dec" is right for him.
- **S6 skipped:** agreed. The UX designer is right that "one card for each of the 12 causes" would be untrue.
- **Rows skipped by decision** (2.3, 2.4, 4.3, 7.5, 9.5, 9.6, 16.4): none was a must-fix. 9.6 still stands for
  the spec, before any `[DESIGN]` issue.

### What remains

| # | Where | What is wrong | Exact fix | Must fix | Who |
|---|---|---|---|---|---|
| C1 | Card 9, After, second sentence | My own replacement of row 9.2 promises a change that card 9's pictures do not show: the small line of the «طلبات متأخرة» card is on «اليوم», and both pictures are «كل الطلبات». The header's new line covers "Your yes also covers", not "After" | "The board already says it; the small line of «طلبات متأخرة» becomes «فات معاد العميل» (not drawn)." Rebuild card-09-a only | yes (two words) | UX, ASM |
| C2 | Card 10, "Your yes also covers", first sentence | "You said yes to this today (Q7)": "this" has nothing before it to point to | "Days to pay: you said yes today (Q7)." | no | UX |
| C3 | Card 20, the earlier block | His message is quoted with its typing slips ("chanfe decisionn") right after a sentence that already says the same | Optional: end the sentence at "…and that you might change it later." and drop the quotation | no | UX |
| C4 | Card 13 part 2, "Not covered" (layout) | «تصميمات جاهزة», «الكوبونات» and («افتح الطلب», «مدفوع») each drop onto a line of their own; readable, a little ragged | Leave, or keep each Arabic name on the line of the English before it | no | ASM |

Nothing new is untrue, unclear to answer or against a decision or rule of his. With C1 applied the sheet can go to
him; C2 to C4 can wait or be dropped.
