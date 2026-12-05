# How ebda3's code could carry a raised gloss layer (Research chat, 5 Dec 2026)

Read from the live branch `ccr-ca2b0d23-u6zfx5` (commit 2e234d5a). Facts from the code, not from the web.

## Existing pattern to copy: the embroidery layer

- `public/js/editor.js` (around line 455): embroidery is "a layer of its own on the side it is stitched on". It is edited as an extra side with id `'emb'`; the customer reaches it from its side with a Print / Embroidery switch. The other layer is shown underneath as a "ghost" while one is edited (`refreshGhost`).
- `allSides()` returns the product sides plus the embroidery layer; drafts keep every layer (`keptSides()`).
- `src/app.js` (around lines 259 and 2336–2461): the server stores the embroidery as one more stored side: `{ id: 'emb', name, on: <side id>, widthIn, heightIn, bleedIn: 0, process: 'embroidery' }`, with its own production file.
- Limit of today's pattern: there is one embroidery layer per product (on one side, `product.embroidery.side`). Raised gloss on business cards may be wanted on both front and back, so the gloss layer has to work per side (for example ids `gloss-front`, `gloss-back`, each `on` its side, `process: 'spot-uv'`).

## Print files

- `src/printfiles.js` derives every print file from the transparent PNG the editor uploads per side (~300 DPI): `finalizePrintPng`, `cmykTiff`, `printPdf`, `bookletPdf`…
- It already makes masks from a layer's transparency: `uvWhite(buf, dpi, cutoff)` (the white ink layer for UV printing) and `hardAlpha(buf, cutoff)`. A raised gloss mask (pure 100% K where the gloss goes, white elsewhere, same size and position as the print, no bleed) can be built the same way, as a PNG/TIFF at high DPI and as a PDF page (pdfkit is already used; `K100` is the 100% black used for slugs in `src/pdf-slug.js`).

## Product data

- `src/products.js`: business cards (`bizcards`) have paper colours `PAPER_FINISH` (matte white, glossy white, kraft; no black card) and an option `lamination` (none / matte / gloss) priced per pack size (`price: { 100: 60, 200: 100, … }`). A raised gloss option can follow the same per-pack pricing pattern.
- The 21 best-fit products' ids: `bizcards`, `giftvouchers`, `certificates`, `folders`, `menus`, `booklets` (cover only), `brochures`, `invitations`, `greetingcard`, `foldedcards`, `postcards`, `placecards`, `tablenumbers`, `eidenvelopes`, `quranbox` (lid wrap), `notebook` (cover), `notepads` (cover), `storybook` and `coloringbook` (covers), `photobook` (album cover), `calendar`, `deskcalendar`, `bookmarks`.

## Rules in CLAUDE.md that apply

- No printing in house (3 Dec 2026): raised gloss would be made by an outside printer; nothing may assume our own machines.
- Show a picture first; new features' pictures come from the UI/UX account through a `[DESIGN] <feature>` issue (4 Dec 2026). All code stays with the main chat.
- Customer wording: «بينتج مخصوص ليك» ("made for you"), not "printed one at a time".
- Prepayment only.
