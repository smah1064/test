# Cross-check x4: the serious findings of two audits, tried again by a sceptic

Task 2026-12-04-admin-panel. Reports checked: `study/area-money.md` (MO) and `study/area-books.md` (BK).
Checked: every finding of severity high and every finding of kind "fault": MO-01 to MO-04 and BK-01 to BK-04 (8 findings).

How: my own copy of the final golden data on port 4454 (`/tmp/claude-0/s/648517087483/scratchpad/admin/x4/data`), Playwright
with real clicks and taps, Arabic unless said; the code read at today's commit of `uiux/design-work` (the dashboard files
are those of the live commit `13c7d58`). Where the report worked on a phone I worked on a computer, and the other way
round. Scripts, logs and pictures: `/tmp/claude-0/s/648517087483/scratchpad/admin/x4/` (`t1.js` … `t5.js`, `*.log`, `shots/`).
Nothing in a picture is a real person's.

**Status: being written as the checks run. Rows marked "to do" are not checked yet.**

## 1. The table

| id | the finding in one line | what I did | verdict | the corrected statement, if any | severity now | same as |
|---|---|---|---|---|---|---|
| MO-01 | "1,5" typed as an expense amount is sent as 1.50 EGP with no «قصدك ١٫٥٠ ج.م.؟» | to do | | | | |
| MO-02 | «١١ طلب مدفوع، ١١ قطعة» counts order lines, not pieces (100 below; «الإحصائيات» says 107) | to do | | | | |
| MO-03 | «أصناف مخزون هالكة أو ناقصة: −٧١١» makes the net profit larger; a count's surplus shows as profit, against W-79 | to do | | | | |
| MO-04 | The chip chosen last time stays on in «الموردين والمطابع والورش», out of sight on a phone; 6 of 10 accounts with nothing saying so | to do | | | | |
| BK-01 | Every payment to a printer or workshop is tagged «مورد» in «الخزنة والبنوك» | to do | | | | |
| BK-02 | The «اعتمد الشهر» question says 12,500 but 17,980 is booked | to do | | | | |
| BK-03 | What the books wait for reaches nobody's «اليوم», and «الموافقات» holds none of it | to do | | | | |
| BK-04 | «+ شيك جديد»: 9 fields, a list of 57, no customer, a received cheque defaults to the first supplier | to do | | | | |

## 2. The real faults I confirmed (broken behaviour, not design)

To do.

## 3. What I could not check, and why

To do.
