# Ready designs in pieces, the team's fonts, laser designs kept as vectors (#355)

Built by the «editor» chat, 6 Dec 2026: the editor's part of #351 and #352, asked for by the main chat on #355.
Management approved the pictures on 6 Dec 2026 (`docs/designs/351-352/`, board 7, «عند العميل في المحرر»: "the same
editor as today; what's new: every layer is picked on its own, the words are edited in their font, and a warning when a
change would spoil the cut"). The server and the dashboard are the main chat's (commits `67976695`, `109415ea`,
`6d21b634`).

## What the customer sees

- **Two-sided ready designs.** A design made from a PSD with a front and a back, or from a front file and a back file,
  opens with both sides: the front on the product's front, the back on its back. The «الوش ⇄ الضهر» tabs are today's;
  the back tab shows its dot. Every picture and every line of words is its own piece, and the words stay editable in
  their font.
- **The team's fonts.** A font Management added (and approved) is in the font list for every customer, after the
  site's own: a font with Arabic letters in the Arabic group, the others in the English one. On a phone it is in the
  font strip, first for Arabic words when it has Arabic letters.
- **Laser and CNC designs kept as vectors.**
  - The cut line is the piece's edge, and it stays where the design has it. It can't be picked, moved, unlocked or
    deleted. In the layers list it shows a lock that can't be opened; pointed at, it says «خط قص القطعة: ثابت مكانه.»
    / "The piece's cut line: it stays where it is."
  - The engravings and the words can be moved, resized and turned, and the words edited.
  - The layers are named by what the workshop does with them: «خط القص» / "Cut line", «حفر» / "Engraving",
    «خط التحزيز» / "Score line" (the role words of the dashboard's «دور كل لون»).
  - The pieces of such a design are not grouped: «جمّعهم» isn't offered there (see why below).
  - **Words only, in a straight line** (Management, 6 Dec 2026: "words only, and turn off curved text on laser
    designs"). On such a design the customer adds words only:
    - The photo box, the shapes, the art library and the stickers are hidden, with their rows in the phone's «المزيد».
      The AI tool stays for its slogans (words); its logo tab is hidden.
    - Words have no curve control there, and a curved word that lands on the design is straightened.
    - A picture that still arrives (dropped on the page, chosen in the file box, the AI logo) is refused with the
      server's own sentence, as a red toast: «على تصميم الليزر ده تقدر تضيف كلام بس، في سطر مستقيم. شيل الصور أو
      الأشكال أو الكلام المقوّس.» / "On this laser design you can add words only, in a straight line. Remove the
      pictures, shapes or curved words."
    - Picking another ready design in the Templates panel replaces the laser design, as it replaces an earlier pick.
      Picking the laser design where the customer has pictures or shapes takes them off with it; her words stay,
      straightened. «رجّع اللي قبله» brings everything back.
    - Everything comes back on a side that has no laser design (the design cleared, or another one picked).

## How it works (`public/js/editor.js` unless said)

### Two sides
- `GET /api/library/:id` gives the front as today (`objects`, `area`) and the back as `back: { area, objects }`.
- `readyBack(full)` places the back's pieces from `back.area` into the print area of the product's side `back`, the
  same way as the front (`remap`). It gives nothing when the design has no back or the product has no side `back` (the
  server lists two-sided designs only on products with one).
- **Opened from its link** (`?library=`, the boot): the front on the canvas, the back in `st.designs.back`. Opening is
  the starting point, as for any ready design: Undo doesn't take it off.
- **Picked in the Templates panel** (`addReadyObjects`):
  - The front goes on the product's first side and the back on `back`.
  - Each side keeps the customer's own pieces and loses the earlier ready design's (`tplPiece`).
  - The side shown stays. On any other side (no such product today), the front is opened first.
  - «رجّع اللي قبله» brings the earlier design back on both sides.
  - A side where nothing changed is left alone. Before, the same design picked twice made «رجّع اللي قبله» take the
    first pick off too.

### The team's fonts (`public/js/templates.js`, `public/editor.html`, `public/js/fabric-ext.js`)
- `editor.html` links `/fonts/custom.css` (the `@font-face` rules of the approved fonts) after the site's fonts.
- The editor asks `GET /api/fonts/custom` with the catalogue. `POD_DESIGN.addTeamFonts(list)` adds each family to the
  end of its list (`FONTS.arabic` when it has Arabic letters, else `FONTS.english`) and to `BUNDLED`, so `ensureFont`
  loads it before the canvas measures words in it. It also adds the family to `TEAM`.
  - A family the site already has is left as it is.
  - A name the server would never give (anything but Latin letters, digits, spaces and "-") is skipped.
- The editor waits for that list for 4 seconds at most. When it comes later, the fonts join the lists then, and words
  already on the product in one of them are measured again.
- **The print file.** The SVG made for the printer embeds every font it uses (`POD_FX.fontFaceCss`). It now reads
  `/fonts/custom.css` too, with each file's own format (TTF, OTF, WOFF or WOFF2). The site's list fails the export as
  before if it can't be read; the team's may be missing (none added).

### Laser and CNC designs (#352)
- **Saved with the design:** `vecDesign`, `vecId`, `vecRole`, `vecBox` and `vecText` (in `EXTRA_PROPS`). They are
  saved only on the objects that have them, so other designs stay byte for byte the same.
  - The paths keep `originX` / `originY` `center`, as the server sends them.
  - The server rebuilds the workshop's SVG, DXF and PDF from them (`vectorJob`, `src/vector-design.js` `rebuild`).
  - While nothing was changed, it sends the original files too (`isUnchanged`). The test checks that a design saved
    as it opened still counts as unchanged.
- **The cut line stays fixed:** `fixedPiece(o)` (a piece with `vecId` and the role `cut`).
  - `FIXED` (not selectable, no events, no handles, every lock on) is put on it each time it comes on the canvas,
    whatever a saved copy says (the `lock*` settings aren't saved).
  - The layers list shows the fixed lock (`.l-fixed`) in the place of the lock and delete buttons, and a press on its
    row does nothing. `setLocked` refuses it. «اختار الكل» already leaves out what can't be picked.
- **No grouping on a vector design** (`vecSide()`). The server rebuilds the workshop's file from the side's own pieces
  and words; a piece inside a group would be left out of it. So the floating bar and the panel don't offer «جمّعهم»,
  and `groupSelected` refuses.
- **Words only on a vector design** (Management, 6 Dec 2026, relayed on #355; the server refuses the rest with
  `vectorWordsOnly`, the main chat's `9486abd4`). `vecWordOk(o)` (a word or a piece of the design) and
  `vecToolsSync()`, called from `renderTools()` and `loadObjects()`, hide the picture tools while `vecSide()`.
  - `addObject`, `addImageFile`, `addFiles`, «املأ منطقة الطباعة بلون» and an AI logo (`addTemplate(…, { add: true })`) refuse with
    `vecRefuse()` (the toast `ed.vecWordsOnly`).
  - `object:added` takes off anything else that arrives by itself (a copy) and straightens words (`straightWord`).
    `loadObjects` straightens a loaded side's words without a history step (`straightenVecWords`).
  - The props panel has no curve control there (on a laser product the Effects group then goes).
  - `addTemplate` and `addReadyObjects` replace the vector pieces (`vecDesign`) like an earlier pick's (`tplPiece`). A
    vector design also takes the customer's own pictures and shapes off.
  - Not done: a side that isn't shown, from a draft saved before this decision, keeps a curved word until it is shown;
    the server refuses it at checkout with its sentence.
- **No count of separate parts on a cut-out product.** On a product cut out in one piece (the cake topper and the
  others with `laser.pieces: 'one'`), the editor counts the drawing's separate parts and warns "the cut would fall
  apart into N pieces" (`measureCut`). A vector design has its own cut lines, and what it engraves inside them is not
  cut, so that count would warn of pieces that aren't there. It is skipped on a vector design; the server checks the
  design's cut (`src/vector-cut.js` `cutChecks`).

### Words without `styles`
The server's PSD and vector words come without `styles`. Fabric 5.3 then leaves `styles` undefined, and its
`toObject()` fails on them (`stylesToArray`). The editor stopped while opening such a design. `withStyles()` in
`loadObjects` gives such words an empty list, as words made in the editor have.

## Data saved
The sides' objects as before, with the five `vec*` settings on a vector design's pieces. Nothing else is new.

## Print files
- The print SVG carries the team's fonts, as it carries the site's. The PNG and PDF are drawn in the browser with the
  font loaded.
- Laser designs: the workshop's files are the server's (the main chat's), rebuilt from what the editor saves.

## Not done here
- **The live cut warning** of board 7 («الاسم ده هيخلّي حرف "Y" يقع لوحده لما اللوحة تتقص…») needs the small endpoint
  the main chat offered on #355 (the side's objects in, `{ pieces, islands, thin, warnings }` out). It is asked for
  only with Management's OK.
- **For the main chat to know (found while building):**
  1. On a vector design, only the customer's own words reach the rebuilt workshop file. Management decided on 6 Dec
     2026: words only there (built, above).
  2. Curved words (`curve`) on a vector design are outlined straight by the server. Management: no curved words
     there (built, above).
  3. The server could send `styles: []` with its words (`src/psd-design.js` `sideObjects`, `src/vector-design.js`
     `toObjects`), so the `/design` page (`design-render.js`) never meets the same Fabric failure.
  4. The `/design` page loads `/fonts/fonts.css` only: a design in a team font shows there in a fallback font until it
     links `/fonts/custom.css` too.
  5. A two-sided design opens with its back, so the editor adds the back side's price (its usual price for a second
     side). The `/design` page's price should say the same.

## Tests
`test/e2e/editor-layered-355.e2e.js` (10 tests) and `test/e2e/editor-vector-words-355.e2e.js` (8 tests, words only). Everything is made as the shop makes it: Management adds a font, then
uploads a zip with a two-sided business card PSD and a laser plaque (SVG: a cut frame, an engraved heart, the name as
words), published from the upload screen's API.
- The card opens with its back on the back side, each piece where `remap` puts it; the back tab has its dot; nothing to
  undo (Arabic 360 × 780 and English 1366 × 768).
- The name is in the team's font, loaded and measured in it; the font is in the Arabic group of the panel's picker (1366)
  and in the phone's font strip, first for Arabic words (360); the print SVG embeds it as TrueType.
- Added to the cart as it opened: `editor.json` has both sides (the front's three pieces, the back's two), the order's
  design has the sides `front` and `back`, and each has its print file.
- Picked in the Templates panel on the back: each side gets its part, the customer's own word stays, a second pick
  replaces the first and «رجّع اللي قبله» brings the earlier front back while the unchanged back stays; grouping is
  still offered on this (non-vector) design.
- The plaque: the cut line fixed; the layers list, opened as the customer opens it (the tools on a computer, «المزيد»
  then «الطبقات» on a phone), names the layers in each language and shows the fixed lock with no buttons; a press on
  its row does nothing; «اختار الكل» picks the rest; no «جمّعهم» on the floating bar or in the panel (360 and 1366).
- Saved as it opened: the five `vec*` settings are in `editor.json`, and the workshop gets the original files. Changed
  (the heart moved and bigger, the name changed): the vector details kept, no original files, and the workshop's SVG
  rebuilt from the vectors.
- The cake topper: no "falls apart" warning on the vector design, while the same drawing without its vector details
  still gets it.

Words only (`editor-vector-words-355.e2e.js`, Arabic 360 and English 1366): the tools and rows hidden on the plaque
and shown on a plain plaque and a mug; no curve control; a curved word straightened in one step, a copy too; a drop and
the file box refused with the sentence in each language; a shape added by any path taken off; the Templates panel both
ways with «رجّع اللي قبله»; the plaque with a typed word to the cart.

Each part was taken out in turn, and its tests failed (see the `[MERGE]`).
