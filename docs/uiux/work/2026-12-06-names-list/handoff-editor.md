# Build file for the «editor» chat: type or paste a list of names, with numbering (#344)

**For:** the «editor» chat (`docs/handoff/editor.md`). The files this feature touches that are yours: `public/js/editor.js`, `public/editor.html`, `src/merge.js`, `src/merge-data.js`, and, **a proposal for you to decide, not a rule**, a new editor-owned words file such as `public/js/i18n-names.js` for the new `merge.*` words below (loaded from `editor.html`, so no shared words file changes); if you prefer another place for the words, use it. **The main chat's part** is in `handoff-main.md` (only the words of a numbered list in the cart, order page, e-mails, invoice and team's panel; step 2). Posted on #344 with Management's OK to send; each file stands alone.
**Written:** 6 Dec 2026, UI/UX account. Long version: `ux-spec.md` (rules 1 to 36), `rulings.md` (1 to 8; a later ruling beats the spec), `ds.md` (parts), `notes-nl.md`, `sheet-content.md`. Nothing here edits `src/` or `public/`. Questions on this go on #344.

## 1. What Management decided (his words, Cairo time)

- **5 Dec 2026, on the Research chat's Print.App comparison:** "1. yes to all three" (the fill-in form, the QR tool, and this one).
- **6 Dec 2026, 14:48:** "70. Yes 71. A 72.b 73. Yes" (70 belongs to #343).
  - **71 A:** numbering only on products sold as single pieces (invitations, greeting cards, certificates, name labels, sticker sheets, table numbers, place cards). On business cards, flyers and ID cards the numbering button is greyed with the reason. Pasting names works there, one pack per name as today.
  - **72 B:** one picture and one approval for the whole feature; you build it in two steps: **step 1** (paste box and tidy list) first, **step 2** (numbering and spreadsheet columns) second.
  - **73 yes:** the wrong price note on pack products («نسخة لكل صف») is added to #382 (done: https://github.com/smah1064/test/issues/382#issuecomment-7457657722). Your pack note below fixes it for names lists.
- **6 Dec 2026, 15:32:** "Yes for 74 and 75". **74:** the design is approved as drawn, with the words and the eight "decided for you" lines. **75:** these build files are posted on #344.
- **The eight "decided for you" lines:** (1) «قائمة أسماء» opens the names panel alone, not at the bottom of the product sheet; (2) one list at a time, a file over a typed list asks first; (3) removing a name or the list can be undone for 6 seconds; (4) repeats are pointed out and removable in one tap, never blocked; (5) a comma never splits a name, only tabs make columns; (6) empty lines and extra spaces are removed and the customer is told, leading numbers only if she says so; (7) 10 names first on a phone, then «اعرض الباقي»; (8) a typed list is stored and protected exactly like an uploaded file.

## 2. Two steps (build and send step 1 for merge first)

| | Step 1 (first `[MERGE]`) | Step 2 (second) |
|---|---|---|
| Rules | 1 to 30 | 31 to 36 (36 is the main chat's) |
| Screens | N1 to N8, N11 (N12 in words) | N9, N10 and the greyed numbering row |
| Words | the **Step 1** table (section 6) | the **Step 2** table |
| Content | paste box, tidy list, repeats, long names, remove, update button, WhatsApp leftovers, the 1,000 limit, the last check, the packs price note, names mode of the sheet | numbering on single-piece products (greyed on packs), columns from a pasted table, fixing a name in place, the numbered-list header |

Step 1 must not paint into a corner: a pasted line with tabs keeps its other cells (rule 3), and the list's shape (columns and rows, `st.mergeList`) does not change, so step 2 only adds to it.

## 3. The pictures (branch `uiux/design-work`, Arabic, 360 wide, 2x)

Drawn on the real `public/editor.html` with the site's own style sheets; the parse answer is faked with the sample story.
**Step 1:**
- [`nl-n1-ar-360.png`](https://github.com/smah1064/test/blob/uiux/design-work/docs/uiux/work/2026-12-06-names-list/img/nl-n1-ar-360.png?raw=true): N1, the names panel alone, empty: the two ways in, the box, the greyed button with «اكتب اسم واحد على الأقل».
- [`nl-n2-ar-360.png`](https://github.com/smah1064/test/blob/uiux/design-work/docs/uiux/work/2026-12-06-names-list/img/nl-n2-ar-360.png?raw=true): N2, typing with the keyboard open: the box, the count, the button above the keyboard.
- [`nl-n3-ar-360-top.png`](https://github.com/smah1064/test/blob/uiux/design-work/docs/uiux/work/2026-12-06-names-list/img/nl-n3-ar-360-top.png?raw=true): N3 top: the box stays above the list; the button reads «حدّث الأسامي», greyed, with «مفيش تغيير في الأسامي».
- [`nl-n3-ar-360.png`](https://github.com/smah1064/test/blob/uiux/design-work/docs/uiux/work/2026-12-06-names-list/img/nl-n3-ar-360.png?raw=true): N3, just after pasting 25 guests: count, tidy notes, repeat warning with its button, long-name warning.
- [`nl-n3-ar-360-scrolled.png`](https://github.com/smah1064/test/blob/uiux/design-work/docs/uiux/work/2026-12-06-names-list/img/nl-n3-ar-360-scrolled.png?raw=true): N3 end of the list: rows 7 to 10, «هيتصغر», «اعرض الباقي», the price note.
- [`nl-n4-ar-360.png`](https://github.com/smah1064/test/blob/uiux/design-work/docs/uiux/work/2026-12-06-names-list/img/nl-n4-ar-360.png?raw=true): N4, a name tapped: it shows on the card, its remove button is shown.
- [`nl-n4-ar-360-removed.png`](https://github.com/smah1064/test/blob/uiux/design-work/docs/uiux/work/2026-12-06-names-list/img/nl-n4-ar-360-removed.png?raw=true): N4, after removing: 24 names, price 288, the toast with «رجّعه».
- [`nl-n5-ar-360.png`](https://github.com/smah1064/test/blob/uiux/design-work/docs/uiux/work/2026-12-06-names-list/img/nl-n5-ar-360.png?raw=true): N5, WhatsApp leftovers offered with the example.
- [`nl-n6-ar-360.png`](https://github.com/smah1064/test/blob/uiux/design-work/docs/uiux/work/2026-12-06-names-list/img/nl-n6-ar-360.png?raw=true): N6, 1,200 pasted, the first 1,000 used, the warning.
- [`nl-n7-ar-360.png`](https://github.com/smah1064/test/blob/uiux/design-work/docs/uiux/work/2026-12-06-names-list/img/nl-n7-ar-360.png?raw=true): N7, the last-check card.
- [`nl-n8-ar-360.png`](https://github.com/smah1064/test/blob/uiux/design-work/docs/uiux/work/2026-12-06-names-list/img/nl-n8-ar-360.png?raw=true): N8, business cards, 5 names = 5 packs, 750 ج.م., the packs price note.
- [`nl-n11-ar-1366.png`](https://github.com/smah1064/test/blob/uiux/design-work/docs/uiux/work/2026-12-06-names-list/img/nl-n11-ar-1366.png?raw=true): N11, the same panel on a computer (wide picture; every row shows its remove button).

**Step 2:**
- [`nl-n9-ar-360.png`](https://github.com/smah1064/test/blob/uiux/design-work/docs/uiux/work/2026-12-06-names-list/img/nl-n9-ar-360.png?raw=true): N9, numbering on table numbers: start, how many, digits, padding, the result line.
- [`nl-n9-ar-360-list.png`](https://github.com/smah1064/test/blob/uiux/design-work/docs/uiux/work/2026-12-06-names-list/img/nl-n9-ar-360-list.png?raw=true): N9, the numbered list: header «٢٥ نسخة مرقّمة», the price bar says the same.
- [`nl-n9-ar-360-greyed.png`](https://github.com/smah1064/test/blob/uiux/design-work/docs/uiux/work/2026-12-06-names-list/img/nl-n9-ar-360-greyed.png?raw=true): N9, business cards: «رقّم النسخ» as today's disabled button with its reason line.
- [`nl-n10-ar-360.png`](https://github.com/smah1064/test/blob/uiux/design-work/docs/uiux/work/2026-12-06-names-list/img/nl-n10-ar-360.png?raw=true): N10, two columns pasted from a table: «لقينا عمودين من جدول», the tick, the field chips.
- [`nl-n10-ar-360-list.png`](https://github.com/smah1064/test/blob/uiux/design-work/docs/uiux/work/2026-12-06-names-list/img/nl-n10-ar-360-list.png?raw=true): N10, the list with two cells per row.

**The pictures' own, not to be built:** the grey keyboard in N2 (a drawing, to show what stays in view); the faked parse answers; the 6-second toast drawn static; scroll positions; the dimmed page behind N7; the sample card «مكتب النيل» and the place-card tent look; the guests, the company and its staff are invented. Prices are today's real prices (25 place cards 300, 24 = 288, 1,000 = 12,000, 5 business-card packs 750). List rows wrap a long name so the whole spelling shows (ruling 7). No «مكرر» tag on rows: repeats show through the warning's row numbers. Today's `merge.help` (about a file's title row) stays with the file way only; the paste way uses `merge.paste.help`.

## 4. The rules (`ux-spec.md` with rulings 1 to 8 applied)

**The two ways in (step 1)**
1. The panel «اطبع قائمة أسماء» offers two choices side by side: «اكتب أو الصق» (new, first and chosen) and «ملف إكسل / CSV» (today's upload and
   «ملف مثال», exactly as they are now).
2. «اكتب أو الصق» is one big box: **one name on each line**. There is **no title row**: the first line is a name, never a column title.
3. **Commas and semicolons never split a name** in this box. In step 1, a pasted line with tabs (a spreadsheet) uses its first cell as the name and says nothing; the other cells are kept for step 2 (rules 34 and 35 below).
4. While typing, the box shows a live count under it: «٢٥ اسم». The count is always in view, also with the keyboard open.
5. «استخدم الأسامي دي» turns the text into the list (one list at a time). Until then nothing is saved and the card is not changed.

**Tidying (step 1)**
6. Empty lines and extra spaces (inside a name, at its ends) are removed, and **the panel says so**: «اتشالت ٣ سطور فاضية» and «اتشالت المسافات الزيادة» (each shown only when it happened).
7. **Repeated names** are pointed out (count and row numbers, tappable like today's rows, each a 44 px target with a spoken name «اعرض الصف ٣: منى حسن») with one button «شيل المكرر» that keeps the first of each. Never blocked: two guests can share a name, and every copy is paid for (the note says so).
8. **Long names**: today's rule (shrinks to the width set in «عرض أطول اسم»; below 70 percent it is flagged). In the list on very long lists the marks are found in batches so the panel stays quick; the long name carries a small mark «هيتصغر» next to it, and today's line `merge.small` stays under the list.
9. **Removing a name**: each name in the list has a remove button (44 px, spoken as «شيل الاسم ٣: منى حسن»). It shows «اتشال الاسم» with «رجّعه» for 6 seconds (today's toast).
10. **Changing a name (step 1)**: in the text box, then press «استخدم الأسامي دي» again. The list below follows. Fixing one name in the list itself is step 2 (rule 35). **After the list is made the box stays on top as the place to change names**, and its button «استخدم الأسامي دي» becomes «حدّث الأسامي». The update button is **off until the box differs from the list** (greyed, with the line «مفيش تغيير في الأسامي»). Pressing it tidies again: the notes (empty lines, spaces) show again for this update, the count and the list follow, the card keeps the row on show (or row 1 if that row is gone), and a toast «اتحدّثت الأسامي» appears.
11. **Tapping a name** in the list shows it on the card (today's preview, same row-by-row preview, same «ارجع للتعديل»), and shows its remove button.
12. **The preview flipping stays exactly as today** (‹ › and «١ من ٥: أحمد علي»).
13. **Size of the list on a phone**: the list shows the first 10 names and a button «اعرض الباقي» (10 more at a time); the count, the price and «أضف إلى السلة» stay in view. The list's header and the box count say "names" («اسم»); the price line says copies or packs. Small buttons, chips, tabs and row numbers in this panel are 44 px high to touch.

**Price and the last check (step 1)**
14. The price line, the chip «٥ أسماء ✎» and the quantity box follow the list as today.
15. **The price note says what is really bought.** Single-piece products: today's line «هتدفع تمن ٥ نسخ، نسخة لكل صف». **Pack products** (business cards, flyers, ID cards): «هتدفع تمن ٥ باكو، باكو لكل اسم (١٠٠ كارت في الباكو)»: names packs, never "one copy per row".
    The pack size and its word («كارت» or «نسخة») come from the product.
16. **The limit is 1,000 names.** Beyond it: the first 1,000 are used and a warning with today's sentence (adapted: «القائمة فيها {n} اسم؛ هنستخدم أول {max}. قسّم القوائم الأكبر على أكتر من طلب.»). Counting stays live.
17. **Last check, before «أضف إلى السلة»**: a short card: «راجع الأسامي كويس»: the count, the first and last name, the packs or copies and the price, and «الطلب بينتج مخصوص ليك بالأسامي دي بالظبط.» Two buttons: «أضف إلى السلة» and «ارجع للأسامي». **No tick**: the proof already carries the spelling tick (`proof.ok`).
    Shown once per version of the list: not again until the list changes.

**Not losing a list (step 1)**
18. **Switching between the two ways**: both ways make the same list. A pasted list is kept when she opens the file tab; opening the file tab and uploading while a list exists asks «تستبدل الـ٢٥ اسم بالملف ده؟» («استبدل» / «سيب اللي عندي»). **«شيل القائمة» (and every replace) can be undone for 6 seconds** («رجّعها»).
19. A list loaded from a file with **one column** is shown in the paste box as text and can be edited. A list with several columns is shown in the file panel as today (no text box), until step 2.
20. **Switching the product**: the list stays kept. On a product without lists the panel disappears with the list kept, and one line says «القائمة محفوظة، وهترجع لما تفتح منتج بيقبل قوايم أسماء» (`merge.kept`). (Code today keeps the list in memory; `editor.js:491-494`.)
21. **Coming back to a saved design**: on the same phone the list is back (draft). On another phone the list is not shown (private): today's sentence `ed.listAgain` stays.
22. **Undo**: the list is not part of the card's undo (code: undo snapshots the card only). Typing in the box uses the keyboard's own undo; removing a name and removing the list have their own «رجّع». No claim that the main Undo restores names.

**WhatsApp leftovers and phones (step 1)**
23. When most lines (7 of 10) begin with a number, dot, dash or bullet (`١-`, `1.`, `-`, `•`), the panel **offers** to remove them («أغلب السطور بتبدأ برقم أو شرطة. نشيلها؟», `merge.lead.ask`) **showing the effect first** («١- أحمد علي» تبقى «أحمد علي»). Nothing is cleaned silently; «سيبها» keeps them.
24. Time stamps, «@» mentions and emoji are **not** cleaned (they may be part of a real name). She edits them in the box.
25. **Names mode of the sheet**: «المزيد» then «قائمة أسماء» opens the sheet showing only the names panel (the two ways in, the box, the count, the list), not the whole product sheet with the pack grid above it. **Keyboard open at 360**: the box starts at three lines and grows as she types; the count and «استخدم الأسامي دي» stay visible above the keyboard; the price bar hides while the box has focus. Paste works with a long press and with the keyboard's clipboard; no special paste button.

**Errors, no permission, offline (step 1)**
26. Empty box with «استخدم الأسامي دي»: the button is greyed, with the line «اكتب اسم واحد على الأقل».
27. Too big a paste (over 5 MB, the file limit): «اللصق كبير. قسّم القائمة على أكتر من طلب.»
28. The server's answers keep today's words (`mergeEmpty`, `mergeTooMany`, `mergeNotAllowed`, `mergeBad`, `mergeUnreadable`).
29. Offline: the paste and tidy work on the phone; the preview works; adding to cart says today's offline line.
30. Nobody else's list: only the customer's key, the order's link or the team can read it (`listOpenFor`): unchanged.

**Step 2: numbering and columns**
31. **Numbering** (the button «رقّم النسخ», `merge.num.title`; the result line «هيطلع من ٠١ لحد ٥٠») exists only on single-piece products (answer 71 A: invitations, greeting cards, certificates, name labels, sticker sheets, table numbers, place cards). Choices: start, how many, digits «١٢٣» or «123», padding (3 digits = «٠٠١»). It shows the first and last number («٠٠١ ... ٠٥٠»). Padded numbers are text. Default digits follow the card's own text language.
32. **On business cards, flyers and ID cards the numbering row is shown greyed with the reason**, never hidden: «الترقيم مش متاح هنا: كل اسم بياخد باكو كامل (١٠٠ كارت). تقدر تكتب أو تلصق أسامي.»
33. **Numbering with names**: if a list exists, the numbers are a new column «الرقم» on the same rows (the count follows the list); if there is no list, the numbers make the rows. Numbers above 1,000 are cut as in rule 16.
34. **Several columns (tabs)**: a spreadsheet paste is read as columns. A tick box «أول سطر عناوين» (off by default) uses line 1 as the titles; off, titles are «عمود ١»، «عمود ٢». Each column is a field chip as today («ضيف حقل»): a column is tied to a text on the design by tapping its chip or typing `{عمود ١}`; a column not used on the design is marked «مش مستخدم». Size and colour columns keep today's special meaning.
35. **Fixing one name in place** in the list (tap the name, edit, «تمام»); the text box then follows. 
36. **Words for a numbered list** (cart, order page, e-mails, the team's panel): «٥٠ نسخة مرقّمة» instead of «٥٠ اسم». These are the main chat's files and go with #382's words (rule: a count says what it counts).

**Rulings that changed the spec:** toast and undo are 6 seconds (rules 9, 18); 10 names first (13); the box stays on top and its button is the update button (10); names mode of the sheet (25); numbered list header is `merge.num.list`, not `merge.num.count` (ruling 7 and 8); the numbering button is `merge.num.title` and greyed as today's disabled button (N9); `merge.cols.found` has a two form (3 to 10, 11 and more); rules 20, 23, 27, 31 and 34 now quote the table's words.

## 5. Parts (`ds.md`)

Existing parts everywhere: side tabs (set `min-height: 44px`), global `textarea` (`dir="auto"`, 16 px on phones), `.btn` and `.btn-primary`, `.merge-sum`, `.merge-nav`, `.merge-warn`, `rowList` links (44 px), `.chip` (44 px), `.num-step` with `inputmode="numeric"` (not `type=number`: it drops Arabic digits), `.btn-group` with `aria-pressed`, `label.check`, the `#rights` dialog pattern for the last check (the plain button focused; Escape and tap outside go back), `POD.ask` for the replace question, `toast(msg, 'success', {label, run})` for undo (give the action `min-height` and `min-width` 44). **One new part, M1, the names list row:** a flex row in the `.layers li` look (radius 8, 1 px `--line`), minimum height 44, the row number at the start, the name in `<bdi dir="auto">` (wraps), the marks («هيتصغر») as the `.pill` warn tone, a 44 x 44 remove button at the end (shown on the tapped row on a phone, on every row on a computer), selected state with the accent border, focus ring 2 px. Step 2 adds a second cell per row. Direction: names `dir="auto"`; numbering boxes `dir="ltr"`; each printed number in its own `<bdi>`; the card is never mirrored. Colours: reuse `.merge-warn` for every new warning (raw colours stay, a known gap).

## 6. The words (copied from `ux-spec.md`; Arabic digits in Arabic screens as `POD.num`)


Reuse (unchanged): `merge.title`, `merge.upload`, `merge.example`, `merge.row`, `merge.prev`, `merge.next`, `merge.backToEdit`, `merge.showNames`, `merge.remove`,
`merge.insert`, `merge.fit`, `merge.small*`, `merge.empty*`, `merge.needList`, `merge.addField`, `merge.loaded*`, `buy.names*` (the count), the server's `mergeEmpty`,
`mergeTooMany`, `mergeNotAllowed`, `ed.listAgain`. Numbers in Arabic screens are the site's Arabic digits (`POD.num`).

**Step 1**

| Key | English | Arabic |
|---|---|---|
| `merge.tab.paste` | Type or paste | اكتب أو الصق |
| `merge.tab.file` | Excel / CSV file | ملف إكسل / CSV |
| `merge.paste.label` | Names, one on each line | الأسامي، اسم في كل سطر |
| `merge.paste.hint` | Type or paste your names here, one on each line. | اكتب أو الصق الأسامي هنا، اسم في كل سطر. |
| `merge.paste.help` | From WhatsApp or your notes: copy, then paste. | من واتساب أو النوتس: انسخ وبعدين الصق. |
| `merge.paste.use` | Use these names | استخدم الأسامي دي |
| `merge.paste.update` | Update names | حدّث الأسامي |
| `merge.paste.same` | No change in the names | مفيش تغيير في الأسامي |
| `merge.updated` | Names updated | اتحدّثت الأسامي |
| `merge.paste.none` | Write at least one name. | اكتب اسم واحد على الأقل. |
| `merge.paste.tooBig` | That paste is too big. Split the list into more than one order. | اللصق كبير. قسّم القائمة على أكتر من طلب. |
| `merge.tidy.empty.one` | 1 empty line removed | اتشال سطر فاضي واحد |
| `merge.tidy.empty.two` | 2 empty lines removed | اتشال سطرين فاضيين |
| `merge.tidy.empty.few` | {n} empty lines removed | اتشالت {n} سطور فاضية |
| `merge.tidy.empty.many` | {n} empty lines removed | اتشالت {n} سطر فاضي |
| `merge.tidy.spaces` | Extra spaces removed | اتشالت المسافات الزيادة |
| `merge.dup.one` | 1 name appears more than once. Row: | اسم واحد متكرر. الصف: |
| `merge.dup.two` | 2 names appear more than once. Rows: | اسمين متكررين. الصفوف: |
| `merge.dup.few` | {n} names appear more than once. Rows: | {n} أسماء متكررة. الصفوف: |
| `merge.dup` | {n} names appear more than once. Rows: | {n} اسم متكرر. الصفوف: |
| `merge.dup.note` | Two guests can share a name. Every copy is paid for. | ممكن اتنين يبقى اسمهم واحد. كل نسخة بتتحسب. |
| `merge.dup.remove` | Remove repeats (keep the first) | شيل المكرر (الأول بس يفضل) |
| `merge.long.mark` | Will print smaller | هيتصغر |
| `merge.name.remove` | Remove this name | شيل الاسم ده |
| `merge.name.removeRow` | Remove name {i}: {name} (spoken) | شيل الاسم {i}: {name} |
| `merge.rowLink` | Show row {i}: {name} (spoken) | اعرض الصف {i}: {name} |
| `merge.name.removed` | Name removed | اتشال الاسم |
| `merge.undo` | Undo | رجّعه |
| `merge.undo.list` | Undo | رجّعها |
| `merge.more` | Show more | اعرض الباقي |
| `merge.replace.ask.one` | Replace your 1 name with this file? | تستبدل الاسم الواحد بالملف ده؟ |
| `merge.replace.ask.two` | Replace your 2 names with this file? | تستبدل الاسمين بالملف ده؟ |
| `merge.replace.ask.few` | Replace your {n} names with this file? | تستبدل الـ{n} أسماء بالملف ده؟ |
| `merge.replace.ask.many` | Replace your {n} names with this file? | تستبدل الـ{n} اسم بالملف ده؟ |
| `merge.replace.yes` | Replace | استبدل |
| `merge.replace.no` | Keep my list | سيب اللي عندي |
| `merge.kept` | Your list is kept. It comes back on a product that takes name lists. | القائمة محفوظة، وهترجع لما تفتح منتج بيقبل قوايم أسماء. |
| `merge.lead.ask` | Most lines start with a number or a dash. Remove them? | أغلب السطور بتبدأ برقم أو شرطة. نشيلها؟ |
| `merge.lead.example` | “1- Ahmed Ali” becomes “Ahmed Ali” | «١- أحمد علي» تبقى «أحمد علي» |
| `merge.lead.yes` | Remove them | شيلها |
| `merge.lead.no` | Keep them | سيبها |
| `merge.lead.done.one` | Removed from 1 line | اتشالت من سطر واحد |
| `merge.lead.done.two` | Removed from 2 lines | اتشالت من سطرين |
| `merge.lead.done.few` | Removed from {n} lines | اتشالت من {n} سطور |
| `merge.lead.done.many` | Removed from {n} lines | اتشالت من {n} سطر |
| `merge.truncatedPaste` | Your list has {n} names; the first {max} are used. Split bigger lists into more orders. | القائمة فيها {n} اسم؛ هنستخدم أول {max}. قسّم القوائم الأكبر على أكتر من طلب. |
| `merge.priceNote.packs.one` | You pay for 1 pack of {c} {what}, for 1 name. | هتدفع تمن باكو واحد، لاسم واحد ({c} {what} في الباكو). |
| `merge.priceNote.packs.two` | You pay for 2 packs of {c} {what}, one pack for each name. | هتدفع تمن باكوين، باكو لكل اسم ({c} {what} في الباكو). |
| `merge.priceNote.packs.few` | You pay for {n} packs of {c} {what}, one pack for each name. | هتدفع تمن {n} باكو، باكو لكل اسم ({c} {what} في الباكو). |
| `merge.priceNote.packs.many` | You pay for {n} packs of {c} {what}, one pack for each name. | هتدفع تمن {n} باكو، باكو لكل اسم ({c} {what} في الباكو). |
| `merge.check.title` | Check your names | راجع الأسامي كويس |
| `merge.check.body.one` | 1 name: {first}. | اسم واحد: {first}. |
| `merge.check.body.two` | 2 names. First: {first}. Last: {last}. | اسمين. أولهم {first} وآخرهم {last}. |
| `merge.check.body.few` | {n} names. First: {first}. Last: {last}. | {n} أسماء. أولهم {first} وآخرهم {last}. |
| `merge.check.body.many` | {n} names. First: {first}. Last: {last}. | {n} اسم. أولهم {first} وآخرهم {last}. |
| `merge.check.made` | Your order is made specially for you with these names, exactly. | الطلب بينتج مخصوص ليك بالأسامي دي بالظبط. |
| `merge.check.back` | Back to the names | ارجع للأسامي |

(Add to cart in the card is the site's own existing «أضف إلى السلة» key. `{what}` is «كارت» / «نسخة», “cards” / “copies”, from the product's pack word.)

**Step 2**

| Key | English | Arabic |
|---|---|---|
| `merge.num.title` | Number the copies | رقّم النسخ |
| `merge.num.from` | Start at | يبدأ من |
| `merge.num.count` | How many | كام رقم |
| `merge.num.list.one` | 1 numbered copy | نسخة مرقّمة واحدة |
| `merge.num.list.two` | 2 numbered copies | نسختين مرقّمتين |
| `merge.num.list.few` | {n} numbered copies | {n} نسخ مرقّمة |
| `merge.num.list.many` | {n} numbered copies | {n} نسخة مرقّمة |
| `merge.num.digits` | Digits | شكل الأرقام |
| `merge.num.digits.ar` | ١٢٣ | ١٢٣ |
| `merge.num.digits.en` | 123 | 123 |
| `merge.num.pad` | Digits in each number (3 gives 001) | عدد الخانات (٣ يعني ٠٠١) |
| `merge.num.result` | It prints {first} to {last} | هيطلع من {first} لحد {last} |
| `merge.num.add` | Add the numbers | ضيف الأرقام |
| `merge.num.column` | Number | الرقم |
| `merge.num.no` | Numbering is not available here: each name takes a whole pack ({c} {what}). You can still type or paste names. | الترقيم مش متاح هنا: كل اسم بياخد باكو كامل ({c} {what}). تقدر تكتب أو تلصق أسامي. |
| `merge.cols.found.two` | Found 2 columns from a table | لقينا عمودين من جدول |
| `merge.cols.found` | Found {n} columns from a table (3 to 10) | لقينا {n} أعمدة من جدول |
| `merge.cols.found.many` | Found {n} columns from a table (11 or more) | لقينا {n} عمود من جدول |
| `merge.cols.header` | First line is column titles | أول سطر عناوين |
| `merge.cols.default` | Column {n} | عمود {n} |
| `merge.cols.unused` | Not used | مش مستخدم |
| `merge.name.edit` | Edit this name | عدّل الاسم ده |
| `merge.name.done` | Done | تمام |

## 7. Build musts

1. **The reader's paste mode** (`src/merge-data.js`, route in `src/app.js` is wiring): line 1 is a name, never a title; a Latin comma or semicolon never splits a name; a one-name list works (today it answers «empty»); empty lines and extra spaces are removed and counted so the panel can say so; tabs keep today's column detection. Today a pasted «أحمد علي / منى حسن» gives the title «أحمد علي» and one row. The paste can run in the browser, or go through `/api/merge/parse` with a flag; your choice, but one reader's rules in one place.
2. **Pack size from the product's sizes** for the packs price note. Do **not** use the editor's `packs()` helper for this: it is true for table numbers and place cards too (their sizes carry `pack: true` with no `copies`). **The rule is Management's list (answer 71 A): business cards, flyers and ID cards are pack products, each name is a whole pack, numbering is greyed there and the packs price note is used there; every other names product (invitations, greeting cards, certificates, name labels, sticker sheets, table numbers, place cards) is single pieces.** Reading the product's data, a size with `pack` and `copies` above 0 is the builder's way to get exactly that list: verify against the product data that it gives these three products and no other, and fix the data or the test if it does not. This fixes the fault noted on #382 for names lists. Numbering (step 2) is greyed on exactly these three products.
3. **The list's own undo:** the card's undo does not cover the list (it snapshots the card only). Removing a name, removing the list, replacing it and updating it have their own «رجّعه» / «رجّعها», 6 seconds, today's toast.
4. **The list is kept on a product switch** and comes back on a product that takes one (`editor.js` 491 to 494 keeps it in memory; confirm). Drafts keep the tidied rows as today; the typed text itself is not stored.
5. **Names mode of the sheet:** «المزيد» then «قائمة أسماء» (and `?names=1` from the product page) shows only the names panel in the sheet, title «اطبع قائمة أسماء». The editor freezes its height while a field has focus (`public/editor.html` near lines 40 to 43) so the keyboard covers the lower part: lift the freeze in names mode so the box, the count and the button stay above the keyboard. **Try it on a real Android phone and an iPhone with the keyboard open.** The sheet may be taller than today's if the card stays in view.
6. **44 px targets** for every new or changed small control, chip, tab, remove button and row-number link in this panel; **spoken names** with `merge.rowLink` and `merge.name.removeRow`; live count with `aria-live="polite"`; the greyed button with its reason read through `aria-describedby`.
7. **A typed list is stored and protected exactly like an uploaded file:** same design file, same `listOpenFor`, same cart key. Nothing is sent anywhere except the existing route. Limits unchanged: 1,000 names, 5 MB, 20 columns, 200 characters a cell, the ten products, the server's `cleanMerge` checks.
8. **Marking long names** uses today's 70 percent rule; on very long lists measure in batches so the panel stays quick.
9. **Which file is whose.** Yours, no wiring: `editor.js`, `editor.html`, `merge.js`, `merge-data.js`, the words file you choose (proposal: `i18n-names.js`), the editor's own selectors in `styles.css`. **Wiring, in its own commit "Wiring (main chat to review): names list", lines marked `// ed:`:** `src/app.js` (the parse route's paste flag if you use one; `cleanMerge` accepting `numbered`, step 2), `public/js/i18n.js` only if you must change today's `merge.priceNote` or `merge.count` (prefer not).

## 8. The seam with the main chat (step 2)

For a numbered list the cart, order page, e-mails, invoice and team's panel must say «٢٥ نسخة مرقّمة», not «٢٥ اسم». They read the item, so the item must say what the list is. **Proposed field: `numbered: true`** inside `merge` (the design's `merge` and the cart item's `merge: { count, columns, numbered }`, `src/app.js` near 502, 5577, 6365). Set when the list's only column is the number column the customer made with numbering; a list that has names (with or without a number column) is a names list and says «اسم». The server's `cleanMerge` copies it as a boolean and ignores anything else. **Any change to this name or meaning is agreed by both chats on #344 before coding.** Step 1 sets nothing.

## 9. How to check it (Arabic 360, then English; business cards and place cards)

1. «المزيد» then «قائمة أسماء»: the panel opens alone; two ways in; the box is three lines and grows; with the keyboard open (real Android phone and iPhone) the count and the button are visible.
2. Paste «أحمد علي / منى حسن / سارة» as three lines: three names, the first is not a title. Paste «Ahmed, Ali» then a second line: one name, not two columns. One name alone works.
3. Paste with blank lines, double spaces and a repeated name: the notes say what was removed; the repeat shows its rows with a 44 px link and a remove button that keeps the first; nothing is blocked.
4. Paste a name longer than the box: «هيتصغر» marks it; the line `merge.small` is under the list.
5. Tap a name: it shows on the card; remove it: the count and price drop; «رجّعه» brings it back within 6 seconds. Remove the whole list, then «رجّعها».
6. Change the text, the button is «حدّث الأسامي»; it is off with «مفيش تغيير في الأسامي» until the text differs; pressing it shows the notes again and the card keeps its row.
7. Paste lines starting «١-» or «1.»: the offer shows an example first; «سيبها» keeps them; the count of lines says `merge.lead.done.*`.
8. Paste 1,200 lines: the first 1,000 are used, the warning shows; the list shows 10, then «اعرض الباقي».
9. Business cards, 5 names: 5 packs, 750 ج.م., the note names packs of 100 cards. Table numbers: «نسخة لكل صف».
10. «أضف إلى السلة» shows the last-check card once; no tick; «ارجع للأسامي» returns. Upload a file over a typed list: the question appears; the answer keeps or replaces; the cart, order page and the printer's files are as today for the same list.
11. Switch product to one without lists and back: the list comes back. Reopen the design on another phone: today's «ارفع القائمة تاني» sentence.
12. Step 2: table numbers, numbering 1 to 25 with «٠١» padding and both digit styles; business cards show the numbering greyed with its reason; a tab-separated paste shows «لقينا عمودين من جدول»; the tick for titles; a column chip goes on the card.

## 10. Not in this build

A different QR code per name; several copies of each name; sorting or searching; import from Google Sheets or contacts; more than 1,000 names; lists on clothing or other products; changing a list after the order is placed; the fill-in form (#342, parked); the words in the cart and team's panel (the main chat's, `handoff-main.md`); any change to the proof, its tick or what the printer or workshop receives.
