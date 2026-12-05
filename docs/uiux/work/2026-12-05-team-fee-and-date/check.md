# Check of the build note for the two small pictures (handoff.md), 5 Dec 2026

## handoff.md (checked 5 Dec)

**Verdict line:** READY AFTER THE ROWS (11 rows; DECISION rows: 6, 8, 10). Every interface sentence on the approved pictures and cards matches the wording table word for word; the rules Q1 to Q4 and the sums 380, 455, 705, 555 match his answers and the pictures; the file and line citations hold except the cart ones in row 1.

Length after all rows: 15146 characters (now 13908).

### Row 1. handoff.md

The cart repricing citations point at the wrong lines: `cart.pricesUpdated` is shown at `cart.html:1721` and is the stop at «تأكيد الطلب» at `:1992` (`:918-928` and `:1684-1692` are the saved-items and price-sync code).

OLD:
```
`cart.html:918-928`, `:1684-1692`
```

NEW:
```
shown at `cart.html:1721`; the stop at «تأكيد الطلب» (`checkout.place`) at `:1992`
```

### Row 2. handoff.md

"Carries the team choice" can be read two ways: the field is not built yet. The main chat's note on #306 proposes `glossTeam: { sides, note }`.

OLD:
```
when a **ticked** item (`chosen()`) carries the team choice.
```

NEW:
```
when a **ticked** item (`chosen()`) carries the team choice (a design with `glossTeam.sides` not empty, the field the main chat named on #306).
```

### Row 3. handoff.md

The sums are not in the note; the builder needs them to check the pictures (cards.md, p2b, p2c, p2d-email-express).

OLD:
```
p2c: 530 + 75 + 100 = 705).
```

NEW:
```
p2b: 150 + 180 + 50 = 380, with 75 shipping 455; p2c: 530 + 75 + 100 = 705; p2d express email: 380 + 175 = 555).
```

### Row 4. handoff.md

Server rule is incomplete: `by` is set in two places, at placing the order (`app.js:5106`, `deliveryFor`) and again at confirmed payment (`app.js:5415`, `fromPayment: true`). Left alone, a team order would get a date counted from payment. The order page (`order.html:443`) also keeps today's text meanwhile.

OLD:
```
(as `afterPayment`, `app.js:554`); at her approval
```

NEW:
```
(as `afterPayment`, `app.js:554`). Both places that set `by` leave it out for a team order: placing the order (`app.js:5106`) and confirmed payment (`app.js:5415`, `fromPayment`). The order page keeps today's `delivery.afterPayment` text (`order.html:443`) until its own build; at her approval
```

### Row 5. handoff.md

Email: `deliveryText` (`notify.js:206`) also feeds the staff's WhatsApp (`:245`, the customer's word «موافقتك» would be wrong there), the plain-text part of this same email (`:307`, which the note wrongly lists as WhatsApp) and the payment-confirmed email (`:850`). Say which change and which not.

OLD:
```
`deliveryAfterApproval(d)` in place of `deliveryAfterPay` / `deliveryLine`, before and after payment (she pays first, then approves).
```

NEW:
```
`deliveryAfterApproval(d)` in place of `deliveryAfterPay` / `deliveryLine`, in the customer's order email: the HTML (`:288`) and the plain text (`:307` when it is not `forAdmin`), whether it is paid or not (she pays first, then approves). The staff's WhatsApp (`:245`) and the staff copy of the text (`:307` with `forAdmin`) stay as today: «موافقتك» is the customer's word. Do not change `deliveryText` for them.
```

### Row 6. handoff.md

DECISION. The payment-confirmed email (`notify.js:850`) is on no picture, but with no `by` it would say "of confirmed payment", which is untrue for a team order. Recommendation: build it with the same approved line (`deliveryAfterApproval`, words already on p2d), and tell Management in the "send it?" message.

OLD:
```
- The payment-confirmed email and the WhatsApp text also use `deliveryText` (`notify.js:245`, `:307`, `:850`); not drawn. Our recommendation: the same approval line there, since the date would otherwise be untrue; confirm with Management.
```

NEW:
```
- The payment-confirmed email (`notify.js:850`) for a team order. Built meanwhile: the same approved line as the order email (`deliveryAfterApproval`), because today's text would say "of confirmed payment", which is untrue. Management is told when he is asked "send it?"; if he says no, the day is left out of that email.
```

### Row 7. handoff.md

`gfee.log` is not an i18n key and `{what}` is ambiguous: the waiting line shows the approval's own summary (`app.js:8668`), while the activity log (`:10904`) is written after the change. Both must read old → new, so the approval's summary needs the value before (`:8382`).

OLD:
```
| `gfee.log` (also `{what}` above) |
```

NEW:
```
| `gfee.log` (server text with `enAr`: the activity line at `app.js:10904`, and the approval's summary at `:8668` that the waiting line shows as `{what}`; the old amount comes from `:8382`) |
```

### Row 8. handoff.md

DECISION. "A product that takes gloss later gets the same amount by the same write" is not true of the store: a later product has no entry in `glossTeamFees` and would show 50. Recommendation: keep the amount also as one stored value that `syncCatalog` (`app.js:974-981`) gives to every product with a default and no entry of its own; this is Q1 (one fee for all).

OLD:
```
- A product that takes gloss later gets the same amount by the same write.
```

NEW:
```
- The PUT also keeps the amount as one stored value (`store.db.glossTeamFee`); `syncCatalog` gives it to every product with a default and no amount of its own, so a product that takes gloss later gets it with no new save.
```

### Row 9. handoff.md

Test 5: how the editor's chip reads when the fee is 0 ("+٠") is on no picture and is the «editor» chat's file.

OLD:
```
and the chip shows +٠.
```

NEW:
```
and the site uses 0 (how the chip reads at 0 is not drawn).
```

### Row 10. handoff.md

DECISION. Test 9 can be read two ways (is the fee card hidden when gloss is off?). No picture hides it. Recommendation: the card is always there (a stored setting; nothing drawn hides it); only the customer side depends on gloss.

OLD:
```
9. Everything above with gloss switched off: no fee card is needed for customers, and no checkout line changes.
```

NEW:
```
9. Gloss switched off: the fee card still shows (no picture hides it) and saves; customers see no team choice, so no checkout line changes.
```

### Row 11. handoff.md

Not-in-file list: add what is not drawn and was named above, so a builder does not invent it.

OLD:
```
- A fee per product.
```

NEW:
```
- A fee per product.
- How the editor's chip reads when the fee is 0.
```

## Not fixable by a row

- Not opened: the English twin pictures, p1a, p1c-finance-send, p1c-view-only, p1d-empty, p1d-negative, p1e, p2a, p2d-email (standard). Words on them were compared with cards.md and ux-spec.md, not read from the pictures.
- The editor's chip reads `product.glossTeamFee`; no client file reads it yet (built by the «editor» chat), so that link is unverified.
- The staff-facing label «أجر اللمعة» / "Gloss fee" in the approvals list and the refused-page name (`app.js:668`) are the same words as the drawn activity line; no picture shows them in those places.
- Nothing was run in a browser.
