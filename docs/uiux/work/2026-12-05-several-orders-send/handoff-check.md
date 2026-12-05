# Check of the build note `handoff.md` (several orders in one send, card S1), 5 Dec 2026

Design QA reviewer, for the chief of staff. Nothing was edited, committed, pushed or posted. `handoff.md` was read at
its state of 5 Dec, 17:13 UTC; code read on `uiux/design-work` at `c3dd0b7e` (its `src/`, `public/` and `test/` are the
same as `814d07fd`, and `src/` and `public/` are the same as the live branch `ccr-ca2b0d23-u6zfx5` at `61318fa5`,
checked with `git ls-remote` and `git diff`).

## Verdict: ready with fixes

The note asks for what card S1 shows, every cited picture exists, and every file:line I opened is true today except
one test reference. It is not ready to post as it stands: fixes 1 to 3 change what a builder would build or test, and
two of them need your ruling first. Fixes 4 to 9 are additions and labels. 10 to 14 are small.

## Fixes

Who: **CoS** = chief of staff (a ruling), **UX** = UX designer (the note's words and spec), **UI** = UI designer
(what a picture shows).

### Before posting

**1. Arabic « · » after the order number on the dashboard reads as a zero once the count is a number. High. CoS to
rule, then UX.**
- Where: `handoff.md` step 2 (line 88 "then « · » and the number of ticked pieces", line 106), step 6 (line 219, the
  "nothing" lines), reading 4 (line 338).
- What is wrong: the frames only draw «قطعة واحدة» and «قطعتين» after the dot. With three rows or more of one order
  the heading is «POD-1010 · ٣ قطع». I drew that heading with the real CSS (`styles.css`, `admin-shell.css`,
  `admin-orders.css`, Cairo font, 360 px, Playwright): it reads «٣٠ قطع» (30), and «· ١٢ قطعة» reads «١٢٠ قطعة».
  The same happens in a "nothing" line whose product name starts with a number («· ٣ ميداليات»). This is the case
  `public/js/admin.js:9-13` was written for (`SEP()`, `listed()`), and the writing guide says "Arabic «،» next to
  numbers, never «·» after a digit in Arabic". The same panel's one-order sub line already says «POD-1010، ٣ من ٣
  منتجات» (`admin.js:1419`).
- Is the note right to keep it? In the WhatsApp message, yes: it is today's string (`src/dispatch.js:139`), the
  one-order message must stay character for character, and `s5` shows it. On the dashboard, no: "as the message reads
  today" is not a reason, the message is a server string and has the same fault (see 14).
- Change to: Arabic «،» through `SEP()` after the order number in the heading and in the "nothing" lines
  («POD-1010، ٣ قطع»; English stays “POD-1010 · 3 pieces”). Say in "Our readings" that this corrects the Arabic frames
  that show a heading (`s2`, `s2b`, `s8`) and `s6b` to the house rule, and list those frames under "Pictures: what to read
  with care". It changes one mark in what Management saw, so decide whether he is told in the line that asks for
  "send it".
- Same question for the express tag (line 89): the frames show «⚡ سريع · يوصل لحد …» because the mock calls `POD.t`
  directly (`mock/s-inj.js:25, 28`); the row's pill the note points to passes it through `listed()` and shows
  «⚡ سريع، يوصل لحد …» (`admin.js:140`). The note must say which one the heading uses. I recommend the pill's.

**2. The panel's question to the warehouse takes 20 pieces at most; the note says 50 everywhere. High. UX, and CoS for
what Management is told.**
- Where: lines 277 and 287 ("the limit of 50 pieces"), 315-316 (states table, "50 and more ticked", "50 pieces of 11
  orders"), 368 (the biggest case), 375 (point 2).
- What is true today: `GET /api/admin/warehouse/send-slip` refuses more than 20 jobs (`src/warehouse-routes.js:1614`,
  `whSlipJob`). `pickSlipMode` catches that and answers "single" (`admin.js:1372`), so for anyone with the `wh` right
  (Operations and Management both have it, `src/roles.js:78`) 21 ticked pieces open the first piece alone with the R2
  line, whose reason («الخامة السادة بتاعة القطع دي مش بتتبعت مع بعض دلوقتي») is then not the real one. The send
  route's own 50 (`src/app.js:12547`) is never reached from the page by those roles.
- Why it matters now: with several orders, more than 20 ticks is an ordinary case, and the biggest-case test as
  written cannot be run.
- Change to: add this as a "today" fact and as a point under "For the main chat to decide" (that file is the Warehouse
  chat's: raise it to 50 there, or the real limit is 20). No new sentence may be shown for it without a picture. Make
  the biggest case 20 pieces, add "21 ticked" next to "51 ticked", and correct the two rows of the states table. The
  card told Management "the server's own limit of 50 pieces stays": true of the send route, not of what Operations can
  do; your call whether he hears it.

**3. "One order at a time" on the card became "one piece at a time" in the note, and the list of cases that fall back
is short. Medium. UX; CoS to confirm the reading.**
- Where: line 291 sits under "From the card, as he read it" but changes the card's words (`cards.md:49-50`: "the
  pieces still go one order at a time, as today") to "the pieces are not sent together: as today". Reading 1 (line 335)
  owns up to it; line 291 does not.
- What it means in use: tick A1, A2 (order A) and B1 (order B) where the three cannot share a slip but A's two could. Today (R3a) the
  team unticks B and sends A1 and A2 in one panel. After this build the first piece opens alone, three times, unless
  they untick B themselves; the R2 line does not tell them to.
- Change to: quote the card's sentence as it is on line 291, point to reading 1, and give that example there with
  "unticking the other order still sends one order's pieces together, as today".
- Line 220 lists four fallback cases. Today's code has more, and the first is the common one with several orders: a
  mix (some ticked pieces take our blanks, some take none: `every` at `admin.js:1376`), more than 20 pieces (fix 2),
  and the warehouse not answering (`:1372`). The card names only "two places" and "short". List them all and label the
  extra ones as today's behaviour, ours to state, not his words. Add the mix to test 15.

### Labels and additions

**4. Three things read as approved and are ours. Medium. UX.**
- "What it does NOT cover" (lines 295-307): the card's "Not covered" has one item («استلمناها»). Say that the other
  ten are our list of what was not drawn or asked.
- The activity line (line 253, server change 4): a new sentence from the spec, on no card and in no picture, and
  Management reads «سجل النشاط». Move it to "Our readings" or mark it "from the spec, not shown to him".
- "Orders with no day are left out of this" (line 136): ours; say so.

**5. "Pictures: what to read with care" misses five artefacts. Medium. UX (UI to confirm).**
- `s7-sent` (line 326): the blanks block is drawn in its before-send place above the note. After a real send with a
  slip it is inside the result card, after the WhatsApp line and before the buttons (`admin.js:1446`, `:1460`). The
  card in the frame was built by the mock (`mock/s-more.js:13-20`), not by a send.
- `s7-sent` English: «By WhatsApp · ready on Tuesday 8 December» is today's own line and shows the long day; the real
  card says “Tue 8 Dec” (`admin.js:1444`, `:3104`). Line 331 says only the new lines are long.
- English headings in `s2`, `s2b`, `s8`: the day and the express tag are long too (“Thursday 10 December”); the mock
  used `POD.day`. Point 5 (line 378) should name the headings and the tag, not only "the new day lines".
- `s7b-at-houses` (line 239 says "After one mixed send"): no mixed send was made; two records were written into the
  local data under «ورشة الأمل», not the printer of `s7`; at 360 the workshop's name is above the fold (`notes.md:38`).
  Say "as it will look".
- `s6b-blanks-nothing` English: the product names are in Arabic (`mock/s-more.js:27-28`); the real line uses the
  product's English name.
- Low: `s5` puts a DTG piece in a message to a DTF printer, and `s2` a T-shirt and a mug to it; samples only.

**6. Two build details a builder cannot settle from the note. Medium. UX.**
- Step 2 (lines 88-89, 110): is the second line (day or tag) inside the `h4`, and at what weight? In every frame it is
  inside the same `.q-pick-fh` element, so the day reads 14 px / 600 in `.muted` colour (measured: `rgb(100,107,122)`,
  600). The spec's label for the group is "order number and count" only. Say both.
- Step 4 (line 142): "Both lines get `role="status"`": only the two new sentences, or today's `houses.custDay` and
  `houses.afterCustomer` too? "One order: not one character changes" suggests only the new ones.

**7. Test list. Medium. UX.**
- Line 346: the two-orders case is at `test/send-batch-286.test.js:107-108`, inside the test at `:97-115`, not
  `:97-106`. The file's header (`:5`) says "one order only", and the message test is at `:80`.
- `test/e2e/send-batch-286.e2e.js` (the panel's own browser tests, `:89`, `:155`, `:197`, `:216`) is not named; tests
  10 to 15 belong beside it.
- Add: 21 ticked pieces (fix 2); an Arabic heading with three pieces or more of one order (fix 1); a mix of blanks
  (fix 3); three orders with the list of numbers ascending and 999 before 1000; two orders sharing the earliest day
  (the lower number is named); an order with no customer day; a ticked piece of many copies (the heading says
  «قطعة واحدة» over a row that says «٢٣ قطعة», see 10).

**8. Refusals table (lines 258-268). Low. UX.** Add `itemNotFound` (a piece that is gone, `src/app.js:12321`;
«المنتج غير موجود»). `planJob` and `planBefore` cannot come from this page (a planned piece has no tick,
`admin.js:1326`): one line saying so saves the builder the search. `jobMoved` in this route is the planned-job case
only.

**9. The post itself. Medium. CoS.** The two earlier follow-ups on #286 open with "sent with Management's OK to send
(time; his words)" and quote the card he read in full. The note has neither: leave a line to fill with his "send it"
and its time, and quote `cards.md:16-73` as he read it (the note is 38,981 characters, so both fit in one comment).
#286's title is longer than quoted on line 388 (it ends "(owner's yes, 4 Dec; WAIT for the second picture before
building)"); harmless.

### Small

**10.** Step 5 (line 201): say that `{n}` in the total line is the number of «القطعة i من n» blocks, as `orderPieces`
counts today (`dispatch.js:416`, `:431`), not copies. Reading 3 says it for the heading only. UX.

**11.** Server change 4 keeps today's one-order activity line "unchanged" (`src/app.js:12595`). That line always says
«قطع» with Latin digits («اتبعت 2 قطع», «اتبعت 12 قطع»), beside a new line with the right forms. Say it is known and
left, or offer the forms to the main chat. UX.

**12.** Server change 3 (line 252): `dispatch.js:431` uses the one order too. Clean-up (point 8): the `aria-disabled`
test at `admin.js:1518` has no user after R3a goes. UX.

**13.** Line 305: the three buttons are side by side in the Arabic frame only; in English at 360 «Close» is on a
second row. UX.

**14. Outside this note, for you to route.** Today's live message says «*الطلب:* POD-1010 · ٣ قطع»
(`src/dispatch.js:139`, card 21). In `s5-message-ar-360` it reads «٣٠ قطع». A printer or workshop can take three
pieces for thirty, and the new message repeats that line once per order. It is the main chat's string and an approved
card, so it is not this note's to change. It is a finding of its own; the owner's ask-first rule applies to how it
goes to the main chat.

## The seven questions

1. **Asked for more or less than approved?** No line of the card and no "also covers" item is left out (bar, panel,
   day, message, result, «عند المطابع والورش», "what stays", the six "also covers", "not covered", R3a staying until
   built). Nothing is asked beyond it, except where fixes 1, 3 and 4 say a ruling of ours is not labelled.
   `index.html` (the sheet he read) has the same text as `cards.md`; `card-00` and `notes-a` checked as pictures.
2. **"Today" statements.** About 60 file:line references opened; all true except fix 7's test line, and one fact is missing
   (fix 2). Among them: R3a (`admin.js:1344-1349`, `admin-orders.css:546-551`, `i18n-admin-tools.js:119-120`,
   `prod-329.e2e.js:68-92`); `sendManyOrders` (`app.js:12561`, `i18n.js:178`); the cut at 50 without a word
   (`app.js:12547`) and all ticks cleared (`admin.js:1570`); the result card's grid (`admin-orders.css:514`, class from
   `admin.js:2529`); `sendCheck` and `sendRecord` (`app.js:12319-12349`, `:12418-12466`); the message
   (`dispatch.js:414-439`, `:122`, `:139`); the paid-only list (`app.js:9832-9833`, `:9847`, `:9856`); the slip
   (`warehouse-routes.js:1638-1701`, `:1642`, `:1762`; `wh-send-slip.test.js:136`); rights (`roles.js:78`, `:197`);
   `finance.js:182`, `:502`; `wh-places.js:212`. The two `notes.md` lines called out of date are out of date.
3. **Words.** Every quoted kept string matches its key in both languages (over 30 keys compared, page and server). The new strings match the
   spec and the frames. Makers are «المطبعة / الورشة» / “printer or workshop” throughout; no «مورد» for a maker; no
   plain «خامات»; no cash on delivery; nothing in house. Count forms are complete. The one fault is fix 1.
4. **Pictures.** All 15 cited families exist with the widths the note says (`s2b` and `s5` phone only), and `q3a-after`
   exists in the other folder. I opened every Arabic 360 frame, seven English ones and three at 1366. Each shows what
   its row says. The four flagged artefacts are flagged correctly; fix 5 lists the ones not flagged.
5. **States, roles, refusals, tests.** Fixes 2, 3, 6, 7, 8.
6. **Secrets.** None in the note: no link, number, sign-in name, token or customer's name. (`mock/t-lib.js:6` holds the
   golden data's documented local test sign-in, already in the repository under `2026-12-04-admin-panel/lab/`; not a
   live credential.)
7. **#286 is the right place.** Read with `gh api`: open; it is card 4's issue; its body says pieces of several orders
   are "NOT drawn, not to be built until its own picture"; cards 21 and 23 went there as "Follow-up to #286" comments;
   the main chat's answer 5 there is about this; our last comment (5 Dec) says the rule "is still owed as its own
   picture". #329 is closed with "Live at `4b58a16`". No other issue covers this.

## Not checked

The mixed send itself cannot be run until the refusal is removed, so nothing here was seen working. Context7 did not
connect in this session; no library fact was needed. I did not open the remaining English and 1366 frames one by one
(the first QA verdict did).

---

## Re-confirmation after the fixes (5 Dec 2026, evening)

**Verdict: confirmed ready.** All 14 points are met as ruled (rulings A to F at the end of `rulings.md`). Nothing new
and wrong came in with the edits. Three small touch-ups are listed at the end; none holds the post.

Read: `handoff.md` at 54,252 characters (it fits one GitHub comment, limit 65,536), ending with "Changes after the
check". `src/` and `public/` are still the same as the live branch at `61318fa5`.

### The 14 points

| # | Ruled | In the note | Met |
|---|---|---|---|
| 1 | A: Arabic «،» next to a number, on the dashboard and in the new several-orders message; the express tag as the row's pill | "Changed after the pictures" (a), lines 86-92; step 2 lines 168-169, 184, 187; step 5 lines 254, 263, 274, 284; step 6 line 302; reading 4; the frames named on line 418; test 19 | yes |
| 2 | C: the limit is 20 | change (b), line 94; the table row on line 113; lines 152, 308, 370, 380; states table lines 407-408; the biggest case and test 21; points 1 and 3 | yes |
| 3 | D: the card quoted, our reading labelled, every fallback case | line 382 has the card's sentence word for word; reading 1 has the A1, A2, B1 example; six cases on lines 304-309; the mix in test 15 | yes |
| 4 | E: labelled as ours | lines 386-399 (the card's one item apart from our list), line 343 and reading 8 (the activity line), line 217 and reading 7 (no day), reading 9 | yes |
| 5 | accepted | lines 418-425: `s7` (the blanks block, the long day), the English headings and tag, `s7b` "as it will look" (also line 329), `s6b` English names, the sample pairings | yes |
| 6 | accepted | line 170 (where the second line sits, 14 px / 600, the group's name), line 191, line 223 (`role="status"` on the two new sentences only) | yes |
| 7 | accepted | line 443 (`:5`, `:80`, `:107-108` inside `:97-115`), line 453 (`send-batch-286.e2e.js` at `:89`, `:155`, `:197`, `:216`), seven cases added (tests 7, 11, 13, 15, 19, 20, 21) | yes |
| 8 | accepted | `itemNotFound` on line 354; the planned-piece refusals on line 361 | yes |
| 9 | F: the OK line and the card in full | line 3 is the placeholder; card S1 quoted on lines 23-80; #286's full title on line 489 | yes |
| 10 | accepted | line 272 (the total counts the «القطعة … من …» blocks) and reading 3 (many copies) | yes |
| 11 | accepted | line 343: today's one-order activity line "known and left" | yes |
| 12 | accepted | line 342 (`dispatch.js:431`), point 9 (`admin.js:1518`) | yes |
| 13 | accepted | line 397 (English «Close» on a second row) | yes |
| 14 | B: not in this note | no "outside this design" part exists; lines 92 and 277 say only that the one-order message is not touched; line 243 no longer quotes the faulty line | yes |

### What I checked again

- **The card quote.** Lines 23-80 of the note against `cards.md:16-73`, compared by script after removing the quote
  marks: 58 lines, identical.
- **New "today" facts, each opened:** `src/warehouse-routes.js:1608-1614` (the comment says "20 at most", the refusal
  is on `:1614`); `src/app.js:12321` (`itemNotFound`, words on `src/i18n.js:334`), `:12344` (`planJob`), `:12347`
  (`jobMoved` / `planBefore`); `admin.js:1326` (a planned piece has no tick), `:1372-1380`, `:1444`, `:1446`, `:1460`,
  `:1518`; `dispatch.js:416`, `:431`; `test/send-batch-286.test.js:5`, `:80`, `:97-115`, `:107-108`;
  `test/e2e/send-batch-286.e2e.js:89`, `:155`, `:197`, `:216`; `mock/s-more.js:13-20`. All true. No button but
  «ابعتهم مع بعض» uses `aria-disabled` in the dashboard, as point 9 says.
- **The six fallback cases** against `pickSlipMode` (`admin.js:1369-1381`): each is in the code.
- **The R2 sentence** quoted on line 310 matches `pq.pick.alone`.
- **Words:** no «مورد» for a maker, no plain «خامات», no «محل», nothing in house, prepayment only. No « · » is left
  next to a number in anything to be built in Arabic; the only Arabic « · » kept is today's «على الواتساب · هتبقى
  جاهزة …» (between two words, not built by this note).
- **Secrets:** none. No link, phone number, sign-in name, token or customer's name in the note.

### Small touch-ups (optional, UX)

1. Line 306, case 3: "Management, or a storekeeper at that place". A storekeeper has no `production` right and so no
   ticks (the note's own roles table, line 124). It is Management, or an Operations member who covers the storekeeper
   there (`wh.workshop`, `src/roles.js:60-65`).
2. Line 361: `:12344` and `:12347` follow `src/i18n.js` references; write `src/app.js:12344`.
3. Lines 182-183: the Arabic count forms are separated by " · " in the table cells, right under the rule that bans
   that mark. A "/" between forms avoids a builder copying it.

### Before it is posted (the chief of staff's, not the note's)

- Line 3 is filled in with Management's words and their time.
- He is told the two changes to what he saw, as rulings A and C say: «،» in place of « · » in Arabic, and 20 not 50.
- The one-order message's «· ٣ قطع» (ruling B) still waits for his OK as its own fault. Until it is fixed the
  one-order message says « · » and the several-orders message «،»; the note says so and test 3 keeps the first as it is.
