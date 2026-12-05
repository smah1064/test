# Rulings: «اعملها تاني» by piece (#337)

Chief of staff, 5 Dec 2026.

1. Picture 2 is already decided. Management's decision on #330 (5 Dec 2026, 15:43 Cairo, posted by the main chat): the
   customer picks which pieces, and how many, have the problem; Management picks which and how many to make again;
   only those go back to «الإنتاج» and to the printer or workshop, and only they are charged. Not asked again. The
   spec's J1 (her form) and J2 (Management's step, filled in from her pick) both stand.
2. The questions for Management are the spec's four (Q1 the same step at the check and at «عند المطابع والورش»; Q2
   names lists and photo sets, a or b; Q3 the printer's or workshop's message says it is a remake; Q4 the charge shown
   before pressing, to Management and Finance only).
3. Blanks: today a remake records every blank of the item as waste and takes all of them again (23 for one bad
   shirt). After: only the remade pieces' blanks. This is part of "your yes also covers", and a fact for the build
   note. It is told to Management on the sheet; it goes to the main chat only with his OK, as everything does.
4. Packs (cards, stickers) are remade as whole packs: my brief's assumption, not Management's words. The card says it
   under "your yes also covers" so he can object.
5. r18 (the step at the check, Q1) is drawn now, so he sees it before he answers.
6. The code was read at `f4ae39f` in a separate read-only copy (`scratchpad/live`); designers run their local servers
   from that copy, never from the working tree (one release behind) and never edit it.
7. Operations never sees «علينا إحنا» or any amount; frames signed in as Operations show that (r5).
8. Wording: «المطبعة أو الورشة» for the maker; «خامة سادة» for the blank; «الإدارة», «العميل».
9. After the design-system check (ds-check.md): the piece stepper is one new dialog field (`.ask-pieces`) that reuses the look of the shop's `.qty-step`, 44 px at every width, the number as an `<output>`, `dir="ltr"` on the stepper only; the same look on the customer's form. The rows area scrolls by itself (about 40vh) so the dialog's buttons stay in view with ten lines on a phone. «من ٤» sits under the line's name at 360. "None picked" shows inside the open dialog; a server refusal shows in the report panel after the dialog closes. The remake band on the check card is the neutral note with info-tone pills (no amber, no red).
10. Three designers: G draws Management's step (r1–r9) and owns the shared seed data and the shared stepper mock; F draws the customer's side and the printer's or workshop's message (r10–r12, r14); H draws the queue row and the check (r13, r15–r18). All frames use the same sample order so the sheet reads as one story.
11. The sample story: order POD-1001 (a Classic T-shirt of 23 pieces in 10 colour × size lines, a mug, 2 packs of 100 cards), made at a sample printer, delivered; the made-up customer reports one black M shirt with a hole. Today's code cannot store her pick, so «أسود M ×١» is injected in every frame.
12. The mock scripts hold no sign-in words: the local test sign-ins made up for the scratch data are read from the environment (MOCK_MGMT_PW, MOCK_OPS_PW); their values live only in the scratch folder. They never existed on the live site.
13. Designer G's decisions stand: the dialog's two buttons stick to its foot and the rows scroll (ten lines need more than a phone's height); with nothing picked the button keeps today's «اعملها تاني»; «من ٤» has its own column on a computer; Management sees a charge line also when the printer or workshop pays («الحساب: مفيش…»). Designer H's stand too: the queue row and the check card show only the remade line's chip; the queue row keeps today's amber «يتعاد» line; r18's button keeps «فيه مشكلة: يتعاد».

14. **After the consistency check (5 Dec, about 17:05 Cairo): consistent with fixes; all fixes accepted.** The pieces field is one shared piece in all three places (customer's form, Management's step, the check). Deliberate differences that stay: on the customer's sheet the rows do not scroll on their own and «من ٤» sits beside the name on a computer; her error sits inside the field, Management's in the dialog's foot; her form has no total line. Made one: focus ring, colour dot, legend weight, hint colour, the stronger zero, and the dialog that keeps to the screen with its two buttons stuck at the foot (G's rule, used by r18 too). r18's hint about the customer's pick is dropped (no customer pick at the check). The remake band reuses the existing note and pill, with no new class. r14's legend says «المطبعة / الورشة». The queue row stays as H drew it (the live row's own classes).

15. **After the QA verdict (5 Dec, about 17:10 Cairo): pass with fixes; all must-fix items accepted.** The UX designer settles them in a new section of the spec, then the three designers re-shoot. Rulings: (a) the server's refusal gets its own sentence, in today's place; (b) the English total is future, like the Arabic; (c) the customer's page names the pieces being made again, never the whole item; (d) ruling 7 reworded: the check band shows who pays as a label with no amounts to whoever checks (the brief asks for it there); Operations still cannot choose «علينا إحنا» in the step and never sees a charge; (e) one timeline and one second-remake story for all frames; (f) cards made on paper are production supplies, not blanks: the words follow the owner's rule of 3 Dec; (g) the sheet states plainly, outside the questions, what follows from Management's decision of 5 Dec (only the remade pieces' share becomes waste; packs remade whole; «عند المطابع والورش» asks who pays under Q1); (h) the brackets around the printer's name splitting at 360 is today's code, to raise with the main chat only with Management's OK.

16. **The spec's section 10 (changes after the QA verdict) stands, with these choices:** r18b is drawn (the first check: 2 of 23 faint, the rest fine), because the faulty-again case has one piece and cannot show Q1's main point; r18 becomes the faulty-again case. One heading family on the customer's form («كام واحدة فيها المشكلة؟» for size lines and one line, «كام باكو فيه المشكلة؟» for packs). The queue row does not show who pays (the check band does). No packaging line: a remake never touches packaging. The `blanksOurs` flag the wording needs does not exist today; it goes in the build note for the main chat.

17. **After the QA re-confirmation (pass with fixes; the design itself is right): all R-items accepted.** On the sheet: the box "Follows from your decision of 5 Dec; say if not" and "Your decision also covers" move to R0's first page, right after the six steps (they were on page 15 of 15). R0 is cut to about six pages: the six steps' before and after pairs plus the Operations view (`r5-opsend`), packs (`r7-packs`), the refusal (`r9-refused`) and several pieces on her page (`r12-item-many`); everything else is listed by name only, and the computer twins stay in the folder, off the sheet (they were unreadable on a phone). R4's pictures are the step scrolled to its foot, where the charge line is in view. Captions «عينة: ٣ قطع», «عينة: ٥ مجات» and «لو ده حصل في أول فحص» sit on the pictures themselves. The total in the faulty-again step is reworded by the UX designer (no "1 piece of 1"); the box's item (a) speaks of blanks only. The shipped card's doubled courier line is fixed by designer F. The amber of the queue row's redo line (4.2:1) is today's colour and stays a should-fix for the design-system file, outside this sheet.

## 18. R2 (names lists and photo sets), after Management's yes and the design-system check (5 Dec 2026, 19:08 Cairo time)

Management said yes to R2 ("A. Yes for all…"). Its picture comes before any code. Rulings on the check's five points:

a. **Tick lists scroll by themselves on her sheet** (50vh), with the search, «كلهم فيهم المشكلة» and the chosen line
   outside the box. Ruling 14 (her rows do not scroll on their own) stays for the counter field only.
b. **The photo thumbnail is 52 px** (today's size), not 64; the copies stepper sits on a second line and shows only
   when the row is ticked.
c. **A long name is two lines until ticked, and in full when ticked.** No tap-to-reveal.
d. **Management's step shows one note:** the total with the names after it and «شيل الكل». The chosen line is hers only.
e. **Designer G owns every new shared rule** (`.ap-tick`, `.ap-thumb`, `.ap-search`, `.ap-more`, `.ap-chosen`,
   `.ap-clear`, `.ap-all`, `PiecesMock.buildTicks()`), adds them first and writes `PIECES-READY-R2`; designer F
   links them.
f. **A ticked photo with several copies starts at 1 copy** (the UX designer's choice). It is shown on the sheet and
   said in one line; not a separate question.
g. The gap in today's code (the dashboard gets a names list only before the item ships, and only the first 200) goes
   in the build note.

## 19. The build note (handoff.md), two forced choices ruled (5 Dec 2026, 19:23 Cairo time)

a. **The shipped e-mail's sentence stays passive**, as QA #333 made it on the live site this afternoon (its test
   refuses «عملنالك» / "We made"), because nothing is made in house (Management, 3 Dec). The picture
   `r12-email-shipped-many` shows the older active words; the note says so. Management is told in one line when we
   ask "send it?".
b. **The maker's WhatsApp message names the problem's kind only**, as the approved picture r14 shows. Her own note
   stays for the team (queue row, report) and does not go to the printer or workshop.
c. One order for the charge line: below «على حساب مين؟», as r3, r4 and r8 show. r18 and r18b show it above; the note
   says the build follows r3.

## 20. R2 wording after the frames (5 Dec 2026, 19:27 Cairo time)

The UX designer's list "Wording after the frames" (spec section 11, end) stands: Management's legend asks what to make
again (`remake.whichNames`, `remake.whichPhotos`), the photos hint names them («العميل اختار: الصور ٧، ١٢»), photo
12's stepper shows 1 in r22, and the rest is kept. One more ruling:

- **The plural is «أسماء» / «الأسماء» everywhere, as the site says today** (`buy.names.*`, the maker's message, the
  file labels), never «أسامي» beside it on one screen. So: «أنهي أسماء فيها المشكلة؟», «أنهي أسماء تتعمل تاني؟»,
  «الأسماء: …». The frames that show the word are re-shot in the same round as the legend change.

## 21. After the QA verdict on R2 (qa-verdict-r2.md: pass with fixes; 5 Dec 2026, 19:39 Cairo time)

a. **One rule for copies.** A bracket after a photo's number means that photo's copies, and shows only when it is
   more than 1 («١٢ (نسختين)» = two copies of photo 12). The total of copies appears only in the total line
   («هتتعمل تاني: صورتين (نسختين) من ٣٦»). So the hint in r25 and r29-thumb reads «العميل اختار: الصور ٧، ١٢».
b. **«أسماء» in the spec's key tables too** (§11.5 and "Wording after the frames"): ruling 20 covers the tables the
   main chat builds from, not only the frames.
c. **Pre-fill stays.** Management's ticks and copies start from what the customer chose (she saw the print). "Starts
   at 1" applies only to a photo Management ticks newly, and at the check. The build note says so.
d. **The build note for R2 must say:** today the dashboard gets no names at all once an item has shipped (not only
   "the first 200"), so the names of a shipped item have to reach it.
e. The five should-fixes are done as the verdict says (names never break mid-name; «، » between Arabic names in the
   English line too; r23's report at its «بتتعمل تاني» step; one failed thumbnail, photo 21; r27-end re-shot as its
   own frame).
f. **The maker's photo message follows the copies rule too** (the UX designer's extension, accepted): each photo
   with its size in the bracket, copies added only when more than 1: «٧ (١٠ × ١٥ سم)، ١٢ (١٣ × ١٨ سم)»; with two
   copies «١٢ (١٣ × ١٨ سم، نسختين)». No «×١». r26's photo messages are re-shot.

## 22. After the build note's check (handoff-check.md: ready with fixes, 17 points; 5 Dec 2026, 19:41 Cairo time)

a. **Fix 1:** yes. One sentence: an item with a names list (`item.merge`) or a photo set (`kind: 'photoset'`) gets
   no counters and no `pieces` until R2's note; today's flow stays for them.
b. **Fix 2:** the note recommends that the server refuses a remake of an item of more than one piece that comes
   without `redoPieces` (so a tab left open from before the release cannot remake all 23), and says plainly that
   the case in `test/qa-5dec-pm.test.js` then changes: the main chat judges it, it is their test. The second press
   gets a rule in words: pieces already being made again are refused.
c. **Fix 3:** open point 5 (a remake while the parcel is on its way) changes QA #80's rule, which is Management's
   (29 Nov). It is asked of him before the note goes; the note carries his answer, not our recommendation alone.
   The section "Outside this design" comes out of the note: those three are new requests to the main chat, and
   they go only if he says so (asked in the same message). The "send it?" message also carries ruling 19a's line.
d. **Fix 6 and fix 7** become open points with a recommendation each (a second report while the first remake of
   the same item is still being made; where the good pieces wait). No new picture; no new promise to the customer.
e. **Fix 8:** the note covers only the dialogs that were drawn and approved. The other two («عند المطابع والورش»
   and a plan's part) keep today's whole-item flow and are named under "Does not cover", with one line saying
   they can be drawn next if Management wants. The wrong button key is corrected.
f. **Fixes 4, 5, 9 to 16:** applied as the check says. `{list}` follows the approved pictures («أسود M ×١»), with
   «،» between two lines in Arabic and ", " in English.
g. **Fix 17 (size):** nothing approved is cut to fit. If the note passes 60,000 characters it goes as two comments
   (the customer's side and Management's side), each standing alone, as #323's notes do.

## 23. After the build note's fixes (5 Dec 2026, 19:50 Cairo time)

a. **22e amended.** Management said yes to R1 in words: the same piece step at the check, at «عند المطابع والورش»
   and in a work plan's part, and «عند المطابع والورش» asking who pays (R0's box (c)). Nothing he approved is
   dropped. Only the check card was drawn, so the other two places are drawn now (UX designer, then designer G:
   the same step inside today's two dialogs, today's own titles and buttons kept) and go to the main chat with
   R2's note. This note says "follows in the next note, with pictures", not "if Management wants".
b. **Pack words follow the site's own count** (`gift.unit.pack.*`: «٣ باكو»): `remake.ofPacks.few` is «من {n} باكو».
   «من باكوين», the one form drawn, stays.
c. **Packs in the charge line** (`{n}` = packs, `{price}` = one pack's price) is ours, not drawn with an amount: it
   stays an open point for the main chat to check against `jobListCost`.
d. The plural and dual forms the author added (`help.again.shippedMany`, `help.again.deliveredMany`,
   `again.titleMany`, `qty.piecesTwo`, «؛ » between two colours) are forced forms of approved words and stay,
   marked "ours, not drawn".

## 24. The same step in the other two dialogs (ux-spec.md section 12; 5 Dec 2026, 19:53 Cairo time)

a. The two new notes in the «عند المطابع والورش» dialog (`hj.bad.notePieces`, `hj.bad.notePlanPieces`) are accepted
   as forced words: today's note says the whole job goes back, which stops being true. They are marked "forced, new"
   in the spec and the note, drawn (r30, r33, r38) and shown to Management in the picture of these two places.
   Titles, buttons, labels and toasts of both dialogs stay as today.
b. The who-pays radio reaching that dialog's module is a builder point for the build note, not a question.
c. Frames r30 to r38 as the spec lists them, by designer G; then the design-system consistency look and QA, as R2.

## 25. After the build note's re-check (confirmed ready) and Management's answers of 19:56 (5 Dec 2026, 20:00 Cairo time)

a. **Open point 5 is his yes:** the order stays "on its way" and the remade pieces are a new piece of their own
   (`it.again`) from the moment the order has shipped. The checker's five "if yes" changes are applied.
b. **Her page while the first parcel is still on its way** (a state not drawn; it follows from his words "the order
   stays on its way, and the remade pieces travel as «القطع الجديدة»"): the order keeps its own "on its way" line,
   and the «القطع الجديدة» card shows with it, as drawn for after delivery. The page's top line must not be
   replaced by «بنعمل القطع الجديدة» while the first parcel is not delivered. No new words. Marked "not drawn" in
   the note.
c. **L1 to L7** of the re-check are applied. L3: a tab left open from before the release gets today's `badRequest`
   sentence. L4: open point 12's proposed sentence "needs Management's yes before it is built".

## 26. After the QA of r30 to r38 (qa-verdict-r30.md: pass with fixes; 5 Dec 2026, 20:06 Cairo time)

a. r36 (one piece) stays as drawn: the radio only, no charge line. The charge line shows only with the pieces field.
b. In the «عند المطابع والورش» dialog for a plan's job the hint under «أنهي قطع تتعمل تاني؟» is hidden (no new words).
c. The forced note `hj.bad.notePlanPieces` also says that this part's unchosen pieces count as fine, as
   `hj.bad.notePieces` does: it is new and Management has not seen it yet, so it is made complete before he does.
d. The six states of §12.4 with no frame are listed as "not drawn", each with the frame it borrows from.
e. Names lists and photo sets at these two places follow from R1 and R2 together and are not drawn here (the same
   field as r24): the card for Management says so plainly.

## 27. R2's build note (handoff-r2.md): the author's open points (5 Dec 2026, 20:14 Cairo time)

a. Points 1 to 4 are settled by the UX designer in the spec ("Settled for the build note", end of section 11): the
   queue row shows the first 3 names, the check band and the maker's message the first 10; `remake.rowTicks`; the
   counted forms for names and photos; the list form for photos. No drawn word changes.
b. Points 5 to 9 stand as the author wrote them: not drawn and marked "ours" (the «مشاكل العملاء» facts row with
   names, the new parcel's card and box, `help.namesGone` in Management's step, the labels of the other names
   files, a first check of a names list); the request's field names are the main chat's; a list corrected after
   the order and a planned names list are open points with a recommendation; the stock rule is the first note's.
c. The names files are cut in `src/merge.js`, the «editor» chat's file: the note says so plainly and names it as
   work the main chat asks of the «editor» chat with an issue, as CLAUDE.md's rule of 5 Dec says. The note itself
   stays addressed to the main chat (this is the dashboard and the order page, not an editor feature).
d. Part B (the same step in the other two dialogs, card R1) is written into the note now: its frames r30 to r38
   passed the design-system look and QA (qa-verdict-r30.md, re-confirmed), and Management was shown them at 20:10
   (cards-r1b.md) as "drawn as you approved; say if not".

## 28. The first note after the live merge and Management's yes on 8 and 9 (6 Dec 2026, 00:05 Cairo time)

a. The six several-pieces customer lines go passive, as the author rewrote them: the live build holds Management's
   rule "customer texts never say we make it ourselves" (main chat's commit `2035c412`, "Management, 5 Dec";
   CLAUDE.md "No printing in house"), and today's one-piece lines are already passive. The approved pictures show
   the earlier active words; the note says so. This follows ruling 19 a. Management is told when the note is sent.
b. Two refusals stay two. When every ticked piece is already in the remake that is out (a second press, two people
   pressing together), the answer is `remake.refused` as before, and test 19 keeps its clause. When the report
   asks for other pieces of an item whose remake is still out, the answer is `remake.stillOut`, the line
   Management approved ("other pieces of {item} are still being made again" must be true when it shows). The
   running remake's own pieces tell the two apart; no problem id is needed.
c. The line showing at once when the report's item already has a remake out: stays, marked ours.
d. A second remake starting while the first pieces are checked but not shipped: the main chat's, with our
   recommendation (one new parcel, both lots), as written.
e. "Approved, not in this note": the two other dialogs are drawn and follow in the next note.
f. The spec's shipped e-mail example in "Settled for the build note" is active; the notes' passive sentence stands
   over it (to be corrected in the spec at the next UX pass).
