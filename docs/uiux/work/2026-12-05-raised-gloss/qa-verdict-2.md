# QA verdict, second sheet (#306): the matte black card, "let our team place the gloss", two leftovers

QA reviewer, 5 Dec 2026. I read `brief.md`, `owner-answers.md`, `ux-spec-2.md` (its last section wins), `rulings.md` (12 to 26), `ds-check-2.md`, `ds-consistency-2.md`, `notes-C.md` and `notes-D.md` (both "Redraw of 5 Dec" sections), and `cards-2.md`. I opened all 78 pictures in `img/` (`b*`, `t*`, `c*`, Arabic and English), the redrawn files of 04:08 to 04:13 UTC. Each twin was set side by side at full size. Parts in doubt were zoomed and measured on the pixels, with scripts in the scratchpad (`qa2/`). I did not trust the notes for any claim.

## Verdict: PASS WITH FIXES. Not ready for Management until the 8 must-fixes below are done.

Every journey can be walked from start to end, and every state of spec D is drawn. The owner's rules hold. Gloss adds no days: there is no gloss days line, and the order page shows no delivery date before her approval. «بينتج مخصوص ليك» is untouched. Makers are «المطبعة أو الورشة». Payment is in advance only. Nothing is made before her yes, and a team item cannot be approved for printing before she has seen the gloss (t04a: disabled, with the reason). No main action fails on accessibility.

Four things in the pictures and two in the text would mislead Management, so they block:

| Must-fix before Management | Who |
|---|---|
| 1. t04b and t05a show two different glosses for the same team job (see finding 1) | UI designer (D) |
| 2. English order number 1005 on t03b to t03d and t04a; 1003 on t05a and every Arabic twin (finding 2) | UI designer (D) |
| 3. c02c Arabic ends «السعر هيبقى ٣٨٠ ج.م..», with two full stops (finding 3) | UI designer (C) |
| 4. b00 and b01a English say "then laminated", which the Arabic and the 240 price do not (finding 4) | UX author (key), UI designer (C) |
| 5. to 8. cards-2.md: K1 (header "no days anywhere" against t02c's delivery days), K2 (b04a's shine), K3 and K4 (crop names) | Chief of staff (card text) |

## Findings

Severity: **high** = the picture says something untrue about the feature; **medium** = one state shows two answers, or a promise does not match its screen; **low** = small or cosmetic. Who: UI designer (C = black card and leftovers, D = team) / UX author / card text (chief of staff) / build-file note.

| # | Picture(s), language, width | What is wrong, and what it should be | Severity | Who | Blocks? |
|---|---|---|---|---|---|
| 1 | t04b ar/en 1366 against t05a ar/en 360 (full page and crops t05a-2, t05a-3) | Over a design that is one picture, the team draws **a rectangle over the name** plus the logo disc (t04b; the meter's 16% counts that rectangle). The proof she approves shows **the name's letters** shining ("Gloss only": violet letters «منة حسن» / "Menna Hassan"; "Gloss over the artwork": the letters tinted). The proof must show exactly what was drawn: what she approves is what the printer makes. Spec B5.3 says the team draws gloss-only shapes and text over the faded picture. Fix (recommended): redraw t05a's three gloss views and their crops with the t04b rectangle and disc. A team can only draw shapes over one picture, and this is the honest picture. Otherwise, redraw t04b with gloss-only text set over the name, and the UX author says the team does that. | high | UI designer (D) | yes |
| 2 | t03b, t03c, t03d en; t04a en | English shows order no. 1005 and POD-1005. The same journey's English proof (t05a-1, t05d) shows 1003, as does every Arabic twin (t03, t04a POD-1003, t05a). One order, one number: make the English t03b to t03d and t04a show 1003. | medium | UI designer (D) | yes |
| 3 | c02c ar 360 | The body ends «السعر هيبقى ٣٨٠ ج.م..» with two full stops (the price already ends in «ج.م.»). Should be «…السعر هيبقى ٣٨٠ ج.م.». English is right ("The price becomes EGP 380."). | medium | UI designer (C); build-file note: when `{price}` ends in «ج.م.», the sentence adds no full stop | yes |
| 4 | b00 en, b01a en | English `black.help.print` reads "Black printed on white card, **then laminated**. Any design works…". The Arabic twin has no lamination. The 240 on b01a is 200 + 40 with no lamination, and spec A3 keeps lamination optional with gloss off. So the English promises a lamination nobody pays for. Fix: drop "then laminated" from the English key (spec §4) so it matches the Arabic, and redraw the two English twins. (cards-2 already quotes it without those words.) | medium | UX author (key), UI designer (C) | yes |
| 5 | b04a ar/en against b03 and b04b | The preview shines only the border and the logo disc. The same design glosses the name too (b03, ٢٦٪; b04b "Gloss only"). The shine is faint: zoomed, only a few glints on the border's rims, and at sheet size it reads as no shine. Both are the designer's honest reading (white ink under a white band cannot brighten). But the picture must not suggest the name is not glossed. Fix: one faint band across the name too (it is in the mask), or keep it and change the card text (K2, which blocks). | medium | UI designer (C); card text K2 | K2 blocks |
| 6 | t04b ar/en 1366 | (a) The team's shapes carry the sparkle mark ✦, which on sheet 1 and b03 means "glossed element with ink under it". They are gloss-only shapes over a picture, so they should carry the no-ink ⊘ mark that b03's border carries. (b) The team's editor shows no «طباعة \| لمعة» / "Print \| Gloss" switch, yet the canvas is on the Gloss layer. Draw the switch with «لمعة» chosen (the UX author confirms the switch shows for the team in shop-edit). | medium | UI designer (D); UX author for (b) | no |
| 7 | t05a-1 ar/en; b04b-1 ar against t05a-1 ar | t05a's paper reads «مطفي» / "Matte". Every other screen of the same item says «أبيض مطفي» / "Matte white". b04b's row label is «سلوفان», t05a's is «السلوفان». Use one label for each. | low | UI designer (C, D) | no |
| 8 | t02a ar/en, t02b ar/en | A team item shows «جاهز للطباعة» / "Ready to print" on the design and in the cart before any gloss exists (ds-consistency-2 32). cards-2 lists the cart's label under "Not drawn yet"; the design's chip should be named there too (K7). | low | UX author (word); build-file note | no |
| 9 | b01a to b04a ar (pill and price bar) | The short label reads «أسود مطفى» (dotless ى), and the name line reads «أسود مطفي». The white card does the same today («أبيض مطفى» in the pill), so it comes from existing data. Build-file note: one spelling, «مطفي». | low | build-file note | no |
| 10 | t04a ar/en 1366 | The disabled «وافق على الطباعة» is white on `#e39d8c`, 2.1:1. Disabled controls are exempt, and the reason line beside it carries the meaning (5:1 or better), so it passes. Build-file note: keep the reason line visible, never a tooltip only. | low | build-file note | no |
| 11 | t04a ar/en | The side menu shows «الإدارة (دخول الطوارئ)» / "Management (emergency sign-in)", from the test copy. cards-2 T4's small print covers it. Crop it if the sheet is rebuilt anyway. | low | chief of staff (sheet) | no |
| 12 | t03c ar/en; t04a ar/en | Existing texts are kept as spec §5 says: «عملنالك بروفة جديدة. من فضلك راجعها ووافق عليها علشان الطباعة تبدأ.» and «إبداع لازم يراجع الطلب ده قبل ما يتطبع.». My judgement: neither says we print in house (a printer prints), and the F7 line under the first one agrees with it. But "a **new** proof" is wrong for a team item's first gloss proof. Build-file note: a team-item variant, e.g. «عملنالك بروفة اللمعة. راجعها ووافق عليها علشان تروح للمطبعة أو الورشة.» (owner's OK needed: it changes existing text; QA 35 of sheet 1 is still waiting). | low | build-file note | no |
| 13 | t02c ar | The checkout shows today's delivery choice «سريع · خلال يومين عمل · الاستلام المتوقع: الاثنين، ٧ ديسمبر» on a team item. That is right by ruling 19 and is F8's question. But it contradicts the header's "No days are shown or promised anywhere" (K1). | note | card text K1 | K1 blocks |
| 14 | t02c ar against en | The twins show different parts of the checkout (Arabic: delivery choices and totals; English: the pay box). Not wrong, but not twins. | low | UI designer (D) | no |
| 15 | t05a-2 / t05a-3 | The crops overlap by about half a screen (the gloss proof shows in both). Acceptable. | note | none | no |

## The coordinator's five points, answered

- **English t03c order 1005 against Arabic 1003:** a fault, and it is wider than t03c. English t03b, t03c, t03d and t04a all say 1005, while English t05a says 1003. Finding 2 (must).
- **c02c «٣٨٠ ج.م..»:** confirmed in Arabic only. Finding 3 (must).
- **b04a glosses only the border and the disc:** a picture of the same design should not drop the name. Either add a faint band over the name or say it plainly in the card. Finding 5, with K2 as the must.
- **b04a's shine is still faint:** yes. At sheet size it reads as no shine. The card must say why (K2), and B4 already asks the printer for a printed sample on black. That is the right recommendation.
- **t03c's yellow box keeps «…علشان الطباعة تبدأ»:** acceptable as existing text (spec §5). It does not say we print in house, and the F7 line under it names «المطبعة أو الورشة». "New proof" is a build-file note (finding 12).

## Brief, spec and rulings: met or not

| Check | Result |
|---|---|
| Every picture of spec D drawn, both languages (b00 to b04, t01 to t05, c01, c02; b04b and t05a also as four crops, ruling 24) | met |
| No days anywhere for gloss; `gloss.made` «بينتج مخصوص ليك.» / "Produced for you." (b-, c- and t04 pictures) | met |
| No date on a team item's order page before her approval (ruling 19): t03a to t03d have no "expected by" and no tracking. "Placed on" and the 24-hour hold remain (allowed) | met |
| Ruling 12 «أسود مطفي» / "Matte black"; 13 business cards only (card text); 14 sample +40 and +100, never labelled inside a screen; 15 way 1 drawn; 16 one tick at checkout (t02c); 18 not shown | met |
| Ruling 20 prices: 240 (b01, b02), 470 (b03, b04a), 330 (t01c), 430 (t01a, t01b, t02a, t02b, t04), 505 (t02c, t03), 200 (c01), 430 (c02a, c02c behind the dialog), 260 (c02b), 380 (c02c dialog). Each checked on the picture in both languages | met (c02c's stop: finding 3) |
| Ruling 21: sheet at most 62dvh, card visible above, scrolled to «مين يحط اللمعة؟» (t01a, t01b) | met |
| Ruling 22: one-line message in the pill's slot as g09c (b02a, t02a); white card for boxes with a button (t01c, c01b) | met |
| Ruling 23: English chips "I'll place it" / "Our team places it +EGP 100", two columns, 44 px | met (measured 43 to 44 image px / 2 at 360 on both twins; 44 by the notes) |
| Ruling 25: «هحط اللمعة بنفسي» | met |
| Ruling 26: «لمعة بارزة 3D · الأمام · فريقنا هيحطها» / "3D raised gloss · Front · our team places it" (t02b, t03 items) | met |
| Spec "Changes" §1 c02c title, body, buttons; §2 F7 line on t03c and t05a only; §3 t04a disabled approve with `rv.glossTeam.noApprove`, `rv.shopEditHelpGloss`; t04c `shopEdit.noteLabelGloss` and only «ابعته للعميل يوافق» / «إلغاء»; §4 chips; §5 item and order lines of t03a to t03d | met, letter for letter in both languages, except c02c's double stop (3) and the English "then laminated" (4) |
| Wording keys of spec §4 on the pictures: `black.*` (help.print, back, layer, bgOn, check.ink, edge, pv.note), `gloss.team.*` (q, both choices, help, note, ph, needNote, printNote, proofLater, afterPay, working, doneReject, staffNote), `rv.reason.glossTeam`, `rv.glossTeam.note`, `gloss.ready.banner`, `gloss.off.*`, `gloss.proof.needOk` | met |

## Owner's standing rules

| Rule | Result |
|---|---|
| No printing in house | Met. Every line names a printer or workshop or only "printing"; the T4 card says the item goes to «الإنتاج» and on to «المطبعة أو الورشة». |
| «المطبعة / الورشة», never «مورد» | Met in the pictures and cards-2. The English side menu item "Suppliers, printers & …" (t04a) is the existing menu, not ours. |
| Prepayment only | Met: t02c «الدفع مقدّمًا وقت الطلب», t03a transfer box, F5. No cash on delivery anywhere. |
| Nothing made without a customer's order; nothing before her yes | Met: `gloss.team.help` "Nothing is made before you approve", F7 line, t04a disabled approve, server refusal in T4. |
| A team item cannot be approved for printing before she has seen the gloss (t04a) | Met on screen (disabled, reason beside it) and in the card (server refuses). Approval for her during waiting is the existing WhatsApp path and needs a note, after the proof was sent. |
| «الإدارة», «العميل», «الموقع» | Met: «العميل» on t04a, t04b and t04c; no «الزبون». |
| No days for gloss (his "B") | Met in the pictures. cards-2's header claims more than that (K1). |

## Journeys walked

**Black card, customer (b00 to b04).** Choose: sheet → black swatch (ring, name line with +40, help line) → close → toast with «تراجع» (way out: undo). Print: front designed in white; empty back stays black with its line; layers list with the locked row (no ✕, no grip); dark word → amber warning with words and a red dashed outline, chip «١ للمراجعة» (way out: change colour). Gloss: Gloss layer on black, lilac marks with halo, white −45° hatch, «حافة», 26% «تمام» → preview with `black.pv.note` (finding 5) → proof (summary, front, back, decision; white-edge line; two ticks; «موافق، اطبعوه» / «عايز تعديلات»). No dead end. Not drawn and not required: changing back from black (toast `black.bgOff`), tapping the locked row (K8).

**Team, customer (t01 to t05).** Choose: one-picture design → Gloss layer offer with the button (t01c, 330) → sheet: «مين يحط اللمعة؟», team chosen, +100, help line (t01a, 430). Note: typed (t01a); empty → red border, message under the box, focus in the box, no dialog (t01b). Way back: «هحط اللمعة بنفسي», undo, close. Design: Gloss half gone, one line in its slot (t02a). Cart: line with «فريقنا هيحطها», 430 (t02b). Pay: one tick + `proofLater`, 505, transfer in advance (t02c). Wait: not paid (t03a) → paid, team working (t03b) → proof waiting with the F7 line and the button (t03c) → proof (t05a: team message, F7 line, three views, two ticks) → second tick empty, error in words (t05b) → ask a change (t05c) → thanks with only «شوف طلبك» (t05d) → order page: change asked, with her words (t03d). Approve → the normal lines come back (described, not drawn: acceptable). No dead end. The one broken promise: the proof shows letters the team did not draw (finding 1).

**Team, staff (t04).** Review card: reason chip, her note with the side, paid pill, approve disabled with the reason, ask-changes, edit in editor with the gloss help line (t04a) → shop-edit editor with her note in the bar and the meter in the dock (t04b, finding 6) → save dialog with only «ابعته للعميل يوافق» / «إلغاء» and the gloss label (t04c). The change-request return to the team's list is not drawn (K6). Acceptable for this sheet.

**Leftovers.** c01a tag → c01b banner with price, «شغّلها» / «لأ، من غير لمعة», total stays 200. c02a confirm (430) → c02b toast with «تراجع» (260) → c02c both-to-front confirm, 380 in the body, «شيل لمعة الوش الخلفي» / «سيبها». Every dialog has a way out.

## Accessibility at 360 (measured)

- **Marks on black (b03):** lilac outline `#b07cf0` on the card `#1d1d1d` measures 5.6:1. White halo and no-gloss hatch are about 11:1 to 16:1. «حافة» pill text is 17:1. Non-colour signs: gloss is outline + ✦ + 45° hatch; no-gloss is −45° hatch + label. Pass (agrees with ds-consistency-2).
- **Tap targets:** t01a chips (ar, en), t03c «راجع البروفة ووافق عليها», c02c dialog buttons, t05d «شوف طلبك»: each measured at 43 to 43.5 CSS px across the coloured fill (anti-aliased corners; 44 by the notes). The b04b-4 approve button is 50. t04a buttons at 1366 are 44. Swatches: 44 hit area by the notes (not measurable from a picture). Pass.
- **Note field (t01b):** 2 px red border, message under the box in words in about `#ad3434` on white (about 6:1), focus kept in the box, label above, not by colour alone. Pass.
- **Error and state texts:** t05b «علّم على المربع التاني علشان تأكد مكان اللمعة.» in words; b02c warning with ⚠ and words. Pass.
- **Arabic digits and mirroring:** Arabic-Indic digits for money, counts, percent and dates in every Arabic picture. Phone numbers and order codes (POD-1003) stay Latin, as the site does. The pay box's «١.» shows a Latin "1." (existing page; cards-2 small print). Chips, tabs, swatches, toasts and dialogs are mirrored; the canvas is not. Pass.
- **Nothing sideways:** no phone picture scrolls sideways (scroll width 360 by both notes; no cut content seen on any twin).
- **Biggest case:** not drawn on this sheet (spec lists it; cards-2 "Not drawn yet" keeps the first sheet's list). Acceptable.

## cards-2.md: exact changes (OLD → NEW)

Must, before Management sees the sheet:

| # | OLD | NEW |
|---|---|---|
| K1 | `**No days are shown or promised anywhere, as you said ("B"). The pictures are in Arabic; each has an English twin.**` | `**Gloss adds no days, and no extra days are shown or promised for it, as you said ("B"). The checkout keeps today's delivery choices (see F8). The pictures are in Arabic; each has an English twin.**` |
| K2 | `  2. **Preview:** the turned card shows the shine, with the line` | `  2. **Preview:** the turned card shows the shine on the border and the logo (over the white name it hardly shows; see below), with the line` |
| K3 | `` `b04a-preview-black-ar-360.webp` AFTER: the preview · `b04b-proof-black-ar-360.webp` AFTER: the proof (shown in four`` followed on the next line by `  parts, b04b-1 to b04b-4).` | `` `b04a-preview-black-ar-360.webp` AFTER: the preview · `b04b-1-summary-ar-360.webp` · `b04b-2-front-ar-360.webp` · `b04b-3-back-ar-360.webp` ·`` followed on the next line by ``  `b04b-4-decision-ar-360.webp` AFTER: the proof in four parts (summary, front, back, your decision).`` |
| K4 | ``- **Pictures:** `t05a-proof-ar-360.webp` AFTER: the proof (shown in four parts, t05a-1 to t05a-4) ·`` | ``- **Pictures:** `t05a-1-ar-360.webp` · `t05a-2-ar-360.webp` · `t05a-3-ar-360.webp` · `t05a-4-ar-360.webp` AFTER: the proof in four parts ·`` |

Should fix (same text, can go in with the must-fixes):

| # | OLD | NEW |
|---|---|---|
| K5 | `- **After:** four moments, each with its own line, and no date and no tracking until she approves:` | `- **After:** four moments, each with its own line, and no delivery date and no tracking until she approves:` |
| K6 | `     back's gloss is kept, the front's stays, and the new price; «شيل لمعة الوش الخلفي» and «سيبها».` | `     back's gloss is kept, the front's stays, and the new price (430 becomes 380 = 200 + 180); «شيل لمعة الوش الخلفي» and «سيبها».` |
| K7 | `- The cart's label for a team item: today it says «جاهز للطباعة», which is not true before her proof.` | `- The check label for a team item, on the design and in the cart: today it says «جاهز للطباعة», which is not true before her proof (it shows in T2's pictures).` |
| K8 | `- The team's card while she has not paid yet.` | `- The team's card while she has not paid yet, and after she asks for a change.` |
| K9 | `- A dark logo or photo on black.` | `- A dark logo or photo on black; the message when she taps the locked black background (B3).` |
| K10 | `  3. **Proof:** three views per side on black, the lines «لمعة بارزة 3D: الوجهين» and «السلوفان: مط (داخل في السعر)»,` | `  3. **Proof:** three views per side on black, the rows «لمعة بارزة 3D» «الوجهين» and «سلوفان» «مط (داخل في السعر)»,` |
| K11 | `### F3. Should the team's fee be one flat amount per item (not per side, not per quantity)?` + blank line + `- **We recommend:** yes, counted from the staff time; look at it again after 30 days. +EGP 100 is a sample.` | the same two lines, then `- **Effort:** none (a price rule).` |
| K12 | `### F4. Should one change round be included in the fee, and any more be agreed with her by message?` + blank line + `- **We recommend:** yes.` | the same, then `- **Effort:** none (a rule for the team).` |
| K13 | `- **We recommend:** yes. No staff time on unpaid orders; an unpaid order is cancelled at the end of its hold, as today.` | the same line, then `- **Effort:** small (part of T3 and T4).` |
| K14 | `- **We recommend:** yes. Her yes on where the gloss goes is the point.` | the same line, then `- **Effort:** small (part of T4).` |
| K15 | `- **We recommend:** yes. It is drawn in T3 and T5; with a no, it comes out.` | the same line, then `- **Effort:** tiny.` |
| K16 | `- **We recommend:** yes, and until then her order page shows no date (as drawn in T3).` | the same line, then `- **Effort:** medium (the checkout's date for one kind of item).` |
| K17 | "Notes for the chief of staff" 1, 2, 3, 5, 6 and 9 | Delete. They are out of date: the redraw is opened and checked here; c02c, t03c, t04a and b00 are fixed; ruling 25 settles «هحط اللمعة بنفسي», and the card quotes it; K3 and K4 give the crop names; 380 is drawn; the size line is dark on every black picture. They sit below the owner's text, so he does not read them. |

Checked in cards-2.md and right as written:
- Every other Arabic and English quote matches the redrawn pictures letter for letter (B1a, B2, B3, B4 bar and preview line, T1 to T5, C1, C2 item 1).
- The sums 240 / 470 / 330 / 430 / 505 / 200 / 430 / 260.
- The count of 18 answers (B1a to C2, F3 to F8). Each decision is asked once: F1 and F2 in B1a and B1b; F6 and F7 are pointed to from T3, T4 and T5, not asked twice.
- A recommendation on every card; an effort line on every B, T and C card (F: K11 to K16).
- Nothing about «مورد», cash on delivery or printing in house.
- The B3 sentence "The size line above the card is drawn dark" is true on every black picture (label `#4a5160` on the stage).

## Counts

- **Pictures:** high 1 · medium 5 · low 7 · notes 2 (15 findings).
- **cards-2.md:** 17 changes (4 must, 13 should).
- **Must before Management:** findings 1, 2, 3, 4 and K1 to K4.
- **Build-file notes:** 3 (stop after a price), 8, 9, 10 and 12.

---

## Final confirmation (5 Dec)

**Verdict: ready for Management.** Nothing blocks. One low caption fix (T4, below) is recommended before sending. If it is not made, the sheet can still go.

**How checked:** I converted every redrawn webp file to PNG and opened the Arabic and English files side by side, with crops where needed. I read cards-2.md as it stands (04:28). I opened all 26 pages in sheets-2/ (built at 04:37, after the last pictures at 04:36), and checked the bottom of every card for its question box.

**The eight must-fixes: all closed.**
1. **t05a against t04b:** closed. "Gloss only" now shows the name's rectangle plus the disc. "Gloss over the artwork" shows the same two shapes, hatched. This holds in both languages and in the full frame and its crops. Each language's rectangle matches its own overlay (AR about 55/57 px high, EN 29/32). It is the same set of shapes as t04b's ⊘ rectangle and disc.
2. **Order 1003:** closed. It shows on t03b to t03d EN, t04a in both languages (POD-1003), t05a-1 in both languages and t05d EN. t03a only shows the payment box.
3. **c02c AR:** closed. It ends «السعر هيبقى ٣٨٠ ج.م.» with one full stop. EN says "The price becomes EGP 380."
4. **b00 and b01a:** closed. b00 is not in the sheet's manifest or on any page. Its files stay in img/, which is fine. b01a in both languages shows only the name line with its price («الورق: أسود مطفي +٤٠ ج.م.» / "Paper: Matte black +EGP 40") and the swatches. There is no help line and no "then laminated".
- **K1 to K4:** closed. They are in cards-2.md and on card-00, card-B4-a and -b, and card-T5-a, with crop names and the captions "summary / front / back / your decision" and "part 1 to 4 of 4".

**Pictures the designers had not opened: all fine.**
- t05a-1-en: Lamination row, «السلوفان» in AR, 1003.
- t05a-2 in both languages.
- t04c-en: the save window offers only Send and Cancel.
- t03a to t03c EN: the lines match T3, and there is no delivery date.
- t04a-ar: the sign-in row is hidden, approve is greyed with its reason, and there are no amounts.
- b04b crops 2 to 4: three views per side on black, the edge line «حواف الكارت ممكن يبان فيها خط أبيض رفيع بعد القص.», and two ticks.
- K10 is correct on b04b-1 and t05a-1: «السلوفان» «مط (داخل في السعر)» / "Lamination: Matte (included)".

**cards-2.md against the final pictures**
- **Header:** 16 questions, B2 to C2 and F3 to F8. That is 3 + 5 + 2 + 6. "no to the edge line" is offered once.
- **B1:** a decided note with his words and no picture.
- **Each decision is asked once:**
  - F1 and F2 are marked settled.
  - T1, T4 and T5 point to F3 to F7 instead of asking again.
  - F8 is about the checkout date. T3's no-date line refers to it and does not ask again.
- **One caption is no longer true (low; owner: UX designer):**
  - T4, After 2. The note is a dark bar at the foot of the design area in t04b (AR and EN), not in the top bar.
  - OLD: "opens her design with her note in the top bar («العميل عايز يلمع: «…»»)"
  - NEW: "opens her design with her note in a bar under it («العميل عايز يلمع: «…»»)"
- **All other quotes match the pixels:** B2, B4 (26%, the preview line, the proof rows), T1 to T3, T5, C1, C2 (430 to 260, 430 to 380), and the sums in "What these pictures cannot tell you".
- **Housekeeping (low; owner: UX designer; not on the sheet):** "Notes for the chief of staff" 1 to 6 are out of date (K17). They are below the owner's part, so they do not reach him.

**sheets-2/:**
- Nothing stale: no b00, no help line, no 18%, no 1005, no "then laminated", no old prices.
- Every picture has an AFTER caption that the card's text explains, including the four-part crops.
- All 16 question cards end with their question box: "The question / We recommend / Effort" on B2 to C2, and the question as the title on F3 to F8.
- card-00 (header), card-B1 (decided note), notes-a and notes-b agree with cards-2.md.
