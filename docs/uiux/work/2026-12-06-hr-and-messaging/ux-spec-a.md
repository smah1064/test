# UX spec A: «الموظفين», HR phase 1 (issue #384 part A, decision #383)

Task `2026-12-06-hr-and-messaging`. Inputs: `source-issue-383.md`, `source-issue-384.md`, `docs/hr/plan.md`, `study-a.md`,
`questions-a.md`, `owner-answers.md` (his answers 81 to 85, 6 Dec 2026, 18:23 Cairo), `rulings.md` (ruling 1, ruling 3 points 1 to 4 and 9).
Where his answers or the rulings differ from the study, they win (82 B, 83 B, 84 and 85 "Set by the admins", 81 A).
Arabic at 360 wide first; two computer screens (1366). «…» in Arabic, “…” in English. Role names only for the two protected accounts.
All sample people are invented. Nothing is coded; pictures first.

## 1. Who and what for

- **Management** (the owner role; every Management member and the shared emergency login can open it): keeps one file for each person paid
  by us, records leave, sees who is off, and is warned before a contract or certificate ends. Mostly on a phone, sometimes at a desk.
- **A team member with a login** (Finance, Operations, Catalogue, Marketing, Warehouse): sees only their own file, asks for leave, reads their payslips, all in the sheet behind the «مرتبي» card on «اليوم».
- **A person with no login** (a daily worker): never opens the dashboard. Management records their leave and sends them the decision on WhatsApp.
- **Not in it:** printers and workshops (they are under «المطابع والورش»), suppliers, customers. No money is paid or promised on delivery anywhere here.
- **Sample story:** a full-time Operations lead (11 of 14 days of annual leave left: 21 a year, earned month by month from 6 April 2026), a part-time designer, a daily packing worker with no login, a trial storekeeper,
  and the Management account shown as a protected one. One leave request waits («سنوية» 13 to 17 December, 5 working days).

## 2. Rules (build rules, each with its source)

**Who and where (source: #383 points 1, 2; plan "How it is built"; ruling 1 notes 1 and 4)**
1. The list holds everyone in the payroll record (`db.employees`), with or without a login; daily and by-the-piece workers included. One person, one record: HR fields sit beside the payroll fields. Printers and workshops are never in it.
2. «الموظفين» is one entry in the menu group «التقارير والإعداد» (beside «الفريق والصلاحيات»), Management only, behind the new right `hr`. On a phone it is in «المزيد» in that group; never on the bottom bar. It adds to the menu order approved on #293.
3. Management only sees the list, any person's page, the calendar and the leave settings. Finance never sees any of it (as payroll today).
4. Every other team member sees only their own file, leave and payslips, behind the «مرتبي» card (rule 30). A person with a file but no payroll link still gets the card (ruling 1.4).

**The person (source: #383 point 3)**
5. A person's details: name, job, manager (another person in the list, optional), start date, contract type, WhatsApp number, national ID number, birth date, address, emergency contact (name and number), the link to their login (if any), their pay line from payroll.
6. **Contract type is its own field,** apart from how pay is worked out: «دوام كامل», «دوام جزئي», «يومية», «بالقطعة», «تجربة». Pay kind stays as payroll has it («شهري», «يومية», «بالقطعة»). A part-time or trial person can be paid monthly. Choosing «يومية» or «بالقطعة» as contract suggests the same pay kind but does not force it.
7. Adding a person here is the way to add anyone; payroll's «+ موظف» button keeps working and opens the same record. Only name, contract type and pay are required; every other field can be filled later.
8. The ID number is 14 digits; Arabic or Latin digits are accepted and kept as typed digits. It is shown hidden («٢٩ •••• ٤٥»: the first and last two digits) until Management taps «اظهر», and every showing is written in the activity log without the number itself.
9. Nothing about health is stored anywhere in HR: no health field, no sick note, no medical paper (answer 83 B; ruling 3.3).
10. Documents are for a contract, a certificate, an ID photo or another paper (never a medical one). Each has a name, a kind, a photo or PDF, and an optional end date. Size limits and how many are the main chat's to set (ruling 1.9); the design shows photo or PDF and says the limit in a hint.
11. A document is opened only by Management, in the dashboard; there is no link, no WhatsApp and no e-mail of it (plan: ID numbers and papers "never sent outside the dashboard", Law 151 of 2020). A person sees only their own papers' names and end dates, never opens the file in this phase.
12. The ID number, address and documents never appear in the dashboard's search, in the activity log's text, or in any WhatsApp text.

**Leave (source: #383 points 4, 5; answers 81 to 85; ruling 3 points 1 to 4)**
13. Three kinds: «سنوية» (annual), «مرضي» (sick), «عارضة» (casual). The yearly days of each are set by Management in one settings box, starting at 21 annual days (to be checked with the accountant); the sick and casual days start empty until Management types them (the box says so).
14. **Days that count:** every day from the first to the last day, except Fridays and the official holidays Management keeps in the settings box. Saturday counts. The request shows the count before it is sent («٣ أيام شغل»). A day off that falls inside the dates shows «الجمعة مش محسوبة».
15. **Settings box, three choices, each starting on its first option (answers 84 and 85 "Set by the admins"):**
    (a) someone who joins mid-year: «الأيام بتتحسب شهر بشهر من أول يوم» (earned month by month from the start day, whole days) or «كل أيام السنة بتتحسب من أول يوم»;
    (b) unused days at the year's end: «بتخلص» or «بتتنقل، لحد ___ يوم» (Management types the number);
    (c) daily and by-the-piece workers: «أيام إجازة بس، من غير رصيد» (the calendar records days off; no days left shown) or «نفس أيام الباقيين» (they get the same yearly days).
    The person's page shows only the result in plain words (for example «اتاخد ٣ من ١٤، فاضل ١١»), never the name of a rule.
16. Official holidays: a short list of dates with names, kept in the same box, added and removed by Management. It starts from the site's fixed holidays; the moving holidays of 2026 and 2027 are typed by Management (the site has 2027 only and unconfirmed). The box says «التواريخ المتحركة بتتكتب بإيدك».
17. A request has: kind, first day, last day, an optional short reason (140 characters, a hint tells the writer not to put health details), and nothing else. No upload, no health field.
18. **A person with a login** sends the request from their own sheet (rule 31). **A person with no login:** Management records the leave from the person's page; it is approved at once, no request state (ruling 1.10), and the same prepared WhatsApp message appears for Management to tap.
19. A request goes to «الموافقات» as a new block «إجازات» (not the held-changes engine, ruling 1.5), oldest first, with «وافق» and «ارفض» (refusing asks first in the page, the note is optional), the existing fold «اللي اتقرر», and the count on the menu badge and on the existing «اليوم» card «موافقات مستنياك».
20. After a decision the dashboard notice to the person is automatic. Management then sees the prepared WhatsApp message and «ابعت على واتساب» (a link he taps; answer 81 A). For a person with no login it is the only notice. The message says approved or refused, the kind and the dates; never the reason, never a health word.
21. The leave sheet shows two checks without blocking: «في ناس تانيين في إجازة اليوم ده» (who, by name, on the request card for Management only) and «الشهر ده اتقفل في المرتبات» (a day inside a payroll month that is already approved: Management is told, the leave is still saved, the payroll days stay Management's to check).
22. A person cannot ask for days before today. Management can record leave for the past.
23. A decided request can be undone by Management only before its first day («رجّع الإجازة»), which gives the days back and shows the prepared message again.
24. Two Management members deciding together: the second sees «اتقرر قبل كده» with who and when (the approvals screen already says this).

**The calendar (source: #384 part A.5)**
25. «تقويم الفريق»: who is off which day, approved leave only (a request not yet decided shows lighter, with «مستني»). Friday and the official holidays are shaded. Phone: a week strip and a list of the day. Computer: a month grid, people as rows.
26. Management sees everyone; a person sees only their own days in their sheet.

**«اليوم» (source: #383 point 6)**
27. Two additions for Management, hidden at zero: the card «ورق بينتهي قريب» (a contract, certificate or ID photo ending in 30 days or less, or already ended) opening the list sorted by end date; and a quiet line «في إجازة النهارده» with names. Waiting leave requests are counted in the existing approvals card, not a new one.
28. A person on leave sees nothing different on «اليوم» except their own leave line on the «مرتبي» card (rule 33).

**Leaving (source: plan "Leaving"; ruling 1.7; `CLAUDE.md` protected accounts)**
29. «سيب الشغل» on a person's page asks for the last day, then lists what is still held: advances left, money owed, cash box in their name, warehouse places they work in. It says in words that jobs and stock are not recorded under a person, so they are not listed. On the last day the login is turned off (never removed: the staff record stays); the person's file, leave, documents and payslips stay for Management for good. A future last day keeps the login on until that day. A leaving can be undone while the day has not come («رجّع»).
30. A left person shows in the list with the tag «مش في الفريق» and the day, under a «اللي سابوا» fold; their payslips stay readable by Management and sendable by the WhatsApp link. Their own «مرتبي» card goes with the login.
31. **The two protected Management accounts** may have a file but their page shows the tag «حساب محمي» and no leaving action, no login switch and no change to the login link; the server refuses any change to them. The sample shows the role «الإدارة», never a person's name.
32. The shared emergency login is not a person and has no file.

**The person's own view (source: #383 point 2; ruling 1.4)**
33. The «مرتبي» card on «اليوم» stays. It gains a second line when something is new (a leave decided, a document ending: «إجازتك من ١٣ لـ ١٧ ديسمبر اتوافق عليها»). The sheet it opens gains three tabs: «القسايم» (exactly today's sheet), «إجازاتي», «ملفي». Read only except «اطلب إجازة».
34. «ملفي» shows the person's own details and the names and end dates of their papers; it never shows the ID number in full, nor the address, only the first and last two digits of the ID and «العنوان متسجل» if one is kept.

**Words and layout**
35. Reuse payroll's words where they exist (job, name, pay kinds, «من غير حساب», «احفظ», «اقفل»). Never «مورد» or «عمال» for people paid by us; never «محل».
36. Tap targets 44 px at least; the phone's Back closes a sheet first; Escape closes a dialog; focus moves into a sheet and back; nothing sideways at 360; Arabic with 400 and 700 only.
37. The Arabic is neutral and short; digits go through the site's number helper.

## 3. Screens

Draw 14. Arabic at 360 wide unless noted. The sample «اليوم» is Sunday 6 December 2026.

| # | Screen | State shown | Width | What is on it, top to bottom |
|---|---|---|---|---|
| A1 | «الموظفين», the list | normal, with search | 360 | Title and one help line; search box «دوّر باسم أو شغلانة»; chips «الكل ٥ · في إجازة النهارده ١ · ورق بينتهي ٢ · اللي سابوا ١»; «+ ضيف حد»; a card per person: round initial, name, job, contract tag, «من غير حساب» tag where it applies, a line «في إجازة لحد ١٠ ديسمبر» or «ورق بينتهي بعد ١٢ يوم». Tap opens the page. Sample: five people (the Operations lead, the part-time designer, the packing worker with no login, the trial storekeeper, the role «الإدارة» with «حساب محمي»). |
| A2 | Add or change a person | filled, one field with an error | 360 | Full-screen sheet «ضيف حد» (a changed person: «بيانات حد»): name, job, contract type (five rows), pay kind and amount (same as payroll), start date, manager (select), WhatsApp number, login (select or «من غير حساب»), a folded part «بيانات شخصية» (ID, birth date, address, emergency contact name and number) with the line that only Management sees them; footer «احفظ» and «اقفل». Error shown: «الرقم القومي لازم يكون ١٤ رقم.». |
| A3 | A person's page | normal, documents part | 360 | Head: initial, name, job, tags (contract, «الحساب شغال» or «من غير حساب»), «عدّل». Cards: «الشغل» (start date with «بقاله ٨ شهور»، manager), «بيانات شخصية» (ID hidden with «اظهر»، birth date, address, emergency contact), «المرتب» (pay kind and a link «افتح في المرتبات»), «الورق» (a row per paper: name, kind, «ينتهي ٢٠ يناير» with an amber tag when 30 days or less, «افتح»، «شيله»; «+ ضيف ورقة»). The upload sheet is described in words (rule 10). Foot: «سيب الشغل». |
| A4 | A person's page, leave part | normal; and recording leave for someone with no login | 360 | Card «الإجازات»: three small number blocks (annual «فاضل ١١ من ١٤»، sick, casual, as the settings allow; for a daily worker with the days-off-only choice «٤ أيام إجازة السنة دي» and no balance); then the list of leaves (dates, kind, count, status); «+ سجّل إجازة» opens the sheet for a person with no login (kind, from, to, count, reason; saves as approved). |
| A5 | Leave settings box | normal, with a holiday added | 360 | Card «إعدادات الإجازات»: yearly days per kind (annual 21), the three choices as radio rows with their words, the holiday list with «+ ضيف يوم» and «شيله», a line that moving holidays are typed by hand, «احفظ». Reached from «الموظفين» with a button «إعدادات الإجازات». |
| A6 | A leave request by a person | filled, the count shown | 360 | The «إجازاتي» tab: balance line, «اطلب إجازة»: kind (three rows), from, to, the line «٣ أيام شغل» with «الجمعة مش محسوبة» when it applies, optional reason with the hint, «ابعت الطلب». Below: «طلباتي» with status tags. |
| A7 | Deciding on «الموافقات» | request waiting; refusal asking | 360 | The existing page with its chips plus «إجازات ٢» (the storekeeper's casual leave of 8 to 9 December comes first, as the older, with «ناس تانيين في إجازة في الأيام دي: سمير، حسن»); a second card: the Operations lead (job), «إجازة سنوية، ١٣ لـ ١٧ ديسمبر، ٥ أيام شغل»، «الباقي بعدها: ٦ أيام»، «محدش تاني في إجازة في الأيام دي.»، «وافق» and «ارفض»; under it the refusal ask with the optional note. |
| A8 | After deciding: the prepared message | approved | 360 | Sheet «الإجازة اتوافق عليها ✓»: the notice sent in the dashboard (green line), the prepared WhatsApp text in a box, «ابعت على واتساب» (primary), «انسخ الرسالة»، «بعدين». For a person with no number: the amber line «مفيش رقم واتساب لـ{name}» and «ضيف الرقم». |
| A9 | The team calendar, phone | normal, a day chosen | 360 | A week strip (days Sunday to Saturday, Friday shaded, a dot under days with someone off, today marked), a month name with arrows; under it the chosen day's list: «في إجازة (٢)» with initial, name, kind; «مستني موافقة (١)» lighter; if none, «محدش في إجازة اليوم ده». «تقويم الفريق» is a chip beside «الموظفين» chips (list or calendar). |
| A10 | «اليوم», Management | cards present | 360 | The existing «اليوم» with the new card «ورق بينتهي قريب ٢» (hint «عقد أو شهادة ينتهي في ٣٠ يوم أو أقل») in «محتاج منك دلوقتي», the existing «موافقات مستنياك ٢» (the two leave requests of A7), and the quiet line «في إجازة النهارده: ١» with the name. |
| A11 | Leaving | sheet open; and a protected account | 360 | Sheet «سيب الشغل»: last day (date), the list «لسه معلّق»: advances «٢,٠٠٠ ج.م.»، money owed، cash box، places; the line that jobs and stock are not recorded under a person; what happens (the line `hr.lf.what`); «سجّل آخر يوم» and «اقفل». Beside it, the protected account's page head: tag «حساب محمي», no action. |
| A12 | The person's own view | «ملفي» tab; the card with news | 360 | Top: the «مرتبي» card with the second line «إجازتك من ١٣ لـ ١٧ ديسمبر اتوافق عليها». Then the sheet with tabs «القسايم · إجازاتي · ملفي», «ملفي» open: name, job, manager, start date, contract, ID hidden, address kept, the papers' names and end dates, the line `hr.my.file.note` «الإدارة بس هي اللي بتشوف ورقك.». |
| A13 | The list with a person beside it | list and page | 1366 | The dashboard's side menu with «الموظفين» under «التقارير والإعداد»; the list on one side, the open page (A3 content, two columns of cards) on the other; chips and search in one row. |
| A14 | The team calendar, computer | month grid | 1366 | The month with people as rows and days as columns (Friday and holidays shaded, leave as small coloured bars with the kind's letter, waiting ones striped), a legend, arrows, «النهارده», and the chip row to switch back to the list. A person on leave on 31 days of a month stays inside the row (scrolls inside the card, never the page). |

**In words only (not drawn):**
- **Loading:** the list and the calendar show «بنجيب الناس…» with three grey cards; a person's page «بنجيب الملف…»; the sheets keep their form and dim the button while saving.
- **Empty list:** «لسه مفيش حد هنا. ضيف أول واحد، أو افتح المرتبات لو فيه ناس هناك.» with «+ ضيف حد». (People already in payroll appear at once: the list is never empty if payroll has people.)
- **No match in search:** «مفيش حد بالاسم ده» with «امسح البحث».
- **Errors:** the record could not load (a retry line); the save failed (the typed text stays, «جرّب تاني»); the ID is not 14 digits; the end date is before the start date; the last day is before the start day; the login is already linked to someone else (the server's `staffLinked`); no connection (the sheet keeps what was typed).
- **No permission:** a person without `hr` never sees the entry; opening its address shows «ده للإدارة بس»; the own view never shows another person.
- **Offline:** the dashboard's usual offline line; nothing is queued.
- **The biggest case:** 40 people, a 80-character name, three papers each, 12 people off one day; the list is one card per person and scrolls; the calendar row scrolls inside its card; names wrap, never cut.
- **A leave request while the day is already off for the person:** «عندك إجازة في اليوم ده» and the send button off.
- **Part-time and daily workers:** the days-off-only choice shows «الأجر بيتحسب عن أيام الشغل بس.» (`hr.lv.dailyNote`) in place of balances.
- **Emergency login:** opens «الموظفين» as Management; its actions are logged under «الإدارة (دخول الطوارئ)».

## 4. Words (key · English · Arabic)

Keys are `hr.*`; the count words come in five forms (`.zero`, `.one`, `.two`, `.few`, `.many`; zero is «مفيش» wherever a count of 0 shows, for example «مفيش إجازة السنة دي»). **Existing keys reused** (do not add again): `sh.staff` «الفريق والصلاحيات» (`i18n-admin-shell.js:71`), `sh.group.reportsSetup` «التقارير والإعداد» (`:82`), `sh.approvals` «الموافقات» (`:69`), `sh.n.approvals` «موافقات مستنياك» (`:147`), `bk.pr.name` «الاسم» (`i18n-admin-books.js:666`), `bk.pr.job` «الشغلانة» (`:667`), `bk.pr.kind.monthly|daily|piece` «شهري|يومية|بالقطعة» (`:609-611`), `bk.pr.noLoginOpt` «من غير حساب» (`:671`), `bk.my.slips` «مرتبي» (`:679`), `bk.my.slipNone` (`:681`), `bk.save` «احفظ» (`:30`), `bk.close` «اقفل» (`:32`), `apv.approve` «وافق» (`i18n-admin-approvals.js:56`), `apv.reject` «ارفض» (`:57`), `apv.rejectAsk` «ترفض الطلب ده؟» (`:58`), `apv.noteAny` «ملاحظة (لو حابب)» (`:55`).

**Menu, titles, chips**
| Key | English | Arabic |
|---|---|---|
| `hr.menu` | People | الموظفين |
| `hr.title` | People | الموظفين |
| `hr.help` | Everyone paid by us, with or without a dashboard login. Only Management sees this. | كل الناس اللي بندفع لهم، سواء ليهم حساب أو لأ. الإدارة بس اللي بتشوف الصفحة دي. |
| `hr.search` | Search by name or job | دوّر باسم أو شغلانة |
| `hr.chip.all` | All {n} | الكل {n} |
| `hr.chip.off` | On leave today {n} | في إجازة النهارده {n} |
| `hr.chip.docs` | Papers ending {n} | ورق بينتهي {n} |
| `hr.chip.left` | Left {n} | اللي سابوا {n} |
| `hr.view.list` | List | القايمة |
| `hr.view.cal` | Team calendar | تقويم الفريق |
| `hr.add` | + Add a person | + ضيف حد |
| `hr.settingsBtn` | Leave settings | إعدادات الإجازات |
| `hr.count.one` | 1 person | واحد |
| `hr.count.two` | 2 people | اتنين |
| `hr.count.few` | {n} people | {n} أشخاص |
| `hr.count.many` | {n} people | {n} شخص |

**The list's lines**
| Key | English | Arabic |
|---|---|---|
| `hr.row.noLogin` | No login | من غير حساب |
| `hr.row.login` | Has a login | الحساب شغال |
| `hr.row.protected` | Protected account | حساب محمي |
| `hr.row.left` | Left the team on {d} | مش في الفريق من {d} |
| `hr.row.offUntil` | On leave until {d} | في إجازة لحد {d} |
| `hr.row.docSoon.one` | A paper ends in 1 day | ورقة بتنتهي بعد يوم |
| `hr.row.docSoon.two` | A paper ends in 2 days | ورقة بتنتهي بعد يومين |
| `hr.row.docSoon.few` | A paper ends in {n} days | ورقة بتنتهي بعد {n} أيام |
| `hr.row.docSoon.many` | A paper ends in {n} days | ورقة بتنتهي بعد {n} يوم |
| `hr.row.docEnded` | A paper has ended | ورقة انتهت |
| `hr.contract.full` | Full-time | دوام كامل |
| `hr.contract.part` | Part-time | دوام جزئي |
| `hr.contract.daily` | Daily | يومية |
| `hr.contract.piece` | By the piece | بالقطعة |
| `hr.contract.trial` | Trial | تجربة |
| `hr.state.loading` | Getting the people… | بنجيب الناس… |
| `hr.state.empty` | No one here yet. Add the first person, or open Payroll if people are there. | لسه مفيش حد هنا. ضيف أول واحد، أو افتح المرتبات لو فيه ناس هناك. |
| `hr.state.noMatch` | No one with that name. | مفيش حد بالاسم ده. |
| `hr.state.clear` | Clear search | امسح البحث |
| `hr.state.error` | The list didn't load. Try again. | القايمة ماتحمّلتش. جرّب تاني. |
| `hr.state.noPerm` | This page is for Management only. | الصفحة دي للإدارة بس. |

**Add and change a person**
| Key | English | Arabic |
|---|---|---|
| `hr.f.addTitle` | Add a person | ضيف حد |
| `hr.f.editTitle` | Person's details | بيانات حد |
| `hr.f.contract` | Contract | نوع العقد |
| `hr.f.payKind` | How pay is worked out | المرتب بيتحسب إزاي |
| `hr.f.start` | Start date | أول يوم شغل |
| `hr.f.manager` | Reports to | تبع مين |
| `hr.f.noManager` | No one | محدش |
| `hr.f.phone` | WhatsApp number | رقم الواتساب |
| `hr.f.personal` | Personal details | بيانات شخصية |
| `hr.f.personalNote` | Only Management sees these. They are never sent out of the dashboard. | الإدارة بس اللي بتشوفها. وعمرها ما بتتبعت بره لوحة التحكم. |
| `hr.f.nid` | National ID number | الرقم القومي |
| `hr.f.birth` | Date of birth | تاريخ الميلاد |
| `hr.f.address` | Address | العنوان |
| `hr.f.emName` | Emergency contact | جهة الطوارئ |
| `hr.f.emPhone` | Their number | رقم التليفون |
| `hr.e.nid` | The ID number must be 14 digits. | الرقم القومي لازم يكون ١٤ رقم. |
| `hr.e.start` | Check the start date. | راجع أول يوم شغل. |
| `hr.e.linked` | That login belongs to someone else already. | الحساب ده مربوط بحد تاني. |
| `hr.f.saved` | Saved ✓ | اتحفظ ✓ |
| `hr.f.saveFail` | It wasn't saved. What you typed is still here. Try again. | ماتحفظش. اللي كتبته لسه موجود. جرّب تاني. |

**A person's page**
| Key | English | Arabic |
|---|---|---|
| `hr.p.edit` | Edit | عدّل |
| `hr.p.work` | Work | الشغل |
| `hr.p.since` | With us for {t} | معانا من {t} |
| `hr.p.show` | Show | اظهر |
| `hr.p.hide` | Hide | اخفي |
| `hr.p.pay` | Pay | المرتب |
| `hr.p.openPay` | Open in Payroll | افتح في المرتبات |
| `hr.p.loginNone` | No login. Leave is recorded by Management. | من غير حساب. الإجازة بتتسجل من الإدارة. |
| `hr.p.protectedNote` | This is a protected Management account. It can't be changed or turned off here. | ده حساب إدارة محمي. مينفعش يتغير أو يتوقف من هنا. |
| `hr.d.title` | Papers | الورق |
| `hr.d.add` | + Add a paper | + ضيف ورقة |
| `hr.d.name` | Name of the paper | اسم الورقة |
| `hr.d.kind` | Kind | النوع |
| `hr.d.kind.contract` | Contract | عقد |
| `hr.d.kind.cert` | Certificate | شهادة |
| `hr.d.kind.id` | ID photo | صورة البطاقة |
| `hr.d.kind.other` | Other | حاجة تانية |
| `hr.d.file` | Photo or PDF | صورة أو PDF |
| `hr.d.end` | Ends on (if it ends) | بتنتهي يوم (لو بتنتهي) |
| `hr.d.hint` | Not for health papers. Only Management can open it. | مش للأوراق الطبية. الإدارة بس اللي بتفتحها. |
| `hr.d.ends` | Ends {d} | بتنتهي {d} |
| `hr.d.ended` | Ended {d} | انتهت {d} |
| `hr.d.none` | No papers yet. | لسه مفيش ورق. |
| `hr.d.open` | Open | افتح |
| `hr.d.remove` | Remove | شيلها |
| `hr.d.removeAsk` | Remove this paper? | تشيل الورقة دي؟ |
| `hr.d.badFile` | Choose a photo or a PDF. | اختار صورة أو PDF. |
| `hr.d.tooBig` | The file is too big. | الملف كبير أوي. |
| `hr.d.uploading` | Uploading… | بنرفع الملف… |

**Leave: settings box**
| Key | English | Arabic |
|---|---|---|
| `hr.lv.annual` | Annual | سنوية |
| `hr.lv.sick` | Sick | مرضي |
| `hr.lv.casual` | Casual | عارضة |
| `hr.s.title` | Leave settings | إعدادات الإجازات |
| `hr.s.days` | Days a year | أيام السنة |
| `hr.s.daysNote` | Annual starts at 21 days, to be checked with the accountant. Sick and casual are empty until you type them. | السنوية بتبدأ بـ ٢١ يوم، ولسه هتتراجع مع المحاسب. المرضي والعارضة فاضيين لحد ما تكتبهم. |
| `hr.s.join` | If the work starts during the year | لو الشغل بدأ في نص السنة |
| `hr.s.join.month` | Days are counted month by month from the start day | الأيام بتتحسب شهر بشهر من أول يوم |
| `hr.s.join.full` | All the year's days count from the first day | كل أيام السنة بتتحسب من أول يوم |
| `hr.s.end` | Days not taken at the year's end | الأيام اللي ماتاخدتش في آخر السنة |
| `hr.s.end.lapse` | They end | بتخلص |
| `hr.s.end.carry` | They carry over, up to {n} days | بتتنقل، لحد {n} يوم |
| `hr.s.daily` | Daily and by-the-piece pay | الشغل يومية أو بالقطعة |
| `hr.s.daily.off` | Days off only, no days left | أيام إجازة بس، من غير رصيد |
| `hr.s.daily.same` | The same days as the others | نفس أيام الباقيين |
| `hr.s.hol` | Official holidays | الإجازات الرسمية |
| `hr.s.holNote` | These days are not counted as leave, and Fridays never are. Dates that move are typed by hand. | الأيام دي مش بتتحسب إجازة، والجمعة كمان. التواريخ المتحركة بتتكتب بإيدك. |
| `hr.s.holAdd` | + Add a day | + ضيف يوم |
| `hr.s.holName` | Name | الاسم |
| `hr.s.holDay` | Day | اليوم |
| `hr.s.saved` | Settings saved ✓ | الإعدادات اتحفظت ✓ |

**Leave: a person's balance, a request, recording**
| Key | English | Arabic |
|---|---|---|
| `hr.lv.title` | Leave | الإجازات |
| `hr.lv.left` | {n} left of {total} | فاضل {n} من {total} |
| `hr.lv.taken` | {n} taken of {total} | اتاخد {n} من {total} |
| `hr.lv.takenOnly` | {d} off this year | {d} إجازة السنة دي |
| `hr.lv.off` | Days off | إجازة |
| `hr.lv.offNote` | Days off with no balance. Only the days are recorded. | إجازة من غير رصيد. الأيام بس هي اللي بتتسجل. |
| `hr.lv.dailyNote` | Pay counts the days worked only. | الأجر بيتحسب عن أيام الشغل بس. |
| `hr.lv.mine` | My leave | إجازاتي |
| `hr.lv.ask` | Ask for leave | اطلب إجازة |
| `hr.lv.kind` | Kind of leave | نوع الإجازة |
| `hr.lv.from` | From | من يوم |
| `hr.lv.to` | To | لحد يوم |
| `hr.lv.reason` | A short reason (optional) | سبب مختصر (لو حابب) |
| `hr.lv.reasonHint` | Please don't write health details. | من فضلك ماتكتبش تفاصيل صحية. |
| `hr.lv.count.zero` | No working days | مفيش يوم شغل |
| `hr.lv.count.one` | 1 working day | يوم شغل واحد |
| `hr.lv.count.two` | 2 working days | يومين شغل |
| `hr.lv.count.few` | {n} working days | {n} أيام شغل |
| `hr.lv.count.many` | {n} working days | {n} يوم شغل |
| `hr.days.zero` | None | مفيش |
| `hr.days.one` | 1 day | يوم واحد |
| `hr.days.two` | 2 days | يومين |
| `hr.days.few` | {n} days | {n} أيام |
| `hr.days.many` | {n} days | {n} يوم |
| `hr.lv.fridayOut` | Fridays and official holidays aren't counted. | الجمعة والإجازات الرسمية مش بتتحسب. |
| `hr.lv.send` | Send the request | ابعت الطلب |
| `hr.lv.sent` | Sent ✓ Management will answer here. | اتبعت ✓ الإدارة هترد عليك هنا. |
| `hr.lv.mineList` | My requests | طلباتي |
| `hr.lv.st.wait` | Waiting | مستني |
| `hr.lv.st.ok` | Approved | اتوافق عليه |
| `hr.lv.st.no` | Refused | اترفض |
| `hr.lv.st.undone` | Cancelled | اتلغى |
| `hr.lv.e.past` | You can't ask for days before today. | مينفعش تطلب أيام قبل النهارده. |
| `hr.lv.e.order` | The last day is before the first day. | آخر يوم قبل أول يوم. |
| `hr.lv.e.zero` | None of these days counts as leave. | مفيش يوم من دول بيتحسب إجازة. |
| `hr.lv.e.overlap` | You already have leave on one of these days. | عندك إجازة في يوم من دول. |
| `hr.lv.e.fail` | The request wasn't sent. What you typed is still here. Try again. | الطلب ماتبعتش. اللي كتبته لسه موجود. جرّب تاني. |
| `hr.lv.record` | + Record leave | + سجّل إجازة |
| `hr.lv.recordNote` | There is no login, so this is approved at once. | مفيش حساب، فالإجازة بتتسجل موافق عليها على طول. |
| `hr.lv.recorded` | Leave recorded ✓ | الإجازة اتسجلت ✓ |
| `hr.lv.clash` | Others off on those days: {names} | ناس تانيين في إجازة في الأيام دي: {names} |
| `hr.lv.closedMonth` | Part of this is in a month already approved in Payroll. Check its days. | جزء منها في شهر اتعتمد في المرتبات. راجع أيامه. |
| `hr.lv.undo` | Take the leave back | رجّع الإجازة |
| `hr.lv.undoAsk` | Cancel this leave? The days go back to {name}. | تلغي الإجازة دي؟ الأيام هترجع لـ{name}. |

**«الموافقات»: the leave block and the prepared message**
| Key | English | Arabic |
|---|---|---|
| `hr.ap.group` | Leave | إجازات |
| `hr.ap.chip` | Leave {n} | إجازات {n} |
| `hr.ap.card` | {kind} leave, {from} to {to}, {days} | إجازة {kind}، من {from} لـ {to}، {days} |
| `hr.ap.cardOff` | Days off, {from} to {to}, {days} | إجازة، من {from} لـ {to}، {days} |
| `hr.ap.after` | {d} left after this | الباقي بعدها: {d} |
| `hr.ap.noneOff` | No one else is off on these days. | محدش تاني في إجازة في الأيام دي. |
| `hr.ap.rejectTitle` | Refuse this leave? | ترفض الإجازة دي؟ |
| `hr.ap.rejectText` | {name} will be told it was refused, with your note if you write one. | هيوصل لـ{name} إن الطلب اترفض، ومعاه ملاحظتك لو كتبت واحدة. |
| `hr.ap.done` | The leave was approved ✓ | الإجازة اتوافق عليها ✓ |
| `hr.ap.doneNo` | The leave was refused. | الإجازة اترفضت. |
| `hr.ap.notified` | A notice was sent to {name} in the dashboard. | اتبعت إشعار لـ{name} في لوحة التحكم. |
| `hr.ap.waTitle` | WhatsApp message | رسالة واتساب |
| `hr.ap.waSend` | Send on WhatsApp | ابعت على واتساب |
| `hr.ap.waCopy` | Copy the message | انسخ الرسالة |
| `hr.ap.waLater` | Later | بعدين |
| `hr.ap.waNoPhone` | There's no WhatsApp number for {name}. | مفيش رقم واتساب لـ{name}. |
| `hr.ap.noLogin` | There is no login for {name}: WhatsApp is the only way to give the answer. | مفيش حساب لـ{name}: الواتساب هو الطريقة الوحيدة لتوصيل الرد. |
| `hr.ap.waAddPhone` | Add the number | ضيف الرقم |
| `hr.ap.waText.ok` | Hello {name}, your {kind} leave from {from} to {to} was approved. | أهلا {name}، إجازتك {kind} من {from} لـ {to} اتوافق عليها. |
| `hr.ap.waText.okOff` | Hello {name}, your days off from {from} to {to} were approved. | أهلا {name}، إجازتك من {from} لـ {to} اتوافق عليها. |
| `hr.ap.waText.no` | Hello {name}, your {kind} leave from {from} to {to} was not approved. Please talk to us. | أهلا {name}، إجازتك {kind} من {from} لـ {to} ماتوافقش عليها. كلمنا لو سمحت. |
| `hr.ap.waText.undone` | Hello {name}, your leave from {from} to {to} was cancelled. | أهلا {name}، إجازتك من {from} لـ {to} اتلغت. |

**The calendar**
| Key | English | Arabic |
|---|---|---|
| `hr.cal.title` | Team calendar | تقويم الفريق |
| `hr.cal.today` | Today | النهارده |
| `hr.cal.off.one` | 1 person on leave | واحد في إجازة |
| `hr.cal.off.two` | 2 people on leave | اتنين في إجازة |
| `hr.cal.off.few` | {n} people on leave | {n} أشخاص في إجازة |
| `hr.cal.off.many` | {n} people on leave | {n} شخص في إجازة |
| `hr.cal.waiting` | Waiting for a decision | مستنيين القرار |
| `hr.cal.none` | No one is on leave on this day. | محدش في إجازة في اليوم ده. |
| `hr.cal.friday` | Friday | الجمعة |
| `hr.cal.holiday` | Official holiday: {name} | إجازة رسمية: {name} |
| `hr.cal.legend` | Annual, sick, casual, days off, waiting, Friday, official holiday | سنوية، مرضي، عارضة، إجازة، مستنية، الجمعة، إجازة رسمية |
| `hr.cal.prev` | Previous month | الشهر اللي فات |
| `hr.cal.next` | Next month | الشهر الجاي |

**«اليوم»**
| Key | English | Arabic |
|---|---|---|
| `hr.td.docs` | Papers ending soon | ورق بينتهي قريب |
| `hr.td.docsHint` | A contract, certificate or ID ending in 30 days or less | عقد أو شهادة أو بطاقة بتنتهي في ٣٠ يوم أو أقل |
| `hr.td.docsN.one` | 1 paper | ورقة واحدة |
| `hr.td.docsN.two` | 2 papers | ورقتين |
| `hr.td.docsN.few` | {n} papers | {n} ورق |
| `hr.td.docsN.many` | {n} papers | {n} ورقة |
| `hr.td.off` | On leave today: {names} | في إجازة النهارده: {names} |

**Leaving**
| Key | English | Arabic |
|---|---|---|
| `hr.lf.btn` | Leaving the job | سيب الشغل |
| `hr.lf.title` | Last day of work: {name} | آخر يوم شغل لـ{name} |
| `hr.lf.day` | Last day | آخر يوم |
| `hr.lf.holds` | Still open | لسه معلّق |
| `hr.lf.adv` | Advances left: {v} | سلف فاضلة: {v} |
| `hr.lf.owed` | Money we owe: {v} | فلوس علينا: {v} |
| `hr.lf.box` | A cash box in the name of {name} | صندوق فلوس باسم {name} |
| `hr.lf.places` | Places of work: {places} | أماكن الشغل: {places} |
| `hr.lf.nothing` | Nothing is open. | مفيش حاجة معلّقة. |
| `hr.lf.noJobs` | Jobs and stock aren't recorded under a person, so they aren't listed here. | الشغل والمخزون مش متسجلين باسم حد، فمش هنعرضهم هنا. |
| `hr.lf.what` | On the last day the login stops. The file, leave, papers and payslips stay for good. | في آخر يوم الحساب بيتوقف. والملف والإجازات والورق والقسايم بيفضلوا على طول. |
| `hr.lf.noLoginWhat` | There is no login. The file stays for good. | مفيش حساب. والملف بيفضل على طول. |
| `hr.lf.save` | Save the last day | سجّل آخر يوم |
| `hr.lf.saved` | Saved ✓ The login stops on {d}. | اتسجل ✓ الحساب هيتوقف يوم {d}. |
| `hr.lf.undo` | Take it back | رجّع |
| `hr.lf.fold` | Left | اللي سابوا |
| `hr.lf.protected` | A protected account has no leaving action. | مفيش سيب الشغل للحساب المحمي. |

**The person's own view**
| Key | English | Arabic |
|---|---|---|
| `hr.my.tab.slips` | Payslips | القسايم |
| `hr.my.tab.leave` | My leave | إجازاتي |
| `hr.my.tab.file` | My file | ملفي |
| `hr.my.newOk` | Your leave from {from} to {to} was approved | إجازتك من {from} لـ {to} اتوافق عليها |
| `hr.my.newNo` | Your leave from {from} to {to} was refused | إجازتك من {from} لـ {to} اترفضت |
| `hr.my.newDoc` | A paper of yours ends soon | ورقة من ورقك قربت تنتهي |
| `hr.my.file.note` | Only Management can see your papers. | الإدارة بس هي اللي بتشوف ورقك. |
| `hr.my.file.addr` | An address is kept | العنوان متسجل |
| `hr.my.file.nid` | ID number: {first} •••• {last} | الرقم القومي: {first} •••• {last} |
| `hr.my.file.docs` | Your papers | ورقك |
| `hr.my.file.none` | No file yet. Management will fill it. | لسه مفيش ملف. الإدارة هتكمله. |

## 5. What stays exactly as today

- «الفريق والصلاحيات»: logins, roles, set-up links, the two protected accounts with no buttons. HR does not move or change them; it only reads which logins exist.
- Payroll: months, advances, payslips, the payslip PDF and WhatsApp link, «مرتبي» as a card and its payslip sheet (tab «القسايم» is the same sheet). Pay and advances stay payroll's; HR links to them.
- «الموافقات»: the held changes, returns, warehouse block, «اللي اتقرر»; leave only adds a block.
- «اليوم» and the bottom bar: no new bar item; the added cards follow the existing card rules (hidden at zero, one «كل ده تمام» line).
- The phone's top bar, the «المزيد» order of #293 and the report button's entries of #386.
- Printers and workshops, suppliers, customers and orders: untouched.

## 6. Open points for the chief of staff (each with my recommendation)

1. **Holiday list start.** The site holds only fixed holidays and 2027's unconfirmed moving ones. Recommend starting the box with the fixed days only and a plain line asking Management to type the moving ones; the build must not pre-fill 2027's unconfirmed dates.
2. **Who may open «الموظفين».** Rule 3 says the owner role (every Management member). Recommend exactly that, and a separate tick later if Management wants Finance to see leave only.
3. **ID number showing.** Recommend hidden by default with «اظهر» and an activity line without the number. If the main chat finds the log cannot hold it safely, drop the log line, not the hiding.
4. **Sick and casual starting empty.** The decision names only annual (21). Recommend the box starts with sick and casual empty and says so; the request form then allows them with no balance shown until typed.
5. **A person's request before today.** Recommend refusing it for the person and allowing it for Management recording (rules 22 and 18).
6. **Future last day.** Recommend a daily check that turns the login off on that day and a «رجّع» before it (rule 29). If the main chat prefers turning it off at once, the sheet's line changes to «الحساب بيتوقف دلوقتي».
7. **Calendar for the person.** Rule 26 gives each person only their own days, so no one sees who else is off. Recommend that; if Management wants the whole team's calendar visible to all, it is one chip, not a new screen.
8. **Whose WhatsApp number.** HR's «رقم الواتساب» and payroll's phone are one field. Recommend a single field with payroll's validation, not two numbers.
9. **Document size and count.** Left to the main chat (ruling 1.9); the form shows a hint «لحد {n} ميجا» once they set it.
10. **Management's own name in the calendar.** Management members appear in the list and calendar like anyone; the protected accounts appear by role («الإدارة») in every sample picture, as the rules ask.
