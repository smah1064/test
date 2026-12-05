# Rulings (chief of staff), raised gloss third sheet, 5 Dec 2026

1. Six questions as the spec has them (Q1 the line's words; Q2 a team item never says «جاهز للطباعة» before her proof; Q3 black: the locked background and a dark logo; Q4 the small editor messages; Q5 one side by the team and one by her; Q6 the team's card while unpaid and after a change request).
2. Q1 keeps ruling 26's separator « · » («لمعة بارزة 3D · الأمام»; team: «… · فريقنا هيحطها»). The colon is not drawn.
3. Dropped, as the spec found no change is needed: the order email's opening for a team order; the Review screen as Operations sees it (the card shows no amounts). Both are said on the sheet's notes.
4. Drawing is split in two: the editor's frames (Q2's chip, Q3, Q4, Q5's editor part) by the designer who drew the black card; the cart, proof, order page, emails and dashboard frames (Q1, the rest of Q2, Q5's cart line, Q6) by a second designer.
5. Frame ids: `h1…` for Q1, `h2…` for Q2, and so on; names `<id>-ar|en-1366|360.png`; scale 2.

## Rulings after my look at the non-editor frames (5 Dec, evening)

6. **No tick on the team item's cart line (h2b).** The designer left the «✓» off `cart.proofLine.team` («فريقنا هيحط اللمعة ويبعتلك بروفة»). Kept: a tick means "ready", and Q2 is exactly about not saying ready before her proof. The spec's key keeps its words, without the tick. The card for Q2 says so in one line.
7. **The first-proof box says the printer or workshop once (h2d, h2e).** The new hint ends «بعدها الطلب بيروح للمطبعة أو الورشة», so the older separate line of t03c is not repeated under it. Kept.
8. **The "before" of h2a is the real cart** («✓ جاهز للطباعة»), not the spec's «⚠ فريقنا هيراجعه…» (that only shows once the team option is built). The card's "today" sentence follows the picture.
9. **Checked by me on every Arabic frame:** no sign-in first name (side menu reads «الإدارة», the customer is «عميل تجريبي»), the sums (330 / 405 plain; 380 / 455 team; 430 with both sides), the bare «الأمام» in every "before" is the gloss choice (the print side is on its own line).

## Rulings after my look at the editor frames (5 Dec, evening)

10. **`gloss.team.resetSide` in Arabic loses its «الـ»**: `{side}` is already «الوش الأمامي», so the sentence starts with `{side}` as drawn in h5d. The spec's key is corrected to match the picture; English keeps the lowercase side word.
11. **The shop-edit dialog is drawn as the real one** (`#shop-edit-ask`, its message line in the danger colour as today), not the `dialog.ask-form` named in the design-system check. Kept; the consistency check says whether the build note names a class.
12. **No tick on `check.okTeam`** («تمام. فريقنا هيحط اللمعة»), same reason as ruling 6.
13. **A toast's action is 44 px high and never wraps; the toast sits above the price bar** so it never covers «أضف للسلة» (h3a, h4a, h5d). Build note for the «editor» chat.
14. **«خلفية سودا» in the layers list becomes a control that can take focus (44 px)**, so the locked message can be reached by keyboard and touch. Build note for the «editor» chat.
15. **Frame names keep both designers' ids** (`h2a-cart…` and `h2a-chip…`, `h5a-cart…` and `h5a-mixed-sheet…`): the file names differ, and the cards name files, not ids.
16. **Checked by me on every Arabic editor frame:** sample card only (a made-up name), no sign-in name, sums 380 (team, front), 480 and 430 in the both-sides frames as the designer's notes explain, the existing «بينتج مخصوص ليك» line untouched.

## Rulings after the QA verdict (pass with fixes; two must-fix; 5 Dec, evening)

17. **The team order's email uses the approved line** `mail.deliveryAfterApproval` («… من موافقتك على بروفة اللمعة»), never a date counted from the order (QA 1, must fix; designer E).
18. **At 1366 the team's side has no Print | Gloss switch either**, only the note, as at 360 (QA 2, must fix; designer C).
19. **Proof versions on the team's card:** the order's own first proof is «نسخة ١» (h6a); the team's proof she answered is «نسخة ٢» (h6b); after her second change request «نسخة ٣» (h6c) (QA 4).
20. **The Q2 "before" frames carry Q1's line and the fee** (they isolate Q2); the card says "before (with Q1's line)" (QA 5).
21. **Not raised here:** the existing sentence "Printing starts soon" on the order page (the old QA finding 35) still waits for Management's OK to raise; it is not part of this sheet.
22. **Each question's "your yes also covers" line carries what the verdict lists** (the order page still shows the print side at the end; no tick on the team item; the «خلفية سودا» row becomes a button; the toast's place on phones; 480 while the team places one side and 430 when it goes back to her; staff cannot open the editor for an unpaid team item; the second-change line is a reminder only).
23. After she asks for a change (h6b, h6c) the off «وافق على الطباعة» line is the new `rv.glossTeam.noApproveAgain`: «العميل لسه ما شافش اللمعة بعد التعديل. عدّلها وابعتله البروفة الجديدة الأول.»; `rv.glossTeam.noApprove` shows only before the team's first proof (h6a). Found on the assembled sheet by the chief of staff; spec, frames and card U6 follow.
24. The customer's order-page frames (h1e, h2d, h2e) never show the blue "our team is reviewing this design" box together with the waiting-for-her-approval box; a re-run had left that mix, re-shot.
25. After the QA re-confirmation: U4's small print gives the 380 as a card printed on both sides (200) with her own gloss on the front (180); U5 step 1's English follows the frames ("will place", "You'll see"). U4 step 3 keeps "32 of 500" in English: it translates the Arabic picture the sheet shows («٣٢ من ٥٠٠»); the English twin happens to show 42.
