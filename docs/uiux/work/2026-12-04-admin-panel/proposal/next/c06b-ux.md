# Card 25 (follow-up to card 6): a parcel with our blanks is counted by the storekeeper before Operations' check (UX spec)

Task 2026-12-04-admin-panel · UX designer, 4 Dec 2026, night · follow-up to card 6 (approved 4 Dec, issue #288, part C
"not yet designed"). Reads with `../handoff/c06.md` (what is approved) and `../cards.md` card 6. No code; nothing here
is approved until Management says yes to card 25.

## 0. Where this comes from (read before anything else)

- **His Q6, word for word** (`process/stock-money.html`, picture `process-16.png`; answered 4 Dec ~15:00, "q5, q6, q8,
  yes", `owner-answers.md`): "A parcel comes back from a printer or workshop. Pages 1 and 5 draw today's order:
  Operations takes the piece in (page 1, step 10), the storekeeper counts our blanks, then Operations checks the print
  (page 1, step 11). Two people act on it, on two screens, and neither is told of the other. You decided that made
  pieces come back to us to be checked (3 Dec) and that our blanks are counted back (2 Dec). Who takes the parcel
  first was not said. **Should the parcel go to the storekeeper first, to count our blanks, before Operations takes
  the pieces for the check?** … His count is what charges a spoiled or missing blank to the printer or workshop. If
  yes, both pages are redrawn with the storekeeper first."
- **What his yes covers and what it does not.** It covers the order: our blanks are counted before the check. It does
  not say who presses what on the dashboard ("the dashboard change is drawn and shown to him first"). Q6 speaks of a
  parcel "to count our blanks", so a parcel with no blanks of ours is not covered: our reading, stated on card 6
  (approved 4 Dec: "jobs that left with none of our blanks stay with Operations, as today"), is kept here.
- **Already answered?** Issue #288 has no comments (checked 4 Dec). `CLAUDE.md` says nothing on this order. No other
  chat asked him. **No two of his decisions pull against each other here** (checked: Q6 4 Dec; W-10 2 Dec and W-93
  3 Dec, the gap charged to the printer or workshop at once; N-1 and N-3 3 Dec; the board's step words, #123 30 Nov;
  the production groups, #240 C2 3 Dec; card 5 and card 6, 4 Dec). "Done only from «استلمناها ← سليمة ✓»" is the main
  chat's setting (`docs/no-inhouse/plan.md` §2), not his; this card changes it and says so.
- **The fact that shapes the design** (study `verify/process-picture-stock-money.md` row 31b, corrected there):
  today nothing on the dashboard fixes which comes first. The storekeeper's count and Operations' «استلمناها» are two
  separate records that never see each other. In the test data, WS-0001 and WS-0002 were counted back (WR-0001,
  WR-0002, one blank missing) while their jobs (POD-1020, POD-1019) still read «جاهزة للاستلام» and «مستني تأكيدهم»
  on Operations' board.

## 1. Users and goal

- **Storekeeper** (role `warehouse`, tick «يسلّم للمطابع والورش ويستلم منها»), on a phone at the shelf: the parcel is
  in their hands; they count our blanks (good, spoiled, missing, unused) on the slip they already know and save.
  Goal: one save, and the work goes on to the check without telling anyone by hand.
- **Operations** (and Management), phone or computer, in «عند المطابع والورش» and «الإنتاج»: they check the made pieces
  («سليمة ✓» / «فيها مشكلة»). Goal: check only what is counted, and see what the count found.
- **Operations cover** (an Operations person Management ticked to issue, W-15; the tick brings «استلم منهم», `src/roles.js:65`):
  may count when the storekeeper is away.

## 2. The rule (what card 25 asks him)

A job that left with our blanks on a hand-over slip goes to Operations' check only when **both** are true: it is back
with us, **and** all of our blanks that went with it are counted. The storekeeper's «سجّل الاستلام» counts as "back with
us" (they hold the parcel), so in the usual case it is the only press. If Operations takes the parcel in first,
«استلمناها» works as today but the job waits for the count, and the storekeeper's card on «اليوم» (card 6) shows it.
Jobs with no blanks of ours out on a slip go on exactly as today.

"Blanks of ours out on a slip" means a slip handed over (`status: 'out'`) with lines for that job not yet all counted.
**Not** such a job: a slip still waiting for «سلّم» (nothing left our shelf; today it is flagged «الشغلانة خلصت أو اتلغت
قبل ما يتسلّم: الغيه»), a job done with no slip (W-96), a blank that left by «صرف» (card 20, open), a later step of a
work plan (its pieces are the order's, W-44), a printer's or workshop's own blank (N-2). Pieces of ours set aside from
a cancelled order (W-98) **are** on a slip and are counted like the others.

## 3. Journey, today beside proposed

**A. The storekeeper takes the parcel first (the usual case).**

| # | Today | Proposed |
|---|---|---|
| 1 | The parcel arrives. The dashboard knows nothing until someone records it. | Same. |
| 2 | Storekeeper: «المخزن» → «المطابع والورش» → the printer or workshop → the slip → «استلم منهم» (the form «استلام من مطبعة أو ورشة»). | Same path. (Card 6's «اليوم» card does not show yet: nobody has marked the job back; see §4.) |
| 3 | Types good / spoiled / missing / unused per line (card 5 adds «كله رجع سليم»), photos of the spoiled, a note. | Same fields, nothing new to type. **One new line** under the form says where the work goes: «بعد ما تسجّل، شغل POD-1014 بيروح للإنتاج يتفحص.»; if a line is left short: «شغل POD-1014 بيفضل مستني لحد ما يرجع الباقي من مطبعة السلام.» |
| 4 | «سجّل الاستلام». Gap charged to the printer or workshop at once; unused back on the shelf; good pieces carry on with the order. | Same, and: the job is marked back by this save (its story: «رجعت عندنا، مستنية الفحص», by the storekeeper's name) **if** nothing of our blanks for it is still out. Message: «اتسجّل WR-0003. شغل POD-1014 راح للإنتاج يتفحص.» |
| 5 | The job still reads «مستني تأكيدهم» / «جاهزة للاستلام» on the board until Operations presses «استلمناها». Operations is not told of the count. | The job is in «رجعت ومستنية الفحص» (board, «الإنتاج», Operations' «اليوم» card «رجعت ومستنية الفحص»). Its story has the count: «حسن عدّ الخامات السادة (WR-0003): ١ سليم، ٠ بايظ، ٠ ناقص». If the count had a gap, the row shows one line: «في العدّ: ١ بايظ و٠ ناقص، على مطبعة السلام». |
| 6 | Operations checks: «سليمة ✓» or «فيها مشكلة» → «فيه مشكلة: يتعاد» (printer pays by default). | Same. |

**B. Operations takes the parcel first (they collected it, or opened the door).**

| # | Today | Proposed |
|---|---|---|
| 1 | Operations presses «استلمناها» on the job (board row or the item card in «الإنتاج»). | Same button. For a job with our blanks out on a slip, the job becomes «رجعت، مستنية عدّ الخامات السادة» instead of «رجعت ومستنية الفحص». Toast: «اتسجل: رجعت عندنا. سلّم الطرد لـحسن يعِدّ خاماتنا السادة، وبعدها يجي للفحص.» |
| 2 | The job is in «رجعت ومستنية الفحص» with «سليمة ✓ / فيها مشكلة». The storekeeper is told nothing. | The row shows the line «مستنية حسن يعِدّ خاماتنا السادة» and no check buttons. For a person who may count (the cover, Management), the row's one action is «استلم منهم», opening the slip's form. |
| 3 | (Storekeeper finds the slip by themselves, if at all.) | Storekeeper's «اليوم»: card 6's «رجعت من المطابع والورش: عِدّ خاماتنا السادة» with its count and hint «إيصال WS-0003 · POD-1014 · مطبعة السلام» → the slip's «استلم منهم» form. |
| 4 | — | Storekeeper counts and saves as in A3–A4. The job moves to «رجعت ومستنية الفحص»; the card goes away. Then A5–A6. |

**C. A job with no blanks of ours out on a slip:** exactly today's journey («استلمناها» → «رجعت ومستنية الفحص» → check).

**Ways back.** Phone Back returns to the list the person came from, as today. The form's save is the only commit;
leaving it saves nothing. A return saved by mistake is corrected as today (card 12, approved 4 Dec, for the same day).
A slip made by mistake and cancelled (`wh.ws.cancel`, only while nothing came back) frees its job: it goes on to the
check if it is back.

## 4. What raises the storekeeper's card, and when it goes away

- **Raised by:** a job marked back by «استلمناها» while our blanks for it are still out on a slip at a place this
  person works in. This is exactly the trigger card 6's "Until then" builds (`c06.md`, "Not yet designed"), so the
  card, its words and what it counts do not change; only what follows it (the check waits) is new.
- **Counts:** slips (not jobs), as in card 6. Hint: the oldest one.
- **Goes away when:** the count of that slip's lines for the job is saved with nothing left out; or the slip is
  cancelled; or the place has nobody to count (see §5, "no storekeeper"), where the job never waits.
- **Not raised** when the storekeeper took the parcel first: they hold it, and their save ends it.
- Shown only to a person with «يسلّم للمطابع والورش ويستلم منها» (c06 point 4).

## 5. Every state

| Screen / case | What it shows |
|---|---|
| **Storekeeper's «اليوم», nothing waiting** | No «رجعت…» card (card 6: a card at 0 is not drawn). |
| **One parcel waiting** (Operations took it first) | Card «رجعت من المطابع والورش: عِدّ خاماتنا السادة» **١**, `.urgent`, hint «إيصال WS-0003 · POD-1014 · مطبعة السلام». |
| **Several** | The count is the number of slips; the hint names the oldest; the card opens «المطابع والورش» with the oldest in view (C1's rule). |
| **The form, a parcel with our blanks, all lines filled** | Today's form + the line «بعد ما تسجّل، شغل {order} بيروح للإنتاج يتفحص.» |
| **The form, a line left empty or short** (part still at the printer or workshop) | Today's «اللي مش مكتوب بيفضل عند المطبعة/الورشة لحد استلام تاني.» + «شغل {order} بيفضل مستني لحد ما يرجع الباقي من {house}.» The job does not move (stays out, or stays waiting for the count). |
| **Short or damaged blanks given back** (spoiled, missing) | Today's «فرق … على {house} … الإدارة تقدر تخليه علينا من «الموافقات».» (W-93); the save sends the job to the check all the same; Operations' row shows «في العدّ: {spoiled} بايظ و{missing} ناقص، على {house}». Every piece spoiled (0 good): the job still goes to the check, where Operations presses «فيها مشكلة». |
| **Unused blanks given back** | Today's «الـ {n} اللي ما اتستخدموش بيرجعوا الرف.»; they do not hold the job. |
| **A slip for several jobs of one order** (card 4) | Each job moves on its own when its own lines are counted; the message names the order: «شغل {order} راح للإنتاج يتفحص.» |
| **A job waiting for its sample** («محتاج عينة», sample not fine) | The count saves; the job does not move: «شغل {order} لسه مستني العينة تتشاف في الإنتاج.» Later «استلمناها» (enabled once the sample is fine, as today) sends it straight to the check, the count being done. |
| **A cancelled order's job with our blanks** | Counted first, the same way. What happens to its made piece is Q2's picture (not here). |
| **Saved, success** | «اتسجّل {no}.» (or «اتسجّل {no}: الفرق على {house}.») + «شغل {order} راح للإنتاج يتفحص.» |
| **Loading** | As today: «اليوم» and «المطابع والورش» load as now; the save button is busy while saving, as now. |
| **Error on save** | Today's messages, in the form's red rule: `whBackEmpty`, `whBackTooMany` (or `…Blind` for someone who sees no quantities), `whNotAtHouse` (`…Blind`), `whHandoverCancelled`, `whHandoverGone`, `whHandoverNotOut`, `monthClosed`, `whPlaceNotYours`. Nothing is saved; what was typed stays. |
| **Error: Operations presses «سليمة ✓» on a screen that is out of date** (the job went back to waiting) | NEW server answer `countFirst`: «خاماتنا السادة اللي راحت مع الشغلانة دي لسه ما اتعدّتش: {who} يعِدّها الأول.» The list reloads. |
| **Both press at once** («استلمناها» and «سجّل الاستلام») | Either order ends the same: counted and back → to the check. A press on a job that moved meanwhile gets today's `jobMoved`. |
| **Offline / the request fails** | As today for both screens: the failure message, nothing saved, the person can try again. No new offline behaviour. |
| **No permission** | Storekeeper without the tick: no card; the form shows today's `wh.ws.noPerm`. Operations without `production`: no «استلمناها» (as today). Nobody gains a permission: the storekeeper's save moves the job without the `production` permission; Operations still cannot count without the cover. |
| **A person with two roles** (Operations + the cover, or Management) | «استلمناها» on a job with our blanks shows the waiting row with «استلم منهم» as its one action; one more tap opens the count. Their «اليوم» has the storekeeper's card after their other cards (c06 point 5). |
| **A place with no storekeeper** (nobody but Management works there with the tick, and no cover) | The job never waits: «استلمناها» sends it to the check as today, and the slip stays open in «المطابع والورش» (and in «مطلوب النهارده» when overdue) as today. Production never stalls for want of a person. |
| **Operations' lists** | Board («عند المطابع والورش»): a job waiting for the count stays under its printer or workshop with the pill «رجعت، مستنية عدّ الخامات السادة». «الإنتاج»: it is listed last in «رجعت ومستنية الفحص» with the line «رجعت من المطبعة أو الورشة: مستنية عدّ الخامات السادة» and no check buttons. The tile «رجعت عندنا، مستنية الفحص», the group's count and Operations' «اليوم» card count only jobs that can be checked now. |
| **Biggest case** | A storekeeper with 10 slips back; a slip with 3 jobs of one order and 6 lines; the hint and codes keep `<bdi>` and do not break (as card 6). The form is today's form; card 5 folds the slip to one line. |

## 6. Words

Checked against `public/js/i18n*.js`, `src/i18n.js` and `src/warehouse-routes.js` on 4 Dec. Numbers inside text follow
the existing `wh.ws.gapSaid` pattern («{good} سليم»).

| key | English | Arabic | |
|---|---|---|---|
| `sh.n.whBack` | Back from printers & workshops: count our blanks | رجعت من المطابع والورش: عِدّ خاماتنا السادة | REUSED (approved in #288, not built yet) |
| `sh.n.whBackHint` | Slip {slip} · {order} · {house} | إيصال {slip} · {order} · {house} | REUSED (#288, not built yet) |
| `wh.todo.wsDueGo` | Receive back | استلم منهم | REUSED (also the waiting row's one action for a person who may count) |
| `wh.ws.back` | Back from a printer or workshop | استلام من مطبعة أو ورشة | REUSED |
| `wh.ws.k.good` / `.spoiled` / `.missing` / `.unused` | Good / Spoiled / Missing / Unused | سليم / بايظ / ناقص / ما اتستخدمش | REUSED |
| `wh.ws.save` | Save the return | سجّل الاستلام | REUSED |
| `wh.ws.saved` / `wh.ws.savedCharged` | {no} saved. / {no} saved: the gap is charged to {house}. | اتسجّل {no}. / اتسجّل {no}: الفرق على {house}. | REUSED |
| `wh.ws.gapWarn`, `wh.ws.goodGo`, `wh.ws.unusedGo`, `wh.ws.restStays`, `wh.ws.noPerm` | (as today) | (as today) | REUSED |
| `wh.ws.keeperOf` | {place}’s storekeeper | أمين {place} | REUSED (the {who} when the place's people with the tick have no name to show) |
| `hj.a.collected` / `house.cameBack` | We collected it / It came back | استلمناها | REUSED |
| `hj.a.ok`, `hj.a.bad`, `house.redo` | Fine ✓ / Has a problem / Problem: redo it | سليمة ✓ / فيها مشكلة / فيه مشكلة: يتعاد | REUSED |
| `hj.chip.back`, `hj.tile.back`, `sh.n.houseBack`, `house.back` | (as today) | رجعت ومستنية الفحص … | REUSED, unchanged words; they now count only jobs that can be checked |
| `hj.log.step.back` | Back with us, waiting for the check | رجعت عندنا، مستنية الفحص | REUSED (written by the storekeeper's save too) |
| `house.sampleFirst`, `jobMoved`, `whBackEmpty`, `whBackTooMany(Blind)`, `whNotAtHouse(Blind)`, `whHandoverCancelled`, `whHandoverGone`, `whHandoverNotOut`, `whPlaceNotYours`, `monthClosed` | (as today) | (as today) | REUSED |
| `wh.ws.goesCheck` | Once you save, the work for {order} goes to Production to be checked. | بعد ما تسجّل، شغل {order} بيروح للإنتاج يتفحص. | NEW |
| `wh.ws.goesWait` | The work for {order} waits until the rest comes back from {house}. | شغل {order} بيفضل مستني لحد ما يرجع الباقي من {house}. | NEW |
| `wh.ws.toCheck` | The work for {order} went to Production to be checked. | شغل {order} راح للإنتاج يتفحص. | NEW (added after `wh.ws.saved` / `savedCharged`) |
| `wh.ws.toSample` | The work for {order} still waits for its sample to be looked at in Production. | شغل {order} لسه مستني العينة تتشاف في الإنتاج. | NEW |
| `hj.st.backCount` | Back, waiting for the blanks count | رجعت، مستنية عدّ الخامات السادة | NEW (the board's pill) |
| `house.backCount` | Back from the printer or workshop: waiting for the blanks count | رجعت من المطبعة أو الورشة: مستنية عدّ الخامات السادة | NEW (the item in «الإنتاج») |
| `hj.waitsCount` | Waiting for {who} to count our blanks | مستنية {who} يعِدّ خاماتنا السادة | NEW |
| `hj.done.backCount` | Saved: back with us. Give the parcel to {who} to count our blanks; then it comes to the check. | اتسجل: رجعت عندنا. سلّم الطرد لـ{who} يعِدّ خاماتنا السادة، وبعدها يجي للفحص. | NEW (toast after «استلمناها») |
| `hj.log.backCount` | Back with us, waiting for the blanks count | رجعت عندنا، مستنية عدّ الخامات السادة | NEW (job's story) |
| `hj.log.counted` | {who} counted the blanks ({no}): {good} good, {spoiled} spoiled, {missing} missing | {who} عدّ الخامات السادة ({no}): {good} سليم، {spoiled} بايظ، {missing} ناقص | NEW (job's story) |
| `hj.countGap` | In the count: {spoiled} spoiled and {missing} missing, charged to {house} | في العدّ: {spoiled} بايظ و{missing} ناقص، على {house} | NEW (row line, only with a gap) |
| `countFirst` (server, `src/i18n.js`) | Our blanks that went with this job aren't counted yet: {who} counts them first. | خاماتنا السادة اللي راحت مع الشغلانة دي لسه ما اتعدّتش: {who} يعِدّها الأول. | NEW |

{who}: the names of the people with the tick who work at the slip's place (Management left out), as `wh.ws.waitsFor`
names them today; else `wh.ws.keeperOf`. No text says plain «خامات», «مورد» for a printer or workshop, or «مطبعة» alone.

## 7. What it changes of what he approved

- **Card 6 (4 Dec, #288):** nothing in the card; it confirms the "Until then" trigger as the lasting one (§4) and adds
  that the job waits for the count.
- **The hand-back form** (#202, no printing in house, W-93, 3 Dec; card 5, 4 Dec): adds one line under the form and one
  sentence to the save message; the save now also moves the job. Nothing removed; the gap rule is untouched.
- **«عند المطابع والورش» and its step words** (#122 / #123, 30 Nov): one new pill for a job waiting for the count; its
  row's one action is «استلم منهم» (for those who may count) or none, instead of «سليمة ✓ / فيها مشكلة»; the tile
  «رجعت عندنا، مستنية الفحص» no longer counts it. «استلمناها» stays, with a new toast for such a job.
- **«الإنتاج» groups** (#240 C2, 3 Dec): the group «رجعت ومستنية الفحص» lists a waiting job last, without check
  buttons, outside its count.
- **The main chat's setting** "done only from «استلمناها ← سليمة ✓»" (`docs/no-inhouse/plan.md` §2, not his
  decision): the storekeeper's save can take «استلمناها»'s place.

## 8. What does not change

The slip, the send and «سلّم»; the form's fields and rules (never more than is still out; what is left empty stays at
the printer or workshop); the gap charged to the printer or workshop at once, with «خليها علينا» / «كل قطعة لوحدها» for
Management in «الموافقات» (W-93); unused blanks back on the shelf; good pieces carrying on with the order (1320 until
shipped); the check and who pays for a redo (N-3); the sample rule; jobs with none of our blanks; who has which tick
(no new tick; the storekeeper gets no `production`); the storekeeper sees no prices; menus and the phone bar
«اليوم، المخزن، المزيد»; today's look.

## 9. Not covered (stays as today, or comes as its own picture)

- A made piece of a cancelled order (Q2, "drawn next").
- Blanks that leave by «صرف» with no slip (card 20, #281, his open decision; fault F4, #282): those jobs are not held.
- One decision for the redo and the gap (`ni-2b`, the main chat's, not built).
- DTF films (card 14): no slip of our blanks, so as today.
- A heads-up on the storekeeper's «اليوم» for jobs with our blanks marked «جاهزة للاستلام» (expected soon): not proposed.
- Finding the slip faster with the parcel in hand (search by slip or order number): today's path.
- The computer and English pictures for the builder (made after his yes, as for card 6).

## 10. Pictures to draw (phone 360, Arabic; three)

All on a **copy** of the golden data (`scratchpad/admin/golden`, see `lab/README.md`), never the live site; AFTER
states drawn at run time (`page.evaluate`), as `../notes-3.md` did for card 6. Nothing is sent: no WhatsApp, no e-mail.

1. **The storekeeper counts first** (hassan). «المخزن» → «المطابع والورش» → مطبعة السلام → WS-0003 (POD-1014, mug
   440 ml ×1, still out, job at «مستني تأكيدهم»: no write needed). Visible: card 5's folded slip line, the four boxes
   filled (1 good), the new line «بعد ما تسجّل، شغل POD-1014 بيروح للإنتاج يتفحص.», «سجّل الاستلام»; in a second
   crop, the message «اتسجّل … شغل POD-1014 راح للإنتاج يتفحص.».
2. **Operations sees it counted** (ahmed). «عند المطابع والورش», chip «رجعت ومستنية الفحص»: POD-1014 with «سليمة ✓ /
   فيها مشكلة», its story line «حسن عدّ الخامات السادة (WR-…): ١ سليم، ٠ بايظ، ٠ ناقص», beside POD-1018 or POD-1008
   (already back, no blanks of ours: unchanged). To show the gap line too, POD-1019 (WR-0002 had 1 missing) can be
   drawn with «في العدّ: ٠ بايظ و١ ناقص، على مطبعة السلام».
3. **Operations took it first** (ahmed). On the copy, «استلمناها» on POD-1014 (as notes-3 did, one write on the copy);
   AFTER at run time: the toast «اتسجل: رجعت عندنا. سلّم الطرد لـحسن…», the row's pill «رجعت، مستنية عدّ الخامات
   السادة», the line «مستنية حسن يعِدّ خاماتنا السادة», no check buttons. Small inset or caption: the storekeeper's
   card from `img/c6-after.webp` (already drawn, unchanged).

**Our recommendation, for one yes:** "A parcel back from a printer or workshop with our blanks is counted by the
storekeeper before the check: the storekeeper's «سجّل الاستلام» sends it on to Operations' check; if Operations
pressed «استلمناها» first, the job waits for the count and the storekeeper's «اليوم» shows it. Jobs without our blanks,
and places with nobody to count, stay as today." We recommend yes.

## 11. What I checked in the code (read-only, 4 Dec)

- `src/app.js:6486-6499`: «استلمناها» (`POST /api/admin/items/:itemId/house-back`) sets `state: 'back'`; it looks at
  no slip. `src/roles.js:197`: permission `production`.
- `src/warehouse-routes.js:1724-1745`: the return (`POST …/handovers/:id/back`, `wh.workshop`, `src/roles.js:389`)
  saves the count, charges the gap, puts unused back; it never touches the job's state.
- `src/wh-house.js:147-152` (each slip line names its `itemId` / `jobId`), `:252` (`openHandovers`, status `out`),
  `:452` (`pendingSlips`), `:548-549` (a return refused for a waiting slip or one made after use).
- `src/app.js:9625` (the «رجعت ومستنية الفحص» group), `:9782` (`houseBack` count for «اليوم»), `:10110` («سليمة ✓»
  needs `back`); `public/js/admin-house-jobs.js:385-388, 818` and `public/js/admin.js:1693-1700` (where «استلمناها»
  and the check buttons are drawn); `public/js/admin-today.js:43, 115-116` (Operations' card «رجعت ومستنية الفحص»).
- `src/roles.js:48, 65, 77`: the tick «يسلّم للمطابع والورش ويستلم منها»; the cover brings it; Operations does not have it.
- `src/warehouse-routes.js:446, 448` (`workshopsDue`, `toHand`): no count of "work back to count" today (c06 point 1).
- Golden data (copy, read only): WS-0001 / WR-0001 and WS-0002 / WR-0002 counted while their jobs are still out;
  WS-0003 out, POD-1014's job at `sent`; ahmed is Operations without the tick; hassan is the storekeeper.
- Error texts: `src/warehouse-routes.js:95-160`, `src/acct-routes.js:44` (`monthClosed`), `src/i18n.js:419, 440`.

## 12. Questions (for the chief of staff; recommendation first)

1. **Part of a job still out.** Recommend: the work waits until all of our blanks for it are counted (a line can be
   closed as «ناقص», charged to the printer or workshop, as today). Other way: it goes on with the first good pieces.
2. **A place with nobody to count.** Recommend: as today, no wait (§5). Other way: it waits for Management.
3. **The count's gap on Operations' row** (`hj.countGap`, `hj.log.counted`): recommend keeping it in card 25, since
   the check is where a missing made piece is noticed (study: "Operations is not told a blank was spoiled"). If you
   find it widens the card, drop the row line and keep only the story line.
4. **Where a waiting job is listed in «الإنتاج».** Recommend: last in «رجعت ومستنية الفحص», outside its count (§5).
   Other way: left in «عند المطابع والورش» until counted (but the parcel is with us).
