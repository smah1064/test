**Title to use:** `[UX][low] «مشكلة في قطعة»: the item line says «٦٠ قطعة» for 60 names of 100 cards (and «١٩ قطعة» for photo prints, with Latin commas in Arabic)`

**Seen on:** commit `8ad84e35`, local copy (test data only), Arabic and English, 360 px. Order: business cards with a 60-name list (pack of 100 each) and a 12-photo set. Customer's order page → «فيه مشكلة في القطعة دي؟» → the sheet «مشكلة في قطعة».

**What happens.** The item line in «أنهي قطعة؟» reads:
- names list: «أبيض مطفي، ١٠٠ كارت، ٦٠ قطعة» / "Matte white · 100 cards · 60 pieces". The rows right below say «باكو ١٠٠ كارت» per name, so it is 60 packs (6,000 cards), not 60 pieces.
- photo set: «لامع: ١٠ × ١٥ سم، إطار أبيض×٦١, ١٣ × ١٨ سم، إطار أبيض×٣، ٦٤ قطعة». Two smaller faults: a Latin comma «,» between the size lines in Arabic, and «×٦١» glued to the word «أبيض».

**Why it matters.** She is choosing which piece has the problem and reads a count that is not what she bought. The order page behind the sheet says «٦٠ اسم», so the same item has two counts on two screens. Low: nothing is sent wrong; it is only the words.

**Where the line is made.** `public/js/i18n-help.js` `itemLine(item)` (about line 380). For a names list the colour and size come from the item, then `PODAftercare.piecesText(PODAftercare.pieces(item))` (`public/js/i18n-aftercare.js`: `pieces()` is `item.copies`, which is the number of names). It never asks `isNameList(item)`, which the order page does. For photo sets it calls `qtyText()` (same file), which joins with `', '` (Latin) and writes `label×N` with no space.

**Where else it shows** (seen = on the local copy; read = only in the code):
| Screen | Names list 60 × 100 cards |
|---|---|
| The sheet's item line, and the same line on the report card after it is sent (`reportHtml` uses `itemLine`) | «٦٠ قطعة»: seen on the sheet, card read |
| Order page item (`public/order.html` ~515) | «…، الأمام، ٦٠ اسم»: seen, right words, but only 2 forms (`cart.copies`: «٢ اسم») |
| Dashboard order list and panel | «٦٬٠٠٠ نسخة» and «١٠٠ كارت×٦٠»: seen, counts copies, correct |
| Invoice | «٦٬٠٠٠ نسخة»: seen, correct |
| Customer e-mails (`src/notify.js` ~192) | «قائمة أسماء: ٦٠ اسم», 4 forms: read, right |
| Cart (`public/cart.html` ~534), the order's WhatsApp to the shop (`order.html` ~176) | «٦٠ اسم» through `cart.copies`, 2 forms: read |
| Packing card, «مستني يتبعت», printer's WhatsApp | counts copies or packs: read, not the same line |
Photo sets say «٦٤ قطعة» on the order page and invoice too (seen); the e-mails, the tick rows («٥ نسخ»), and the item's own size label say «نسخة» / "prints".

**What the site already says (reused, nothing invented).** Names: `ticks.names.one/two/few/many` («اسم واحد، اسمين، ٦ أسماء، ٦٠ اسم»; the sheet's own, also `buy.names.*`). Copies: `qty.copies.*`. A photo set's own label: «١٢ صورة، ٦٤ نسخة، إطار أبيض» / "12 photos · 64 prints · White border" (`item.size.label`). Settled by #326, #357, #363, #377: «، » beside numbers in Arabic (Latin «,» is not Arabic punctuation), « · » only in English, a count says what it counts.
Photo sets are part of the same fault (a count that names the wrong thing, plus the comma), not the «×١٦» itself: `S×1` / «×٢» is the site's settled copy form (#326). Only the glue to a word is poor, and the photo line stops using it with the change below.

## The words
| Case | Today | Proposed Arabic | Proposed English | Key |
|---|---|---|---|---|
| Names list, 1 name | (nothing) | أبيض مطفي، ١٠٠ كارت، اسم واحد | Matte white · 100 cards · 1 name | `ticks.names.one` |
| 2 names | ٢ قطعة | أبيض مطفي، ١٠٠ كارت، اسمين | … · 2 names | `ticks.names.two` |
| 3–10 names | ٦ قطع | أبيض مطفي، ١٠٠ كارت، ٦ أسماء | … · 6 names | `ticks.names.few` |
| 11+ names | ٦٠ قطعة | أبيض مطفي، ١٠٠ كارت، ٦٠ اسم | Matte white · 100 cards · 60 names | `ticks.names.many` |
| Photo set | لامع: …×٦١, …×٣، ٦٤ قطعة | لامع، ١٢ صورة، ٦٤ نسخة، إطار أبيض | Glossy · 12 photos · 64 prints · White border | colour name + `item.size.label` (no new key) |
| Other items with size lines (T-shirts) | `…×٢, …` | same, but «، » between lines in Arabic (English keeps «, ») | unchanged | none |

No new key, no new word. The names line is the order page's line, so the item reads the same on both screens. «١٠٠ كارت لكل اسم» was considered and left out: it would make the sheet say something the order page behind it does not.

## One check for the builder
Names list of 60 (Arabic 360 px): the sheet's item line reads «أبيض مطفي، ١٠٠ كارت، ٦٠ اسم», the order page behind it says «٦٠ اسم», and no «قطعة» is on that line. Then try 1, 2, 5 and 11 names (the four forms), a 12-photo set (the line shows the item's own label, no Latin comma), and a T-shirt in two sizes (comma is «،»). Same check in English. The report card after sending shows the same line.

## Not in this issue
- The order page and cart use `cart.copies` (two forms, so «٢ اسم» not «اسمين»): same small family, could move to `ticks.names` while here, builder's choice.
- Related, already open: #377 (printers' board counts a remake's whole item). Not a duplicate: other screen. No issue for the sheet's line was found (searched "names list قطعة", «٦٠ قطعة», "60 pieces" names). Note: the approved #337 notes themselves wrote «٦٠ قطعة» for the item line, so this is a wording choice made then.
