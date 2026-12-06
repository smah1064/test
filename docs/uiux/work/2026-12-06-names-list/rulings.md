# Rulings by the chief of staff: #344 type or paste a list of names

## Ruling 1 (6 Dec 2026, after the study)

The helper's eleven points in `questions.md` ("For the chief of staff to rule") are accepted as recommended, with these notes:

- 1 and 2: one name per line by default, no title row; commas and semicolons never split a one-column paste; tabs mean columns; a switch «أول سطر عناوين» only when tabs are found.
- 3: repeated names are pointed out and can be removed in one tap, never blocked.
- 4 and 5: numbering's digits, padding and the words for a numbered list are drawn only after Management's answer to 71; the words in the cart, order page, e-mails and the team's panel are the main chat's and go with #382's words.
- 6: nothing is cleaned silently.
- 8: the text box is the source in step one; tapping a name in the tidy list shows it on the card and offers remove; fixing a name in place may come with step two if 72 is answered B.
- 9: the last check is a short summary card with no new tick (the proof already has the spelling tick).

## Ruling 2

The study's "Settled by existing rules" list is accepted, with one correction made in `questions.md`: the "same QR code on every copy" line is my ruling on #343 and awaits his answer to question 68; it is not an answer of his.

## Ruling 3

Question 72 is put to Management as one picture and one approval for the whole feature, with the build in two steps as the recommended option, so that he is not asked to approve two pictures.

## Ruling 4

The wrong price note on pack products (`merge.priceNote`, «نسخة لكل صف») is a fault of today's site in the same family as #382. Nothing is posted before his yes (question 73).

## Ruling 5 (6 Dec 2026, on the spec's five open points)

All five are accepted as recommended: a tabbed paste in step 1 uses the first cell and keeps the rest for step 2;
the offer to remove leading numbers shows when most lines have them (7 of 10, tunable by the builder); the last-check
card shows once per version of the list; long names are marked in batches on very long lists; the builder confirms
in code that a list survives a switch to a product without lists (it is kept and comes back, never lost silently).
One list at a time, a confirm before replacing a list, and an undo after removing a name or a list are accepted.

## Ruling 6 (6 Dec 2026, on `ds.md`)

- `ds.md` is accepted: existing parts everywhere, one new part M1 (the names list row with a 44 px remove target).
- **Names mode of the sheet:** «المزيد» → «قائمة أسماء» opens the sheet showing only the names panel (the two ways
  in, the box, the count, the list), not the whole product sheet with the pack grid above it. The box starts at three
  lines and grows; the count and «استخدم الأسامي دي» stay in view above the keyboard. Needs one check on a real phone
  (build file).
- The first 10 names show on a phone, then «اعرض الباقي» (rule 13 changes from 20).
- The undo toast is today's toast: 6 seconds (rules 9 and 18 change from 8).
- Counting words: "names" in the box and the list's header; copies or packs in the price line.
- Small buttons, chips, tabs and row numbers in this panel get a 44 px touch height.
A later ruling beats the spec; the UX designer updates `ux-spec.md` to match.

## Ruling 7 (6 Dec 2026, after looking at all 17 pictures)

The pictures are accepted, with one fix and these rulings on the designer's points:
- **Fix:** on a numbered list (N9, N9-list) the price bar says «٢٥ نسخة مرقّمة», not «٢٥ اسم» (a count says what it
  counts; the bar is the editor's own).
- The sheet keeps today's height in names mode, as drawn. The builder may try a taller one on a real phone, as long
  as the card stays in view; that is a build note, not a new picture.
- With the keyboard open (N2) the names panel fills the space above the keyboard; the builder lifts the editor's
  height freeze for this panel and checks it on a real Android phone and an iPhone.
- In the paste way, the help line is `merge.paste.help`; today's `merge.help` (about a file's title row) stays with
  the file way only.
- The numbering button's label is `merge.num.title` («رقّم النسخ»). The list header of a numbered list is «٢٥ نسخة
  مرقّمة» (new key `merge.num.count`, same forms as the main chat's numbered words).
- No «مكرر» tag on rows: repeats are shown by the warning's row numbers, which jump to the row.
- Long names wrap in the list so the whole spelling shows.
- On a phone a row's remove button shows when the name is tapped; on a computer it shows on every row.
- N12 (small states) stays in words.

## Ruling 8 (6 Dec 2026, after the final review: pass with fixes)

Fixes before the sheet:
1. `merge.cols.found` gets its forms: two columns «لقينا عمودين من جدول», three and more «لقينا {n} أعمدة من جدول».
   N10 is re-shot.
2. Ruling 7 named the numbered list's header `merge.num.count` by mistake: that key stays «كام رقم». The header gets
   its own key `merge.num.list` with the forms of the main chat's numbered words («نسخة مرقّمة واحدة»، «نسختين
   مرقّمتين»، «{n} نسخ مرقّمة»، «{n} نسخة مرقّمة»).
3. Every count sentence gets its forms for one, two, 3 to 10, and 11 and more: `merge.check.body`,
   `merge.replace.ask`, `merge.lead.done`, `merge.priceNote.packs`.
4. After «استخدم الأسامي دي» the box stays on top as the place to change names, and its button changes to an update
   button that is off until the box differs from the list (the UX designer writes its words and the rule). N3-top is
   re-shot in that state.
5. The row-number links in the repeat and long-name warnings get a 44 px touch target and a spoken name; the checks
   file covers every picture. The undo message is today's own toast and stays as today's.
6. The greyed «رقّم النسخ» (N9-greyed) is drawn as today's disabled button, not as an empty box.
7. N10's sample data shows different tables (1, 1, 2, 2, 3…). The title-row switch stays a tick box.
Ruled as they are:
- One computer picture is enough (lean rule); the sheet says the paste box and the last check are the same parts
  there.
- English stays in words (both languages are written for the builders), as on our other sheets.
- A list with no names keeps today's behaviour and today's sentence.
- Steps 1 and 2 are marked by the sheet's Part A and Part B.

## Ruling 9 (6 Dec 2026, on the build files' check: pass after small fixes)

- `merge.priceNote.packs.two` reads «هتدفع تمن باكوين، …», as the site's own «من باكوين».
- The pack test (a size with `pack` and `copies` above 0) was run against today's product data: it gives exactly
  business cards, flyers and ID cards, Management's list for 71 A. Table numbers and place cards carry `pack` with no
  `copies` and are single pieces.
- The new words file is the «editor» chat's choice; the build file only proposes it.
