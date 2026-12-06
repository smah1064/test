# HR and team messaging: plan

**Management's decision:** 6 Dec 2026, in the main chat, on the study «HR system for the ebda3 dashboard: study»: "yes for all
recommended". Each answer below is the study's recommendation, now Management's decision.

## What is decided

1. **Who is in it:** everyone paid by us, with or without a dashboard login (workers paid by the day too). Printers and
   workshops are never in it.
2. **Who sees it:** Management only, as payroll. Each person sees only their own file, leave and payslips (next to «مرتبي»).
3. **Details per person:** national ID number, birth date, address, emergency contact, start date, job, manager, contract
   type (full-time, part-time, daily, by the piece, trial), and the documents.
4. **Leave:** annual, sick and casual leave; the yearly days set by Management in one settings box (starting at 21 annual
   days, to be checked with the accountant).
5. **Who approves leave:** Management, with a dashboard notice and a WhatsApp message to the person when decided.
6. **Documents with an end date:** a warning on «اليوم» 30 days before a contract or a certificate ends.
7. **Attendance (phase 2):** clock in and out on the dashboard from a phone, only on the shop's Wi-Fi; Management can correct
   a day by hand.
8. **Social insurance and payroll tax:** none for now (as #142); added later only with an accountant's numbers.
9. **Team messaging:** option B: notes on the work (a thread on each order, job and leave request, @mentions) plus one-to-one
   and team chats in the dashboard; WhatsApp stays for printers, workshops and customers only.
10. **Management can read every chat:** yes, and every team member is told so on the chat screen.

## How it is built (main chat)

- **One person, one record:** the payroll employee record (`db.employees`, src/acct-payroll.js, the «accounting» chat's) is
  the person's file; HR adds its fields beside it. The link to a login stays `staffId`. Changes to the accounting chat's
  files go through that chat or as marked wiring in a `[MERGE]`.
- **Rights:** a new right `hr` (Management by default); payroll keeps its own. A person's own file, leave and payslips: their
  login only.
- **The books:** nothing new; attendance and leave feed the payroll month's days, which stay Management's to check.
- **Leaving:** the person's login goes off on the leaving day; the record and history are never deleted; the screen lists
  what they still hold (advances, money owed, cash places and stock in their name, open jobs).
- **Messaging:** stored in the shop's data, never deleted by a team member (hidden only); photos and PDFs with the warehouse
  photos' size limit; a red count in the menu and a phone notice when the dashboard is on the home screen; a WhatsApp
  nudge only for Management's approvals.
- **Personal data** (Egypt's Law 151 of 2020): ID numbers and health papers for Management only, never sent outside the
  dashboard.

## Order of work

1. `[DESIGN]` issue for the UI/UX account: phase 1 (the «الموظفين» list, a person's page, documents, a leave request and
   Management's decision, the team calendar) and team messaging (notes on the work, the chats, the notices). No code before
   Management's yes on the pictures (owner's rule of 30 Nov).
2. Phase 1 built behind a switch (`HR`), with tests and the full test run; then messaging behind its own switch.
3. Phase 2, attendance, after phase 1 is in daily use; its own picture first.
4. Phase 3 (insurance, tax, reviews, starting and leaving checklists, reports) only when Management asks.

## Still to check (not decided here)

- The leave days and any legal limits, with the accountant (the study's points on Law 14 of 2025 are from memory).
- Phone notices: what each phone allows (a home-screen app on iPhone needs iOS 16.4 or later).
