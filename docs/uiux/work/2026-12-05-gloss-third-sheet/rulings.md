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
