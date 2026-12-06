# UX spec: type or paste a list of names, with numbering (#344)

Task 2026-12-06-names-list. Inputs: `source-issue-344.md`, `study.md`, `questions.md`, `rulings.md` (1 to 4), `owner-answers.md`
(Management, 6 Dec 2026, 14:48 Cairo time: **71 A**, **72 B**, 73 yes). Draw Arabic at 360 wide first; one computer screen (N11).
**Step 1** and **step 2** mark the two builds (answer 72 B: one picture and one approval, built in two steps). Role names only.
«…» Arabic, “…” English. Nothing is drawn yet. File lines are from `study.md`.

## 1. Who and why

- A customer on a phone (most are) with a guest list in a WhatsApp group or the phone's notes: place cards, table numbers, invitations.
- A small company ordering business cards for five people; a school ordering name labels.
- She knows copy and paste. She does not have, and will not make, an Excel file.
- She wants: names in, see them on the card, know how many and what it costs, nothing lost or charged by surprise.
- Sample story used everywhere: **Mona and Karim's wedding** (place cards and table numbers: «أحمد علي»، «منى حسن»، «سارة»،
  «Omar Khaled»، «منى حسن» again, «عمر خالد»), and **مكتب النيل**, five business cards.

## 2. Rules (what happens)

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

## 3. Screens

Each: what it shows, **state**, step. Arabic 360 unless said.

| # | Screen | State | Step | On it |
|---|---|---|---|---|
| N1 | The panel, nothing yet (table numbers, wedding) | empty | 1 | Title «اطبع قائمة أسماء», help line, the two choices «اكتب أو الصق» (chosen) and «ملف إكسل / CSV», under it the box with its hint and the greyed «استخدم الأسامي دي». On a no-field design the line `merge.needList`. |
| N2 | The box with the keyboard open | typing | 1 | Sheet in names mode, box three lines tall and growing, live count «٦ أسماء», the button above the keyboard, price bar hidden. Mona and Karim's six lines typed. |
| N3 | Just after pasting and pressing the button | tidy list | 1 | Count «٥ أسماء» (after removals), «اتشالت سطر فاضي واحد»، «اتشالت المسافات الزيادة»; the list; «منى حسن» marked as repeated with «شيل المكرر» and the note «ممكن اتنين اسمهم واحد، وكل نسخة بتتحسب»; a long name «ليلى عبد الرحمن محمد السيد» with «هيتصغر»; the price note. Top: the box stays above the list, its button now «حدّث الأسامي», greyed with «مفيش تغيير في الأسامي» until the text differs from the list. |
| N4 | A name tapped | selected | 1 | The card shows «سارة»; the strip «٣ من ٥: سارة» with ‹ ›; its remove button; «ارجع للتعديل». After removing: toast «اتشال الاسم» with «رجّعه». |
| N5 | WhatsApp leftovers offered | offer | 1 | A pasted list with «١- أحمد علي» lines; the card «أغلب السطور بتبدأ برقم أو شرطة. نشيلها؟» with the before and after and «شيلها» / «سيبها»; count and button wait. |
| N6 | Over 1,000 | limit | 1 | Count «١٠٠٠ اسم»; the warning «القائمة فيها ١٢٠٠ اسم؛ هنستخدم أول ١٠٠٠…»; the list loads in pieces with «اعرض الباقي». |
| N7 | The last check | confirm | 1 | Card «راجع الأسامي كويس»: «٥ أسماء. أولهم أحمد علي وآخرهم عمر خالد.» price, «الطلب بينتج مخصوص ليك بالأسامي دي بالظبط.» «أضف إلى السلة» / «ارجع للأسامي». No tick. |
| N8 | Pack product: مكتب النيل business cards, 5 names | pack | 1 | List of five staff; price «٧٥٠ ج.م.»; note «هتدفع تمن ٥ باكو، باكو لكل اسم (١٠٠ كارت في الباكو)»; chip «٥ أسماء ✎»; the numbering row greyed with its reason when step 2 is on (drawn greyed). |
| N9 | Numbering on table numbers | numbering | 2 | Start ١، عدد ٢٥، digits «١٢٣» / «123», padding ٢، the result «٠١ ... ٢٥»; the card shows «٠٧»; the list column «الرقم». With names already there: the numbers become a column on the same rows. |
| N10 | Two columns from a spreadsheet | columns | 2 | «لقينا عمودين من جدول»; tick box «أول سطر عناوين»; the two chips «{الاسم}» «{الطاولة}»; the list as two columns; «مش مستخدم» on the unused one; the card shows «أحمد علي - طاولة ٣». |
| N11 | Computer, 1366 wide | all | 1 and 2 | Left panel as N3 with the list; the card large with the preview strip; the last-check card as a dialog. Twin only because the list beside the card is wider. |
| N12 | States that matter | various | 1 | In words and small strips: empty box (N1), «اكتب اسم واحد على الأقل», a replace confirm, undo toast after «شيل القائمة», a list on another phone (`ed.listAgain`), product with no lists (rule 20), error from the server, offline. Draw only the replace confirm and the undo toast. |

## 4. Words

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

**For the main chat, with #382's words** (not in the editor's files): `ticks.numbers.*` and `buy.numbers.*`: “50 numbered copies” / «٥٠ نسخة مرقّمة» (forms: «نسخة مرقّمة واحدة»، «نسختين مرقّمتين»، «٥ نسخ مرقّمة»، «٥٠ نسخة مرقّمة»), used in the cart, order page, e-mails, invoice and the team's panel when the only column is a number.

## 5. What stays exactly as today

The ten products; 1,000 names; 5 MB; 20 columns; 200 characters a cell; the file route (`/api/merge/parse`) and its limits and words; «ملف مثال»; the fields in `{ }`, the chips, the fit slider and `merge.small`; the preview flipping; Size and Colour columns;
price per row; one list in the design's folder, private (`listOpenFor`); the proof with its spelling tick and 3 sample rows; the team's 200 names; the printer's PDF, ZIP, CSV and names ZIP; the same QR code on every copy; no finishes or other changes. No cash on delivery anywhere; making is «بينتج مخصوص ليك», never "we print".

## 6. Open points for the chief of staff

None open. The five earlier points are accepted (ruling 5) and are now rules: a tabbed paste uses the first cell and keeps the rest (rule 3); leading numbers are offered when most lines have them, 7 of 10, tunable (rule 23); the last check shows once per list version (rule 17); long names are marked in batches on very long lists (rule 8); a list survives a switch to a product without lists and comes back, which the builder confirms in code (rule 20). One check for the build file: names mode and the keyboard on a real phone (rule 25).

## 7. Build points for later (short)

- **The reader** (`parseTable`, `src/merge-data.js`) takes line 1 as the title and splits at a Latin comma: the paste path needs a "no title, one column, no delimiter guessing" mode (and a one-name list must not give `empty`). Tabs keep today's detection.
- **Pack size** is known per product (`sizes[].copies`, `pack`; `products.js`): the price note reads it. Table numbers, place cards and invitations are single pieces; business cards, flyers and ID cards are packs.
- **Undo** does not cover the list: removing a name and removing the list need their own undo (rule 22).
- **Draft** saves `mergeList` as today (`editor.js:323`, `:494`); the pasted text itself is not stored, only the tidied rows.
- **Shared files** (main chat, with #382): cart, order page, e-mails, invoice, team's panel words for a numbered list; `merge.priceNote` for packs (73 yes: a comment on #382).
- Both tabs make the same `st.mergeList`; nothing new is sent to the server except through `/api/merge/parse`.
