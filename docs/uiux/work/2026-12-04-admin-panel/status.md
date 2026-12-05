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
| 1a | Check the order process map, draw it (pages 1 to 4), review the picture | QA, UI, QA | done and confirmed by the owner (~14:50 Cairo): check `study/verify/process-order.md`; seven pictures `process/process-01.png` to `07`; review passed in round 2. Owed: redraw card M (page 2), step 7 (page 1) and steps 10 to 11 storekeeper first (Q6 = yes) |
| 1b | Finish the stock map; write the money map | UX | done 12:52 (`study/process-stock.md`, `process-money.md`, each about 400 lines) |
| 1c | Finish seed 1's paperwork; seed 2 (warehouse, money, bills, marketing); publish the final data | default | done 12:54: final data published (139 states checked, no empty screen); `lab/README.md` |
| 1d | Attack the decisions ledger; write `study/decisions-digest.md` | QA | done 13:05 (169 rows sampled, 9 wrong, 20 missed; `study/decisions-digest.md` is what every specialist reads) |
| 2a | Check the stock and money maps (`study/verify/process-stock-money.md`); pages 5 and 6 of the picture | QA, UI | done and confirmed by the owner (~15:00 Cairo): `process/process-08.png` to `16`; review passed (`study/verify/process-picture-stock-money.md`). Owed: S11 storekeeper first; six lagging lines of `study/verify/process-stock-money.md` |
| 2b | Atlas: every screen for every role, measured (`lab/atlas.js`, `atlas/`, `study/atlas.md`) | default | done 13:35: 62 places, 458 pictures (six roles at 360 and 1366; Management also in English), 46 contact sheets, `atlas/metrics.json`, `study/atlas.md` |
| 2c | Ten audits on the final data | UX | done: ten audits, 313 findings (52 high, 140 medium, 121 low), all in `study/findings-all.md` (made by `lab/collect-findings.py`) |
| 2d | Cross-check of the audits' high findings and reported faults on a second copy; one visual reading of the atlas | QA, UI | done 15:20: visual reading (`study/visual.md`); 54 findings re-tested on second copies (`study/verify/audits-x1.md` to `x5.md`): all stand, none refuted, about two thirds with a correction |
| 2e | QA of what went live this morning (#251, #254, #256 to #260) against what the owner approved | QA | not started: when the gauges leave room (after the sheet) |
| 3 | `study/summary.md`: three readings of all findings (easier, cleaner, more organized), one summary, a gaps review | UX, UI, QA | readings done 15:47 (`study/lens-*.md`, middle model); summary done 15:57 (`study/summary.md`, middle model, saved by the chief of staff from the specialist's return): 12 themes, 310 of 313 findings placed, 31 faults, 6 conflicts between his own decisions, questions Q9 and Q10. Gaps review folded into the final review of the sheet |
| 4 | The proposal (`ux.md`), its parts (`ds.md`), QA | UX, DS, QA | tonight from 17:20 Cairo (`proposal/brief.md`) |
| 5 | Pictures: before and after for each proposal; consistency and QA review; the owner's sheet | UI, DS, QA | tonight, after 4; one final review of every card on the strongest model; sheet to the owner about 21:30 to 22:00 Cairo |
| 6 | Owner: he answers the sheet; then, with his OK, `[DESIGN]` issues | chief of staff | after 5 |

Dropped from the first plan to save usage: a separate check-and-correct stage for every area (one cross-check
instead; every card of the owner's sheet is still verified before he sees it), the separate parts map (the
design-system specialist does it for the proposals in step 4, using `shots/components/`), a second critic for
the research (a principle's source is opened again when it is quoted to the owner), four competing design
directions with judges (one proposal, with the menu offered as two options).

## The owner's answers so far (4 Dec; full text in `owner-answers.md`)

- Pages 1 to 3 (order) and 5 to 6 (stock, money): "looks right" / "looks fine".
- Q1, Q2, Q3, Q5, Q6, Q8: yes (each means "draw it and show me first"). Q4: no ready message; the customer is
  shown a newer delivery date with the reason that the order is running late. Q7: yes, and each supplier gives
  a different time to pay, so it is set per account.
- "Yes" to sending three confirmed faults to the main chat: issue #279 (covers only those three).
- "Can the yes/no sheet be pushed tonight by a helper on cheaper model ?" and "Can you start the yes/no little
  early before 17.20": the readings and the summary ran early on the middle model.

## Tonight (promised to the owner)

Proposals, pictures and assembly on the middle and light models; one final review of every card on the strongest
model before he sees it; the gauges are read between steps; **stop at 90% on the weekly gauge whatever happens**.
15:57 Cairo: 5-hour gauge 89% (resets 17:20 Cairo); weekly gauge 77% (resets 5 Dec 15:00 Cairo).
16:00 Cairo: live branch (`2e234d5`: #266, #270, #271, #272) merged into `uiux/design-work`.

## The sheet went to the owner (4 Dec, 17:55 Cairo)

`proposal/`: `cards.md` (the text of the 20 cards), `img/` (41 pictures), `index.html`, `sheets/` (36 pictures, one
or more per card), `ux.md`, `ds.md`, `rulings.md`, `notes-1.md` to `notes-3.md`, `notes-sheet.md`, `ds-check.md`,
`qa.md` (final review on the strongest model: pass with fixes, 47 must-fix rows, all applied; confirmation: pass),
`faults-for-owner.md` (25 confirmed faults not yet sent, plus 7 seen while drawing). Made on the middle and light
models; the weekly gauge went from 77% to about 81%.
His answers (18:25 Cairo): "For 1 to 15 do all ur recommendations" (see `owner-answers.md`). About 18:28: "Send part 3
to main chat and send all faults to main chat": sent as #281 (cards 16 to 20, not for building, still unanswered)
and #282 (the faults list). Cards 1 to 15: his OK to send at 18:35 ("Yes send both to main chat"); sent about 18:50 as #283 to #297
(`proposal/handoff/c01.md` to `c15.md`, `check.md`, 39 extra pictures in `img/handoff/`).
Pictures now owed to him before the main chat can finish: card 4 (how the files, the message and the blanks slip
carry several pieces); card 12 («اطلب تصحيح»: what the storekeeper writes, Management's card, what a yes does);
card 10 (where the jobs already back go; «متأخر» with days not set); card 6 (the hand-back order when the
storekeeper takes the parcel first); card 11 (each role's «المزيد» on a phone); and his word on card 13 (the row's
second line and the paused tag). Watch #283 to #297 for the main chat's questions.

## Follow-up cards 21 and 22 (4 Dec, about 19:35 Cairo: shown to the owner)

`proposal/next/`: `c04b-ux.md`, `c12b-ux.md` (specs), `img/` (8 pictures), `notes-c04b.md`, `notes-c12b.md`,
`cards.md` (the text of cards 21 and 22), `qa.md` (pass with fixes, 6 text rows, all applied), `index.html`,
`sheets/` (6 pictures). Card 21 finishes card 4 (#286): files per piece, one message, the result card; the slip for
several pieces is NOT in it (the test order has no blank to hand over): its own picture later. Card 22 finishes
card 12 (#294): «اطلب تصحيح» as a team request. Waiting for his yes or no, then his "send it".
His "Yes" (19:25): read as approving cards 21 and 22; their hand-over texts are ready and checked
(`proposal/handoff/c04b.md` for #286, `c12b.md` for #294; 12 fixes applied), waiting only for his "send it".
Card 23 (the hand-over slip for several pieces: `next/img/c4c-*.webp`, `next/notes-c04c.md`, `next/sheets/card-23-*`;
review: pass, the card itself needs no fix; the review's two header rows were not applied because he had already
answered the header's cards) was shown to him about 19:40 Cairo as its own message. Card 4 goes live only after it.
Cards 16 and 20 were sent with his OK as #299 and #300.
His "Yes for all" (19:42 Cairo): card 23 approved as a design; cards 21 and 22 sent as follow-ups on #286 and
#294 (comments 7419345402 and 7419345822). Card 23's build file (`proposal/handoff/c04c.md`, with the pictures at the
other width and language, then a check) is being prepared; he is asked once "send card 23?" when it is ready.
Weekly gauge at 19:39 Cairo: 82% (stop at 90%).
His "When u finish it, send it" (about 19:46 Cairo): card 23 sent at 19:51 Cairo as the second follow-up on #286
(comment 7419546591; `proposal/handoff/c04c.md`, four extra pictures in `next/img/handoff/`, check: pass with fixes, 6
rows applied). Open with it: how the panel tells the team a mix is not covered, and the slip refused (points 1 and
2 for the main chat; each needs a picture for him if the code forces a choice). The small faults seen while drawing tonight went to #282 with his "Yes"
(19:53 Cairo, comment 7419605962: ten low faults).
Running from 19:52 Cairo: the specs for card 10's follow-up (`next/c10b-ux.md`, card 24) and card 6's (`next/c06b-ux.md`,
card 25), and card 11's phone «المزيد» pictures (`next/img/c11b-*`, `next/notes-c11b.md`, card 26). Weekly gauge 83% at 19:48.
Earlier note, now done: his OK to send cards 16 (`proposal/handoff/c16.md`, checked, pass) and 20 for building; his decision
on all five is on #281.
Owed after his answers: `[DESIGN]` issues (with his OK to send); the "drawn next" pictures (Q1, Q2, Q3, Q4, Q5
Finance's side, Q8); the corrections to the process pictures; row 9.6 of `qa.md` for the spec; step 2e.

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

## Faults found on the way (superseded by the 31 faults of `study/summary.md` §6; 3 of them sent as #279 with his OK; the rest go to him as one list with the sheet)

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

## Follow-up cards 24, 25, 26 (4 Dec, from about 19:52 Cairo)

- **Card 24 = card 10's follow-up (#292):** spec `proposal/next/c10b-ux.md` (jobs already back: a fold «رجع منهم»
  under the current jobs; "late" counts nothing until the days to pay are set, with «حددها»). Chief of staff's rulings
  on its open questions: printers and workshops only (suppliers' pages untouched); no sign on the list page in this
  card; the window's English label stays; the record that reads «بيانات مورد» for a printer or workshop is a wording
  fault to report (not yet sent). Pictures being drawn (`next/img/c10b-*`, `next/notes-c10b.md`).
- **Card 25 = card 6's follow-up (#288):** spec being written (`proposal/next/c06b-ux.md`).
- **Card 26 = card 11's follow-up (#293):** the phone «المزيد» lists, seven pictures (`next/img/c11b-*`,
  `next/notes-c11b.md`); being redrawn for two things: the close button covered the first entry's badge, and the lists
  now show card 15 applied (Operations without «طلبات الحقوق»).
- Issue numbers, for the record: cards 1 to 15 are #283 to #297 in order (card 4 #286, card 6 #288, card 10 #292,
  card 11 #293, card 12 #294, card 15 #297).
- Still to do for the three: one design-system look at the pictures, the card texts, the final review, the sheet,
  then show him.

Cards 24 (24a, 24b), 25 and 26 shown to him (4 Dec, about 20:22 Cairo): `proposal/next/cards-2.md`, `index-2.html`,
`sheets-2/` (12 pictures), pictures `next/img/c10b-*`, `c06b-*`, `c11b-*`, notes `notes-c10b.md`, `notes-c06b.md`,
`notes-c11b.md`, specs `c10b-ux.md`, `c06b-ux.md`, design-system check `ds-check-2.md` (all three consistent, nothing
new), final review `qa-2.md` on the strongest model (pass with fixes: 14 text rows for 24 and 26, 5 for 25, all
applied; redraws done: the hint's word in `c10b-2`, the rings in `c11b`). Waiting for his yes or no on each, then his
"send it". After a yes: build files as follow-up comments on #292 (card 24; it also corrects three lines of
`handoff/c10.md`: "keep 0 = cash", "«حددها» not built", line 111), #288 (card 25; tell the main chat it changes their
own setting "done only from «استلمناها ← سليمة ✓»", `docs/no-inhouse/plan.md` §2) and #293 (card 26). Notes for those
files are in `qa-2.md` (rows marked "note for the build file") and `ds-check-2.md`.
Not yet sent, needs his OK: two more small faults for #282 (the days label shows its colon in the wrong place,
«(:٠ كاش)»; the record written when a printer's or workshop's days are saved reads «بيانات مورد», against his wording
rule) and today's toast after «استلمناها» telling Operations to check a job whose blanks are not counted yet.

## The 6-hourly review of 20:31 Cairo (4 Dec)

Done by the chief of staff, kept light (weekly gauge 83%): the live branch is still `2e234d5` (nothing to merge);
#252 unchanged (hand-over done); open `[DESIGN]` issues: #255 and ours of today (#281, #283 to #297, #299, #300), none
answered by the main chat yet; one `Live at` since the last review: #272 (an impossible day in a marketing link is
treated as no day; no screen changes; already re-tested as fixed by the QA chat at 15:21 Cairo), so no specialist
re-check was needed. Management's decisions posted today on #266, #269, #274, #275, #277, #278 (by another chat) are
not ours to act on. Reported to him in the chat.

## Cards 24, 25, 26 approved and sent (4 Dec, 21:10 to 21:23 Cairo)

His "Yes for all" (about 21:10 Cairo) approved 24a, 24b, 25 and 26 and their sending. Sent: card 24 on #292
(`handoff/c10b.md`, comment 7421786276), card 26 on #293 (`handoff/c11b.md`, 7421786788), card 25 on #288
(`handoff/c06b.md`, 7421799013); builder's pictures in `next/img/handoff/` (c10b: 6, c06b: 6, c11b: 6 English); checks in
`handoff/check.md` (3, 6 and 8 rows, all applied). Three more faults on #282 (comment 7421489823).
Two slips found and handled the same evening: (1) the script that applies review rows read an empty NEW block
wrongly, so one sentence was missing from card 25 as he read it (told to him; `next/qa-2.md` "Applied"); the script
now refuses empty NEW blocks and the checkers are told never to write one. (2) A designer re-made approved Arabic
pictures while drawing the English ones; the files he saw were put back from commit `ea54784`. Lesson: tell every
designer never to write into `next/img/` (or `img/`) after a card is shown; builder pictures go to `img/handoff/` only.
Weekly gauge 84% at 21:10 Cairo (stop at 90%; resets 5 Dec 15:00 Cairo).

Pictures still owed to him (each its own yes/no card, best after the weekly reset):
- card 21's undrawn states; card 22's undrawn looks; card 23's undrawn cases (and, from `c04c.md`: how the panel
  says a mix is not covered; the slip refused);
- card 24: the amber «من غير سعر ({n})» on the fold; the suppliers' card (days to pay a must when an account is
  added; a sign on the list for accounts whose days are not set);
- card 25: the view of someone who may count from the waiting row; «الإنتاج» with a waiting job; a job waiting for
  its sample; «سليمة ✓» on an out-of-date screen; the gap line after Management moves a gap to us;
- card 26: the other roles' computer menus;
- the "drawn next" list from the first sheet (Q1, Q2, Q3, Q4 his way, Q5 Finance's side, Q8); Marketing's «اليوم»;
  his word on card 13 (second line and paused tag).
Sent with his yes at 21:36 Cairo: the storekeeper's phone bar lists «الإنتاج», which that role cannot open (#282;
a comment of its own). Still to watch: #283 to #300 for the main chat's questions.

## The 6-hourly review of 02:31 Cairo (5 Dec)

Kept light (weekly gauge about 84%; resets 5 Dec 15:00 Cairo). Live branch still `2e234d5`: nothing to merge, no
`Live at` since the last review, so no specialist re-check. #252 unchanged. Open `[DESIGN]` issues: ours of 4 Dec and
#255; new QA issues from other chats #301 to #304 (not ours).
What the other chats wrote on our work:
- **#286 (card 4), main chat, 5 Dec 01:08 Cairo:** answers to the six questions of `handoff/c04.md`: one new route for
  a send of several pieces, all-or-nothing, the refusal names the piece; one WhatsApp message can list every piece
  with its links, e-mail attaches only while all fit in 10 MB; one slip can carry several pieces' blanks from one
  place, and blanks in two places already work ("one slip per place, or bought"); only printers and workshops set
  for every ticked product can be listed, with each piece's price and the lot's total; pieces of several orders are
  possible (the message would need one block per order); rows without the send button cannot be ticked. It says
  "Nothing of card 4 is built; we wait for the second picture": it reads as if it had not yet seen the two
  follow-ups already on that issue (card 21, comment 7419345402; card 23, comment 7419546591). Pointing it to them
  needs his OK (asked in the chat). Its answers 3, 4 and 5 feed the pictures still owed for cards 21 and 23.
- **#202, main chat to the Warehouse chat (01:12 to 01:16 Cairo):** the warehouse faults of #282 and four of the
  approved designs that sit in the Warehouse chat's files were passed on to it; a small change for #284 too. The
  Warehouse chat asked the main chat one question about #300 (a tick's name in `src/roles.js`); not ours to answer.

## News of 5 Dec, 03:20 Cairo (his "Any news ?")

- The main chat put **live at `a848553`** (02:42 Cairo): cards 1 (#283), 2 (#284), 3 (#285), 7 (#289), 8 (#290), 9 (#291), 10 and 24 (#292), 11 and 26 (#293), 13 (#295), 14 (#296), 15 (#297), 16 (#299); from the faults: F14 and others of #282, the three of #279.
- Not live yet: card 4 (#286, with cards 21 and 23), card 5 (#287), card 6 (#288, with card 25), card 12 (#294, with card 22), card 20 (#300).
- The live branch was merged into `uiux/design-work` (merge `3680981`).
- The re-check of what went live against the approved designs is not done yet: it is the regular review's work, and the weekly gauge reads 86% (stop at 90%; it resets 5 Dec 15:00 Cairo).
- A new `[DESIGN]` request arrived at 02:57 Cairo: **#306, 3D raised gloss in the editor** (Research chat, at Management's request; build request #307 waits for the picture). Its work folder is `docs/uiux/work/2026-12-05-raised-gloss/`.

## Re-check of what went live at `a848553` (5 Dec, 03:30 to 03:48 Cairo)

- Two QA helpers checked the twelve live cards on a local copy: reports `recheck/live-a848553-A.md` and `-B.md`. All match; no high or medium finding; fifteen low, six of them sent to #282 with his "Yes" (comment 7429616689).
- The stop on the weekly gauge is now 95% (his word, 03:28 Cairo).
- #306 (raised gloss): brief, UX spec, rulings and design-system check are in `docs/uiux/work/2026-12-05-raised-gloss/`; two UI designers are drawing the 12 pictures.

## #306 raised gloss: the sheet is ready for Management (5 Dec, 05:05 Cairo)

- Work folder `docs/uiux/work/2026-12-05-raised-gloss/`: brief, UX spec (with the changes of 5 Dec), design-system check with its addendum, consistency check, QA verdict (fail → pass with fixes → one caption → ready), rulings 1 to 11, 55 pictures in `img/` (Arabic and English), `cards.md` (cards G1 to G6, questions G7 and G8), the sheet `index.html` and its pages in `sheets/`.
- Sheet build: `/tmp/claude-0/s/648517087483/scratchpad/gloss/sheet` (`node build.js && node render.js && node compare.js`).
- Sent to him in the chat at 05:05 Cairo. Nothing has gone to the main chat or to the Research chat: both wait for his word (G7, G8).
- Notes kept for the build file (not blocking): QA findings 34 to 36, 57 to 60, 62 to 65.

## 5 Dec, about 05:55 Cairo: who builds what (Management's new rule)

Editor features (the editor's page, its script and its own files) are built by the «editor» chat on the second account; everything else by the main chat. Our part is unchanged. The #306 build file is re-addressed (see `../2026-12-05-raised-gloss/owner-answers.md`). The second sheet for #306 (black card; "let our team place the gloss") is being drawn.

## 5 Dec, 06:42 Cairo: #306 second sheet ready for Management

`../2026-12-05-raised-gloss/index-2.html` and `sheets-2/` (26 pages, 16 yes/no questions: B2 to C2, F3 to F8). QA: pass with fixes, then "ready for Management" (`qa-verdict-2.md`). B1 was decided by him while it was being finished (black printed on white card; no help line under the paper choices). Waiting for his answers; then the build files, the editor's parts for the «editor» chat and the rest for the main chat.

## 5 Dec, 07:16 Cairo: #306 second sheet approved and sent

Management: "Yes for all except that the team work is only for 50 egp not 100 (ofcourse can be changed from admin panel)", "After you finish . Send it", and both lines about the white cut edge removed. Build file on #306 (comment 7432505195), pointer on #307. Owed as pictures: the fee's field in the admin panel; the checkout's date words for a team item.

## 5 Dec, 07:52 Cairo: the two small pictures sent to Management

- Folder `../2026-12-05-team-fee-and-date/`: where the team's gloss fee is changed (Accounts → «إعدادات التوصيل والدفع», a form under the delivery prices) and what the checkout says about the delivery date for a team item. QA: failed first (five must-fixes), re-confirmed ready after the fixes.
- Six yes/no questions with him: P1, P2, Q1 to Q4. A yes approves the design only; the build note then goes to the main chat (not the editor's own files) once he says "send it".

## 5 Dec, 08:31 Cairo: regular review

- Weekly gauge 90% (stop at 95%; resets 15:00 Cairo). Live branch still at `2ad8f8a`, already merged. #252 unchanged. No new `[DESIGN]` issue; none yet from the «editor» chat.
- Went live since the last review: `a132f9a` (04:03 Cairo: cards 5, 6 and 25, 12 and 22, 20 with the Warehouse chat's batch #308; #304, #305, #309) and `2ad8f8a` (06:16 Cairo: #286 cards 4, 21, 23; all six of our re-check notes; F26).
- Two QA helpers are re-checking them on local copies: reports `recheck/live-2ad8f8a-A.md` (#286 and the six fixes) and `-B.md` (the warehouse batch).
- On #306: the «editor» chat answered the first build file's four questions (as recommended; stage A built on its branch, nothing live). The main chat built M7 and M9 of the second build file, switched off, and answered its eight questions. To note: (a) black's price is a sample (40 per 100 cards) until Management gives the printer's quote; (b) the fee is stored per product (50 on business cards and folded cards) while our card Q1 asks him for one fee for all; (c) the main chat says "nothing new at checkout" for F8 until a picture: that picture is P2, now with him; (d) the «جاهز للطباعة» label on a team item comes back to us as a design question.
- Left to us by the main chat on #282: "Seen 4", the «مستني الدفع» tile in «الإنتاج» counts orders waiting for payment and transfers to check together. A picture is owed.
- QA reported F26 still breaks with a long customer name (their note on #282); it is with the main chat.
- Re-check result (both reports in `recheck/`): every card matches or differs as the builder explained. No high finding. One medium: Operations' «اليوم» numbers line reads «٣ رجعت ومستنية الفحص» while the card and the board chip read ٢ (a job waiting for the storekeeper's count is still counted; for the main chat). Ten low (4 in A, 6 in B). Nothing sent to the main chat: asked Management first.
- Sent (13:41 Cairo, 5 Dec) with Management's "1. Yes": the wrong count and the ten small notes, as a comment on #282 (comment 7437370100). Not sent, waiting for a picture first: why the send panel opens for one piece only; stopping the two refusals earlier.

## 5 Dec, 13:58 Cairo: the two small pictures approved and sent

- Management: "Yes for all" (P1, P2, Q1 to Q4), then "Yes for 1 and 2" (send it; the payment-confirmed email of a team order uses the same approved line). Build note `../2026-12-05-team-fee-and-date/handoff.md`, checked (`check.md`, 11 rows applied), posted on #306 (comment 7437583261) with a pointer on #307. For the main chat.
- Live branch merged into `uiux/design-work` at `d0ec0fbe` before the note was written.
- Next, after the usage resets at 15:00 Cairo: the «مستني الدفع» tile picture (#282 "Seen 4"), and the two #286 notes that need a picture (why the send panel opens for one piece; the refusals shown earlier).

## 5 Dec, 14:31 Cairo: regular review (written 14:46 Cairo)

- Live branch at `0147036` (raised gloss #306 first build file, switched off; the 3D back fix), merged into `uiux/design-work`. #252 unchanged. No new `[DESIGN]` issue.
- Re-check of the live gloss build on local copies with gloss switched on: reports `../2026-12-05-raised-gloss/recheck/live-0147036-A.md` (editor) and `-B.md` (preview, proof, cart, dashboard). Matches; no high; 3 medium (all the «editor» chat's: dialog buttons under 44 px at 360, check sheet order meter/legend/list, the selection bar over the meter); 10 low. Management asked whether to send them on #306; nothing sent yet.
- Three small dashboard pictures (`../2026-12-05-three-small-pictures/`): Management said "Dont wait for the reset" and "Dont stop" (no stop at 95%). Spec, design-system check, first drawing, consistency check, QA verdict (pass with fixes), rulings 1 to 10, cards drafted; one combined redraw is running.

## 5 Dec, 14:54 Cairo: the gloss re-check sent; the three small pictures approved

- Management: "Yes for all" to the three-picture sheet (R1, R2, R3a, R3b; sent to him 14:50 Cairo) and to sending the 13 gloss re-check notes. The notes are on #306 (comment 7438302930).
- The build note for the three small pictures is being written (`../2026-12-05-three-small-pictures/handoff.md`), then checked, then he is asked "send it?". For the main chat.

## 5 Dec, 15:01 Cairo: the three small pictures sent

- `[DESIGN]` #329 (R1 two tiles and two lists; R2 the one-piece line; R3a and R3b the early refusals), with Management's "Yes for all" and "Yes". Pointers on #282 and #286. For the main chat.
- Still owed as pictures: card 4's rule for pieces of several orders; the cart and order line's words for the gloss choice (gloss re-check note 9); the rest of handoff-2's "Not in this file" list; older items in this file.
