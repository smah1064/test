# Task 2026-12-04-admin-panel: status (kept by the chief of staff)

Owner's request, 4 Dec 2026: "I need you to study the ui/ux of the admin panel very carefully, make it easier,
cleaner, and more organized", then "Make sure you understand the process well". Brief: `brief.md`.
Branch: `uiux/design-work` (never the live branch).

## What happened (4 Dec)

- 06:00 to 06:12 Cairo: four groups launched, nine specialists at once on the strongest model.
- 06:50 Cairo: the account's 5-hour usage limit stopped all of them (the four groups had used about two thirds of
  the window in 50 minutes). Saved on disk: `study/process-order.md` (complete), `study/research.md` (complete),
  `study/ledger-history.md` (complete, unchecked), the first test data and its scripts (complete, no README),
  the first third of `study/process-stock.md`, 87 pictures of parts in `shots/components/`.
- While stopped, the main chat made live #251, #254, #256, #257, #258, #259, #260 and part of #255 (this account's
  requests of the morning) and merged the Warehouse chat's #261. 12:35 Cairo: live branch (`13c7d58`) merged into
  `uiux/design-work`; the study runs on today's dashboard.
- 12:40 Cairo: restarted lean (plan below). The owner was told.

## The lean plan (so the limit does not stop the work again)

At most four or five specialists at a time. The strongest model for judgement, checks and what the owner sees;
lighter models for legwork (test data, photographing screens, walking the steps). Everyone writes as they go.
The usage gauge is read between batches.

| # | Step | Who | State |
|---|---|---|---|
| 1a | Check the order process map, draw it (pages 1 to 4), review the picture | QA, UI, QA | check done 13:25 (`study/verify/process-order.md`: 103 statements, 78 hold, 20 out of date after this morning's releases, 4 wrong; a corrected 16-line flow, 20 exceptions, 4 questions for the owner); drawn 13:33 (seven pictures, `process/process-01.png` to `07`); review round 1 since 13:33 (`wf_a17b0950-1e4`) |
| 1b | Finish the stock map; write the money map | UX | done 12:52 (`study/process-stock.md`, `process-money.md`, each about 400 lines) |
| 1c | Finish seed 1's paperwork; seed 2 (warehouse, money, bills, marketing); publish the final data | default | done 12:54: final data published (139 states checked, no empty screen); `lab/README.md` |
| 1d | Attack the decisions ledger; write `study/decisions-digest.md` | QA | done 13:05 (169 rows sampled, 9 wrong, 20 missed; `study/decisions-digest.md` is what every specialist reads) |
| 2a | Check the stock and money maps (`study/verify/process-stock-money.md`); pages 5 and 6 of the picture | QA, UI | check done 13:31 (107 statements, 89 hold, 12 wrong; two 12-line flows, 4 questions kept, 17 proposals for the study); pages 5 and 6 being drawn since 13:34, then reviewed (`wf_3b58ad49-a89`) |
| 2b | Atlas: every screen for every role, measured (`lab/atlas.js`, `atlas/`, `study/atlas.md`) | default | done 13:35: 62 places, 458 pictures (six roles at 360 and 1366; Management also in English), 46 contact sheets, `atlas/metrics.json`, `study/atlas.md` |
| 2c | Ten audits on the final data | UX | nine done: words (39 findings: 5 high), orders (27: 5), production and printers/workshops (26: 6), a day of Operations and Catalogue (28: 6), a day of Finance / storekeeper / Management / Marketing (25: 3), warehouse (26: 5), daily money and what we owe (28: 4), the books (31: 4), catalogue / marketing / admin (28: 3). Running since 13:37: the menu and «اليوم» (`wf_7dce277a-c05`). All findings in one table: `study/findings-all.md` (made by `lab/collect-findings.py`) |
| 2d | Cross-check of the audits' high findings and reported faults on a second copy; one visual reading of the atlas | QA, UI | visual reading done 13:46 (`study/visual.md`: 25 findings, 12 patterns, targets for a calm screen). Cross-checks running: the first 27 findings (PR, DO, OR, WD, DF) since 13:38 (`wf_ba86fd39-9a7`), the next 21 (WH, BO, VS, MO, BK) since 13:51 (`wf_09367cbc-e30`); records `study/verify/audits-x1.md` to `x4.md` |
| 2e | QA of what went live this morning (#251, #254, #256 to #260) against what the owner approved | QA | next window (from 17:20), unless the gauge leaves room |
| 3 | `study/summary.md`: three readings of all findings (easier, cleaner, more organized), one summary, a gaps review | UX, UI, QA | script ready (`lab/orchestration/summary.js`); starts when the menu audit and the cross-checks are in |
| 4 | The proposal (`ux.md`), its parts (`ds.md`), QA | UX, DS, QA | after 3 |
| 5 | Pictures: before and after for each proposal; consistency and QA review; the owner's sheet | UI, DS, QA | after 4 |
| 6 | Owner: he answers the sheet; then, with his OK, `[DESIGN]` issues | chief of staff | after 5 |

Dropped from the first plan to save usage: a separate check-and-correct stage for every area (one cross-check
instead; every card of the owner's sheet is still verified before he sees it), the separate parts map (the
design-system specialist does it for the proposals in step 4, using `shots/components/`), a second critic for
the research (a principle's source is opened again when it is quoted to the owner), four competing design
directions with judges (one proposal, with the menu offered as two options).

## Folded into this task

- `2026-12-04-order-panel-pieces` (owner's yes, question 13a): UX spec and component list are done
  (`../2026-12-04-order-panel-pieces/ux.md`, `ds.md`); its picture is drawn in step 5 with the rest. Settled by
  the chief of staff from the specialists' recommendations: English separator follows the code (" · "); finished
  pieces stay blue; a long problem reason folds; grey loading rows are proposed; a thin divider between pieces.
- The other dashboard items of question 13 («الإنتاج» showing waiting-for-payment first; "couldn't load, try
  again" on lists; phone Back between dashboard screens) are designed here too, unless #251, #256 or #257 already
  built them (step 2e says). The checkout item (shop) is not.

## The 6-hourly review of 08:31 Cairo (delivered 12:23, after the limit reset)

Done by the chief of staff: live branch merged; #252 read (hand-over done, nothing new); open `[DESIGN]` issues:
only #255 (partly built, stays open by the main chat's choice). `Live at` since the last review: #251, #254,
#256, #257, #258, #259, #260: their re-check is step 2e.

## Usage gauge (5-hour window ends 17:20 Cairo)

- 12:46: 11%. 12:54: 15%. 13:16: 29%. 13:28: 34%. 13:32: 37% (two checks on the strongest model, two audits on
  the middle one, the atlas on the light one: about 0.4% a minute).
- 13:38: nine specialists running (six on the middle model, three on the strongest). 13:44: 48% (11% in 12
  minutes: the middle model costs about 0.07% a minute, the strongest about 0.14%). 13:49: 51%. Expected about 66% at 14:20
  when this batch ends; then the second cross-check and the summary (about 10%); the proposal starts in this
  window only if the gauge is under 80%.
- Measured: a specialist on the strongest model costs about 0.23% of the window a minute; on the middle model
  about 0.1%; on the light model about 0.04%.
- Plan for the rest of this window: the picture's review, pages 5 and 6, the five remaining audits, one
  cross-check, one visual reading: about 50%. The summary, the proposal and the owner's sheet go to the next
  window (from 17:20) if the gauge passes 85%.

## Faults found on the way (for the owner; nothing sent to the main chat without his OK)

1. «فيلم DTF» offers, already ticked, pieces of an unpaid order and of a cancelled one, then refuses the whole
   film without naming the piece (PR, DO-01, the order check A7).
2. Operations gets the «جهّز فيلم DTF» shortcut and the send button, then is refused at the last step (DO-02).
3. After the last piece is checked, «سجّل إنه اتشحن» is refused until the page is loaded again (PR).
4. «صرف» still offers the blanks of jobs that are to be sent with a slip; issued that way, the send makes no
   slip and what the printer or workshop holds of ours is not tracked (DF-01).
5. An expense typed as «كهربا ومية ونت» reaches Management's approval card as «القسم: أخرى» (DF-02).
6. «اليوم» shows two different numbers for «مستني يتبعت» (14 in the numbers line, 9 on the card: the line counts
   unpaid pieces) (DO-06).
7. Operations opening an order's panel: the payment screenshot is asked for and refused (403), leaving a broken
   picture area (the atlas, three orders).
8. A first stock count shows as profit on «اليوم» and «الأرباح والطلبات» (+3,840 EGP in the check), against his
   decision W-79 (the stock and money check, Part 3).
9. A payment to a workshop is tagged «مورد» in «الخزنة والبنوك», against his wording rule (same check).

10. An expense typed as "1,5" is sent for approval as 1.50 EGP with no «قصدك ١٫٥٠ ج.م.؟», against his rule of
    29 Nov (#76) (MO-01).
11. «١١ طلب مدفوع، ١١ قطعة» counts order lines, not pieces: the rows below sum 100 pieces and «الإحصائيات»
    says 107 (MO-02).
12. After a send with its slip, three places disagree: the job row says «جاهز للصرف», the recent-slips list
    shows the slip as handed over while the card above it says it still waits, and the tab shows no count (WH-02).

All twelve are being checked a second time or were found by the checker; they go to the owner as one list.
