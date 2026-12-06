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
