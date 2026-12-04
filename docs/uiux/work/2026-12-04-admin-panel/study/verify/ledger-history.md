# Check of the ledger of the owner's dashboard decisions

Task 2026-12-04-admin-panel, step 1d. Checked 4 Dec 2026, about 12:50 Cairo, by the design QA reviewer of the
UI/UX account. Subject: `study/ledger-history.md` (490 lines, written this morning at the live commit `384824a`,
never checked before). The ledger is not edited: every correction is in this file, and the corrected reading is
what `study/decisions-digest.md` carries. Specialists read the digest, not the ledger.

## 1. Verdict: reliable after corrections

- **What holds.** All 144 decision rows and all 25 "two sources disagree" rows were opened at one or more of the
  sources they name. The quotations are exact (115 were compared with their issue or comment by a script; the
  few it could not match were read by eye and were there), the dates are right, and the ledger is careful about
  what is his own words and what is a chat's record. I found no invented decision.
- **Wrong: 9 of the 169.** Four wrong readings: row 111 (and item 9 of its section 5) says the books show four
  tabs on a phone, which he replaced on 3 Dec; conflict 8 quotes card 13 with words that are not on the card;
  row 7 gives a rule of the «marketing» chat as a rule for everyone; conflict 16 is not a conflict. Five small
  imprecisions: rows 36, 81, 106, 115, 116.
- **Overtaken since it was written: 10 more rows** (17, 29, 59, 65, 74, 79, 98, 107, 119, 127), **4 conflict
  rows** (6, 9, 23, 25) **and nine of the eleven lines of its section 4.** The ledger read the issues at about
  06:30. Since then #251, #254, #256, #257, #259, #260 and #261 went live (08:27), #258 at 06:41, #249 was built
  as D-75, and his answer to conflict 25 was recorded at 06:31.
- **Missed: 20 decisions** (section 6), found by reading every issue comment since 25 Nov, `CLAUDE.md`, and the
  decision files. Most are small and already live; four bite on this task (M5, M6, M13, M18).
- **The headline conflict** («مستني الدفع» in «الإنتاج») is real but is not what the ledger says it is: section 3.

## 2. How I checked

- **Issues.** All 269 issues of smah1064/test and their 601 comments, read with `gh api` (REST, read only) into
  a scratch copy at 12:33 Cairo; asked again at 12:50: nothing newer than the closing of #264 and #269 at 10:12.
  All are posted through one login, so an issue is a chat's record of his words, as the ledger says.
- **Commit messages** the ledger cites as sources: 28 read with `gh api repos/smah1064/test/commits/<sha>`
  (the local clone is shallow, from 2 Dec).
- **Files:** `CLAUDE.md`; `docs/uiux/README.md`; `docs/uiux/review-2026-11-28/README.md`;
  `docs/uiux/admin-redesign-2026-11-29/SCREENS-BRIEF.md`; the twelve `docs/uiux/review-2026-12-*/README.md` and the
  two `decisions-*/README.md`; `docs/accounting/decisions.md` (D-4, D-7, D-22, D-57, D-59, D-72, D-74, D-75);
  `docs/warehouse/decisions.md` (W-3, W-14, W-19, W-24, W-53, W-69, W-71, W-93 to W-99);
  `docs/no-inhouse/plan.md` (N-1 to N-8); both `owner-decisions.md` files of 4 Dec; card 13 of the picture sheet
  (the text of `2026-12-04-owner-questions/index.html` at commits `9a87cd3` and `1c5739b`, and `sheet-15.png`);
  `docs/handoff/README.md` and the chats' briefs.
- **Code, read and not run** (today's branch, live `13c7d58` merged): `public/admin.html` (the menu; «الإنتاج»
  lines 199 to 227), `public/js/admin.js` (`BAR` line 443, the filter keys line 2040, `renderAwaitingPay` about
  line 1993), `public/js/admin-books.js:30-50`, `public/js/common.js` (`backStep`), `src/app.js:9970`, the menu's
  names in `public/js/i18n-admin-shell.js`, the warehouse's tab names in `public/js/i18n-admin-warehouse.js`.
- **Not done:** no browser, no live site. Two pictures opened: card 13 (`sheet-15.png`) and the warehouse
  picture `docs/warehouse/pictures/wh-1-home-ar-1366.png`.

## 3. The headline conflict: where «مستني الدفع» ("waiting for payment") sits in «الإنتاج» ("Production")

The ledger's conflict 8 says: "Card 13 itself says '«الإنتاج» order'. I found no words of his that reverse
decision 3." The first sentence is wrong. Those words are the summary row in `owner-decisions.md`. The card he
looked at says more, and it was the same in both versions of the sheet:

| | 29 Nov | 4 Dec |
|---|---|---|
| What he was shown | The redesign's pictures, and the UI/UX chat's suggestion on open question 3 (`queue--queue-after-pay-desk-ar.webp`). | Card 13 of the picture sheet: a BEFORE picture only. |
| What the record says | "**«مستني الدفع» sits at the end of Production**, with its count in the top row jumping to it." (#67 body, "His decisions on the open questions", 3) | "Next design tasks, in this order: a, b, c, d, e?" … "b. «الإنتاج» shows waiting-for-payment first, with the customer's name. BEFORE: Payments to confirm are the last group, with no customer name." … "Only the BEFORE is shown here. The AFTER is the design task itself: you get a picture of each for approval before any code." … "What changes: Five design tasks. Nothing is built until you approve each picture." |
| His words | "Yes for all" | "Yes for 2, 3, 6, 8, 9, 11, 12, 13. No for 7. Show me 4, 5, 10" (card 13 recorded as "**Yes**, in that order") |
| What his yes covers | The place: last. | Starting a design task whose stated aim is the opposite place, plus the customer's name on the row. The picture of it is still owed to him. |

**So, precisely:** no decision of his has moved the group. There is his decision of 29 Nov that it is last, and
his yes of 4 Dec to design it first. The two pull opposite ways, and the card did not tell him that "last" was his
own choice of five days earlier. No picture of a new order exists, so none was approved.

**What was built this morning:** nothing on this point. #251 changed the job rows only. #257 changed «المراجعة»
("Review") and the customer's order page. Today's code still has the group last, with a note naming his decision:
`public/admin.html:202` ("orders waiting for their money at the end (owner's decision 3: its count at the top
jumps to it)"), `:222` (`<section id="awaiting-pay">`, the last of five groups). Its count is the fourth chip at
the top (after «الكل», review and late), shown only when there is something to check
(`public/js/admin.js:2040`). Its rows show the order number, the state, the way of paying, the amount for roles
that see money, and «راجع الدفع» ("check the payment"); no customer name (`renderAwaitingPay`).

**What the design must do (I do not pick a side; he decides):** draw both orders side by side, mark the change
"changes what he approved (decision 3: «مستني الدفع» last with its count jumping to it; 29 Nov; #67)", and say
that the customer's name on the row is new. One related fact for whoever draws it: in «المراجعة» he approved the
paid cards first (card 2, 4 Dec, live with #257); that is another list with another job.

`status.md` words it as the card does ("«الإنتاج» showing waiting-for-payment first"). Rows 70 and 83 of the
ledger hold as records; item 5 of its section 5 holds too ("any new order must be shown against decision 3").

## 4. The rows sampled

### 4.1 Its section 5, the ten decisions that most constrain a reorganization

| Item | Rows | Holds or wrong | The right reading | Source |
|---|---|---|---|---|
| 1. The look stays | 1, 2, 3 | holds | "Only the structure changes" is the UI/UX chat's sentence in #67's body, which he approved with "Yes for all". The three bolder options were for the shop: "he does not like them: today's design is better for him for now". | `docs/uiux/review-2026-11-28/README.md`; #67 body; `SCREENS-BRIEF.md` lines 29 to 46 |
| 2. The 29 Nov frame | 31, 41, 43, 52, 53 | holds | Menu in six groups, phone bar of four with «المزيد», «اليوم» per role, one search, side panels, shared parts: all in "What he approved, 1. The layout". | #67 body |
| 3. Four menu decisions since | 36, 37, 38, 39 | holds, one name to fix | The older stock entry has been «المخزون» ("Stock") since 3 Dec (D-73), not «الخامات والمخزون». W-19 gives the move into «المخزن». Its place after «المطابع والورش» is as in picture wh-1, which I opened: one of the warehouse pictures he approved on 3 Dec. That picture shows the whole menu as it is today, down to «الكوبونات»; the menu was not the question he was asked. | W-19; commit `dc95f8a`; `public/js/admin.js:484`; `docs/warehouse/pictures/wh-1-home-ar-1366.png`; #202 C3; #139 C1; #142 C2, C4; `public/js/i18n-admin-shell.js:29` |
| 4. No printing in house; nothing without an order | 12, 13, 73, 49 | holds | — | `CLAUDE.md`; #240 body and C2; #202 C19 |
| 5. «مستني الدفع» last; Review before payment | 70, 79; conflict 8 | row 70 holds; conflict 8 wrong; row 79 now live | Section 3 above. Review before payment and paid first is live since 08:27 (#257). | #67 body; card 13; #257 C1 |
| 6. Per product, none "main"; the board is its own screen | 84, 86, 87, 32 | holds | Row 84 rests on a commit message ("as Management approved (30 Nov)"); the picture he saw is not in the repository. | commit `37b51b0`; #143 body, C1, C2; #157; #158; #122 |
| 7. Who sees what | 55, 57, 112, 129, 140, 141 | holds | The menu counts "24, 13, 12, 5, 4 and 4" are the site study's, written before #261; not recounted here. | #68 C1; #67 body; D-7; commits `de9a63c`, `b5c177d`; `CLAUDE.md` |
| 8. The three wording rules | 23, 25, 26, 27 | holds | — | #41 body; `CLAUDE.md`; #202 C16, C21; commit `ccb8521` |
| 9. Phones | 3, 15, 16, 46, 97, 111, 115, 137 | **wrong in one point** | The books show **three** tabs and «المزيد» on one line (two when three do not fit), the open tab always among them: his "Yes 1 to 4" of 3 Dec replaced "the 4 most used" of 1 Dec. Row 1 of «الحسابات» folds only while a books tab is open (600 px or less). | #229 point 4, C1 (live `a6b71fa`), C2; `public/js/admin-books.js:50` (`keep = 3`); D-59 |
| 10. How anything reaches him | 4, 6, 7, 8, 9; section 4 | rows 4, 6, 8, 9 hold; row 7 narrower; "eleven items on their way" out of date | Row 7 is the «marketing» chat's rule. Of the eleven, nine are live now (section 5 below). | `CLAUDE.md`; #36 body; #139 C5; #252 |

### 4.2 Rows that are wrong, or read differently now

| Row | Holds or wrong | The right reading | Source |
|---|---|---|---|
| 7 | **wrong (reach)** | "No need to ask before opening a [MERGE] issue for work that only builds what you already approved" was given in the «marketing» chat, and the record ends: "The «marketing» chat follows this from now on for the Marketing tab's stages." Nothing shows it for other chats. For this account: ask before sending anything. | #139 C5 (1 Dec, 23:57); `CLAUDE.md`; `docs/uiux/README.md` |
| 111 | **wrong (no longer in force)** | Three tabs and «المزيد», not four. QA saw «خلاصة الفلوس \| الإيصالات \| التقارير \| المزيد». D-22's text still says four: the file was not brought up to date. | #229 point 4, C1, C2 (3 Dec); `admin-books.js:43-50` |
| 116 | imprecise | It records #229 point 4 as "«المزيد» sits on the tabs' line" and leaves out that four became three. | #229 body, point 4 |
| 115 | imprecise | The fold of row 1 is at 600 px or less and only while a books tab is open; the computer and tablets are unchanged. | D-59; #186 |
| 106 | imprecise | "B" is recorded as his OK to send three more Statistics points. That the default period stays «الشهر ده» is recorded as "Owner's choice, so no change", with no words of his. The same in its 3.2. | #123 C1 |
| 36 | imprecise (a name) | The hidden older entry is «المخزون» ("Stock") since 3 Dec (D-73). Conflict 19 and row 96 use the old name for the old screen, which is right for their dates. | `i18n-admin-shell.js:29`; commit `02a2d5a` |
| 81 | imprecise (its last column) | Choice A is: a "sample first" job shows its instruction on the job itself; "No separate sample step or record of the customer's answer (option B was not chosen)". So "the sample step stays visible on the job" should read "the sample instruction stays visible on the job". The sample's check on the board came on 30 Nov. | #35 C1; commit `37b51b0` |
| 17 | held; now live | `--ink-3` is `#646b7a` everywhere since 06:41. | #258 C1 (live `f5126ba`) |
| 29 | held; now live | The dashboard's "print queue" texts say «مستني يتبعت» ("waiting to be sent"); Finance's role line is «(إرسال للمطابع والورش، وفحص، وشحن)». | #259 C1 (live `49d110b`) |
| 74 | held; now live | As approved; a late job's row is about 220 px on a 360 px phone (the picture aimed at 190 to 200). | #251 C1 (live `49d110b`) |
| 79 | held; now live | Cards say «مدفوع» or «مستنية الدفع»; paid first, each group oldest first; sub-line «المدفوع الأول، وبعده الأقدم.» | #257 C1 |
| 107 | held; now live | D-74. Also applies to the «الأرقام» card. The words «… طلبات مدفوعة» and «مش محسوبين في المبيعات ولا في الربح» are the mock-up's drafts, open to the UX designer. | #260 C1 |
| 119 | held; now live | D-75: at shipping the books take the typed cost for anything with no real cost yet (new account 2160). #249 is closed. A new open decision came out of it: #266. | #249 C1, C2 |
| 98 | held; now live | #261 is merged: section 5. | #261 C2 |
| 65 | held; note out of date | #254 is live. A guest's orders join the account only when this browser holds the order's signed "placed here" mark and the order's mobile is the account's. See conflict 9 below. | #254 C1 |
| 59 | held; note out of date | #98: points 1, 2, 4, 5 are live; point 3 waits for the SMS code. The decision to hide is #57 C5 (29 Nov); the yes to the dashboard's label is C9 (1 Dec). | #57; #98 |
| 127 | held; note out of date | #250 is fixed and closed (06:41). | #250 C1 |
| 70 | holds | Read with section 3, not with conflict 8's note. | #67 body |
| 83 | holds | Card 13's five tasks are a to e as quoted in section 3; "the order of «الإنتاج»" shortens b. | card 13 |

### 4.3 Rows that hold, with a more exact source

| Row | The more exact source |
|---|---|
| 10 | His words in full: "They should see all what I approved. Always do that" (`docs/uiux/README.md`). |
| 26 | The rule's words are in #202 C16; C17 holds "Yes for all 3". |
| 99, 100 | "Main chat's 4 kinds" and "Used on hand-over" are in #202 C19 only. |
| 110 | "These stand; please don't ask him again" is in #142's body and C2. |
| 117 | "Agree about d50" is #142 C10. |
| 125 | "Send main chat later phases as well" is in #103's body only. |

### 4.4 Rows that hold as written (118), by the source opened

| Rows | Source opened |
|---|---|
| 2, 31, 41, 43, 52, 53, 57, 60, 68, 69, 75, 78, 103, 104, 128, 130, 138, 142 | #67 body, read whole: the layout, the screens table, decisions 1 to 7, the ten small calls; C1 to C5 for the stages. Also #68 body, #65 C1, #16 C1. |
| 4, 6, 8, 9, 11, 12, 13, 25, 27, 90, 91, 101, 133, 141 | `CLAUDE.md`'s dated decisions, with #36, #252, #144 C2, #240 body and C4, #202 C19 and C21 to C23, commits `ccb8521`, `1d00c17`, `a5d3e16`, `c1afdfd` |
| 1, 3 | `docs/uiux/review-2026-11-28/README.md` ("Parked by the owner (28 Nov, evening)"); `SCREENS-BRIEF.md` "The owner's rules (binding)" |
| 5, 50, 51, 92, 93, 94, 95, 96, 76, 143 | #202 body, C2, C3, C4, C9, C11, C17, C22, C23; W-3, W-14, W-19, W-24, W-53, W-69, W-71 |
| 15, 16, 22 | `2026-12-04-owner-questions/owner-decisions.md`; `status.md` |
| 49, 73, 126 | #240 C2 (additions A, 3, 4 to 6); D-72 |
| 33, 44, 58, 64 | #90; commit `ded1e7b` ("Get help", option B) |
| 47, 85 | #123 body and C2 |
| 46 | #129; `docs/uiux/decisions-2026-12-01/README.md` |
| 37, 134, 135, 136, 139 | #139 C1 to C4 |
| 38, 39, 112, 113, 114 | #142 C2 to C7; D-7 |
| 86, 87, 89 | #143 body, C1, C2; #157; #158; #159 |
| 62 | #136; #137; #150; commit `b962ffb` |
| 54, 56 | #30 C1, C2; commit `19553a4` |
| 42, 121, 123, 124 | #75 body |
| 21, 137 | #183 body, C1, C5; #201 |
| 131, 132 | #110; `docs/uiux/decisions-2026-11-30/README.md` |
| 14, 20, 23, 24, 28, 30, 32, 55, 63, 66, 71, 80, 82, 97, 102, 105, 109, 118 | #64 · #76 C2 · #41 body · #43 C1 · #4 C7, C10 · #246 · #122 and commits `37b51b0`, `fa039da` · #68 C1 · #9 C2 · #74 · #42 · #39 body and commits `1105b5a`, `9ad743e` · #99 body and #88 C2 · #229 · #230 · #47 C4 · #161 C1, C2 · #184 and D-57 |
| 19, 108 | #145 body, C2 and commit `7d8c54b`; D-4 |
| 18 | #67 C3; the comment in `public/css/admin-shell.css` |
| 34, 35, 40, 45, 48, 61, 72, 77, 84, 88, 120, 122, 129, 140, 144 | **Commit messages only** (`377a704`, `780817d`, `d18adce`, `8a828da`, `7cab218`, `7a7a972`, `397e674`, `e3a5fb4`, `006c02f`, `37b51b0`, `0fb2bcb`, `de9a63c`, `b5c177d`, `4f17168`, `c005c06`). Each says what the ledger says. Where a message says "Management's approved picture", I did not see the picture. |
| 67 | Commit `f5c5111` ("owner's decision, 25 Nov"), and still in the code: `src/app.js:9970` (`TEAM_VIEW_MS = 30 * 60e3`). The ledger's "unclear" becomes **yes, in force**. |

### 4.5 The 25 "two sources disagree" rows

| Conflict | Holds or wrong | The right reading | Source |
|---|---|---|---|
| 8 | **wrong (the card is misquoted)** | Section 3. | #67 body; card 13 |
| 16 | **wrong (not a conflict)** | The site has no dark theme (`grep prefers-color-scheme public/ src/`: nothing). The testers' rule means "check with the phone set to dark": the pages must stay light and readable. `standards.md` line 14 already says so. The two fit. | #145 C2; `docs/handoff/qa-security.md:86`; card 3; `docs/uiux/reference/standards.md:14` |
| 25 | **resolved** at 06:31, a minute after the ledger read it | "Management's decision (4 Dec 2026, in the Warehouse chat): "Keep the ui/ux wording"": the tick «يسلّم للمطابع والورش ويستلم منها», «فرق مطبعة/ورشة» (plural «فروق المطابع والورش»), «استلام من مطبعة أو ورشة», «تسليم لمطبعة أو ورشة», the panel «إرسال للمطبعة/الورشة». Live. | #261 C1, C2 |
| 9 | holds; now built | 28 and 29 Nov: guest orders attach "by phone only together with the SMS check"; "neither interim change". 4 Dec: yes to attaching when someone signs up "on the same phone with the same mobile number". #254 built the 4 Dec answer with a same-browser proof and "checked against #57". The record does not show that the 4 Dec question reminded him of his 29 Nov answer. | #38 body, C1; site-study `owner-decisions.md`; #254 C1 |
| 6, 23 | hold; now live | #259 is live; #253 and #264 fixed the leftovers («بيتعمل مخصوص ليك», «نعمل»). "The five texts of #246 keep «بينتج»." | #259 C1; #253 C1; #264 C1 |
| 1, 2, 3, 4, 5, 7, 10, 11, 12, 13, 14, 15, 17, 18, 19, 20, 21, 22, 24 | hold | In each, the later record is his own answer, as the ledger notes. | the sources each row names |

### 4.6 Its other sections

- **1.3, screen by screen:** the "Sent, not built" notes for «الإنتاج», «المراجعة», «كل الطلبات» and «الحسابات»
  are live now. The warehouse's tab «الورش» is named «المطابع والورش» since #261 (`wh.tab.ws`). The rest matches
  the sources I opened; I opened none of its 23 pictures.
- **3.1 and 3.2:** hold. One line to read with care: "A different default period … "B"" (row 106 above). Checked
  this session: #98 body ("The UI/UX chat's suggested wording was declined"), commit `780817d` ("Nothing about VAT
  or tax numbers for now (owner, 29 Nov)").
- **4, sent and not built:** nine of its eleven lines are live (#251, #254, #256 to #261, #249). Still not built:
  #255 items 1 and 2 (the token names, file by file) and #103's later phases. "In design, not sent" still stands.
- **"Open faults with no decision of his":** #247, #248, #250, #253 are fixed and closed (06:41). #120 is fixed
  and verified (the cancel form warns that work is out and stays in «عند المطابع والورش» until it is back). #98:
  points 1, 2, 4, 5 live; point 3 waits for the SMS code.
- **6, what it could not confirm:** `docs/warehouse/decisions.md` on this branch now has W-94 and W-96 to W-99
  (merged at 12:35). The no-in-house plan's stage 5 (warehouse) is live with #261.
- **For the words specialist, not a ledger error:** row 87 names the part «مين يطبع كل منتج» ("who prints each
  product"). That is still its title on the screen (`public/admin.html:346`, `houses.mapTitle`, English "Who
  prints each product"), while the screen's lead says «مين بيعمل كل منتج» ("who makes each product",
  `i18n-admin-tools.js:14`). The title is the 29 Nov picture's; the wording rule of 30 Nov is later. Also
  `public/js/i18n.js:1320-1321` still holds «اعمل عينة واحدة الأول» and "make one piece, check it … then make the
  rest" for a "sample first" job (choice A of 29 Nov, written when we made things ourselves); I did not check
  whether the screen still shows them.

## 5. Brought up to this morning

| Issue | State | What it changes on the dashboard | Ledger rows that now read differently |
|---|---|---|---|
| #251 | live `49d110b`, 08:27 | «الإنتاج» job rows: tags «⚡ سريع» and «متأخر» at most; plain lines (the order number opens the order and replaces «اعرض الطلب»; the printer's or workshop's name opens «عند المطابع والورش», with the kind, step and days out; a red line only when late); the group's name not repeated. The group order is unchanged. | 74; 1.3 «الإنتاج»; section 4 |
| #254 | live `49d110b` | Shop: «الكتاب مطبوع بالإنجليزي.» on the kids' book panel. Accounts: a guest's orders join the customer's own account on the same browser with the same mobile. No dashboard screen changed; «حسابات العملاء» already counted by mobile (#38), so for such accounts the customer's own list now matches it (not checked on screen). | 65; conflict 9; section 4 |
| #255 | open; item 3 live | No visible change: `--muted` and `--danger` are defined. The token names come file by file. | section 4 |
| #256 | live `49d110b`, all nine | «المطابع والورش» wording and no plain «خامة» (role ticks, the activity log, Finance's chips; the warehouse's lines came with #261); the new stock item's example «مثلًا بكرة خيط تطريز أبيض»; phone Back closes the «المزيد» sheet first; a visible focus ring in the accent colour (the dashboard search's border follows); «المخزن»'s two text links are links again, 44 px; English «اليوم» cards inside 360 px; «كل الطلبات» at 1366: order and customer columns at least 220 and 200 px. Shop: the editor's load failure, 44 px controls with 16 px field text, Back closes the header search. | 25, 26 (now applied); 1.3 «كل الطلبات»; conflict 25; section 4 |
| #257 | live `49d110b` | «المراجعة»: «مدفوع» / «مستنية الدفع» on each card, paid first then oldest, sub-line «المدفوع الأول، وبعده الأقدم.» The customer's order page says «✓ تصميم جاهز» for a ready design. | 79; 1.3 «المراجعة» |
| #258 | live `f5126ba`, 06:41 | The hint grey `--ink-3` is `#646b7a` on every screen. | 17 |
| #259 | live `49d110b` | The "print queue" texts say «مستني يتبعت»: payment hints and results, Review's lines, Finance's role line, warehouse lines, the shop-edit save, the printers' help, the activity log's «الإنتاج». No customer text says "we print". Plan §3.4 notes the change. | 28, 29; conflicts 6, 23 |
| #260 | live `49d110b`, D-74 | An order paid in advance and not marked paid is out of sales, costs, profit and the per-product list, in «الحسابات», «الإحصائيات» and the «الأرقام» card. A new line «لسه ما اتدفعش» under the sales, hidden when everything is paid. Money that did come in still counts in «فلوس دخلت فعلًا». | 107; 1.3 «الحسابات» |
| #261 | merged, live `49d110b` | «المخزن»: «مكان الإنتاج» is «مكان التسليم»; the waste form is for damage with us only («تلف عندنا بس: في التخزين أو النقل», no «طباعة غلط»); a gap at a printer or workshop is charged to it, and only Management can make it our waste, from «الموافقات»; the tab «المطابع والورش»; about 60 texts say «المطبعة/الورشة». The job's send panel gains «الخامة السادة اللي رايحة معاها» and makes the hand-over slip (waiting for the place's storekeeper to press «سلّم» when the sender lacks the tick; our free pieces already there count first). A job back with no slip is flagged on «المطابع والورش» and on the order's card: on the screen «اتسلّم للمطبعة/الورشة من غير إيصال» (`wh.ns.flag`); #261 calls it by its picture's name, «خلصت من غير إيصال». A slip refuses production supplies. | 98; 76, 91, 93, 100, 143 (more behind them); conflict 25 |
| #249 | closed 08:27, D-75 | The books take the typed cost at shipping for anything with no real cost yet (account 2160), and correct it when the real cost arrives. | 119 |
| #247, #248, #250, #253 | fixed 06:41 (`f5126ba`) | An embroidery-only job is priced as embroidery; in «جمّع واشحن» a printer's or workshop's line goes under the item's name; a bill line's asset row takes the full width on a phone; four customer texts say «بيتعمل مخصوص ليك». | "open faults"; 127 |
| #262 to #264, #269 | fixed 09:18 and 10:12 (`4af6e31`, `13c7d58`) | «جمّع واشحن» names stay beside their pictures; a gift's stock blank is booked to 5500; the order emails say «نعمل»; a kept returned piece is given as a gift only once. | — |

## 6. Missed decisions, each as a ready ledger row

Same columns as the ledger. "—" in the words column: the source records it in the chat's words only.

| # | Area | What he decided or approved | His words, where recorded | Date | Source | Still in force? | What it forbids or requires for a reorganization |
|---|---|---|---|---|---|---|---|
| M1 | OR | «مشاكل العملاء» writes order numbers as «POD-1004», like the rest of the dashboard. The WhatsApp reply keeps «#١٠٠٤». | — ("The owner approved sending these two") | 29 Nov, about 21:00 | #77 (live `b58c1fa`); #123 C1 point 8 | yes | One format for order numbers on every dashboard screen. |
| M2 | SH, MD | Catalogue's own «الأرقام» card folds on phones too; in English the folded line puts the title above; Statistics' "no change" note names the period on its own line. | "Yes send all 3 to the main chat" | 1 Dec, about 10:05 | #134 (live `9c53edb`) | yes | Keep the fold for every role that has the card. |
| M3 | HO, PR | One wording for pack quantities on the work plan and on «عند المطابع والورش»: «٣ باكوهات (٣٠٠ نسخة)». Products sold by the piece stay «٣ قطع». | — ("Management's decision (owner, 1 Dec 2026): one wording on both screens") | 1 Dec | #118 C3 | yes | The same quantity words wherever a job shows. |
| M4 | PR, HO | A lantern job's card shows «ملف الورشة كامل (ZIP)» first, as the recommended file, and the send panel offers it. | "with each order, in the admin panel, to send to the workshop" | 29 Nov | #84 C1, C2 (live `5942fdd`) | yes | The job card keeps the workshop pack one tap away. |
| M5 | OR, SH | Every order is marked delivered in the end, even late. A shipped order past its expected day shows on «اليوم» under «طلبات متأخرة». | — ("Management's rule (30 Nov)") | 30 Nov | #93 C2 (live `dc4aacb`) | yes | No automatic end for a shipped order; the reminder stays on «اليوم». |
| M6 | OR | "Nothing ships until every piece is done": the order panel's «تسجيل إنه اتشحن» / «اتسلّم» is refused while any piece is not done. It names the pieces and no longer asks "ship anyway?". | — (no words of his: a high QA fault fixed by the main chat, in line with N-1) | 3 Dec | #245 C4 (live `800aba0`) | yes | The order panel's ship step depends on every piece being back and checked. It is a built rule, not a wording he approved. |
| M7 | OR | "Make it again": the report stays «بنعملها تاني» until the new piece ships, and is "Solved" when it is delivered. The customer is told when the shop answers a report. | — ("Owner's decisions (29 Nov, in the QA chat)") | 29 Nov | #80 C1 | yes | «مشاكل العملاء» keeps the state «بنعملها تاني». |
| M8 | PR, HO | A names-list job may be split between printers and workshops; each part gets its own names, in order («الأسماء ١–٣ من ٥»). | — ("Management's decision (owner, 1 Dec 2026): yes") | 1 Dec | #119 C2 | yes | The split plan and the send panel carry the names per part. |
| M9 | MD | «الإحصائيات» marks profit «تقريبي» when costs are missing, as «الحسابات» does. | — ("Owner's decision (1 Dec 2026, in the QA chat): yes") | 1 Dec | #126 C1 | yes | The two screens mark approximate profit the same way. |
| M10 | PR | One «موصى به» per labelled group of files on a job card. An embroidery and print card keeps one in each group. | — ("Owner's decision (2 Dec 2026, 01:50 Cairo, in the QA chat): keep it (option 1)") | 1 to 2 Dec | #160 C1, C2 | yes | Do not reduce a card to one recommended file. |
| M11 | BK, WM | A bill's difference with what was counted in, short or over, is a line in the books' «مستني منك» for Finance and Management until it is decided. Packaging used in bulk has its own cost account, 5150 «التغليف المستخدم». The warehouse's first count's differences go to 3300 «أرباح محتجزة», later counts stay on «هالك وفروق جرد». | "2. ب"; "3. ا"; "1. ب" (his choices among the options shown) | 3 Dec | #202 C4; W-76; W-77; W-78 | yes | The books' "waiting for you" list is where stock and money meet. |
| M12 | HO | «فيلم DTF» is kept, as a film sent to a DTF printer: when sending, the agreed ready day, a note and «شوف الفيلم PDF»; after sending, «اختار ورشة الكبس». One send covers every item on the film. | "yes for all" (addition 1) | 3 Dec | #240 C2, C3 (live `42e02b6`); N-4 | yes | The screen stays. It sends; it does not make. |
| M13 | PR | The job card asks «على حساب مين؟» ("who pays?") when a job is made again: the printer or workshop by default; "ours" only by Management. | — (the main chat's record of how N-3 is built) | 3 Dec | #202 C15; N-3; `public/js/admin.js:2826` | yes; since #261 the warehouse charges the gap the same way | Keep the default and the Management-only switch. |
| M14 | HO | In «مين يطبع كل منتج» each product shows its photo beside its name, and the name links to the product. | — ("Pictures approved by Management (owner, 1 Dec 2026, main chat) with one change") | 1 Dec | #143 C1 | yes | Keep the photo and the link. |
| M15 | WORD, WM | The warehouse's words for printers and workshops follow the UI/UX account's wording. | "Keep the ui/ux wording" | 4 Dec | #261 C1 | yes | Use those words in every new picture of «المخزن». |
| M16 | GEN | Paid credits: always ask first; an approval covers only its batch. | — (`CLAUDE.md`: "owner's rule, 28 Nov 2026") | 28 Nov | `CLAUDE.md` | yes | No paid tools in this task. |
| M17 | GEN | Think every flow through as a whole cycle before drawing it: "what happens when the amount is less, more, late, missing, cancelled". | — (the UI/UX chat's note of his rule; the brief quotes it as his) | 28 Nov | `docs/uiux/README.md`; `brief.md` | yes | Every proposed screen is checked against the unhappy paths. |
| M18 | OR | The payment cycle's rules: an unpaid order is held 24 hours "for now" (a setting); less than the total: the order waits and a fresh hold starts; a part payment never completed, or more than the total, becomes credit; the delivery date counts from confirmed payment; no cancelling by the customer after payment; transfers are checked "within a few hours". | — ("Everything below is his decision unless marked as a note of mine") | 28 Nov | #30 C1 | yes (cash on delivery, kept then for the private preview, was removed on 1 Dec) | The order panel's payment box and the order's states must keep every one of these cases. |
| M19 | MK | «طريق الشراء» counts a path (each step is the visitors who got this far or further); orders still inside their hold show «مستنيين الدفع», not «وقفوا هنا». «المواسم» has five more seasons. | "2. Send"; "Yes for all" | 2 Dec | #170 (live `3b57797`); #183 point 2 (live `f5eaa5a`) | yes | — |
| M20 | GEN, HO | His eight answers on no printing in house, beyond rows 12, 90 and 91: blanks are provided per product, by us with a slip or by the printer or workshop (N-2); delivery promises stay 5 and 2 working days for now (N-5); customers are never told the printers' names (N-6); a job's price is booked when sent and corrected on return (N-7); only checking, packing and shipping at our place, and "We will own some equipment in the future" (N-8). | — (the plan's table of his answers) | 3 Dec | `docs/no-inhouse/plan.md` lines 15 to 22; #240 body | yes | Who brings the blank is set per product; no screen names a printer to a customer. |

Shop-side decisions found on the way, not rows for the dashboard: #61 C1 (customer emails, "choice C", 29 Nov),
#82 (free delivery decided after the coupon, 29 Nov), #29 C1 (declined: the header search reaching ready
designs, 29 Nov), #100, #101, #109, #127, #133, #171 (copy buttons on the order page, 2 Dec).

**Open with him, not answered** (not decisions): #266 (a real cost typed by hand in «الأرباح والطلبات» is never
booked: two options, for Management); #267 (should the «أخرى» estimate come back with a kept returned piece: the
main chat is asking him).

## 7. Who owns which screens, and what is open (light)

The table is section 8 of the digest. In short: the main chat owns the shell and every screen without its own
module (and does all the merging); the Warehouse chat owns «المخزن»; the Accounting chat owns the books row of
«الحسابات» and the «صندوقي» / «مرتبي» cards; the Marketing chat owns «التسويق»; the Print shop, CNC and laser
and Superhero-licence chats work through the main chat's files. This account designs only.

Of the 143 open issues, 116 already carry a "live" or "fixed" comment and were never closed (#67 itself is one;
#98 too, with its point 3 waiting for the SMS code). The 27 without one: #38 (waits for the SMS code), #111 (a
test the owner asked for), #133 and #176 (records), #212 to #227 and #233 (warehouse QA of 3 Dec: the titles of
the Warehouse chat's batches #234 and #241 name them as fixed; not checked one by one), and six from this
morning: #265 (the send panel's «على الإيصال» field at 1366 px), #266, #267, #268, #270 (the books and stock
around typed costs, gifts and kept returns), #271 («قائمة التعبئة» says one piece with a stock gift extra).

## 8. What I could not check

- **His own messages.** Only the chats' records exist. A quotation is exact as the source quotes him.
- **Pictures shown to him in other chats' own conversations** (the board «عند المطابع والورش», «الإحصائيات», the
  «الأرقام» card, the finance designs of 29 Nov, the accounting and warehouse pictures). So for rows 34, 35, 45,
  72, 84, 120 and 122 I confirm the record that he approved, not what the picture showed. One picture I did open
  answers part of the ledger's doubt: the warehouse picture wh-1, approved on 3 Dec, shows the menu with «المخزن»,
  «عند المطابع والورش», «مشاكل العملاء», «الإحصائيات» and the «التسويق» group in place. He was asked about the
  warehouse, not the menu.
- **The phone bars and «اليوم» of Marketing and of the storekeeper:** no record that he saw them. Still true.
- **The 207 pictures of 29 Nov:** not opened. The ledger opened 23.
- **Whether each approved thing looks as approved on the screen today:** nothing was run in a browser. Step 2e
  (QA of what went live this morning) does that for #251, #254 and #256 to #260.
- **The warehouse QA issues #212 to #227 and #233:** not checked one by one against the fix batches.
- **The role menu counts** (24, 13, 12, 5, 4, 4): not recounted after #261.
- **`context7`:** not needed for this task; the lowercase server does not connect here, as the brief says.
