# Check of the 15 hand-over files (design QA, 4 Dec 2026)

Read: brief.md, cards.md (approved text), qa.md, handoff-to-main.md, all 15 files; listed `img/` and `img/handoff/`; looked at `img/c11-after-a.webp` (matches c11's menu). Quotes: every line of cards 1 to 15 checked by script against the quoted block in its file: all 15 are word for word (Effort and Pictures lines left out, as the brief allows). Every old text below was checked by script: it occurs exactly once in its file. Nothing was edited; the dashboard was not run; no code was read.

## Verdicts

| File | Verdict | Rows |
|---|---|---|
| c01 | pass with fixes | 8 |
| c02 | pass with fixes | 4 |
| c03 | pass with fixes | 3 |
| c04 | pass with fixes | 4 |
| c05 | pass with fixes | 2 |
| c06 | pass with fixes | 5 |
| c07 | pass with fixes | 4 |
| c08 | pass with fixes | 2 |
| c09 | pass with fixes | 3 |
| c10 | pass | 0 |
| c11 | pass with fixes | 5 |
| c12 | pass with fixes | 11 |
| c13 | pass with fixes | 7 |
| c14 | pass with fixes | 1 |
| c15 | pass with fixes | 1 |

Total rows: 60.

Pictures that exist in `img/handoff/`: c01, c03, c06, c07, c08, c13 (both); c02, c04, c05 (both, per state: `-after-1-`, `-after-2-`, c02 also `-3-`); c09 (`c09-after-1366-ar.webp` only); c11 (`c11-after-a-1366-en.webp` only). **Not there yet:** `c09-after-360-en.webp`; for c10, c12, c14, c15 nothing yet (c14 and c15 are text cards and need none). c10 expects `c10-after-1366-ar.webp` and `c10-after-360-en.webp`, c12 `c12-after-1366-ar.webp` and `c12-after-360-en.webp`: both cards have several after-states, so the new pictures will probably be named `c10-after-1-…`, `c10-after-2-…`, `c12-after-1-…` to `-3-`; I left those two files' lines alone (no row) so you can fix the names once the files exist. c11 still names no phone-English picture (the phone list is not drawn).

## Rows

Format: old text (copied from the file, may span lines as shown) then new text. Blank new text means delete.

### 1. c01.md

Why: Both pictures exist now.

OLD:
```
`img/handoff/c01-after-1366-ar.webp` (being drawn) | `img/handoff/c01-after-360-en.webp` (being drawn) |
```
NEW:
```
`img/handoff/c01-after-1366-ar.webp` | `img/handoff/c01-after-360-en.webp` |
```

### 2. c01.md

Why: Strict reading (chief's ruling): the card's pictures show only the card press; the menu start is approved as a rule and its state is "not drawn" on the card.

OLD:
```
5. «الإنتاج» opened any other way (the menu, the phone bar, a search result) starts on «الكل», never on the last
```
NEW:
```
5. **Not drawn, rule only: leave as today, do not build from this issue.** (The card's rule: «الإنتاج» opened any other way (the menu, the phone bar, a search result) would start on «الكل», never on the last
```

### 3. c01.md

Why: Completes the previous row.

OLD:
```
   filter someone pressed. (Today the filter is kept for the whole visit: `qFilter`, `public/js/admin.js:2019`.)
```
NEW:
```
   filter someone pressed.) Today the filter is kept for the whole visit (`qFilter`, `public/js/admin.js:2019`); keep that.
```

### 4. c01.md

Why: Same: undrawn behaviour change.

OLD:
```
| Opened from the menu, the phone bar or search | Not drawn: «الإنتاج» on «الكل», as in the BEFORE picture. |
```
NEW:
```
| Opened from the menu, the phone bar or search | Not drawn: as the page does today (the filter last pressed is kept). The rule «starts on «الكل»» waits for its own picture. |
```

### 5. c01.md

Why: Same.

OLD:
```
3. **"Starts on «الكل»"** applies to every way into «الإنتاج» except a card that asks for a filter. Please confirm
```
NEW:
```
3. **Not built from this issue:** «الإنتاج» starting on «الكل» when opened from the menu (rule only). Please confirm
```

### 6. c01.md

Why: Test for the held behaviour.

OLD:
```
menu → «الإنتاج» after a filter was pressed → «الكل»; 
```
NEW:
```

```

### 7. c01.md

Why: Faults list is #282.

OLD:
```
on the faults list that goes to the owner; do not change them under this issue):**
```
NEW:
```
on the faults list, sent to the main chat as #282; do not change them under this issue):**
```

### 8. c01.md

Why: Faults list is #282.

OLD:
```
They are on the faults list that
   goes to the owner; do not fix them under this issue.
```
NEW:
```
They are on the faults list (#282);
   do not fix them under this issue.
```

### 9. c02.md

Why: Part 3 is #281.

OLD:
```
(card 16, his answer pending)
```
NEW:
```
(card 16, his open decision, sent as #281)
```

### 10. c02.md

Why: Real names: multi-state card.

OLD:
```
`img/handoff/c02-after-1366-ar.webp`, `img/handoff/c02-after-360-en.webp`.
```
NEW:
```
`img/handoff/c02-after-1-1366-ar.webp`, `c02-after-2-1366-ar.webp`, `c02-after-3-1366-ar.webp` (computer, Arabic); `img/handoff/c02-after-1-360-en.webp`, `c02-after-2-360-en.webp`, `c02-after-3-360-en.webp` (phone, English).
```

### 11. c02.md

Why: Pictures exist.

OLD:
```
| Computer 1366 | Same order, one column as today (picture being drawn). |
```
NEW:
```
| Computer 1366 | Same order, one column as today (`img/handoff/c02-after-1-1366-ar.webp` to `-3-`). |
```

### 12. c02.md

Why: Faults list is #282.

OLD:
```
faults list (`proposal/faults-for-owner.md`), not yet sent.
```
NEW:
```
faults list (`proposal/faults-for-owner.md`), sent to the main chat as #282.
```

### 13. c03.md

Why: Pictures exist.

OLD:
```
`img/handoff/c03-after-360-en.webp`
     (being drawn now; the chief of staff checks they exist before sending).
```
NEW:
```
`img/handoff/c03-after-360-en.webp`.
```

### 14. c03.md

Why: Faults list is #282.

OLD:
```
a fault on the separate list (F14 / evening note 7 in `faults-for-owner.md`;
```
NEW:
```
a fault on the faults list, sent as #282 (F14 / evening note 7 in `faults-for-owner.md`;
```

### 15. c03.md

Why: Faults list is #282.

OLD:
```
on the faults list (`faults-for-owner.md`), not yet sent.
```
NEW:
```
on the faults list (`faults-for-owner.md`), sent as #282.
```

### 16. c04.md

Why: Real names; they exist.

OLD:
```
`img/handoff/c04-after-1366-ar.webp` (being drawn) | `img/handoff/c04-after-360-en.webp` (being drawn) |
```
NEW:
```
`img/handoff/c04-after-1-1366-ar.webp` | `img/handoff/c04-after-1-360-en.webp` |
```

### 17. c04.md

Why: Real names; they exist.

OLD:
```
| as above, if drawn | as above, if drawn |
```
NEW:
```
| `img/handoff/c04-after-2-1366-ar.webp` | `img/handoff/c04-after-2-360-en.webp` |
```

### 18. c04.md

Why: Undrawn thing listed under "Approved (as drawn)".

OLD:
```
4. Several pieces of one order were drawn (POD-1010, three pieces, one printer). The rule also lets the team tick
   pieces of several orders for one printer or workshop.
```
NEW:
```
4. Only several pieces of one order were drawn (POD-1010, three pieces, one printer). Ticking pieces of several
   orders for one printer or workshop is the owner's rule under "Your yes also covers": NOT drawn, not to be built
   until its own picture.
```

### 19. c04.md

Why: Faults list is #282.

OLD:
```
F21 are on the faults list that goes to the owner.
```
NEW:
```
F21 are on the faults list (#282).
```

### 20. c05.md

Why: Real names; they exist.

OLD:
```
`img/handoff/c05-after-1366-ar.webp` · Phone English: `img/handoff/c05-after-360-en.webp`
     (being drawn now; the chief of staff checks they exist before sending).
```
NEW:
```
`img/handoff/c05-after-1-1366-ar.webp` and `c05-after-2-1366-ar.webp` · Phone English: `img/handoff/c05-after-1-360-en.webp` and `c05-after-2-360-en.webp`.
```

### 21. c05.md

Why: Emptying the other boxes is not on the card or in the pictures.

OLD:
```
2. **A tap after something was typed.** Not drawn. We recommend the tap sets every line to "all fine": «سليم» = what
   was handed over and «بايظ», «ناقص», «ما اتستخدمش» emptied, since that is what the button says; then the person
   changes the lines with a problem. If you think the tap should leave typed lines alone, ask us before building.
```
NEW:
```
2. **A tap after something was typed.** Not drawn. The card says only that the tap fills «سليم» on every line with
   what was handed over: build that and nothing more. Do not empty «بايظ», «ناقص» or «ما اتستخدمش», and do not
   add a rule for typed lines. If this causes a problem, ask on this issue; the answer comes back as a picture.
```

### 22. c06.md

Why: Pictures exist.

OLD:
```
`img/handoff/c06-after-1366-ar.webp` · Phone English: `img/handoff/c06-after-360-en.webp`
     (being drawn now; the chief of staff checks they exist before sending).
```
NEW:
```
`img/handoff/c06-after-1366-ar.webp` · Phone English: `img/handoff/c06-after-360-en.webp`.
```

### 23. c06.md

Why: No local sign-in names.

OLD:
```
(`img/c6-after.webp`, hassan, 360, Arabic)
```
NEW:
```
(`img/c6-after.webp`, 360, Arabic)
```

### 24. c06.md

Why: Chief's ruling: no question about drawing them first.

OLD:
```
(Words). If you would rather have them
   drawn first, ask on this issue.
```
NEW:
```
(Words).
```

### 25. c06.md

Why: Part 3 is #281.

OLD:
```
(`toIssue`: the old way out, fault F4,
and card 20, not answered);
```
NEW:
```
(`toIssue`: the old way out, fault F4,
and card 20, his open decision, sent as #281);
```

### 26. c06.md

Why: Part 3 is #281, faults #282.

OLD:
```
(F4; card 20, not
   answered) is why
```
NEW:
```
(F4, on the faults list #282; card 20, his open decision, #281) is why
```

### 27. c07.md

Why: Part 3 is #281.

OLD:
```
(waits for his answer to card 19)
```
NEW:
```
(waits for his answer to card 19, his open decision, sent as #281)
```

### 28. c07.md

Why: Faults list is #282.

OLD:
```
On the faults list; not fixed under this issue.
```
NEW:
```
On the faults list (#282); not fixed under this issue.
```

### 29. c07.md

Why: Picture exists.

OLD:
```
| Computer 1366 | Picture being drawn: `img/handoff/c07-after-1366-ar.webp`. |
```
NEW:
```
| Computer 1366 | `img/handoff/c07-after-1366-ar.webp`. |
```

### 30. c07.md

Why: Faults list is #282.

OLD:
```
(not yet sent). Do not change either count
```
NEW:
```
(#282). Do not change either count
```

### 31. c08.md

Why: Pictures exist.

OLD:
```
`img/handoff/c08-after-1366-ar.webp` (being drawn) | `img/handoff/c08-after-360-en.webp` (being drawn) |
```
NEW:
```
`img/handoff/c08-after-1366-ar.webp` | `img/handoff/c08-after-360-en.webp` |
```

### 32. c08.md

Why: Faults list is #282.

OLD:
```
F13 and F22 are on the faults list that goes to the owner.
```
NEW:
```
F13 and F22 are on the faults list (#282).
```

### 33. c09.md

Why: Chief's ruling: say whose it is.

OLD:
```
Do this: the line's words follow the day it shows.
```
NEW:
```
This is the UI/UX account's recommendation, told to the owner on 4 Dec; it is not his words and is not on the card, whose After says each order reads «معاد العميل: …». Do this: the line's words follow the day it shows.
```

### 34. c09.md

Why: Picture exists (`c09-after-360-en.webp` does not yet).

OLD:
```
`img/handoff/c09-after-1366-ar.webp` (being drawn)
```
NEW:
```
`img/handoff/c09-after-1366-ar.webp`
```

### 35. c09.md

Why: Faults list is #282.

OLD:
```
faults list that goes to the owner (notes 2 and 3 of the sheet's list).
```
NEW:
```
faults list (#282; notes 2 and 3 of the sheet's list).
```

### 36. c11.md

Why: Names listed do not exist; the real one is c11-after-a-1366-en.

OLD:
```
Also `img/handoff/c11-after-1366-ar.webp` and
  `img/handoff/c11-after-360-en.webp` (being drawn).
```
NEW:
```
Also `img/handoff/c11-after-a-1366-en.webp` (option A, computer, English). The phone «المزيد» list is not drawn.
```

### 37. c11.md

Why: Chief's ruling: say plainly they were not drawn.

OLD:
```
### Each role's menu on a computer (from `src/roles.js` and `TAB_PERM` in `public/js/admin-roles.js`)
```
NEW:
```
### Each role's menu on a computer (from `src/roles.js` and `TAB_PERM` in `public/js/admin-roles.js`)

**Not drawn.** Only Management's menu was drawn. The menus below are the same order with the entries a role cannot see left out; the owner has not seen them.
```

### 38. c11.md

Why: Chief's ruling.

OLD:
```
order; the UI/UX account confirms on this issue.
```
NEW:
```
order. Not drawn: this placement (second, where Management's «الموافقات» is) is confirmed by the UI/UX account's chief of staff, not by the owner.
```

### 39. c11.md

Why: Chief's ruling.

OLD:
```
«العملاء»; the UI/UX account confirms on this issue.
```
NEW:
```
«العملاء». Not drawn for Catalogue: this placement is confirmed by the UI/UX account's chief of staff, not by the owner.
```

### 40. c11.md

Why: Faults list is #282.

OLD:
```
badge fault F20 (٦ / ٧), on the
   faults list.
```
NEW:
```
badge fault F20 (٦ / ٧), on the
   faults list (#282).
```

### 41. c12.md

Why: Chief's ruling: title must say it.

OLD:
```
[DESIGN] Dashboard: the storekeeper cancels their own receipt note the same day, and asks for a correction after that (owner's yes, 4 Dec)
```
NEW:
```
[DESIGN] Dashboard: the storekeeper cancels their own receipt note the same day (owner's yes, 4 Dec; «اطلب تصحيح» is not built from this issue: it waits for its own picture)
```

### 42. c12.md

Why: Chief's ruling.

OLD:
```
with its reason and «اطلب تصحيح». The states described on the card in words but not drawn (the matched receipt,
  the confirmation after cancelling, «التصحيح مستني الإدارة») are approved as described; see States.
```
NEW:
```
with its reason (not «اطلب تصحيح»: it waits for its own picture, point 2 below). The states described on the card in
  words but not drawn (the matched receipt, the confirmation after cancelling) are approved as described; see States.
  «التصحيح مستني الإدارة» belongs to «اطلب تصحيح» and waits with it.
```

### 43. c12.md

Why: Chief's ruling.

OLD:
```
back to what they were. After that day, or once Finance has matched it, they ask Management for a correction instead.
```
NEW:
```
back to what they were. After that day, or once Finance has matched it, the cancel is greyed with its reason; asking Management for a correction comes with its own picture.
```

### 44. c12.md

Why: Part of «اطلب تصحيح».

OLD:
```
Management answers in «الموافقات» (not designed yet). Finance sees
```
NEW:
```
Finance sees
```

### 45. c12.md

Why: Chief's ruling.

OLD:
```
(older IN-0004: greyed, reason, «اطلب تصحيح»)
```
NEW:
```
(older IN-0004: greyed, reason; the «اطلب تصحيح» button in the picture is NOT built from this issue, point 2)
```

### 46. c12.md

Why: Chief's ruling.

OLD:
```
then a plain `.btn` «اطلب تصحيح» (44 px).
```
NEW:
```
then, in the picture, a plain `.btn` «اطلب تصحيح» (44 px): drawn, but NOT built from this issue (point 2).
```

### 47. c12.md

Why: Chief's ruling.

OLD:
```
| «الغي الإذن» greyed, reason «ده من يوم تاني», then «اطلب تصحيح». |
```
NEW:
```
| «الغي الإذن» greyed, reason «ده من يوم تاني». No «اطلب تصحيح» from this issue (it waits for its own picture). |
```

### 48. c12.md

Why: Chief's ruling.

OLD:
```
| On the row, an amber tag «التصحيح مستني الإدارة» (`.whm .tg.amber`); no second «اطلب تصحيح» while it waits. |
```
NEW:
```
| Not built from this issue: it belongs to «اطلب تصحيح», which waits for its own picture. |
```

### 49. c12.md

Why: Chief's ruling.

OLD:
```
| `wh.note.fix` | Ask for a correction | اطلب تصحيح | NEW |
```
NEW:
```
| `wh.note.fix` | Ask for a correction | اطلب تصحيح | NOT built from this issue (waits with its picture) |
```

### 50. c12.md

Why: Chief's ruling.

OLD:
```
| `wh.note.fixWaiting` | The correction waits for Management | التصحيح مستني الإدارة | NEW (not drawn; the card's words) |
```
NEW:
```
| `wh.note.fixWaiting` | The correction waits for Management | التصحيح مستني الإدارة | NOT built from this issue (waits with «اطلب تصحيح») |
```

### 51. c12.md

Why: Faults list is #282.

OLD:
```
(`faults-for-owner.md`, evening note 5), not yet sent.
```
NEW:
```
(`faults-for-owner.md`, evening note 5), sent to the main chat as #282.
```

### 52. c13.md

Why: Chief's ruling.

OLD:
```
The picture does not show today's second line (category · «اتضاف من …»); see question 3.
```
NEW:
```
The picture does not show today's second line (category · «اتضاف من …»), but that line stays as today: the picture differs from today here and the card's text never told the owner, so it goes only if he confirms (question 3).
```

### 53. c13.md

Why: Chief's ruling.

OLD:
```
**«موقوف» neutral** (today amber «موقوف مؤقتًا، المخزون خلص»; the reason moves into the tag's title, shown on
   hover and read by screen readers);
```
NEW:
```
keeps today's tag, words and colour (amber «موقوف مؤقتًا، المخزون خلص»). The picture shows a neutral «موقوف»
   instead; that differs from today and the card's text never told the owner, so it is NOT built until he confirms;
```

### 54. c13.md

Why: Chief's ruling.

OLD:
```
| `pm.tag.paused` | Paused | موقوف | **NEW** (row tag only; `pm.st.paused` «موقوف مؤقتًا» stays everywhere else) |
```
NEW:
```
| `pm.tag.paused` | Paused | موقوف | **HELD**: not built until the owner confirms (the row keeps `pm.st.paused` «موقوف مؤقتًا» as today) |
```

### 55. c13.md

Why: Chief's ruling.

OLD:
```
«موقوف». Put the reason in the tag's `title` and in the editor as today.
```
NEW:
```
«موقوف», which is held for the owner's confirmation: keep today's tag and its words.
```

### 56. c13.md

Why: It is his to confirm, not the account's.

OLD:
```
The UI/UX account confirms
   on this issue whether it goes; until then keep it
```
NEW:
```
The owner has to confirm
   whether it goes; until he does, keep it
```

### 57. c13.md

Why: No local sign-in names.

OLD:
```
| Management | Drawn (mona, 360). |
```
NEW:
```
| Management | Drawn (360). |
```

### 58. c13.md

Why: Picture exists.

OLD:
```
| Computer 1366 | The same rule; picture being drawn. |
```
NEW:
```
| Computer 1366 | The same rule; `img/handoff/c13-after-1366-ar.webp`. |
```

### 59. c14.md

Why: No local sign-in names.

OLD:
```
Operations (ahmed in our test data)
```
NEW:
```
Operations (a test Operations account)
```

### 60. c15.md

Why: Chief's ruling.

OLD:
```
| Finance, Marketing, storekeeper | No access | No access (unchanged) |
```
NEW:
```
| Finance, Marketing, storekeeper | No access | No access (unchanged) |

The Operations row is the UI/UX account's reading of "the request goes to Catalogue" (the card does not say Operations stops seeing it), told to the owner on 4 Dec; it is not his words.
```

## Could not decide (chief of staff's call)

1. **Undrawn empty-state wording written as NEW keys** (all marked "not drawn" in the files; I did not make rows because the ruling did not cover them and the page needs something there): c02 `apv.none.team`, `apv.none.returns`, `apv.none.stock` (an empty chip has no "today" to fall back on); c07 `sh.needsNone` and the "both decisions at 0 / everything at 0" states; c10 `fin.page.jobsNone` and `fin.page.termsCash` («أيام الآجل: ٠ (كاش)»); c12 `wh.note.cancelled` (toast «اتلغى {no}.», "not worded on the card"); plural forms of new keys the picture does not show (c04 `pq.pick.*`, c05 `wh.ws.slipItems.*`). Under the strictest reading each should be "as today" or held; if you want that, say so and I give the rows.
2. **c03 main-chat point 1** tells the builder to count only orders whose row reads «تحويل للمراجعة» until the count fault is repaired, while the card says "the next order the list counts as a transfer to check". It follows the card's own small print and offers the alternative; left as is.
3. **c04 Screens item 3** says the single piece's picture, files and plan are "not shown in this panel", while the file's later note says the files block below the crop is still the single piece's. Nothing is built from c04 yet, so no row; the second picture must settle it.
4. **c06 order of the two undrawn cards** («إيصالات مستنية تسليم» first, «جرد الأسبوع مستنيك» before the quiet line) comes from the spec, not the card. Left as is under your ruling.
5. **c09 point 4** keeps «الاستلام المتوقع» for a shipped order with a courier's day although the card's After says every order reads «معاد العميل: …»; row added to say it is the account's recommendation. Whether the main chat should build it before the owner confirms is your call.
6. I could not confirm the "about 18:25 Cairo" time (owner-answers.md says it, so it is fine) or the dates of #279/#281/#282 contents; I relied on your list (#279 = F7, F8, F10; #281 = Part 3; #282 = faults list).

## c16.md (checked after the owner's decision on Part 3)

Read c16.md, card 16 of cards.md, qa.md (card 16 rows), owner-answers.md (last section), and opened `img/c16-b.webp`. `img/handoff/c16-after-1366-ar.webp` and `c16-after-360-en.webp` exist.

**Verdict: pass. Rows: 0.**

Checked, in order of importance:
1. **Nothing beyond the card and picture b.** The build part is: the group moves to the top, one name line under each number, the other four groups unchanged and lower. All of it is in picture b. "As today" lists the filter line, the row's «راجع الدفع» only, row order, the empty case and the other filters. Nothing new is added.
2. **Quote.** Every line of card 16 (question, Today, After, recommend, Effort, small print, Pictures) is in the quoted block word for word (script check).
3. **Nothing missing.** The replaced decision (29 Nov, #67, "at the end") and what stays (the count in the top row) are stated. The source and wording of his 4 Dec yes are in the quote.
4. **References.** The decision is posted on #281 and the fault is on the faults list #282 (both said). No "being drawn" and no "not yet sent". Picture names: the two handoff pictures, `c16-a.webp`, `c16-b.webp` and `sheets/card-16-a.png`, `card-16-b.png` all exist.
5. **Rules.** The file says an unpaid order's row offers only «راجع الدفع» and nothing that starts making it (no send, no job buttons). No local sign-in names, no secrets, no forbidden words.

Your two points:
- **Name line position.** The file describes it as drawn, not as a guess: item 2 puts the name under the number and then the «تحويل للمراجعة» tag, and the state row says "tag under the name (drawn: POD-1026, POD-1027)". Picture b shows exactly that order (number, name, tag, way of paying, «مستني لحد»). No row.
- **The count.** The file does not move it. Lines "The filter line at the top" and "What of 29 Nov this replaces" keep it fourth («الكل», «مستني مراجعتك», «متأخر», then it), as a filter, as in the picture. Point 5 only tells the main chat to ask before moving it, and says that would need a new picture. No row.

Could not decide (chief's call, no row):
- Two states are marked "Not drawn" but the file still gives a behaviour: an order with no customer name shows no name line, and Operations sees the name (Finance too). The card says only "each order with the customer's name". They are the natural reading and low risk; same class as the undrawn wording listed above.

## c04b.md (card 21, comment on #286) and c12b.md (card 22, comment on #294)

Checked against `next/cards.md` (cards 21 and 22 as the owner answered "Yes", 4 Dec, 19:25), `next/qa.md`, the eight pictures, `handoff/c04.md`, `c12.md`; the quoted card in each file is character for character the card (script check). Grep of the code only for: `wh.close` («اقفل») exists; `apv.withdrawAsk` exists; today's single send disables its button when no file is ticked (`!st.formats.size`, `admin.js:1280`). No local sign-in names. Every old text occurs once in its file.

### Verdicts

| File | Verdict | Rows |
|---|---|---|
| c04b.md | pass with fixes | 6 |
| c12b.md | pass with fixes | 6 |

### Pictures each file expects (to match to what exists; no row)

c04b.md, all in `next/img/handoff/`: `c4b-1a-panel-1366-ar.webp`, `c4b-1a-panel-360-en.webp`, `c4b-1b-panel-1366-ar.webp`, `c4b-1b-panel-360-en.webp`, `c4b-2-message-1366-ar.webp`, `c4b-2-message-360-en.webp`, `c4b-3-sent-1366-ar.webp`, `c4b-3-sent-360-en.webp`.

c12b.md, all in `next/img/handoff/`: `c12b-1-1366-ar.webp`, `c12b-2-1366-ar.webp`, `c12b-3-1366-ar.webp`, `c12b-1-360-en.webp`, `c12b-2-360-en.webp`, `c12b-3-360-en.webp` (the phone Arabic picture 3 is two files, `c12b-3-1` and `c12b-3-2`, so the single `c12b-3` names may become `c12b-3-1-…` and `c12b-3-2-…`).

### Row 1. c04b.md

Why: Chief's ruling: it must be said near the top; today it appears only under "Meanwhile", far down.

OLD:
```
a rule; anything not drawn comes back to him as a picture before it is built.
```
NEW:
```
a rule; anything not drawn comes back to him as a picture before it is built.

**In plain words, first:** you may build and test everything in this comment and in #286's first text now, but none of it goes live (no tick boxes, no bar «ابعتهم مع بعض», no panel for several pieces) until the slip for several pieces has had its own picture, approved by the owner, and is built too. Until then the team keeps sending one piece at a time.
```

### Row 2. c04b.md

Why: "The ticks stay within one order" is a new rule with a new look that no picture shows.

OLD:
```
The ticks stay within one order; how the list stops a second order being ticked is not drawn: see "For the main chat" below. |
```
NEW:
```
Nothing is built to stop a second order's row being ticked: how the list treats it is not drawn (see "For the main chat" below). |
```

### Row 3. c04b.md

Why: Same: no restriction is built until its picture.

OLD:
```
not used; ticks stay within one order. Still for you: today nothing stops a second order's
```
NEW:
```
not used: nothing is built for it. Still for you: today nothing stops a second order's
```

### Row 4. c04b.md

Why: Ruling: e-mail path held, chip as drawn. Without this the file leaves open what the chip does.

OLD:
```
The «الإيميل» chip is drawn (`c4b-1a`), so it stays; sending several pieces by e-mail is released only after its picture.
```
NEW:
```
The «الإيميل» chip is drawn (`c4b-1a`), so it stays as drawn; sending several pieces by e-mail is released only after its picture. Nothing more is built for it until then: tell us on this comment what the chip does today when several pieces are ticked, so we can draw it.
```

### Row 5. c04b.md

Why: "As today" here would need new words to name the piece; say plainly that today's words are a temporary stand-in.

OLD:
```
are **held for their picture**. A cancelled or unpaid order:
```
NEW:
```
are **held for their picture** (until then the server's words do not name the piece: a temporary stand-in, not the finished design). A cancelled or unpaid order:
```

### Row 6. c04b.md

Why: Chief's ruling: the sample line stays today's line; the message list did not name it.

OLD:
```
(only with a note); `expires`; `thanks`.
```
NEW:
```
(only with a note); today's sample line, unchanged, when the sample tick is on; `expires`; `thanks`.
```

### Row 7. c12b.md

Why: Chief's ruling: confirmed, and must be marked as the account's choice.

OLD:
```
Until it is worded, recommend no «اطلب تصحيح» for that person.
```
NEW:
```
Until its label is shown to the owner, that person gets no «اطلب تصحيح» (blind stays blind). This is the UI/UX account's choice, not the owner's words.
```

### Row 8. c12b.md

Why: Chief's ruling: say plainly it is temporary.

OLD:
```
Their words are **held for their picture**: until then,
```
NEW:
```
Their words are **held for their picture**. This is TEMPORARY and not the finished design (today's generic line does not say what to fix): until then,
```

### Row 9. c12b.md

Why: The "as today" rests on #294's own undrawn look; it must not smuggle in new words.

OLD:
```
which is the cancelled receipt being built in #294 (its point 5). The extra line
```
NEW:
```
which is the cancelled receipt being built in #294 (its point 5; that look is itself not drawn, so it brings no new words here: if it needs any, they are held too). The extra line
```

### Row 10. c12b.md

Why: New Arabic the owner has not seen was listed under "to build".

OLD:
```
| `wh.fix.yesMeansNone` | If you approve: {no} is cancelled, with no new note. | لو وافقت: {no} هيتلغى، ومفيش إذن جديد. | NEW (the all-0 case of the drawn line, the same look; on the card in words) |
```
NEW:
```
| `wh.fix.yesMeansNone` | If you approve: {no} is cancelled, with no new note. | لو وافقت: {no} هيتلغى، ومفيش إذن جديد. | HELD: these words are not on the card or in a picture (the card gives the all-0 result without a line). Until they are shown to the owner, when every number is 0 the «لو وافقت» line is not shown. |
```

### Row 11. c12b.md

Why: Chief's ruling.

OLD:
```
Leave it as it is here; we will add it to the faults list.
```
NEW:
```
Leave it as it is here; we will add it as a comment on the faults issue #282.
```

### Row 12. c12b.md

Why: "Fault #282" reads as a fault number; #282 is the issue.

OLD:
```
The quantity «١٢+» with the plus on the wrong side is fault #282.
```
NEW:
```
The quantity «١٢+» with the plus on the wrong side is on the faults list (#282).
```

### Checked and fine

- **c04b:** the card is quoted whole. The panel, one message, result card and «اقفل» are built as drawn. «As today» claims that really are carried by existing parts: one piece ticked, a piece refused (server words in red), sending fails (`houseEmailFailed`, `msg.network`), no file ticked (button off, checked in code), cancelled or unpaid order (`orderCancelled`, `notPaidYet`: nothing is made for an unpaid order). The slip, price, e-mail, same-reason line, several orders and all `pq.pick.*` words not shown are held. References #286, #279, #282 are right. Standing rules: the printer is never a supplier, the block says «الخامة السادة».
- **c12b:** the card is quoted whole; everything drawn is built (form, waiting note, Management's card); the card's behaviours are listed as the yes covers; the specified-not-shown words are held; «اطلب تصحيح» is not offered on a matched note, a used note, someone else's note, today's note or a cancelled note; references #294, #282 right; «مورد» used only for the seller.

### Could not decide

1. c04b, e-mail: the file holds the e-mail path but the chip stays selectable; what it does with several pieces ticked is not decided (row 4 asks the main chat). Harmless while nothing goes live before the slip picture.
2. c12b, point 6 (the new note's date: old note's date unless the month is locked) and point 8 (keep typed text if sending fails) are recommendations the owner has not seen; left as questions to the main chat.
3. c12b, state row "The storekeeper's own «الموافقات»": the card without the «لو وافقت» line and without the decision row is not drawn and not on the card; it follows from the line being for Management, but it is a decision. Left; say if you want it held.
4. c12b, the old/new note after a yes lean on #294's cancelled look, which is itself not drawn (row 9 marks it); if #294's look needs new words they are held in both places.

## c04c.md (card 23)

**Verdict: pass with fixes (6 rows).** The card is quoted word for word (checked by script against `next/cards.md`). Everything drawn is released and no more: case 1 (no slip) stays held as c04b says, every other mix keeps today's single send. Code claims hold (`handOverForSend` takes `jobs`, `whIssued` refusal, default place, `canHand`, `waits: 'keeper'`); the multi-job send route is new and the file asks for it. All reused `wh.sd.*`, `wh.ws.*`, `wh.col.order`, `houses.sentWhatsApp`, `film.sentWa` keys exist. The four builder pictures exist and match the notes. Rules: roles not sign-in names, «المطبعة / الورشة», «الخامة السادة», no cash on delivery, no in-house printing, nothing made without an order. The rows below fix wording that is untrue or stale.

### Row 1. c04c.md
The owner's later instruction (about 19:50 Cairo, "When u finish it, send it") is missing from the Approved block.
OLD:
```
card as he read it, and its two pictures:
```
NEW:
```
card as he read it, and its two pictures. At about 19:50 Cairo, told this file was being prepared, he said: "When u finish it, send it" (4 Dec 2026). The yes covers the card; this covers sending the finished file:
```

### Row 2. c04c.md
The QA verdict says the two header fixes were applied. `status.md` says they were not (he had already answered the header's cards; card 23 went to him as its own message).
OLD:
```
Pass (`next/qa.md`, card 23: the card itself right as it is; the two fixes were on the sheet's shared header, both
applied).
```
NEW:
```
Pass with fixes (`next/qa.md`, card 23: the card itself needed none; the review's two rows were on the sheet's shared
header and were not applied, because he had already answered the header's cards and card 23 was shown to him as its
own message).
```

### Row 3. c04c.md
"(being drawn)" is stale: the four builder pictures exist.
OLD:
```
in Arabic and on a phone in English (being drawn):
```
NEW:
```
in Arabic and on a phone in English (`next/img/handoff/c4c-1-slip-1366-ar`, `c4c-1-slip-360-en`, `c4c-2-sent-1366-ar`, `c4c-2-sent-360-en`):
```

### Row 4. c04c.md
"go to #282" says the faults are reported there; nothing from tonight's drawing is on #282 yet.
OLD:
```
go to #282): at 1366 the slip
```
NEW:
```
will be added to #282 as a comment by the UI/UX account, not there yet): at 1366 the slip
```

### Row 5. c04c.md
Same untrue claim in point 6.
OLD:
```
(also reported on #282):
```
NEW:
```
(not yet on #282; the UI/UX account will add them there as a comment):
```

### Row 6. c04c.md
The placeholder at the end is unfilled.
OLD:
```
**Checked before sending:** [left for the checker]
```
NEW:
```
**Checked before sending:** the card text above is copied from `next/cards.md` (card 23) character for character; the four builder pictures exist; the cited code and keys were checked (design QA, `handoff/check.md`, section "c04c.md (card 23)").
```

Applied by the chief of staff (4 Dec, about 19:50 Cairo): rows 1, 2, 3 and 6 as written. Rows 4 and 5 applied with
plainer words ("none is on #282 yet", "not yet on #282"): the file must not promise a comment that still needs
Management's OK to send.

## c10b.md (card 24)

**Verdict: pass with fixes (3 rows).** The card (24, parts 24a and 24b, with its small print) is quoted character for character (checked by script against `next/cards-2.md`). Nothing is asked beyond the card and its three pictures: "Your yes also covers" is built as a rule only and "Not covered" is marked not built (the amber sign on the fold's title, suppliers, the sign in the list, the days as a must). All card-text rows of `next/qa-2.md` (24.1 to 24.8, 24.13) are applied in the card; the four notes for the build file (24.9 to 24.12) are carried (points 3 and "What this replaces", "For the main chat" 1 to 3, the notes' out-of-date description). The three Arabic pictures and the six builder pictures (1366 ar, 360 en) show what the file says: fold open under «شغل عندهم دلوقتي (٢)», days line with value-only amber tag, hint and «حددها» in one row, «لسه ملهاش ميعاد», the window with 30 typed. Code checks hold: `jobRows()` and `jobsHtml()` lines, `supplierDialog()`, `termsOf` (empty box drops `termsDays` for a house), `partySummary`, `openItems(…, p.termsDays || 0)`, the due day set at a supplier's bill (`src/app.js:11134`), the label «بيانات مورد» (`src/roles.js:302`), the «حددها» hidden for a deleted account (`p.gone`), `.na-fold`, `.na-tag.amber`, `.link-btn`. NEW keys do not exist today. The two faults named as "on #282" (colon in the label, «بيانات مورد») are the ones in comment 7421489823; nothing else is claimed there. Rules kept: role names, no secrets, «المطبعة / الورشة», no «مورد» for them, 24b for printers and workshops only.

### Row 1. c10b.md
`c10.md` lines 41 to 42 ("Nothing changes in how they are stored or counted") and line 165 (point 4: "no change … to how late is counted") now contradict 24b for an account with no days, and the "What this replaces" list does not name them.
OLD:
```
4. Also settled by this file: lines 44 to 47 (where the jobs already back go: now drawn, the page may be released with
```
NEW:
```
4. **Lines 41 to 42** ("Nothing changes in how they are stored or counted") and **line 165** (point 4 of "For the main
   chat": "no change … to how late is counted"): still true for how the days are saved, and for counting when the days
   are above 0 or 0 typed, but no longer for a printer or workshop whose days are not set: that counts nothing late
   (24b below).
5. Also settled by this file: lines 44 to 47 (where the jobs already back go: now drawn, the page may be released with
```

### Row 2. c10b.md
The card says the fold shows "20 at a time". Today «اعرض» redraws the whole page (`renderParties()`), which would close a fold the person opened, so the button would hide what it just showed. The file says "the page keeps its place" but not that the fold stays open.
OLD:
```
| Fold | More than 20 back | 20 newest, then today's «اعرض {n} كمان» (adds 20, the page keeps its place), the note last. Not drawn. |
```
NEW:
```
| Fold | More than 20 back | 20 newest, then today's «اعرض {n} كمان» (adds 20; the page is redrawn by `renderParties()` as today, so the fold must stay open after it, or the button would close what it just showed), the note last. Not drawn. |
```

### Row 3. c10b.md
The placeholder at the end is unfilled.
OLD:
```
**Checked before sending:** [left for the checker]
```
NEW:
```
**Checked before sending:** the card text above is copied from `next/cards-2.md` (card 24) character for character; the three Arabic pictures and the six builder pictures exist and show what this file says; the cited code lines, keys and CSS classes were checked; the comment on #282 (7421489823) holds the two faults named (design QA, `handoff/check.md`, section "c10b.md (card 24)").
```

### Judgement (not rows)
- 24a: the fold also takes jobs whose place is not known and a redone job's earlier trips (as `jobRows()` sorts them), under a title that says «رجع منهم». The card says "the jobs already back"; the file's placing of the others comes from QA 24.11 and is needed so no job disappears (today's full list goes). Left as written; say if you want it asked.
- 24a state rows: "open stays open" after saving a cost is not on the card; it follows from the same fix as row 2 and costs nothing extra.
- 24b: the «اليوم» line and the list tiles drop for accounts with no days: covered by the card's words and said so; the file's "payables totals" are the list's tiles (`totals`), nothing more was found on screen.

## c11b.md (card 26)

**Verdict: pass with fixes (6 rows).** The card (26, with its small print and pictures line) is quoted character for character (checked by script against `next/cards-2.md`). Nothing is asked beyond the card and its seven pictures; "Your yes also covers" is a rule only; the bars are "Do not change"; the other roles' computer menus stay "not drawn, built from the same order" as already ruled. The six lists in the table match `c11.md`'s «المزيد» table and `notes-c11b.md` entry for entry. The two placements of `c11.md` points 3 and 4 are now said to be confirmed by the owner for the phone list only. The notes row 26.6 is carried (31 px space, 16 px class, Catalogue badge after card 15, the storekeeper's `BAR.warehouse`, English list, the test, now at 48 px). Code facts hold: `openSheet()` at `admin.js:540`, `BAR` at `:443`, `#na-nav`, the sheet CSS (padding 8 + grab 4 + 5 + collapsed margin 31 = 48 px; the «✕» ends at 54 px). The storekeeper's bar listing «الإنتاج» is correctly said to be NOT on #282 (only with his OK); F20 is the earlier fault. The English builder pictures match (second place «My requests», «Warehouse» alone, no badge for the storekeeper). Measure: 58 px appears only as "the earlier figure was wrong"; the numbers 48, 54, 6, 72 agree with the pictures. Rows are about wording that is wrong or stale.

### Row 1. c11b.md
Question 4 is quoted with "you approved"; `owner-answers.md` records it as "the order he approved". A quotation mark should carry the recorded words.
OLD:
```
phone, in the order you approved." Question 5 was "For each yes, shall I send it to the main chat as soon as its build
```
NEW:
```
phone, in the order he approved." Question 5 was "For each yes, shall I send it to the main chat as soon as its build
```

### Row 2. c11b.md
"The first entry's top moves from 27 px to 48 px" is wrong for today: 27 px is where today's first heading starts; today's first entry starts at 46 px (`notes-c11b.md`). A builder reading it would think the entry moves down by 21 px, when it moves down by 2 px.
OLD:
```
- **31 px of space above the first entry when no heading comes before it**, so the «✕» (`.na-sheet-x`, top 10 px,
  44 × 44) does not sit on that entry's badge. Measured in the pictures: the first entry's top moves from 27 px to
  **48 px** below the sheet's top (the 31 px margin collapses with the grab bar's 10 px bottom margin); the entry's box
```
NEW:
```
- **31 px of space above the first entry when no heading comes before it**, so the «✕» (`.na-sheet-x`, top 10 px,
  44 × 44) does not sit on that entry's badge. Measured in the pictures: today the first entry starts 46 px below the
  sheet's top (under the first heading, which starts at 27 px); with this rule it starts at
  **48 px** below the sheet's top (the 31 px margin collapses with the grab bar's 10 px bottom margin); the entry's box
```

### Row 3. c11b.md
Same wrong figure in "Components and tokens".
OLD:
```
Result, as drawn and approved: the entry starts 48 px
   below the sheet's top (it was 27 px) and its badge
```
NEW:
```
Result, as drawn and approved: the entry starts 48 px
   below the sheet's top (today the first entry, under its heading, starts 46 px) and its badge
```

### Row 4. c11b.md
"As in the Arabic pictures" is not true: the Arabic pictures are the files he saw (put back to commit `ea54784`); in them the ring around the first entry still touches the lower edge of the «✕» box by a few px (seen in `c11b-1-after` and `c11b-2-finance`). Only the English builder pictures carry the later ring correction.
OLD:
```
rings start 3 px under the «✕» box, as in the Arabic pictures, where the «✕» is on the left.
```
NEW:
```
rings start 3 px under the «✕» box. This ring correction is only in these English pictures: in the Arabic pictures he saw, the ring around the first entry still touches the lower edge of the «✕» box by a few px (a picture device, not part of the design; the «✕» is on the left there).
```

### Row 5. c11b.md
The QA verdict says the ring row (26.5) was a redraw that cleared the «✕» box; in the Arabic pictures he approved the ring around the first entry still touches it. The verdict must match what he saw.
OLD:
```
the blue rings crossing the headings and the «✕», a redraw of the rings only, nothing in the design changed).
```
NEW:
```
the blue rings crossing the headings and the «✕», a redraw of the rings only, nothing in the design changed; in the Arabic pictures he saw, the ring around the first entry still touches the «✕» box's lower edge by a few px, and only the English builder pictures have it clear).
```

### Row 6. c11b.md
The placeholder at the end is unfilled.
OLD:
```
**Checked before sending:** [left for the checker]
```
NEW:
```
**Checked before sending:** the card text above is copied from `next/cards-2.md` (card 26) character for character; the seven Arabic pictures and the six English builder pictures exist and match the lists in the table; the measure (48 px, margin collapse) was recomputed from `public/css/admin-shell.css`; the cited code lines and keys were checked (design QA, `handoff/check.md`, section "c11b.md (card 26)").
```

### Judgement (not rows)
- The 48 px top leaves the first entry's box 6 px under the «✕» box (the badge is clear, as the file says). The review (26.6) had said "58 px, no overlap"; the corrected figure means the «✕» covers the top 6 px of that entry's end side. Harmless to the tap (the entry is 48 px high), and approved as drawn; say if you want the rule at 41 px instead of 31 px.
- The English builder pictures show made-up first names in the signed-in line (Arabic text); the file says so and uses role names only.

## c06b.md (card 25)

**Verdict: pass with fixes (8 rows).** The card quoted in the file is the current card 25 of `next/cards-2.md` character for character (checked by script, all 47 lines; the Effort and Pictures lines included). His words, the two questions and the time are as in `owner-answers.md`. The file asks for nothing beyond the card and its three pictures, except the one key named in row 5. Every Arabic string it gives as drawn is in `c06b-1-count`, `c06b-2-check` and `c06b-3-waiting`, letter for letter; the six builder pictures show what the file says about them. QA rows 25.6 to 25.9 are carried. Rules hold: «المطبعة / الورشة», «الخامات السادة» (no plain «خامات»), a role name and `{who}` instead of the test sign-in name, no secrets, no customers' data, prepayment, no printing in house, nothing made without an order. "Not covered" is held back case by case with no new screen or wording, except as noted in rows 2 and 5. #282 is cited correctly (comment 7421489823: the toast; F4 is on the first list). `handoff/c06.md`: row C and "Not yet designed" are released and nothing else; no contradiction left unsaid except the blind-count point (row 6). The rows fix claims that are untrue or too strong.

### Row 1. c06b.md
The row 25.5 slip is not said truthfully: the card as he read it does not say the new message takes the place of today's; "his yes covers it" claims more than he read.
OLD:
```
yes covers it. Jobs without blanks of ours keep today's messages.
```
NEW:
```
yes covers the new message itself. The card as he read it does not say that it takes the place of today's message: one
   sentence saying so was dropped by a slip of the script that applied the QA rows (`next/qa-2.md`, "Applied", row
   25.5), found after his "Yes for all", and he was told in the chat; `cards-2.md` was left as he read it. So this
   replacement rests on "After" point 3 and picture 3, which show the new message, and is the design team's reading of
   them, not his words. Jobs without blanks of ours keep today's messages.
```

### Row 2. c06b.md
«الإنتاج» interim: a job that is back shows the back pill and the check buttons there today (`admin.js:1659`, `:1696`); "kept where it was, no new text" would leave them on a waiting job.
OLD:
```
and keeps it where it was before «استلمناها» (in «عند المطابع والورش», as a job still out), with no new text there.
```
NEW:
```
and keeps it where it was before «استلمناها» (in «عند المطابع والورش», as a job still out), with no new text there and
no «سليمة ✓» / «فيها مشكلة» on it (`public/js/admin.js:1659` and `:1696` show the back pill and those buttons for any
job that is back, so the builder must not let them show for a waiting one).
```

### Row 3. c06b.md
The refusal cite is wrong: `src/app.js:10110` refuses a plain item that is not back with `backFirst`, not `jobMoved`; only the plan-job route (`:6664`) uses `jobMoved`.
OLD:
```
(as it refuses a job that is not back, `src/app.js:10110`), with today's `jobMoved` words
```
NEW:
```
(today a plan job that is not back is refused with `jobMoved`, `src/app.js:6664`; a plain item that is not back is
refused with `backFirst`, `:10110`, whose words tell the person to press «استلمناها» first, so they are not used here),
with the `jobMoved` words
```

### Row 4. c06b.md
Same wrong claim in "For the main chat" point 3: the item route does not say `jobMoved` today.
OLD:
```
`POST …/jobs/:jobId/check`) refuse with today's `jobMoved`;
```
NEW:
```
`POST …/jobs/:jobId/check`) refuse with the `jobMoved` words (today only the job route uses them for a job that is not
back; the item route says `backFirst`, which would send the person back to «استلمناها»);
```

### Row 5. c06b.md
`hj.countGapOnly` is the one wording Management never saw; the file lists it among the keys as if it came with the approval.
OLD:
```
same (QA 25.6; not drawn: the drawn line without its end)
```
NEW:
```
same. **Management has not seen this line:** it is not on the card or in the pictures. It is the drawn line without its
last words, set by design QA (25.6) and the author of this file so the row never says who pays wrongly after Management
moves the gap to us. Show it only in that case; add nothing else for it
```

### Row 6. c06b.md
Blind receiving is missed: card 5 (`handoff/c05.md` point 1, "blind counts stay blind") hides what was handed over from a person without `wh.qty`; the new form lines would tell them whether their typed count is short.
OLD:
```
| Roles | | Storekeeper and anyone with `wh.workshop` at the place: the form.
```
NEW:
```
| Roles | | Storekeeper and anyone with `wh.workshop` at the place: the form. **Blind receiving** (card 5, `handoff/c05.md`
point 1; Management: "blind counts stay blind"): for a person without `wh.qty` the form shows neither
`wh.ws.goesCheck` nor `wh.ws.goesWait`, because each would tell them whether their count is short; the save and the
job's move are the same. Whether the saved message may still say the job went to the check is the main chat's call.
```

### Row 7. c06b.md
`sh.n.whBack` is listed as a reused key with "unchanged words"; it is new in card 6 and not in the code yet.
OLD:
```
| `sh.n.whBack`, `sh.n.whBackHint` | (card 6, `handoff/c06.md`) |
```
NEW:
```
| `sh.n.whBack`, `sh.n.whBackHint` | (new in card 6, `handoff/c06.md`; not in the code yet) |
```

### Row 8. c06b.md
The placeholder at the end is unfilled.
OLD:
```
**Checked before sending:** [left for the checker]
```
NEW:
```
**Checked before sending:** the card text quoted above is the current card 25 of `next/cards-2.md`, character for character (by script); Management's words and the two questions are as in `owner-answers.md`; the three pictures and the six builder pictures were opened and agree with the strings and the notes; the cited code lines and keys were read (design QA, `handoff/check.md`, section "c06b.md (card 25)").
```
