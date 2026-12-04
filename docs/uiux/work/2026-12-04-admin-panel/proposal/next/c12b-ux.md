# Card 12, second picture: «اطلب تصحيح» (the storekeeper asks Management to correct an older receipt note) (UX spec)

Task 2026-12-04-admin-panel · follow-up to card 12 (approved 4 Dec, issue #294: the same-day cancel is being built;
«اطلب تصحيح» waits for this picture). Reads with `../handoff/c12.md` (what is approved, what is not), `../handoff/c02.md`
(«الموافقات» with the four chips) and `../notes-3.md` C12 (how the approved pictures were made: hassan's data copy,
IN-0004 and IN-0005).

**Users:** the storekeeper (حسن, role «المخزن», permission `wh.receive`), on a phone in «المخزن» › «استلام» ›
«آخر أذونات الاستلام». He typed a receipt note wrong on an earlier day (IN-0004, 27 Nov: «زمزمية مياه سادة · أبيض
750 مل ×١٢» from «مورد المجات والزجاج (تجريبي)», 12 waiting for a bill), so «الغي الإذن» is greyed «ده من يوم تاني».
Goal: tell Management what is wrong and the right number, in under a minute, and see on the note what happens to it.
**Management**, on a phone in «الموافقات», decides it with one tap, knowing exactly what a yes will do to the stock.

## (a) The question the owner answers

**Arabic (for the card):** لما أمين المخزن يلاقي غلط في إذن استلام من يوم تاني: يكتب **العدد الصح** لكل سطر
و**إيه الغلط**، والطلب يجيلك في «الموافقات» مع طلبات الفريق، ولو **وافقت** الإذن القديم يتلغى ويتسجل مكانه إذن جديد
بالعدد الصح، ولو **رفضت** يفضل زي ما هو؟

**English:** When the storekeeper finds a mistake in a receipt note from an earlier day, he writes **the right number**
for each line and **what went wrong**; the request comes to you in “Approvals” with the team's requests; **your yes**
cancels the old note and records a new one with the right numbers in its place, and **your no** leaves it as it is?

**We recommend: yes.** It uses what already exists: the team's request queue (send, wait, withdraw, approve or reject
with a note, the menu badge) and the same undo the same-day cancel is being built with (#294); the only new thing is
one request type. The other two ways were weighed and are worse (section e, point 1): a count difference books a
supplier's miscount to our «هالك وفروق جرد» and leaves the note and the bill matching wrong; a new card in the warehouse
block needs a new status, a new decide route and a new card, for the same result.

## (b) Screens and states

Screens:
- **S1** «المخزن» › «استلام» › «آخر أذونات الاستلام», the storekeeper's receipt row (the card's after-3, extended).
- **S2** The correction form (a dialog of today's `askForm` kind, `public/js/admin.js:2837`).
- **S3** «الموافقات», Management's card for the request.

Words are in the table b.4; screens name them by key. NEW = new key; reused = existing key, unchanged.

### b.1 S1, the storekeeper's receipt row: every state

The row's top part (number, «إيه», «مين», «إمتى», «الكمية», 🖨️ 🏷️) is today's and unchanged. Below the 1 px rule,
the actions part shows, from the top:

| # | State | What the actions part shows, in order |
|---|---|---|
| 1 | Own, today, not matched, nothing used (approved, after-1) | «الغي الإذن» (`wh.note.cancel`). No «اطلب تصحيح»: today's mistake is cancelled, not corrected. Unchanged. |
| 2 | Own, an earlier day, not matched, nothing used, no request open (approved, after-3) | «الغي الإذن» greyed; reason «ده من يوم تاني» (`wh.note.oldDay`); «اطلب تصحيح» (`wh.note.fix`), plain `.btn`. Unchanged from after-3. **Drawn as c12b-1's starting point.** |
| 3 | «اطلب تصحيح» pressed | S2 opens (b.2). The row underneath does not change. |
| 4 | Request sent (**drawn, c12b-2**) | Toast «اتبعت للإدارة للموافقة: {summary}» (`ap.sent`, reused; the page's usual 202 answer). In the row: «الغي الإذن» greyed + «ده من يوم تاني» (as 2); then the amber tag «التصحيح مستني الإدارة» (`wh.note.fixWaiting`, `.whm .tg.amber`) in place of «اطلب تصحيح»; then a plain `.btn` «اسحب الطلب» (`apv.withdraw`). The row's own tag «١٢ مستني فاتورة» stays where it is. |
| 5 | «اسحب الطلب» pressed | `POD.ask`: «تسحب الطلب ده؟» (`apv.withdrawAsk`), text «{summary}». التعديل مش هيتعمل، والإدارة مش هتشوفه.» (`apv.withdrawText`), yes «اسحب الطلب» (`apv.withdrawOk`, drawn as today's withdraw question draws it), no «لا، سيبه» (`apv.keep`); focus on «لا، سيبه». Yes: toast «الطلب اتسحب.» (`apv.done.cancelled`); the row is back to state 2. |
| 6 | Withdraw refused: Management decided meanwhile | Inside the open question: «اتاخد فيه قرار خلاص من {name}: القايمة اتحدّثت.» (`approvalDecidedBy`, reused); closing it shows the row in state 7, 8 or 9. |
| 7 | Management said yes, with right numbers (not drawn) | Old row IN-0004: tag «اتلغى» (`wh.tr.st.cancelled`, neutral, replaces «١٢ مستني فاتورة»); line «اتصحح بموافقة {who} {when}: مكانه {new}.» (`wh.note.fixedRule`), 13.5 px `--ink-2`. No buttons except 🖨️ (the labels button goes: its pieces are not on the shelf). New row IN-0006 above it (newest first), recorded in حسن's name with the right numbers, its own tags as any receipt (e.g. «١٠ مستني فاتورة»), and the line «بدل {old}» (`wh.note.replaces`). IN-0006 is from an earlier day, so it is in state 2 itself. |
| 8 | Management said yes, every number 0 (not drawn) | Old row: tag «اتلغى»; line «اتلغى بموافقة {who} {when}.» (`wh.note.fixedNone`). No new row. |
| 9 | Management said no (not drawn) | The row as in state 2 (the note is unchanged), with two lines above «اطلب تصحيح»: «رفض التصحيح {who} {when}.» (`wh.note.fixNo`) and, if Management wrote one, «رد الإدارة: {note}» (`apv.reply`). «اطلب تصحيح» is offered again (a new request replaces these lines). |
| 10 | Management said yes, but it could not be applied (e.g. pieces were issued meanwhile) (not drawn) | The row as it is now (state 11 if pieces were used); line «اتوافق عليه بس ما عرفناش ننفذه: {error}» (`apv.done.failed`), the error being the server's refusal (e.g. `whReceiptUsed`). The request stays open for Management, as any failed request does today. |
| 11 | Pieces of this note already issued, moved or labelled into a job (not drawn) | «الغي الإذن» greyed; reason «قطع منه اتصرفت أو اتنقلت: لو العدد غلط، اجرده من «جرد».» (`wh.note.used`). No «اطلب تصحيح» (its yes would have to undo the issue): a count is the way, and its difference goes to Management as today. Same for a today's note. |
| 12 | Finance matched it to the bill (described on the card, not drawn) | «الغي الإذن» greyed; reason «الحسابات طابقته مع الفاتورة» (`wh.note.matched`); under it «لو فيه غلط فيه، كلّم الحسابات.» (`wh.note.matchedHint`). No «اطلب تصحيح» (a yes would have to undo the match and the bill's prices; the difference belongs to Finance's matching, «ناقص / زيادة», `wh.in.mShort`). See question Q2. Precedence of reasons: matched, then used, then «ده من يوم تاني». |
| 13 | Cancelled the same day (the line after a cancel; described as "the confirmation", not drawn) | Toast «اتلغى {no}.» (`wh.note.cancelled`, from #294). The row stays: tag «اتلغى» (`wh.tr.st.cancelled`); line «لغاه {who} {when}: الكميات رجعت زي ما كانت.» (`wh.note.cancelledRule`); only 🖨️ stays. Same look as a cancelled count (`wh.cnt.cancelledRule`), as c12.md point 5 recommends. |
| 14 | Same-day cancel refused because pieces were used (press time; the list did not know yet) | Inside the open question (`POD.ask` errors, as #294): «فيه قطع من الإذن ده اتصرفت أو اتنقلت بعد الاستلام، فمينفعش يتلغى. لو العدد غلط، اجرده من «جرد».» (`whReceiptUsed`). Nothing changed; «لا، سيبه» closes; the row then shows state 11. |
| 15 | Someone else's note | No «الغي الإذن», no «اطلب تصحيح» (as c12.md point 3). |
| 16 | No `wh.receive` | No actions part (as c12.md). |
| 17 | Blind receiving (no `wh.qty`) | The same states; quantities are not named in any line (S2 asks for counts without showing what was recorded). |
| 18 | Loading / empty / offline list | As today: the list's own loading, «لسه مفيش أذونات استلام.» (`wh.in.lNone`), the page's «مفيش اتصال» (`net.title`, `net.text`, «جرّب تاني» `net.retry`). |
| 19 | Biggest case: a long list, several notes waiting | Each row carries its own state; the list keeps «الكل ({n})» / «أقل» as today. At most one open request per note (server, `whReceiptFixWaiting`); one person's open requests are capped at 50 by today's queue (`tooManyMine`). |

### b.2 S2, the correction form (**drawn, c12b-1**)

A dialog of today's `askForm` kind (title, a muted note, fields, the error line, the filled button and the plain
close button). From the top:

1. Title «تصحيح {no}» (`wh.fix.title`): «تصحيح IN-0004».
2. Muted note, one sentence: «{party}، {day}. الإدارة بتوافق الأول: لحد كده الإذن زي ما هو.» (`wh.fix.note`):
   «مورد المجات والزجاج (تجريبي)، ٢٧ نوفمبر. الإدارة بتوافق الأول: لحد كده الإذن زي ما هو.»
3. One number box per line of the note, in the note's order, prefilled with what was recorded; label
   «{name}: اتسجل {n}، والصح كام؟» (`wh.fix.line`): «زمزمية مياه سادة · أبيض 750 مل: اتسجل ١٢، والصح كام؟».
   Digits box, `inputmode="numeric"`, `dir="ltr"`. The focus starts here (askForm puts it on the first field).
   In the picture he has typed 10. Blind receiving: label «{name}: عدّيت كام فعلًا؟» (`wh.fix.lineBlind`), empty box.
4. One text box «إيه الغلط؟» (`wh.fix.why`), textarea, 300 characters. In the picture: «عدّيت كرتونة مرتين، ووصل ١٠
   بس». (askForm has no placeholder; the example lives only in the picture.)
5. One hint line under it (muted): «لو صنف أو لون في الإذن ماوصلش خالص أو مش بتاعنا، خلّي عدده صفر، وبعد ما الإدارة
   توافق سجّل اللي وصل فعلًا في إذن جديد.» (`wh.fix.zeroHint`). This is how a wrong item, colour or size is corrected,
   with no new field.
6. The error line (empty until a check fails).
7. Buttons: «ابعت للإدارة» (`wh.fix.send`, `.btn-primary`) and the dialog's own close button as today.

States of S2:

| State | What it shows |
|---|---|
| Open | As above, numbers prefilled. |
| Nothing changed | Error line «دي نفس الأرقام اللي اتسجلت: غيّر العدد الغلط.» (`wh.fix.same`). |
| A number not a whole number 0 or more (or not whole for an item counted in pieces) | «اكتب كل عدد بالأرقام: صفر أو أكتر.» (`wh.fix.badQty`). |
| «إيه الغلط؟» empty | «اكتب إيه الغلط.» (`wh.fix.needWhy`), the form of today's «اكتب سبب الهالك.». |
| Sending | The filled button greyed until the answer, as the page's other saves. |
| Sent | The dialog closes; S1 state 4. |
| The same request sent twice | Toast «مستني الإدارة بالفعل: {summary}» (`ap.already`, reused). |
| Refused: another request open for this note | «فيه تصحيح للإذن ده مستني الإدارة: اسحبه الأول لو عايز تغيّره.» (`whReceiptFixWaiting`). |
| Refused: pieces used meanwhile | `whReceiptUsed` (as S1 row 14). |
| Refused: Finance matched it meanwhile | «الحسابات طابقت الإذن ده مع الفاتورة، فمينفعش يتلغى ولا يتصحح من هنا.» (`whReceiptMatched`). |
| Refused: it was cancelled meanwhile | «الإذن ده اتلغى خلاص.» (`whReceiptCancelled`). |
| Refused: not his note | «الإذن ده مش باسمك: اللي استلمه هو اللي يطلب تصحيحه.» (`whReceiptNotYours`). |
| Refused: too many open requests / no permission | `tooManyMine`, `noPermission` (reused). |
| Offline | The page's usual failed-save line; the row stays in state 2. Recommend (e, point 7) the form keeps what he typed so pressing again resends it. |
| Biggest case: a note with many lines (the server allows 300) | One box per line in the note's order; the dialog scrolls; «إيه الغلط؟», the hint and the buttons come after the last line. Management sees only the lines that changed (S3). |

### b.3 S3, Management's card in «الموافقات» (**drawn, c12b-3**)

**Where:** under the chip «طلبات الفريق» (and «الكل»), with the team's requests, oldest first, as card 2 placed them.
It is a team request in the existing queue, so it counts in «الكل» and «طلبات الفريق», in the menu badge and in the
«اليوم» card «موافقات مستنياك» with no new counting. (Q1: or under «المخزن».)

**The card** is today's team request card (`.apv-card`, `public/js/admin-approvals.js:184`), unchanged inside, with
card 2's rule (no «مستني» tag). From the top:

1. Head: «حسن» · «المخزن» (`role.warehouse`) · «اتبعت {when}» (`apv.sentAt`).
2. The summary: «تصحيح إذن استلام: IN-0004، مورد المجات والزجاج (تجريبي)، ٢٧ نوفمبر» (route label
   `wh.fix.label` + `wh.fix.about`).
3. The changes list (today's `apv-dl` rows, `admin-approvals.js:128-141`), one row per changed line with the old and the
   right number in today's «{from} ← {to}» (`apv.fromTo`): «زمزمية مياه سادة · أبيض 750 مل: ١٢ ← ١٠»; then one row
   «الغلط: عدّيت كرتونة مرتين، ووصل ١٠ بس» (`wh.fix.whyRow`).
4. One note line, as today's transfer note (`apv-pay`, `.na-note`): what a yes does, in words:
   «لو وافقت: IN-0004 هيتلغى، ويتسجل مكانه إذن جديد باسم حسن بالعدد الصح.» (`wh.fix.yesMeans`); if every number is 0:
   «لو وافقت: IN-0004 هيتلغى، ومفيش إذن جديد.» (`wh.fix.yesMeansNone`). The storekeeper's own view of his request
   (his «الموافقات») shows the same card without this line, as the transfer note does.
5. Today's decision row: the note box «ملاحظة لـحسن (لو حابب)» (`apv.notePh`), «وافق» (`apv.approve`, `.btn-primary`)
   and «ارفض» (`apv.reject`, plain `.btn`): the approved filled + outlined decision pair of this card (#67, DS rule 2).

States of S3:

| State | What it shows |
|---|---|
| Waiting | As above. |
| «وافق» pressed (no question, as today) | Toast «تمام: التعديل اتنفذ وظاهر دلوقتي.» (`apv.done.approved`); the card moves to «اللي اتقرر ▾» with «اتوافق عليه من {name}، {when}» (`apv.decidedBy`). The storekeeper's row: S1 state 7 or 8. |
| «ارفض» pressed | Today's question: «ترفض الطلب ده؟» (`apv.rejectAsk`), «{summary}» من {name}. …» (`apv.rejectText` / `apv.rejectTextNote`), «ارفض الطلب» / «لا، سيبه». Then «اترفض، ومفيش حاجة اتغيرت.» (`apv.done.rejected`); the storekeeper's row: state 9. (Q4 on «في الموقع».) |
| Approved but not applied | Red tag «اتوافق عليه وما اتنفذش» (`apv.st.failed`) and «السبب: {error}» (`apv.why`), e.g. `whReceiptUsed`; stays with the waiting ones, as today. |
| Withdrawn meanwhile / decided by someone else | `approvalWithdrawn`, `approvalDecidedBy` (reused); the list refreshes. |
| The storekeeper switched off or lost `wh.receive` | Today's «approved, not applied» with `approvalPersonGone`. |
| No `approvals` permission | The page shows only the person's own requests, as today (`apv.leadMine`). |
| Loading, empty, offline, many requests | As today's «الموافقات» (card 2). |

### b.4 Words

Reused keys are used as they are; their file may need loading on «المخزن» (e, point 6).

| key | English | Arabic | |
|---|---|---|---|
| `wh.note.fix` | Ask for a correction | اطلب تصحيح | approved on card 12, key from c12.md |
| `wh.note.fixWaiting` | The correction waits for Management | التصحيح مستني الإدارة | approved on card 12, key from c12.md |
| `wh.note.oldDay` | This is from another day | ده من يوم تاني | from #294 |
| `wh.note.matched` | Finance matched it to the bill | الحسابات طابقته مع الفاتورة | from #294 |
| `wh.note.cancelled` | {no} cancelled. | اتلغى {no}. | from #294 |
| `wh.note.matchedHint` | If something on it is wrong, tell Finance. | لو فيه غلط فيه، كلّم الحسابات. | NEW |
| `wh.note.used` | Some of it was issued or moved: if the count is wrong, count it again in “Counts”. | قطع منه اتصرفت أو اتنقلت: لو العدد غلط، اجرده من «جرد». | NEW |
| `wh.note.cancelledRule` | Cancelled by {who} {when}: the quantities went back to what they were. | لغاه {who} {when}: الكميات رجعت زي ما كانت. | NEW (the form of `wh.cnt.cancelledRule`) |
| `wh.note.fixedRule` | Corrected with {who}'s approval {when}: replaced by {new}. | اتصحح بموافقة {who} {when}: مكانه {new}. | NEW |
| `wh.note.fixedNone` | Cancelled with {who}'s approval {when}. | اتلغى بموافقة {who} {when}. | NEW |
| `wh.note.replaces` | Replaces {old} | بدل {old} | NEW |
| `wh.note.fixNo` | {who} refused the correction {when}. | رفض التصحيح {who} {when}. | NEW |
| `wh.fix.title` | Correct {no} | تصحيح {no} | NEW |
| `wh.fix.note` | {party}, {day}. Management approves first: until then the note stays as it is. | {party}، {day}. الإدارة بتوافق الأول: لحد كده الإذن زي ما هو. | NEW |
| `wh.fix.line` | {name}: {n} recorded. The right number? | {name}: اتسجل {n}، والصح كام؟ | NEW |
| `wh.fix.lineBlind` | {name}: how many did you actually count? | {name}: عدّيت كام فعلًا؟ | NEW |
| `wh.fix.why` | What went wrong? | إيه الغلط؟ | NEW |
| `wh.fix.zeroHint` | If an item or colour on the note never arrived or isn't ours, make it 0, and once Management approves, record what really arrived in a new note. | لو صنف أو لون في الإذن ماوصلش خالص أو مش بتاعنا، خلّي عدده صفر، وبعد ما الإدارة توافق سجّل اللي وصل فعلًا في إذن جديد. | NEW |
| `wh.fix.send` | Send to Management | ابعت للإدارة | NEW key, the words of `fin.send` / `pm.send` |
| `wh.fix.same` | These are the numbers already recorded: change the wrong one. | دي نفس الأرقام اللي اتسجلت: غيّر العدد الغلط. | NEW |
| `wh.fix.badQty` | Write each number in figures: 0 or more. | اكتب كل عدد بالأرقام: صفر أو أكتر. | NEW |
| `wh.fix.needWhy` | Write what went wrong. | اكتب إيه الغلط. | NEW |
| `wh.fix.label` (route label, `src/roles.js`) | Correction of a receipt note | تصحيح إذن استلام | NEW |
| `wh.fix.about` (server) | {no}, {party}, {day} | {no}، {party}، {day} | NEW |
| `wh.fix.whyRow` (server, a changes row) | What went wrong: {why} | الغلط: {why} | NEW |
| `wh.fix.yesMeans` | If you approve: {no} is cancelled, and a new note with the right numbers is recorded in its place in {name}'s name. | لو وافقت: {no} هيتلغى، ويتسجل مكانه إذن جديد باسم {name} بالعدد الصح. | NEW |
| `wh.fix.yesMeansNone` | If you approve: {no} is cancelled, with no new note. | لو وافقت: {no} هيتلغى، ومفيش إذن جديد. | NEW |
| `whReceiptUsed` (src/i18n.js) | Some pieces of this note were issued or moved after it was received, so it can't be cancelled. If the count is wrong, count it again in “Counts”. | فيه قطع من الإذن ده اتصرفت أو اتنقلت بعد الاستلام، فمينفعش يتلغى. لو العدد غلط، اجرده من «جرد». | NEW (form of `whHandoverBack`) |
| `whReceiptMatched` (src/i18n.js) | Finance matched this note to the bill, so it can't be cancelled or corrected from here. | الحسابات طابقت الإذن ده مع الفاتورة، فمينفعش يتلغى ولا يتصحح من هنا. | NEW |
| `whReceiptCancelled` (src/i18n.js) | This note is already cancelled. | الإذن ده اتلغى خلاص. | NEW |
| `whReceiptNotYours` (src/i18n.js) | This note isn't in your name: the person who received it asks for its correction. | الإذن ده مش باسمك: اللي استلمه هو اللي يطلب تصحيحه. | NEW |
| `whReceiptFixWaiting` (src/i18n.js) | A correction of this note is already waiting for Management: withdraw it first to change it. | فيه تصحيح للإذن ده مستني الإدارة: اسحبه الأول لو عايز تغيّره. | NEW |
| `wh.tr.st.cancelled` | Cancelled | اتلغى | reused |
| `ap.sent` / `ap.already` | Sent to Management for approval: {summary} / Already waiting for Management: {summary} | اتبعت للإدارة للموافقة: {summary} / مستني الإدارة بالفعل: {summary} | reused |
| `apv.withdraw`, `apv.withdrawAsk`, `apv.withdrawText`, `apv.withdrawOk`, `apv.keep`, `apv.done.cancelled` | Withdraw · Withdraw this request? · “{summary}”. The change will not be made, and Management will not see it. · Withdraw the request · No, leave it · The request is withdrawn. | اسحب الطلب · تسحب الطلب ده؟ · «{summary}». التعديل مش هيتعمل، والإدارة مش هتشوفه. · اسحب الطلب · لا، سيبه · الطلب اتسحب. | reused |
| `apv.sentAt`, `apv.fromTo`, `apv.notePh`, `apv.approve`, `apv.reject`, `apv.reply`, `apv.decidedBy`, `apv.done.*`, `apv.rejectAsk`, `apv.rejectText`, `apv.st.failed`, `apv.why` | (as in `i18n-admin-approvals.js`) | | reused |
| `approvalDecidedBy`, `approvalWithdrawn`, `approvalPersonGone`, `tooManyMine`, `noPermission` | (as in `src/i18n.js`) | | reused |

No counted text is new (no `{n}` with a noun), so no four forms are needed. «زمزمية مياه سادة» is a blank («خامة
سادة»); the words say «صنف» for any stock item and never a plain «خامات». A printer or workshop is not involved: a
receipt is always from a supplier («مورد», right here per the file's own header).

## (c) What the UI designer draws (at most three, 360, Arabic, hassan's data copy of the approved pictures)

1. **`c12b-1.webp`: the form.** hassan, «المخزن» › «استلام», scrolled to IN-0004 (as `c12-after-3`), «اطلب تصحيح»
   pressed: the dialog «تصحيح IN-0004» with the muted note, the line «زمزمية مياه سادة · أبيض 750 مل: اتسجل ١٢،
   والصح كام؟» showing **10** typed, «إيه الغلط؟» filled «عدّيت كرتونة مرتين، ووصل ١٠ بس», the zero hint, «ابعت
   للإدارة» and the close button. Ring on the dialog.
2. **`c12b-2.webp`: the note while it waits.** The same row after sending: greyed «الغي الإذن», «ده من يوم تاني», the
   amber «التصحيح مستني الإدارة», «اسحب الطلب». The toast «اتبعت للإدارة للموافقة: تصحيح إذن استلام: IN-0004، …» may
   show at the bottom if it fits the crop. Ring on the row.
3. **`c12b-3.webp`: Management's card.** Management on the same copy, «الموافقات», chip «طلبات الفريق» pressed (its
   count as the copy gives it, one more than before), scrolled to حسن's card: head, summary, «١٢ ← ١٠» row, «الغلط»
   row, the «لو وافقت: …» line, the note box, «وافق» and «ارفض». Ring on the card.

Not drawn (in words on the card's small print): the row after a yes (IN-0004 «اتلغى» + IN-0006 «بدل IN-0004»), after a
no, the matched note, the used note, the line after a same-day cancel, the refusals.

## (d) What this changes of what he approved

**Nothing.** «اطلب تصحيح» and «التصحيح مستني الإدارة» are his approved words, in the place after-3 drew them. Card 2:
one more kind of request in «طلبات الفريق», drawn with that group's own card; no chip, order or tag changes. The
team request card (#67) is unchanged inside except the one «لو وافقت» line, the same part the transfer request already
has. Two points narrow our own spec, not his words, and go in the small print: a note Finance matched offers no
«اطلب تصحيح» (Q2; `ux.md` C12 had offered it), and a note whose pieces were used offers neither (it points to «جرد»).

## (e) Depends on the main chat

1. **The choice made, and why it is the least machinery.** Weighed against today's code:
   - *Count difference* (`POST /warehouse/counts/:id/decide`): books the gap to «هالك وفروق جرد» as our loss and leaves
     IN-0004 saying 12, so Finance's match to the bill is wrong. Kept only for pieces already used (state 11).
   - *A warehouse decision card* like waste (`POST /warehouse/waste/:id/decide`, `admin-warehouse-decide.js`): a new
     status on the note, a new decide route, a new card, a new count in `whN`.
   - **Chosen: one route with `approve: true`** in `src/roles.js` (e.g. `POST /api/admin/warehouse/receipts/:id/fix`,
     perm `wh.receive`, label `wh.fix.label`). Today's `holdForApproval` (`src/app.js:8841`) queues it, the approvals
     page shows, approves, rejects and withdraws it (`src/app.js:8937-9074`), the badge counts it (`:7326`). On
     replay it runs #294's undo of `applyReceipt` (`src/wh-receive.js:93-119`) and, if any number is above 0, one
     `applyReceipt` with the same supplier and bill and the right numbers, in one change; the new note carries
     `replaces`, the old one `replacedBy` and the approver.
2. **`APPROVAL_CHECKS` for the route** (`src/app.js:8590`): always hold (never applied at once, even for Management's
   own notes? Q3); refuse with the new keys when the note is not his, cancelled, matched, used, or already has an open
   fix; send `about` and the `changes` rows (only the lines that changed, then the «الغلط» row).
3. **The «لو وافقت» line** on the card needs a few lines in `admin-approvals.js`, as `payNoteHtml` does for transfers
   (`:142-150`).
4. **The receipt list** (`GET /warehouse/receipts`) must send per note: cancelled (who, when), `replaces` /
   `replacedBy`, matched (any lot `l.matched`), used (any piece moved on), the open fix request's id, and the latest
   decided one (status, who, when, Management's note), so S1 can show states 4 to 13 without a second call.
5. **The new note's date:** recommend the old note's date (the goods arrived then), unless that month is locked in the
   books, then today. For Finance to confirm.
6. **`askForm` on «المخزن»:** it lives in `public/js/admin.js:2837`; the warehouse page needs it (or the same dialog).
   The `apv.*` and `ap.*` keys come from `i18n-admin-approvals.js` and `i18n-admin-roles.js`: load them on «المخزن» or
   copy them under `wh.note.*` with the same words (as c12.md did for `apv.keep`).
7. **Offline:** keep the typed numbers and reason if sending fails (askForm closes before the call today).
8. **Finance:** the cancelled IN-0004 drops out of «مستني فاتورة» and any matching list (as c12.md point 6); IN-0006
   comes in like any receipt.
9. **Tests:** a request on today's note, someone else's, a matched one, a used one, a second open one: refused; yes
   with 10 leaves exactly 10 on the shelf and on the way as before; yes with all 0 leaves nothing; no changes nothing;
   withdraw leaves nothing; the English card reads “12 → 10”.

## (f) Not designed here

- The same correction for an issue note («صرف») and a supplies or packaging note: the rule is approved, each comes with
  its own picture. Return notes: never (card 12).
- Changing the supplier, the bill, or swapping an item, colour or size inside a correction (done as 0 + a new note).
- Photos on the request; Management correcting someone else's note or a matched note; how Finance sees the
  replacement in its matching; the storekeeper's «اليوم» card or a notification when Management decides (today: the
  row and his own «الموافقات»).
- The computer and English pictures (handoff stage, after his yes).

## Open questions (with our recommendation)

- **Q1. Which chip.** Recommend «طلبات الفريق»: it is a person's request, withdrawable, in the team's queue, and card 2
  files chips by kind of card. Alternative: also count it under «المخزن» (a filter rule by action). Chief of staff.
- **Q2. A note Finance matched.** Recommend no «اطلب تصحيح», with «لو فيه غلط فيه، كلّم الحسابات.»; Finance's
  matching already decides short and over pieces. Small print on the card; the owner may ask for the correction there too.
- **Q3. Management's own receipt note from an earlier day.** Recommend the same request (it applies at once for
  Management, as every `approve: true` route does today, `src/app.js:7399`). Nothing to draw.
- **Q4. «مفيش حاجة هتتغير في الموقع»** in today's reject question (`apv.rejectText`) reads oddly for a stock note.
  Recommend leaving it (the card stays unchanged inside, card 2) and listing it as a small wording fault.
- **Q5. "The approved outlined pair".** The brief asks for it; on this card the approved pair is today's team pair,
  «وافق» filled + «ارفض» outlined (#67, DS rule 2). The both-outlined pair (picture ni-w4a, 3 Dec) is the warehouse
  gap card's, and using it here would give this one team card a different look from its neighbours. Recommend the
  team pair; chief of staff to confirm.

## What I checked in the code

- Receipt rows: `public/js/admin-warehouse-in.js:530-541` (`latestCard`, tag `{n} مستني فاتورة`, 🖨️ 🏷️).
- Receipt apply and match: `src/wh-receive.js:50-119` (`applyReceipt`, lots, on the way), `:120-145` (`matchNote`, `l.matched`).
- Warehouse routes and who may call them: `src/roles.js:363-366` (receipts, match), `:354`, `:388`, `:402` (the cancels
  that exist), `:404-406` (waste, decide), `:136-139` (approvals, withdraw is `perm: null`).
- The queue: `src/app.js:7399` (`approve: true` holds for anyone but Management), `:8841-8890` (`holdForApproval`:
  same-request answer, 50 cap, summary = label + about), `:8590` (`APPROVAL_CHECKS`), `:8950-9074` (approve replays as
  the person, failed, reject, withdraw), `:7326` (badge).
- The card: `public/js/admin-approvals.js:128-184` (changes rows, transfer note line, decided line, «وافق» primary +
  «ارفض» plain, withdraw for the asker).
- How «المخزن» asks for a reason: `public/js/admin-warehouse-count.js:354-361` and `i18n-admin-warehouse-count.js:128-153`
  (waste: lines, «سبب الهالك», ✋ «بيروح للإدارة توافق عليه الأول», «اكتب سبب الهالك.», «سبب الإدارة:»).
- The dialog: `public/js/admin.js:2837-2865` (`askForm`: title, note, fields, check, focus on the first field).
- Words: `i18n-admin-warehouse-in.js`, `i18n-admin-warehouse-count.js:66-73`, `:156-237`, `i18n-admin-warehouse-ws.js:64-69`,
  `i18n-admin-warehouse-tr.js:82`, `i18n-admin-approvals.js`, `i18n-admin-roles.js:65-66`, `src/i18n.js:106-109`, `:406`,
  `:413`, `:448-451`; `wh.note.*` and `wh.fix.*` hold no keys today beyond those named in c12.md.
- The approved picture `img/c12-after-3.webp` (IN-0004: «مورد المجات والزجاج (تجريبي)، زمزمية مياه سادة · أبيض 750 مل
  ×١٢»، حسن، ٢٧ نوفمبر، «١٢ مستني فاتورة»).
- Not run: the dashboard (not needed, per the brief).
