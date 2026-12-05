# Notes: several orders count, before and after (6 Dec 2026)

Files: `sheet-count.png` (the sheet), `img/count-panel-ar-360.png`, `img/count-sent-ar-360.png`, `img/count-pack-check-ar-360.png`.
Before pictures are the night review's, as they stand: `../2026-12-05-review-night/img/s1-panel-express-ar-360.png`, `s1-sent-express-ar-360.png`.

## Re-shoot (one command, on a local copy seeded like the night review's)
`bash mock/reset.sh <scratch folder with base/ and pw.txt>` then `node mock/shoot.js` then `node mock/sheet.js`
(shoot.js reads the sample team's word at run time from the admin-panel lab seed; nothing secret is stored here.)
The words are swapped in the page's text nodes after it renders (title, list heading, the two order headings, the result's bold line);
nothing in `src/` or `public/` was touched. The send was done on the local copy only; the WhatsApp address was never opened.

## What differs from a pure word swap (the made-up sample)
- This machine's clock is already 6 Dec (Cairo), so the day sent was 6 Dec; the result card's day line and the slip number
  (WS-0004 on this copy) were set back to the before picture's «السبت، ٥ ديسمبر» and WS-0005 so the pair differs only in the counted words.
- Names of the signed-in storekeeper are replaced by «أمين المخزن», as in the before.

## Could not / did not
- Sign-in as Management opens the single send (Management can hand blanks over by hand), so Operations' sample member was used, as the review did.
- English, 1366 and the bar frame were not drawn (two frames only, ruling d).

## Pack check (ruling 1e)
Yes: the panel's row reads «قطعتين» for two packs. Seen with 2 packs of 10 engraved pens (the row in «مستني يتبعت» says «٢٠ قطعة», the panel row «معدن أسود، ١٠ أقلام، قطعتين»); business cards (2 × 100, `copies` = 2) take the same code path (`piecesOf`).
Caveat: the several-jobs panel does not open for products with no blanks or with this copy's stock, so the stock check's answer was replaced in the browser
for that screenshot only (see `mock/packcheck.js`), to look at the row. Not fixed, not redrawn.
