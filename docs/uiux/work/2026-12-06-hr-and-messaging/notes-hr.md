# Notes: #384 part A, «الموظفين» (HR phase 1), pictures

Made with the dashboard's own css and fonts (a local copy signed in with made-up accounts), parts drawn over the real page, shot with Playwright at 2x.
Nothing outside this folder was touched. Re-shoot: `mock/hr-shoot.js [a1 a2 ...]` (needs the local copy on port 4511 and the sign-in words in the shell, never in the repository). Words: `mock/hr-words-build.js` builds `hr-words.js` from section 4 of `ux-spec-a.md` (210 keys); a few site keys come from the site itself (`bk.*`, `apv.*`, `sh.*`). Checks: `checks-hr.md` (22 pictures, 0 problems).

## The pictures (all Arabic; 360 wide unless noted)

| File | Shows |
|---|---|
| `hr-a1-ar-360` | A1 the list, whole page: help line, search, view switch + «+ ضيف حد», the four filter chips as one scrolling strip, count + «إعدادات الإجازات», five people, the folded «اللي سابوا ١». |
| `hr-a2-ar-360` | A2 add a person, whole sheet: five contract rows, pay kind and amount, start date, manager, number, login, «بيانات شخصية» open with the error «الرقم القومي لازم يكون ١٤ رقم.» on the ID. |
| `hr-a3-ar-360` | A3 a person's page (the Operations lead), whole sheet: head with tags and «عدّل», «الشغل», «الإجازات», «بيانات شخصية» (ID hidden «٢٩ •••• ٤٥» with «اظهر»), «المرتب», «الورق» (amber tag at 30 days or less), «سيب الشغل». |
| `hr-a4-ar-360` | A4 the daily worker with no login: the no-login line, one number «٤ أيام إجازة السنة دي» and no balance, the note, his leaves, «+ سجّل إجازة». |
| `hr-a4-ar-360-record` | A4 the record-leave sheet for him (saves as approved), count line «٣ أيام شغل». |
| `hr-a5-ar-360` | A5 leave settings, whole sheet: days a year (annual 21, sick and casual empty), the three choices, the holiday list with a typed one added (٧ يناير) and «+ ضيف يوم», the line about moving dates. |
| `hr-a6-ar-360` | A6 the own sheet, tab «إجازاتي»: the three balances, the request filled (١٣ لـ ١٧ ديسمبر, «٥ أيام شغل»), «ابعت الطلب», «طلباتي». |
| `hr-a6-ar-360-friday` | Same with a Friday inside (٢٤ لـ ٢٧ ديسمبر): «٣ أيام شغل» + «الجمعة والإجازات الرسمية مش بتتحسب.» |
| `hr-a6-ar-360-overlap` | Same with «عندك إجازة في يوم من دول.» and the send button off, the reason beside it. |
| `hr-a7-ar-360` | A7 «الموافقات» with the chip «إجازات ٢» and two request cards (the storekeeper's casual leave, then the Operations lead's): «وافق» / «ارفض». |
| `hr-a7-ar-360-refuse` | The refusal asking inside the card: «ترفض الإجازة دي؟», the optional note. |
| `hr-a8-ar-360` | A8 after approving: the sheet «الإجازة اتوافق عليها ✓», green notice line, the WhatsApp text in a draft box, «ابعت على واتساب» (primary), «انسخ الرسالة», «بعدين». |
| `hr-a8-ar-360-nophone` | Same for a person with no number: amber «مفيش رقم واتساب لـحسن.» and «ضيف الرقم» as the main button. |
| `hr-a9-ar-360` | A9 the phone calendar, whole page: switch, month arrows, week strip (Friday shaded, today ringed, dots), the chosen day's list «اتنين في إجازة» and the lighter «مستنيين القرار (١)». |
| `hr-a10-ar-360` | A10 «اليوم» of Management: «موافقات مستنياك ٣», the new «ورق بينتهي قريب ٢» (amber, with its hint) and the quiet line «في إجازة النهارده: سمير». |
| `hr-a11-ar-360` | A11 leaving: last day, «لسه عنده» (advance, money owed, cash box, place), the jobs-and-stock line, what happens, «سجّل آخر يوم». |
| `hr-a11-ar-360-protected` | The protected account's page: tag «حساب محمي», the two lines, no buttons drawn at all. |
| `hr-a12-ar-360` | A12 the own sheet, tab «ملفي»: details, ID «٢٩ •••• ٤٥», «العنوان متسجل», the papers' names and end dates, «الإدارة بس هي اللي بتشوف ورقك.» |
| `hr-a12-ar-360-card` | A12 the «مرتبي» card on «اليوم» with the second line «إجازتك من ١٣ لـ ١٧ ديسمبر اتوافق عليها». |
| `hr-a13-ar-1366` | A13 computer: side menu with «الموظفين» under «التقارير والإعداد» (on), chips + search in one row, list on the right, the person page on the left in two columns (tall picture, whole page). |
| `hr-a14-ar-1366` | A14 the month grid, December 2026: Fridays shaded, today's column marked, bars with the kind's letter, waiting ones striped and dashed, legend, arrows, «النهارده», the switch back. |
| `hr-a14-ar-1366-jan` | The same for January 2027 so the two official holidays (٧ and ٢٥ يناير) show shaded. |

The top bar and bottom bar are today's, plus #386's report icon. The two protected accounts and the shared login appear by role only («الإدارة»); the signed-in test names in the menus were replaced by invented ones. All people are invented (ليلى، سمير، حسن، إيمان، منال، ريم).

## What I decided

1. **ID number: «٢٩ •••• ٤٥»** as you asked (the spec table's «٢٩٠٠…٤٥» and ds-a's «٢٩…٤٥» differ). Digits are kept left to right as typed, in their own isolated span. `hr.p.hide` («اخفي», spec) is not drawn: only the hidden state is shown. ds-a says «خبّي»; the spec's key wins.
2. **The balance blocks** (M1) hold: kind, big number, then the spec's `hr.lv.left` («فاضل ٩ من ١٢»). Sick and casual are empty in the sample, so they show the taken count with `hr.lv.takenOnly` and no balance.
3. **The daily worker's block** uses the key as written: «٣ يوم إجازة السنة دي» (the spec's A4 text «٣ أيام اتاخدت السنة دي» is not a key in section 4).
4. **A7** uses `hr.ap.noneOff` («محدش تاني في إجازة في الأيام دي.») instead of the table's «ناس تانيين في إجازة اليوم ده: ٠» because section 4 has the former.
5. **A8** is a bottom sheet (short content) instead of a full-height sheet on a phone; the frame is the same `fin-sheet`, with the buttons stacked so «ابعت على واتساب» keeps one line.
6. **A9** group titles are `hr.cal.off.two` and `hr.cal.waiting` with the count in brackets; the week letters are ds-a's two-letter forms; the day dots carry the count in each day's `aria-label`.
7. **A12** is two pictures (the sheet, and the card on «اليوم») because the sheet covers the card. The sheet uses the `fin-sheet` frame (ds-a open point 1) with three equal tabs.
8. **A3 and A4** are one page; A3 shows the full-time person with a login, A4 the daily worker with none. The «سجّل إجازة» sheet's title is `hr.lv.record` without its «+».
9. A leave range reads «من ١٣ لـ ١٧ ديسمبر» (month once when it is one month), as the spec's examples do.
10. A14 holds the whole of December at 1366 without an inner scroll; the scroll box and the sticky name column are in the build for narrower screens or 31 days with long bars.

## For the coordinator to rule (could not draw as written)

- **«سيبه»** (A11 table) is not a key in section 4; only `hr.lf.save` is drawn (primary), with «اقفل».
- **Holiday vs Friday shading** look the same; the holiday's name is only in the cell's title (`hr.cal.holiday`). Colour alone shows nothing for a keyboard or colour-blind user: want a small mark on holiday days?
- **Native date fields** show this browser's digits and order (12/13/2026), not Arabic digits; kept as ds-a open point 7 says.
- **A9 and A14 sample**: December 2026 has no official holiday, so only the January picture shows one.
- The sample's leave numbers (earned so far 12 of 21 a year, month by month) follow rule 15 (a), not the 21 days in the box.
- Nothing about health, payment on delivery, or suppliers appears; the only «مورد» check passed.

## Round 2 (rulings 9 and 10, 6 Dec 2026): what changed

All 24 pictures re-shot, checks: 24 pictures, 0 problems (`checks-hr.md`). Two new pictures: `hr-a8-ar-360-nologin` (a person with no login: the only notice is WhatsApp) and `hr-a9-ar-360-holiday` (the week of 3 January 2027 so the official holiday on the phone strip shows). `hr-a1-ar-360` now has the «اللي سابوا» fold open to show the left person's tag.

**1. Neutral Arabic, section 4 of `ux-spec-a.md` (Arabic only; English changed where the meaning moved).** The ruling's own sentences are used word for word for the first five.
| Key | Was | Now |
|---|---|---|
| `hr.ap.waTitle` | قول له على واتساب | رسالة واتساب |
| `hr.ap.notified` | {name} وصله إشعار في لوحة التحكم. | اتبعت إشعار لـ{name} في لوحة التحكم. |
| `hr.ap.noLogin` (new) | | مفيش حساب لـ{name}: الواتساب هو الطريقة الوحيدة لتوصيل الرد. |
| `hr.ap.rejectText` | {name} هيشوف إنها اترفضت، ومعاها ملاحظتك لو كتبت. | هيوصل لـ{name} إن الطلب اترفض، ومعاه ملاحظتك لو كتبت واحدة. |
| `hr.ap.after` | هيفضل له {n} | الباقي بعدها: {d} (d = «٦ أيام», by the new day forms) |
| `hr.row.login` | حسابه شغال | الحساب شغال |
| `hr.f.manager` | المسؤول عنه | تبع مين |
| `hr.f.emName` / `hr.f.emPhone` | اتصل بمين في الطوارئ / رقمه | جهة الطوارئ / رقم التليفون |
| `hr.p.since` | بقاله {t} معانا | معانا من {t} |
| `hr.s.join` and its two choices | اللي بيبدأ… بياخد أيامه… بياخد كل أيام السنة… | لو الشغل بدأ في نص السنة / الأيام بتتحسب شهر بشهر من أول يوم / كل أيام السنة بتتحسب من أول يوم |
| `hr.s.daily` | اللي بيشتغل يومية أو بالقطعة | الشغل يومية أو بالقطعة |
| `hr.lv.dailyNote` | بيتحسب له الأيام اللي اشتغلها بس. | الأجر بيتحسب عن أيام الشغل بس. |
| `hr.lv.recordNote` | ملوش حساب، … | مفيش حساب، … |
| `hr.lf.title` | {name} هيسيب الشغل | آخر يوم شغل لـ{name} |
| `hr.lf.holds` / `hr.lf.owed` / `hr.lf.box` / `hr.lf.places` / `hr.lf.nothing` / `hr.lf.noLoginWhat` | لسه عنده / فلوس علينا له / صندوق فلوس باسمه / بيشتغل في / مفيش حاجة عنده / ملوش حساب | لسه معلّق / فلوس علينا / صندوق فلوس باسم {name} / أماكن الشغل / مفيش حاجة معلّقة / مفيش حساب |
| `hr.lf.protected` | الحساب المحمي مفيش له سيب الشغل. | مفيش سيب الشغل للحساب المحمي. |
| `hr.d.remove` | شيله (the paper is feminine) | شيلها |
| `hr.row.left` (ruling 10) | سابنا يوم {d} | مش في الفريق من {d} |
Left as they are: «من غير حساب», «اتوافق عليه / مستني» (they describe the request), and the second-person imperatives the whole site uses («جرّب تاني», «ماتكتبش»). In the pictures the spec's «لـ{name}» shows with its tatweel («لـليلى»), as written; a build joins it («لليلى»).

**2. A8 without a number** is now the operations lead, 13 to 17 December, as A7 and A8.

**3. Daily and by-the-piece workers** (starting setting «أيام إجازة بس، من غير رصيد»): the record sheet has no kind choice, one line `hr.lv.offNote`; their page, the calendar rows (A9, A14) and the legend say «إجازة», one neutral outlined tone and its own letter «ج». New keys: `hr.lv.off`, `hr.lv.offNote`, `hr.ap.cardOff`, `hr.ap.waText.okOff`; `hr.cal.legend` now lists the seven items.

**4. Counts** follow the plural forms: new keys `hr.days.one/two/few/many` («يوم واحد / يومين / {n} أيام / {n} يوم»), and `hr.lv.takenOnly` is now «{d} إجازة السنة دي» («٣ أيام…»).

**5. Official holidays** have their own mark (a dotted shade) apart from Fridays (a plain shade), a legend item «إجازة رسمية» on A9 (phone strip, with the Friday item) and A14 and A14 Jan; the holiday's name stays in the cell's title.

**6. Balance of the operations lead** (21 days a year, earned month by month from 6 April 2026, whole days): 6 April to 6 December is 8 whole months, 8 x 21 / 12 = **14 days earned**; 3 taken (8 to 10 November); **11 left**, so A3, A6, A12, A13 show «فاضل ١١ من ١٤»; the waiting request of 5 days (13 to 17 December) leaves «الباقي بعدها: ٦ أيام» on A7. Spec text for rule 8, rule 15's example, A4, A7, A12 and `hr.my.file.nid` (now «٢٩ •••• ٤٥») was changed to match.

**Ruling 10:** the left person's tag is «مش في الفريق من {d}» (A1, fold open); the leaving title is «آخر يوم شغل لـ{name}» (A11).

## Final review (qa-final-a.md, 6 Dec 2026)

Small fixes made by the QA reviewer: «لـ{name}» is joined in the pictures («لليلى», «لحسن»); A4's count is 4 days (2 + 2 approved this year); A7 now holds the two waiting requests (Iman's casual leave and Laila's), so A9 and A14 agree and A10 says «موافقات مستنياك ٢»; A14 no longer shows a 20 to 22 December bar for Hassan (that leave is the one being recorded in A4's sheet and A8's no-login picture); A14 January shows Laila's 17 to 21 January as approved. Re-shot: a4, a7, a8, a10, a11, a14. Spec lines changed to match.
