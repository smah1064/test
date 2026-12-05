# Names for #340 (finishes on letterheads and folders, the black folder)

**One list for both specs** (the customer's side and the dashboard's side). Written first, 5 Dec 2026, by the UX
designer of the customer's side. **Changes after the first writing are listed here, at the top, with the time:**

- **5 Dec 2026, 19:10 Cairo, after the design-system check and the chief of staff's rulings: no name changed and
  no row added.** Three things to know:
  1. A correction to the note below: the customer's line under the paper row, `black.help`, is **withdrawn**
     (`rulings.md` 6): not drawn, not built, not asked. On the customer's screens the black card is explained by
     the toast `black.on`, the line in the pill's slot `black.layerNote` and `black.noInk`; the proof keeps
     `black.proof.note`.
  2. The new customer-side keys of that pass stay in `ux-spec-customer.md` (8.2, 8.4, 8.6, 8.10; listed in its
     section 14), because none is a name the dashboard shares. Two are short forms or neighbours of names here, so
     the dashboard uses the same words if it ever shows them: `finish.only.short` “Finish only” / «تشطيب بس» (the
     tag of a finish-only part in a list of parts), and `fx.gold.print` “Gold gradient (print)” / «تدرّج ذهبي
     (طباعة)» (the text style «ذهبي» on these two products, question 12 for Management: a printed gold is never
     called «ذهبي» alone beside the foil colour `foil.gold`).
  3. One mark per finish on every page of both sides (`rulings.md` 3): a foil's mark is a dot in its own colour;
     no page adds a second colour dot beside a name from this file.
- 5 Dec 2026, on finishing the customer's spec: **no name changed.** One use changed: `paper.blackcard.help`
  («كارت أسود حقيقي، مش أسود مطبوع على أبيض.») is **not shown on the customer's screens** (Management removed a
  line of that kind under the paper choices on #306). The customer's line under the paper row is `black.help`
  and the proof's is `black.proof.note` (both in `ux-spec-customer.md` 8.7). The key stays here for the
  dashboard, if it wants a one-line description of the blank.
- Added the same day (new rows, nothing renamed): `finish.layer` “Finishes” / «تشطيبات» (the pill's half, no
  article), `finish.only` “Finish only, no print” / «تشطيب بس، من غير طباعة», and the counted words
  `finish.count.*` (تشطيب واحد، تشطيبين، {n} تشطيبات، {n} تشطيب) and `finish.parts.*` (جزء واحد، جزئين،
  {n} أجزاء، {n} جزء): `ux-spec-customer.md` 8.1 and 8.4.

Status: 1.2 is Management's own approved name (#306, card G6, 5 Dec 2026: «لمعة بارزة 3D» with «سبوت يو في بارز»
under it). Every other name is our proposal on the same pattern (a plain Arabic name first, the trade name under it)
and goes to Management as one yes/no question on the sheet. Reused words are marked with where they are today.

Mechanics (writing guide): English quotes “…”, Arabic «…»; numbers through `POD.num` (Arabic digits in Arabic);
`{n}` is always a formatted number. Keys are `'key': ['English', 'Arabic']`.

## 1. The family word and the four finishes

| # | Key | English | Arabic | Under the name (trade name) EN / AR | One line saying what it is EN / AR |
|---|---|---|---|---|---|
| 1.0 | `finish.word` / `finish.words` | Finish / Finishes | تشطيب / التشطيبات | | (word reused: «التشطيب» / “Finish”, `src/products.js` 3272) |
| 1.1 | `finish.spotuv` | Flat gloss | لمعة مسطّحة | `finish.spotuv.sub`: Spot UV / سبوت يو في | `finish.spotuv.help`: A clear flat shine on the parts you choose. / لمعة شفافة مسطّحة على الأجزاء اللي تختارها. |
| 1.2 | `finish.raisedgloss` | 3D raised gloss | لمعة بارزة 3D | `finish.raisedgloss.sub`: Raised spot UV / سبوت يو في بارز | `finish.raisedgloss.help`: A clear raised shine you can feel. / لمعة شفافة بارزة بتحسّها بإيدك. |
| 1.3 | `finish.raisedfoil` | Raised foil | فويل بارز | `finish.raisedfoil.sub`: 3D foil / فويل 3D | `finish.raisedfoil.help`: Raised shiny metal in the colour you pick; you can feel it. / معدن لامع بارز باللون اللي تختاره، بتحسّه بإيدك. |
| 1.4 | `finish.hotfoil` | Hot foil | بصمة فويل | `finish.hotfoil.sub`: Foil stamping / هوت فويل | `finish.hotfoil.help`: Flat shiny metal pressed into the paper, in the colour you pick. / معدن لامع مسطّح مبصوم على الورق، باللون اللي تختاره. |
| 1.5 | `finish.plain` | Plain | عادي | | `finish.plain.help`: Printed only, no finish. / طباعة بس، من غير تشطيب. |

- 1.2 today: `gloss.name`, `gloss.nameSub` (`public/js/i18n-gloss.js` 21-22). Same words, new key.
- 1.5: «عادي» / “Plain” is today's `fx.none` (`public/js/i18n.js` 884). **Never «سادة» for this**: «سادة» is kept
  for blanks («خامات سادة», CLAUDE.md, 3 Dec).
- Short forms, only where a full name cannot fit (a tag on the canvas, a legend dot, a 360 px chip):
  `finish.spotuv.short` Flat gloss / لمعة مسطّحة · `finish.raisedgloss.short` Raised gloss / لمعة بارزة ·
  `finish.raisedfoil.short` Raised foil / فويل بارز · `finish.hotfoil.short` Hot foil / بصمة فويل.
  Wherever the finish is named as a priced line (cart, proof, order, invoice, job card) the full name is used.
- The two glosses are told apart by the words «مسطّحة» / «بارزة» (flat / raised); the two foils by «بارز» / «بصمة»
  (raised / hot). Never a bare «لمعة» or «فويل» / “gloss” or “foil” for one of them where both can appear.

## 2. The six foil colours

| # | Key | English | Arabic | For |
|---|---|---|---|---|
| 2.0 | `foil.colour` | Foil colour | لون الفويل | the label over the swatches |
| 2.1 | `foil.gold` | Gold | ذهبي | raised foil, hot foil (word reused: `fx.gold`) |
| 2.2 | `foil.silver` | Silver | فضي | raised foil, hot foil (word reused: `thread.Silver`) |
| 2.3 | `foil.rosegold` | Rose gold | روز جولد | raised foil, hot foil (word reused: `src/products.js` 2915) |
| 2.4 | `foil.holo` | Holographic | هولوجرام | raised foil, hot foil |
| 2.5 | `foil.glitter` | Glitter | جليتر | raised foil, hot foil |
| 2.6 | `foil.white` | White | أبيض | **hot foil only** |

## 3. A finish with its colour (one priced pass)

Each finish, and each foil colour of a foil finish, is one pass at the printer or workshop and one priced line.

| Key | English | Arabic |
|---|---|---|
| `finish.withColour` | {finish}, {colour} | {finish} {colour} |

The thirteen passes, written out (the same words everywhere: editor, cart, proof, order, invoice, job card, file names'
readable part):

| Pass id | English | Arabic |
|---|---|---|
| `spotuv` | Flat gloss | لمعة مسطّحة |
| `raisedgloss` | 3D raised gloss | لمعة بارزة 3D |
| `raisedfoil-gold` | Raised foil, gold | فويل بارز ذهبي |
| `raisedfoil-silver` | Raised foil, silver | فويل بارز فضي |
| `raisedfoil-rosegold` | Raised foil, rose gold | فويل بارز روز جولد |
| `raisedfoil-holo` | Raised foil, holographic | فويل بارز هولوجرام |
| `raisedfoil-glitter` | Raised foil, glitter | فويل بارز جليتر |
| `hotfoil-gold` | Hot foil, gold | بصمة فويل ذهبي |
| `hotfoil-silver` | Hot foil, silver | بصمة فويل فضي |
| `hotfoil-rosegold` | Hot foil, rose gold | بصمة فويل روز جولد |
| `hotfoil-holo` | Hot foil, holographic | بصمة فويل هولوجرام |
| `hotfoil-glitter` | Hot foil, glitter | بصمة فويل جليتر |
| `hotfoil-white` | Hot foil, white | بصمة فويل أبيض |

(In English the colour is lower case after the comma: the colour keys carry a capital for the swatch label, so the
sentence form is written with `finish.withColour` and the colour lower-cased, or with one key per pass:
`pass.<pass id>`. Either way the words above are the words.)

## 4. Black card

| Key | English | Arabic | Where |
|---|---|---|---|
| `paper.blackcard` | Black card | كارت أسود | the folder's paper choice, the cart, proof, order, invoice, job card |
| `paper.blackcard.help` | Real black card, not black printed on white. | كارت أسود حقيقي، مش أسود مطبوع على أبيض. | not on the customer's screens (see the note at the top); for the dashboard if wanted |

- «كارت» is the folder's own word today («على كارت 350 جرام سميك», `src/products.js` 2313).
- In the dashboard's stock it is a **blank**: «خامة سادة: كارت أسود للفولدرات» / “Blank: black folder card”. Never
  «خامات» alone. Foil is the printer's or workshop's, not our stock: never listed as ours.
- Never «أسود مطفي» / “Matte black” (that was the removed black business card, black printed on white).

## 5. “From 1,000”

| Key | English | Arabic | Where |
|---|---|---|---|
| `finish.from` | From {n} | من {n} | the short tag on a greyed finish, a greyed black card («من ١٬٠٠٠») |
| `finish.from.sheets` | From {n} sheets | من {n} ورقة | letterheads, where a sentence needs the unit |
| `finish.from.folders` | From {n} folders | من {n} فولدر | folders, where a sentence needs the unit |

`{n}` is the product's minimum (1,000 today, a setting), shown as “1,000” / «١٬٠٠٠». Unit words are the packs' own
(«ورقة», «فولدر»; `src/products.js` 1157, 2321).

## 6. Words that are rules here (CLAUDE.md)

- Whoever makes a finish: «المطبعة / الورشة», plural «المطابع والورش» / “printer / workshop”, “printers &
  workshops”. Never «مورد» / “supplier” for them. «مورد» only for sellers of blanks, production supplies, packaging.
- «خامات سادة» (blanks: the black folder card, the white folder card) vs «مستلزمات إنتاج» (production supplies)
  vs «تغليف» (packaging): never one word for two.
- «الإدارة» / “Management”, «العميل» / “the customer”, «الموقع» / “the site”. Never «محل».
- Never “we print”: «بينتج مخصوص ليك» / “produced for you” where the editor's price note says it.
- No word about extra days for a finish; no “let our team place it”; no cash on delivery.
