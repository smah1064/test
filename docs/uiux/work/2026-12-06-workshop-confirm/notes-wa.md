# Notes: lot wa- (the workshop's page, w01 to w06)

**Re-shoot (all 22 pictures + checks):** `cd docs/uiux/work/2026-12-06-workshop-confirm/mock && NODE_PATH=/opt/node-tools/node_modules node wa-shoot.js`
Words: `node wa-words-build.js` (rebuilds `wa-words.js` from ux-spec.md section 5.1). Preview: open `mock/wa-w01.html?lang=en&part=2` etc.

## What was drawn (img/<frame>-<lang>-360[-part].png, ar and en)
- w01 one job, first open (J4). w02 -1 after «استلمت» (picker, undo 8 min), -2 day chosen and saved, -3 a later day refused (`wk.date.late`).
- w03 several jobs: «استلمنا كله» (the only primary) with "2 jobs", J8 open with plain buttons, J9 and J4 one-line rows.
- w04 -1 sample block, off buttons with reason, «ضيفوا صورة أول قطعة» primary; -2 photo sent (local preview 96 px, second photo allowed); -3 «الصورة تمام» lifted.
- w05 -1 reason «عطل في الماكينة» + a day after the agreed day; -2 «سبب تاني» with text line. w06 five closed pages stacked in one picture (back with us, moved, cancelled, wrong link with wa.me button, no connection).
- Checks (script): no sideways scroll, nothing clipped, direction, taps >= 44 (main buttons >= 48), text >= 12 px, contrast >= 4.5 (disabled buttons and the dimmed page behind the sheet excluded), one primary at a time, no middle dot, no «مورد» or prices, no console error: 22 pictures, 0 problems. Every picture was read by eye.

## Where I differ from the spec or ds.md
1. Sample word: used `wk.sample.sent` «الصورة اتبعتت. هنشوفها.»; spec 4.1 says «...مستنيين نشوفها.». Table key wins.
2. Picker is in the «received» state (as frame w02 says), not after «شغالين» (as 4.1 says).
3. The date field is drawn as a styled box, not a real input: Chromium prints "mm/dd/yyyy" (English words not in the tables). Real build: `input[type=date]` with min/max. The OS date sheet is not drawn.
4. w04: the photo button sits right under the block, before the three buttons (primary first, no scrolling).
5. w05 close: no word for "cancel" exists in `wk.*`; drawn as a 44 px × only. Mock sheet is drawn full height, not scrolling inside.
6. w01 uses J4 as "first open", but spec section 7 says J4 already «شغالين»; w03 shows J4 as working. Illustration only.
7. Logo SVG (header) is the one image loaded; fonts linked by path from public/fonts. Step labels use the button words.

## Data typed by me (not UI words)
Arabic product names (دفاتر، ستيكرات، ميداليات، مجات), sizes, file names, weekday and month names, «مطبعة الأمل» in the English page too (stored name), the wa.me number (fake).

## Not drawn / not checked
Loading, plan «Step n of m», not-fine sample (needs our note text), moved/cancelled row inside w03, wk.moreJobs. Context7 unavailable (403): date-input and `capture` behaviour on phones not checked. No real phone, no slow-data timing, no screen reader. Chromium only.

## Questions
1. Add a word for the sheet's cancel (e.g. «رجوع / Back»)? Recommend yes.
2. Date field hint: real input shows the phone's own format; accept? Recommend yes.

## Round 2 (ruling 2 d, e)
- d: w05 sheet now has a plain «إلغاء» / "Cancel" button under the send button (today's key `bk.cancel`), × kept. Question 1 above is answered.
- e: w01 (and the w05 backdrop, w06's no-connection page) now show J10 (POD-1047, mugs, 6; sent Tue 8 Dec 9:30, no news, agreed Thu 10 Dec). Difference 6 above no longer applies to w01.
- Re-shot: w01 ar/en, w05 -1/-2 ar/en, w06 ar/en (the script re-shoots all 22; the others are unchanged). 22 pictures, 0 problems.

## Round 3 (final review issues 8, 14, 22, 26; ruling 5)
- 8: card heads wrap: the state pill goes under the product name when they do not fit; a word never breaks (the script now checks every word of every picture). 14: every closed row on w03 shows «رقم الطلب» / "Order" and the order number.
- 22: «أكواب» (POD-1047, POD-1038), «نوت بوك» (POD-1043), «الاثنين». w01 and w02 now show the same job (J10, POD-1047, agreed Thu 10 Dec): the picker's last day is 10 Dec, the saved day 9 Dec, the refused day 11 Dec. w04 stays J6 (own job, sample); w03 stays the three-job message.
- 26, for the build: (a) the first-open page needs an `aria-live="polite"` line (empty until the first tap) so the saved, error and "already saved" lines are read out. (b) Job details (order, quantity, size, agreed day, files) sit above the buttons at first open and under them from the first tap on, on purpose: before the first tap the job is what they check, after it the next step and the undo must stay in the thumb's reach. Also: off buttons are 3.90 : 1 (allowed for an off button); the reason line under them is 7.59 : 1.
- Re-shot: all 20 pictures of w01 to w05 and both w06 (22 in total; w06 changed the job name only). Script: 22 pictures, 0 problems. I looked at all of them.

## Round 4 (corrected spec; words rebuilt with `node wa-words-build.js`, 78 keys)
- w03: top button is `wk.btn.allN` as written («استلمنا كله (٢ مستنيين)» / "We received all (2 waiting)"), the count pill is gone; the open card's detail list starts at the quantity (order number is in the head).
- w05: now on ورشة البدر's page for J5 (POD-1039, posters, 10, agreed Wed 9 Dec), reason «عطل في الماكينة», earliest day Sat 12 Dec in both parts. Part 2 («سبب تاني», no words yet) shows the send button off with `wk.cant.needOther` under it, as 3.4 and 4.1 say; part 1 is on. The page behind the sheet is dimmed, so only the sheet's story is readable; the job is in the data.
- w06: moved page = `wk.moved` + `wk.moved.hold` + call-us link; cancelled page = text + call-us link; wrong-link page unchanged.
- w01, w02 (J10, agreed Thu 10 Dec) checked against section 7; w02's refused day is Sat 12 Dec (was Fri 11, a day the workshop does not work). w03 days (Mon 14 Dec), w04 (J6, Wed 9 Dec) match section 7.
- Not drawn: `wk.sizeLine` (several sizes), `wk.cant.needReason` (no reason picked yet), the sheet closing with Back.
- Re-shot all 22; script: 22 pictures, 0 problems; every picture looked at (w05 -1 and -2 and w06 in both languages, w01 to w04 in contact sheets).
