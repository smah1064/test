# Notes F: the customer's side and the printer's or workshop's message (#337: r10, r11, r12, r14)

Designer F, 5 Dec 2026. Code at `f4ae39f` (read-only copy); sample order POD-1001 from G's seed. Scripts: `mock/f-*.js`, `mock/f-pieces.css`. Pictures: `img/`.
Run: `NODE_PATH=/opt/node22/lib/node_modules node mock/f-r11.js` etc. (servers on 4496, 4521, 4522; see "How"). Every frame was opened and looked at; none is wider than its screen (checked: scrollWidth = width).

## How the frames were made
- Frames are the REAL order page (`/order?id=…&k=…`) on my own local servers. The real sheet «مشكلة في قطعة» is opened by clicking the real button; the new field is injected by a script. Nothing else is changed, so BEFORE frames are today's screen untouched.
- Three copies of G's seed (never the seed folder itself): `f-data` (port 4496, her report open: the report card), `f-data2` (4521, report removed so the form has no «open report» note), `f-data3` (4522, report solved by a remake in progress: the «القطعة الجديدة» card). `f-data2/3` were edited in `db.json` directly (scratch only).
- Stepper: G's `pieces-shared.css/.js` (`PiecesMock.build`), not edited. My only overrides are in `mock/f-pieces.css` (list below).
- Sign-in: the customer's page needs none. No sign-in names appear.
- Mug of 5 and the packs: the sample mug is one piece, so for the «كام واحدة؟» frame the API answer is changed in the browser (route) to 5 mugs; the packs frame is the real 2 packs of 100 cards.
- Numerals: Arabic digits in Arabic frames, Latin in English (the size labels' «100 كارت» turned to «١٠٠» in the row text, as the page does).

## Frames (img/)
| File | What |
|---|---|
| `r10-form-before-ar-360`, `-en-360` | BEFORE: today's form, whole item only. Real, untouched. |
| `r11-form-{ar,en}-360`, `r11-form-ar-1366` | AFTER: «أنهي قطع؟» under the picked item, 10 steppers grouped by colour, black M = ١. (360: scrolled to the field; 1366: top of the dialog.) |
| `r11-form-top-*`, `r11-form-end-*` | Same form scrolled to its top (item card + start of the field) and to its end (what happened, photos, note), to show the whole sheet in order. |
| `r11-error-{ar,en}-360`, `r11-error-ar-1366` | Nothing picked: «اختار قطعة واحدة على الأقل.» under the hint, red border on the rows, focus ring on the first «+». |
| `r11-card-{ar,en}-360`, `r11-card-ar-1366` | Her report card with «القطع: أسود M ×١» («Pieces: Black M ×1»). |
| `r11-one-line-{ar,en}-360` | One line of 5 mugs: «كام واحدة؟», one stepper, «من ٥». |
| `r11-packs-{ar,en}-360` | 2 packs of 100 cards: «كام باكو؟», «من ٢». |
| `r12-card-one-*`, `r12-card-many-*` (ar, en, 360) | The green «القطعة الجديدة» card and the tracking box with its «دلوقتي:» line. One = today's real page (unchanged). Many = «القطع الجديدة», «بنعملهم تاني دلوقتي», «بنعمل القطع الجديدة (٣ قطع)» (English likewise). |
| `r12-report-one-*`, `r12-report-many-*` | The report card's last step («بتتعمل تاني» + «بنعملهم تاني دلوقتي») and the item's own status line under it. |
| `r12-email-shipped-{one,many}-*`, `r12-email-answered-{one,many}-*` (ar, en, 360) | The real e-mails (see below). `one` = today's real e-mail; `many` = the spec's wording. |
| `r14-message-{ar,en}-360` | Printer's or workshop's WhatsApp, remake, they pay. Dashed outlines = new or changed lines; legend under the phone says they are not part of the message. |
| `r14-before-ar-360` | Today's real message for a remake of that one piece: every line (23 pieces), no word that it is a remake. |

## Reused / new (design-system)
- Reused as they are: `dialog.help-sheet` (sticky head and foot, own scroll), `.help-pick-item`, `.help-err`, `.help-hint`, `.help-report-kind`, `.help-again`, the tracking box; G's `.ask-pieces`, `.qty-step`, `.qty-dot`. No new token, no new colour, weights 400/700, light only.
- Overrides in `mock/f-pieces.css` (all over G's shared css, reasons in the file):
  1. The rows area has NO own scroll on the customer's sheet (`max-height: none`): the sheet already scrolls its body (ruling 9 point 8); a second scroll area inside it would trap the thumb.
  2. On a computer «من ٤» stays beside the line's name (`.ap-of` inline) and the stepper sits at the row end; G's separate «من ٤» column is for Management's 288 px-wide-to-wide dialog with its column heads, which the customer does not have.
  3. Tighter legend/hint spacing and no top line on a lone row.
  4. `.qty-dot` rule copied from `quantities.css` (that file is not loaded on the order page): the same rule, so the build needs it loaded or copied.
  5. A focus ring on the stepper buttons.

## Decisions the spec did not settle
1. **Where the field sits:** directly under the picked item's card (spec J1 step 3 «opens under it»), as a nested fieldset in the items list. It follows the item you pick; if you pick another, it moves and clears.
2. **No total line on the customer's form** (the spec gives none; G's total is Management's). The counts are in the steppers.
3. **The error is inside the field**, under the hint, with a red border on the rows, because the sheet's own `.help-err` sits at the very end of a body ten lines long, out of sight on a phone. The server's/old `.help-err` is not drawn (build can keep it for other errors). Focus goes to the first «+» (the «−» is disabled at 0).
4. **One line (mug) and packs:** no hint line (the hint says «من كل نوع», which means several lines); the legend is «كام واحدة؟» / «كام باكو؟»; the row's name is the line («أبيض، ٣٢٥ مل») or the pack («١٠٠ كارت»). One pack or one piece: no field at all (as the spec).
5. **Report card line** «القطع: أسود M ×١»: one string (`help.piecesLabel`), drawn as the card's «حصل إيه؟» line (muted label, bold list), under the item and above «حصل إيه؟». The muted/bold split is only styling on the part before the first colon; if the build wants a single run, bold all.
6. **Several-pieces e-mail/page texts: which pieces** — sample shows 3 pieces «أسود M ×١، XL ×٢» ("Black M ×1, XL ×2"); `{pieces}` = «٣ قطع» / "3 pieces".
7. **WhatsApp:** order of the new lines, none fixed by the spec: `T.redo` (bold, after the greeting) → the job lines (the code of the remade line, colour/size and quantity cut to the one piece) → `T.redoWhy` as «*المشكلة:* …» in the job lines' own label style → `T.redoFree` (bold) → files. The reason in the sample is «وصلت مكسورة أو فيها عيب» (the report's kind). The legend text under the phone is mine (new, not a spec key).
8. **Frame size:** the 360 sheet frames are 360 × 800; the 1366 ones 1366 × 1000 so the dialog shows more rows.

## What I could not do / what is approximated
- The e-mails: I ran the REAL builders (`againShipped`, `problemAnswered` in `src/notify.js`) locally with the sample order, the mail call going to a throw-away local port (nothing sent). For `many` the one sentence is replaced by the spec's wording (exact), everything else is the real HTML. A small «الموضوع / Subject» bar is added on top by me (subject from the real e-mail; for «shipped, several» the spec's subject). The e-mail font is the real one (Tahoma/Arial: the browser's fallback here).
- Today's code stores no pieces, so «أسود M ×١» in the report card and the field's pre-set counts are injected. The «القطع الجديدة» texts are swapped in the page's own text (not through `POD.t`, the keys do not exist yet).
- `help.res.remadeMany` / `remadeDoneMany` (the report's «solved» line after delivery) and `track.now.againReadyMany/ShippedMany` are not drawn: same look as the drawn ones, only the words change. Say if you want them as frames.
- The WhatsApp frame text is the real message from `whatsappText` with sample file labels and links shortened to «https://…»; the printer's name is the sample house.
- Context7 was not used (proxy 403); nothing here depends on a library's behaviour beyond what the page already does.
- No dark mode (design system: light only).

## Fixes after the consistency check
1. `mock/f-pieces.css`: deleted the `:focus-visible` rule, both `.qty-dot` lines and the `--ink-3` hint override (G's shared field now carries them). Kept: rows without their own scroll on the customer's sheet; «من ٤» beside the name on a computer. `pieces-fit` not used.
2. r14 legend: «المطبعة / الورشة هي اللي بتتحمل» and "at the printer / workshop's cost" (re-shot `r14-message-ar-360`, `r14-message-en-360`).
3. Chosen: at 1366 the rows box is capped at 380 px (start-aligned), so the stepper no longer sits at the far end of the 560 px sheet. Phone widths are unchanged.
Re-shot, same names: every r11 form, top, end, error, one-line and packs frame (ar and en, 360; ar 1366). Each: scrollWidth = its width, no console errors; stepper buttons measure 44 px. The keyboard focus ring shows on the first «+» in `r11-error-ar-360` and `r11-error-en-360` (G's shared rule). Not re-shot: r10, the report-card frames r11-card and r12 (they do not show the field), and r14-before. My server (4521) is stopped by PID.
