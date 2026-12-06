# Study: #344 type or paste a list of names, with numbering

Written 6 Dec 2026 on branch `uiux/design-work`. Read from the code at `32686db2` and checked on a local copy
(360 px, Arabic, business cards). Pictures: `today-sheet.png`, `img/today-1…5-*.png`. Nothing drawn, nothing sent.

## 1. How the names list works today

**Where it is.** Editor section `#sec-merge` (`public/editor.html:369`, title «اطبع قائمة أسماء», `merge.title`), and a
toolbar tool «قائمة أسماء» (`#tool-names`, `editor.html:118`, `merge.tool`; on phones inside «المزيد»). The product
page has a link to it («...&names=1», `public/js/product.js:279`). Panel code: `renderMerge()` `editor.js:8321`.

**Which products.** Ten, a fixed list: invitations, certificates, greeting cards, ID cards, business cards, name
labels, sticker sheets, flyers, table numbers, place cards (`src/products.js:3918`, each gets `merge: { maxRows: 1000 }`).
Not decided by the product's own settings; clothing no longer takes lists (comment at `editor.js:494`). The server
refuses a list on any other product, and on embroidery or pattern designs (`cleanMerge`, `src/app.js:2275`, `mergeNotAllowed`).

**The way in today (only one).** «ارفع إكسل / CSV» opens the file picker (`editor.js:8332`, `8378`). Accepts .xlsx,
.csv, .tsv, .txt, max 5 MB (`editor.js:8380`, `src/app.js:2260`). The file goes to `POST /api/merge/parse`
(`src/app.js:2257`; rate limit 30 per 10 minutes, 150 per day, `app.js:947`), read by `parseTable` (`src/merge-data.js:859`).
«ملف مثال» makes a small CSV that fits the product and the design's own fields (`downloadExample`, `editor.js:8504`).

**Limits.** 1,000 rows (extra rows counted, first 1,000 kept, warning `merge.truncated`); 20 columns; 200 characters a
cell (`merge-data.js:859`, `cleanCell` `:211`: line breaks and control characters out, double spaces out, trimmed). The server
checks again on add to cart (60-character column titles, 200-character cells, `app.js:2285-2292`).

**What a row holds.** Any columns the file has. The first non-empty row is always the titles (`merge-data.js:225`);
empty rows are dropped; same-title columns get a « 2». Two titles are special: Size / «المقاس» and Colour / «اللون»
(`mergeVariantCols`, `editor.js:8172`): each row then gets its own size or colour (team kits, ID cards), priced per row
and checked (`merge.badVariant`). Everything else is plain text.

**How a column ties to the design.** The customer taps a chip «{الاسم}» (`merge.insert`) and a text `{الاسم}` is added;
or types `{الاسم}` inside any text. Typing in a text puts the chip where the cursor is (`addFieldText`, `editor.js:8412`);
a second field goes a line under the first. Fields work on both sides. Design needs a field and a list together:
`merge.needList` / `merge.addField` (and the same as a toast at add to cart, `editor.js:9700-9718`, plus `merge.unknownField`).

**Preview.** «اعرض أول صف» shows the real values on the canvas and pauses editing; ‹ › flip row by row; the button reads
«١ من ٥: أحمد علي» (`showMergeRow` `:8267`, `merge.row`; picture 4). «ارجع للتعديل» ends it. Long names shrink to fit a width
the customer sets («عرض أطول اسم», `mergeFit`, default 90%); a row that shrank below 70% is flagged with its row number
(`merge.small`, `mergeReport` `:8300`); rows with an empty used field are flagged (`merge.empty`). Row numbers are
tappable and jump the preview. **There is no flagging of repeated names.** There is no way to edit one row (or remove one row)
in the editor: change the file and upload again.

**Price and count.** Every row is one piece: `refreshPrice` (`editor.js:7453`) sums each row's size price; the chip under
the price reads «٥ أسماء ✎»; the quantity box is replaced by «قطعة لكل اسم في القائمة» (`qty.fromList`, `:7937`);
a note says «هتدفع تمن ٥ نسخ، نسخة لكل صف» (`merge.priceNote`, picture 5). **For pack products a row is a whole pack**:
five business-card names = 5 × 150 = 750 ج.م. = 500 cards (picture 3). The price note's «نسخة لكل صف» is then wrong
(that is the family of #382, which fixes the item line elsewhere, not this note). Pieces products (invitations, table numbers,
place cards) are one piece per row, no pack (`qty()` sizes, `products.js:2514`).

**Cart, order, proof, team.** The cart item carries `merge: { count, columns }` (`app.js:502`); copies = row count (`:803`,
`copiesOf` `:4569`); name lists can't be gift-copied (`:7420`). The list itself sits in the design folder (`merge.json`) and is
readable only with the cart item's key, the order's link or a signed-in team member (`listOpenFor`, `app.js:1717`: owner's
security OK of 26 Nov). A customer on another phone sees «لازم ترفع القائمة تاني» (`ed.listAgain`, `editor.js:324`). The
proof shows the first 3 rows only, and only to someone allowed (`app.js:1650`, `:1667`). The team's order panel shows up to
200 names (two cells each, `mergeNames` `:995`), the part-plan rows (`:812`) and remake ticks (#337 R2, `listRows` `:2425`).

**What the printer or workshop gets.** The editor sends one background picture plus one small transparent picture per row;
the server builds: one PDF (a page per copy, background stored once; with or without crop marks), a ZIP with one PDF per copy
named «0001-أحمد-علي.pdf», the list as CSV (formula-safe), and for garments a ZIP of name pictures (`src/merge.js:1-23`,
`app.js:2447`, `MERGE_PART_LABELS` `:12937`). A names list can be split between printers by row ranges (#119). Only fields change
per copy; everything else (photos, QR, drawings) is the same on every copy (`merge.js` header; the QR ruling of #343).

## 2. What already exists that this feature would reuse

- `parseTable` already reads tab-separated, semicolon and comma text and Arabic Excel code pages, tidies cells, drops empty rows,
  limits rows and columns, and the server route takes any bytes: a pasted block can be sent as text through the same route. **But
  see risks 1 and 2: the first line is eaten as the title, and a Latin comma splits a name.**
- The tidy-up messages: `merge.loaded`, `merge.truncated`, `merge.empty`, `merge.small`, `merge.tooBig`, `merge.readFailed`, plus the
  server's `mergeEmpty`, `mergeTooMany`, `mergeUnreadable` (`src/i18n.js:346-353`).
- Preview flipping, price following the list, row-number jump links, the example file, size / colour columns, the fit slider.
- Plural words for «اسم / اسمين / أسماء» (`ticks.names.*`, `buy.names.*`, `merge.loaded.*`).
- The proof's own tick already says spelling is the customer's check: «راجعت البروفة دي: … الإملاء …» (`proof.ok`, `i18n-proof.js:114`).

## 3. The seven proposals against today's code

| # | Proposal | Verdict | Why |
|---|---|---|---|
| 1 | Paste box next to the upload | **Small to medium** | Needs a text box in `renderMerge` and a way to feed the parser. The parser must be told "no title row, one column" (risks 1, 2). The words «اكتب أو الصق الأسامي، اسم في كل سطر» are new; the column needs a default title (see rulings). |
| 2 | Tidy list after pasting: count, empty lines and spaces out, repeats shown, each name editable or removable | **Large** (the biggest part) | Count, empty lines and spaces are already done by `cleanCell` / `tableBuilder`. **Repeats: new. Edit or remove one row: new**; today there is no per-row editor at all, so this makes a row list (1,000 rows on a phone) with its own edit state, undo and saving into the draft (`editor.js:323`, `:494`). Not "small". |
| 3 | Flip through names on the preview | **Already there** | `merge.prev / next / row`, picture 4. Only needs to work from a pasted list too (it will). Maybe a small tidy: tap a name in the list to preview it. |
| 4 | Numbering «رقّم من ١ لحد ٥٠», format «٠٠١», Arabic or English digits | **Medium, and in conflict on pack products** | Generating rows is easy (the list is just rows). The conflict is money: on business cards, flyers and ID cards a row is a pack of 100, so numbers 1 to 50 would be 50 packs (risk 5; question 71). A number column is also not "names": words «أسماء» in the cart, order and e-mails would be wrong (risk 4). |
| 5 | More than one column from a pasted spreadsheet | **Small in the parser, medium in the screen** | Tabs from Excel or Sheets are already detected (`guessDelimiter`, tie goes to tab). The new part: naming the columns when there is no title row, and showing the columns in the tidy list. |
| 6 | Price updates with the number of names | **Already there** | `refreshPrice`. Only fix: the price note's «نسخة لكل صف» on pack products (see #382's family). |
| 7 | Last check «راجع الأسامي كويس: الطلب بينتج مخصوص ليك» | **Small, in words; no new rule needed** | The proof already carries the spelling tick. A short summary before add to cart (count, first and last name, price) is a design choice. Wording keeps «بينتج مخصوص ليك» and never "we print". |

## 4. Risks and edge cases (the picture and spec must answer each)

1. **The first pasted name is taken as the column title.** Checked on `parseTable`: pasting «أحمد علي / منى حسن / سارة» gives title
   «أحمد علي» and two rows. One name alone: «empty» error (`mergeEmpty`). The paste path must add a title itself.
2. **A Latin comma splits a name.** «Ahmed, Ali / Mona» gives two columns (checked). The Arabic comma «،» is safe. A one-column paste must
   ignore commas and semicolons; a spreadsheet paste is told apart by tabs.
3. **Tabs and spreadsheets.** Copying two cells from Excel, Google Sheets or WhatsApp gives tab or line text. Rows with different
   numbers of cells: short rows are padded empty (`merge.empty` then warns).
4. **Numbering makes pieces with no name.** Rows 1 to 50 are still a names list in the code (columns and rows), but customer words say
   «اسم» (`buy.names`, `qty.chipNames`, `ticks.names`, e-mails, the dashboard). A numbered list needs a neutral word («نسخة») or a
   per-list kind, which touches the cart, order page, e-mail, team panel and #382's own fix (shared files: main chat).
5. **Packs.** One row = one pack on bizcards, flyers, ID cards (`products.js`; picture 3). Tickets or table numbers fit pieces products.
   Today nothing says "100 cards for each name" before the cart except the chip; numbering raises the stakes from 5 packs to 100.
6. **Digits.** Arabic-Indic (٠١٢) or Latin (012) printed on the card is a design choice of the customer, separate from the page language
   (`POD.num` shows page numbers in Arabic digits). Search/match for sizes already folds the two (`looseTxt`, `editor.js:8174`);
   printed fields are copied as typed. Zero padding («٠٠١») means a text, not a number: it must stay text so Excel-style stripping can't remove it.
7. **Names wider than the text box.** Already handled by shrinking (`mergeFit`), flagged below 70%. In the paste list the long name
   should be marked in place, not only as a row number.
8. **Duplicates.** Not flagged today. Two guests can honestly share a name, and each is a paid copy, so a repeat is a note, never a block.
9. **The 1,000 limit.** Server `mergeTooMany` («لحد ١٠٠٠ صف») on add to cart; the file path trims and warns. A pasted list needs the same
   trim and the same warning; counting must be live and cheap on a phone at 1,000 lines.
10. **Phone keyboards and paste.** The Arabic keyboard has no tab; Return gives a new line (fine); long-press paste on a text field is
    reliable on Android and iOS; WhatsApp copies often carry «@mentions», time stamps «[١٢:٤٠]», bullets, numbered prefixes
    «١-» or «1.», and emoji. Cleaning those automatically could change a real name; offer "remove numbers at the start of lines" as a
    visible choice, not a silent one. Needs a 44 px target for each row's remove button, and a text box that does not push the price bar away.
11. **Reading the list in two places.** Draft saving (`editor.js:323`), saved designs and other-phone reopening (`ed.listAgain`) stay as today:
    the list is the same shape, so nothing new is stored.
12. **Order of a list.** A pasted list keeps the customer's order; the preview, files and CSV count from 1 in that order. No sorting in v1.
13. **Privacy.** Names of guests are personal data, exactly like the file path; the list stays behind `listOpenFor`. Nothing new, provided
    the paste box is not sent anywhere except `/api/merge/parse`.
14. **Not for clothing / not for other products.** Unchanged: the ten products only.

## 5. What other work touches this

- **#337 R2 (remake which pieces):** names are ticked by row number and name (`listRows`): rows must keep a stable order and a first cell
  that reads as a name. A numbered list would show «#1…#50» (already the fallback, `app.js:13234`). Don't change row identity after the order.
- **#350 (design applies to):** «designs with {Name} fields only go on name-list products» (`da.why.names`). Unchanged; a paste box doesn't change which products take lists.
- **#342 (fill-in form, parked by Management):** the form's name box and a names list meet (our note: one box with a "many names" link).
  Not designed here; this picture must not take the form's place and must leave a clean place to be linked from it later.
- **#343 (QR tool):** ruling 2 and Management's "decided for you" line: **the same code on every copy of a names list**; a code per person
  "belongs with #344" and was left out. Still left out here unless Management asks (question: none, listed under out of scope).
- **#382 (names count words, review day):** the item line should read «٦٠ اسم», not «٦٠ قطعة»; `ticks.names.*` is the form to use. Our numbering
  words must not undo it; if numbered lists later need «نسخة», it will be one shared decision with #382.
- **No in-house printing / nothing made without an order:** a pasted or numbered list is only data for an order; nothing is made until paid.

## 6. Clearly out of scope for this task

A different QR code per name; a copies-per-name column; sorting, search or import from Google Sheets or contacts; raising 1,000;
clothing lists; lists for products outside the ten; a design that switches layout per name; editing the list after the order is placed
(that stays the team's and the customer's "edit and send again" link); changing price rules for packs; the fill-in form (#342).
