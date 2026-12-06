# QA of the three build files (#350), 6 Dec 2026

**Files:** `handoff-main-1.md`, `handoff-main-2.md`, `handoff-editor.md`. Read only; nothing edited. The line `APPROVAL: (waiting ...)` was not flagged, as agreed.

## Verdict: pass with fixes (7 must fix before sending, 8 nice to fix)

The rules (1 to 26), the numbers and the pictures are sound. Every word table matches `ux-spec.md` §5 exactly, and no new key exists in the code today. The must-fix items are small text corrections, not redesigns.

## Must fix before sending

1. **file 1 §3 S1 "Numbers"; file 1 §11 check 1.** Text: "Group ticks: ملابس, المنزل, إكسسوارات (with its one greyed), أدوات مكتبية (with its one greyed) show a dash". It should also list **المدرسة (3 of 4)**: some but not all are on, so it is a dash by ruling 3a and the rule in §3 "Common". `da-s1-ar-360-2.png` shows the dash on المدرسة. Source: ruling 3a. Owner: drafter.
2. **file 1 §9 point 11 and file 2 §9 point 11:** "the `exactShape` mark (open point 3)". In file 1 open point 3 is the two pickers; the mark is open point 4 (and ruling 1 point 3 already decided it: yes). In file 2 open point 3 is the 2000-design limit and the mark is not described anywhere in file 2. Fix: point to rule 9 and "decided 1"; give file 2 one sentence on the mark (a mark in the data for the 223 starter designs and laser/vector uploads).
3. **file 1 rule 14 and file 2 rule 14:** "Detaching it is not in this build (open point 4)". Neither file has this as an open point. It is ruling 1 point 4. Replace with "(decided: not in this build)" and add it to "Decided, for information".
4. **Question 54 "marked waiting wherever a rule depends on it"** (file 1 §2, file 2 §2). Rules 7 and 11, and S4 (file 1) and S9, S10 (file 2), carry no "waiting" mark in their text. File 2 names S4, which is not in file 2. Add "(waiting on question 54)" at rule 7, rule 11, S4, S9, S10, or drop the claim. Source: `rulings.md` ruling 1 point 1, `sheet-questions.md`.
5. **Today's words quoted wrong.** In file 1 rule 19 and file 2 rule 19 (and the `rd.waitTeam.*` mentions): «تعديل واحد مستني الإدارة». Today's `rd.waitTeam.one` is «تعديل واحد مستني موافقة الإدارة.» (`public/js/i18n-admin-library.js`; two: «تعديلين مستنيين موافقة الإدارة.»). Quote today's text or name only the key, since the keys are "reused as they are".
6. **`apv.notePh` contradiction.** §5.1 (both main files) lists it as "reused as they are". File 2 §9 point 9 then says to build «ملاحظة للمنتجات والتصميمات (لو حابب)», which is not today's «ملاحظة لـ{name} (لو حابب)». The key is shared with every other role's approval card. Decide: either a small fix to the shared key for names starting with «ال», or leave today's and drop point 9. Say which, and remove it from "reused as they are" if it changes.
7. **Plural form missing where a number varies: `da.sb.effect`** (both mains and the spec §5.4): «بالقسم ده هيبقى على {b} منتج بدل {a}» / "{b} products instead of {a}". For b = 3 to 10 Arabic needs «منتجات», and English needs "1 product". Use `rd.p.*` phrases for {b} and {a}, or four forms. The drafter should also check `da.sb.effect`'s English for 1.

(Cross-file gap, counted as must because "each file stands on its own": file 1 rules 14, 24 to 26 and its §5.9 plural line name keys whose words are only in file 2: `da.pr.follows`, `da.c.*`, `da.pr.shown/join/stay` ("above" is wrong in file 1); rule 21 says "words in section 5.10", which does not exist in file 1. Fix: add "words in file 2 §7" at those places, or copy the 6 `da.c.*` and 6 server rows into file 1.)

## Nice to fix

8. **Section numbering and leftovers (file 1).** `## 1. Screen by screen` sits after §8 and is a pasted block from `ds.md`: it has dangling references ("§2", "§3 point 6", "§4", "§5 item 1/8"), stray punctuation ("(built as `#hj-panel`,;", "stops page scroll,.") and stripped line references. Words sit under `## 7` but are labelled 5.1 to 5.9; §9 numbers skip (2, 3, 5, 6, 10 to 13); file 2 §9 skips 10. File 2 §8 says its parts are "as file 1", so file 2's S8 to S13 part notes only exist in that pasted block: keep it, but rename it "Parts per screen (from ds.md)" and clean the broken references.
9. **File 1 §9 point 12** speaks of "the lots" (`da-`, `db-`) and "card D": builders do not know these. Say "the pictures named above".
10. **Open points that are already decided.** File 1 open 4 (exactShape mark) is decided by ruling 1 point 3. File 2 open 2 says itself "decided; nothing to ask". Move both to "Decided". The rest are real builder questions with a recommendation (Q54 waiting is a Management question, already asked; the editor-picker hole, the two unpictured pickers, the 2000 limit, the editor's autosave).
11. **Unused keys:** `da.sub.one/two/few/many` (listed in §5.9, used nowhere in screens or rules) and `da.apf.stay` (card C uses the result sentence, not this key). Drop them or say where they show.
12. **File 1 S6b:** the full-summary example (26 + 3 − 1 = 28, acceptance check 6) never says which 3 are added and which 1 is removed; the S6 text shows only the 26 → 27 example. Name them, or point to `da-s6-ar-360-c.png`.
13. **File 1 rule 24 (and file 2 rule 24)** lists the editor's picker, search and colour choice in the main chat's "what the shop does". Add "(the «editor» chat builds these, see `handoff-editor.md`)". The main chat does not edit `editor.js` (`docs/handoff/editor.md`).
14. **Editor file §3, "All four are new keys":** say who adds them. They are shared strings (`public/js/i18n*.js`, `src/i18n.js`): the main chat adds them (file 2 §7); the editor chat only uses them. Otherwise the editor chat would edit a shared file.
15. **File 1 S1 text** has "Footer" twice (the «رجّعه لقائمة القسم» link and the panel footer); label the first "Link under the list".

## Should go to Management, not the builders

- **Licensed subjects have no product list.** S8 shows «التصميمات المرخّصة قايمتها لوحدها»; S9 has no switch for the licensed subject. So his answer 2's "per subject" and "per product" do not reach licensed designs; only per design and many at once do. His answer 6 says "fully allow with warning". This narrowing is not on the sheet's "Decided for you" box or in questions 54 to 56. Add one line to the sheet, or ask, before the builders get it.
- Everything else Management needs is already on the sheet (the editor-picker hole, the two unpictured pickers, the 57 correction).

## What I checked and how

**1. Rules.** I compared rules 1 to 26 in both main files with `ux-spec.md` §2: identical text. They match answers 1 to 8, 51 A, 52, 53 A and rulings 1 to 7:
- Subject lists and union (rules 1, 3); own additions and removals, a removal by hand beats every subject (4, 5).
- Exact-shape lock including 52 (9); licensed any product with warning, official art and draft kept (11); the 13 licensed ones not under 52 (10).
- Greyed products start off and ask once (6, S2); last colour cannot be unticked, server `colourNeeded` (12); text-only switch per 53 A (8); a design on no product leaves the shop and asks once (13).
- One save = one request = one card (17); waiting request as today (19, ruling 2); second change = second card (19b); the summary sheet on every save (17b); server refusals (21 to 23); every place in the shop (24).
- Checkout re-check with today's blocked item unchanged and «شارك» / «⋯» staying (25, rulings 6 and 7; file 2 S13c and build point 7).

No rule contradicts an answer. The licensed-subject narrowing (above) is the only gap.

**2. Words.** A script compared all 131 table rows and every inline key (`da.ap*`, `da.c.*`, server words) in the mains and the editor file with the spec, character by character. Result: 0 differences, 0 missing keys, 0 extra keys (the `da.sub.*` and `da.apf.stay` notes are about use, not text). Every `da.*` token in the three files is defined in the spec. In the code (`public/js/i18n*.js`, `src/i18n.js`, `src/`, `public/`) there is no `da.` key and none of the six server codes; `designChanged` exists with another meaning, as the files say. All reused keys exist today (about 50 checked); two quoted texts differ from today's: items 5 and 6. The four plural forms are given for `da.chg`, `da.sum.result`, `da.sum.resultD`, `da.pr.shown/join/stay`, `da.sub`; item 7 is the one miss. Keys both mains need are in both (the shared table in file 2; file 1 has its own).

**3. Standing alone.** File 1 and file 2 each carry the full rules 1 to 26. The gaps are in item 6's cross-file note and items 2, 3 and 8. The editor file names what it depends on (file 2 rules 21 to 24 and S13: the mark check, the two answers, `POD.designFor` with colour), asks the main chat for nothing the «editor» chat owns, and keeps shared-file changes in a `// ed:` wiring commit; the only gap is item 14.

**4. Pictures.** All 46 image paths named exist (19 in file 1, 27 in file 2; none in the editor file). The two superseded pictures are not named. All 37 pictures on the sheet are named in the files (7 named pictures are not on the sheet, by design: `da-s2-ar-360-2`, `da-s4-ar-360-3`, `da-s14-ar-1366-2/-3`, `db-s8-ar-360-a-2`, `db-s9-ar-360-2`, `db-s11-ar-360-b`). I opened `da-s1-ar-360-1` and `-2`: they match the text, and the ticks, dots, «٨ من ١٣», «٨ من ١٤», «٢ من ١١», «٣ تغييرات» and «معروض على ٢٧ منتج من ٦٩» agree. They also show المدرسة with a dash (item 1). I did not open the other pictures; their numbers were checked against the text only.

**5. Numbers (by hand).**
- 8+9+4+2+0+3+0+0 = 26; 13+14+5+3+11+4+18+1 = 69; 26 + 2 − 1 = 27; 26 + 3 − 1 = 28.
- 26 + 6 + 37 = 69; 26 + 6 = 32 (six named).
- 13 + 11 + 40 = 64; 12 + 10 = 22 and 1 + 1 = 2 stay; 27 → 28.
- 396 + 1 = 397; 397 + 15 = 412; 32 → 33 of 33; 16 follow = 15 join + 1 stays.
- 18 + 2 = 20 and 18 − 1 = 17 (18 codes counted in the list).
- 4 + 4 + 3 + 1 = 12; 4 + 7 + 1 = 12.
- CNC: 9 − 1 − 2 = 6; 183 + 40 = 223; 223 + 13 = 236 (matches the issue).
- Cart: 450 + 75 = 525.

All agree. The sums for the 69 products need no change.

**6. Owner rules.** No "supplier" / «مورد» / «محل» / «خامات» for makers, no cash on delivery, no in-house printing, no people's names (role names only; the S12 head shows the role), no secrets, no customer data. File 2 §6 says printers and workshops are never "suppliers".

**7. Open points.** Assessed above (item 10). Nothing decided by Management is reopened.

**8. Size** (`LC_ALL=C.UTF-8 wc -m`, `wc -c`):

| file | characters | bytes | with ~700 added |
|---|---|---|---|
| `handoff-main-1.md` | 59,441 | 65,742 | 60,141 characters: fits 65,536 with about 5,400 to spare |
| `handoff-main-2.md` | 59,328 | 67,146 | 60,028 characters: fits with about 5,500 to spare |
| `handoff-editor.md` | 7,813 | 8,057 | about 8,500: fits easily |

GitHub's limit is in characters, so the two main files fit. In bytes both are over 65,536 (65,742 and 67,146); that only matters if a tool counts bytes. The fixes above add under 1,500 characters in total, so they still fit. No third main file is needed. If it ever did, cut the duplicated blocks: the 26 rules, the §5 sample table and the shared-keys table (about 7,000 characters each file) could live in file 1 only, with file 2 pointing to it.
