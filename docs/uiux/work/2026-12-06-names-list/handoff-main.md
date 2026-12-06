# Build file for the main chat: the words of a numbered list (#344, step 2)

**For:** the main chat. **Its pair:** `handoff-editor.md` (the «editor» chat builds the whole feature in the names panel: paste box, tidy list, numbering, columns). This file covers only what is in the main chat's files. Posted on #344 with Management's OK to send; each file stands alone.
**Written:** 6 Dec 2026, UI/UX account. Long version: `ux-spec.md` (rule 36), `rulings.md`, `owner-answers.md`. Nothing here edits `src/` or `public/`.

## 1. What Management decided (his words, Cairo time)

- **5 Dec 2026:** "1. yes to all three" (the fill-in form, the QR tool, and this one).
- **6 Dec 2026, 14:48:** "70. Yes 71. A 72.b 73. Yes" (70 belongs to #343). **71 A:** numbering only on single-piece products (invitations, greeting cards, certificates, name labels, sticker sheets, table numbers, place cards); greyed with the reason on business cards, flyers and ID cards. **72 B:** one picture, one approval, built in two steps: paste box and tidy list first, numbering and spreadsheet columns second. **73 yes:** the wrong price note on pack products is on #382 (https://github.com/smah1064/test/issues/382#issuecomment-7457657722).
- **6 Dec 2026, 15:32:** "Yes for 74 and 75": the design and words are approved as drawn; these build files are posted on #344.

## 2. Step 1 needs nothing from you except review

The paste box, tidy list, update button, last check, packs price note and names mode of the sheet are all in the editor's panel. The «editor» chat sends them as a `[MERGE]` with its "Wiring (main chat to review)" commit (the parse route and `cleanMerge` in `src/app.js`); you review that, run the full gate, deploy and post "Live at". The packs price note it fixes is the one added to #382; the item line's «٦٠ قطعة» fix of #382 stays yours.

## 3. Step 2: the words of a numbered list

A list made only of numbers (tickets, table numbers 1 to 50) is not a list of names. Wherever the site now says «٢٥ اسم» for a names list, a numbered list says «٢٥ نسخة مرقّمة». It is the same rule as #382: a count says what it counts. Decide these words together with #382's `ticks.names.*` change; one change, one pass.

Picture of the editor's side (the price bar and the list header): [`nl-n9-ar-360-list.png`](https://github.com/smah1064/test/blob/uiux/design-work/docs/uiux/work/2026-12-06-names-list/img/nl-n9-ar-360-list.png?raw=true) (the card shows ٠٧, the header and the price bar say «٢٥ نسخة مرقّمة»; sample data only).

| Key | English | Arabic |
|---|---|---|
| `ticks.numbers.one` | 1 numbered copy | نسخة مرقّمة واحدة |
| `ticks.numbers.two` | 2 numbered copies | نسختين مرقّمتين |
| `ticks.numbers.few` | {n} numbered copies | {n} نسخ مرقّمة |
| `ticks.numbers.many` | {n} numbered copies | {n} نسخة مرقّمة |
| `buy.numbers.one` | 1 numbered copy | نسخة مرقّمة واحدة |
| `buy.numbers.two` | 2 numbered copies | نسختين مرقّمتين |
| `buy.numbers.few` | {n} numbered copies | {n} نسخ مرقّمة |
| `buy.numbers.many` | {n} numbered copies | {n} نسخة مرقّمة |
| `buy.numbers` | {n} numbered copies | {n} نسخة مرقّمة |

«3 to 10» uses the few form, 11 and more the many form, as `ticks.names.*` and `buy.names.*` do. Used the same way, in the same places: the order page and cart item («٦٠ اسم» today, `cart.copies`), the customer e-mails (`src/notify.js`, «قائمة أسماء: ٦٠ اسم»), the invoice, the item line of the problem sheet (`itemLine`), the order's WhatsApp to the shop, the dashboard order list and the job panel, and the team's names card.

## 4. The seam field

The editor sets **`numbered: true`** inside `merge` (the design's `merge` and the cart item's `merge: { count, columns, numbered }`, `src/app.js` near 502, 5577, 6365) when the list's only column is the number column the customer made. A list that has names, with or without a number column, is a names list and keeps «اسم». Where the item says «اسم» today, you pick `numbers` or `names` by this field. **This name and its meaning are a proposal: any change is agreed by both chats on #344 before coding.** `cleanMerge` copies it as a boolean (the «editor» chat's wiring) and ignores anything else.

## 5. Unchanged

Pack products (answer 71 A, Management's list): business cards, flyers and ID cards; each name is a whole pack, so they never get numbering and keep «اسم» in your words. Table numbers and place cards are single pieces. The editor chat's code test for this list is its own business and is verified against the product data there.

The proof with its spelling tick and 3 sample rows, the list's privacy (`listOpenFor`), the files the printer or workshop receives, the 1,000 limit, and the ten products. Making is «بينتج مخصوص ليك», never "we print"; no cash on delivery anywhere.

## 6. How to check it

1. Without the editor's step 2: nothing changes; a names list of 60 on business cards still reads «٦٠ اسم» in the cart, order page, e-mail and invoice.
2. After step 2: make a numbered list of 25 on table numbers (digits «٠١»). The cart, order page, WhatsApp text, e-mail, invoice, the problem sheet's item line, the dashboard list and the job panel say «٢٥ نسخة مرقّمة»; one numbered copy, two and 11 read right in Arabic and English.
3. A list with names plus a number column still says «اسم».
4. A names list on business cards keeps its names forms («اسم واحد»، «اسمين»، «٥ أسماء»، «٦٠ اسم») and packs as before; no «قطعة» for names or numbers.
