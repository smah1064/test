# Study: QR code tool in the editor (#343), 6 Dec 2026

Study only: no screens, no final wording. Source of each fact is named once. "General knowledge" = not checked against
current documentation (Context7 was refused by the proxy in this session). Pictures of today are in `img/` (opened
before citing): `today-bizcards-open.png`, `today-bizcards-more.png`, `today-bizcards-shape-added.png`,
`today-invitations-open.png` (Arabic, 360 px, local copy of today's code).

## a. Today, in facts

**The QR the site already makes.**
- Two makers, both dashboard/marketing only: `src/qr.js` (own encoder, level M, versions 1-10, up to 213 bytes, quiet
  zone 4 modules, `svg()` at line 258) and the vendored `public/vendor/qrcode-generator-1.4.4.js` (MIT, 56 KB; levels
  L/M/Q/H, versions 1-40), used by `admin-warehouse-qr.js` (stock labels, margin 2) and `view-room.js:481` (the «شوفه في مكانك»
  code card: level M, ink `#171a21` on white, border 4 modules, "no logo", whole pixels per module, 192 px minimum).
  The editor page does not load either (`editor.html`), only `view-room.js` loads the library on demand.
- **Found in the library file: by default it turns text into bytes by keeping only the low byte of each letter**
  (`stringToBytesFuncs['default']`, line 737). I ran it: «سارة» becomes four wrong bytes (51,39,49,41). A UTF-8 mode
  exists in the same file (line 2252) but must be switched on (`qrcode.stringToBytes = qrcode.stringToBytesFuncs['UTF-8']`).
  Nobody on the site needed it yet (all today's codes are plain ASCII links). Any Arabic in a contact card, a Wi-Fi name
  or a message needs it.
- Customers have **no** QR tool today. They do have a product that sells on QR: «ستاند أكريليك للمنيو والـ QR» (`qrstand`,
  `src/products.js:2824`). Its ready designs hold a grey placeholder "put the code here / YOUR CODE HERE" where the customer
  must upload a picture of a code made elsewhere (`src/library-packs/cnc-uv.js:318-331`). So the demand is real and the
  new tool would replace that workaround.

**The editor's tools on a phone (360 px).**
- `editor.html:105-137` has up to 11 buttons; the phone shows **five**: قوالب، نص، صورة، ملصقات، المزيد (measured: 5 × 71 px =
  355 px of 360, `today-bizcards-open.png`). Shapes, library, AI, name list and Layers are hidden on phones
  (`styles.css:1854`, owner's "five tools, the rest in More", 26 Nov). **No room for a sixth in the row.**
- «المزيد» is a list (`editor.js:3040-3070`, `today-bizcards-more.png`): rows with an icon, a bold name and one help line:
  أشكال، مكتبة، قائمة أسماء، الطبقات (+ المساعد الذكي and مكان الطباعة on products that have them: six rows at most). A
  seventh row fits the pattern; the sheet already scrolls on small phones (not checked with six rows).
- On a computer the tools are a column (not photographed in this study).

**How an added object is edited again.** Tap it: the tool row is replaced by that object's own strip
(`today-bizcards-shape-added.png`: «تم · اللون · المزيد», plus a floating copy / delete bar). The strip is chosen by
`elItems` (`editor.js:3612`): text gets font, size, colour, effects, format; a photo crop, shape, remove background; a sticker
or drawing only «تم · المزيد». A QR code would need its own entry there (for example "change the code"). Objects are saved
as Fabric JSON with extra properties from `EXTRA_PROPS` (`editor.js:29`; a sticker is recognised by `name` starting
"sticker:", line 3869). The server stores the side's objects as sent (`editorOf`, `app.js:2583`) and checks only that the
side is not empty. So the code's own data (type and boxes) must be saved on the object, and a design saved before this
(no such property) must still open.

**Which products the editor serves, and whether a code survives how they are made** (`process` in `products.js`; 121 products):

| Making method (products) | What the data shows | Would a code survive? |
|---|---|---|
| Paper, offset/digital (34: cards, invitations, menus, table numbers, place cards, flyers, labels...) | White or coloured paper; kraft `#c8a77a` on 20+ of them; cream, pearl | Yes. The main use. Kraft is darker: black ink on it is about 7:1 by my calculation, coloured ink much less |
| UV print on flat rigid things (acrylic stand, signs, plaques, window stickers, UV DTF) | Clear products print a white layer (`uvWhite`, `app.js:775`); `clearin` window vinyl is printed mirrored and read from outside (`products.js:2415`, `dispatch.js:337`) | Yes if white backing; the mirrored file is the server's job, the editor must show the code the right way round |
| UV on curved glass/cups (`uvwrap*`, `glasscan*`, bottle, tumbler) and sublimation mugs | Wrap models in `products.js` (diameter 2.9-3.25 in) | Risky: curve distorts a small code (general knowledge) |
| Garments: DTF (10), DTG (7) | Colours include black/navy; the editor already knows ink vs shirt colour (`check.inkOnColour`, ratio 1.6) | Possible on a plain big print; stretch and washing hurt it (general knowledge). A white border means printing a white patch |
| **Embroidery** (T-shirt, hoodie, cap, tote, apron: chest area 9 × 9 cm, cap 10 × 5.5) | `EMBROIDERY` in `products.js:3822`; stitches up to 3.5 mm, shortest 0.8 mm, rows 0.4 mm apart (`embroidery.js:10-24`) | **No.** A module cannot be finer than about 1 mm in thread, so even a small code would need far more than 9 cm (my reasoning, general knowledge on thread size) |
| **Laser engraving (14), laser cut (5), CNC (9)** | Engraving is a black-and-white bitmap at 254 DPI (`laser.js:121`); vector laser designs accept **words only** (`app.js:2648`, `vectorWordsOnly`) | Engraving: could work on light wood at big size; contrast depends on the wood (`lightEngrave`, `editor.js:677`). Vector designs refuse pictures and shapes, so a code would be refused unless changed. Not for the first version |
| Canvas, textile, tablecloths, banners | Big sizes | Yes on banners/canvas; textiles unknown |

Licensed designs: `editor.js:370` sends them back to `/design` ("never changed in the editor"). So a customer cannot add
a code on a licensed design; **confirmed, not relevant**. Customers' own uploads of characters stay blocked by the rights rules.

## b. What each type needs from the customer

Sizes below are real: I ran the vendored library on sample texts (UTF-8 on). Modules per side (level M): WhatsApp link 25;
short Maps link 29; Instagram link 29; a 70-byte menu link 37; Wi-Fi 34-74 bytes 29-37; contact card with an Arabic name 49;
long Google Maps link 49; WhatsApp with a message 49. Level Q or H adds 4 to 12 modules each.

| Type | Boxes | Keyboard | Checked | Egypt notes |
|---|---|---|---|---|
| Location | one: a pasted link | URL | starts with a Google Maps host; shown back as a name of the place if possible | Phones share short links (`maps.app.goo.gl/...`, 41 bytes: small code). A long link is a denser code. Typing a place name instead needs a different link form (general knowledge) |
| WhatsApp | number; optionally a first message | phone | 01... turned to `20 1...` digits with the code already in the site: `normalizeEgyptMobile` (`src/egypt.js:44`) and `whatsappDigits` (`src/dispatch.js:71`, accepts Arabic digits, +20, 0020, spaces, refuses landlines); other countries need their code | The site already builds `wa.me/<digits>` links (`dispatch.js`, `app.js:12205`). These two functions are **server-only**; the editor has no copy |
| Contact card | name, phone, optional email (more boxes = bigger code) | text, phone, email | phone as above; email shape | Arabic names need UTF-8 (above). The business-card templates already hold the name, phone and email as text (`eb-tools-no-qr.jpg`): the form could start from them |
| Link | one | URL | adds `https://` if missing; only web links (no `javascript:` or similar); warn on very long | Short links = easier scan. We have no link shortener and no "outside service" rule (`qr.js` header) |
| Wi-Fi | name, password; open network has none | text | special characters `\ ; , : "` must be escaped in the `WIFI:` text (general knowledge); type assumed WPA | Café passwords can have Arabic/odd characters; a typo cannot be seen on the code |

**Privacy and safety.**
- The privacy page says the printer or workshop "gets the print files only, never your name, phone or address"
  (`i18n.js:454`, `pp2.share.p`). A contact card or Wi-Fi password **is inside the print file** (anyone holding the
  printed piece can scan it) and in the saved design (`editor.json`), kept as long as the order (`pp2.keep.p`, line 456).
  The team sees it in the order. This is by the customer's own choice but the page does not say it.
- The site's only rule on what customers may print from outside is the **rights tick for imported pictures**
  (`rights.*`, `importer.js`). Nothing in the code or docs covers a link that points to a harmful or fake site (searched
  `src/` and `docs/`: none). The guarantee page (`gu.covered.print`, `gu.not.p`) covers "the piece doesn't match the
  preview", never "the code does not scan" or "the link is wrong".
- A printed code cannot be corrected afterwards (no redirect service exists or is proposed): a typo is only caught before.

## c. Safe printing: what decides a scan, and what the editor can check today

- General knowledge: the size of **one module** matters more than the whole code; a quiet border of 4 modules (the library
  and `view-room.js` use 4; the warehouse labels 2); dark modules on a light ground, high contrast; inverted (light on dark)
  codes fail on some scanners; curved, shiny or rough surfaces lose modules; damage tolerance rises with level (L 7%,
  M 15%, Q 25%, H 30%; `qr.js` header states M = about 15%).
- "About 2 cm" gives: 29 modules = 0.69 mm each (fine); 37 = 0.54 mm; **49 modules = 0.41 mm** (marginal on ordinary
  printing). So the minimum should follow the **amount of data**, with 2 cm as the floor. At 300 DPI a 2 cm code is 236 px:
  8 px a module at 29 modules, but a fraction at other sizes, so edges blur unless the module is a whole number of pixels
  (`view-room.js` does this on screen).
- **Checks the editor already has** (`checkIssues`, `editor.js:6985`; server `preflight.js`): `check.outside` (error),
  `check.cut` (warn), `check.safe` (warn, but only for text and stickers: a code would have to be added to that "important"
  list), `check.lowres` (pictures only: a code drawn as a picture would be wrongly flagged, so it should be drawn as vector
  shapes), `check.tiny` (text under 6 pt: the model for a "code too small" check), `check.inkOnColour` (ratio 1.6 against the
  garment: far too weak for a code), `check.hidden` (covered **text** only: a code covered by a photo is not caught), `check.sampleText`.
  Hard stops vs warnings: errors stop, warnings go through `askChecks` and are recorded (`handoff/editor.md`, "Checks").
  New checks (too small for its data, too dense, low contrast, cut by the edge, over a photo) need new ids and words;
  `preflight.js` lists the ids and takes the editor's own via `mergeClientChecks`.
- The editor already computes light/dark contrast (the garment check's own ratio inside `checkIssues`; `POD.luminance` is used
  at `editor.js:677`), so a contrast number needs no new library.

## d. Colours and style

Plain black on white is the only safe default and what the site already draws everywhere. The issue proposes the
customer's own colours with a warning, which implies colours are allowed: that is a design rule, not an owner question.
Hard cases from data: kraft, cream, black paper; black folders take **hot foil only, no ink** (`docs/finishes/plan.md`),
so a normal dark-on-light code cannot exist there, and foil colours (gold, glitter, holographic) are low contrast (general
knowledge). A logo in the middle needs level H (denser, and it hides modules): risk only, not in this study's scope.

## e. What the order side needs

- The team's order panel already shows imported-picture links as a card: `importInfo(item)`, `admin.js:2308-2310`, drawn in
  both job panels (`admin.js:2980` the «الإنتاج» job card, `admin.js:3016` the files/Review panel), fed by `imports` on the item
  (`app.js:861`, `2730`). A "this code opens: ..." card follows the same pattern, filled by a new field built on the
  server **from the stored boxes, not from the picture** (the server stores what the browser sends, so the line must be
  rebuilt there by the same function, shared like `gloss-rules.js`). `designTexts` (`app.js:11266`) is the model for reading
  `editor.json`.
- The customer: the proof page has the "I've checked this proof: product, size, colours, spelling and layout" tick
  (`i18n-proof.js:114`); the code's plain-words line belongs next to it. The cart and order page are optional.
- Several codes on one design, several sides, and a design with 8 items each with a code: the card must list them all.

## f. Who builds which part

- «editor» chat: the tool, the forms, drawing the code, its checks and words, saving it on the object, the library
  loading and UTF-8, files `editor.js`, `editor.html`, new i18n block, `preflight.js` ids.
- Main chat: the dashboard line (`admin.js`), the item field in `app.js` (shared: "Wiring" commit by the «editor» chat,
  reviewed by the main chat), the server's refusal of a bad code text, the privacy and guarantee wording if Management agrees.
- Shared: the function that turns boxes into the code text (browser and server), the Egyptian number rule (today server only).
- **Left ready for #342 (parked until about 9 Dec):** a code type chosen and its boxes must be reusable as "a box in the
  fill-in form" (the form would show the same one or two boxes and rebuild the code); the saved object must say which boxes
  it came from. Nothing else in this study depends on #342.
- **#344 names list:** the name list draws only the text fields per row; everything else is one shared background
  (`src/merge.js` header). So a code is **the same on every copy**; a different code per person (a contact card per
  employee) is not asked in #344 and would be a change to that engine. Note only.
- **Finishes:** applied per part of a design on letterheads and folders from 1,000 copies (`plan.md`). A code under spot UV
  is probably fine, under raised or hot foil a risk of contrast; on a black folder only hot foil exists. Note only.

## g. Risks at 360 px

- Row full: the entry must live in «المزيد» (a seventh row) or inside Stickers; a first-time customer will not find it there
  unless the product page or the empty state points at it.
- Scale: a business card's area is 9 × 5.5 cm shown about 35 px per cm; an invitation 13 × 18.2 cm about 22 px per cm
  (measured from the two pictures). A 2 cm code is about 70 px on a card but **about 44 px on an invitation**: small to see
  and to tap, and it must stay editable (select, move, resize with 44 px targets).
- The form for Contact card (3 boxes) or Wi-Fi with the phone keyboard open: the design must stay visible (`#172` rule in
  the brief) so the customer sees the code change.
- "Try scanning it": a phone cannot scan its own screen; the customer needs a second phone or the preview on a computer.
- Arabic and Latin mixed in a box (a link next to Arabic text) needs left-to-right boxes in a right-to-left page.
- Biggest case: a long link (dense code, small cells), a long Arabic name in a contact card, six codes on one design,
  a kraft or dark colour, a name-list design (same code on every copy).
