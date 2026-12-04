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
