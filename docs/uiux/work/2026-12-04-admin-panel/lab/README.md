Final golden data: /tmp/claude-0/s/648517087483/scratchpad/admin/golden (copy it; never run on it)

# Golden test data, final (seed 1 + seed 2) for task 2026-12-04-admin-panel

Seed 2 adds the warehouse, the money books, suppliers and bills, marketing and coupons on top of seed 1 (people,
printers and workshops, 28 orders). All names and numbers are made up; the licence string is `TEST-LIC-0000`. Sign-ins
are in `accounts.md` (nobody was added). Start a server on a copy exactly as in the seed 1 section below (use port 4401
or any free one). Check: `node check-golden.js <port>` must end with "All 139 states are there."

## What the data holds, where to see it, as which role

| What | Where to see it | Role |
|---|---|---|
| 31 blank / supply / packaging items with shelves, full opening count, stock by item | «المخزن» > الأصناف, الرئيسية | hassan (storekeeper) |
| 4 places (main + 2 extra + packing), staff per place, transfers (one received with a gap, one on the way) | «المخزن» > الأماكن, التحويلات | mona, hassan |
| Receipts (full, part, wrong quantity, before the bill), issues to orders, waste | «المخزن» > استلام, صرف | hassan |
| Items with the printers and workshops, handovers and returns incl. one with a missing piece | «المخزن» > المطابع والورش | hassan |
| Month count decided by Management, a spot count left open, movement and waste reports | «المخزن» > جرد, التقارير | hassan, mona |
| Reorder list (shopping list) and transfer suggestions | «المخزن» > قائمة الشراء, التحويلات | hassan |
| Returned made pieces: one waiting for Management, one kept, one waste | «المخزن» > الأصناف > منتجات جاهزة (مرتجع) | hassan, mona |
| QR labels sheet, mobile scan | «المخزن» > ملصقات QR | hassan |
| 4 sellers (blanks, supplies), 4 bills, payments, supplier return and discount, overdue and unpriced lines | «الموردين والمطابع والورش» | sara |
| Printer and workshop price lists, 2 invoices (one agrees, one differs and is disputed), payments to houses | same screen, per house | sara |
| Cash book: 81 moves, start date 2026-10-05, 4 places counted (cash, bank, Vodafone Cash, InstaPay), transfers with fees | «الخزنة والبنوك» | sara |
| Expenses Oct to Dec, hand receipts, 7 cheques in several states, petty-cash box, an asset | «الحسابات» | sara |
| Employees, one advance, payroll Oct paid in full, Nov approved and part paid | «الحسابات» > الرواتب | mona, sara |
| Partners (capital, drawings), books setup, product costs for 10 products | «الحسابات» > الشركاء, الإعداد | mona |
| 6 coupons: active, paused, expired, used up, free shipping, one waiting for approval | «الكوبونات» | nada, mona |
| About 45 visitors over 60 days from several sources, 6 abandoned carts, 5 offer sign-ups, 2 influencers with 6 links, 4 occasions | «التسويق» | nada |

## What could not be made, and why

- The bill reader (photo of a bill read by a service): needs a key and an outside service. Skipped.
- A warehouse gap left "waiting" for a decision: the site charges it on its own, so none stays waiting.
- The embroidery workshop has no price list, on purpose.
- Slow-moving lines show only with `?days=30` on the report.
- New orders made by seed 2 are dated today (the API stamps "now").
- No printed QR labels for places (made on request only).

## What was edited directly

`seed-2-dates.js`, run with the server stopped, only dates: `finSettings.startDate` (1), 22 stock notes with their 125 lots
and 26 moves, `createdAt` of 4 designs, and 59 past-day analytics `hits-DAY.jsonl` files. Never a status, an amount or a name.

## Rebuild from nothing

`sh run-all.sh <golden-1> <new work folder> <port>` (about 22 s; refuses if the folder exists). It copies golden-1, starts
a server, runs `seed-2.js`, stops, runs `seed-2-dates.js`, restarts, runs `seed-2.js <port> cashcount` (the cash counts
must come after the dates) and stops. Then check with `check-golden.js`.

---

# Seed 1 (kept as written)

# Golden test data, seed 1 (task 2026-12-04-admin-panel)

First seeded test data for the dashboard study: people for the six roles, six printers and workshops, 28 orders at
every stage over two weeks (21 Nov to 4 Dec 2026). All names, phones and addresses are made up. Local test values only.
Sign-ins: `accounts.md`.

**Data folder:** `/tmp/claude-0/s/648517087483/scratchpad/admin/golden-1`. Never run a server on it directly: copy it.
Checked on today's code (4 Dec, after #261): it loads, the check finds all 74 states, and `/admin` opens for
Management and Operations without errors.

## Copy the data and start a server

From the repository root (`/home/user/test`), with a free port (4400 here):

```
cp -r /tmp/claude-0/s/648517087483/scratchpad/admin/golden-1 /tmp/claude-0/s/648517087483/scratchpad/admin/MYCOPY/data
PREVIEW_LOCK=off PORT=4400 DATA_DIR=/tmp/claude-0/s/648517087483/scratchpad/admin/MYCOPY/data ADMIN_PASSWORD=pw node server.js
```

(`MYCOPY` = your own folder; its parent must exist. Use a new copy for anything that writes.) Check it:

```
node docs/uiux/work/2026-12-04-admin-panel/lab/check-golden.js 4400        # "All 74 states are there."
node docs/uiux/work/2026-12-04-admin-panel/lab/check-golden.js 4400 --md   # the tables below, as Markdown
```

The check only reads; it adds six sign-in lines to the activity log per run.

## Sign in as each role

Open `http://localhost:4400/admin`, name and password `golden-test-2026`:
Management `mona`, Finance `sara`, Operations `ahmed`, Catalogue `karim`, Storekeeper `hassan`, Marketing `nada`.
Emergency: password `pw` alone = Management. Also `ezzat` and `sherif` (protected), `tarek` (off), `yara` (no password
yet). Details: `accounts.md`.

Scripted sign-in: `POST /api/admin/login` with `{"username":"mona","password":"golden-test-2026"}` returns a token;
send it as `Authorization: Bearer <token>`. Playwright: `require('/opt/node-tools/node_modules/playwright')`.

## What the data holds

People: Management (mona), Finance (sara), Operations (ahmed), Catalogue (karim), Storekeeper (hassan, 13
permissions), Marketing (nada); the two protected accounts (ezzat, sherif); one member with no password (yara); one
turned off (tarek). 8 customers with accounts (wallet credit: يوسف عبد الرحمن 100 EGP, منة الله فاروق 50 EGP) and 10
guests.

Printers and workshops (six, all marked «تجريبي»): مطبعة النخبة DTF; ورشة الأمل للطباعة والكبس; مطبعة الهرم للورق;
ورشة المعادي لليزر والـCNC; ورشة الياسمين للتطريز (no price list: its work is unpriced); مطبعة السلام للمجات والـUV.

Orders (state | order codes | customer | printer or workshop). Late = past its agreed day.

| State | Order | Customer | Printer or workshop |
|---|---|---|---|
| Waiting for payment, no screenshot | POD-1028 | ساندي ميلاد | |
| Waiting, transfer screenshot not looked at | POD-1027 | سلمى الشناوي | |
| Paid less than due | POD-1022 | مازن شكري | |
| Paid more than due, waiting for Management | POD-1026 | هاني لطفي | |
| Paid more than due, approved (extra became credit) | POD-1005 | يوسف عبد الرحمن | |
| Payment marked as not arrived | POD-1025 | إسلام رضا | |
| Review: customer's own upload | POD-1023 | مازن شكري | |
| Review: a ready design | POD-1024 | وليد حمدي (شركة الرواد للتدريب) | |
| Changes asked from the customer | POD-1009 | سلمى الشناوي | |
| Approved in the review | POD-1012 | عمر الجندي | الياسمين للتطريز |
| Waiting to be sent | POD-1008, 1010, 1016 | هدير مصطفى, تامر نبيل, يوسف عبد الرحمن | |
| Sent, not confirmed | POD-1008, 1011, 1014, 1019 | هدير, كريم البنا, فريدة عصام, دعاء السيد | الهرم, النخبة DTF, السلام (x2) |
| At the printer: received | POD-1008, 1015 | هدير مصطفى, هبة سليمان (حضانة النجوم الصغيرة) | المعادي, الهرم |
| At the printer: being made | POD-1007, 1008, 1012 | إسلام رضا, هدير, عمر الجندي | المعادي, الأمل, الياسمين |
| At the printer: ready to collect | POD-1008, 1020 | هدير مصطفى | الأمل, السلام |
| Late | POD-1007 (agreed 30 Nov) | إسلام رضا | المعادي |
| Express | POD-1020 | هدير مصطفى | السلام |
| Back with us, waiting for the check | POD-1008, 1018 | هدير مصطفى, رنا حلمي | الهرم |
| Checked fine | POD-1008, 1017, 1021 | هدير, نورهان عادل | |
| Problem at the check, to be made again | POD-1013 | عمر الجندي | الأمل |
| Sent again to be redone | POD-1014 | فريدة عصام | السلام |
| Gathered on a shelf (2 of 20 shelves) | POD-1008, 1017 | هدير, نورهان عادل | |
| Ready to ship | POD-1017, 1021 | نورهان عادل | |
| Shipped, on the way | POD-1006 | كريم البنا | |
| Delivered | POD-1001, 1002, 1005 | سلمى الشناوي, منة الله فاروق, يوسف عبد الرحمن | |
| Cancelled by the team | POD-1004 | رنا حلمي | |
| Cancelled by itself (hold ran out) | POD-1003 | محمود العطار | |
| Refunded | POD-1002 | منة الله فاروق | |
| Customer problem open / closed («مشاكل العملاء») | POD-1005 (looking) / POD-1002 (refunded) | | |
| Eight pieces at mixed stages | POD-1008 | هدير مصطفى | الهرم + الأمل + المعادي |
| Biggest job (32-page booklet, 100 copies), sample photo waiting | POD-1015 | هبة سليمان | الهرم |
| Gift from Management | POD-1019 | دعاء السيد | السلام |
| UV DTF wrap with «لزقها لي» | POD-1017 | نورهان عادل | |
| Embroidered piece | POD-1012 | عمر الجندي | الياسمين |
| In «فيلم DTF», waiting for a film | POD-1010 | تامر نبيل | |
| On a DTF film sent to a printer | POD-1011 | كريم البنا | النخبة DTF |
| Discount code used | POD-1016 (WELCOME10) | يوسف عبد الرحمن | |
| Customer note / team note | 1002, 1004, 1008, 1015, 1020, 1024, 1027 / 1007, 1022 | | |

Administration and catalogue: in «الموافقات» waiting: edit a product, new coupon, cancel an order, a recorded
payment; also approved, rejected, and one taken back by its sender. Activity log lines from seven people. A rights
request open (عمرو شوقي) and one closed (ليلى حسن). Four invitations in «الافتتاح الخاص» (one turned off). One backup.
A product made unavailable (مج سحري, back on 2027-01-05), a product with a changed price (مج سيراميك, 270 EGP), the
discount code WELCOME10.

Order by order (28 lines): run `check-golden.js 4400 --md`; it ends with one line per order.
The working copy of the full tables is `/tmp/claude-0/s/648517087483/scratchpad/admin/seed-1/check-golden-tables.md`.

## What could not be made, and why

`seed-run.log` ends "Every step went through": no step failed. The seed only uses the site's own API, so:
- No warehouse stock, purchases, receipts or stock counts; no ledger or money books beyond what orders, payments,
  refunds, wallet credit and printer or workshop job charges write by themselves; no marketing content beyond one
  discount code, invitations and the Marketing request. The next seeds add them (see notes in the task report).
- The embroidery workshop has no price list on purpose, and two printers or workshops hold unpriced work.
- Unpaid orders stay unpaid on purpose: the hold is set to 240 hours, the longest the site allows. POD-1003 is the one that expired.
- Pictures and designs are small made-up files made by the script, not real artwork.

## What was edited directly

One edit, `seed-1-dates.js`, with the server stopped: only dates, never a status, an amount, a name or a row. The API
stamps everything "now", so the script moved 929 dates in `db.json` and 235 lines of `activity.jsonl` back to the
story's days (times of rows, agreed days of jobs, shipment days, job-charge days, the customer's promised day,
the end of each payment hold). Counts per field: `/tmp/claude-0/s/648517087483/scratchpad/admin/seed-1/dates-report.txt`.
Running it twice finds nothing to move.

## Rebuild from nothing

All scripts are in this folder. Use an empty data folder and a free port:

1. `PREVIEW_LOCK=off PORT=4400 DATA_DIR=<empty folder> ADMIN_PASSWORD=pw node server.js` (from the repository root)
2. `node seed-1.js 4400 <marks-file>`: the story; writes the marks file (it pauses between steps, so it takes a while)
3. Stop the server.
4. `node seed-1-dates.js <data folder> <marks-file>`: moves the dates (add `--dry` to see counts only)
5. Start the server again on the same folder.
6. `node seed-1.js 4400 backup`: makes the one backup
7. `node check-golden.js 4400`: must end with "All 74 states are there." Stop the server; the folder is the golden data.

## Proof it loads on today's code

A copy was started with the command above; the check said all 74 states; Management and Operations signed in and the
home screen showed with no page errors. Pictures: `/tmp/claude-0/s/648517087483/scratchpad/admin/seed-1b/proof-management.png`
and `proof-operations.png`. Nothing in the data had to be changed.
