# Build file for the «editor» chat: the ready-design picker's small part (#350)

**For:** the «editor» chat (second account; `docs/handoff/editor.md` says what it owns). **Main chat's files:** `handoff-main-1.md`, `handoff-main-2.md`, `handoff-main-3.md`. **Branch:** `uiux/design-work`. **Folder:** `docs/uiux/work/2026-12-06-design-applies-to/`.
**Written:** 6 Dec 2026, UX designer, UI/UX account. Nothing here edits `src/` or `public/`. **Questions in this file are for the «editor» chat; questions about the main chat's part go on #350.**

## 1. What this is

The dashboard feature (#350) lets Catalogue and Management decide which products and colours each ready design applies to, and the server will refuse a design saved or ordered on a product or colour it isn't allowed on. Today the editor adds a ready design from its picker **without telling the server which design it was**; only a design opened from its own page (`?library=`) carries the mark `library`. So the server can't check a design started from the picker. Your part is small: make the picker carry the mark, use the shared list function, and show the server's refusal in words. **Nothing else in the editor changes.**

**Day one changes nothing for customers:** every design keeps exactly the products it has today (the categories' lists start as today's code table, the 57 designs that add or remove products by hand keep them, own lists stay own). Nothing changes in the shop until someone edits a design's products, a subject's list, or a product's side. The editor behaves as today for every design until someone edits that design's products.

## 2. Management's approval

**Management approved this design on 6 Dec 2026 at 06:28 Cairo time.** Asked the sheet's three questions (54: the 52 products that take only their own designs are offered to no ordinary design and to no licensed one; 55: is this the design; 56: send the build file to the main chat on #350, with the editor's small part addressed to the «editor» chat), each with our recommendation "yes", his words: **"Ok for 54 to 56"**. The sheet he saw: `sheet-part1.png` to `sheet-part4.png` in the task folder (its box "Decided for you" has ten lines, the last on licensed designs keeping their own list).

His answers that this part rests on, in his words:
- **5 Dec 2026**, answer 8: "Who and enforcement: **Catalogue and Management** change it (Catalogue's changes go through «الموافقات», as other catalogue edits do). **The server enforces it:** a design can't be saved or ordered on a product (or colour) it isn't allowed on." (issue #350 records the day, not the hour.) Answer 7: colours yes, sizes no (per design and product, optional).
- **5 Dec 2026**, on the editor: "I want any features regarding the editor to be coded with the 2nd claude account new chat named "editor", as always when it is introduced, it will be designed first with the 3rd account." The design is this note; the owner's yes on the design is the approval above.
- **6 Dec 2026, 04:56 Cairo time**, "51. A": the shop checks again at checkout (carts and saved designs).
- **6 Dec 2026, 06:28 Cairo time, "Ok for 54 to 56":** 54 yes (the 52 own-design products are offered to no ordinary and no licensed design: rules 7 and 11 stand as written), 55 yes (this is the design), 56 yes (this file is sent with his OK). Each yes covers only its own thing.

## 3. What changes in the editor

No screen is redrawn: the four points below reuse the editor's own parts.

1. **The picker's design is saved with the same `library` mark** a design opened from its page already carries. A customer's own drawing carries no mark and is never checked.
2. **The picker and its search use the shared client function `POD.designFor`, which now also takes the colour.** The main chat builds that function and the server check; you only call it.
3. **While a marked ready design is on the canvas, the colour choice offers only the colours allowed for that product.** A colour the design isn't allowed in is refused with the words `da.c.colourReason` (below); the server's answer `designNotOnColour` carries the same sense.
4. **Opening the editor with a `?library=` for a product the design isn't on** shows `da.c.notOn` and the products it is on (the same line the design page shows).

**What the editor shows when the server refuses** (`designNotOnProduct` 409, `designNotOnColour` 409): the server's own message in the editor's usual error line or toast; nothing is saved; the person stays where they are and can change the product or colour. The words (copied from the spec):

| key | English | Arabic |
|---|---|---|
| da.c.notOn | This design isn't offered on {product}. Pick one of the products below. | التصميم ده مش معروض على {product}. اختار منتج من اللي تحت. |
| da.c.colourReason | This design is no longer offered in this colour on this product. | التصميم ده مبقاش معروض باللون ده على المنتج ده. |
| designNotOnProduct (server) | This design isn't offered on this product. | التصميم ده مش معروض على المنتج ده. |
| designNotOnColour (server) | This design isn't offered in this colour on this product. | التصميم ده مش معروض باللون ده على المنتج ده. |

**Who adds these four new keys:** the **main chat** adds them in the shared string files (`public/js/i18n*.js` for the two `da.c.*` keys, `src/i18n.js` for the two server answers; see file 2 and file 3 §3); the «editor» chat only uses them and does not edit those shared files for them. `da.c.notOn` has `{product}`: the product's name. Checked: no clash with today's keys.

## 4. Rules (each testable)

1. A ready design placed from the picker is saved with the `library` mark; a design drawn by the customer is saved with none.
2. The picker offers a design only on products (and colours) the design is allowed on; a design on no product is not listed.
3. With a marked ready design on the canvas, a disallowed colour can't be chosen; if it is forced (an old link), it is refused in words.
4. A `?library=` link to a product the design isn't on shows `da.c.notOn`; the first allowed product is selected.
5. The editor never decides what is allowed: the server's answer wins.

## 5. Sample data

`sq-not-lazy` («مش كسلان، أنا في وضع توفير الطاقة (كسلان)»): allowed on 26 of 69 products today; after the dashboard sample change «مج سحري» is off, so an editor opened with `?library=sq-not-lazy` for «مج سحري» shows `da.c.notOn`. `ce-18-kebert` on «هودي»: 6 colours, 4 allowed after the suggestion (أسود، كحلي، نبيتي، زيتي), so the other two are refused.

## 6. Rights

The editor is open to every customer; the check applies to everyone and changes nothing for a design with no mark. Only Catalogue and Management change the lists (the dashboard).

## 7. The words

In §3 above. Plural forms: none needed here.

## 8. Parts and tokens

None new. Use the editor's existing error line or toast and its colour picker.

## 9. For the build

1. **Depends on the main chat's part** (`handoff-main-2.md`, rules 21 to 24 and S13): the server check on a design saved with the `library` mark, the answers `designNotOnProduct` and `designNotOnColour`, the shared function `POD.designFor` with the colour, and the four new keys. Wire to them only after the main chat has them; until then a design started from the picker is not checked (Management is told).
2. A change the editor needs in a shared file is written in its own commit marked `// ed:` and titled "Wiring (main chat to review)", and goes live only through a `[MERGE]` issue (`docs/handoff/editor.md`).
3. Test as your brief says; the cases are in §10.
4. **Not checked:** the editor's code was not read by this account (the spec checked only that the picker does not tell the server which design it placed); the exact place of the mark in the editor's save call is yours to find.

## 10. Open points, decided, and acceptance

**Open (for the «editor» chat; our recommendation first):**
1. Where the refusal shows when the editor's save is a background autosave: *recommend the editor's usual error line, once*.

**Decided, for information:** a customer's own drawing is never checked; sizes are never limited; the licensed designs' official art stays unchanged with © lines kept and the collection stays a draft until Management says "publish".

**Acceptance (one per behaviour):**
1. Place a ready design from the picker, save: the saved design carries the `library` mark.
2. Open the editor for `sq-not-lazy` on a product it is not allowed on: `da.c.notOn`, with the allowed products.
3. With `ce-18-kebert` on «هودي», choose a colour outside the four: refused with `da.c.colourReason`.
4. Draw your own design and save on any product: nothing is checked.
