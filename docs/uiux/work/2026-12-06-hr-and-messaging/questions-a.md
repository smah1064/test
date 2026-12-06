# Questions A for Management: HR phase 1 («الموظفين»)

Numbered from 81 (the last used was 80). Each one is a decision only Management can make and #383 and the plan have not made.
Checked first: `source-issue-383.md`, `docs/hr/plan.md`, `CLAUDE.md`, `owner-answers.md`.

## 81. How does the WhatsApp message reach a person when leave is decided?
There is no automatic WhatsApp to team members today; the site only opens a prepared message that someone taps to send.
- **A:** the dashboard notice is automatic; the WhatsApp message is prepared and Management taps «ابعت» (as payslips and printers today).
- **B:** it sends by itself, which needs a paid WhatsApp business service (a monthly cost and Meta's approval) that the site does not have.
- **Recommend A:** free, works now, and Management sees what was sent. Under A the person sees the answer in the dashboard at once and on WhatsApp when Management taps; under B no tap, but a new cost and set-up.

## 82. Which days count when leave is taken?
- **A:** Friday and Saturday are not counted (as the shop's delivery week, Sunday to Thursday), and official holidays are not counted.
- **B:** only Friday is off; Saturday counts as a working day; official holidays are not counted.
- **Recommend A**, with the holiday list kept by Management (the site has the 2027 moving holidays only, unconfirmed, and none for 2026). Under A a Thursday-to-Sunday leave is 2 days; under B it is 3.

## 83. Does sick leave need a medical paper?
- **A:** sick leave of 2 days or more needs a photo or PDF of the paper; the request can be sent first and the paper added within 7 days; only Management sees it.
- **B:** the paper is optional for every sick day; Management asks by phone if he wants it.
- **Recommend A:** it is a health document the law treats as sensitive, so we keep it only for the longer cases, in one place Management alone can open. Under B nothing health-related is stored, but Management has no proof on file.

## 84. How many leave days when someone joins mid-year, and what happens to unused days at the year's end?
- **A:** days are earned month by month from the start day (for example 21 ÷ 12 per month, rounded down to whole days); unused days end on 31 December.
- **B:** the full yearly days from the first day; up to 5 unused days carry into the next year.
- **Recommend A:** simplest to explain on the person's page ("earned so far / taken / left"). Both are only the starting rule in the settings box; the accountant may still change it.

## 85. Do daily and by-the-piece workers have leave days?
They are paid only for the days or pieces worked (`pay kind` daily or piece), so paid leave has no money behind it today.
- **A:** no leave balance for them; the calendar only records days off, and Management records them (they have no login to ask from).
- **B:** the same yearly days as full-time people, paid through the payroll month's days.
- **Recommend A.** Under A their page shows "days off" with no "days left"; under B the payroll month's days must change for them.

## Settled by #383, the plan or existing rules (not asked again)
- Everyone paid by us, with or without a login, daily workers included; printers and workshops never ("#383, 1").
- Management only; each person sees only their own file, leave and payslips next to «مرتبي» ("#383, 2").
- The details per person and the five contract types; the documents with an optional end date; a card on «اليوم» 30 days before ("#383, 3 and 6").
- Annual, sick and casual leave, yearly days in one settings box, 21 annual to start, accountant to check ("#383, 4"); Management approves with a notice and a WhatsApp message ("#383, 5").
- Attendance is phase 2; "social insurance and payroll tax: none for now" ("#383, 7 and 8"); the new right `hr`; "the record and history are never deleted"; ID and health papers "for Management only, never sent outside the dashboard" (plan).
- The two protected Management accounts cannot be changed or turned off (`CLAUDE.md`, 30 Nov 2026).
- Prepayment only; no in-house work; blanks and supplies are not people-stock (`CLAUDE.md`); pictures first, code after his yes.
- Working lean: every helper on the cheaper model (`owner-answers.md`, 6 Dec 2026, 17:31).

## For the chief of staff to rule (design choices, with my recommendation)
1. **Where «الموظفين» sits.** Recommend one entry in «التقارير والإعداد» beside «الفريق والصلاحيات» (Management only, behind `hr`), not on the phone bottom bar; payroll stays where it is and links to the person.
2. **Person page vs payroll.** Recommend one page per person with HR fields first and a link «المرتب» into payroll; the add button on the list replaces «+ موظف» as the way to add a person (payroll keeps its own button).
3. **Two fields, not one.** Recommend «نوع العقد» (contract) separate from the pay kind (monthly, daily, piece), as the code has only the second.
4. **The person's own view.** Recommend «مرتبي» becomes a short «ملفي» sheet with three tabs (payslips, leave, my file) opened from the same «اليوم» card; no new menu entry; read only except «اطلب إجازة».
5. **Where a leave request is decided.** Recommend a new block «إجازات» on «الموافقات» (not the held-changes engine), with «وافق» and «ارفض» (refusal asks first, a note optional), the existing «اللي اتقرر» fold, and the count on the menu badge.
6. **«اليوم» cards.** Recommend one «ورق بينتهي قريب» card and «في إجازة النهارده» as a quiet line; both only for Management, hidden at zero.
7. **Leaving.** Recommend a «سيب الشغل» action on the person's page that asks first, shows what is still held (advances, owed money, cash box, places) and sets the day; "open jobs" and "stock in their name" are dropped from the list because the data has no such link (adding them means a new "assigned to" feature, a separate request); the protected accounts show no leaving action.
8. **The calendar.** Recommend a month grid with people as rows on a computer and a day list on a phone; Friday, Saturday and holidays shaded; a person's own view shows only their own days.
9. **Documents.** Recommend photo or PDF up to 5 MB, 6 per person, stored apart from public files, opened only by Management, details removed from photos as today; no signed links.
10. **A person without a login:** leave is recorded by Management; no request state; the WhatsApp message goes by the phone number on their file.
11. **Words:** «الموظفين» for the screen (the payroll already says «موظف»), «إجازة سنوية / مرضي / عارضة»; never «مورد» or «عمال» for people paid by us.
