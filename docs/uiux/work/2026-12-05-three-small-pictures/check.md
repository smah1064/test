# Check of the build note for the three small pictures (handoff.md), 5 Dec 2026

## handoff.md (checked 5 Dec)

**Verdict line:** READY AFTER THE ROWS (10 rows; DECISION rows: 7). Every interface sentence in the build parts is word for word on cards.md, ux-spec.md (last section) and the frames I opened (q1b, q2b, q3a, q3b); nothing sits outside "Not in this file". The server sentences match `src/i18n.js:176` and `:178`.

Length after all rows: 19619 characters (now 19083).

### Row 1. handoff.md

Citation off by one: the pill is built at `admin.js:2297` (2296 is a comment).

OLD:
```
«مستني موافقة الإدارة» (`:2296`).
```

NEW:
```
«مستني موافقة الإدارة» (`:2297`).
```

### Row 2. handoff.md

The filter code at `admin.js:2366` hides only `#awaiting-pay`; with two groups and `Q_PARTS.check`, every other filter must hide both, and each tile its own. Say it, or a builder leaves `#awaiting-check` visible under «متأخر».

OLD:
```
- With filter `pay`, only the first group shows; with filter `check`, only the second; with «الكل», both.
```

NEW:
```
- With filter `pay`, only the first group shows; with filter `check`, only the second; with «الكل», both. Extend `:2366`: `#awaiting-pay` is hidden unless `parts` includes `pay` and it has rows; `#awaiting-check` unless `parts` includes `check` and it has rows; any other filter hides both.
```

### Row 3. handoff.md

The rule for `.pay-row` is left as a comment ("the rest of today's :201 rule"), which can be read two ways. Today's `:201` declarations, written out.

OLD:
```
body.na .q-pay-group .pay-row { /* the rest of today's :201 rule, unchanged */ }
```

NEW:
```
body.na .q-pay-group .pay-row { margin: 0; border: 0; border-top: 1px solid var(--line); border-radius: 0; box-shadow: none; padding: 12px 16px; }
```

### Row 4. handoff.md

Gap 2 asks to "check" the expired-order difference; it is not real. An expired payment is set together with `cancelled` (`src/app.js:5849`), and both lists skip cancelled orders (`:9718`, `:9809`). `waitsForPayment` (`:4950`) and `:9809` agree for every live order.

OLD:
```
2. **Expired orders.** «الإنتاج» takes every prepaid order not yet paid (`waitsForPayment`, `src/app.js:4950`). «كل الطلبات» also leaves out `status === 'expired'` (`:9809`). If an expired order is ever not cancelled, the two screens would differ by it. Check that, and count it the same way on both.
```

NEW:
```
2. **Expired orders: no difference.** An order's payment becomes `expired` only together with `cancelled` (`src/app.js:5849`), and both screens skip cancelled orders (`:9718`, `:9809`). Nothing to change.
```

### Row 5. handoff.md

Test scenario can be read as 3 unpaid orders in all (then the tiles could not read 4 and 2).

OLD:
```
With 3 unpaid orders, 2 transfers to check and 1 overpayment waiting for approval: the tiles read 4 and 2
```

NEW:
```
With 3 orders nobody paid, 2 transfers to check and 1 overpayment waiting for approval (6 unpaid orders): the tiles read 4 and 2
```

### Row 6. handoff.md

Citation: the handler is `admin.js:1505-1507` (`if (open.disabled) return;` is line 1507).

OLD:
```
The click handler at `:1505-1506`
```

NEW:
```
The click handler at `:1505-1507`
```

### Row 7. handoff.md

DECISION. Where the three CSS rules go is read two ways ("before or beside `styles.css:102`" is the shop's shared sheet). Recommendation: all four rules in `admin-orders.css`; `styles.css` is not edited.

OLD:
```
the first two go before or beside `styles.css:102`'s `.btn:disabled`:
```

NEW:
```
all four go there (the first two repeat the values of `styles.css:102`'s `.btn:disabled`; `styles.css` itself is not edited):
```

### Row 8. handoff.md

The phone rules apply to every pick bar, so today's one-row bar (one order ticked, no sentence) would become two rows at 360, a change nobody approved. Scope them to the two-order state with a class.

OLD:
```
- When the ticked pieces span 2 or more `orderId`s:
```

NEW:
```
- When the ticked pieces span 2 or more `orderId`s (`renderPickBar` also toggles the class `q-pick-two` on `#pick-bar`, so the phone rules below apply only then and today's one-row bar stays as it is for one order):
```

### Row 9. handoff.md

Same: scope the phone CSS to `.q-pick-two`.

OLD:
```
@media (max-width: 999px) {
  .q-pickbar .q-pick-n { flex: 1 1 100%; order: 0; }
  .q-pickbar .q-pick-why { order: 1; padding: 0; background: none; border: 0; color: var(--ink-3); font-size: 13px; }
  .q-pickbar .btn { order: 2; flex: 1 1 0; white-space: normal; }
}
```

NEW:
```
@media (max-width: 999px) {
  .q-pickbar.q-pick-two .q-pick-n { flex: 1 1 100%; order: 0; }
  .q-pickbar.q-pick-two .q-pick-why { order: 1; padding: 0; background: none; border: 0; color: var(--ink-3); font-size: 13px; }
  .q-pickbar.q-pick-two .btn { order: 2; flex: 1 1 0; white-space: normal; }
}
```

### Row 10. handoff.md

R3b: today the chip's `ok` flag also drives the «(مفيش إيميل)» text inside the chip; passing `ok = false` for a place that has e-mail would print it. Say what to do.

OLD:
```
- When the place has an e-mail, the e-mail chip is `label.chip-radio.is-off` with its input `disabled`.
```

NEW:
```
- When the place has an e-mail, the e-mail chip is `label.chip-radio.is-off` with its input `disabled` and without today's «(مفيش إيميل)» inside it (that text stays only for a place with no e-mail, as today).
```

## Not fixable by a row

- Confirmed sound: the shared class `q-pay-group` with `#awaiting-check` (no other file or rule uses `#awaiting-pay` beyond `admin.js:2290`, `:2304`, `:2366` and the CSS lines named; the class selectors keep today's look for the first group); the request to count the same way on both screens is not needed (row 4).
- Confirmed: all other file:line citations (admin.html, admin.js, admin-orders.css, admin-shell.css, i18n keys, `src/app.js:4950`, `:9721`, `:9730`, `:9809-9813`, `:12397`, `:12404`, `src/i18n.js:176`, `:178`, `roles.js:78`) hold; code is unchanged since `08692e01`.
- Not opened: the English twins, the 1366 twins other than q1b and q2b, q1b2, q1c, q1d, q2a, q2c, q2d, q3a-focus, q3b-before; their words were compared with cards.md and notes.md.
- Reading "two ways" left as is: in R2, whether the line stays if the team unticks the others while the panel is open (the note says the line shows while the panel was opened from the bar with 2 or more ticked; harmless either way).
- Nothing was run in a browser.
