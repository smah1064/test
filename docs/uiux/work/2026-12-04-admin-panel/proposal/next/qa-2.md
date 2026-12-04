# Cards 24 and 26: design QA before Management sees them (4 Dec 2026, night)

Reviewer: design QA (UI/UX account). Reviewed: `cards-2.md` cards 24 (24a, 24b) and 26, and the header lines 11 to 14.
Card 25 was added to `cards-2.md` while this review ran (commit `bcb00e0`); it is **not** reviewed here. Line numbers
below are those of the file with card 25 in it; the text of cards 24 and 26 did not change. Nothing was edited:
`cards-2.md`, the pictures and the notes are as the designers left them.

## Verdicts

| Card | Verdict | Must fix before he sees it | Notes for the build file |
|---|---|---|---|
| Header (lines 11 to 14) | pass with fixes | 1 (row H.1) | none |
| 24a | pass with fixes | 1 (row 24.1) | 1 (24.11) |
| 24b | pass with fixes | 7 (rows 24.2 to 24.7, 24.13) + 1 judgement (24.8) | 3 (24.9, 24.10, 24.12) |
| 26 | pass with fixes | 5 (rows 26.1 to 26.5) | 1 (26.6) |

**14 rows must be fixed before he sees the cards** (15 with the judgement row 24.8): 13 in the card text (exact `OLD` /
`NEW` below; each `OLD` occurs exactly once in `cards-2.md`, checked by script against the file with card 25 in it)
and 1 redraw (26.5); 24.8, if taken, is a spec word, a redraw and a card-text change. No row is a fail: every journey can be walked, every state the cards name is drawn or
stated, no rule of his is broken, and every contrast passes.

The main risks, in short:
- **24b says "nothing on its page counts as late", but the same page still shows the red «متأخر ٤ أيام» on job #1007**
  (a job late at the workshop, card 10). The picture's hint «مفيش حاجة هنا بتتحسب متأخرة» says the same. He could
  read the hint as wrong, or think the late-job tag goes too. Rows 24.2, 24.5, 24.8.
- **24b does not tell him that card 10's "at 0" was wrong.** Card 10 told him the test copy's days were "all at 0".
  24b now says "0 typed on purpose still means cash, late from day one". Read with card 10, he will think the test
  workshops stay red. Row 24.3.
- **24b does not tell him what disappears.** With his yes, an account whose days were never set shows nothing late in
  the list and on «اليوم», and the list gets no sign that its days are missing. Today's red goes and nothing replaces it
  outside the page. Row 24.6.
- **26 shows two placements he never saw and does not name them**: «طلباتي للموافقة» first for every other role, and
  Catalogue's «طلبات الحقوق» under «العملاء» (`../handoff/c11.md` points 3 and 4: confirmed by the chief of staff, not by
  him). Row 26.3.

## Judgement calls for the chief of staff

1. **Row 24.8, the hint's words** («لحد ما تتحدد، مفيش حاجة هنا بتتحسب متأخرة.»). The card text fix (24.2, 24.5) makes
   the card clear without it. Changing the hint to «… مفيش فاتورة هنا بتتحسب متأخرة.» is better, but needs a
   redraw of `c10b-2-account` and the spec words before he sees it, because after his yes the Arabic stays as drawn.
   My advice: change it now (the redraw is cheap).
2. **Row 24.6, the promise in "Not covered".** The NEW text says the "must" box comes back to him with the suppliers'
   card. Q7 was "this must be set up", and `owner-answers.md` says "To draw: the days as part of setting up each
   account". Keep the promise only if you will keep it. If not, drop the bracket and still keep the sentence about what
   the list stops showing.
3. **Card 25 was not reviewed.** It arrived in `cards-2.md` during this review; it needs its own QA before the sheet
   goes to him.
4. **Row 26.5, the rings across the headings.** Your note 9 calls it acceptable. I made it a must-fix because the
   headings it cuts («العملاء», «التقارير والإعداد») are the two new words he is approving, and a redraw is a few px.
   If you take the picture as is, his reading of the headings still works (both are readable when zoomed).
5. **Row 26.7, the test people's first names in every card 26 picture** («منى، الإدارة», «أحمد، التشغيل», «سارة،
   الحسابات», «كريم، المنتجات والتصميمات», «ندى، التسويق», «حسن، المخزن»). They are the test sign-in people. The card
   text uses role names only and calls them "a made-up test person". I left it as a note: the brief's rule is about the
   text, and the role is beside each name. If you read the rule as covering pictures, blank that line (UI designer).
6. **The cards-2 header no longer carries tonight's line "each of those screens is still shown to you as a picture
   before it is built"** (`../cards.md` line 12). In these cards that matters only for 24b's list and «اليوم» line.
   Row 24.5 says in the card that no picture comes for them because only their numbers change. If you prefer the
   sheet's rule, add the old line to the header instead and plan two pictures.

## Rows

Owner: **card text** = the UX designer edits `cards-2.md`; **UI designer** = redraw; **UX** = spec words in `c10b-ux.md`.

### Header

**H.1 · line 11 · must fix before he sees it · card text.** "Each left one part undrawn", but card 10 left two (24a and
24b), and the card 24 heading says "two parts left undrawn". He reads a contradiction in the first line.

```OLD
Each left one part undrawn; here are those parts.
```
```NEW
Each left part of it undrawn; here are those parts.
```

### Card 24a (the fold «رجع منهم»)

**24.1 · lines 26 to 27 · must fix before he sees it · card text.** "its day (٢ ديسمبر)" can be read as the day the
job came back. The picture's date is the day it was **sent** (today's row: `jobWhat` + `dayText(j.date)`,
`public/js/admin-finance.js:1203`; #1021 was sent 2 Dec).

```OLD
its day
  (٢ ديسمبر) and 140 ج.م.
```
```NEW
the day
  it was sent (٢ ديسمبر) and its cost, 140 ج.م.
```

**24.11 · build file (`../handoff/c10.md` line 111, follow-up on #292) · note for the build file.** The build text
still says "`fin.j.title` «شغل اتبعتلها» stays for the full list kept below". With 24a there is no full list: the jobs
still with them go in «شغل عندهم دلوقتي», the rest in the fold «رجع منهم» (including jobs whose place is not known,
and a redo's earlier trips, as `jobRows()` marks them back, `admin-finance.js:323-332`). The follow-up comment on #292
should correct this line as well as the two lines your note 3 names, so the builder does not keep a third list.

### Card 24b (days to pay not set)

**24.2 · line 39 (title) · must fix before he sees it · card text.** "should nothing on its page count as late?" The
page keeps the red «متأخر ٤ أيام» on job #1007 (job late against its agreed day, card 10, `c10b-1-back` top). Only
the bills stop counting late. He could read his yes as removing the late-job tag too.

```OLD
should nothing on its page count as late?
```
```NEW
should none of its bills count as late?
```

**24.3 · lines 41 to 42 (Today) · must fix before he sees it · card text.** Card 10, which he approved, told him the
days were "all at 0 in the test copy" and "an account left at 0 is seen". 24b says "0 typed on purpose still means
cash, late from day one" without saying that the test accounts were never at 0. Read with card 10, the test workshops
would stay red. Code: an empty box is stored as no `termsDays` (`src/finance.js:67-72`; the window leaves the box empty,
`admin-finance.js:1783`); `openItems(…, p.termsDays || 0)` counts both as cash (`src/finance.js:215-224`, `src/app.js:11049`).

```OLD
When the days were never
  set (the box left empty), the dashboard counts it as cash: every bill is late from its first day.
```
```NEW
When the days were never
  set (the box left empty), the dashboard counts it as cash: every bill is late from its first day. (Card 10
  said these days were "at 0"; in fact the box was left empty, which today counts the same as 0.)
```

**24.4 · line 46 (After) · must fix before he sees it · card text.** The picture was redrawn after
`ds-check-2.md`: «أيام الآجل:» is plain text and only «مش متحددة» is the amber tag. The card still says the whole line
is amber.

```OLD
Under the tiles, an amber «أيام الآجل: مش متحددة», the line
```
```NEW
Under the tiles, «أيام الآجل:» with an amber «مش متحددة», the line
```

**24.5 · lines 51 to 54 (Your yes also covers) · must fix before he sees it · card text.** Three problems. (a) "nothing
is late on the page": the same problem as 24.2. (b) The list loses more than its late count: its tile «مستحق خلال ٧
أيام» and the "due" chip of such an account also go, because these accounts have no due day (`partySummary`
`dueSoon` / `nextDue`, `src/finance.js:226-241`; `partyState`, `admin-finance.js:199-206`). (c) Without the sheet's old
header line (judgement 6) he cannot tell whether the list and «اليوم» change come back as pictures. Say that they do
not, and why.

```OLD
- **Your yes also covers:** for printers and workshops only. Days not set: nothing is late on the page, and the same
  account stops counting as late in the list «الموردين والمطابع والورش» and in the «اليوم» line about late bills (their
  words and look stay). 0 typed on purpose still means cash, late from day one. Finance and Management set the days,
  as today.
```
```NEW
- **Your yes also covers:** for printers and workshops only. Days not set: none of its bills is late (a job late
  at the workshop still shows «متأخر» with its jobs, as in card 10), and the same account stops counting as late, or
  as due soon, in the list «الموردين والمطابع والورش» and in the «اليوم» line about late bills. Those two keep their
  words and look; only their numbers drop, so no new picture comes for them. 0 typed on purpose still means cash,
  late from day one. Finance and Management set the days, as today.
```

**24.6 · lines 56 to 57 (Not covered) · must fix before he sees it · card text.** The card does not say what his yes
takes away outside the page. Today, an account whose days were never set shows red in the list and counts on «اليوم».
After the yes it shows nothing there: not late, and (not in this card) not "days missing". He finds it only by opening
its page. He should know that before saying yes. The bracket on the "must" box answers his Q7 words "this must be set
up". Keep the bracket only if the promise will be kept (judgement 2).

```OLD
A sign in the list for
  accounts whose days are not set (not in this card). Making the days a must when a printer or workshop is added.
```
```NEW
A sign in the list for
  accounts whose days are not set (not in this card): until it comes, such an account shows nothing late in the list
  or on «اليوم», and is found only by opening its page. Making the days a must when a printer or workshop is added
  (you said they "must be set up"; it comes back to you with the suppliers' card).
```

**24.7 · lines 58 to 59 (Changes something you approved?) · must fix before he sees it · card text.** "card 10's build
said to keep that and not to add «حددها»" quotes the build file, which he never saw. What he approved in card 10 left
this point open ("Not covered … we will ask with the next picture"). As written, he may think he approved "keep it as
cash" and is now reversing himself.

```OLD
- **Changes something you approved?** Yes, one rule under card 10: "not set" was counted as cash, and card 10's build
  said to keep that and not to add «حددها». Now "not set" counts nothing late, and «حددها» is added.
```
```NEW
- **Changes something you approved?** Card 10 left this open, so nothing you approved there changes. What changes is
  today's rule: "not set" was counted as cash; now it counts nothing late, and «حددها» is added.
```

**24.8 · `c10b-2-account` hint and `c10b-ux.md` `fin.page.termsHint` · must fix before he sees it (judgement 1) · UX,
then UI designer.** «لحد ما تتحدد، مفيش حاجة هنا بتتحسب متأخرة.» Same problem as 24.2, in the design itself: the page
above it shows «متأخر ٤ أيام» in red. Suggested: «لحد ما تتحدد، مفيش فاتورة هنا بتتحسب متأخرة.» (EN "Until they are set,
no bill here counts as late."). The section below is «فواتير لسه ما اتدفعتش كلها», so «فاتورة» is the page's own word.
If adopted, redraw picture 2, and in the card:

```OLD
«لحد ما تتحدد، مفيش حاجة هنا
  بتتحسب متأخرة.»
```
```NEW
«لحد ما تتحدد، مفيش فاتورة هنا
  بتتحسب متأخرة.»
```

**24.13 · lines 68 to 69 (Small print) · must fix before he sees it · card text.** The quote
«(:٠ كاش)» is itself a string the right-to-left ordering moves: his phone may show it differently from the picture,
which reads «(·: كاش)». It adds a puzzle he does not need. Describe it instead of quoting it.

```OLD
Its label reads «(:٠ كاش)»: the colon is put in the wrong place by
today's window; it is not part of this design.
```
```NEW
The box's label shows its colon in the wrong place; that is today's
window, not part of this design.
```

**24.9 · `c10b-2-account`, «حددها» · note for the build file · UI designer to confirm.** The tap target is 44 px high
(as `.fin-limit .link-btn`, `admin-finance.css:29`) but the word is about **32 css px wide** (measured on the picture:
63 device px at scale 2). `.link-btn` has `padding: 0` (`styles.css:879`). The checklist asks for 44 × 44 px. That passes
WCAG 2.2 2.5.8 (24 px), but not our rule, and this is 24b's main action. Build: `min-width: 44px` (or 6 px inline padding)
and centred text. The look does not change.

**24.10 · build file for 24b · note for the build file.** (a) Before switching the rule, check the live data for
printers and workshops saved with `termsDays: 0` (someone who typed 0 meaning "not set"). Those stay cash, late from
day one, and the owner should be told how many there are. (b) The list's tiles «متأخر عن ميعاده» and «مستحق خلال ٧ أيام»
(`fin.t.overdue`, `fin.t.dueSoon`) and the row state (`partyState`: such an account falls to plain "owed") change
with the rule. That is expected and covered by row 24.5. Name it in the tests. (c) `src/app.js:9824-9837` (the «اليوم»
count) and `:11005` (the list) both go through `partySummary`: change the rule there, in one place, and not in
`openItems` callers one by one. Suppliers must keep `termsDays || 0`.

**24.12 · `cards-2.md` notes 6 and `notes-c10b.md` line 3 · note (not his text) · card text / UI designer.** Both are
stale after the redraw. Note 6 says "the amber line + hint + «حددها» take three lines … the ring looks airy" and "the
builder may use plain amber text". The redraw (notes-c10b "Forced choices", 4th bullet) made the label plain, put the
hint and the button on one row, and made only the value a tag (`ds-check-2.md` row 3: a tag, not plain amber text).
`notes-c10b.md` gives picture 2 as 720 × 1618; the file is 720 × 1560. Correct both so the build file is not copied from
them.

### Card 26 (each role's «المزيد» on a phone)

**26.1 · line 119 (title) · must fix before he sees it · card text.** "should each role's list follow the menu order you
approved?" asks again what card 11 already answered ("in the menu and in «المزيد» on phones (the same order)"). What is
new is the picture. Ask about the picture.

```OLD
### 26. On a phone, should each role's «المزيد» list follow the menu order you approved (option A)?
```
```NEW
### 26. On a phone, is this how each role's «المزيد» list should look, in the menu order you approved (option A)?
```

**26.2 · line 130 · must fix before he sees it · card text.** "no longer covers its count" reads as if the «✕» covers a
count today. It does not: today the list starts with a heading. It would cover the new first entry's count without the
added space (`notes-c11b.md` 6).

```OLD
a little space above the first entry, so the close button «✕» no longer covers its count.
```
```NEW
a little space above the first entry, so the close button «✕» does not cover the count of the entry now first.
```

**26.3 · line 132 · must fix before he sees it · card text.** The pictures show two placements he has never seen:
«طلباتي للموافقة» first for Operations, Finance, Catalogue, Marketing and the storekeeper (today it sits in the last
group «الإدارة والإعدادات», `c11b-1-before` and `notes-c11b.md` table), and Catalogue's «طلبات الحقوق» under the heading
«العملاء». `../handoff/c11.md` points 3 and 4 say both were confirmed by the chief of staff, not by him (your note 11).
His yes settles them, so the card must name them. "Changes something you approved? No" stays true.

```OLD
Every name and count stays.
```
```NEW
Every name and count stays. It also settles two places you have not seen before: «طلباتي للموافقة» first for
  every role but yours (today it is in the last group), and Catalogue's «طلبات الحقوق» under «العملاء».
```

**26.4 · lines 140 to 142 (Small print) · must fix before he sees it · card text.** (a) The list of headings over a single
entry is incomplete. Missing: Catalogue's «التقارير والإعداد» over «سجل النشاط» (`c11b-2-catalogue`), and Finance's
«الطلبات» over «عند المطابع والورش» (`c11b-2-finance`; that one is new: before, Finance's «الطلبات» held four entries).
(b) The pictures were taken in a 1,900 px tall window (`notes-c11b.md`). On a phone the sheet is at most 82 % of the
screen and Management's list of 20 scrolls. He should not think it all fits. The point of the card (approvals at the
top, seen without scrolling) still holds.

```OLD
(«التقارير والإعداد» over «سجل النشاط» for Marketing and the
  storekeeper; «العملاء» over «طلبات الحقوق» for Catalogue; «الفلوس» and «التسويق» in Finance's list)
```
```NEW
(«التقارير والإعداد» over «سجل النشاط» for Marketing, the
  storekeeper and Catalogue; «العملاء» over «طلبات الحقوق» for Catalogue; «الطلبات», «الفلوس» and «التسويق» in
  Finance's list)
```
```OLD
Only Management has a BEFORE picture.
```
```NEW
Only Management has a BEFORE picture. Each picture shows the whole list; on a phone the longer lists scroll, with
  the first entry at the top.
```

**26.5 · `c11b-1-after`, `c11b-2-operations`, `c11b-2-finance` · must fix before he sees it (judgement 4) · UI
designer.** The top line of a blue ring runs through the lower edge of the heading above it. Seen on «العملاء»
(Management y ≈ 505–520 device px, Operations, Finance), «الفلوس» (Management y ≈ 985), «التقارير والإعداد» (Management
y ≈ 1830, Operations, Finance). The letters' lower strokes (ع, ر, و) are cut. «العملاء» and «التقارير والإعداد» are
the two new headings he is approving. Redraw with the ring starting 4 to 6 px below the heading (ring only; nothing
in the design changes). In the same redraw, the ring around the first entry also crosses the bottom of the «✕» box
(the ring is drawn 4 px outside the entry, and the entry starts 4 px below the «✕»). It is the same kind of artefact
and needs the same fix.

**26.6 · build file for card 11 (#293) · note for the build file.** Points to carry, all already found: the 31 px top
space and the 16 px headless-group class (`ds-check-2.md`); Catalogue's «طلبات الحقوق» badge after card 15
(`tk-count`, `notes-c11b.md` 2); the storekeeper's `BAR.warehouse` listing «الإنتاج», which the role cannot open
(`notes-c11b.md` 3, to the faults list with his OK); the English list, not drawn (same order, "Customers", "Reports
and set-up", `../handoff/c11.md`). Add a test: in «المزيد» at 360, the first entry's badge is not under the «✕»
(entry top ≥ 58 px from the sheet's top).

**26.7 · every card 26 picture, the line above «غيّر كلمة السر بتاعتي» · note (judgement 5) · UI designer if
blanked.** The line shows the test people's first names. The card text follows the rule.

## Every acceptance point of the brief

| Brief asks | 24a | 24b | 26 |
|---|---|---|---|
| Tells him exactly what the pictures show | met after 24.1 | met after 24.4 (24.8 if the hint changes) | met after 26.4 |
| Tells him what his yes will cause, no more, no less | met | **not met** until 24.2, 24.3, 24.5, 24.6, 24.7 | **not met** until 26.3 |
| A claim the pictures do not show | none found | the all-amber line (24.4) | none found |
| A picture shows something the card does not tell | the date's meaning (24.1) | the late-job tag above still red (24.2) | two unseen placements (26.3); single-heading list incomplete (26.4) |
| "Your yes also covers" holds only safe rules in words | met: open-by-itself has no new look; the unpriced tag is under "Not covered" | met after 24.5 (list and «اليوم» change numbers only, said so) | met: space, badge after card 15, several roles, names and counts |
| Anything that should be "Not covered" | none | the consequence for the list (24.6) | none |
| Contradiction with a decision of his | none (card 10 said back jobs must be placed before release) | none. Q7 "each supplier": suppliers are kept apart with a reason, as the chief of staff ruled; card text calls him "each one", not "supplier" | none. Card 15 (Operations without «طلبات الحقوق») is the reading told to him on 4 Dec |
| A question he already answered | no | no (card 10 left it open) | the title (26.1) |
| Wording rules | met: «المطبعة أو الورشة» in the note; no "supplier" for a printer or workshop | met: "suppliers (sellers of blanks, production supplies and packaging)" only for suppliers; the list's own name «الموردين والمطابع والورش» quoted as is | met: role names in the text |
| Arabic quoted exactly as in the pictures | met (product, «رجعت», «٢ ديسمبر», note: checked letter by letter, Arabic comma «،» in the product name) | met except the label quote «(:٠ كاش)» (24.13) and the amber line (24.4) | met («الموافقات ٦», «عند المطابع والورش ٤», «مشاكل العملاء ١», «طلبات الحقوق ١») |
| Anything he could misread | 24.1 | 24.2, 24.3, 24.7, 24.13 | 26.1, 26.2 |
| Journeys and states left out that matter for the yes | no: closed, opens on tap, by itself when unpriced, none back = no fold are all in words | the list after the yes (24.6). 0 on purpose: in words. Window error, deleted account, English, computer: spec only; they do not change the yes | the scrolling (26.4) |
| Accessibility of what is drawn | fold summary 44 px (ds-check); tags pass | «حددها» width (24.9); contrast passes | entries 48 px, «✕» 44 × 44, no overlap after the 31 px space; contrast passes |

## What I checked and how

- **Read:** `cards-2.md` (whole), `../cards.md` header and cards 7, 10, 11, 15, `../handoff/c10.md`, `c11.md`, `c15.md`,
  `../../owner-answers.md`, `c10b-ux.md`, `notes-c10b.md`, `notes-c11b.md`, `ds-check-2.md`,
  `docs/uiux/reference/review-checklist.md` and `standards.md` (44 px rule), `CLAUDE.md`.
- **Issues #292, #293, #297:** `gh api …/comments`: no comments on any of the three (4 Dec, night). No answer of his is
  waiting there.
- **Pictures:** all 10 opened at full resolution, in 1,000 px strips, and zoomed where text met a ring.
  - **c11b, entry by entry against `../handoff/c11.md`'s «المزيد» table:** Management (20 entries, groups and order
    identical), Operations (9), Finance (9), Catalogue (3), Marketing (2), storekeeper (2): all identical, badges as
    the card says («الموافقات ٦», «طلباتي للموافقة ١» except the storekeeper, Catalogue's «طلبات الحقوق» without a
    count). Before picture: «الموافقات ٦» is entry 15 of 20 under «الإدارة والإعدادات»; the list opens with the heading
    «الطلبات». As the card says.
  - **c10b:** every number and quote in 24a and 24b checked against the picture (820, 300, ٢ / ٠ tiles; #1007 25 Nov
    520, #1008 1 Dec 160; #1021 140; the window's title, the 30, «احفظ»; «كشف الحساب» left out; two bills shown).
- **Contrast** (WCAG 2.2 AA; from `admin-shell.css:165-166` and `styles.css` tokens, and checked on picture pixels):
  amber tag #6b4a00 on #fff1c2 7.1:1; grey tag #2b3140 on #eef1f6 11.5:1; green «رجعت» 6.9:1; red 6.8:1; blue 8.8:1;
  «حددها» accent #ca3d1a on page #f6f7f9 4.7:1 (passes 4.5 for its 13.5 px text); hint --ink-2 7.4:1. All pass.
- **Tap targets:** «حددها» measured on the picture at 31.5 × 11.5 css px of ink; its box is 44 px high per CSS, about 32
  px wide (24.9). Sheet entries `.na-sheet .na-link` min-height 48 px; «✕» 44 × 44; first entry at 58 px under the «✕»
  ending at 54 px (no overlap).
- **Code claims of the cards** (read only): empty box versus 0 (`src/finance.js:67-72`, `admin-finance.js:1773-1783`, a
  house's PUT rebuilds the record so emptying removes the days, `src/app.js:11031`); both counted as cash
  (`src/finance.js:215-224`, `:228`, `src/app.js:11049`); «اليوم» count (`src/app.js:9824-9837`, `admin-today.js:57`, owner
  and finance); the list's chip, tiles and state (`admin-finance.js:199-228`, `:1048`); job rows newest first, 20 at a
  time (`JOBS_PAGE = 20`, `:701`), back / away / not known (`:323-332`); a supplier's bill gets its due day when recorded
  (`src/app.js:11134`). All of the cards' claims about today hold.
- **Not done:** no HTML for these cards exists (the pictures are run-time captures of the real dashboard), so nothing
  was opened in Playwright. Measurements are from the pictures and the CSS. Not checked: the claim that 5 of 6 printers
  and workshops are late "only because" their days are not set. The golden data copy is in an earlier session's
  scratchpad and was not available. Card 10 made the same claim and it passed `qa.md`.

## Card 25

Reviewed 4 Dec, night, against the current `cards-2.md`. The 14 rows above and 24.8 are applied: each `NEW` above
now occurs once in the file. Lines 75 to 121 are card 25. Read: `../cards.md` card 6, `../handoff/c06.md` (row C,
"Not yet designed", "Until then"), `../../owner-answers.md` (Q6), `c06b-ux.md`, `notes-c06b.md`, `ds-check-2.md` card 25,
the three pictures (all opened at full size, in strips), and the code behind the card's "Today" (`src/app.js:6487-6499`
«استلمناها» sets `state: 'back'` and reads no slip; `src/warehouse-routes.js:1726` the return saves the count and
never touches the job). #288 has no comments.

### Verdict: pass with fixes. 5 must-fix rows (25.1 to 25.5, all card text), 4 notes for the build file.

The pictures match the card's quotes letter for letter: the form line, both messages, the gap line, the history line,
the amber pill, the waiting line, and the storekeeper's card and its hint. Every claim about today holds in the code.
No rule of his is broken. The wording rules hold: «خاماتنا السادة», never a plain «خامات»; "printer or workshop"; role
names in the text. The amber pill passes contrast (7.1:1); the two new grey lines are `--ink-2` (above 7:1) on the
row. The weak points are in "Your yes also covers": two of the four rulings are said too thinly for a quick yes
(25.4), and one replacement sits under "Not covered" (25.5).

**Header:** it still fits all three cards. "Cards that finish cards 6, 10 and 11 … Each left part of it undrawn" is
true of card 6 (its part C). The reply line names 24a, 24b, 25, 26. "The pictures show only the part of each page" is
true; card 25's pictures stack crops of several screens, and its own small print says so. No row.

### The chief of staff's four rulings: said plainly enough, or a picture?

| Ruling | Where on the card | Plain enough for a yes? | Picture instead? |
|---|---|---|---|
| Partly back: the job waits until all are counted; a line can be closed as «ناقص», charged to the printer or workshop | "Your yes also covers" | **No.** He is not told that the job waits even when most of its pieces are here, that it stays shown at the printer or workshop meanwhile (`c06b-ux.md` §5: "the job does not move"), or that the storekeeper is the one who ends the wait. The form's new line «شغل … بيفضل مستني لحد ما يرجع الباقي من …» is a new text he never sees. Row 25.4. | Words are enough once 25.4 is applied: the job looks as it does today (still at the printer or workshop), and the only new thing is one line of form text, now quoted. **Judgement A** if you want it drawn. |
| A place with nobody to count does not wait | "Your yes also covers" | **No.** "Nobody to count" is open. Read as written, he might count himself, or Management. The spec means a place where no storekeeper works and nobody covers for one (Management left out). It is also the one exception to his Q6 yes, so he must be able to see it. Row 25.4. | No: "as today", nothing new to see. |
| The gap shows to Operations on the row and in the history | "After" 2, drawn (picture 2) | Yes. | Drawn already. Note 25.6 for the build. |
| A waiting job is listed last and left out of the counts | "Your yes also covers"; its screen «الإنتاج» is under "Not covered" (comes back as a picture) | Nearly. "«رجعت ومستنية الفحص»" names both a board chip and a «الإنتاج» group; the spec means «الإنتاج». Row 25.4 names it. | Already promised as a picture ("«الإنتاج» with a waiting job in it"). Fine: he approves the rule and sees the screen before it is built. |

### Rows

**25.1 · line 75 (title) · must fix before he sees it · card text.** The title asks again what he answered in Q6 ("Should
the parcel go to the storekeeper first …": yes). What is new is the dashboard picture. Same fix as 26.1.

```OLD
### 25. When a parcel from a printer or workshop holds blanks of ours, should Operations' check wait until the storekeeper has counted them?
```
```NEW
### 25. A parcel from a printer or workshop with blanks of ours: is this how the storekeeper counts first, and Operations' check waits (your Q6)?
```

**25.2 · line 80 (Today) · must fix before he sees it · card text.** Half true. Of the two parcels counted in the test
copy, POD-1019's job reads «مستني تأكيدهم», but POD-1020's reads «جاهزة للاستلام» (`c06b-ux.md` §0).

```OLD
while their jobs still read «مستني تأكيدهم» on
```
```NEW
while their jobs still read «مستني تأكيدهم» and «جاهزة للاستلام» on
```

**25.3 · line 85 (After, 1) · must fix before he sees it · card text.** "No one else has to press anything" can be read
as "the check is skipped". Operations still presses «سليمة ✓» or «فيها مشكلة» (After, 2). What nobody presses is
«استلمناها».

```OLD
No one else has to press anything.
```
```NEW
Nobody has to press «استلمناها»; Operations then checks as today.
```

**25.4 · lines 95 to 98 (Your yes also covers) · must fix before he sees it · card text.** See the rulings table. Three
changes. (a) The partly-back wait gets its real reach and the new form line. (b) "Nobody to count" is defined. (c) The
list "listed last" in is named. "Jobs that left with none of our blanks…" stays as it is.

```OLD
- **Your yes also covers:** a job whose blanks are only partly back waits until all of them are counted; a blank that
  never comes back is closed as «ناقص» and charged to the printer or workshop, as today. A place with nobody to count
  does not wait: the job goes to the check as today. A job waiting for the count is listed last in «رجعت ومستنية
  الفحص» and is left out of its count
```
```NEW
- **Your yes also covers:** a job whose blanks are only partly back waits, even if most of its pieces are here, until
  the storekeeper has counted the rest or closed them as «ناقص» (charged to the printer or workshop, as today). Until
  then it stays shown at the printer or workshop, and the form says so: «شغل … بيفضل مستني لحد ما يرجع الباقي من
  مطبعة السلام.» A place where no storekeeper works, and nobody covers for one, does not wait: the job goes to the
  check as today, and the blanks are counted later, as today. A job waiting for the count is listed last in
  «الإنتاج» under «رجعت ومستنية الفحص» and is left out of its count
```

**25.5 · lines 103 to 105 and 110 · must fix before he sees it · card text.** Today's message after «استلمناها» is
**replaced** for a job with our blanks. Picture 3 draws the new message, so his yes covers it. Under "Not covered" he
will read it as "stays as today". Move it to "Changes something you approved?". (Two blocks; apply both.)

```OLD
 Today's message after
  «استلمناها» («…افحصها، وبعدين دوس «سليمة ✓».») is not shown: for a job with our blanks, the new message in picture 3
  replaces it.
```
```NEW
```
```OLD
Card 6's «اليوم» card is unchanged.
```
```NEW
Card 6's «اليوم» card is unchanged. For a job with our blanks, today's message after
  «استلمناها» («…افحصها، وبعدين دوس «سليمة ✓».») gives way to the new one in picture 3.
```

(Check after applying: the "Not covered" item before it then ends "…(card 20)." with its full stop, as now.)

**25.6 · picture 2, the gap line · note for the build file (UX to add the state to `c06b-ux.md`).** «في العدّ: ٠ بايظ و١
ناقص، على مطبعة السلام» says who pays. Management can still move the gap to us from «الموافقات» («خليها علينا», W-93,
which the spec keeps). After that, the row and the history must not still say «على مطبعة السلام». Build: read the
charge's current state. If Management took it on us, show the count without «على …», or with today's words for that
case. The spec has no state for it.

**25.7 · picture 3, the waiting row · note for the build file.** The new line «مستنية … يعِدّ خاماتنا السادة» pushes the
amber pill under the step bar, onto its own line. On every other row the pill sits beside the bar (`notes-c06b.md`,
"What reads badly"). `ds-check-2.md` says "the pill keeps its place on every other row" but does not settle this row.
Build: keep the line in the job block and the pill beside the bar, as on the other rows. If it cannot fit at 360, the
pill wraps under the bar, as drawn. No redraw needed for the owner: what he approves is the words and the amber.

**25.8 · picture 2, the job's «اللي حصل» · note for the build file.** The picture took «يأكدوا الاستلام / شغالين عليها /
جاهزة للاستلام» out of the drawer's step list, because the job went straight from sent to back (`notes-c06b.md`,
forced choices). The card does not say so. That is acceptable, as it is a picture device. But the builder must decide
how skipped steps show. Today «استلمناها» can also jump straight from sent (`src/app.js:6492` checks only `away`), so
follow today's drawer for a jump rather than this picture.

**25.9 · pictures 2 and 3, the name «حسن» · note (judgement C).** It is the test storekeeper (sign-in `hassan`, per
`c06b-ux.md` §11). It appears in the toast, the waiting line and the history. The card text uses "the storekeeper" and
«…». Treat it the same way as 26.7 (the same person shows as «حسن، المخزن» in card 26's storekeeper picture).

**Not a row, for the small print if you like:** picture 1 also shows card 5's «كله رجع سليم» and its folded slip line,
approved tonight and not built. "Changes something you approved?" already names card 5. Optional words: "Picture 1
also shows card 5's «كله رجع سليم», approved tonight."

### Judgement calls for the chief of staff (card 25)

- **A. Partly back: words or a picture?** I advise words, with 25.4 applied. The row looks as it does today (the job
  still at the printer or workshop), and the one new text is quoted. Draw it only if you think he should see a job
  held while most of its pieces sit with us. It is the ruling with the largest effect on delivery days.
- **B. "Nobody to count does not wait"** is the one place where his Q6 yes ("storekeeper first") is not followed. 25.4
  makes it visible and defines it. Keep it under "Your yes also covers" (it is today's behaviour, nothing to draw).
  Do not move it to "Not covered": then nothing would say what happens there.
- **C. «حسن» in the pictures:** same call as 26.7.
- **D. Titles that re-ask an answered question** (25.1, 26.1): I changed both to "is this how…". If you prefer the
  card-style question, keep "(your Q6)" in the title so he sees it builds on his own yes.

## Applied (chief of staff, 4 Dec)

- Header, 24a, 24b, 26: all 14 card-text rows and 24.8 applied about 20:15 Cairo; redraws done (the hint's word in
  `c10b-2`, the rings in `c11b`).
- Card 25: rows 25.1 to 25.4 applied about 20:18 Cairo. **Row 25.5 was only half applied, by a slip of the script
  that applies the rows** (its first block has an empty NEW, which the script read wrongly): the sentence about
  today's message after «استلمناها» was taken out of "Not covered", but the sentence that should have gone into
  "Changes something you approved?" ("For a job with our blanks, today's message after «استلمناها» … gives way to the
  new one in picture 3.") was never added. Found at 21:14 Cairo, after he had read the sheet and said "Yes for all".
  What he did read: the card's "After", point 3, quotes the new message, and picture 3 shows it; so the new message
  is approved, and what the card did not say in so many words is that it takes the place of today's one for those
  jobs. `cards-2.md` is left exactly as he read it; he is told in the chat; the build file (`handoff/c06b.md`) rests
  the new message on "After" point 3 and picture 3.
