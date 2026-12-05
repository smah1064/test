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

## Fixes after the QA verdict (ux-spec §10, rulings 15–16)
**Timeline (§10.12).** The scratch order's dates were re-set in my scratch data copies so the page behind every frame tells the one story: received 2 Dec, ready 3 Dec, shipped 4 Dec, delivered Sat 5 Dec 12:10 pm, report 4:37 pm, «بنراجعها» 5:10 pm, remake no. 1 at 5:30 pm; the shipped frame has the new piece shipped Tue 8 Dec (3:00 pm, after the 1:00 pm check). WhatsApp stamped 5:45 pm. (Scratch `db.json` edited by script; the shared seed folder untouched.)

**Re-shot, same names, each opened (scrollWidth = width, no console errors):**
- r11: every `r11-form-*`, `r11-form-top-*`, `r11-form-end-*`, `r11-error-*` (ar, en 360; ar 1366), `r11-one-line-{ar,en}-360`, `r11-packs-{ar,en}-360`, `r11-card-{ar,en}-360`, `r11-card-ar-1366`. Headings «كام واحدة فيها المشكلة؟» / "How many have the problem?" with the hint «اختار من كل لون ومقاس.» (several lines only); one line: same heading, no hint; packs «كام باكو فيه المشكلة؟» / "How many packs have the problem?", row «باكو ١٠٠ كارت» / "Pack of 100 cards", «من باكوين» / "of 2 packs". The one-line frame's item card now ends «، ٥ قطع» / "· 5 pieces" (a comma in Arabic, so the dot is not read as a zero).
- r12 (ar, en, 360): `r12-card-{one,many}-*`, `r12-report-{one,many}-*`, new `r12-item-{one,many}-*` (the item's own status line in view), and new shipped-state frames `r12-card-shipped-one-*`, `r12-report-shipped-one-*`, `r12-item-shipped-one-*`. The item's status line now reads «بنعمل تاني: أسود M ×١» / "Making again: Black M ×1" (several: «أسود M ×١، XL ×٢»); shipped: «القطعة الجديدة اتشحنت يوم ٨ ديسمبر ٢٠٢٦: أسود M ×١». The «القطعة الجديدة» card row lists the pieces: «تيشيرت كلاسيك (أسود M ×١، XL ×٢): بنعملهم تاني دلوقتي» (`help.again.row`); one piece: «تيشيرت كلاسيك (أسود M ×١): بنعملها تاني دلوقتي». The report card in every r12 frame keeps «القطع: …». The one-piece frames are therefore no longer "today's page": they carry the new status line and row.
- E-mails `r12-email-answered-many-{ar,en}-360`: the spec's §10.8 wording («تقدر تتابعهم من صفحة طلبك، وهنبعتلك لما يتشحنوا» / "You can follow them on your order page, and we will write to you when they ship."). The other e-mail frames are unchanged.
- r14: `r14-message-{ar,en}-360` and `r14-before-ar-360` stamped ٥:٤٥ م / 5:45 pm (the "links work until Saturday 12 December" line is 7 days from 5 Dec).

**Caption for the card writer (not in any frame).** The "several pieces" frames (`r12-*-many-*`, and the e-mails `-many-`) are a sample of three pieces: her pick black M ×1 and XL ×2, and in those frames her note reads «٣ تيشيرتات وصلت فيها خروم: أسود M واحد وXL اتنين.» / "Three shirts arrived with holes: one black M and two XL." Caption: «عينة: ٣ قطع» / "Sample: three pieces". The one-line mug frame (5 mugs) is likewise a sample (the real mug is one piece; the count is changed in the browser).

**Could not do / left out.**
- `help.again.lineReady.*` (new piece ready, not shipped yet) is not drawn: the timeline has no such moment. Same look as the drawn lines, only the words change.
- A shipped frame for the several-pieces sample is not drawn: the spec gives no «shipped» row/state words for several pieces (`help.again.shipped` exists for one piece only), so the shipped frames are the one-piece case of the timeline.
- Delivered state (9 Dec) not drawn: the page shows today's «وصلت يوم …».
- `r12-card-*` frames show the tracking box, whose «now» line for several is `track.now.againMakingMany` («بنعمل القطع الجديدة (٣ قطع)»), as before; the one-piece line is today's.
- Servers stopped by PID; no link or sign-in word in any file (the order's link stays in the scratch file `f-order.json`).
- **Shipped card glitch (QA R5), mine.** In `r12-card-shipped-one-{ar,en}-360` my script read the card's "state words" with `textContent`, which also took in today's courier/tracking line (a separate muted `<br><span>` under the sentence), and then put that span back: so the courier line showed twice, and the first copy was glued to the time ("3:00 pmCourier: Bosta"). Today's page is correct (sentence, line break, one muted courier line). Fixed in `mock/f-r12.js`: only the sentence's own text node is used and the page's courier line is kept once. Re-shot the three shipped frames and, since the script runs every state, the other `r12-*` frames (unchanged apart from nothing). The other shipped frames (`r12-report-shipped-one-*`, `r12-item-shipped-one-*`) and the shipped e-mails (`r12-email-shipped-*`: courier and tracking are their own paragraphs in the real e-mail) were opened and have no such glitch. Servers stopped by PID.

## R2: names lists and photo sets ticked one by one (customer side, r20-r23)

Frames (ar 360 unless said; PNG at 2x in `img/`): `r20-ar-360` (her names form, field top), `r20-ar-360-scrolled` (the chosen line at the top of the sheet, rows box below, send button in view), `r21-en-360` and `r21-en-360-scrolled` (same, English), `r22-ar-360` (photo set: box scrolled to photos 8-12, the failed thumbnail on 9, photo 12 ticked with its stepper «كام نسخة فيها المشكلة؟» «من ٣» at 2) and `r22-ar-360-scrolled` (box at 28-33: photo 30, two copies, not ticked, no stepper), `r23-ar-360` (her report card with «الأسامي: …» and, under it, the order-page line) and `r23-ar-360-scrolled` (the line «بنعمل تاني: …» on the item). Scripts: `mock/f-r2.js` (r20-r22), `mock/f-r23.js` (r23); seeds `mock/f-seed-r2.js`, `mock/f-seed-r2b.js`.

How: the REAL order page of a delivered scratch order (60 invitation names, a 36-photo set) from the current /home/user/test code, the real sheet opened by the real page, and G's `PiecesMock.buildTicks` (kind names/photos, `note:'chosen'`, no hint line) inserted under the picked item. Nothing of G's is copied or redefined; I added no CSS (nothing in `f-pieces.css` changed: G's `.help-sheet .ask-pieces:has(.ap-tick) .ap-rows` 50vh rule wins over my older `.ap-rows { max-height:none }` by specificity, checked in the shots).
Injected by the mock (today's code stores no pieces): her ticks (names #3 منى سامي and #18 يوسف عادل; photos 7 and 12 with 2 of 3 copies), the report's pieces line and the order-page line (r23 ticks 7 names, so the first three then «و٤ كمان»), and the report's note text changed to «الطباعة باهتة في ٧ أسامي.» so it agrees with the 7 ticks. The failed thumbnail is an image with undecodable data (no 404 in the console).
Checks: scrollWidth 360 in every shot, no console errors; all tickable rows are labels at least 44 px high (the only shorter label is the search field's caption); with 60 names the chosen line, the 50vh box and the send button are in view together once the sheet body is scrolled to the chosen line (`-scrolled`, `r22`); in the first shot at 800 px high only about four rows show above the foot, as the ruling implies.
Decisions the spec left open: her form shows no hint line (the shared default hint is Management's «دول بس اللي هيرجعوا…», wrong for the customer; it is passed as empty). On a 360 x 800 phone the legend, search, «كلهم فيهم المشكلة», chosen line and 400 px box add up to more than the sheet body, so the body scrolls; a taller box is not possible without losing the foot. Photo 7 (ticked) and photo 30 (unticked, two copies) are far apart in the real list, so r22 and its scrolled twin show one each.
Things I noticed in shared parts, not patched: «#١» shows as «١#» to the eye in RTL (logical order is right); the English sheet shows Arabic names in a LTR line with «, » between them (names are the customer's data). The order page's own photo-item card shows «١٢×» reversed (today's page, not R2).
Not met: nothing from the list; the 1366 and dark frames were not asked for.

### R2 fix round (after G's PIECES-READY-R2b and ds-consistency "R2 frames")
Re-shot r20, r20-scrolled, r21, r21-scrolled, r22, r22-scrolled, r23 and r23-scrolled with the current shared files: «#١» reads right, no middle dot in the photo details, «شيل الكل» in `--ink`. Changes in my scripts only (`f-r2.js`, `f-r23.js`): plural «أسماء» («الأسماء:» on her card and in her note; the legend comes from G); her chosen line uses the new `noteClass: 'help-about'` option (her sheet's own box, no box of mine); photo 12's stepper shows 1 of 3 (the chosen line reads two photos; the list shows copies only above 1, as G's line does, so no brackets); r23 keeps its seven ticked names, and «و٤ كمان» is kept on one line with `white-space:nowrap` on that tail (mock only). `f-pieces.css`: comment added on the old `.ap-rows` override saying it must stay (counters, ruling 14) and that G's `:has(.ap-tick)` rule beats it only by specificity.
Not done: nothing.

### R2c fix round (qa-verdict-r2.md, ruling 21)
Re-shot r20, r20-scrolled, r21, r21-scrolled, r22, r22-scrolled, r23, r23-scrolled, and a new `r22-ar-360-unticked` (all 360, scrollWidth 360, no console errors).
- **r23:** her report card now shows its three steps at «بتتعمل تاني» (sent 4:37 pm, looking 4:52 pm, being made again 5:10 pm, the last current, «بنعملهم تاني دلوقتي» under it), as r12-report; the order-page line below still says «بنعمل تاني: …». Injected by `f-r23.js` (the real card's steps edited in the page; today's code has no such report). Caption for the owner: sample of 7 names.
- **r22:** the failed thumbnail is photo 21 (spec §11.8, r29). 21 and 12 are nine rows apart, so the failed thumbnail is in `r22-ar-360-scrolled` (box at 19-24), photo 12 ticked with its stepper at 1 of 3 is in `r22-ar-360` and photo 30 (two copies, unticked) in `r22-ar-360-unticked`.
- **Copies rule (21a):** her chosen line reads «اخترت صورتين من ٣٦: ٧، ١٢» (one copy each, no bracket; G's code adds a bracket only above 1) and her report card in this task is a names card, so no photo bracket appears anywhere in my frames. Photo rows show a photo's own copies in its detail line («٣ نسخ»), which is not the bracket.
- **r21:** the English chosen line now joins the Arabic names with «،» and keeps «منى سامي» whole; confirmed in the shot.
- **Names never break mid-name:** confirmed in r20, r21, r23 (chosen lines, the card's «الأسماء:» line, and the order-page line); the «و٤ كمان» tail is still kept together by my own nowrap (mock only).
- Comment in `f-r23.js` now says «الأسماء».
