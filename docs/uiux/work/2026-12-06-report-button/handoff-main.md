# Build file for the main chat: «بلّغ الفريق التقني», the report button, form, «بلاغاتي» and Management's list (#386)

**For:** the main chat (account 1). Everything in this feature is yours: the dashboard and the server. There is no editor part.
**Branch:** `uiux/design-work`. **Folder:** `docs/uiux/work/2026-12-06-report-button/` (`ux-spec.md` is the long version; also `ds.md`, `rulings.md`, `owner-answers.md`, `sheet-content.md`, `notes-rb.md`, `study.md`).
**Written:** 6 Dec 2026, UI/UX account. Nothing here edits `src/` or `public/`. It stands alone: no passwords, keys or customer data, and role names, not people's names.
**Posted on #386 with Management's OK of 6 Dec 2026, 17:33 Cairo time (question 80: "Yes"), which covers this file on #386 only.** It asks you to build this feature and nothing outside it; deploying and releasing stay your own routine.
Where this file and `ux-spec.md` differ, this file wins (it has rulings 1 to 7 applied).

## 1. Management's decisions (his words, Cairo time, 6 Dec 2026)

- **#385, decision recorded on #385 ("Yes for all 3", in the main chat, on the study of the button):**
  1. "A report goes straight to the tech team. Management sees every report in one list but does not pass each one on." Build: no "pass on" button anywhere; reports go to the tech team's side at once.
  2. "Everyone with a dashboard login can report, daily workers included." Build: every role, and the emergency (shared password) login. Printers and workshops have no login, so they are not in it.
  3. "The repository is made private." Recorded on #385 as yours; not a design matter and not part of this build (section 8).
  How it works (approved with those answers): a button on every dashboard screen; the kind (something doesn't work / a question / wrong text or number / an idea); whether it is stopping their work; what happened; an optional screenshot; a number and a «بلاغاتي» list with a status and a notice when it changes. Sent by itself: the screen and open order or job, language, phone or computer, browser, the site version, the last ~30 actions from the activity log (refusals with their reason), the script errors and failed requests of that tab; "No passwords; nothing the person cannot see (no amounts without the money right)". Reports stay on our server; you read new ones in your hourly check with a private read key kept in the chats' cloud settings, answer questions in the dashboard, fix faults or pass them to the chat that owns the part with an issue that leaves out personal details; when the fix is live the report says «اتصلح» and the person gets a notice. "A report marked 'stopping my work' also sends Management a WhatsApp nudge." Later each report becomes a thread with «الدعم الفني» in team messaging (#384).
- **16:43 Cairo time, question 76: "A"** (asked 15:37): #386 first, then #384. Build: the order of work only.
- **17:05, questions 77 and 78 (asked 16:50): "77. A 78. A".**
  - **77 A:** a report's words and the tech team's answers stay for good; its screenshots and the saved last actions and errors are deleted 90 days after the report is fixed or answered. Ruling 6 (after the final review) fixes the meaning: there is no status called closed; the deletion is 90 days after the report's last answer or its fix, whichever is later; a new answer starts the 90 days again. Build: a clean-up job, and the one line on the form and the report card (rules 31 to 33).
  - **78 A:** Management reads every report and does not write on it for now. The tech team answers; when team messaging (#384) is built, Management talks in the thread there. Build: Management's list and card have no reply box and no write route for Management.
- **17:33, questions 79 and 80 (sent 17:27): "79. Yes 80. Yes".**
  - **79, yes:** the design is approved as drawn, with the words in "Words for your approval" (the four statuses, the stopping question and its two answers, the WhatsApp line under "yes", «بلاغ ١٢ وصل ✓», the deletion line) and these eight "Decided for you" choices:
    1. On a phone the button is an icon beside the search, plus the full words in «المزيد». No floating button (it would sit on top of the save bars).
    2. Two new menu entries: «بلاغاتي» for everyone at the account end, «بلاغات الفريق» for Management in «التقارير والإعداد». This adds to the menu order approved on #293; nothing else in it moves.
    3. The emergency (shared password) login may report; its reports say «الإدارة (دخول الطوارئ)».
    4. Up to 3 pictures on a report. No cropping inside the form: the person is told to crop in their photos first.
    5. The person cannot leave out what is sent by itself (#385 decided it goes with the report) but can always see the list.
    6. "Last actions" are sent as names only («فتحت طلب»), never what was typed: no customers' names, phones or amounts.
    7. A fault that is answered but not yet fixed says «فيه رد»; «اتصلح» shows only when the fix is live.
    8. The limits (length, picture size, how many reports in a few minutes) are the main chat's to set.
  - **80, yes:** this build file is posted on #386 for the main chat. That OK covers this file on #386 only; nothing else is sent.

## 2. The pictures (Arabic on a phone at 360 wide, two on a computer at 1366; all 24 `rb-*` pictures)

Base: `https://github.com/smah1064/test/blob/uiux/design-work/docs/uiux/work/2026-12-06-report-button/img/`
(The link for each is the base plus the name, plus `?raw=true`.)

- [`rb-r1-ar-360.png`](https://github.com/smah1064/test/blob/uiux/design-work/docs/uiux/work/2026-12-06-report-button/img/rb-r1-ar-360.png?raw=true): the top bar on a phone, the icon beside the short search «دوّر», the Operations role's bottom bar.
- [`rb-r1-ar-360-news.png`](https://github.com/smah1064/test/blob/uiux/design-work/docs/uiux/work/2026-12-06-report-button/img/rb-r1-ar-360-news.png?raw=true): the same with news: the count «٢» on the icon and on «المزيد».
- [`rb-r1-ar-360-panel.png`](https://github.com/smah1064/test/blob/uiux/design-work/docs/uiux/work/2026-12-06-report-button/img/rb-r1-ar-360-panel.png?raw=true): a job's panel with the icon next to its ✕.
- [`rb-r2-ar-360.png`](https://github.com/smah1064/test/blob/uiux/design-work/docs/uiux/work/2026-12-06-report-button/img/rb-r2-ar-360.png?raw=true): «المزيد» scrolled to the account end: name line, «بلّغ الفريق التقني», «بلاغاتي» with «٢».
- [`rb-r2-ar-360-mgmt.png`](https://github.com/smah1064/test/blob/uiux/design-work/docs/uiux/work/2026-12-06-report-button/img/rb-r2-ar-360-mgmt.png?raw=true): Management's «المزيد» with «بلاغات الفريق» (count ٣) in «التقارير والإعداد».
- [`rb-r3-ar-360.png`](https://github.com/smah1064/test/blob/uiux/design-work/docs/uiux/work/2026-12-06-report-button/img/rb-r3-ar-360.png?raw=true): the form, empty, first screen; the footer shows «اختار نوع البلاغ.» and the greyed send button.
- [`rb-r3-ar-360-full.png`](https://github.com/smah1064/test/blob/uiux/design-work/docs/uiux/work/2026-12-06-report-button/img/rb-r3-ar-360-full.png?raw=true): **extra:** the whole empty form in one tall picture.
- [`rb-r4-ar-360.png`](https://github.com/smah1064/test/blob/uiux/design-work/docs/uiux/work/2026-12-06-report-button/img/rb-r4-ar-360.png?raw=true): the form filled (an Operations member's fault, stopping work, one screenshot), tall.
- [`rb-r4-ar-360-fold.png`](https://github.com/smah1064/test/blob/uiux/design-work/docs/uiux/work/2026-12-06-report-button/img/rb-r4-ar-360-fold.png?raw=true): the same with «شوف إيه اللي بيتبعت معاه» open: the four items, the never-sent line, the deletion line.
- [`rb-r5-ar-360.png`](https://github.com/smah1064/test/blob/uiux/design-work/docs/uiux/work/2026-12-06-report-button/img/rb-r5-ar-360.png?raw=true): sending, «بنبعت الصورة ١ من ١…».
- [`rb-r6-ar-360.png`](https://github.com/smah1064/test/blob/uiux/design-work/docs/uiux/work/2026-12-06-report-button/img/rb-r6-ar-360.png?raw=true): sent, «بلاغ ١٢ وصل ✓», what next, the WhatsApp line.
- [`rb-r7-ar-360.png`](https://github.com/smah1064/test/blob/uiux/design-work/docs/uiux/work/2026-12-06-report-button/img/rb-r7-ar-360.png?raw=true): failed to send (no connection), the note in the footer and «جرّب تاني».
- [`rb-r7-ar-360-refused.png`](https://github.com/smah1064/test/blob/uiux/design-work/docs/uiux/work/2026-12-06-report-button/img/rb-r7-ar-360-refused.png?raw=true): refused (too many reports), the button greyed.
- [`rb-r8-ar-360.png`](https://github.com/smah1064/test/blob/uiux/design-work/docs/uiux/work/2026-12-06-report-button/img/rb-r8-ar-360.png?raw=true): «بلاغاتي», empty.
- [`rb-r9-ar-360.png`](https://github.com/smah1064/test/blob/uiux/design-work/docs/uiux/work/2026-12-06-report-button/img/rb-r9-ar-360.png?raw=true): «بلاغاتي» with three reports (بنبص عليه with the red tag and «جديد», فيه رد with «جديد», اتصلح).
- [`rb-r10-ar-360.png`](https://github.com/smah1064/test/blob/uiux/design-work/docs/uiux/work/2026-12-06-report-button/img/rb-r10-ar-360.png?raw=true): one answered report opened, the answer under it, «ابعت بلاغ جديد عن ده».
- [`rb-r11-ar-360.png`](https://github.com/smah1064/test/blob/uiux/design-work/docs/uiux/work/2026-12-06-report-button/img/rb-r11-ar-360.png?raw=true): Management's list, six reports, chips, kind and person selects.
- [`rb-r11-ar-360-nomatch.png`](https://github.com/smah1064/test/blob/uiux/design-work/docs/uiux/work/2026-12-06-report-button/img/rb-r11-ar-360-nomatch.png?raw=true): **extra:** the list with no match, «شيل الفلاتر».
- [`rb-r11-ar-360-today.png`](https://github.com/smah1064/test/blob/uiux/design-work/docs/uiux/work/2026-12-06-report-button/img/rb-r11-ar-360-today.png?raw=true): the «اليوم» card in «محتاج منك دلوقتي».
- [`rb-r12-ar-360.png`](https://github.com/smah1064/test/blob/uiux/design-work/docs/uiux/work/2026-12-06-report-button/img/rb-r12-ar-360.png?raw=true): Management's report card (an open report).
- [`rb-r12-ar-360-scrolled.png`](https://github.com/smah1064/test/blob/uiux/design-work/docs/uiux/work/2026-12-06-report-button/img/rb-r12-ar-360-scrolled.png?raw=true): **extra:** the same card scrolled: the actions fold open, the errors, the read-only line.
- [`rb-r13-ar-1366.png`](https://github.com/smah1064/test/blob/uiux/design-work/docs/uiux/work/2026-12-06-report-button/img/rb-r13-ar-1366.png?raw=true): on a computer, the form as the dashboard's side sheet.
- [`rb-r13-ar-1366-bar.png`](https://github.com/smah1064/test/blob/uiux/design-work/docs/uiux/work/2026-12-06-report-button/img/rb-r13-ar-1366-bar.png?raw=true): the same page with the sheet closed: the labelled button in the top bar before «English».
- [`rb-r14-ar-1366.png`](https://github.com/smah1064/test/blob/uiux/design-work/docs/uiux/work/2026-12-06-report-button/img/rb-r14-ar-1366.png?raw=true): Management's list beside an answered report's card, with the dated deletion line.
- [`rb-sample-shot.png`](https://github.com/smah1064/test/blob/uiux/design-work/docs/uiux/work/2026-12-06-report-button/img/rb-sample-shot.png?raw=true): **extra, not a screen:** the sample screenshot inside the sample report (a picture of our own mock-up).

**The pictures' own (not to be built):** every name, report text, answer, number, time and file name in them is invented sample data (sample team members with roles, report numbers 4, 8 to 12, the file name `shot-1204.png` and its size, the site version, the browser, the error line, the printer name in the thumbnail). The sample screenshot is a picture of our own job panel, with no customer's details; a real screenshot shows whatever was on the screen. The action list is cut at 6 of 30 with a fade; tall pictures are scrolled phones; the form is scrolled to its end in r5 and r7; the side menu is scrolled so the new rows show. They are drawn on today's real dashboard, in Chromium only. Not drawn (words only): English, 320 wide, dark mode, loading and error of the lists, a draft handed back after signing in, the other refusals, a fixed report opened, «بلاغاتي» on a computer, a report with no pictures, pictures deleted.

## 3. The rules

**Where the button is**
1. **Computer (1000 px and wider):** a labelled button «بلّغ الفريق التقني» with a small icon in the top bar, before «English», on every screen once signed in; never on the sign-in or password set-up screens.
2. **Phone:** a 44 by 44 icon button in the top bar beside the search (spoken name «بلّغ الفريق التقني»). On phones the search box uses its short placeholder (`sh.searchShort`, «دوّر») so the button fits at 360 and 320. No floating button.
3. **Inside a job or order panel** the same icon sits in the head of the panel next to its ✕, because the panel covers the top bar. **Inside a dialog there is no icon:** the person closes the dialog and reports; the report still names the screen. A report from the panel names the open job (check 11).
4. **The count:** when a report of mine has news, one small number shows in three places, always the same: on the top-bar button, on «المزيد» (phone) and on the «بلاغاتي» entry. Nothing else changes when it shows. There is no bell and no toast.
5. **Menu entries** (they add to the #293 order): «بلاغاتي» for every role at the account end: on a computer a row of its own between the menu list and the person's name, outside the work groups; on a phone in the sheet under the name line. «بلاغات الفريق» for Management only, in «التقارير والإعداد», with the count of open reports. A card on «اليوم» for Management (rule 35).

**The form (the dashboard's sheet on both widths: full screen on a phone, a side sheet on a computer)**
6. Opening it covers the screen; it never leaves it. Under the title one line says where the report comes from: the screen's name and, when one is open, the order or job number only, as the dashboard shows it («POD-1007»), never the customer.
7. **Kind, required, nothing chosen at first:** «حاجة مش شغالة»، «سؤال»، «كلام أو رقم غلط»، «فكرة», four radio rows (44 px, words wrap).
8. **«ده موقّف شغلك؟», required, nothing chosen at first:** «أيوه، الشغل واقف» / «لا، الشغل ماشي». Choosing yes shows one line: Management gets a WhatsApp message right away.
9. **«حصل إيه؟», required:** one box that grows; its hint changes with the kind (`rep.what.hint*`; no hint while no kind is chosen); the counter reads «٩٥ / ٢٠٠٠» (the number first, left to right, each part in its own box so the digits keep their order); the text keeps its own direction (`dir="auto"`).
10. **Screenshots (optional, up to 3):** on a phone «ضيف صورة» opens the photos or the camera; on a computer choose, drop or paste with Ctrl+V (the hint line only on computers). Each picture is a small tile with two 44 px icon buttons, open large and remove, with spoken names. No crop in the form.
11. **The line about pictures** is always in view under them: a picture shows everything on the screen, so it can show customers' names or numbers; crop it in your photos before adding it, or leave it out.
12. **«شوف إيه اللي بيتبعت معاه»:** a folded line under the box. Opened it lists in words, never as data: the screen and the open order or job (number only); language, phone or computer, browser, site version; the names of the last 30 actions; the errors that showed on the page; then the "never sent" line; then the deletion line (`rep.fold.keep`). No tick to leave something out.
13. **«ابعت للفريق التقني»** is greyed until kind, the stopping answer and the text are filled; right above it one line says which is missing («اختار نوع البلاغ.»). The footer stays in view above the keyboard (build check, section 6).
14. **Closing with something typed keeps it** (no question asked). Opening again shows it with «رجّعنالك اللي كنت كتبته.» and «ابدأ من الأول». The draft is also kept if sending fails or the session ends and comes back after the next sign-in. A sent report clears it.

**Sending, sent, failed, refused**
15. **Sending:** the button says «بنبعت…» and is busy (one tap sends once); with pictures «بنبعت الصورة ٢ من ٣…». A tap outside does not close the form meanwhile; Back and ✕ still do: the draft stays and the report finishes sending or fails as below.
16. **Sent:** the form is replaced by a card: «بلاغ ١٢ وصل ✓», what happens next, and only if "stopping" was yes, «بلّغنا الإدارة على واتساب إن ده موقّف شغلك.» Buttons «افتح بلاغاتي» and «تمام». No promise of a time.
17. **The WhatsApp message to Management** goes only when "stopping" is yes, never for a kind alone: one short line to Management only, with the report's number and the person as the dashboard names them (display name and role), no details of the report. Same way the rights-request alert reaches Management today.
18. **Failed to send (no connection, server error):** the form stays; a `.na-note.bad` in the form's footer says what happened and that the text is saved on this device; «جرّب تاني» sends only what did not go (a picture that failed says its number).
19. **Refused** (the server says no; each reason is a note in the footer, the text is kept): text too long; more than 3 pictures; a picture too big or not a picture; too many reports in a short time; signed out (the draft comes back after sign-in); the login has no right (should not happen). The numbers are proposals, yours to set: 2,000 letters, 3 pictures, a size in MB, 5 reports in 10 minutes.
20. Offline: opening the form works; sending says there is no connection and keeps the draft.

**«بلاغاتي»**
21. A list page for every role, built from the dashboard's list parts: one help line; chips «الكل · مفتوحة · فيه رد · اتصلح» with counts; a row per report: its number, kind tag, status tag, the first line of the text, when sent, a small «جديد» mark when it has news the person has not opened. Chips wrap; counts 13 px.
22. **Statuses in the order a report moves:** «وصل» → «بنبص عليه» (the tech team opened it) → «فيه رد» (answered: the end for a question or an idea, and also a fault answered but not yet fixed) → «اتصلح» (fixed; the card says «اتصلح وبقى شغّال على الموقع» only when the fix is live). One word for fixed everywhere: «اتصلح», on the tag and on the chip.
23. **Tag tones:** «وصل» neutral, «بنبص عليه» amber, «فيه رد» blue, «اتصلح» green, «موقّف الشغل» red. Every tag keeps its word.
24. **"Open"** means «وصل» or «بنبص عليه». It is what the «مفتوحة» chip, Management's count and the «اليوم» card count. The red tag «موقّف الشغل» stays until a fault («حاجة مش شغالة») is «اتصلح», and until any other kind is «فيه رد».
25. **Order:** reports with news first, then open ones newest first, then answered, then fixed. The person cannot delete or edit a report.
26. **"Seen":** a report has news when its status changed or an answer was added after the person last opened it. Opening its card clears its «جديد» mark and takes one off the count. Opening the list alone clears nothing.
27. **A report opened** (a panel: full screen on a phone, beside the list on a computer): what the person wrote, their pictures (open large), the status, then the answers under it, each from «الفريق التقني» with its time; before any answer «لسه مفيش رد». On an answered or fixed report one quiet button «ابعت بلاغ جديد عن ده» opens the form with «متابعة لبلاغ {no}» in the text. No reply box until team messaging (#384).
28. Empty: «لسه ما بعتّش أي بلاغ» with «بلّغ دلوقتي». Loading and error lines as the other lists. The list and the count refresh every 15 seconds with the dashboard's other counts.
29. A person only ever sees their own reports. The emergency login's reports show as «الإدارة (دخول الطوارئ)», and its «بلاغاتي» lists the reports made by that login.

**Management's list «بلاغات الفريق» (read only, answer 78 A)**
30. The same list parts: a help line, chips by status with counts («الكل · وصل · بنبص عليه · فيه رد · اتصلح») and a chip «موقّفة الشغل», then two selects, kind and person, in one row at 360 with visible labels «النوع» and «الشخص» (16 px). Newest first, stopping work first within a status. No reply box, no write route for Management.
31. **The card:** number, kind, status, person and role, when; the person's words under the heading `rpl.wrote`; what was sent by itself in words (screen, order or job number as «POD-1007», language, device, browser, site version, the last actions as a numbered list of names with refusals and their reason, the errors one line each or «مفيش»); the screenshots (open large); the answers; a read-only line.
32. **The deletion line on the card:** while the report is «وصل» or «بنبص عليه» it shows the rule's sentence, `rep.fold.keep`; once it is «فيه رد» or «اتصلح» it shows the dated line `rpl.deleteOn` («هتتمسح يوم …، إلا لو جه رد جديد»).
33. **Deletion (answer 77 A):** the pictures and the saved last actions and errors are deleted 90 days after the report's last answer or its fix, whichever is later; a new answer starts the 90 days again. The words of the report and the answers stay for good. There is no status called closed. **A report never answered or fixed keeps its pictures and saved details while it stays open** (answer 77 A starts the 90 days at the last answer or the fix, so there is nothing to start them); this is not a new question for Management. After deletion the person's card says `rep.gone`.
34. **How the tech team writes answers and status changes has no screen in this design and is yours to build** (#385: you read new reports in your hourly check and answer in the dashboard). This file only fixes what the team member and Management see once an answer or a status exists (rules 22, 27, 31).
35. **On «اليوم» (Management):** a card «بلاغات الفريق» with the count of open reports and «{n} موقّف الشغل». It sits in «محتاج منك دلوقتي» (tinted) only when a report stops someone's work, and among the quiet numbers otherwise; nothing open shows the quiet dashed card «مفيش بلاغات مفتوحة».

**What is sent by itself, and what never is**
36. Sent: the screen's name; the open order or job number; language; phone or computer; browser; site version; the names (labels) of the person's last 30 actions, refusals with their reason; the script errors and failed requests of that tab (a failed request as method, path pattern and status only). The values of language, device, browser and the action names are data from the site's own labels (the activity log's), shown as they are, not new interface words; examples «فتحت طلب» and «اترفض: مفيش صلاحية».
37. Never sent, never shown, in any list or card: passwords and tokens; customers' names, phones, addresses and emails; typed values in the actions (names only); amounts for someone without the money right; payment details; the person's IP; any query or hash of the page address (set-up and reset links carry a one-time token); the Wi-Fi password of the QR tool. The one exception is what the person's own screenshot shows, which the form warns about.
38. The person is told, in the form itself, what goes by itself (rule 12) and that a picture shows the whole screen (rule 11). Nothing is hidden.

## 4. What stays as today

The search box, the bottom bar's buttons and order per role, the sheet's order (#293) with the two entries added, language and sign-out; toasts, `POD.ask`, the phone's Back closing the open layer first (`POD.backStep`), Escape. «مشاكل العملاء» is the customers' problems and stays apart (its word is «مشكلة»; a team member's word is «بلاغ»). The silent error beacon (`/api/client-error`) and the activity log are unchanged; the report only reads them. Nothing touches payment or suppliers.

## 5. Parts (`ds.md`: existing dashboard parts, one shared part)

- **Top bar:** `.btn.btn-icon` after the spacer and before `.na-lang` (one place serves both widths); count as `.na-badge` placed like the bar's, on a relative button; 44 px minimum (today `.na-top .btn` is 40). On a computer a labelled `.btn.btn-sm` with the icon. The icon is a new inline SVG in the menu icons' style (24 grid, stroke 2, round caps): a speech bubble with an exclamation mark («flag» is taken by «طلبات الحقوق»).
- **«المزيد»:** two `.na-link` rows right after the name line (`data-sheet="report"` and `data-go="myreports"`) with icon, word and `.na-badge`; «بلاغات الفريق» is a normal `.na-link` in «التقارير والإعداد»; the count on `[data-more]`.
- **The form:** `dialog.fin-dlg.fin-sheet` (full height on a phone, a 620 px side sheet on a computer): head with title and ✕ 44, scrolling body with `.na-form`, sticky footer `.fin-sheet-acts` (primary grows 2x). Radios as `.na-form label:has(> input[type=radio])`. Text box `.na-form textarea`; counter and hint `.na-form .hint`. The fold `details.na-fold`. The pictures `.na-row` tiles with `.btn.btn-sm` icon buttons; open large with `.na-zoom`; «ضيف صورة» is a `label.btn.btn-sm` with a hidden `input[type=file][accept=image/*][multiple]`, the warehouse's way (`MAX_PHOTOS`). The stopping line and the pictures' warning `p.na-note.warn`. Notes in the footer: `p.na-note.bad[role=alert]` and `p.na-note.ok[role=status]`. Never a toast behind the dialog. Fields 16 px (the form only).
- **Lists:** `.na-toolbar` + `.na-chips` + `.na-list > .na-row` (`.fin-lots .na-row` two-column grid, no picture); tags `.na-tag` with `.amber`, `.blue`, `.green`, `.red`; «جديد» as `.na-badge` with the word; `.na-empty`; `.na-loading`; selects like the activity log's `.al-select`, person names in `<bdi>`.
- **A report opened (person and Management):** `.na-panel` as the customer problems screen uses it (`#prb-panel`): facts as `dl.spec`; thumbnails opening `.na-zoom`; the actions and errors in a closed `details.na-fold` with the count in its summary; version and browser as `.na-sku`.
- **B1, the one shared part:** the answer bubble, lifted out of «مشاكل العملاء» (`.prb-msg`, `.prb-msg.shop`, `.prb-msg-who small`, `.prb-notes`, written under `#tab-problems, #prb-panel`). Same look, written without that scope as a `na-msg` family; «مشاكل العملاء» uses it too. Tokens as today: radius 12, padding 8 by 12, `#f1f3f6`, accent-soft for the person's own words, 14.5 / 1.55, `pre-wrap`, `overflow-wrap: anywhere`; the team's bubble at the start, the person's at the end, logical properties.
- **«اليوم» card:** `.na-need` (`.urgent` when a report stops work), or the quiet number `.na-num`; nothing open `.na-need.zero`.
- **Direction and digits:** report numbers and counts in the page's digits (`POD.num`); times `POD.date` (Cairo); roles `sh.role.*`; the emergency name `me.emergencyName`; what the person typed and names in `dir="auto"` or `<bdi>`.

## 6. Build musts

1. **A right every login holds** for the report routes (the person's own reports, sending a report). Today a route not listed in `ROUTES` is Management-only (`src/roles.js:555`), and each listed route needs one permission; the emergency login must work too. Management's list has its own right.
2. **Labels only for the last actions:** never the activity log's `body`, typed values, names, amounts or `ip`. The log keeps typed values (a printer's phone, customer details in an order edit); only the action's label and a cleaned summary go. Amounts only with the money right.
3. **Strip the page address** of any query and hash before saving it (`/admin?setup=TOKEN` is a one-time link). Better: send the screen's name, not the address.
4. **The count badge beyond the bar's own screens:** today `badgeOf` counts only screens on the bottom bar, so a count on «المزيد» needs the bar to sum the sheet's entries. There is no bell today; the count rides on the 15 second refresh.
5. **A small error and request buffer in the tab:** none exists (`common.js` only beacons errors to the server log, 5 per page). Failed requests are kept as method, path pattern and status only.
6. **No paste-an-image handler exists in the dashboard:** new for computers (Ctrl+V).
7. **The footer above the keyboard, 16 px fields:** the form's footer must stay in view when the keyboard is open (`interactive-widget=resizes-content` in the viewport, or another way): test on a real Android phone and an iPhone before it goes live. Fields are 16 px so an iPhone does not zoom.
8. **The tech team's private read key** lives in the chats' cloud settings: never in the code, the design or an issue. Say in the code only that a key is read from the environment.
9. **Limits are yours to set** (the numbers in rule 19 are proposals).
10. **The clean-up job for 77 A:** deletes the pictures and the saved actions and errors 90 days after the later of the last answer or the fix (a new answer moves the date); keeps the words and the answers.
11. **Shape the data for #384:** each report is later a thread with «الدعم الفني» in team messaging. Keep the answers as a list of messages with who, when and text (not one text field), the status as its own field, and the person as their login id.
12. **The «بلاغات الفريق» entry and the «اليوم» card** are Management's only; a team member's request for another person's report is refused by the server, not just hidden.

## 7. How to check it

1. On a phone at 360, Arabic and English, as Operations: the icon is beside the search with «دوّر»; it is 44 px; the bottom bar is unchanged; «المزيد» has «بلّغ الفريق التقني» and «بلاغاتي» under the name line.
2. As the storekeeper (a short bar) and as Management: the same icon is there on every screen.
3. On a computer at 1366 and 1000: the labelled button before «English»; the form opens as a side sheet and the screen stays in view beside it.
4. The form: the send button is greyed until kind, the stopping answer and the text are filled, and the line says which is missing; nothing is chosen at first.
5. Choosing «أيوه، الشغل واقف» shows the WhatsApp line; send it: Management gets one WhatsApp line with the number and who is stopped, no details. Send another with «لا، الشغل ماشي»: no WhatsApp message.
6. Add 3 pictures: open large and remove work; a fourth is refused with its reason; on a computer paste with Ctrl+V adds a picture.
7. Switch the network off and send: the note sits in the footer, the text is kept, «جرّب تاني» sends it when the network is back.
8. Close the form with text typed and open it again: «رجّعنالك اللي كنت كتبته.» Sign out and in again: the draft is back.
9. Send many reports quickly: the refusal says why; the text is kept.
10. After a status change from the tech team's side: the person sees the count on the top-bar button, on «المزيد» and on «بلاغاتي» (the same number); opening that report takes one off; opening only the list takes none.
11. Open a job's panel, tap the icon there, send: the report names the screen and the job (and the order number as «POD-1007»); inside a dialog there is no icon.
12. As a team member, a report of another person cannot be opened (not by its number either); a request for it is refused by the server.
13. As Management: «بلاغات الفريق» lists every report; filters by status, kind and person work and the counts match; the card has no reply box and no write route works for Management; the open count equals the «اليوم» card, and the card sits in «محتاج منك دلوقتي» only when a report stops work.
14. What is sent by itself: read a stored report. It holds no customer name, phone, address or amount, no typed value in the actions (names only), no IP, no token in the address, no password; a person without the money right has no amounts in it.
15. A report «فيه رد» shows the dated deletion line; an open one shows the 90 days sentence; run the clean-up on a test report: the pictures and details go, the words and answers stay; a new answer moves the date.

## 8. Not in this build

- Team messaging and threads (#384), the phone's push notices, any bell.
- A reply box for Management (78 A) or for the person; deleting or editing a report.
- Cropping inside the form; English or dark mode pictures (the words are below).
- A screen for how the tech team reads and answers (#385: your hourly check; no screen in this design).
- Printers and workshops (no login); the customers' help forms and the editor.
- Changes to the activity log or to the error beacon (the report only reads them).
- Making the repository private (#385 point 3): yours, apart from this build.

## 9. Before it goes live

- The form tried on a real Android phone and an iPhone with the keyboard open (the send button must stay in view).
- English checked at 360 and 1366 (only Arabic is drawn), and 320 wide.
- The limits set, the read key stored in the chats' cloud settings, the WhatsApp message tested end to end, the clean-up job run once on a test report.
- Every key below added in both languages with all four plural forms.

## 10. The words, by key (Arabic and English; `{...}` are the same in both)

Rows that show four forms in one cell (`.one / .two / .few / .many`) list them in that order. Every count key needs the four forms. The values in rule 36 are data, not keys.

Keys: `sh.*` for the menu (the dashboard's shell keys), `rep.*` for the team member's side (form, «بلاغاتي»), `rpl.*` for Management's list, as `apv.*` and `prb.*` name their screens. Placeholders `{no}` the report's number, `{n}` a count, `{when}` a date from `POD.date`.
**Data, not interface words:** the language, device and browser values and the names of the last actions are data from the site's own labels (the activity log's), shown as they are; they are not new keys. Two examples kept: «فتحت طلب» and «اترفض: مفيش صلاحية». Dropped by ruling 4: `rep.shots.crop`. Existing words reused: `sh.close` «إغلاق», `me.emergencyName`, `sh.role.*`, `sh.today`. Two plural rows are shown whole as a model; every count key below needs the same four forms.

**Menu and button**
| Key | English | Arabic |
|---|---|---|
| `sh.report` | Report to the tech team | بلّغ الفريق التقني |
| `sh.myReports` | My reports | بلاغاتي |
| `sh.reportsAll` | Team reports | بلاغات الفريق |
| `rep.changed.one` | 1 report of yours has news | بلاغ واحد ليك فيه جديد |
| `rep.changed.two` | 2 reports of yours have news | بلاغين ليك فيهم جديد |
| `rep.changed.few` | {n} reports of yours have news | {n} بلاغات ليك فيها جديد |
| `rep.changed.many` | {n} reports of yours have news | {n} بلاغ ليك فيه جديد |

**The form**
| Key | English | Arabic |
|---|---|---|
| `rep.title` | Report to the tech team | بلّغ الفريق التقني |
| `rep.from` | Reporting from: {what} | بتبلّغ من: {what} |
| `rep.kind` | What kind of report is it? | نوع البلاغ إيه؟ |
| `rep.kind.broken` | Something doesn't work | حاجة مش شغالة |
| `rep.kind.question` | A question | سؤال |
| `rep.kind.wrong` | Wrong text or number | كلام أو رقم غلط |
| `rep.kind.idea` | An idea | فكرة |
| `rep.stop` | Is it stopping your work? | ده موقّف شغلك؟ |
| `rep.stop.yes` | Yes, work is stopped | أيوه، الشغل واقف |
| `rep.stop.no` | No, work goes on | لا، الشغل ماشي |
| `rep.stop.yesNote` | Management gets a WhatsApp message right away. | الإدارة هتوصلها رسالة واتساب على طول. |
| `rep.stop.tag` | Stopping work | موقّف الشغل |
| `rep.what` | What happened? | حصل إيه؟ |
| `rep.what.hintBroken` | Say where you were, what you tapped and what should have happened. | كنت فين، ودوست على إيه، وإيه اللي كان المفروض يحصل. |
| `rep.what.hintQuestion` | What is your question? | إيه سؤالك؟ |
| `rep.what.hintWrong` | Where is the wrong text or number, and what should it say? | فين الكلام أو الرقم الغلط، وكان المفروض يبقى إيه؟ |
| `rep.what.hintIdea` | What would make the work easier? | إيه اللي هيسهّل الشغل؟ |
| `rep.shots` | Pictures of the screen (optional) | صور من الشاشة (اختياري) |
| `rep.shots.add` | Add a picture | ضيف صورة |
| `rep.shots.addHint` | Choose from your photos or take one. | اختار من الصور أو صوّر. |
| `rep.shots.paste` | On a computer you can also paste with Ctrl+V. | وعلى الكمبيوتر تقدر تلصق بـ Ctrl+V. |
| `rep.shots.max` | 3 pictures at most. | أقصى حد ٣ صور. |
| `rep.shots.open` | Open picture {n} large | افتح الصورة {n} كبيرة |
| `rep.shots.remove` | Remove picture {n} | شيل الصورة {n} |
| `rep.shots.warn` | A picture shows everything that was on the screen, so it can show customers' names or numbers. Crop it in your photos before you add it, or leave it out if you don't need it. | الصورة بتظهر كل اللي كان على الشاشة، يعني ممكن تظهر فيها أسماء عملاء أو أرقامهم. اقصّها من الصور عندك قبل ما تضيفها، أو سيبها لو مش محتاجها. |
| `rep.fold` | See what is sent with it | شوف إيه اللي بيتبعت معاه |
| `rep.fold.lead` | These go with your report by themselves: | الحاجات دي بتتبعت مع بلاغك لوحدها: |
| `rep.fold.screen` | The screen you were on, and the order or job open on it (its number only) | الشاشة اللي كنت فيها، والطلب أو الشغلانة المفتوحة عليها (رقمها بس) |
| `rep.fold.device` | Language, phone or computer, browser, and the site's version | اللغة، وموبايل ولا كمبيوتر، والمتصفح، ونسخة الموقع |
| `rep.fold.actions` | The names of your last 30 actions, like “opened an order” or “refused: no right” | أسامي آخر ٣٠ حاجة عملتها، زي «فتحت طلب» أو «اترفض: مفيش صلاحية» |
| `rep.fold.errors` | Errors that showed on this page | الأخطاء اللي ظهرت في الصفحة دي |
| `rep.fold.never` | Never sent: passwords, customers' names, phones or addresses, amounts you can't see, set-up links. | عمرها ما بتتبعت: كلمات السر، أسماء العملاء وأرقامهم وعناوينهم، المبالغ اللي مش بتشوفها، لينكات التفعيل. |
| `rep.fold.keep` | Pictures and these details are deleted {days} days after the report's last answer or fix. A new answer starts the {days} days again. | الصور والتفاصيل دي بتتمسح بعد {days} يوم من آخر رد أو إصلاح للبلاغ. ولو جه رد جديد، الأيام بتبدأ من الأول. |
| `rep.send` | Send to the tech team | ابعت للفريق التقني |
| `rep.need.kind` | Choose the kind of report. | اختار نوع البلاغ. |
| `rep.need.stop` | Say if it is stopping your work. | قول لو ده موقّف شغلك. |
| `rep.need.what` | Write what happened. | اكتب حصل إيه. |
| `rep.draft` | We put back what you wrote. | رجّعنالك اللي كنت كتبته. |
| `rep.draft.clear` | Start again | ابدأ من الأول |
| `rep.follow` | Following report {no}: | متابعة لبلاغ {no}: |

**Sending, sent, failed, refused**
| Key | English | Arabic |
|---|---|---|
| `rep.sending` | Sending… | بنبعت… |
| `rep.sending.pic` | Sending picture {n} of {total}… | بنبعت الصورة {n} من {total}… |
| `rep.sent.title` | Report {no} received ✓ | بلاغ {no} وصل ✓ |
| `rep.sent.next` | The tech team will read it. You'll find the answer in “My reports”, and a small number shows when something is new. | الفريق التقني هيقراه. هتلاقي الرد في «بلاغاتي»، وهيظهر رقم صغير لما يبقى فيه جديد. |
| `rep.sent.stop` | We told Management on WhatsApp that this is stopping your work. | بلّغنا الإدارة على واتساب إن ده موقّف شغلك. |
| `rep.sent.open` | Open my reports | افتح بلاغاتي |
| `rep.sent.done` | Done | تمام |
| `rep.fail.title` | The report wasn't sent | البلاغ ماتبعتش |
| `rep.fail.net` | There is no connection. What you wrote is saved on this device. | مفيش اتصال. اللي كتبته محفوظ على الجهاز ده. |
| `rep.fail.server` | Something went wrong on our side. What you wrote is saved on this device. | حصلت مشكلة عندنا. اللي كتبته محفوظ على الجهاز ده. |
| `rep.fail.pic` | Picture {n} didn't upload. | الصورة {n} ماترفعتش. |
| `rep.fail.retry` | Try again | جرّب تاني |
| `rep.no.long` | The text is too long: {max} letters at most. | الكلام طويل أوي. أقصى حد {max} حرف. |
| `rep.no.pics` | 3 pictures at most. | أقصى حد ٣ صور. |
| `rep.no.big` | Picture {n} is too big: {mb} MB at most. | الصورة {n} كبيرة أوي. أقصى حجم {mb} ميجا. |
| `rep.no.type` | We can't open picture {n}. Try another picture. | مش قادرين نفتح الصورة {n}. جرّب صورة تانية. |
| `rep.no.many` | You sent many reports in a short time. Wait a few minutes, then send again. What you wrote is saved. | بعتّ بلاغات كتير في وقت قصير. استنى كام دقيقة وبعدين ابعت تاني. اللي كتبته محفوظ. |
| `rep.no.session` | You were signed out. Sign in again and your report comes back. | خرجت من الحساب. ادخل تاني والبلاغ هيرجع. |
| `rep.no.right` | This login can't send reports. Tell Management. | الحساب ده مش مسموح له يبعت بلاغات. قول للإدارة. |

**«بلاغاتي»**
| Key | English | Arabic |
|---|---|---|
| `rep.mine.help` | Everything you sent to the tech team, and what came back. | كل اللي بعتّه للفريق التقني، والردود اللي جتلك. |
| `rep.chip.all` / `.open` / `.answered` / `.fixed` | All / Open / Answered / Fixed | الكل / مفتوحة / فيه رد / اتصلح |
| `rep.st.received` | Received | وصل |
| `rep.st.looking` | Being looked at | بنبص عليه |
| `rep.st.answered` | Answered | فيه رد |
| `rep.st.fixed` | Fixed | اتصلح |
| `rep.st.fixedLive` | Fixed and live on the site | اتصلح وبقى شغّال على الموقع |
| `rep.no` | Report {no} | بلاغ {no} |
| `rep.new` | New | جديد |
| `rep.n.one` | 1 report | بلاغ واحد |
| `rep.n.two` | 2 reports | بلاغين |
| `rep.n.few` | {n} reports | {n} بلاغات |
| `rep.n.many` | {n} reports | {n} بلاغ |
| `rep.sentOn` | Sent {when} | اتبعت {when} |
| `rep.mine.yours` | What you wrote | اللي كتبته |
| `rep.answers` | Answers | الردود |
| `rep.team` | The tech team | الفريق التقني |
| `rep.noAnswer` | No answer yet. A number shows when there is one. | لسه مفيش رد. هيظهر رقم لما يبقى فيه. |
| `rep.again` | Send a new report about this | ابعت بلاغ جديد عن ده |
| `rep.mine.empty` | You haven't sent any report yet. | لسه ما بعتّش أي بلاغ. |
| `rep.mine.emptyText` | If something doesn't work or looks wrong, tell the tech team here. | لو حاجة مش شغالة أو شكلها غلط، بلّغ الفريق التقني من هنا. |
| `rep.mine.start` | Report now | بلّغ دلوقتي |
| `rep.loading` | Getting your reports… | بنجيب بلاغاتك… |
| `rep.error` | Couldn't get your reports. Try again. | معرفناش نجيب بلاغاتك. جرّب تاني. |
| `rep.gone` | The pictures were deleted after {days} days. | الصور اتمسحت بعد {days} يوم. |

**Management's list**
| Key | English | Arabic |
|---|---|---|
| `rpl.help` | Every report from the team. The tech team answers, and everything is shown here. | كل بلاغات الفريق. الفريق التقني هو اللي بيرد، وكل حاجة ظاهرة هنا. |
| `rpl.chip.stop` | Stopping work | موقّفة الشغل |
| `rpl.kind` / `rpl.kind.all` | Kind / All kinds | النوع / كل الأنواع |
| `rpl.person` / `rpl.person.all` | Person / Everyone | الشخص / الكل |
| `rpl.none` | No report matches these filters. | مفيش بلاغ بالفلاتر دي. |
| `rpl.clear` | Clear the filters | شيل الفلاتر |
| `rpl.empty` | No reports yet. | لسه مفيش بلاغات. |
| `rpl.auto` | Sent with it by itself | اللي اتبعت معاه لوحده |
| `rpl.screen` / `rpl.order` | Screen / Order or job | الشاشة / الطلب أو الشغلانة |
| `rpl.device` / `rpl.site` | Device and browser / Site version | الجهاز والمتصفح / نسخة الموقع |
| `rpl.actions` | Last actions (newest first) | آخر الحاجات اللي اتعملت (الأحدث الأول) |
| `rpl.errors` / `rpl.errors.none` | Errors on the page / None | الأخطاء في الصفحة / مفيش |
| `rpl.pics` | Pictures | الصور |
| `rpl.readOnly` | You can read it here. The tech team answers; team messaging comes later. | تقدر تقراه هنا. الفريق التقني هو اللي بيرد، والمحادثات بين الفريق جاية بعدين. |
| `rpl.wrote` | What the report says | اللي اتكتب في البلاغ |
| `rpl.deleteOn` (shown once the report is «فيه رد» or «اتصلح»; before that the card shows `rep.fold.keep`) | Pictures and details are deleted on {when}, unless a new answer comes. | الصور والتفاصيل هتتمسح يوم {when}، إلا لو جه رد جديد. |
| `rpl.today.title` | Team reports | بلاغات الفريق |
| `rpl.today.open.one` / `.two` / `.few` / `.many` | 1 open report / 2 open reports / {n} open reports / {n} open reports | بلاغ واحد مفتوح / بلاغين مفتوحين / {n} بلاغات مفتوحة / {n} بلاغ مفتوح |
| `rpl.today.stop.one` / `.two` / `.few` / `.many` | 1 stops work / 2 stop work / {n} stop work / {n} stop work | واحد موقّف الشغل / اتنين موقّفين الشغل / {n} موقّفين الشغل / {n} موقّف الشغل |
| `rpl.today.zero` | No open reports | مفيش بلاغات مفتوحة |
