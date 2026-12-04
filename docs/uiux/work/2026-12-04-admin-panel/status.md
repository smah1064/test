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
| 1a | Check the order process map, draw it (pages 1 to 4), review the picture | QA, UI, QA | running since 12:42 Cairo (`wf_a17b0950-1e4`) |
| 1b | Finish the stock map; write the money map | UX | running since 12:42 (`wf_f9f27677-27a`) |
| 1c | Finish seed 1's paperwork; seed 2 (warehouse, money, bills, marketing); publish the final data | default | running since 12:42 (`wf_32e79a35-715`) |
| 1d | Attack the decisions ledger; write `study/decisions-digest.md` | QA | running since 12:42 (`wf_3d7d39d0-1f8`) |
| 2a | Check and merge the stock and money maps into `study/process.md`; pages 5 and 6 of the picture | QA, UX, UI | after 1b |
| 2b | Atlas: every screen for every role, measured (`lab/atlas.js`, `atlas/`, `study/atlas.md`) | UI | after 1c |
| 2c | Audits on the final data, about eight: orders; production and houses; warehouse; money daily and what we owe; the books; catalogue, marketing and admin; menu, names and words; the roles' days | UX | after 1c and 1d |
| 2d | One cross-check of the audits' main findings on a second copy; one visual reading of the atlas | QA, UI | after 2c |
| 2e | QA of what went live this morning (#251, #254, #256 to #260) against what the owner approved | QA | with 2d |
| 3 | `study/summary.md`: themes, the numbers of today, what must stay | UX | after 2 |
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
