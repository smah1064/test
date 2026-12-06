# Names files made from the ticked rows only (#371, for #337 card R2)

**What it is for.** «اعملها تاني» for a names list makes again only the names the customer and Management tick
(Management's decision of 5 Dec 2026 on #337, card R2). The ticked names are not a range of rows (e.g. rows 3 and 18 of
60), so the names files (`src/merge.js`, the «editor» chat's) now take a list of rows as well as a range. Requested by
the main chat on #371; the rest of R2 (which rows, the remake's own file names, `makeMergeFile` in `src/app.js`) is the
main chat's. No screen of the editor changes; nothing a customer sees changes.

## What changed (`src/merge.js`)

- **`rowsOf(rows, count)`** (new, exported; it replaces `rangeOf`): the rows to make, as a list of 0-based indexes.
  - nothing (`null` / `undefined`): every row, as before;
  - `{ from, to }` (a work plan's part, #119): that range, clamped to the list exactly as before;
  - an array (the ticked rows): only whole numbers inside the list, each once, in the list's order (ascending). A
    string such as `'3'` is not a row number and is dropped, so a bad value from outside never picks a row by luck. An
    empty list, or one with no valid row, makes nothing (`[]`), like the empty range `{ from: 5, to: 5 }` already did.
- **`writePdf(…, { rows })`**, **`writeZipOfPdfs(…, { only })`**, **`writeZipOfNames(…, { only })`** make the pages /
  entries of `rowsOf(…)`. Each row keeps its own number: the PDF's copy titles and crop-mark labels read «copy 18», the
  ZIP entries `0018-Youssef-Adel.pdf` / `.png` (they always used the real row index, so a list needed nothing more).
- **`csv(columns, rows, numbers)`**: the optional third argument is the number to write in the `#` column for each row
  (`[3, 18]` for the ticked rows); without it, or when it is not an array of the same length as `rows`, the column counts
  1, 2, 3 as before. Each number goes through the same formula guard as every other cell.

**For the main chat:** a list that makes nothing gives a PDF with no pages (valid, but some viewers won't open it) and
an empty ZIP, as the empty range always did: refuse an empty tick list before calling. A range and "no rows" give the
same files as before, byte for byte.

## Tests

`test/merge-rows-371.test.js` (6 tests): `rowsOf` (none, ranges clamped as before, a list with repeats, strings,
fractions and rows outside the list), `writePdf` with a list (2 pages, labelled copy 3 and copy 18), with a range and
with nothing, `writeZipOfPdfs` and `writeZipOfNames` with a list, a range, all rows and nothing (the placement note
stays), `csv` with and without numbers. Taking each part out in turn fails its test (the order, the repeats, the
whole-number check, the csv numbers and their length check, the ZIP loop). The existing names tests (`merge-api`,
`merge-data`, `pdf-slug`, `plan-names-split`, `security`) pass unchanged.
