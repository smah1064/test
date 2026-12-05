# Check of the build note (handoff.md) before it goes to the main chat: «اعملها تاني» by piece (#337)

Design QA reviewer, UI/UX account, 5 Dec 2026 (evening). Checked: `handoff.md` as it stood at 17:25 UTC (59,830
characters, 64,670 bytes, 431 lines) against `cards.md`, `owner-answers.md`, `ux-spec.md` (section 10 over 1 to 9;
section 11 left out), `rulings.md` 1 to 19, `qa-verdict.md`, `ds-check.md`, `ds-consistency.md`, `notes-G/F/H.md`,
`img/`, `mock/pieces-shared.css/.js`, and today's `src/` and `public/` (last change `231ff6aa`). Nothing was edited,
committed, pushed or posted.

## Verdict: READY WITH FIXES

The note is faithful to the four cards and to the "say if not" box, its words match the spec's keys and the pictures,
and its "today" statements are true in today's code apart from four small slips (fix 15). It is not ready to send as it
is, for three reasons: two rules contradict each other inside the note (fixes 1 and 2), two things in it are not covered
by Management's yes and need his word first (fix 3), and a builder with only this note would hit several undefined
places (fixes 4 to 12). All are changes to the text; none needs a new picture.

**Size:** 170 characters are left under 60,000. The fixes add about 3,200. Cuts that pay for them are in fix 17.

## The eight checks, in short

| # | Check | Result |
|---|---|---|
| 1 | Only what Management approved, nothing left out | Every line of R0, R1, R3, R4 and the box's (a), (b), (c) is built somewhere in the note. R2 is kept out by words, but no rule keeps it out (fix 1). Open point 5 and the section "Outside this design" go beyond his yes (fix 3). Our readings are labelled, except three (fixes 5, 9, 10) |
| 2 | "Today" statements | About 100 file-and-line citations read in today's tree; all true except 4 line or attribution slips (fix 15) and one missing fact (fix 4). The seven named points are all true (below) |
| 3 | Words | Tables equal the spec's keys (script compare) and the 28 pictures opened. No «مورد», no plain «خامات» / "materials", no « · » inside an Arabic string. Gaps: fixes 5, 8, 9, 10, 11 |
| 4 | Rights | Right as written: charge line Management only; «اعملها تاني» for Operations and Management (`orders.work` on the button, `production` on the route); Finance reads only. The storekeeper is not mentioned (fix 12) |
| 5 | Pictures | All 99 cited frames exist as `.png`. The 28 opened show what the note says, including (b), (f), (g) and "r5-ops = r3-step" (same md5) |
| 6 | States, refusals, `blanksOurs`, tests | `blanksOurs` is well defined. Four biggest cases present. Missing: fixes 1, 2, 6, 7, 13, 14 |
| 7 | Warehouse chat's files, open points | Every open point has a recommendation. Who owns which stock change is not said file by file (fix 12) |
| 8 | Secrets and customers' data | None: no sign-in words, keys, links, phone or real name in the note; `mock/` reads sign-ins from the environment only |

The seven points asked for by name, all true today:
- `stock.itemBack` (`src/stock.js:459`): turns every `use` move of the item that is not undone and not `custBack` into
  waste (`:484-486`); takes no pieces; does not look at who pays. Called at `src/app.js:10382`.
- `useForItem` (`:325`) returns nothing while `tookFor` is true (`:326`). `tookFor` is at `:320`, not `:321`.
- `if (status === 'printed') delete it.redo` at `src/app.js:10438`.
- `remakeCharge` at `src/accounting.js:276-281`, used at `:313-318`, `src/ledger.js:1193`, `src/wh-control.js:473`.
- `REDO_KINDS` and `redoWhy` at `src/app.js:380-388`; the client's at `admin.js:4699`.
- The shipped e-mail is passive (`src/notify.js:1029-1030`) and `test/notify-shipped.test.js:150` refuses
  «عملنالك», «عملنا», "We made".
- The remade piece's «طلبات جاهزة للشحن» card sends the item's full `quantities` (`src/app.js:9865-9877`).

## Fixes

Severity: high = fix before sending; medium = a builder would stop or build it wrong; low = small.
"Note" = whoever writes handoff.md. Where a ruling is needed first, the owner of the ruling is named.

### High

1. **Names lists and photo sets are not kept out by any rule.** *Where:* part 2 ("when the picked item has more than
   one piece, a field opens"), part 6, part 10, Server 1 ("required when the item has more than one piece") against
   "Does not cover: until then a names list or a photo set keeps today's flow". *Problem:* 60 invitations with a names
   list, or 36 photo prints, have more than one piece, so a builder opens the counters on them and the server demands
   `pieces`; a names list with a size or colour column even has several lines (`src/app.js:2228-2235`), and a photo
   set is priced from `item.photos`, not from line keys (`jobListCost`, `:12065`). *Change:* one sentence in part 2,
   part 6, part 10 and Server 1 and 2: an item with a names list (`item.merge`) or a photo set (`kind: 'photoset'`)
   gets no field and no `pieces`; today's whole-item flow, until R2. Add it to the test list. *Who:* note.

2. **What the server does without `redoPieces`, and when the item has already moved, is not said; two test lines
   contradict each other.** *Where:* Server 2; test list 12, 13 and 15. *Problem (a):* test 12 says the server refuses
   "no pieces", and test 15 says `test/qa-5dec-pm.test.js` still passes; that test remakes a 5-piece item (M ×2,
   L ×3) with no `redoPieces` (`:113`). Both cannot hold. *Problem (b):* "two people pressing together: the second is
   refused" has no rule behind it. The listed checks (a line of the item, not more than ordered) all pass on the second
   press. Today «مشاكل العملاء» sends no `from` (`admin-problems.js:639`), so the server changes nothing and answers
   OK when the item is already back in the queue, and the problem is then marked solved; «عند المطابع والورش» sends no
   `from` either (`admin-house-jobs.js:855`). *Change:* in Server 2 say (i) a request with no `redoPieces` for an item
   of several pieces: refused, or the whole item as today; pick one, say it is our choice, and say which existing
   tests then change; (ii) from «مشاكل العملاء» the item must still be finished or shipped, and at a check its job
   must still be "back"; otherwise 409 and nothing changes. I recommend refusing in (i): a dashboard tab left open
   from before the release would otherwise remake all 23 again, which is #330 itself. *Who:* note; chief of staff
   for the choice.

3. **Two things in the note are not covered by his yes and need his word before they reach the main chat.**
   - *Open point 5* recommends that a piece remade while its order is shipped but not delivered becomes a new piece
     of its own, and says "this changes QA #80's rule, so judge it". QA #80's rule is Management's (29 Nov), no card
     asked him about it, and it changes what the customer sees. *Change:* say it is Management's to decide, not the
     main chat's, and what the build does until he answers (today's rule, with the pieces named in today's lines).
     One yes/no question to him when asking "send it?".
   - *"Outside this design, found on the way"* (the split brackets, the amber at 4.2:1, the spoiled blank not charged
     to the printer or workshop in the books) are new requests to the main chat. Ruling 15 (h) already says the first
     goes "only with Management's OK", and his rule of 28 Nov covers the other two. *Change:* either name the three
     in the "send it?" question so his OK covers them, or take the section out of the note (it also frees 1,060
     characters).
   - The same question carries the one line ruling 19 (a) promised him: the shipped e-mail for several pieces is
     passive, not as the picture he saw.
   *Who:* chief of staff.

### Medium

4. **`tookFor` blocks more than `useForItem`.** *Where:* Server 4, "What stands in the way today". *Problem:* after a
   by-piece write-off 22 `use` moves are left, so `tookFor` stays true. It also gates the hand-over slip to the
   printer or workshop (`src/warehouse-routes.js:1594` answers `whIssued`; `slipOpen`, `:1625`), the reserve
   (`src/wh-issue.js:97`) and the issue (`:227`, `:258`), and `src/wh-control.js:656`, `:677`. So the slip of one
   blank (part 8, point 1) and the "to buy" line he approved (the reserve feeds it) would not happen either.
   *Change:* name these five places beside `useForItem`. *Who:* note.

5. **`{list}` has no recipe, and the one given does not match the pictures.** *Where:* "Wording", first paragraph
   ("`{list}` is the dashboard's line words (`qtyLineWords`)"); States table ("the colour once per group").
   *Problem:* `qtyLineWords` joins colour and size with `SEP()` (`admin.js:11`): «أسود، M» and "Black · M". The
   approved pictures read «أسود M ×١» and "Black M ×1" (r3, r13, r16, r12). The mock's `pickText` repeats the colour
   on every line; the pictures' «أسود M ×١، XL ×٢» is a typed string. Nothing says what separates two colours
   («أسود M ×١، XL ×٢، كحلي M ×١» reads as if XL and navy belong together). *Change:* give the recipe once: colour,
   a space, size, « ×n»; lines joined by «، » / ", "; the colour said once for its lines; and the separator between
   colours. Say it is ours. *Who:* UX designer for the rule, then note.

6. **A second report on an item whose first remake is still being made has no state.** *Where:* part 6 States;
   Server 2. *Problem:* the brief asked for "a remake of some pieces while others of the same item are still being
   made". Her help stays open while a new piece is not delivered (`helpOf`, `src/app.js:514-515`) and a solved report
   lets her open another. Management then presses «اعملها تاني» while the item is in the queue or at the printer or
   workshop. Read in today's code, not run: the item's status is set back to "queued" or left as it is, no redo is
   recorded (`:10410` needs "printed" or "shipped"), and the problem is still marked solved with the "we are making it
   again" e-mail. With whole-item remakes that was harmless; by piece, her XL ×2 would never be made.
   `remake.refused` does not fit ("press and choose again" cannot work until the first remake is checked).
   *Change:* a ruling and one line: either the new pieces join the running remake while it is not sent yet, or the
   step is refused with words that say why. Label it ours. *Who:* UX designer and chief of staff, then note.

7. **"The 21 good ones count as done and wait on the shelf" has no server side.** *Where:* part 10, "A first
   making"; Server. *Problem:* the item stays unfinished until the 2 come back, and an order's shelf is taken only
   when one of its items is finished (`settleShelf`, `src/app.js:6621-6631`). Nothing says where the 21 are recorded
   as fine, whether the order takes its shelf then, or that the first trip's charge for 23 stays. *Change:* an open
   point with a recommendation (mine: the item is finished only when every piece is fine, as today; the good count is
   kept on the item for `remake.rest`; the order takes its shelf at that first check). *Who:* note; chief of staff.

8. **Part 10 describes one dialog; there are three, each with its own words, and two were not drawn.** *Where:*
   part 10 "New" and "States"; the line under the `remake` word table. *Problem:* "today's reason box
   (`house.redoWhy`)", "today's `house.redoNeed`" and "the button keeps «فيه مشكلة: يتعاد»" are true only for the
   check card in «الإنتاج» (r18). «عند المطابع والورش» has `hj.bad.title`, `hj.bad.note` / `hj.bad.notePlan`,
   `hj.bad.label`, `hj.bad.empty` and the buttons «رجّعها للإنتاج» / «رجّعها تتبعت تاني»
   (`i18n-admin-house-jobs.js:198-204`); a plan's part has `plan.redo` «فيها مشكلة» and `plan.redoAsk`
   (`i18n.js:1866-1868`). The toasts are not mentioned at all (`house.redoSaid`, `hj.done.redo`, `hj.done.jobRedo`).
   The refusal names the button to press again: on the report it is `prb.a.remake` (`admin-problems.js:241`), not
   `prb.remakeOk`; at «عند المطابع والورش» it is `hj.a.bad` «فيها مشكلة»; at a plan's part `plan.redo`. *Change:* a
   three-row table (screen, today's title, label, empty-reason words, button, toast, the button named in the
   refusal), and one line that only the first was drawn. *Who:* note.

9. **The remade piece's shipping card: a wrong quote, a packing list that is not there, and singular words.**
   *Where:* "Changed since the pictures" (c); part 11. *Problem:* the comment "so the packer packs them all" is at
   `src/app.js:9892`, on the ordinary order's card, not at `:9863-9878`. The remade piece's card has no packing-list
   button today (`admin.js:2043` shows only «سجّل إنها اتشحنت»), so "its packing list" would be new. The dashboard's
   own words are singular («القطعة الجديدة (اتعملت تاني بعد مشكلة)», «سجّل إنها اتشحنت», `i18n.js:2416-2420`) and the
   order panel's row has no place for a list (`admin.js:3284`). *Change:* correct the line; drop "its packing list"
   or say it is new and not drawn; say whether `again.*` stays singular for several pieces (ours) and where the list
   goes in the panel's row. *Who:* note; UX designer for the words.

10. **Her «القطع الجديدة» card has no words for "shipped" and "delivered" with several pieces.** *Where:* part 3,
    point 3 and "States: delivered". *Problem:* the row is `{name} ({list}): {state}`; the note gives
    `help.again.makingMany` and `readyMany`, then falls back to today's `help.again.shipped` / `help.again.delivered`,
    which say «القطعة الجديدة اتشحنت يوم…» under the heading «القطع الجديدة». Only `r12-card-shipped-one` was drawn.
    *Change:* two keys in the pattern he approved for the item's line («القطع الجديدة اتشحنت يوم {date}» / «القطع
    الجديدة وصلت يوم {date}»), labelled ours and not drawn; or say plainly that the singular stays. *Who:* UX
    designer, then note.

11. **Two pieces on her page read «٢ قطعة».** *Where:* "Wording", first paragraph. *Problem:* the note promises
    «قطعة واحدة / قطعتين / ٣ قطع / ١١ قطعة» from `PODAftercare.piecesText`, which has three forms and no dual
    (`i18n-aftercare.js:233-237`, keys at `:128-130`). `track.now.againMakingMany` «بنعمل القطع الجديدة ({pieces})»
    would say «(٢ قطعة)». The writing guide asks for all four forms. *Change:* say her page needs the dual for
    `{pieces}` (a fourth key, or `POD.plural`). The e-mails are fine (`arCount`, `src/notify.js:93`). *Who:* note.

12. **Who owns which stock change, and what the storekeeper sees, is not said.** *Where:* the first paragraph; open
    point 7; "Today, in short". *Problem:* "the stock change is in the Warehouse chat's files" covers four different
    places: `src/stock.js` (`itemBack`, `useForItem`, `tookFor`: a shared file the Warehouse chat may edit with care,
    `docs/handoff/warehouse.md:64`, also named in the Accounting brief); the Warehouse chat's own `src/wh-issue.js`,
    `src/wh-house.js`, `src/wh-control.js`, `src/warehouse-routes.js` (reserve, issue, slip, return note, and the
    blank-short answer of Server 6); `whUseArgs` / `whJobArgs`, which sit in the main chat's `src/app.js` marked
    `// wh:`; and `src/accounting.js`, `src/ledger.js`. *Change:* list them by owner in open point 7, and add one line
    on rights: the storekeeper has no access to «مشاكل العملاء» or the step and sees only the smaller counts on the
    reserve, the issue note, the hand-over slip and the "to buy" list. *Who:* note.

### Low

13. **Three small states of the charge line.** Nothing chosen: the line is hidden (r9-noneend; designer G's call,
    notes-G). No printer or workshop known (`madeBy` null): `{house}` is `house.paysHouseAny`, as `paysField` does.
    Packs at our cost: say whether `{n}` counts packs or copies (`jobListCost` counts copies). *Where:* part 6,
    point 7. *Who:* note.

14. **The maker's message when the kind says nothing.** Kind `other` gives «المشكلة: حاجة تانية», and her note may
    not go. A remake from «مشاكل العملاء» recorded before #334 has no kind, only a reason that holds her note.
    *Change:* say `T.redoWhy` is left out in both cases (ours). *Where:* part 8, point 3. *Who:* note.

15. **Line and reference slips.** `tookFor` is `src/stock.js:320` (note: `:321`). `qty.piece` is
    `i18n-aftercare.js:130` (note: `:128-129`). `formHtml` ends at `:354` (note: `:357`). "rulings.md (1 to 17)" in
    the order of authority leaves out ruling 19, which the note cites three times: write "1 to 17 and 19". "Branch at
    `c3dd0b7e`" is several commits old: put the commit of the day it is sent. In (e), "1,380" is the test's typed
    first making (23 × 60), while the note's own story prices a shirt at 70 (1,610): say so in four words. Her page
    already has `.qty-dot` (`public/css/aftercare.css:95`), so the field need not bring its own. "What must not
    change" keeps QA #326's statement line while open point 11 recommends changing it for a remake: add "except open
    point 11". *Who:* note.

16. **The hand-over format asks for the QA verdict in one line** (`docs/uiux/reference/handoff-to-main.md`). Add to
    "Checked before sending": design QA pass with fixes, all fixed (spec section 10, ruling 17); consistent after
    fixes (ruling 14). Also say where `remake.refused` lives: today the dashboard shows the server's own sentence
    (`admin-problems.js:587`), and the `remakePieces` row is empty. *Who:* note.

17. **Size: cuts that pay for the fixes (about 3,600 characters, measured).** "Outside this design" if fix 3 takes
    it out (1,060). "Wording rules this file keeps" (290; CLAUDE.md says it). The quoted "Your decision also covers"
    paragraph in "The cards as he read them" (853) replaced by "cards.md, lines 50 to 62; each item is built in parts
    2 to 10" (saves about 760). The card table's third column, which the next section repeats (480). The first
    paragraph of "Pictures", already said in "The cards as he read them" (about 250). "Not built (dropped after QA):
    …" (110). Open points 1 and 2, which only repeat (a) and (b) (160). The rows of "States and edge cases" that
    repeat a part's own states: one piece, old report, loading (about 500). Count again after editing: `wc -m` must
    stay under 60,000. The file is 64,670 bytes; GitHub's limit is 65,536, so if it turns out to count bytes there are
    about 860 left for the footer. *Who:* note.

## Pack words (not a fix; for the UX designer to look at once)

In one step `remake.ofPacks.few` reads «من ٣ باكوهات» while the total and the button take `gift.unit.pack.few`
«٣ باكو» (`i18n-gifts.js:54-57`: «٢ باكو», not «باكوين»). Both are as the spec has them; one plural would read better.

## What I checked and how

- **Against the cards:** each line of R0 (six steps, the three boxed points, the nine "also covers" lines), R1
  (four steps, three "also covers"), R3 (four lines and the e-mail), R4 (two lines, three "also covers") and "Not
  drawn" traced to a part of the note. Nothing approved is missing.
- **Words:** a script compared every row of the note's word tables with `ux-spec.md` sections 5 and 10. All equal;
  the only differences are the four added keys of (g) and (h), which the note labels as ours, and the dropped keys.
  A second script looked for « · » inside Arabic strings, «مورد», "supplier", plain «خامات», "materials", «محل»,
  cash on delivery, links, e-mail addresses and phone numbers: none.
- **Code:** about 100 citations read with the files open: `src/app.js` (33 places), `src/stock.js`,
  `src/accounting.js`, `src/ledger.js`, `src/wh-control.js`, `src/roles.js`, `src/plans.js`, `src/dispatch.js`,
  `src/notify.js`, `public/js/admin.js` (18), `admin-problems.js`, `admin-house-jobs.js`, `i18n-help.js`,
  `i18n.js`, `order.html`, `admin.html`, three style files, and the three tests named. Extra reading for fixes 2, 4,
  6, 7: `src/warehouse-routes.js`, `src/wh-issue.js`, `settleShelf`, `test/qa-5dec-pm.test.js:85-140`.
- **Pictures:** a script checked all 99 cited names in `img/`. Opened 28: r2-report, r3-step, r3-stepend, r4-usend,
  r5-opsend, r6-mug, r7-packs, r8-short, r8-shortend, r9-noneend, r9-refused, r11-error, r11-packs, r12-card-many,
  r12-card-shipped-one, r12-item-many, r12-email-answered-many (en), r12-email-shipped-many (ar), r13, r14-message
  (ar, en), r16-check (ar, en), r17-second, r18-step, r18-card, r18b, r18b-step. The other frames were not opened.
- **Not done:** nothing was run (no server, no tests); the statements in fixes 2 and 6 about what the server does
  today are from reading the code. No Playwright measuring: this is a check of the note, and the design itself was
  measured in `qa-verdict.md`. Context7 could not connect (proxy 403) and no library fact was needed.

---

# Re-check after the fixes (5 Dec 2026, evening)

**Verdict: CONFIRMED READY.** All 17 fixes are in and read right, the two parts equal `handoff.md` section for section, and every newly cited line is true in today's code except one number (L1). One condition, already ruled (22 c): open point 5 goes with Management's answer in it, and that answer changes more lines than the placeholder (listed below for both answers). Seven small leftovers, none blocking.

Read: `handoff.md` (471 lines), `handoff-1-customer.md`, `handoff-2-management.md`, `outside-this-design.md`, rulings 22 and 23. Code: `src/` and `public/` as last changed by `231ff6aa` (still so at HEAD `d7ff4104`), read only. Nothing edited but this file; nothing committed, pushed or posted.

## What is left

| No. | Where | The problem, and what it should be | Severity | Who |
|---|---|---|---|---|
| L1 | Open point 5 (`handoff.md:450`, part 2 `:288`) | "un-ships the whole order (`src/app.js:10388-10389`)": line 10388 is a closing brace. The comment is `:10389` and the code `:10390`. Write `:10389-10390`. | Low | UX designer (the note's author) |
| L2 | "Server" point 3 (`handoff.md:195`, part 2 `:97`) | `adminItemBase` is cited as `src/app.js:718-760`; it ends at `:762`. | Trivial | UX designer |
| L3 | "Server" point 2 and open point 14 (`handoff.md:191`, `:459`; part 2 `:93`, `:297`) | A tab left open from before the release is refused with `remake.refused`, which ends "press 'Make it again' and choose again": in that tab there is nothing to choose, so the person loops. Say that this one case (no `redoPieces` at all) answers with today's sentence `badRequest`, "Something in the request was not right. Please refresh the page and try again." (`src/i18n.js:31`). No new words. | Low | UX designer |
| L4 | Open point 12 (`handoff.md:457`, part 2 `:295`) | The proposed sentence is new words for a state that was not on the sheet. It says "not approved and not drawn" but not whose yes it waits for, so the main chat may build it as it stands. Add "needs Management's yes before it is built", or carry the sentence in the "send it?" question. (Also: the English has “…” inside “…”; the inner pair should be ‘…’.) | Low | Chief of staff decides which; UX designer writes the clause |
| L5 | Test list, part 2 (`handoff.md:412`, `:418`, `:424`, `:429`, `:435`; part 2 `:250`, `:256`, `:262`, `:267`, `:273`) | Each bold sub-head («**The biggest cases**», «**Money**»…) is followed at once by "8.", "12."…: GitHub starts a numbered list right after a text line only when it begins with 1, so tests 8 to 29 show as plain lines, not a list. Put an empty line after each sub-head. Numbers stay right either way. | Cosmetic | UX designer |
| L6 | Part 1's lead (`handoff-1-customer.md:3`) | "build parts 1, 2, 3 and 5 (the data; the field shared by her form and the dashboard; her form; her order page and e-mails)": the words in brackets are not in the order of the numbers (the shared field is part 5). It also does not say that "Pictures" is in both parts and "Wording rules this file keeps" in part 2. | Cosmetic | UX designer |
| L7 | "Checked before sending" (`handoff.md:468`, part 2 `:306`) | Says the note was checked once ("ready with fixes, 17 points, applied under ruling 22"). Add the re-check and ruling 23. | Cosmetic | UX designer |

Not checkable from the files: the second half of fix 3 (the "send it?" question to Management also carrying ruling 19 a's line) is the chief of staff's own message.

## The 17 fixes

| Fix | In? | Where it is now |
|---|---|---|
| 1 names lists and photo sets kept out | Yes | Part 1 second bullet (`item.merge`, `kind: 'photoset'`: true, `src/app.js:703`); parts 2, 4, 6, 10 states; "Server" points 1 and 2; the states table; tests 3 and 21 |
| 2 no `redoPieces`; item already moved | Yes | "Server" point 2 (five checks, 409 `remakePieces`); open point 14; reading 11; tests 19 and 20. `test/qa-5dec-pm.test.js:113` is as the note says. The dashboard's own check card does send `from` (`admin.js:5345`); the two the note names do not (`admin-problems.js:639`, `admin-house-jobs.js:855`): true |
| 3 open point 5 is Management's; "Outside this design" out | Yes | Open point 5 with its placeholder; the three items are in `outside-this-design.md` and nowhere in the note |
| 4 `tookFor` gates five more places | Yes | "Server" point 4, fourth bullet: `warehouse-routes.js:1594`, `:1625`; `wh-issue.js:97`, `:227`, `:258`; `wh-control.js:656`, `:677`: all true |
| 5 the `{list}` recipe | Yes | "Wording" lead: colour, space, size, «×n»; «، » / ", " between lines; «؛ » / "; " between colours, marked ours (reading 9); test 24 |
| 6 second report while a remake runs | Yes | Open point 12; states in part 6 and the states table |
| 7 where the 21 good ones wait | Yes | Part 10 and open point 13 (`settleShelf`, `src/app.js:6621-6631`: true) |
| 8 one dialog of three (as amended by 23 a) | Yes | Part 10 "Scope"; "Approved, not in this note" names both other places, their keys and lines (all true: `i18n-admin-house-jobs.js:105`, `:198-204`, `:210`, `:213`; `i18n.js:1866-1868`; `admin.js:2808`, `:5385`; `src/app.js:6832-6862`). It says "follows in the next note, with pictures"; "if Management wants" is gone. The refusal names `prb.a.remake` / `house.redo` |
| 9 the shipping card | Yes | "Changed since the pictures" (c): `src/app.js:9863-9878`, quote at `:9892`, one button `admin.js:2043`: true. Part 11: `again.*` singular (`i18n.js:2416-2421`), the row at `admin.js:3284`, `again.titleMany` marked ours |
| 10 shipped and delivered for several pieces | Yes | Part 3 point 3; `help.again.shippedMany`, `help.again.deliveredMany`, marked "ours, not drawn" (ruling 23 d) |
| 11 the dual on her page | Yes | "Wording" lead and `qty.piecesTwo` (`i18n-aftercare.js:128-130`, `:233-237`: true); part 3 point 4; test 5 |
| 12 the stock change by owner; the storekeeper | Yes | Open point 7 (`docs/handoff/warehouse.md:64`: true; `src/wh-house.js` exists; the Accounting chat's brief exists); "Today, in short" (the `warehouse` role holds only `wh…` rights: true); test 15 |
| 13 the charge line: hidden, `{house}`, packs | Yes | Part 6 point 7; open point 15 and reading 5 (ruling 23 c); test 13 |
| 14 `T.redoWhy` left out for `other` and before #334 | Yes | Part 8 point 3; reading 2; test 25 |
| 15 the slips | Yes | `tookFor` `:320`, `:326`; `qty.piece` `:128-130`; `formHtml` `:316-354`; "rulings 1 to 17, 19, 22 and 23"; "the head of `uiux/design-work` when posted"; "1,380, that is 23 × 60" (the test's own comment, `test/acct-remake-330.test.js:13`); `.qty-dot` in `aftercare.css:95`, loaded at `order.html:28`; "#326 … (except open point 11)" |
| 16 the QA line; where `remake.refused` lives | Yes | "Checked before sending"; the paragraph under the step's table (`src/i18n.js`; `admin-problems.js:587`: true) |
| 17 size | Yes | Two comments, nothing approved cut (ruling 22 g) |

## The two parts against `handoff.md` (script compare)

Split at every `##` and `###` heading and compared text for text. `handoff.md` has 33 sections and a lead.
- **Part 1:** 15 sections, all equal to the same section of `handoff.md`: "Changed since the pictures", "The cards as he read them", "Today, in short", "What to build" (the story), build parts 1, 2, 3, 5, "Wording" (lead), her words, both screens' keys, her e-mails, "Pictures", "Test list" > "Her side". Its lead is `handoff.md`'s lead (the decision, his yes, the table of cards, the order of authority) under two new opening lines.
- **Part 2:** 22 sections, all equal: "What to build" (the story), build parts 4, 6 to 11, "Server", "States and edge cases", "Wording" (lead), the three dashboard and maker tables, "Pictures", "What his yes also covers", "Our readings", "Test list" > Management's side, "Open technical points", "Wording rules this file keeps", "Checked before sending". Its lead is new (a map of part 1).
- In `handoff.md` and in neither part: nothing. In both parts on purpose: the story, the "Wording" lead (the `{list}` recipe), "Pictures", the "Test list" heading.
- **Standing alone:** the sections are the same text in all three files, so a cross-reference inside a section names the section ("Server" point 2, open point 12, part 10), not the comment; each part's lead says which sections are in which comment. I followed every cross-reference in both parts: each lands on a section that exists and that the lead places. Part 1 to part 2: open points 7 and 12 to 15, "Server" points 2 and 7, parts 4 and 6 to 11, "Approved, not in this note", `remake.whichPacks`. Part 2 to part 1: points (a) to (h), parts 1, 2, 3 and 5, the cards, "Today, in short", `remake.ofN`, `remake.packLine`, `remake.ofPacks.*`.

## Sizes

| File | Characters | Bytes | Room under 65,536 (bytes) |
|---|---|---|---|
| `handoff-1-customer.md` | 28,889 | 30,822 | 34,714 |
| `handoff-2-management.md` | 48,836 | 52,545 | 12,991 |
| `handoff.md` (not posted as one comment) | 73,461 | 78,943 | over |

Both parts fit with the footer, also after open point 5 is filled in (the longer of the two answers adds about 1,500 bytes to part 2 and 400 to part 1).

## Approved and asked

- **Nothing he approved is dropped.** R0 with its box: (a) "Server" point 4, (b) "Server" point 5, (c) approved and following with its dialog. R1: the check card built; the two other places and the who-pays question under "Approved, not in this note", "with pictures" (ruling 23 a). R2 there too. R3: part 8. R4: part 6 point 7 and part 10. Every line of "Your decision also covers", "Your yes also covers" and "Not drawn" has its place (the top line `q.help.back`, the 21 good ones, «بنحسب الحساب…», no part of a pack, no packaging line, Operations and Finance without the charge).
- **Nothing he did not approve is asked for as if approved.** Each addition is marked ours: the four keys of (g) and (h), `help.again.shippedMany`, `help.again.deliveredMany`, `again.titleMany`, `qty.piecesTwo`, «؛ », the server's refusals, packs in the charge line, the proposed sentence of open point 12 (see L4).
- **Placeholders:** two only: "Management's OK to send" (part 1 `:5`; repeated in part 2 `:5` as "(in part 1)") and open point 5's "Management's answer" (part 2 `:288`).
- **No secrets or customers' data:** no sign-in words, keys, web addresses, order links, phone numbers or e-mail addresses in either part. POD-1001, "Cairo Print House" and the prices are made up.
- **Wording rules:** no «مورد», no plain «خامات», no «محل», no cash on delivery, no «·» after an Arabic number in any word for the screen; "printer or workshop" throughout.

## Open point 5: the lines that change for each answer

Line numbers: `handoff.md` first, then the part. For either answer, open point 5 (`:450`; part 2 `:288`) changes: its title ("Management's to decide" becomes "Decided by Management", with the date), the placeholder becomes his words, the sentence "Until his answer is here, build today's rule, with the remade pieces named in today's lines." goes, and L1's number is corrected.

**If yes (a new piece of its own from the moment the order has shipped):**
1. **Open point 5** (`:450`; part 2 `:288`): the recommendation becomes the rule. `it.again` is set when the order has shipped (`o.shipment.shippedAt`), delivered or not (`src/app.js:10387` asks for `deliveredAt` today), and a remake with a reason no longer un-ships the order (`:10390`); an item set back by mistake, with no reason, un-ships it as today. It replaces QA #80's rule for the time before delivery, and the main chat's test that holds that rule changes: `test/problems-close.test.js:240-250` ("the order is simply made and shipped again: no separate new piece").
2. **Open point 3** (`:448`; part 2 `:286`): the last sentence ("A remake before delivery has no `it.again` today … see point 5") goes; `again.pieces` then covers every remake from «مشاكل العملاء».
3. **Part 3, point 4 and States** (`:91`, `:95`; part 1 `:95`, `:99`): a new state on her page, not drawn: the first parcel is still on its way while the new pieces are made. Today's `nowText` puts the new piece's line first (`public/order.html:290-291`), so her tracking line would read «بنعمل القطع الجديدة (…)» and no longer say the order is on its way. The UX designer must say which line shows; the chief of staff judges whether Management sees it first.
4. **"Changed since the pictures" (c)** (`:33`; part 1 `:37`): one clause: the card of its own now also comes for an order shipped and not yet delivered. No code change there (`src/app.js:9865` already asks only for `shippedAt`).
5. **Test list:** one more case beside test 16 (`:425`; part 2 `:263`): a remake of one piece while the order is shipped and not delivered: the order stays shipped, the piece has its own card, e-mail and delivery.
6. No change: (d), part 11, "Server", the words.

**If no (today's rule stays: before delivery the order is un-shipped and shipped again):**
1. **Open point 5** (`:450`; part 2 `:288`): the recommendation goes; the rule is today's, by Management's word.
2. **Open point 3** (`:448`; part 2 `:286`) and **(d)** (`:35`; part 1 `:39`): they must now say where the remade lines live when there is no `it.again`. Before delivery there is none, and `it.redo` is deleted at the check (`src/app.js:10438`), so after the check nothing would say which pieces go in the parcel.
3. **(c)** (`:33`; part 1 `:37`) and **part 11** (`:180`; part 2 `:82`): the order's own «طلبات جاهزة للشحن» card and its packing list (`src/app.js:9890-9892`, `admin.js:2077`) must show only the remade pieces for such an order (today: all 23, "so the packer packs them all"). That card comes only when no other item of the order is still marked shipped (`src/app.js:9882`); otherwise the piece is marked shipped from the order panel, as today.
4. **Part 3, States** (`:95`; part 1 `:99`): one more state: a remake before delivery has no «القطع الجديدة» card and none of the `help.again.line…` lines; her page and her e-mail are the order's own, as today (the order reads as not yet shipped, and "Your order has shipped" goes again when the pieces leave: read in the code, not run).
5. **Test list:** test 16 (`:425`; part 2 `:263`) adds the case: the order is un-shipped as today (`test/problems-close.test.js:240-250` still passes) and only the remade pieces are on the card and the packing list.
6. No change: "Server", the words.

---

# Last confirmation (ruling 25) (5 Dec 2026, 20:10 Cairo time)

**Verdict: CONFIRMED READY TO SEND.** Nothing left to fix. The only placeholder is "Management's OK to send" (part 1 line 5; part 2 line 5 repeats it as "(in part 1)").

Checked the note as it stands at `ca6752d3` (`handoff.md` 485 lines, `handoff-1-customer.md`, `handoff-2-management.md`) against the version I re-checked (`0c322957`), change by change, and each newly cited line against today's code (`src/` and `public/` still as last changed by `231ff6aa`; read, not run). `handoff-r2.md` not opened.

| Asked | Result |
|---|---|
| "If yes" 1: open point 5 as a rule | In (`handoff.md:464`; part 2 `:302`): "Decided by Management (5 Dec 2026, 19:56 Cairo time): yes", his words "1 to 7 do all the recommended" (as `owner-answers.md` records them), `it.again` from `o.shipment.shippedAt`, the un-ship kept only for an item set back by mistake. Lines true: `src/app.js:10387`, `:10389-10390`. `test/problems-close.test.js:240-250` named as the main chat's test that changes (also in "Server" point 9 and test 30) |
| "If yes" 2: open point 3's last sentence | Gone; replaced by "`again.pieces` covers every remake from «مشاكل العملاء»" (`:462`; part 2 `:300`) |
| "If yes" 3: her page while the first parcel is on its way | In as ruling 25 b, marked **not drawn**, no new words: part 3 point 4 and "States" (`:91`, `:95`; part 1 `:95`, `:99`), the states table, reading 12. `public/order.html:288-291` true |
| "If yes" 4: (c)'s clause | In (`:33`; part 1 `:37`); `src/app.js:9865` true |
| "If yes" 5: the extra test | Test 16's added sentence and new test 30 (`:435`, `:456`) |
| L1 to L7 | All in: `:10389-10390`; `adminItemBase` `718-763` (763 is right: my "762" was one short); the old tab answers `badRequest` (`src/i18n.js:31`, true) in "Server" point 2, test 20 and open point 14; open point 12's sentence "need Management's yes before they are built", inner quotes ‘…’; an empty line after each of the five test sub-heads; part 1's lead in the order of the numbers, with "Pictures" and "Wording rules"; "Checked before sending" names the re-check and ruling 25 |
| The two parts against `handoff.md` | Script compare again: part 1's 15 sections and part 2's 22 are text-equal to the same sections; nothing in neither |
| Sizes | Part 1: 29,966 characters, 31,950 bytes (33,586 bytes of room). Part 2: 53,369 characters, 57,157 bytes (8,379 bytes of room). Both fit with the footer |
| Nothing new unapproved | The one new block is "Server" point 9: what his yes of 19:56 needs in today's code (`orderStatus` `:360-368`, `notMadeYet` `:7063-7064` and `:7076`, `markShipped` `:6970-6977`, `sendAgainShipped` `:6987`, `orderTimeline` `:607-625`: all true). It adds no screen and no words. Everything else added is marked ours or not drawn |
| Secrets, customers' data, wording rules | None; scans clean |

---

# Confirmation after the live merge (6 Dec)

**Verdict: CONFIRMED READY.** No must-fixes. Four optional one-clause tidy-ups at the end; none changes what is built.

Checked by reading only: `handoff.md` (488 lines, read in full), `handoff-1-customer.md`, `handoff-2-management.md`, rulings 28, `owner-answers.md` (last two sections). Code: the working tree, which is the merged live tree (merge `8dc1446c` is in HEAD; `src/` and `public/` last changed by `77bc0b44`). Nothing run. Nothing edited but this file; no commit, push or post.

## 1. The code places after the merge

I opened every cited place in the eleven files asked for, not a sample: about 125 places. Each holds what the note says.

| File | Places opened | Result |
|---|---|---|
| `src/app.js` | 44 (among them `:381-389`, `:502-516`, `:519-524`, `:526-537`, `:720-765`, `:748`, `:5582-5607`, `:5655-5676`, `:6564-6574`, `:6775-6805`, `:6800-6802`, `:6941-6973`, `:7488`, `:9738-9753`, `:9760-9766`, `:9804-9819`, `:9806`, `:9833`, `:10254`, `:10321-10323`, `:10325`, `:10339-10350`, `:10351-10378`, `:10359-10360`, `:10362`, `:10370-10375`, `:10379`, `:10380-10389`, `:10413`, `:11969-11994`, `:12265`, `:12314-12331`, `:12332-12355`, `:12348-12354`) | All true |
| "Server" point 9 and open point 5 | `:10326-10331` (`it.again` at `:10328` asks for `deliveredAt`; the comment `:10330`, the un-ship `:10331`), `orderStatus` `:361-369`, `notMadeYet` `:7006-7007` and `:7019`, `markShipped` `:6913-6920`, `sendAgainShipped` `:6930`, `orderTimeline` `:606-624`, `:9806`, `:6941-6973`, `helpOf` `:502-516`; `test/problems-close.test.js:240-250` | All true |
| Open point 12 | `helpOf` `:502-516`; the branch at `:10351` (needs `printed` or `shipped`); the answer e-mail is today's passive one (`src/notify.js:1047`) | All true |
| Part 10: `paysField`, `inBrackets` | `admin.js:3224-3225` (`inBrackets`), `:3226-3232` (`paysField`, `role === 'owner'`, `house.paysHouseAny` inside the brackets), `:5350` (the title with `inBrackets`), `:5371-5380`, `:5384`; the key `house.redoAsk` is «إيه المشكلة فيه؟ {house}» (`i18n.js:1989`), `house.paysHouse` takes `{house}` with its brackets (`:1993`) | All true |
| `public/js/admin.js` (the rest) | `:11`, `:790`, `:1988-1993`, `:1991`, `:2027-2030`, `:2073`, `:2291`, `:2626-2630`, `:2681`, `:2838`, `:3233-3265`, `:3314-3317`, `:3316`, `:3570-3571`, `:4731`, `:5405` | All true |
| `src/notify.js` | `:93`, `:1010-1029`, `:1037-1065`, `:1047` | All true; both quoted sentences are letter for letter today's |
| `src/dispatch.js` | `T` `:107`, `whatsappTextMany` `:421-478` (several orders since #286: true), `emailBody` `:480` | All true |
| `src/i18n.js` | `badRequest` `:29`, the sentence as quoted | True |
| `src/accounting.js` | `:276-281`, `:313-318`, `:527-529` | All true |
| `public/js/i18n.js` | `:1813`, `:1861-1863`, `:2411-2416` | All true |
| `public/js/i18n-aftercare.js` | `:128-130`, `:223-227` | True |
| `public/order.html` | `:28`, `:120`, `:256-259` (the choice at `:258-259`), `:752` | All true |
| `public/css/styles.css`, `admin-orders.css` | `:1699`, `:2330-2337`, `:2334`; `:209-213`, `:498` | All true |
| Also opened | `src/stock.js`, `src/wh-issue.js`, `src/warehouse-routes.js`, `src/wh-control.js`, `src/ledger.js`, `src/roles.js`, `src/plans.js`, `i18n-help.js`, `admin-problems.js`, `admin-house-jobs.js`, `i18n-admin-house-jobs.js`, `i18n-gifts.js`, `help.css`, `aftercare.css`, `admin.html:571-611`, `test/qa-5dec-pm.test.js:113` | All true |

**What the note says the live build already did:**
- **#332:** the «سجّل إنها اتشحنت» button works from «الإنتاج» (`admin.js:3570-3571`), carries the piece's name (`data-name`, `:2073`), and the card of a remade piece shows no state pill (`g.again ? ''`): true.
- **#333 and commit `2035c412`:** today's one-piece words are exactly as quoted: `help.again.making`, `track.now.againMaking`, `help.res.remade`, `help.res.remadeDone` (`i18n-help.js:83`, `:88`, `:91`, `:94`), the answer e-mail (`notify.js:1047`) and the shipped e-mail (`:1021`); `test/notify-shipped.test.js:150` still refuses «عملنالك», «عملنا», “We made”.
- **#346:** «الحسابات» keeps such an order "shipped" (`accounting.js:527-529`): true.
- **#347:** `--tone-warn-ink` on `.jl-redo` (`admin-orders.css:498`) and `inBrackets`: true.

## 2. `remake.stillOut` (ruling 28 b)

- **His words:** the Arabic in the "Wording" row is letter for letter the line in `owner-answers.md`; the English is the same words, with the button's name in “…” as `remake.refused` writes it (the answers file has it in plain quote marks).
- **The seven places say one thing:** part 6 "States" (`handoff.md:134`), "Server" point 2 (`:190-191`, `:195`), "States and edge cases" (`:232`), "Our readings" 11 (`:405`), test 19 (`:444`), test 31 (`:459`), the "Wording" row and its paragraph (`:342`, `:362`), open point 12 (`:474`). Other pieces while a remake of that item is out: 409 `remakeStillOut`, `remake.stillOut` in the report's failure place, the problem stays open, no e-mail, the button stays. Every chosen piece already in that remake: 409 `remakePieces`, `remake.refused`. A request that mixes both, or asks for more of a line than the remake holds, is "other pieces" by "Server" point 2, and the sentence is then true. What is ours is marked ours (telling the two apart by `redo.pieces`; the line shown without opening the step; one parcel for two lots).
- **The two parts:** all of it sits in part 2; part 1 does not mention it and does not need to.

## 3. The six passive lines (ruling 28 a)

| Line | Reads right? |
|---|---|
| `help.again.lineMaking`: “Being made again: {list}” / «بتتعمل تاني: {list}» | Yes. It has no counted forms, and «بتتعمل» is right for one piece and for several (the pieces as a group) |
| `help.again.makingMany`: “They are being made again” / «بيتعملوا تاني دلوقتي» | Yes. Same plural as the approved `help.again.readyMany` «اتعملوا تاني وهيتشحنوا قريب» in the same row |
| `help.res.remadeMany`: “They will be made again and sent to you” / «هيتعملوا تاني ونبعتهملك» | Yes. The plural of today's «هتتعمل تاني ونبعتهالك» |
| `help.res.remadeDoneMany`: “Made again and delivered to you” / «اتعملوا تاني ووصلولك» | Yes. The plural of today's «اتعملت تاني ووصلتلك» |
| `track.now.againMakingMany`: “Your new pieces are being made ({pieces})” / «القطع الجديدة بتتعمل ({pieces})» | Yes. As today's «القطعة الجديدة بتتعمل» and the approved «القطع الجديدة اتعملت…» |
| The answer e-mail: “{pieces} of your {product} are being made again just for you ({list}). …” / «{pieces} من {product} بيتعملوا من جديد مخصوص ليك ({list}). …» | Yes. `{pieces}` carries the verb, as in the shipped sentence («… اتعملوا … واتشحنوا …») |

- **No active form is left in a customer line.** Searched both parts for «بنعمل», «هنعمل», «عملنا», «نعمل», “We make / made / are making / will make”: the only hits are the note describing what the pictures still show ("Changed since the pictures" (b); part 3 "Pictures"), the test's refused words, and the dashboard's own title `prb.remakeAsk` «نعمل … تاني؟» (the team's, today's).
- **Every quote elsewhere matches:** part 3 point 3 («… بيتعملوا تاني دلوقتي»), point 4 and "States" («القطع الجديدة بتتعمل (…)»), open point 12 (the "being made again" e-mail).

## The rest

- **The OK line:** filled, with the same facts in all three files (6 Dec 2026, 00:00 Cairo time; question 8; "Yes for 8 and 9"); part 2 adds "(in part 1)". No placeholder is left in either part.
- **The three R2 lines** (the table's row, "Not part of this file", "Approved, not in this note"): each says the picture is approved (5 Dec 2026, 19:56) and the build note follows once he says "send it".
- **The two parts against `handoff.md`:** script compare again: part 1's 15 sections and part 2's 22 are text-equal to the same sections; nothing of `handoff.md` is in neither. Each lead maps the other part.
- **Sizes:** part 1: 32,170 characters, 34,404 bytes. Part 2: 57,909 characters, 61,765 bytes. Both under 60,000 characters and 62,000 bytes; part 2 has 235 bytes to spare under 62,000 (3,771 under GitHub's 65,536), so the tidy-ups below must stay short.
- **Secrets and customers' data:** none (no sign-in words, web addresses, order links, phone numbers or e-mail addresses).
- **CLAUDE.md wording:** «المطبعة/الورشة» and "printer or workshop" throughout; «الخامة السادة» only for blanks, production supplies never named; prepayment only ("a remake never asks the customer for money"); nothing in house.

## Optional (not blocking; the author's, one clause each)

1. **The OK line** (`handoff.md:3`; part 1 `:5`; part 2 `:5`) quotes the question as "Send the remake build note (R1, R3, R4) to the main chat?"; `owner-answers.md:31` records it as "(R0, R1, R3, R4)". Only the chief of staff knows the words put to him: make the quote match them.
2. **The order of authority** (`handoff.md:23`; part 1 `:27`) lists rulings "1 to 17, 19, 22, 23 and 25", but the text now cites ruling 28 (a and b). "Checked before sending" (`:485`; part 2 `:323`) also stops at ruling 25.
3. **Part 6 "States"** (`handoff.md:133`; part 2 `:35`): "a tab left open from before the release: the server refuses the same way". Same place, but its sentence is `badRequest`, not `remake.refused` ("Server" point 2, test 20).
4. **Test 31** (`handoff.md:459`; part 2 `:297`) says the press is answered 409 `remakeStillOut`; part 6 says that in this very case the screen shows the line at once, without opening the step. Both hold (the server answers 409 whenever it is asked), but "asked directly" in the test would stop a tester looking for a 409 the screen never sent.

---

# Check of the second note (6 Dec)

(Written as I go; the verdict is at the end of this section.)

Checked by reading only: `handoff-r2.md` (621 lines), `handoff-r2-1.md`, `handoff-r2-2.md`, as committed in `8a109d0a`. Code: the working tree, `src/` and `public/` last changed by `77bc0b44`.

## Sizes and the two parts (script compare)

| File | Characters | Bytes |
|---|---|---|
| `handoff-r2-1.md` (Part A) | 56,382 | 60,527 |
| `handoff-r2-2.md` (Part B) | 31,032 | 33,084 |
| `handoff-r2.md` (complete) | 85,614 | 91,733 |

Both parts are under 60,000 characters and 62,000 bytes. Part A has 1,473 bytes to spare under 62,000.

Split at every heading: part 1's 32 sections and part 2's 16 are text-equal to the same sections of `handoff-r2.md`, with two intended differences: part 1's "What it does not cover" names "part 2 (`handoff-r2-2.md`)" where the complete file says "Part B below", and Part B's `##` heading is part 2's title. Nothing of `handoff-r2.md` is in neither part.

## Code places (point 2): all true

Every place the second note cites was opened in today's tree (site files last changed by `77bc0b44`). All hold what the note says. Opened:

- `src/app.js`: `:393`, `:413`, `:433`, `:788`, `:875-876`, `:878-892` (`:886`), `:916-917`, `:1529`, `:1595-1606`, `:2174-2188`, `:2265-2271`, `:2277-2317` (`:2284`), `:2522`, `:2563`, `:3272-3292`, `:3358-3371`, `:3511-3517`, `:3519-3539`, `:5582-5607`, `:5672`, `:6775-6805` (`:6779`, `:6781`, `:6782`, `:6790`, `:6791`, `:6793-6796`, `:6801`), `:9760-9766`, `:10325`, `:10339-10350`, `:10351-10378`, `:11969-11994`, `:12031`, `:12036-12043`, `:12268`, `:12299`, `:12316`, `:12326`, `:12340-12344`, `:13048-13070`.
- `src/products.js:1295`, `:1314`, `:3927-3928`; `src/merge.js:128-132`, `:135-138`, `:231-232`, `:247-255`, `:279`; `src/plans.js:27-30`, `:99-103`, `:109-113`, `:120-129`; `src/dispatch.js:126`, `:141`, `:144`, `:203`; `src/roles.js:193`, `:209`; `src/stock.js:339-350`.
- `public/js/admin.js:1030-1036`, `:1115`, `:2645-2651`, `:2658`, `:2666`, `:2681`, `:2838`, `:2840`, `:2844`, `:2847`, `:4904-4908`, `:5350`, `:5405`, `:5413`; `public/js/admin-house-jobs.js:553`, `:554`, `:593`, `:806-827`, `:844-856`; `public/js/i18n-admin-house-jobs.js:105`, `:198-204`, `:210`, `:213`; `public/js/i18n.js:486`, `:1017`, `:1861-1864`, `:1868`, `:1988-1989`, `:1992-1995`, `:2175`; `public/js/i18n-help.js:23`, `:316-354`; `public/css/help.css:108`; `public/order.html:122`; `public/account.html:212`; `docs/handoff/editor.md:60`.

`src/merge.js` is said as ruling 27c in all four places (lead, part 8 point 2, "Server" point 4, open point 3): the «editor» chat's file, asked with an issue.

One figure has no place cited and I could not place it at first: Part B "Server" point 13, "An item may have up to 80 lines". It is true (`src/app.js:2199`, `q.length > 80` → `qtyBad`); see should-fix S4.

## Against what Management approved (point 1): established so far

- Word tables (tick list and her form `help.*`; step, queue and check `remake.*`; the maker's message `T.redoNames`, `T.redoPhotos`, `file.redoNames`, `file.redoPhotos`; Part B's `hj.bad.notePieces`, `hj.bad.notePlanPieces`, titles and buttons): every row equals `ux-spec.md` sections 11.4, 11.5, "Wording after the frames", 12.6 letter for letter (script compare).
- `cards-r2.md` and `cards-r1b.md` are quoted whole and unchanged (only the heading level and the pictures list are shortened).
- Part B does not claim a new yes: its lead says the 20:10 showing "is not a new yes, and no answer to it is recorded". Agrees with `owner-answers.md` (no answer to cards-r1b) and ruling 27d.
- All 62 frame names the note cites exist in `img/`.

## Agreement with the first note (point 3): established so far

- Numbering continues and nothing collides: Part A parts 1–10, "Server" 1–6, readings 1–6, tests 1–21, open points 1–8; Part B "Server" 7–15, readings 7–11, tests 22–38, open points 9–15. The first note's own numbers that the second cites (its parts 1–11, "Server" 1–9, tests 1–31, open points 1–15) exist as cited.
- The two refusals (ruling 28b) read the same as the posted note: 409 `remakePieces` → `remake.refused`, 409 `remakeStillOut` → `remake.stillOut`, told apart by the running remake's pieces; Part B says `remakeStillOut` never comes from the two dialogs.
- `badRequest` for a request with no `redoPieces` from an old tab: same in both.

## More that was compared (points 1 and 3)

- The note's 43 table rows against the mock's own word table (`mock/pieces-shared.js:99-118`, `mock/g-r26.js:17-23`, `mock/g-r30.js`): equal letter for letter, Arabic and English. `help.namesGone` is in the spec's table only (no frame). `remake.rowTicks`, `T.redoNames` and `T.redoPhotos` are drawn as filled-in samples, and the samples equal the note's.
- Today's words Part B says are untouched (`hj.bad.*`, `plan.redo*`, `house.redo`, `house.redoAsk`, `house.pays*`) equal `public/js/i18n.js` and `public/js/i18n-admin-house-jobs.js` as they stand.
- The names files' other brackets («(PDF بعلامات القص)», «(ZIP، ملف PDF لكل اسم)», «(قائمة CSV)», «(الأسماء بس، ZIP صور PNG)») equal `src/app.js:12040-12041`.
- The passive lines (ruling 28 a) are the first note's words letter for letter: `help.again.lineMaking`, `help.again.makingMany`, `track.now.againMakingMany`, the answer e-mail and the shipped e-mail. The active words stay only where the card and the pictures are quoted (card step 6, `r23`), and both places say so ((f); "Pictures that differ" 11).
- Every cross-reference to the first note holds as posted: its part 6 points 6 and 7, parts 7 to 11, "Server" points 2, 4 (second line), 6, 8 and 9, reading 5, tests 3, 21 and 30, open points 5, 6, 8, 9, 10, 12, 13, 14 and 15, "Changed since the pictures" (b), and the second line of "Approved, not in this note" (the one Part B lifts).
- `qa-verdict-r2.md` (15 issues, re-confirmed pass), `qa-verdict-r30.md` (3 issues, re-confirmed pass) and `ds-consistency.md` (R2 frames; r30–r38): each fix that touches the build is in the note (the copies rule; «أسماء»; the pre-fill and "starts at 1"; the names gap; names never break mid-name; «، » between Arabic names in an English line; «شيل الكل» in `--ink`; her note in `.help-about`; «كلهم» on photos gives every copy; the three families of titles; the charge line only with the pieces field; the hint hidden in A for a plan's job; the "Not drawn" list).
- The frames `r29-noneend-ar-360` and `r30-ar-360` were opened to settle two points below.
- The date and time of the first note's posting (6 Dec 2026, 00:12 Cairo time) is as `owner-answers.md:39` records it. The `remake.stillOut` answer (6 Dec, 00:00) is as recorded.

## Scans (point 4)

Both parts: the only placeholder is "Management's OK to send" (part 2 points to part 1). No links, e-mail addresses, phone numbers, keys or sign-in words. The only order number is the made-up POD-1003. «مورد» appears only in the wording rule; no plain «خامات»; no «محل»; no cash on delivery; nothing made in house or ahead of an order; no «·» beside Arabic digits; «أسامي» only in "never «أسامي»". No customer line says we make it, in either language, outside the quoted card and the descriptions of `r23`.

## Must-fixes (two, one clause each; both also in `handoff-r2-1.md`)

**M1. "States and edge cases", row "Nothing ticked": the step's sentence is said two ways.**
- What is wrong: the row says "The step: `remake.noneNames` / `remake.nonePhotos`; the button keeps «اعملها تاني» and pressing it shows the same sentence (`r29-none`)". "The same sentence" reads as `remake.noneNames`. Part 6 point 6 says the press shows `help.pickNames` / `help.pickPhotos` above the buttons, and that is what is drawn: in `r29-noneend-ar-360` the note line reads «لسه ما اخترتش ولا اسم من ٦٠» and the red line above the buttons reads «اختار اسم واحد على الأقل.» (`mock/g-r2.js:47`).
- It should say: "The step: the note reads `remake.noneNames` / `remake.nonePhotos`; the button keeps «اعملها تاني»; pressing it shows `help.pickNames` / `help.pickPhotos` above the buttons and the dialog stays open (`r29-none`, `r29-noneend`)".

**M2. Part 2 (her form), "States", first line: "with today's retry" names something that does not exist.**
- What is wrong: "`help.namesGone` … in the field's place with today's retry". Her sheet has no retry for a list today. Its only retry is for a photo that failed to upload (`help.retryOne` «ابعت الصورة تاني», `help.retryMany`, `public/js/i18n-help.js:68-69`, used at `:308`). The spec's row says "`help.namesGone` … + «حاول تاني»" (`ux-spec.md:500`) and gives no key for a button; the sentence itself already ends «حاول تاني.».
- It should say one of two things, and say it is ours and not drawn: (a) no button: "in the field's place; picking the item again asks for the list again" (no new word; my recommendation); or (b) a button, with its own key and words, which then joins the list of words Management has not seen. The same line is needed for Management's step (part 6 "States": "the button is off"): say how the team tries again (closing and opening the step).

## Should-fixes

**S1. Part 3, the tracking-line table: the one passive line with no mark at its own place.** The rows «القطع الجديدة بتتعمل (اسمين)» … are passive (ruling 28 a) and (f) names the key, but the table itself carries no mark, while the item's line and the answer e-mail beside it do ("passive: (f) above"). The spec's "Settled for the build note" still shows the active «بنعمل القطع الجديدة (اسمين)» for these rows. Add "(passive: (f) above; the spec's example is the earlier active form)" to the table's lead.

**S2. "Server" point 1: the refusal of her pick has no name.** It says "Refused with 400" and that the sentence carries the words of `help.pickNames` / `help.pickPhotos`, "as `problemPieces` carries its words in the first note". Say whether the answer is the first note's `problemPieces` with these words for a names list or a photo set, or a new answer whose name is the main chat's. As written the main chat cannot tell.

**S3. Part B, "Server" point 13 and the "States" row "The biggest case": "80 lines" has no place and no "not drawn".** It is true: `src/app.js:2199` refuses more than 80 quantity lines (`qtyBad`). Add that place to point 13 (every other figure in the note has one). In "States", say the case is not drawn at 80: the frames show the 23-shirt order's 10 lines (`r32-top`, `r37-top`), and the spec's section 12.4 has no such row.

**S4. Part B, "Pictures", first paragraph: "each frame carries the caption «لو ده حصل في أول فحص» … outside the screen".** No frame carries it (`r30-ar-360` opened; `notes-G.md:264`: "for the card writer, not drawn in the frame"). It is on the card, once (`cards-r1b.md`, the "After" line and the sheet builder's caption line). Say: "the frames carry no caption; the card and its sheet say «لو ده حصل في أول فحص» / “If this happened at the first check”". Point 7 below it ("The caption is not part of any screen") then stands.

**S5. Part 6 point 4 and part 9: the brackets round the list are the field's, not a key's.** «هتتعمل تاني: اسمين من ٦٠ (منى سامي، يوسف عادل)» is given as `remake.total`, whose words (the first note's) end at «من {of}». Add "the list follows in brackets, added by the field (`listOf`, `mock/pieces-shared.js`), as drawn". The same for `remake.totalRemade` in part 9.

**S6. Sizes after the fixes.** Part A has 1,473 bytes to spare under 62,000. The filled OK line adds about 115 bytes over the placeholder (the first note's was 189 bytes), and M1, M2, S1, S2 and S5 add a few hundred more. Count Part A again after the edits, characters and bytes.

Nothing else: no claim of a new yes for cards-r1b; nothing approved is left out; nothing unapproved is given as approved.

## Point 5: the words Management has not seen in any picture (the complete list)

What he was shown: the R2 sheet's six frames (`r20-ar-360`, `r22-ar-360`, `r24-ar-360`, `r26-names-ar-360`, `r27-ar-360`, `r23-ar-360-scrolled`) with the card's text (`cards-r2.md`), and, at 20:10, four frames (`r30`, `r31`, `r33`, `r34`, each `-ar-360`) with `cards-r1b.md`. All Arabic, phone width. The author's five (`help.namesGone`, `help.tickedAll`, `remake.totalAll`, the other names files' labels, the counted forms) are right and are items 1, 2, 3, 9 and 7 below. The list is not complete; these are missing from it.

**A. In no frame at all (new words, or approved words in a form never drawn)**

Part A (names lists and photo sets):
1. `help.namesGone` «معرفناش نفتح قائمة الأسماء. حاول تاني.», on her form and (ours) in Management's step; and a retry button's words, if M2 is settled with a button.
2. `help.tickedAll` «اخترت الـ٦٠ كلهم».
3. `remake.totalAll` «هتتعمل تاني: الـ٦٠ كلهم».
4. `help.pickPhotos` «اختار صورة واحدة على الأقل.» anywhere; `help.pickNames` on her own form (it is drawn only in Management's step, `r29-noneend`).
5. `remake.nonePhotos` «لسه ما اخترتش ولا صورة من ٣٦».
6. `help.noPhotoMatch` «مفيش صورة بالرقم ده.».
7. The counted forms: the band's title `remake.checkNames.one`, `.few`, `.many` and all four `remake.checkPhotos.*` (only «إعادة: افحص الاسمين دول بس» is drawn); the total, the button `prb.remakeOkN` and the toast `prb.done.remadeN` in one, few and many, for names and photos (two is drawn); her tracking line `track.now.againMakingMany` in every form, with «صورة واحدة (نسختين)».
8. Photos after Management's step: the queue row `remake.rowTicks` «يتعاد: صورتين من ٣٦ (٧، ١٢)», the band's `remake.photosLine` «الصور: ٧، ١٢», the check dialog for photos, `remake.totalRemade` counted in photos.
9. The other names files' labels: «الأسماء اللي تتعاد (PDF بعلامات القص)», «… (ZIP، ملف PDF لكل اسم)», «… (قائمة CSV)», «… (الأسماء بس، ZIP صور PNG)», and their English.
10. The maker's message beyond the two samples: more than 10 names («و{n} كمان»); a photo's copies in its bracket «١٢ (١٣ × ١٨ سم، نسختين)»; the same lines in the e-mail to a printer or workshop.
11. A photo's copies bracket anywhere: «١٢ (نسختين)» in her chosen line, her card, the lists (drawn: photo 12 at 1 of 3, so no bracket shows).
12. Her side after her form, for names and photos: the card «القطع الجديدة» with a list (`help.again.row`), the report's answer `help.res.remadeMany`, the tracking line, the answer e-mail and the shipped e-mail, `help.again.lineReady.*` and `help.again.lineShipped.*` with a list; for photos also her report card `help.photosLabel` «الصور: ٧، ١٢» and the item's line «بتتعمل تاني: الصور ٧، ١٢» (`remake.photosList`).
13. The passive form of the six lines of ruling 28 a: he saw «بنعمل تاني: …» (the card and `r23-ar-360-scrolled`); the build is «بتتعمل تاني: …», «بيتعملوا تاني دلوقتي», «القطع الجديدة بتتعمل (…)», «… بيتعملوا من جديد مخصوص ليك (…)». His rule, not a picture.
14. «مشاكل العملاء»: the row naming her ticks, the facts row `prb.d.pieces` «فيها المشكلة: منى سامي، يوسف عادل» / «فيها المشكلة: الصور ٧، ١٢», `prb.piecesNone` in a names step.
15. The new parcel's card and box on the dashboard with `remake.namesLine` / `remake.photosLine` and the list in brackets (part 10).
16. A first check of a names list: every row, and the row's `remake.rest` «سليم ٥٨ من ٦٠، والباقي بيتعاد».
17. `remake.before.*` (a second remake) in a names or photos step.
18. The charge line counted in names or photos with an amount («علينا إحنا»), and its two-price bracket for two photo sizes (the maker-pays line is the one drawn).
19. A names row with a pack («باكو ١٠٠ كارت») and one with a size and colour («M، أسود»).
20. The refusals for names and photos: `remake.refused`, `remake.stillOut` (his words of 6 Dec, by text) and the server's sentence for her refused pick.
21. English, everything but her names form (`r21`) and the maker's two messages (`r26-…-en`): her photos form, her card and lines, Management's step, the queue row, the band, the check.

Part B (the two dialogs):
22. The six states the note lists as not drawn: B as Operations; B with nothing chosen (`plan.redoAsk`, then `remake.pickOne`); all chosen in A and B («… ٢٣ قطعة من ٢٣»); a names list or a photo set in A and B; faulty again in A and B (`remake.totalRemade`); the server's refusal (`remake.refused` naming «فيها مشكلة»; and `ownerOnly` now reaching dialog A).
23. After saving in dialog B: the cell's `remake.row` and `remake.rest` beside `plan.redoneFor` (reading 11).
24. `house.paysHouseNoBlank` inside dialogs A and B (the sample's shirts and mug take a blank of ours, so `house.paysHouse` is drawn).
25. A part of one piece in a plan (today's `hj.bad.notePlan` with the radio added) and one piece in dialog B.
26. The biggest case, 80 lines.
27. English of dialog B (`r34`, `r35` are Arabic).

**B. Drawn in a frame, but not on a sheet he was shown and not quoted on a card**

28. Every English word of this note (`r21`, `r26-names-en`, `r26-photos-en`, `r38`, `r38-plan`), except the two forced notes, whose English was on card R1b.
29. Management's step for photos (`r25`): «أنهي صور تتعمل تاني؟», «العميل اختار: الصور ٧، ١٢», «هتتعمل تاني: صورتين (نسختين) من ٣٦ (٧، ١٢)», «اعمل صورتين تاني».
30. The maker's message for photos (`r26-photos-ar`): `T.redoPhotos`, `file.redoPhotos`; and `file.redoNames` «الأسماء اللي تتعاد (PDF، صفحة لكل نسخة)» (the card says only "a file with only those two names").
31. The queue row and the band (`r28-row`, `r28-band`): «يتعاد: اسمين من ٦٠ (…)», «إعادة: افحص الاسمين دول بس», «الأسماء: منى سامي، يوسف عادل».
32. The check with one ticked (`r27-one`): «هتتعمل تاني: اسم واحد من الـ٢ اللي رجعوا (منى سامي)».
33. The states of `r29`: `help.noNameMatch` «مفيش اسم بالكلام ده.», `help.pickNames` in the step, «لسه ما اخترتش ولا اسم من ٦٠», «اعرض ١٠ كمان», and the number carried by a name that appears twice («أحمد علي #١٢»). («دوّر على اسم», «كلهم فيهم المشكلة», «شيل الكل» and the rows' «#٣» are on the sheet: `r20`, `r24`, both opened.)
34. Her report card with «الأسماء: …» and «بنعملهم تاني دلوقتي» (`r23-ar-360`, the top; the sheet showed the scrolled half, the item's line).
35. Part B: Operations (`r32`), one mug (`r36`), both errors together (`r37`), the 1366 px view (`r35`).

None of 1 to 35 breaks an owner's rule or reads against what he approved; they are the spec's words, or ours and marked so in the note (readings 1 to 11), except where S1 to S5 above ask for a mark.

## Verdict (second note): READY WITH FIXES

(Scope after the coordinator's change of plan, 6 Dec 00:28: points 1, 3, 4 and 5. Point 2, the code places, was already done when the change came and is kept above as found; no code place was opened after it.)

Two must-fixes, one clause each, both in Part A (`handoff-r2.md` and `handoff-r2-1.md`): M1 (the "Nothing ticked" row says the step's sentence two ways; the frame shows `help.pickNames`) and M2 ("today's retry" for `help.namesGone` does not exist). Six should-fixes (S1 to S6). Everything else holds: every cited code place is true in today's tree; every drawn word equals the spec's tables and the mock; the two cards are quoted whole; Part B claims no new yes; `src/merge.js` is said as ruling 27 c; the keys, answers, numbering and the two refusals agree with the first note as posted; the two parts equal the complete file and each stands alone; both are under the limits; no secrets or customers' data; the owner's wording rules hold. The list for point 5 is above: the author's five are right, and 30 more are added.

I did not edit the notes, `src/` or `public/`; no commit, push or post; nothing was run but read-only scripts over the files.
