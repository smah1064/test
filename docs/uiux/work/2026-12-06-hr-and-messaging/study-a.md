# Study A: HR phase 1 («الموظفين»), issue #384 part A

Study only: nothing drawn, no spec. Branch `uiux/design-work`. Today's screens: `today-sheet-a.png` and `img/today-a-*.png`
(a local copy, Arabic, 360 wide, the test copy's warning banners hidden, sign-in words kept out of the folder).
Line numbers are those of 6 Dec 2026.

## 1. What was decided for phase 1

Source: #383 (`source-issue-383.md`) and `docs/hr/plan.md`. Management's words, 6 Dec 2026, on the study «HR system for the
ebda3 dashboard: study»: "yes for all recommended". Each answer is the study's recommendation, now his decision.
- **Who:** "everyone paid by us, with or without a dashboard login (workers paid by the day too). Printers and workshops are never in it."
- **Who sees it:** "Management only, as payroll. Each person sees only their own file, leave and payslips (next to «مرتبي»)."
- **Details:** national ID number, birth date, address, emergency contact, start date, job, manager, contract type
  (full-time, part-time, daily, by the piece, trial), and the documents.
- **Leave:** annual, sick, casual; "the yearly days set by Management in one settings box (starting at 21 annual days, to be
  checked with the accountant)". **Approval:** Management, "with a dashboard notice and a WhatsApp message to the person when decided".
- **Documents with an end date:** a warning on «اليوم» 30 days before a contract or certificate ends.
- **Insurance and payroll tax:** none for now ("as #142"). **Attendance:** phase 2, own picture later.
- **Built as:** the payroll employee record is the person's file, HR fields beside it; a new right `hr` (Management by default);
  "the leaving day turns the login off; the record and history are never deleted; the screen lists what they still hold";
  "ID numbers and health papers for Management only, never sent outside the dashboard" (Law 151 of 2020).
- **Not decided** (plan, "Still to check"): the leave days and legal limits with the accountant; phone notices per phone.

## 2. Who is "paid by us" today

- **Payroll people** are `db.employees` (`src/acct-payroll.js:51-66`): name, job, phone, optional `staffId` (the login), pay
  kind `monthly | daily | piece` (`:32`), pay place, `active`, and `from` (the day it was added, set by the server, not typed).
  About 10 people, paid by Management only (`:3-10`).
- **Daily workers without a login exist**: «من غير حساب» is the default in the add form (`public/js/admin-books-payroll.js:141`), and
  their payslip goes to WhatsApp as a signed 30-day link (`src/acct-routes.js:1200-1213`). So the list in part A.1 already has its people.
- **Logins** are `db.staff` (six roles, `src/roles.js:34`; a person can hold several). A login can be linked to one active
  employee only (`acct-payroll.js:59`). The shared emergency Management login is not a person and has no staff record.
- **Printers and workshops** have no login and are not employees; they live under «المطابع والورش» (`admin-printers.js`). Nothing
  in the data mixes them, so the "never" rule needs only that the HR list reads `db.employees`, never the houses list.
- **Gaps in what exists:** the employee form only adds (no edit button; the PUT route exists, `acct-routes.js:1063`, but
  the screen never calls it); `active:false` can be sent but no screen sets it; no end day, no manager, no birth date, no ID.
  Pay kind (monthly, daily, piece) is not the contract type of #383 (full-time, part-time, daily, piece, trial): a part-time or
  trial person is still paid monthly, so two fields are needed, not one.

## 3. The seven things in part A against today's code

Sizes: small = a screen or a field on what exists; large = new data, routes and screens; conflict = against a rule or code.

1. **The list: large.** No such screen. Payroll's own list is a table of the month (`admin-books-payroll.js:42-62`), three taps
   deep: «الحسابات» → «الدفاتر» → «المزيد ▾» → «المرتبات» (seen in `today-a-payroll.png`; `data-books-view="payroll"`). Columns «on leave
   today» and «a document ending soon» need the new leave and document data. Management's menu «التقارير والإعداد» (the group
   holding «الفريق والصلاحيات», `admin.html:51-57`) or «الفلوس» are the two natural homes (menu order was fixed by #293, card 26).
2. **A person's page: large.** New fields on `cleanEmployee` (its 2 kb body limit, `acct-routes.js:1051`, will not hold them).
   Link to the login already exists (`staffId`); the manager would be a second link to an employee. Address and ID need the privacy rules in §5.
3. **Documents: large; one thing in conflict.** The dashboard takes **images only**: receipts and warehouse photos are re-saved as
   JPEG, 1600 px, details removed, at most 5 or 6 each (`acct-routes.js:667-694`, `warehouse-routes.js:2552-2582`; limits
   5 MB and 15 MB at the door, `acct-receipts.js:29-30`). **No PDF upload exists** for the team; only the bill reader accepts a PDF (`bill-reader.js:177`) and
   it does not keep it. The brief says "photo or PDF": a PDF is a new file type to store, and a scan of an ID is the most sensitive file we would hold.
   The warning card: «اليوم» cards are one table `NEED` (`public/js/admin-today.js:33-72`) with a count from the server and a
   `hideZero` flag; a new «ينتهي قريب» card is a small addition, but only if the server's «اليوم» answer carries the count.
4. **Leave: large.** Nothing exists for leave. Closest: the approvals engine holds a team member's **changes to the site's
   data** for Management (`holdForApproval`, `app.js:9378`; screen `admin-approvals.js`, groups «الكل · طلبات الفريق · مرتجعات · المخزن»).
   A leave request is not a held change, so it is a new kind of card on «الموافقات», or its own list; the screen has no leave kind
   (`today-a-approvals.png`). «مرتبي» is **not a menu entry**: it is a card on «اليوم», shown only when the login is linked
   (`admin-books-payroll.js:188-203`, route `acct-routes.js:1229`); it opens a sheet (`openMine`, `:205`). "Next to «مرتبي»" means that card and sheet grow into «ملفي»/leave, or a second card. The person's own view is read-only today.
   **WhatsApp to a team member: none exists.** Today there are only (a) CallMeBot to Management's own number
   (`notify.js:332`, one fixed phone), and (b) `wa.me` links a person taps to send, as for payslips and printers
   (`acct-routes.js:1208`, `app.js:12279`). "A WhatsApp message to the person when decided" is therefore either a prepared link
   Management taps (free, today's way) or a new paid sender: Management's call (question 81).
5. **The team calendar: large.** No month or week calendar exists in the dashboard. Only `<input type="date">` boxes
   (`admin-books.js:384`, `admin-activity.js:223`). `src/calendar-grid.js` draws a printed month for products, not a screen.
   Public holidays: `src/calendar-holidays.js` has the fixed days and **moving holidays for 2027 only**, marked provisional and
   "NOT YET CONFIRMED BY THE OWNER" (`:27-50`); 2026 and 2028 have fixed days only. The shop's week for delivery counts
   Sunday to Thursday (`products.js:4225-4230`), not a rule for the team.
6. **Leaving: medium to large, with two rules in play.** Turning a login off exists (`PATCH /api/admin/staff/:id` `{active:false}`,
   `app.js:8460`; it signs them out and cancels their waiting requests, `cancelOpenOf` `:8370`). **Removing a login deletes the
   staff record** (`:8526`) and leaves the employee's `staffId` pointing at nothing; "the record is kept" holds for the employee
   but not the login, so the leaving flow must turn off, never remove. The two protected Management accounts (`src/owners.js`):
   the server refuses any change (`staffProtected`, `i18n.js:474`), so a leaving day set on one of them would fail. What they
   "still hold" today: advances left (`advancesLeft`, `acct-payroll.js:103`), money owed from rejected box expenses (`owedBy`,
   `:109`), their cash box (`holderStaffId`, `acct-boxes.js:33`), the places they work in (`places-of`, `warehouse-routes.js:698`).
   **Not in the data:** "stock in their name" (stock belongs to places, not people) and "open jobs" (no job or order is assigned
   to a person: `grep assign` finds nothing). Their waiting approval requests are the only open work tied to a login.
7. **A team member's own view: small to medium.** Pattern exists (`/myslips`, `guard`, own record by `staffId`, `acct-routes.js:1229`;
   `ROUTES` entry with `perm: null` `roles.js:543`). A person with no login has no view; nothing to build for them.

## 4. Today's screens HR will sit beside (see `today-sheet-a.png`)

- **«الفريق والصلاحيات»**: one card per login, tags (role, active), «وقّفه» and «تعديل» only; no phone, no job, no start date. The
  two protected accounts show without buttons. It is where Management manages logins, not people.
- **«المرتبات»**: month chips, «+ سلفة», «+ موظف», «Excel», four totals, then a card per person. An employee is added in one small
  dialog (`H.ask`, `admin-books-payroll.js:132`). This is the screen a new «الموظفين» list would replace as the place to add a person.
- **«اليوم»** Management: «الأرقام» folded, «محتاج منك دلوقتي» with decision cards or one "all fine" line. Payroll shows a card for an approved month with money left, or a draft
  from the 25th (`acct-routes.js:263-275`). Team member: the «مرتبي» card first, then numbers.
- **«الموافقات»**: empty text «مفيش حاجة مستنية موافقتك»; a folded «اللي اتقرر». Refusing asks first, in the page (no browser dialogs).
- **Phone frame:** bottom bar of 4 + «المزيد» for Management; counts on «المزيد» items do not show on the bar (report-button study §2).
  Report button #386 puts its new entries at the account end of the menu; HR is a work screen, not an account entry.

## 5. Privacy points

- Decided: Management only; each person sees only their own; ID and health papers "never sent outside the dashboard" (Law 151 of 2020).
- Today's pattern to copy: payroll is Management-only and Finance is **redacted** (`ledger.js redactBooks`, `acct-payroll.js:6-7`), and
  its tests scan every answer Finance can get for a name. HR needs the same scan for ID, birth date, address, documents.
- **Never in WhatsApp text or e-mail:** the leave message may say approved/refused and dates, not the reason or a health word. A
  signed link (as payslips, 30 days) must not open an ID scan or a medical paper.
- **Activity log and search:** every route is logged (`label`, `summary`); a summary like "Employee details: <name>" is fine, one that
  prints an ID number is not. The dashboard search (`admin-search.js`) must not find a person by ID.
- **Not decided:** how long documents and leave records are kept after leaving; who sees a sick-leave paper when Management is
  several people (owner role = every Management member and the emergency login); whether the person can see their own ID scan.
- Photos get their location data removed on upload today; documents should keep the same.

## 6. Risks and edge cases to design for

1. **A person without a login asking for leave:** they cannot. Management records it for them from the person's page; no "request" state.
2. **The leaving day and the protected accounts:** ezzat and sherif can have a file but no leaving day that turns the login off.
   A leaving day in the future: the login stays on until that day (a daily change at midnight, or checked at sign-in).
3. **Joining mid-year:** 21 days from the first day, or earned by month? Question 84.
4. **Sick leave with a document:** the paper arrives after the days (often the same week); the request needs "paper to follow".
5. **Friday, Saturday and public holidays in a count:** a leave from Thursday to Sunday is 2 or 3 days depending on the week and
   the holiday list; moving holidays are missing for 2026 and unconfirmed for 2027. Question 82. The count must be shown before sending.
6. **Part-time, daily and by-the-piece people:** paid for days worked, so "21 days left" may mean nothing for them. Question 85.
7. **Overlaps:** two people off the same day (calendar shows it, no blocking); a request over days already paid in an approved
   payroll month (months are fixed once approved, `acct-payroll.js:15-16`); a request in the past.
8. **Two Managements deciding at once:** the approvals screen already answers "decided by <name>" (`approvalDecidedBy`, `app.js:9498`); same for leave.
9. **A person who is both an employee and linked login turned off:** their «مرتبي» card disappears while the person is still owed
   a last payslip; payslips of a left person must still be readable by Management and sendable by WhatsApp link.
10. **The biggest case:** 10 people now, "more later"; a list of 40, a name of 80 characters, 3 documents each, a calendar month with 12 people off one day.
11. **Same name twice** (two people called Mohamed): the list shows job and phone's last digits.
12. **Arabic digits** in ID numbers (14 digits, `POD.num` for display, but input accepts both) and dates in Cairo time.

## 7. Out of scope (phase 1)

Attendance (clock in/out on the shop's Wi-Fi: phase 2, own picture); social insurance and payroll tax ("none for now"); reviews,
starting and leaving checklists, reports (phase 3); salary changes history and raises (payroll's, not HR's); team messaging (part B).

## 8. What I could not check

Context7 did not connect (proxy refused), so no library behaviour was looked up; nothing in this study depends on one. The
Egyptian labour law points (Law 14 of 2025) are not checked here: the plan itself says they are "from memory" and go to the accountant.
