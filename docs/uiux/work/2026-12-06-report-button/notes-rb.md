# Notes, lot rb- (#386): the report button, form, «بلاغاتي», Management's list

UI designer, 6 Dec 2026. Mock only, nothing for the site. Not committed. Words: only `ux-spec.md` section 4 by key (`rb-words-build.js` -> `rb-words.js`, 124 keys); the site's own keys (`sh.orders`, `sh.role.*`, `sh.close`, `sh.searchShort`...) are read from the running site.

## Re-shoot
```
S=/tmp/claude-0/s/813987471960/scratchpad/rb          # scratch: env.sh (sign-in words, never in the repository), data/
. $S/env.sh
cd $S/../app && PREVIEW_LOCK=off PORT=4511 DATA_DIR=$S/data node server.js &      # today's site, local copy; accounts made once with mock/rb-accounts.js (WB_BASE=http://127.0.0.1:4511)
cd /home/user/test && NODE_PATH=/opt/node-tools/node_modules node docs/uiux/work/2026-12-06-report-button/mock/rb-shoot.js [sample r1 r2 ... r14]
kill $(cat $S/server.pid)
```
The pictures are today's real dashboard (signed in as made-up «منى» Operations / «سلمى» Management, no warning banners) with the new parts drawn over it by `mock/rb-parts.js` + `mock/rb.css`, with the site's own classes (`fin-sheet`, `na-panel`, `na-list`, `na-chip`, `na-tag`, `na-note`, `na-fold`, `na-need`...). Note: the brief's `wa-` shell is the public workshop page; I used the `wb-` dashboard method (real page + injected parts) from the same folder. Checks: `checks.md`.

## What each picture shows (all Arabic, 360 x 780 at 2x unless noted)
- r1: «اليوم» of Operations, icon button beside «دوّر». `-news`: «٢» on the icon and on «المزيد». `-panel`: job panel with the icon next to its ✕ (also the source of `rb-sample-shot.png`, the thumbnail: my own panel, no person or customer).
- r2: «المزيد» scrolled to the account end: name line, «بلّغ الفريق التقني», «بلاغاتي» with «٢». `-mgmt`: «بلاغات الفريق» (count ٣) in «التقارير والإعداد».
- r3: first screen = title, from-line, the four kinds, the stopping question, top of the text box, and the footer (missing line «اختار نوع البلاغ.» + greyed send). Needs a scroll: the box, «ضيف صورة», the picture warning, the fold. `-full` (1169 tall) shows all of it.
- r4 / r4-fold: whole filled form in one tall picture (1291 / 1622 tall), kind 1, stopping yes + the WhatsApp line, report 12's text, one tile (open large, remove), the warning; fold open lists the four items, the never-sent line and the 90 days line.
- r5 sending (body scrolled to its end, button «بنبعت الصورة ١ من ١…»); r6 sent; r7 no connection, `-refused` too many reports (button greyed). r8 empty; r9 reports 12 (بنبص عليه, موقّف الشغل, جديد), 9 (فيه رد, جديد), 4 (اتصلح); r10 report 9 opened; r11 Management's list (6 reports: 12, 15, 14, 13, 9, 4), `-nomatch` (extra: «شيل الفلاتر»), `-today` («اليوم» card in «محتاج منك دلوقتي»); r12 report 12, `-scrolled` (actions fold opened, errors, read-only lines); r13 (1366) form as the side sheet, `-bar` (extra) the same page with the sheet closed so the top bar button is visible; r14 (1366) list + report 13 open, side menu with «بلاغات الفريق» and «بلاغاتي».

## Deviations from the spec / ds.md (and why)
1. **Order number** is «POD-1007» (the dashboard keeps the full number); the spec's R3 example «طلب ١٠٠٧» is not used.
2. **Failed / refused notes** sit in the sheet's footer above the button, not in the body (ds says body): the person is looking at the button when it fails and the body may be scrolled away.
3. **Chips** wrap (all 4 / 6 visible) instead of the site's one-line scroll, and the count inside is 13 px, full strength (the site's `.na-chip small` is 11.6 px at 70 %).
4. **Count badge** 12 px (ds copies 11.5) and a little outside the button's corner on the top button.
5. **R3 box with no kind chosen:** no hint line (the spec has hints only per kind). The picture warning (`na-note.warn`) shows even with no picture, always in view as rule 10 says; the stopping line is `na-note.warn` as ds says.
6. **Selects** 16 px (site's `.al-select` is 15); radios use `accent-color: var(--accent)` (the coupons screen's way).
7. **Picture buttons** are icon-only (magnifier, bin) with the spec's `rep.shots.open/remove` as their spoken names; no visible words exist for them.
8. **R14 shows report 13** (the answered question), not 12, so the answers show on Management's card; R12 shows 12 (no answer yet, so no «الردود» block there).
9. **Management's order** in the list: open (stopping first, newest first), then answered, then fixed: my reading of rule 25.
10. **The retention line on R12** (`rpl.deleteOn`, «٦ مارس ٢٠٢٧») is drawn on an open report; a date only exists once it is closed. See "to rule on".
11. **R13 sheet** stands over the left end of the top bar (right to left), so the button needs its own picture (`-bar`).
12. The two read-only lines on Management's card are at the end of the body, not in a footer (the footer ate a third of a 360 screen).

## Missing words (not written; drawn with a stand-in that is data, not UI)
- The language and device values on Management's card («عربي، موبايل»); the action labels beyond the spec's two («فتحت طلب»، «اترفض: مفيش صلاحية», repeated); a heading for the person's words on Management's card (I reused `rep.mine.yours` «اللي كتبته», which is written for the person); no kind-less hint; the word «شغلانة» is not used (from-line uses the order).
- The sample screenshot's own button «ابعت للمطبعة» and the texts of the reports and the answers are made-up data (the button is from the brief).
- Visible names on the picture tile (file name `shot-1204.png`, `214 KB`) are data.

## If 77 or 78 is answered B
- **77** (retention): changes the last line of the fold in `r4-fold` (`rep.fold.keep`), the deletion line in `r12` / `r12-scrolled` / `r14` (`rpl.deleteOn`); `rep.gone` is not drawn. **78** (Management also answers): `r12`, `r12-scrolled`, `r14` lose the read-only line and gain a reply box + send button (the `#tab-problems` reply part) in the card; `rpl.help` in `r11`, `r11-nomatch`, `r14` ("the tech team answers; you see everything") would change with it.

## The picture's own doing (not to be built)
Sample data (names منى، سلمى، كريم، هالة، ياسر, times, texts, file name, version «2026.12.06-a41», error line); the sample screenshot and the job panel behind r1-panel; the actions list shows 6 of 30 with a fade; tall viewports for r3-full, r4, r4-fold, r11 (a real phone scrolls); the form scrolled to its end in r5, r7; Chrome-only rendering; the side menu scrolled so the new rows show.

## To rule on
1. Deletion line on an open report (deviation 10): show `rpl.deleteOn` only once closed, or use `rep.fold.keep` wording ("90 days after it is closed") for open ones?
2. Missing words above (device/language values, action labels, Management card heading) need keys.
3. R13: accept two pictures (form, and bar), or do you want a composite?
Not checked: a real phone's keyboard over the footer, English, dark mode, Context7 (not reachable), Chromium only.

## Round 2 (ruling 5, Management answered 77 A and 78 A)
- Deletion line: an open report shows `rep.fold.keep` with 90 (the key's own text: «...من وقت ما البلاغ يتقفل», one word more than the sentence in the message); the dated `rpl.deleteOn` shows only on a closed (fixed) report, none is drawn. Heading over the person's words on Management's card is «اللي اتكتب في البلاغ» (`rpl.wrote`, written in the mock, not yet in the spec table).
- Re-shot: `rb-r12-ar-360`, `rb-r12-ar-360-scrolled`, `rb-r14-ar-1366` (and `rb-sample-shot`, same picture); 3 pictures, 0 problems; the other 21 are unchanged. `checks.md` rows for these three still read "none".

## Round 3 (ruling 6, spec re-read; words rebuilt with `node mock/rb-words-build.js`, 125 keys; all 24 pictures re-shot, 0 problems, `checks.md` rebuilt; I looked at R3, R4-fold, R9, R11, R12-scrolled, R14 and the counter)
- **Words** from the spec everywhere: «أيوه، الشغل واقف» / «لا، الشغل ماشي», the three new hints, «اتصلح» on the chip and the tag, `rpl.help`, `rep.fold.keep` (last line of the fold; deletion line on open reports 12), `rpl.deleteOn` with a date on «فيه رد» / «اتصلح» reports (R14 opens report 10: answer 4 Dec 2026, so «٤ مارس ٢٠٢٧»).
- **Sample data, numbers rise with time:** 4 (29 Nov 11:15 ص, Operations, fault, اتصلح); 8 (2 Dec 12:20 م, Finance idea, وصل); 9 (3 Dec 12:05 م, Operations question, فيه رد, answered 3 Dec 2:30 م); 10 (4 Dec 11:05 ص, Warehouse question, فيه رد, answered 4 Dec 12:30 م); 11 (5 Dec 3:20 م, Catalogue wrong text, وصل); **12 (6 Dec 12:10 م, Operations fault, بنبص عليه, stopping)**. Counts agree: the person's list 3 (open 1, answered 1, fixed 1), news ٢ (12 and 9) on the icon and «المزيد»; Management's 6 (وصل 2, بنبص عليه 1, فيه رد 2, اتصلح 1, موقّفة 1), open 3 = the menu count and the «اليوم» card («٣ بلاغات مفتوحة» / «واحد موقّف الشغل»). The red tag shows only on 12 (a fault, not yet «اتصلح»).
- **Selects** in one row at 360 with visible labels «النوع» / «الشخص». **Counter** reads «٩٥ / ٢٠٠٠» (the number first, left to right, each part in its own box so Arabic digits keep the order). **Report 12's actions:** «دوست: ابعت للمطبعة» ×2, «فتحت شغلانة», «فتحت طلب» ×2, «فتحت شغلانة» (6 of 30); no refusal. `rb-r14-ar-1366` is now 1300 tall so the dated deletion line at the end of the card is in the picture.
