# QA of the two build files, #344

Files: `handoff-editor.md` (35.8k characters), `handoff-main.md` (5.7k). Nothing committed or sent.

## Verdict: PASS (after the small fixes below)

## Checked and fine
- **Words (check 1).** I compared every Arabic and English row of the words tables, key by key, with `ux-spec.md` section 4. After my edit, 80 rows in the spec and 80 in the editor file are identical, with all plural forms. The «Words for your approval» lines on `sheet-content.md` (help, repeats, last check, packs, numbering greyed) equal the table rows. The numbered-list words in the main file equal the spec's note and ruling 8.
- **Rulings 1 to 8** are applied: update button, `merge.num.list` apart from `merge.num.count`, 10 names, 6 s toast, names mode, the greyed «رقّم النسخ», the two-form `merge.cols.found`, the tick box.
- **71 A / 72 B.** Step 1 is rules 1 to 30 and N1 to N8 plus N11. It needs no step-2 word or rule: the only forward mention is rule 3, which keeps the other cells of a tabbed paste. Step 2 is rules 31 to 36 and N9 and N10.
- **Seam (check 5).** Both files name `numbered: true` inside `merge`, say when it is set (the list's only column is the number column the customer made), say step 1 sets nothing, and say any change is agreed on #344 before coding.
- **Coverage (check 6).** The rules are all in the editor file (36 is the main file's too). N12 is in words (rules 18, 20, 21, 26 to 29). There are 17 distinct picture links (12 in step 1, 5 in step 2) and all 17 files exist in `img/`.
- **Owner rules (check 7).** None of these appear: «supplier», "we print", cash on delivery, people's names, secrets or real customers, em-dashes, en-dashes. «بينتج مخصوص ليك» is used. Management's words are exact with Cairo times: "1. yes to all three" (5 Dec), "70. Yes 71. A 72.b 73. Yes" (14:48), "Yes for 74 and 75" (15:32). The sample names are invented.
- **Standing alone (check 8).** Each file has one "How to check it" section and each says it is posted with Management's OK to send ("Yes for 74 and 75", 15:32). Both are well under 60,000 characters.

## What I fixed (before → after)
1. **`ux-spec.md` and `handoff-editor.md`, words table:** added `merge.cols.found.many`, «لقينا {n} عمود من جدول» / "Found {n} columns from a table (11 or more)". The existing `merge.cols.found` now reads "(3 to 10)" instead of "(3 or more)". The editor file's rulings line also says so.
2. **Rule 27 (both files):** «اقسم القائمة» → «قسّم القائمة», as in `merge.paste.tooBig`.
3. **Rule 20 (both files):** «القائمة محفوظة، هترجع لو رجعت لمنتج…» → the table's `merge.kept` words «…وهترجع لما تفتح منتج بيقبل قوايم أسماء».
4. **Rule 23 (both files):** the invented offer «شيل الأرقام من أول السطور» → `merge.lead.ask` «أغلب السطور بتبدأ برقم أو شرطة. نشيلها؟», as N5 draws it.
5. **Rule 31 (both files):** the button «رقّم من ١ لحد ٥٠» → the button «رقّم النسخ» (`merge.num.title`, ruling 7) and the result line «هيطلع من ٠١ لحد ٥٠».
6. **Rule 34 (both files, and the spec's N10 row):** "A switch" → "A tick box" (ruling 8).
7. **Pack products (check 3).** `handoff-editor.md` build must 2: it now says the rule is Management's list (business cards, flyers, ID cards: a whole pack per name, numbering greyed, packs price note; every other names product is single pieces). The test "a size with `pack` and `copies` above 0" is described as the builder's way to get exactly that list, to be verified against the product data. `handoff-main.md` section 5 now carries the same list and says the code test is the editor chat's to verify. I could not confirm in `src/products.js` that this test gives exactly those three products; the file asks the builder to check.
8. **Words file (check 4).** `i18n-names.js` was stated as a fact (lines 3 and build must 9). It is now "a proposal for you to decide, not a rule", and "if you prefer another place for the words, use it".

## Left for the chief of staff (real decisions only)
- **Plural «٢ باكو» (`merge.priceNote.packs.two`).** The two form reads «هتدفع تمن ٢ باكو». A natural Egyptian two form would be «باكوين». It is the spec's word and I did not change it, because ruling 8 and the sheet did not show it. Decide: keep, or change it in the spec and both files.
- **Out of scope but noticed.** The study says `packs()` in the editor is true for sizes with `pack` only, and my check of `public/js/editor.js` (line 7693) agrees. The builder's pack test therefore differs from it on purpose; the file says so.
