# Card 24 (finishes card 10): the jobs already back, and «متأخر» while the days to pay are not set (UX spec)

Task 2026-12-04-admin-panel · follow-up to card 10 (approved 4 Dec, "For 1 to 15 do all ur recommendations"; issue
**#292**, build text `../handoff/c10.md`). Reads with `../handoff/c10.md` (page order, words `fin.page.*`, states) and
`../notes-2.md` C10 (how the approved pictures were made: mona, 360, «ورشة المعادي لليزر والـCNC (تجريبي)»).
Issue #292 has no comments yet (checked 4 Dec); `CLAUDE.md` and `owner-answers.md` hold no other answer on these two
points.

## Users and goal

- **Finance** (role `finance`, permission `payables`), on a phone or a computer: opens a printer's or workshop's page
  to record their invoice, pay them, and put right the cost of a job that came back (a job with no price, a redo,
  a matched invoice). Needs every job that still carries a cost, and a true «متأخر».
- **Management** (all permissions), mostly on a phone: who has which job, how late, what we owe and whether it is
  really late. Needs to see at once that an account's days to pay were never set, and to set them in one tap.
- Nobody else opens this page (the tab needs `payables`; Operations, Warehouse, Catalogue, Marketing: unchanged).

## The two questions for Management (card 24)

### 1. Where the jobs already back go

**Recommended (yes):** right under «شغل عندهم دلوقتي», a fold **«رجع منهم ({n})»**, closed. Inside: today's job rows,
unchanged (order, tags «رجعت» / «اتعادت…» / «من غير سعر: حدده» / «اتطابقت مع فاتورة …», what and the day sent, cost; a
tap opens today's job window to put the cost right), newest first, 20 at a time with «اعرض ٢٠ كمان», and today's note
«الشغل اللي اتعاد بسبب غلطة المطبعة أو الورشة ما بيتحسبش مرتين.» at its end. When any job in it has no price, its
title carries the amber tag «من غير سعر ({n})» and **it opens by itself**, so work for Finance is never folded away.
One place for all the jobs: with them now, then back.

**The one alternative:** the same fold placed in «الحساب», after «فواتير لسه ما اتدفعتش كلها» (with the money, since
what Finance does there is put a cost right). Not recommended: Management looks for a job under the jobs, and the job
window opens the same either way.

### 2. What «متأخر» shows while the days to pay are not set

What the code already knows (no new field): a printer's or workshop's days to pay are either **not set** (the box
«أيام الآجل (٠: كاش)» left empty; every printer and workshop in the test copy, since none was ever edited) or
**a number from 0 to 365**, 0 meaning cash. Today both "not set" and 0 count as cash: everything is late from its
first day.

**Recommended (yes):** for a printer or workshop whose days are **not set**:
- in «الحساب», instead of «أيام الآجل: {n} يوم», the amber line **«أيام الآجل: مش متحددة»**, the hint **«لحد ما
  تتحدد، مفيش فاتورة هنا بتتحسب متأخرة.»** and the button **«حددها»**;
- **nothing is counted late**: the tile «علينا ليها دلوقتي» has no «متأخر من …» and is not red; each open line in
  «فواتير لسه ما اتدفعتش كلها» reads **«لسه ملهاش ميعاد»** (grey), not red «ميعادها عدّى»;
- the same rule feeds the numbers outside the page (see "What it changes").

**0 typed on purpose** stays cash, as today: «أيام الآجل: ٠ (كاش)», and an unpaid line is late from its first day.
**A number above 0:** as approved in card 10 («أيام الآجل: ٣٠ يوم», late only after those days).

**«حددها»** opens today's «عدّل البيانات» window for this account («بيانات {name}»), the cursor in «أيام الآجل (٠:
كاش)». Save: «اتحفظ ✓», the page reloads with the new line and every open line recounted from its own day (a printer's
or workshop's lines have no due date of their own, `src/finance.js:181-183`, 216, so all of them move). **Who:**
Finance and Management, as today for «عدّل البيانات» (`payables`; no approval). Emptying the box again makes it "not
set" again.

**The one alternative:** keep counting "not set" as cash (late from day one, as today), and only add the amber line,
the hint «لحد ما تتحدد، بنحسبها كاش.» and «حددها». Not recommended: 5 of the 6 printers and workshops in the test copy
show «متأخر» only because nobody set their days; a red that is usually false teaches people to ignore red.

## Journey

1. Finance or Management: menu «الموردين والمطابع والورش» (or «اليوم» › «موردين ومطابع وورش ليهم فواتير فات ميعادها»,
   or «شغل من غير سعر») › the printer's or workshop's name › its page (inside the tab, not a window).
2. «شغل عندهم دلوقتي ({n})» shows what is with them; under it the fold «رجع منهم ({n})».
3. Tap the fold: it opens (tap again: it closes). Tap a row: today's job window («الشغل»، «اتبعتت»، «التكلفة دلوقتي»…);
   change the cost, «احفظ التكلفة», «التكلفة اتحفظت ✓»; back on the page, the fold stays open.
4. «اعرض ٢٠ كمان» adds the next 20; the page keeps its place.
5. «الحساب»: the days line. Not set: tap «حددها» › the window › type 30 › «احفظ» › «اتحفظ ✓» › the line reads «أيام
   الآجل: ٣٠ يوم», lines older than 30 days turn red «ميعادها عدّى …», the others «ميعادها …».
6. Way back: the window's close button or phone Back closes it with nothing saved; «ارجع للموردين والمطابع والورش» or
   phone Back returns to the list (as today).

## Screens × states

| Screen / part | State | What it shows |
|---|---|---|
| Whole page | Loading / error | As today: «بنحمّل…»; the server's message in red under the back button. No part loads apart. |
| Whole page | Management | Everything below. |
| Whole page | Finance | Everything below (card 10 already hides only «غيّرها في «المطابع والورش»»). |
| Whole page | Any other role | Cannot open the tab (`payables`), as today. |
| Whole page | Offline | As today: the page that was open stays; a save shows today's failed-save message in the window; nothing is lost. |
| «شغل عندهم دلوقتي» | Never sent any job | Today's «لسه ما اتبعتلهاش شغل.» (`fin.j.none`); no fold. |
| «شغل عندهم دلوقتي» | Jobs sent, none with them now | «مفيش شغل عندهم دلوقتي.» (card 10's `fin.page.jobsNone`); the fold below. |
| Fold «رجع منهم» | None back | Not shown (and the note with it). |
| Fold «رجع منهم» | One | «رجع منهم (١)», closed. Open: one row, then the note. |
| Fold «رجع منهم» | Many (biggest case: 200 over a year) | Closed by default; open: 20 newest, «اعرض ٢٠ كمان» until all are shown, then the note. Long product names wrap, as today. |
| Fold «رجع منهم» | Some without a price | Amber «من غير سعر ({n})» in the title; the fold opens by itself when the page opens. |
| Fold «رجع منهم» | A job whose place is not known (old data) | In the fold, no «رجعت» tag (as today). |
| Fold «رجع منهم» | Account deleted («المطبعة/الورشة اتمسحت») | Shown as above; rows still open the job window (as today). |
| Days line | Not set | Amber «أيام الآجل: مش متحددة», grey hint, «حددها» (44 px, today's link button). |
| Days line | Not set, account deleted | The line and hint; no «حددها» (today's page has no «عدّل البيانات» then). |
| Days line | 0 on purpose | «أيام الآجل: ٠ (كاش)», no button. |
| Days line | Above 0 | «أيام الآجل: {n} يوم» (count forms), no button. |
| Tile «علينا ليها دلوقتي» | Not set | Amount, no «متأخر من …», not red. |
| Tile | 0 or above 0 | As today («متأخر من {date}» in red when something is late). |
| Open lines | Not set | Each «لسه ملهاش ميعاد» (grey); «اتدفع منها جزء» still shows when part is paid. |
| Open lines | 0 / above 0 | As today («ميعادها عدّى …» red, «ميعادها …»). |
| Open lines | None | As today («كل الفواتير اتدفعت.» / «لسه مفيش فواتير.»). |
| «حددها» window | Open | Today's «بيانات {name}» with the note «اسم المطبعة أو الورشة وأرقامها بتتغير من «المطابع والورش».», the days box focused, the number keyboard. |
| «حددها» window | Not a whole number 0-365 | Under the box: «أيام الآجل: رقم صحيح من ٠ لـ ٣٦٥.» (as today). |
| «حددها» window | Saved | «اتحفظ ✓»; page reloaded. |
| «حددها» window | Role lost meanwhile | Today's «الدور بتاعك مش فيه الحاجة دي. اسأل الإدارة.» in the window. |
| Phone / computer | | One column on a phone; on a computer the fold is full width under the jobs, as card 10's computer picture stacks them. |

## Words

| key | English | Arabic | status |
|---|---|---|---|
| `fin.page.back` | Back from them ({n}) | رجع منهم ({n}) | NEW (fold title) |
| `fin.page.backUnpriced` | No price ({n}) | من غير سعر ({n}) | NEW (amber tag on the fold title) |
| `fin.page.termsNone` | Days to pay: not set | أيام الآجل: مش متحددة | NEW |
| `fin.page.termsHint` | Until they are set, no bill here counts as late. | لحد ما تتحدد، مفيش فاتورة هنا بتتحسب متأخرة. | NEW |
| `fin.page.termsSet` | Set them | حددها | NEW (button) |
| `fin.open.noDue` | No due date yet | لسه ملهاش ميعاد | NEW (open line, days not set) |
| `fin.page.termsHintCash` | Until they are set, we count it as cash. | لحد ما تتحدد، بنحسبها كاش. | NEW, only if the alternative of question 2 is chosen |
| `fin.page.termsCash`, `fin.page.terms.*`, `fin.page.jobsNow`, `fin.page.jobsNone` | (card 10) | (card 10) | from `../handoff/c10.md`, unchanged |
| `fin.j.none` | No jobs sent to them yet. | لسه ما اتبعتلهاش شغل. | REUSED |
| `fin.j.back` · `fin.j.redo` · `fin.j.redoCharged` · `fin.j.noPrice` · `fin.hi.matchedTag` | (as today) | رجعت · اتعادت: مش محسوبة تاني · اتعادت · من غير سعر: حدده · اتطابقت مع فاتورة {no} | REUSED (row tags) |
| `fin.j.more` | Show {n} more | اعرض {n} كمان | REUSED |
| `fin.j.note` | A job redone because of the printer or workshop's mistake is not charged twice. | الشغل اللي اتعاد بسبب غلطة المطبعة أو الورشة ما بيتحسبش مرتين. | REUSED (moves to the fold's end) |
| `fin.j.save` · `fin.j.saved` | Save the cost · Cost saved ✓ | احفظ التكلفة · التكلفة اتحفظت ✓ | REUSED |
| `fin.sup.titleEdit` · `fin.sup.terms` · `fin.sup.houseNote` · `fin.sup.save` · `fin.sup.saved` | {name}: details · Days of credit (0: cash) · … · Save · Saved ✓ | بيانات {name} · أيام الآجل (٠: كاش) · … · احفظ · اتحفظ ✓ | REUSED (the «حددها» window) |
| `fin.e.terms` · `noPermission` | (as today) | أيام الآجل: رقم صحيح من ٠ لـ ٣٦٥. · الدور بتاعك مش فيه الحاجة دي. اسأل الإدارة. | REUSED |
| `fin.open.late` · `fin.open.due` · `fin.open.part` · `fin.a.late` | (as today) | ميعادها عدّى {date} · ميعادها {date} · اتدفع منها جزء · متأخر من {date} | REUSED |

English note: the page says "Days to pay" (card 10) while the window says "Days of credit (0: cash)" (`fin.sup.terms`,
today). Arabic is «أيام الآجل» in both. Left as is; one English word could follow later.

## What it changes of what Management already approved

- **Card 10 (4 Dec, #292):** adds the fold «رجع منهم» (not in its AFTER) and draws the «حددها» button that
  `../handoff/c10.md` said not to build; "Days to pay 0: late from day one, keep that" now holds only for 0 typed on
  purpose, not for "not set".
- **The list «الموردين والمطابع والورش» (29 Nov) and the «اليوم» line «موردين ومطابع وورش ليهم فواتير فات ميعادها»
  (Finance and Management; card 7, 4 Dec, #289):** their words and look stay; their numbers and the chip «متأخر» stop
  counting printers and workshops whose days are not set (in the test copy: 5 fewer late accounts).
- Nothing else: how days are saved (`termsDays`, 0-365), who may change them, and how a set number counts are
  unchanged.

## Not covered

- **Suppliers** (sellers of blanks, production supplies, packaging): their pages and their lateness stay as today. A
  supplier's bill gets its own due date when saved (`src/app.js:11134`), so "not set" cannot be told apart later on a
  saved bill; that needs its own card.
- A sign in the list for accounts whose days are not set (open question 2).
- Making the days a required box when a printer or workshop is added in «المطابع والورش».
- The approval limit in one place, one place for balances, one list of money movements (as card 10).

## Pictures to draw (phone 360, Arabic, mona, «ورشة المعادي لليزر والـCNC (تجريبي)», the test copy with its days NOT set)

1. **Jobs part:** «شغل عندهم دلوقتي (٢)» (#1007 «متأخر ٤ أيام», #1008), the link to the board, then the fold
   «رجع منهم (١)» **open**, showing #1021 with «رجعت», its product, day sent and cost, and the note at the end. Ring on
   the fold. Caption: closed until tapped; opens by itself when a job in it has no price.
2. **«الحساب», days not set:** the tile «علينا ليها دلوقتي» with no «متأخر من …», the amber «أيام الآجل: مش متحددة»,
   the hint, «حددها», and the top of «فواتير لسه ما اتدفعتش كلها» with grey «لسه ملهاش ميعاد» on each line. Ring on the
   line and «حددها».
3. **After «حددها»:** the window «بيانات ورشة المعادي لليزر والـCNC (تجريبي)» with «أيام الآجل (٠: كاش)» focused and 30
   typed, «احفظ» visible above the keyboard. (The page after saving is card 10's approved `c10-after-2`.)

## Open questions (for the chief of staff; each with our recommendation)

1. The rule "not set = nothing late" for printers and workshops only, or also for suppliers? **Printers and workshops
   only** (card 10's scope; suppliers' saved bills carry a fixed due date, see "Not covered").
2. Should the list show an amber «أيام الآجل مش متحددة» on such accounts, so they are found without opening each?
   **Not in this card**; ask with the suppliers' card, once one rule covers both.
3. Found while reading: saving a printer's or workshop's days writes the log line «بيانات مورد: {name}» / "Supplier
   details" (`src/roles.js:302`, `src/app.js:11038`), against the supplier-vs-printer rule. **Send with the faults
   list**, not this card.

## Checked in the code (read-only)

- Page parts: `public/js/admin-finance.js:1183-1214` (job rows, «شغل اتبعتلها», `fin.j.note`, 20 at a time),
  `:323-332` (`jobRows`: away / back / not known; a redo's earlier trips are "back"), `:1144-1151` (tile «متأخر من»),
  `:1122` (open-line tags), `:1216-1240` (`accountHtml`, buttons hidden for a deleted account), `:1059-1067`
  (`factsText`: «بنحاسبه كاش» only when 0; nothing when not set).
- Days: `public/js/admin-finance.js:1773-1808` (window, empty box = not set; for a printer or workshop only days, note,
  archived), `src/finance.js:67-72` (`cleanParty`: empty leaves `termsDays` out), `:215-224` (`openItems`: not set and 0
  both count as cash today), `:226-241` (`partySummary`), `:179-185` (a printer's or workshop's lines carry no due
  date), `src/app.js:11023-11049` (save, view), `:9824-9837` («اليوم» count), `src/roles.js:73, 298-302` (Finance and
  Management, `payables`).
- Words: `public/js/i18n-admin-finance.js:57-70, 106-113, 166-197, 267, 302-315`; `public/js/i18n-admin-shell.js:31-32`;
  `src/i18n.js:136, 406`.
- Not walked in a browser for this card; the approved pictures' walk (`../notes-2.md` C10) is the record of today's
  page and data.


---
Changed after the final review (`qa-2.md`, row 24.8; chief of staff, 4 Dec, about 20:15 Cairo): the hint says «مفيش فاتورة» / "no bill" instead of «مفيش حاجة» / "nothing", because the page above it still shows a job late at the printer or workshop in red.
