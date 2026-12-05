# Rulings (chief of staff), three small pictures, 5 Dec 2026

1. Picture 1 is drawn for Operations and Management only: Finance has no right to «الإنتاج» (`src/roles.js`). The split tile is the recommended option; the renamed single tile is shown to Management as the alternative in words only, not drawn.
2. Picture 2: the recommended option is the one line at the top of the single panel; the others stay ticked, as card 23 approved. The alternative (don't open the panel) is not drawn: it changes what he approved.
3. Picture 3: A as specified (the bar's sentence, the button disabled but still focusable); B as specified (the e-mail chip greyed with its reason, WhatsApp chosen). The alternative for A (untick by itself) is not drawn.
4. Card 4's rule for pieces of several orders is still undrawn; Picture 3A only says so earlier. That stays on the list of owed pictures.
5. The split line in Picture 1 keeps today's order from «كل الطلبات» (`admin.js:3393`): the transfers first, then the orders waiting for payment («تحويلين للمراجعة، ٣ طلبات مستنية الدفع»). Same words, same order on both screens; nothing new to build for it. The frames are redrawn to match.
6. Every high and medium finding of `ds-consistency.md` is fixed in the redraw: the disabled button's focus (opacity .75 at focus), the reason outside the dimmed chip, the two-row bar at 360, the note box full width at 360.

## After the consistency check and the QA verdict (pass with fixes)

7. Picture 1 changes: in «الكل» the one group «مستني الدفع» becomes two groups, each matching its tile and its count: «مستني الدفع» (orders nobody paid; first, as card 16 approved) and right after it «تحويلات للمراجعة» (the customer sent a transfer, Finance has not checked it yet). No group ever holds the other kind. The split line under the group is dropped (the two groups and their own lead lines say it), so ruling 5 no longer applies. A group with nothing in it is not shown, as today. The UX designer writes the second group's lead line; the filter-on state of the new tile is drawn.
8. QA's must-fix is done in the redraw: Picture 2 and Picture 3A frames show the ticked pieces themselves (the list scrolled to «مستني يتبعت», ticks visible beside the panel or above the bar), and the "3 ticked, first opened alone" state is drawn.
9. Picture 3A: the bar's sentence is announced (`role="status"`); the UX designer decides whether a short second sentence names the way out; no new control.
10. Picture 3B: the reason sits outside the dimmed chip (ds-consistency high 2), so it reads at full `.muted` contrast.

## Rulings on the build note's check (5 Dec)

11. Check row 7: accepted. The new CSS rules go in `admin-orders.css`; `styles.css` is left alone.
12. All ten rows of `check.md` are applied to `handoff.md`.
