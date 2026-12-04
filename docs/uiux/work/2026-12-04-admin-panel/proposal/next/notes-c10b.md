# Card 24 pictures: how they were made (designer, 4 Dec)

Files (all in `proposal/next/img/`, WebP q85, 360 px wide, Arabic, deviceScaleFactor 2): `c10b-1-back.webp` (720 x 1716), `c10b-2-account.webp` (720 x 1618), `c10b-3-set.webp` (720 x 1040).
Scripts: `scratchpad/admin/ui4/c10b.js` (pictures 1 and 2) and `c10c.js` (picture 3), on top of designer 2's `lib.js`.

## Method (same as the other cards)
Own scratch copy of the golden data (`ui4-data`), server on port 4474, signed in as Management, phone 360. Run-time DOM/CSS changes only; nothing saved, no PUT sent (unlike card 10's AFTER, the days were NOT set, so the page is the test copy as it is). Test account: «ورشة المعادي لليزر والـCNC (تجريبي)», because it is card 10's account, it has two jobs with it (#1007, #1008) and one back (#1021), and its days are not set (as are all six). Blue ring only on what is new.

1. **Jobs part:** card 10's AFTER head and «شغل عندهم دلوقتي (٢)» rebuilt as in `c10-after-1` (red «متأخر ٤ أيام» and agreed days are the same run-time edits card 10 used), then a `details.na-fold` «رجع منهم (١)», open, holding the real #1021 row (tag «رجعت», product, day sent, cost) and the real note `fin.j.note` at its end. Ring on the fold.
2. **«الحساب», not set:** the real four tiles, with the «متأخر من …» line removed and the tile's red state taken off; a line «أيام الآجل: مش متحددة» (amber `na-tag amber`), the hint, «حددها» (link-btn, 44 px high); today's money buttons; «فواتير لسه ما اتدفعتش كلها» where each tag is replaced by «لسه ملهاش ميعاد» (the default grey tag). Ring on the amber line + hint + «حددها» together and on the tags.
3. **Window:** today's real «عدّل البيانات» dialog (not edited), `30` typed in «أيام الآجل (٠: كاش)» by keyboard events, box focused, not submitted. Ring on the box.

## Differences from the spec
- Picture 2 shows only the first two of the open lines (the spec says "the top of").
- Picture 3 has no keyboard drawn: the viewport is cut to 360 x 520 to stand for "above the keyboard"; «احفظ» is visible.

## Forced choices
- Picture 2: «كشف الحساب» (545 px tall, between the money buttons and the bills) is hidden (`display:none`) so the money line and the bills fit one picture. The page keeps it; it is only left out of the picture. The waiting-money and house-invoice cards were not in card 10's picture either (none in this data).
- The amber line is a `na-tag amber` (existing component), not plain text like «أيام الآجل: ٣٠ يوم» in card 10; so the "not set" state stands out as the spec asks. The build may use plain amber text instead.
- Redrawn after the design-system check (`ds-check-2.md`): the days line keeps card 10's shape («أيام الآجل:» plain text, only «مش متحددة» is the amber tag), and the hint and «حددها» sit in one wrapping row, so the ring holds no empty band. This replaces the first choice of an all-amber line and the stacked hint and button (and the matching "airy ring" remark below); picture 2 is now 780 css px high.
- Redrawn again (final review rows 24.8, 24.9): the hint reads «لحد ما تتحدد، مفيش فاتورة هنا بتتحسب متأخرة.» («فاتورة» for «حاجة»), and «حددها» is now at least 44 px wide as well as high (min-width 44 px, 8 px side padding).
- The fold's ▴ comes from CSS on the summary (the title text is exactly «رجع منهم (١)»).
- On the bills' tags I added 4 px top margin only so the blue ring does not cross the line above (today the tag's box overlaps the title's box by 2.5 px; nothing visible changes).
- Picture 3's page behind the window is today's page (dimmed), not card 10's reordered page.
- Not drawn (not in the three pictures): the fold open by itself with the amber «من غير سعر ({n})» tag, the computer layout, English.

## What reads badly (report only, not fixed)
- In the window, the label «أيام الآجل (٠: كاش)» is shown by the browser as «(:٠ كاش)»: the colon after the digit is moved by right-to-left ordering in today's page. The text key is as in the spec.
- The hint and «حددها» use three lines of height with white space between them (the link button is 44 px high and sits at the end of the line); the ring around them looks airy.
- Words: no printer/workshop is called «مورد», no cash on delivery, nothing about printing in house appears in the pictures. Not seen: any word breaking a rule. (Known, outside the pictures: the log line «بيانات مورد» of open question 3.)

## Hand-over pictures

Six files in `img/handoff/`: `c10b-1-back`, `c10b-2-account`, `c10b-3-set`, each as `-1366-ar` and `-360-en` (WebP q85, ×2). Same test workshop, same role (Management), same method as above (run-time DOM/CSS only, nothing saved or sent), same rings. Script: `scratchpad/admin/ui4/hand.js`. English uses today's keys, plus the spec's table for the new strings: "Back from them (1)", "Days to pay: not set", "Until they are set, no bill here counts as late.", "Set them", "No due date yet".

- Forced choice (360 en): the amber tag in the days line carries only the value, "not set" (the spec's key is "Days to pay: not set"; the plain text before it is "Days to pay:", as in card 10).
- Forced choice (360 en): the English wording of the card 10 parts that the pictures rebuild by hand («Jobs with them now (2)», "4 days late", "Due Monday 30 November", "Open in “At printers & workshops” ›") is the same as designer 2's card 10 English pictures, not a new key.
- No English missing: every new string of card 24 has its English in the spec's words table. «من غير سعر ({n})» (amber tag on the fold title) is not drawn, so its English "No price ({n})" is not shown.
- Forced choice (1366 ar): pictures 1 and 3 are whole windows with the right-hand menu (as the card 10 computer picture); picture 2 starts at «الحساب» and so shows the menu's lower half. The fold is full width under the jobs, as the spec says. «كشف الحساب» is again left out of picture 2.
- Forced choice (1366 ar, picture 2): the ring holds the days line, the hint and «حددها» on a wide block; the hint and the button stay in one row and the 44 px high button leaves some white space above them.
- Forced choice (1366 ar, picture 3): window opened over today's unreordered page (still showing the red «متأخر من ٢٥ نوفمبر» behind the shade), as the phone picture uses today's page behind. No keyboard on the computer; the viewport is 1366 x 800.
- Forced choice (360 en, picture 3): the window's title shows the Arabic workshop name with ": details" after it. The name is the test data's (Arabic) and the browser's bidi ordering puts it first; "Days of credit (0: cash)" is today's English key, not the "Days to pay" of the page (spec's English note).
- Seen, not changed (360 en): the head, the product name of #1021 and «CNC» line show Arabic mixed into English, because the workshop name, its note and that product name are the test data's Arabic text.
- Seen, not changed (360 en): #1008's tag reads "At the house" in English (today's key for «عندها»).
- Seen, not changed (360 en): in picture 2 the ring around the days block holds the hint and "Set them" on two lines (the hint fills the row), so the button sits below it.
