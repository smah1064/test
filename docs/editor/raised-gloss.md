# 3D raised gloss («لمعة بارزة 3D»)

A clear, raised shine you can feel (raised spot UV), on the parts of a card the customer chooses: a name, a logo, a
border. Built by the «editor» chat from the approved build file on #306 ("Approved design for #306…", 5 Dec 2026),
with the owner's decisions in the two comments before it. Build request: #307.

**State: built switched off for customers.** No printer in Egypt is confirmed to make it yet (the research on #306).
Management decides when it goes live; until then customers see nothing of it and the server refuses it.

> This note is written while the feature is built in stages (A: rules and server; B1: the editor's option, layer and
> tint; B2: the meter, zones and checks, and the mask files; C: the printer's files and job text; D: preview and
> proof). A section marked *(stage X, being built)* is updated when that stage is committed.

## The owner's decisions (Management, 5 Dec 2026)

| What | His words or choice | What it means here |
|---|---|---|
| The design (G1) | "Yes for all except , G3" (about 05:15 Cairo) | Built as the build file says |
| Both sides of a business card (G2) | yes, from day one | Business cards: «من غير لمعة» · «الأمام» · «الوجهين» |
| Extra days | **"B"** (about 05:25 Cairo): no extra days | The line under the option says only «بينتج مخصوص ليك.»; no days setting exists |
| Name (G6) | «لمعة بارزة 3D», with «سبوت يو في بارز» under it | Option name and its second line |
| Soft-touch lamination (G5) | later, after the printer's test | Matte only now; the allowed laminations are data (`gloss-rules.js`) |
| Matte black card (G3) | "from launch", but its picture comes first; then (second sheet, B1) "It will be black card printed on white paper . But i dont need this sentence" | Picture approved (second sheet). The main chat built its data, switched off (M7, M9: `BIZCARD_PAPERS`, `paperPrice`, the colour switch in «المنتجات»). The editor's parts (E1 to E5) are **not built yet**: next, after this feature's first `[MERGE]` |
| "Let our team place the gloss" (G4) | yes, picture first; then (second sheet) "Yes for all except that the team work is only for 50 egp not 100 (ofcourse can be changed from admin panel)" | Picture approved (second sheet). The main chat built the fee as data (`glossTeamFee`, EGP 50, Management's stored amount wins); `src/gloss.js` `forShop` hides it while gloss is off. The editor's parts (E6 to E8) are **not built yet** |
| Switched off until a printer is confirmed | (comments before the build file) | One switch, off by default (below) |
| Editor features are coded by the «editor» chat | his rule of 5 Dec (about 05:50 Cairo) | Shared files come as `// ed:` wiring for the main chat to review |

## The switch

One setting, read at start, **off by default**: `RAISED_GLOSS=on` in the server's environment, or
`createApp({ raisedGloss: true })` in tests (`src/gloss.js` `enabled()`). No dashboard control: that would be a new
screen, which needs a picture first (build file question 1, answered on #306).

- **Off:** `/api/products` sends the products without the `gloss` option, without `raisedGloss` and without the team's
  gloss fee (`glossTeamFee`, `glossTeamFeeDefault`: the main chat's M7, second sheet), so no page can show any word or
  price of it (`gloss.forShop`). The design route and the share route refuse a gloss choice (`badOption`) and
  any gloss layer (`unknownSide`), so an old link or a hand-made request cannot order it. Old designs and orders are
  byte-for-byte unchanged: the option has no `keepDefault`, so «من غير لمعة» is never saved.
- **On:** the editor shows the option on the products that have it (the editor itself has no switch: if the served
  product has no `gloss` option, nothing about gloss exists in the editor).

## Products and their data

Per-product settings are **data**, in `public/js/gloss-rules.js` `PRODUCTS` (adding a product = an entry there, the
option in `src/products.js`, and its approved picture; never a new code path):

| | Business cards (`bizcards`) | Folded cards (`foldedcards`) |
|---|---|---|
| Choices | none · front · both (`both` = front + back, one chip, its TOTAL price) | none · cover (= the `front` side) |
| Sides that never take gloss | none | the Inside (`back`): «الصفحة اللي جوه» never shines |
| Papers greyed with gloss | glossy white, kraft (switched to matte) | pearl, kraft (switched to matte) |
| Lamination with gloss | matte only, chosen for the customer, **included in the gloss price** | none to choose |
| Fold band | none | 6 mm each side of the fold (build file ruling 1) |

**Prices are SAMPLES** from the pictures (business cards per pack: front 100 → 180, both 100 → 230…; folded cards per
pack: cover 25 → 90…), not real prices. Management sets the real ones from the printer's quote before go-live
(`src/products.js`, `GLOSS_BIZCARDS` / `GLOSS_FOLDEDCARDS`). While gloss is chosen, matte lamination's own price is not
added (`optionsPrice`, server and editor), so the total is base + gloss price: 100 business cards, both sides designed,
200 → **430** with gloss on both sides.

## The rules and their numbers

Every number is in one place, `SETTINGS` in `public/js/gloss-rules.js`, shared by the editor (its warnings) and the
server, so they can never disagree. They are the build file's placeholders; the chosen printer's test may change any of
them without changing the design.

| Rule | Number | Source |
|---|---|---|
| Gloss text: stops / warns under | 10 pt / 12 pt (Arabic too, for now: open point, the research says 12) | request #306; research |
| Two gloss areas closer than | 2 mm: warns (they would join) | request and research |
| Edge band (no gloss) | the larger of 3 mm and the side's own safe line (business cards 3.05 mm, folded cards 3.81 mm) | request 3 mm vs research "the safe line": open, we take the larger |
| Fold band | 6 mm | build file ruling 1 |
| Coverage of a side | over 30 %: warns (cards can stick together); over 50 %: stops | request and research |
| One solid gloss area bigger than | 25 × 25 mm: warns | request and research |
| Same kind of check listed | 3, then "and n more" | UX spec 4.4 |
| Thin lines (0.5 / 1 mm) | in SETTINGS, **check not built yet** (not drawn) | request and research |
| Mask file | 600 ppi, one colour (K100) | research |

## What the customer sees

### The option, the layer and the tint *(stage B1, built)*

All in `public/js/editor.js`, section "Raised gloss (#306)"; words in `public/js/i18n-gloss.js`; look in the CSS block
`/* Raised gloss (#306) */` of `public/css/styles.css`. Pictures: g01-g03, g06a, g06b, g07, g08, g09c, g10b.

- **The option row** (`glossRowHtml`, point 1): in the product options, above lamination (after «بيتفتح» on the folded
  card): «لمعة بارزة 3D», «سبوت يو في بارز» under it, the chips, one line under them: the help line while off,
  «بينتج مخصوص ليك.» while on (Management's "B": no extra days are named). Phone: three columns, name over price, 44 px;
  computer: today's inline chips. «الوجهين» shows the TOTAL for both sides.
- **Turning it on** (`glossChoose`, point 2): matte lamination is chosen and shows no price (included); «بدون سلوفان» and
  «سلوفان لامع» are greyed with «مش مع اللمعة» (dashed, `aria-disabled`; a tap shows why and changes nothing); the papers
  that do not work with gloss get a dashed ring and one line naming them (`glossPaperMarks`). If the paper or lamination
  had to change, a toast with «تراجع» says so; Undo puts the option, paper and lamination back together. On a phone the
  toast sits just above the product sheet (`glossToastLift`). Turning it off keeps the paper and lamination and keeps the
  glossed flags on the objects (hidden, never deleted).
- **The Print | Gloss switch** (`renderGlossSwitch`, point 3): the phone's pill and the computer's chips (moved before the
  quantity box on a gloss product) get «طباعة» · «لمعة», only on a side that takes gloss. Under the pill, after the sheet
  closes: «اللمعة شغالة على الوش الأمامي…» (`renderGlossNote`). The folded Inside shows no «لمعة» half and says why.
- **The Gloss layer** (`setGlossLayer`, point 4): view state only (`st.glossLayer`, never saved). The print is drawn at
  50 % (a render-time multiplier: `opacity` is never touched). Printed elements are locked (no move, resize, rotate or
  typing: `glossLock`, flags kept in the non-saved `__gloss0` and given back), so the gloss can never drift from the
  print. The layer stays when the side tab changes to another gloss side, drops to Print otherwise, and ends when the
  option is turned off (`glossDropIfNeeded`).
- **Choosing what shines** (`toggleGloss`, point 5): a tap (pointer moved under 8 px, so a scroll or pinch never toggles)
  on a text, shape or logo turns its gloss on or off and selects it; the tick row «اللمعة على ده» (`glossTickHtml`, 44 px,
  under the element bar on a phone, at the top of the properties on a computer) does the same. A **photo** never shines
  (the box is disabled, with the reason). A picture is a **logo** when at least 60 % of its outer 2 px ring is
  transparent (alpha ≤ 10, on a copy ≤ 256 px: our answer to the build file's question 2); any other picture is a photo.
  On the Gloss layer the Shapes tool adds **gloss-only** shapes (no ink, only shine).
- **The tint** (`glossPaint`, `glossSilhouette`, the `canvas._renderObjects` override, point 6): violet 45° hatch over a
  light violet tint, a 1.5 px outline hugging the real shape (glyphs, a logo's solid pixels) with a white halo, and a
  16 px mark at the top-left (a sparkle; a slashed ring for gloss-only). Drawn on the main canvas only and never while
  exporting, so no print file can contain it; a gloss-only shape is not drawn on the print at all. Each tint is cached
  per object by its content and the zoom. The layers list tags glossed rows «لمعة» and gloss-only rows «شكل لمعة بس»
  (`glossLayerTag`).
- **Undo**: the flags are on the objects, so every toggle is one history step.

### The meter, zones, checks and stops *(stage B2, built)*

All in `public/js/editor.js`, section "Raised gloss (#306), stage B2"; the rules and numbers are the shared
`public/js/gloss-rules.js` (`zones`, `textPt`, `coverageLevel`, `checkElements`, `group`); words in `i18n-gloss.js`; look in
the "Stage B2 (#306)" part of the CSS block. Pictures: g02c-2, g03, g04, g04b, g05, g05b, g07, g07b, g08, g09, g09b, g10.

- **What shines** (`glossCounts`, `glossLive`): one rule for the tint, the meter, the checks and the mask, so they never
  disagree: a gloss-only shape, or a glossed element that is not a photo, visible.
- **The coverage meter** (`glossCoverage`, `renderGlossMeter`, point 7): «اللمعة على ٢١٪ من الوش الأمامي» with a tag
  (none at 0 %; «تمام» up to 30 %; «لمعة كتير» up to 50 %; «لمعة كتير أوي» above) and a bar with ticks at 30 and 50. The
  number is the UNION of the gloss shapes over the trim (two shapes over each other count once), drawn at 4 px per mm from
  what each element really draws, at full opacity, every pixel at least half covered counting (the mask's rule). Every
  gloss shape is drawn wherever the screen's view is (a phone zoomed in counts the same). While a shape moves it says
  «—» with an empty bar (`gloss.meter.busy`, our key). Where it sits: on a phone at the foot of the stage (the design area
  keeps 144 px free under it: `GLOSS_METER_ROOM` in `pillRoom`), inside the check sheet when that is open (meter, list,
  legend: QA 21); on a computer pinned at the top of the docked panel, so it is in view without scrolling at 1366 × 768
  (QA 36; it sits inside `#sec-product` because the panel's first child must stay `#sec-product`). It shows only on the
  Gloss layer or once something shines (our reading of g02c-1, which has none). Its amber and red sentences show on a
  computer only (the phone has the check list).
- **The no-gloss zones** (`glossZones`, `glossPaintBands`, the `after:render` labels, point 8): the edge band (grey −45°
  hatch, under the artwork) and, on the folded cover, the fold band (flat `#e3e6ec`, a dash-dot fold line; it replaces the
  edge band on that edge; the green safe line is clipped out of it). Drawn on the Gloss layer, and on the Print layer only
  while a check names a band. Labels: «حافة» shows when the layer opens and fades after 1.8 s (none under reduced motion,
  never over a selection); «طيّة» stays while the layer is open. Legend lines «لمعة», «ممنوع اللمعة هنا», «طيّة: ممنوع
  اللمعة» (`glossLegendHtml`).
- **The checks** (`glossIssues`, called by `checkIssues`, point 9): text under the stop size (stop) or under 12 pt
  (warning), measured at the PRINT size (`textPt`); two shines closer than 1.5 mm (warning; both elements outlined); an
  element in the edge or fold band (stop; the band outlined red dashed too); a big solid gloss area (warning; filled
  shapes only, not logos); too much gloss (warning over 30 %, stop over 50 %). Three of a kind, then «و{n} حاجة تانية زي
  دي.». A stop has level `error` and `stop: true`. On the Gloss layer with nothing glossed the chip reads «لسه مفيش حاجة
  تتفحص» (`check.nothing`, g02c-2).
- **Add to cart** (`glossCollect`, `glossJump`, point 10): every gloss stop is a stop: no dialog; the editor shows the
  first side with a stop and selects its first red element; the red toast counts the stops only («في ٣ حاجات في اللمعة على
  الوش الأمامي…», `gloss.stop.*`), the chip counts stops and warnings. Warnings only: today's "please check" dialog, each
  gloss line starting with the side's tab name. The accepted warnings go with the design in `clientChecks`, one id per
  kind: `glossText` { name, pt, min }, `glossGap` { a, b, mm, min }, `glossBig` { w, h }, `glossCover` { percent }; the server
  keeps them (`src/preflight.js` `CLIENT_IDS`), the proof and the dashboard word them with `pf.gloss*` (in
  `i18n-gloss.js`, which `admin.html` now loads too). These four sentences are ours (the approved editor sentences, with
  the numbers as numbers): the build file has no wording for the proof and the dashboard.
- **The mask file** (`withGlossOnly`, `exportGlossMask`, `glossAddSide`): for each glossed side, "Add to cart" sends the
  gloss layer `sides['gloss-<side>']` (its glossed and gloss-only objects) and `files['gloss-<side>-print.png']`: 600 ppi,
  the print page's bleed box, black where the gloss goes, transparent elsewhere, nothing in the bleed, black or clear
  only (alpha 128 is the line); drawn in strips of at most 8 million pixels, the resolution lowered if the whole picture
  would pass 16 million (iPhone's canvas limit). A side with gloss and no print (a back with only a gloss-only border) is
  checked and sent all the same.
- **Reopening a saved design**: the editor skips the `gloss-*` sides (the glossed elements come back from the printed
  side's own objects, which carry the flags), except to bring back the shapes of a side that has gloss and no print.
- **The mark** moves to the bottom-left corner of a selected picture, so the "297 DPI" badge does not hide it
  (`glossMarkPoint`; found in g06b).

### The preview *(stage D2, built; pictures g11a and g11b)*

- **Where the data comes from**: when the editor opens the preview, each side where gloss is on gets
  `gloss: { mask }` (`glossPreviewData` in `editor.js`): a canvas in the same box and scale as the side's design layer,
  drawn through `withGlossOnly` (the print export gate: no guides, no tint, clipped to the trim), so it is the very shape
  the printer's mask is made of. A side without gloss gets no `gloss` key, and a product without the option sends
  exactly what it sent before. Everything below starts with "does this side carry gloss data?" and does nothing when it
  does not, so `design.html`, `coming-soon.html` and every other product are untouched.
- **The «اللمعة» tab** (g11a): one more tab after «ألوان الطباعة», shown only when some side carries gloss data. Its side
  tabs list the glossed sides only (a side without gloss has nothing to show there; it still names its one side when the
  product has more, so a glossed front alone is not mistaken for the whole card). Under them a second strip with the
  three views «التصميم» · «اللمعة بس» · «اللمعة فوق التصميم», «اللمعة فوق التصميم» chosen when it opens (as g11a). Each
  view is the side's realistic picture made from a different design layer: the design as it is; white paper with the
  gloss in solid violet `#6b2fb3`; the design with the editor's tint (the `LOOK` numbers, which are screen pixels at the
  size the card is shown, so they are scaled to the layer by `shownK`). The hint says `gloss.pv.note`; with gloss on but
  nothing glossed, the views carry no violet and the hint says `gloss.pv.none`. «حفظ الصورة» saves the view shown
  (`<product>-gloss-<view>.png`). On a phone the tab and the view tabs are at least 44 px high, and the header puts the
  title and ✕ on one row and the five tabs on a row of their own (`:has()` in `styles.css`; without it the ✕ dropped
  under the tabs).
- **The shine, with no violet** (ds-check addendum section 3, `gloss-draw.js` `SHINE`): the glossed parts keep 100 % of
  their colours; a 1 px light rim `rgba(255,255,255,.9)` at (−1, −1) and a 1 px soft shadow `rgba(0,0,0,.15)` at (+1, +1),
  blur 0.5 px, just outside each glossed shape (1 px at the size the card is shown); gloss-only shapes show only by rim,
  shadow and the band; the band is white, 30° from vertical leaning right in both languages, 8 % of the card's width
  across, soft (transparent, 70 % white at its core, transparent), painted only inside the shapes.
  - **Realistic**: rim, shadow and the band baked into the design layer before the realistic picture is made, the band's
    centre at 58 % of the card's width (as g11b). «ألوان الطباعة» and the gloss tab's «التصميم» use the plain picture
    (`realisticFor(side, true)`): they show the colours, not the shine.
  - **3D** (business cards front and back, the folded card's cover): rim and shadow baked into the face; the band is a
    transparent mesh just in front of the glossed face (`glossOverlay` in `preview3d.js`: a small shader with the mask as
    its alpha; it writes no depth and has a polygon offset, so no flicker; nothing is drawn where the mask is empty). The
    band opens at 58 % of the card's width, as g11b (mount tells each face the opening view, `glossOpen`), and follows the
    angle between the face and the camera: turning the card 55° either way carries it past the card's edge, so every
    glossed part lights at some angle (QA 59). How far it travels is worked out from the card's shape, so a tall folded
    cover's corners light too. With gloss the hint says `gloss.pv.turn` («لفّ الكارت عشان تشوف اللمعة.»). Closing the
    preview frees the band's mask texture with everything else (a shader keeps its textures in `uniforms`).
  - The picture g11b draws the name and the disc shining together; one slanted band cannot cross both at once, so in the
    real preview they light one after the other as the card turns. The band uses the addendum's numbers; the picture
    draws it a little stronger (noted for the owner in the [MERGE]).
- **Our readings** (the build file did not settle them; listed for the owner in the [MERGE]): the gloss tab's side tabs
  show glossed sides only; «ألوان الطباعة» stays the plain picture; with gloss on and nothing glossed the tab still shows
  (with `gloss.pv.none`); in 3D the band moves with the camera rather than with a light.

### The proof *(stage D1, built)*

- **The proof's data** (built): a gloss layer is no side of the proof (as one it would show a black picture and a broken
  mock-up). Each printed side with gloss carries `gloss: { maskUrl, coveragePct }` (`maskUrl` is the mask's proof
  picture, the same box as the side's `artworkUrl`), and the proof carries `gloss: { choice, lamination, bare }` for its
  summary rows (`src/gloss.js` `proofSides`, `proofSide`, `proofSummary`, called by `proofFor` in `src/app.js`).
- **A side with gloss and no print** (a back with only a gloss-only border): it has no print file, so it is not one of
  `proof.sides`; it is listed in `proof.gloss.bare` as `{ id, name, widthIn, heightIn, bleedIn, gloss: { maskUrl,
  coveragePct } }` (`bareSides`, with the product's own side name), so the proof can show its gloss and the dashboard
  can name it in an item's check lines («الخلف: …», `admin.js` `rvChecks`). The printer's job text names it «الخلف (الوش ده
  من غير طباعة: لمعة بس)» / "Back (no print on this side: gloss only)", so nobody looks for a missing print page.
  On the customer's proof (the cart's and /proof) it is drawn after the printed sides with the same figure: its name,
  «بروفة اللمعة» with the three views, where «التصميم» is blank white paper (there is nothing printed; a printed side
  whose picture fails still shows an empty box), then its name and size; no mock-up and no print file. Its check lines
  carry its name («الخلف: لمعة كتير …»). Why: the customer approves where the gloss goes (point 12, the second tick), so
  every glossed side must be seen, printed or not (`gloss-proof.js` `bareSides`; `proof-ui.js` `sideNames` and the
  sides list, `// ed:`). The picture g12 shows printed sides only; this is our reading, listed for the owner in the [MERGE].
- **The proof's three views** (built, stage D1, picture g12): under each glossed side's two pictures, a group
  «بروفة اللمعة» with three views of the same trim area, so they line up: «التصميم» (the artwork alone), «اللمعة بس»
  (solid violet `#6b2fb3` shapes on white; a photo never shows here, it is not in the mask) and «اللمعة فوق التصميم» (the
  editor's tint: violet 45° hatch over a light violet wash, a 1.5 px outline hugging the shapes, a white halo outside
  it; the same numbers as `GLOSS_LOOK` in the editor). Under them the line «المعاينة للتوضيح…» (`gloss.pv.note`). The
  side's name sits above its group (the figcaption stays below, as on every proof; the copy above is hidden from screen
  readers so the name is not read twice). With a gloss group the sides stack in one column; at 560 px or less the three
  views stack too. They are drawn on canvas from `artworkUrl` and `gloss.maskUrl`, at the shown size × the screen's pixel
  ratio, and redrawn when the box changes size. A picture that fails to load leaves the caption and an empty box, never
  a broken-image icon.
- **The summary rows**: «لمعة بارزة 3D» with the choice's own name («الوجهين», «الأمام», «الغلاف»), and «السلوفان» with
  «مط (داخل في السعر)» when the product has lamination. No `proof.process.spot-uv` key: the "Printing" row stays as it was.
- **The second tick** (`/proof` only): a proof with gloss has a second box under today's, «شفت التصميم واللمعة في المعاينة
  ووافقت على مكان اللمعة.» (`gloss.proof.ok`), each row at least 44 px high. «موافق، اطبعوه» needs both; with one
  missing, today's `proofPage.needOk` error, and focus moves to the first empty box. A proof without gloss keeps its one
  tick.
- **The cart** shows the three views in each gloss item's proof but keeps its ONE tick for the whole order: a second tick
  there is not in the pictures (g12 is the /proof page). Open question for the owner, in the [MERGE]: should checkout
  get it too? It would need its picture first.
- **Not changed**: every proof without gloss (no gloss class anywhere in its HTML, one tick, the same layout).
- **The dashboard**: a gloss layer has no picture (`previewUrl: null`, its address would be a broken picture); its files
  stay; the zoom list leaves it out.

## The data saved in a design

- `options.gloss` = `{ id: 'front' | 'both' | 'cover', name, … }` (absent when none was chosen).
- Each glossed side gets a **gloss layer**, stored like embroidery's layer:
  `{ id: 'gloss-front', name: { en: 'Front gloss', ar: 'لمعة الأمام' }, on: 'front', widthIn, heightIn, bleedIn,
  process: 'spot-uv' }` (`src/gloss.js` `sideRecord`), plus `folds: true` when the product folds, and `coveragePct`
  (the gloss share of the trim, counted by the server at `/complete`). Its size and bleed are the printed side's own (not the
  research's `bleedIn: 0`), because the mask page must be the print page's exact size and boxes; nothing is drawn in
  the bleed.
- A gloss layer is **no printed side**: it adds no side charge, is not in the cart's or the customer's list of sides,
  and the automatic print-file checks (`preflight`) skip it (`gloss.withoutGlossSides`). A gloss layer alone is no
  design (`designAtLeastOne`).
- Its only file is `gloss-<side>-print.png`: the mask (600 ppi, the bleed-box size, solid black where the gloss goes).
  The server keeps it as sent, without the colour profile printed sides get.
- On the canvas: a glossed element carries `gloss: true`, a shape that only shines carries `glossOnly: true`, on the
  same object (`EXTRA_PROPS`, so editing, moving, deleting, Undo and reopening carry the gloss with it). Turned off, the
  key is deleted (never `false`), so a design that never used gloss saves exactly as before.

## The printer's files

The research's spec (#306, "The printer gets one black mask page per glossed side"), unchanged by the design:

- **The mask page** (`src/printfiles.js` `glossMaskPdf`): one page per glossed side, exactly the print page's size and
  boxes (BleedBox, TrimBox, ArtBox as the print PDF without marks), so the two pages stack. Its only content is a 1-bit
  **stencil image painted in DeviceCMYK 0 0 0 1**: pure 100 % K, hard edges, no grey, no transparency. Not an RGB
  picture, because a printer turns RGB black into a four-colour mix (`src/pdf-slug.js` says the same for crop marks).
  **No crop marks, no slug, no label**: on a mask any black is read as gloss. Ghostscript reads it as C = M = Y = 0.
- **Which pixels are gloss** (`glossBits`, shared by the PDF and the coverage figure): alpha ≥ 128 and dark (mean of
  R, G, B < 128). Everything in the bleed is forced empty, whatever the file holds. A mask whose shape is not the print
  page's (more than 1 % off) is refused at upload (`badImage`): it would be stretched and miss the print.
- **Coverage**: `/complete` counts the gloss share of the trim from the server's own copy of the mask and stores it as
  `coveragePct` on the gloss layer.
- **Page order**: gloss layers are stored after every printed side (Print Front, Print Back, Gloss Front, Gloss Back:
  the research's order).
- **Downloads** (`makeFile`, dashboard buttons): a gloss layer's `gloss-pdf` (also `pdf` and `pdf-marks`: a mask never
  has marks) is the mask PDF, cached as `gloss-<side>-mask.pdf`; `png` is the mask as uploaded; any other format is
  "not found". Names end `_GLOSS`: `1042-bizcards-front_GLOSS.pdf`. The dashboard shows a gloss layer's buttons as
  «ماسك اللمعة PDF» (recommended) and PNG (`FORMATS_BY_METHOD['spot-uv']`). Its spec line gives its size, pixels and
  600 DPI but no "sRGB": a mask is black K100 for the printer, not a colour picture. The production files still need the
  customer's approval, as for any item.
- **The printer's job text** (`src/gloss.js` `jobText`, called by `src/dispatch.js` for the WhatsApp and e-mail text): a line «لمعة بارزة 3D (سبوت يو في)»
  after the options: the glossed sides; one K100 mask page per side named `_GLOSS`, the same size and position as the
  print page; the order of work: print → matte lamination (only where the product has it: folded cards have none) →
  raised gloss on the flat sheet → then cut (and fold); standard height, about 50 µm; no gloss within 3 mm of the edges
  (and 6 mm of the fold). "Print areas" no longer lists the masks.
- **Sending to a printer** (`sendFiles` in `src/app.js`, shared by the single send and the send of several pieces
  together, #286; `gloss.sendSides`): a gloss layer always goes as its mask PDF, **once**, whatever formats were
  ticked: the ticked formats are made for the printed sides only (a TIFF or SVG of a mask does not exist). In a planned
  job, only the layers in that step's sides go. Its line in the message: «ماسك اللمعة البارزة (PDF أسود K100) · لمعة
  الأمام» / "Raised gloss mask (black K100 PDF) · Front gloss", with its download link. The send panel has no tick for
  the masks (a tick would change nothing); the item's file buttons keep «ماسك اللمعة PDF» and PNG.
- **The return check** (dashboard, when the item is back from the printer: plain lines, no new control):
  «اللمعة: في مكانها بالظبط (±٠٫٢ مم)، مفيش شروخ على الطية، مفيش لمعة على الحواف المقصوصة، والقطع مش لازقة في بعض.», and
  when the piece folds (the stored layer's `folds`) or a side's gloss covers more than 30 %: «في التغليف: حط ورقة بين
  القطع عشان اللمعة ماتلزقش.» (research point 10).
- **Counts**: a gloss layer is no printed side anywhere money or work is counted: the side charge, the staff's job cost
  (also inside a planned step), the books' printed-side count (`src/accounting.js`), the order e-mails' list of sides.
- **No separate plan step.** The gloss goes on the flat sheet before cutting, so the same printer prints, laminates,
  glosses and cuts; a step of its own would bring the sheets back to us cut or uncut between steps. The order of work is
  in the job text instead (research point 8, read as a job-sheet step).

## The matte black card (#306 second sheet, E1–E5)

The owner's words (5 Dec 2026, #306 second sheet): the business card gets a fourth paper, «أسود مطفي» / "Matte black", and a black card is black on both faces, even a face the customer leaves empty. This stage is the editor's part (E1, E2) and its server rules; the paper's data is the catalog's.

### What it does

- **E1, the swatch and the name line.** Black is the fourth swatch after kraft, only once Management has turned it on (it is served off: `startsOff`). The name line reads «الورق: أسود مطفي +٤٠ ج.م.» / "Paper: Matte black +EGP 40", the price in a span at opacity .7 and following the pack (`paperPrice(sizeId)`). A paper with no price shows no span. No line under the paper row. The editor's total adds the paper's price per pack exactly as the server does (`paperPrice`, `embExtra`).
- **E2, the locked layer «خلفية سودا» (`black.layer`).** Choosing black adds one fabric Rect in the paper's hex, covering the trim and the bleed (plus a 2-unit overscan), at the bottom of the stack, on BOTH faces. It is flagged `blackCard: true` (in `EXTRA_PROPS`, so it is saved), not selectable and not evented, so taps fall through it. It is never deleted, cleared, moved, grouped, glossed or reordered; Delete, select-all, "clear the side" and the layer drag all skip it.
- **The layers list.** Its row is last, class `locked black-layer`, a closed lock in the accent colour, no × and no handle. A tap anywhere on it shows `black.locked`.
- **The toasts.** `black.bgOn` on choosing black and `black.bgOff` on leaving it, both with «تراجع» (`pickColour(..., { quiet: true })` to the other paper, so the Undo itself shows no second toast).
- **The empty back.** A face with only the layer shows `black.back` under the side tabs on a phone and just above the card on a computer (`positionBlackNote`, from the card's on-screen rect, held under the bar's rows when zoomed in), and the start-designing prompt stays.
- **Charging.** A face with only the black layer is printed but not charged as an extra side; a design with only black layers is empty and is stopped like an empty design (client: `hasDesign`, `chargedSides`; server: below).

- **E3, the dark-ink warning.** On the black paper the words test of `check.inkOnColour` runs against the PAPER's hex (`ratio(word, paperHex) < 1.6`; the text's own colour and any word coloured on its own; an outline of enough contrast saves it; a word on a solid picture or shape is skipped, as today). The new key is `black.check.ink` (`{name}`), shown as a warning in the chip, the list and the red dashed outline on the word. Only words: a dark logo or photo and a drawing (group) are not warned ("Not covered"); the black layer is never checked; white and kraft paper get nothing new. Accepted («أضف للسلة برضه»), it travels as the existing check id `inkOnColour` with `params: { name, colour: <the paper's name> }` (`reportChecks`), so the proof and the dashboard word it with `pf.inkOnColour`: no new server id, no new proof words.
- **E4, the marks on black.** When the card's surface is dark (the editor's own test, `inkFor(surfaceHex()) === '#ffffff'`: `glossDark()`) the tint is drawn from `GLOSS_LOOK_DARK`: outline and hatch `#b07cf0` (never `#6b2fb3`, 2.2:1 on black), fill `rgba(176,124,240,.35)`, the white halo unchanged; the no-gloss edge hatch is the white −45° 1 px `rgba(255,255,255,.8)` (period 6). Everything else is unchanged on black (trim edge, sparkle, «حافة», selection frame, safe / bleed / red lines; the print ghost at 50 % makes white ink `#8c8c8c`). The black background itself is the paper, not print to be judged: whenever gloss is on, the canvas draws it first and at full strength, under the no-gloss bands (`canvas._renderObjects`); dimmed like the print it showed as a grey frame in the bleed, and drawn over the bands it hid their white hatch. On a light paper nothing changes. The print-area size label (6 px above the print area) is `--ink-2` (`#4a5160`) wherever it sits on the light stage: a card on a phone, where the thin bleed leaves it outside the card (the old `#f1f2f4` was 1.04:1 there). The build file asks for `#4a5160` "on every paper and product" for that reason, but the reason does not hold everywhere: on a computer the card's bleed is 9 screen px or more and the label lands inside it (`#4a5160` on the black bleed is 2.4:1), and on a garment or gift (no bleed) it sits on the product photo (a black T-shirt). There the colour follows the product's colour, as before E4 (`labelOnProduct`: light `#f1f2f4` on a dark product). Our reading, listed for the owner in the [MERGE].
- **E5, the preview on black.** `public/js/gloss-draw.js` has `SHINE.dark` (rim top-left `rgba(255,255,255,.9)`, a pale `rimFar` `rgba(255,255,255,.25)` at the bottom-right INSTEAD of the 15 % black shadow, band core 70 % white, 10 % of the card across, 30° from vertical, only inside the glossed shapes, no violet) and `LOOK.dark` (the lilac set). `shine(…, dark)` and `overView(…, dark)` take the flag; the proof never passes it (the proof on black is the main chat's part). `preview.js` decides `darkCard()` with the same luminance test (the product's fixed surface or the chosen colour, below 0.45) and uses it in Realistic, in the «اللمعة فوق التصميم» view and in 3D (`gloss.dark` on the side's texture; `preview3d.js` `glossParts` / `glossOverlay`). On a black card with gloss the 3D tab's hint is `black.pv.note` instead of `gloss.pv.turn`, on its own full-width row above «دوران تلقائي» and «حفظ الصورة» (`#pv-hint.gloss-pv-note`: `flex: 1 1 100%; order: -1`, the foot wraps). Without gloss, or on a light card, the foot is as before. Nothing of this runs on a page without gloss data (admin, design, coming-soon).

### Why

A black card with a white back looks like a mistake, and the printer needs the black file for the back. A face with nothing else on it is not a second design, so it must not cost a second side.

### The data

- `st.designs[side]` and the canvas both hold the layer; `loadObjects()` (the single funnel for boot, side switch, Undo, template and product switch) drops any stored black layer and inserts a fresh one first when the paper is black, so it is always exactly once and always matches the paper. `commit()` keeps it at the bottom (`blackKeepBottom`); `blackSetSide` patches the current history step when the paper changes.
- A saved side is marked `blackOnly: true` by the server when the paper is `black` and every object of that side is a rect with `blackCard` (`blackOnlySide` in `src/app.js`, `// ed:`). A client-sent `blackOnly` is ignored. `decoratedSides` skips such a side (keeping `Math.max(1, …)`); if every printed side is `blackOnly` the design is refused with `sideEmpty`.
- The print file of each face is black into the bleed (the layer is part of the export).

### Where the code is

| File | What |
|---|---|
| `public/js/editor.js` (section "The matte black card") | `blackPaper`, `blackCardPage`, `makeBlackRect`, `blackStrip`, `blackKeepBottom`, `blackSync`, `blackSyncDesigns`, `blackPaperChanged`, `blackLockedToast`, `paintColourName`; `isDesign` / `designObjects` / `hasDesign` / `chargedSides`; the layers row; the note in `renderGlossNote` |
| `public/js/editor.js` (E3, E4) | the `blackP` branch of the ink check in `checkIssues`, the `black.check.ink` case in `reportChecks`, `GLOSS_LOOK_DARK`, `glossDark`, `glossLook`, `glossSilhouette`, `glossPaintBands`, the size label's colour |
| `public/js/gloss-draw.js`, `public/js/preview.js`, `public/js/preview3d.js` (E5) | `SHINE.dark`, `LOOK.dark`, `shine` / `tint` / `overView` with `dark`; `darkCard()`, the 3D hint, `glossParts` / `glossOverlay` with `dark` |
| `public/js/i18n-gloss.js` | `black.layer`, `black.locked`, `black.bgOn`, `black.bgOff`, `black.back`, `black.check.ink`, `black.pv.note` |
| `public/css/styles.css` (end blocks) | The preview foot's own row for `black.pv.note` (E5); the locked row, the toast lift and 44 px Undo on a phone, the empty-back note on a phone and a computer |
| `src/app.js` | `blackOnlySide`, `decoratedSides`, the `sideEmpty` refusal (`// ed:`) |

### How it is tested

| Test file | What it guards |
|---|---|
| `test/black-back-306.test.js` | Front designed with a black-only back charged as one side (190), both designed (240), matte paper not `blackOnly`, every side black-only refused `sideEmpty`, a client `blackOnly` ignored (5 tests) |
| `test/e2e/black-card.e2e.js` | Arabic phone 360 and English computer 1366: the swatch and name line with its price and pack, the toast and Undo, the layer on both faces and at the bottom, the locked row, Delete / select-all / clear keep it, the empty back's note, the cart price equal to the quote, the print files black into the bleed on both faces, reopening once, another paper removing it, other products unchanged, gloss on black (mask only the name, 470), and on a computer at five widths (1024, 1366, 1920 English; 900, 1280 Arabic) the empty back's line above the card, touching no button, above the print-area label, on the card's start edge, also zoomed in (4 tests) |
| `test/e2e/black-card-look.e2e.js` | E3: the exact warning words, chip, red dashed outline, none for a white word / a white-outlined word / a word on a shape / a photo / a drawing / matte, kraft or glossy paper, `inkOnColour` with the paper's name in `clientChecks` and the proof's words; E4: lilac outline and white halo and bright white hatch on black, the bleed black (not a grey frame) on the Gloss layer, violet on white, the size label readable on what is behind it (3:1 measured beside its text; `#4a5160` on the stage and light products, `#f1f2f4` in a black card's bleed on a computer and on a black T-shirt, 7 cases); E5: `black.pv.note` on its own row above the spin box (3D, black with gloss), the old hint on white, none without gloss, the dark shine set in the module, a pale rim (nothing darker) in Realistic on black and a shadow on white (Arabic phone and English computer) |
| `test/e2e/gloss-recheck.e2e.js` | The re-check fixes below, one test each (Arabic phone 360 and English computer 1366): the dialog's buttons (both 44 px or more and equal, in four combinations), the check sheet's order with gloss on and the old order without, the floating bar clear of the meter (Gloss and Print layers, Arabic and English, three heights), Realistic's band on a name in the left third, in the right third and on both (and the drawing code on a light and a dark card, the empty-mask fallback), the lamination toast leaving with its sheet, the greyed swatches' 44 px hit area (`elementFromPoint`), the proof's lilac tint on a black card and violet on white (8 tests) |

## A ready design with gloss, and turning gloss off (C1, C2: E9, E10)

From the second build file (#306, owner's yes 5 Dec 2026, "Build as drawn" for C1 and C2); pictures c01a, c01b, c02a, c02b, c02c.

### What it does

- **Tag (C1, E9).** In the Templates grid a ready design that carries gloss gets «لمعة بارزة» (`gloss.tag.lib`) UNDER its name, inside its button, in the flow (12 px / 700, `#f3e8ff` / `#6b2fb3`; `.tpl-gloss-tag`). Only while the product offers gloss now (`glossCfg()`), and only for a design the server's card marks `gloss: true`. Gloss switched off for the shop, or a product without gloss: no tag.
- **Banner (C1, E9).** Opening such a design (the grid, the Library flyout's template list, or `?library=<id>`) with gloss off for its side puts a white card on the stage (`#gloss-ready`, `--line` border, radius 12): `gloss.ready.banner` with `{price}` = the chip's price for the smallest choice that covers the design's side (front: the Front chip), `POD.money`; two stacked 44 px buttons, «شغّلها» (`gloss.ready.on`, primary) and «لأ، من غير لمعة» (`gloss.ready.skip`). No days. The stage moves down: `glossReadyRoom()` (called by `fit()`) raises the stage's top padding by what the banner needs beyond the room `fit()` already keeps, and `fit()` takes the same from the card's height, so the banner never covers the card. It sits under the buttons floating over the top of the stage (on a phone the side tabs and the print pill, on a computer the pill), and on a computer it is centred on the part of the stage the docked panel leaves visible (the stage's own padding: left in English, right in Arabic), at most 440 px wide; the review found it 34 px over the "Add text" panel at 1366 before that. Until «شغّلها» the total is WITHOUT gloss (nothing is priced without her yes).
  - «شغّلها» calls `glossChoose()` as the chip does: the choice, matte lamination and paper, the toast with «تراجع», the price. «لأ» opens it as plain print: the flags stay on the objects (hidden while gloss is off; turning gloss on later brings them back). Either button ends the question for that design in this session (`glossReady.seen`); turning gloss on with the chip answers it too. It is hidden on a phone while a sheet is open, in the preview, and on another side.
  - Gloss not offered: `loadObjects()` has already taken the flags off (`glossStrip`), so the design opens as plain print and nothing here shows (as before this change).
- **Turning gloss off (C2, E10).** `glossChoose()` asks first when the sides that lose gloss have glossed parts (`glossObjects(side)`, all sides): `POD.ask` (the site's `dialog.pod-ask`, unchanged: its buttons are `min-height: 44px; flex: 1 1 140px` in a 288 px box, so they stack at 360 and sit side by side on a computer), title `gloss.off.title`, body `gloss.off.body.*` by the number of parts, «اقفل اللمعة» / «سيبها» (focus on «سيبها»; Escape and the backdrop keep). Confirm: gloss off (flags kept), the price drops by the gloss price (the matte lamination stays and keeps its own price), then the toast `gloss.off.done` with «تراجع» (undo puts the option back as it was). Nothing glossed: off at once, no question, no toast, as before.
- **«الوجهين» to «الأمام» (C2, E10).** The same function: when the new choice drops sides that have glossed parts (the back): `gloss.front.title`, `gloss.front.body.*` (parts of the back), ending with the new price (`{price}` = `priceTotal()` with the new choice, `POD.money`; in Arabic the sentence has no full stop after it because the price ends in «ج.م.»; in English "EGP 380" has none, so the sentence keeps its own, as the Wording table and c02c), «شيل لمعة الوش الخلفي» / «سيبها». Confirm: the choice becomes Front; the back's flags stay in `st.designs.back` (hidden: `glossHere('back')` is false), «الوجهين» again brings them back with no question. No toast after it (not drawn).
- **Hook for E6** (the team's choice, not built): a comment in `glossChoose()` before the question marks where "gloss off with the team chosen: off at once, note kept" will go.

### Can a ready design carry gloss? (the E9 step-1 finding)

Yes, with no new storage. Management makes an `objects` library design from a design's share link (`POST /api/admin/library`, `src/app.js`): it copies the share's `editor.json` objects of the first printed side verbatim (`library.addCustom`), and the editor's share keeps the `gloss: true` / `glossOnly: true` flags (EXTRA_PROPS) when the product has gloss. `GET /api/library/:id` serves the objects as saved and `loadObjects()` brings the flags back. What was missing: `GET /api/library` (the list) did not say which designs carry gloss, so the grid could not tag them. That is the one `// ed:` change in `src/app.js` (`libraryHasGloss`, `gloss: true` on the card, only while the shop's gloss switch is on, read once per design and kept). The gloss CHOICE is not stored with a ready design (only objects, product, colour, area): the banner works it out from the shop's own gloss option. Template-kind designs (the DSL) cannot carry gloss.

### Data

Nothing new is saved. The list card gets `gloss: true` (only with the switch on). `glossReady` (client, not saved) holds the design asked about, its side, the choice and the designs already answered this session.

### Where the code is

| File | What |
|---|---|
| `public/js/editor.js` | "A ready design with gloss" block after `glossChoose` (`glossReady`, `glossReadyChoice`, `glossReadyWanted`, `glossReadyOffer`, `glossReadyRoom`, `glossReadyRefresh`); the dialogs and the toast inside `glossChoose`; `priceTotal()` (the sum `refreshPrice` shows, now a function); the tag in `renderTemplates`; `glossReadyOffer` calls in `addReadyObjects` and at the `?library=` load; `glossReadyRoom` in `fit()` |
| `public/js/i18n-gloss.js` | block "Second sheet (#306): C1 and C2": `gloss.tag.lib`, `gloss.ready.*`, `gloss.off.*`, `gloss.front.*` (plural forms `.one` / `.two` / `.few` / `.many`, chosen by `plural()`) |
| `public/css/styles.css` (end) | `.tpl-gloss-tag`, `.gloss-ready` |
| `src/app.js` | `libraryHasGloss` and `gloss: true` on the library card (`// ed:`) |

### How it is tested

`test/library-gloss-306.test.js` (the list card's `gloss: true`: only for designs with gloss, a flag in a group too, never with the switch off, a damaged file reads as no gloss) and `test/e2e/gloss-ready-off.e2e.js` (Arabic phone 360, English computer 1366 and Arabic computer 1366, where the docked panel is on the right; ready designs made the way Management makes them: share, then the admin's library): the tag (under the name, not over the picture, colours and size, only the glossy design, none when the switch is off), the banner's exact words and price (read from the served prices), 44 px stacked buttons, nothing covered, keyboard, the total without gloss until «شغّلها», «شغّلها» equals the chip (options, price, toast), «لأ» keeps the flags and gloss later brings them back, not asked twice; the off dialog for 5, 1 and no glossed parts, keep / Escape / backdrop, the price drop, the toast and undo; both → front with its words and new price, 44 px stacked buttons at 360, the back's gloss hidden then back. Each check was run against the old code and fails there.

## Re-check fixes (5 Dec 2026)

The UI/UX account re-checked the first build file against the approved pictures (report "Re-check A"). Everything matched except these notes; the fixes
restore what the owner already approved, no new design. Guarded by `test/e2e/gloss-recheck.e2e.js` (every check but note 6 fails on the code before
the fixes; note 6 only confirms what was already right).

| Note | Fix | Code | Test |
|---|---|---|---|
| 1 | The "please check" dialog (`#check-ask`): both buttons 44 px or more and the same height (it was 40 / 40 in Arabic and 54 / 37 in English, where one wrapped). The row stretches its buttons, so when one wraps both grow; no new colours. Handoff "Accessibility". | `public/css/styles.css` (end block, `#check-ask .row`) | `note 1` |
| 2 | The check sheet on a phone with gloss on is meter, list, legend (point 9, QA 21, g04b). The `gloss-order` rules existed, but `body.sheet-check #sec-check { display: block }` was more specific and kept the sheet a block. Without gloss the sheet is unchanged (legend, list). A computer has no check sheet (the panel shows the meter at its top, as before). | `public/css/styles.css` (end block, `body.sheet-check #sec-check.gloss-order`) | `note 2` |
| 3 | The selection's floating bar never covers the meter on a phone: the room the bar may use ends at the meter's top, so "below the element" no longer fits and the bar goes above it, as it already did at the stage's foot. The meter's rect is read live (only while it sits on the stage). | `public/js/editor.js` `positionFloatBar` | `note 3` |
| 4 | Realistic: the shine band is centred on the glossed shapes, not at a fixed 58 % of the width (it could fall on empty paper and leave a name with only its rim; point 11). `bandCentres(mask, box)` gives one `{x, y}` per cluster of glossed shapes (columns closer than 15 % of the width are one cluster, at most four), the band keeps its 30 degrees, width and strength and is clipped to the shapes, on a dark card too. `SHINE.bandAt` stays the fallback for an empty mask. 3D (its band moves) and the proof are unchanged. | `public/js/gloss-draw.js` `bandCentres`, `shine` (a list is accepted as `centre`); `public/js/preview.js` `glossDesign` | `note 4` (two tests) |
| 5 | The lamination toast «خلّينا السلوفان مط…» goes when the Product sheet closes. `toast()` in `common.js` takes no time (an action keeps it 6 s, up to 10 s for a long text), so the toast is marked `data-gloss-changed` and `setSheet` removes it. On a computer, with no sheet, it stays its 6 s. | `public/js/editor.js` `glossChoose`, `setSheet` | `note 5` |
| 6 | Confirmed, nothing changed: the greyed swatches (34 x 34) are hit on all four sides 5 px inside a 44 x 44 box round them (the existing `::before` inset, `styles.css` ~2113). The earlier "only at the centre" came from the swatches being under the canvas until the sheet is scrolled to them. | none | `note 6` |
| 7 | The proof's «اللمعة فوق التصميم» tint on a black card is the lilac set `LOOK.dark` (#b07cf0); on white it stays #6b2fb3, and «اللمعة بس» stays solid violet on white on both. The dark test is the editor's and the preview's: luminance of the paper's colour (`proof.color.hex`) under 0.45; the group carries `data-gp-dark`. | `public/js/gloss-proof.js` `darkCard`, `groupHtml`, `drawView`; the comment on `LOOK.dark` in `public/js/gloss-draw.js` | `note 7` |

## Not built

**Approved, next (the second build file, #306 comment "Approved design for #306, second sheet…", owner's yes 5 Dec):**
the editor's parts E1 to E10: the black swatch and its price (E1), the locked black background (E2), the dark-ink
warning on cards (E3), the gloss marks on black (E4), the 3D preview on black (E5), "Who places the gloss?" (E6), the
one-picture box (E7), the team's shop-edit session (E8). (E9 and E10, C1 and C2, are built: see their section above.) Built after this feature's first `[MERGE]`; the main chat waits for that `[MERGE]` before
its own parts (M1 to M6).

**Each needs its picture first:** everything else under "Not drawn yet" in the first build file (gloss-only text; the
thin-line, shadow and "gloss over a photo" checks; holes, tassels, staples, spines; folders; soft-touch; the other 17
products); the view-only share link shows the design as printed, without the tint, until it has its own picture
(answered on #306).

## Where the code is

| File | What it holds |
|---|---|
| `public/js/gloss-rules.js` | Every number (`SETTINGS`), the per-product data (`PRODUCTS`), and the pure rules shared by the editor and the server: `config`, `sidesFor`, `edgeMm`, `foldEdge`, `zones`, `textPt`, `coverageLevel`, `checkElements`, `group` |
| `public/js/editor.js` (section "Raised gloss (#306)") | The option row, the lamination and paper greying, the switch, the Gloss layer, the tap and tick row, the tint and its render override, the layers tags (B1); the meter, the zones and labels, the checks, the stops and warnings on "Add to cart", the mask file, reopening (B2); the preview's gloss data `glossPreviewData` (D2). Hooks on `window.__editor`: `glossCfg`, `glossSidesNow`, `glossKindOf`, `glossObjects`, `setGlossLayer`, `toggleGloss`, `glossCoverage`, `glossZones`, `glossIssues`, `exportGlossMask`, `renderGlossMeter`, `glossMarkPoint`, `sideDef` |
| `public/js/i18n-gloss.js` | Every gloss word (Arabic and English): the editor's, loaded by `public/editor.html` after `i18n-more-products.js`, and the preview's and proof's (`gloss.pv.*`, `gloss.view.*`, `gloss.proof.*`), also loaded by `public/proof.html` and `public/cart.html`; the accepted warnings' words (`pf.gloss*`), also loaded by `public/admin.html` |
| `src/preflight.js` | Keeps the gloss warnings the editor sends with a design (`CLIENT_IDS`: `glossText`, `glossGap`, `glossBig`, `glossCover`) |
| `public/js/gloss-draw.js` | The gloss drawing, in one place (`window.POD_GLOSS_DRAW`, stage D2): `LOOK` (the editor's tint numbers) and `SHINE` (the shine's), the canvas helpers moved out of `gloss-proof.js` (`scratch`, `trimmed`, `filled`, `grown`, `shape`, `tint`), and the preview's (`boxOf`, `part`, `copy`, `inked`, `overView`, `onlyView`, `shine`). Used by `gloss-proof.js`, `preview.js` and `preview3d.js`; loaded by `editor.html`, `proof.html`, `cart.html` |
| `public/js/preview.js` (section "Raised gloss (#306 stage D2)") | The «اللمعة» tab and its views (`glossy`, `glossHas`, `glossBox`, `shownK`, `glossDesign`, `glossViewFor`), the shine in Realistic (`realisticFor(side, plain)`), the 3D data (`cardShown3d`), the hint, the download |
| `public/js/preview3d.js` (section "Raised gloss (#306 stage D2)") | The 3D shine: `glossParts` (rim and shadow baked into a face), `glossOverlay` (the moving band), used by `buildBlock` (front and back) and `buildFoldCard` (the cover); `mount` sets each band's opening view; `dispose` frees shader textures |
| `public/js/gloss-proof.js` | The proof (stage D1): `window.PODGlossProof` with `bareSides` (the sides with gloss and no print), `groupHtml` (a side's group, three canvases), `nameHtml` (the side's name above it), `summaryRows` (the two rows), `paint` (draws every group under a root; also kept up by a MutationObserver and a ResizeObserver), `needsSecondTick` and `tickHtml` (the /proof page's second box). Called by `proof-ui.js` and `proof-page.js`. Draws with `gloss-draw.js` |
| `public/js/proof-ui.js`, `public/js/proof-page.js`, `public/css/proof.css` (end block), `public/proof.html`, `public/cart.html` | Calls into `gloss-proof.js`: the rows, the name and the group in each side, the second tick and the approve check, the layout, the scripts (`gloss-draw.js` before `gloss-proof.js`) (`// ed:` wiring) |
| `public/editor.html`, `public/css/styles.css` (block `/* Raised gloss (#306) */`) | The note lines (`#gloss-note`, `#gloss-inside-note`, `#gloss-paper-why`), the meter's node (`#gloss-meter`), the scripts, the look (B2: the meter, the legend swatches, the check list lines); the preview's «اللمعة» tab button, the view strip `#pv-gviews` and the phone header (D2) |
| `src/gloss.js` | The switch (`enabled`), the shop's copy (`forShop`), the refusals (`problem`), the sides a choice covers (`glossSides`), the stored layer (`sideRecord`, `sideIdOf`, `isGlossId`, `isGlossSide`, `withoutGlossSides`), the printer's job-text line (`jobText`, which names a side with no print), the masks a send carries (`sendSides`), the proof's view (`proofSides`, `proofSide`, `proofSummary`, `bareSides`) |
| `src/products.js` | The option and its sample prices; `raisedGloss: true`; lamination not added while gloss is on (`// ed:` wiring) |
| `src/app.js` | The switch in `createApp`; the product list; the design, complete and share routes; the mask downloads (`makeFile`); the masks in every send (`sendFiles`); the side counts (`// ed:` wiring) |
| `src/printfiles.js` | The printer's mask page (`glossMaskPdf`), the coverage (`glossCoverage`), their shared pixel rule (`glossBits`) |
| `src/dispatch.js` | Calls `gloss.jobText` for the printer's gloss line; "Print areas" without the masks (`// ed:` wiring) |
| `src/accounting.js`, `src/notify.js` | Printed-side count and the order e-mails' sides without the masks (`// ed:` wiring) |
| `public/js/admin.js`, `public/js/i18n.js` | The dashboard's mask buttons, no mask tick in the send panel (`sendFormatsAll`), the return-check lines (`glossCheckLines`), the name of a side with gloss and no print in an item's check lines (`rvChecks`) (`// ed:` wiring) |

## How it is tested

| Test file | What it guards |
|---|---|
| `test/gloss-rules.test.js` | Every rule and number of `gloss-rules.js` (16 tests) |
| `test/gloss-server.test.js` | Switched off: nothing served, everything refused; on: the stored layers (and `folds`), the prices, the refusals, a mask of the wrong shape, the order e-mails' sides, the accepted gloss warnings kept with their words (6 tests) |
| `test/gloss-printer.test.js` | The mask PDF (size, boxes, one K100 stencil, nothing in the bleed, Ghostscript: black ink only and not flipped), the coverage, the page order, the downloads and their names, the job text (Arabic and English, with and without a fold), every send carrying each mask PDF once (single and together, #286), the proof's data (gloss on its printed side, the summary, a side with gloss and no print in `bare` with its name and a mask that is served; nothing when off), the job text naming a side with no print, no dashboard picture for a mask, the counts, the return-check lines and the send panel's ticks (14 tests) |
| `test/e2e/gloss-editor.e2e.js` | In the browser (Arabic phone 360, English computer 1366): switched off nothing shows and nothing is saved; turning on (matte, toast and Undo, price, greyed choices); the «لمعة» half only where gloss goes (the folded Inside says why); the Gloss layer (tap, photo refused, print locked, gloss-only shape, Undo); the cart (flags saved, accepted by the server) (7 tests) |
| `test/e2e/gloss-checks.e2e.js` | In the browser: the meter and its union count, the zones and the text size in points, the stop on "Add to cart" and the mask's pixels (black or clear only, nothing in the bleed, the bleed box, about 600 ppi), switched off, the folded cover, the empty chip, the mark's place; warnings only (Arabic phone and English computer: the sheet names each side, «ارجع أصلّح» keeps the design, «أضف للسلة برضه» sends the checks with numbers, the stored design, the cart's proof and the dashboard show them in words); the count when zoomed in (a shape off screen still counts, its stop still blocks); a saved design reopens (option, flags, meter, no gloss side, the same layers and masks sent again); an old design without gloss reopens with the switch on as before (13 tests) |
| `test/e2e/gloss-dashboard.e2e.js` | In the browser (Arabic computer 1366, English phone 360): a gloss order made in the editor (a glossed name on the front, a back with only a gloss border); the job panel lists the print side's files as before and, per mask, exactly «ماسك اللمعة PDF» (recommended) then PNG; each mask PDF downloads (`…_GLOSS.pdf`); the specs keep sRGB for the print side and not for a mask; no errors, no sideways scroll (2 tests) |
| `test/e2e/gloss-preview.e2e.js` | In the browser (Arabic phone 360, English computer 1366): switched off and a product without gloss (no tab, the preview as before); the «اللمعة» tab (glossed sides only, three views, «اللمعة فوق التصميم» chosen, the pixels of each view, the hint, saving, 44 px rows, no sideways scroll); front only; gloss on with nothing glossed; Realistic (no violet, differs from the same design without gloss only in and round the glossed shapes, the print-colours tab plain); 3D (an overlay on glossed faces only, opens at 58 %, follows the turn and sweeps the card, nothing where the mask is empty, freed on close; the folded cover; an unglossed back gets none) (10 tests) |
| `test/e2e/gloss-proof.e2e.js` | In the browser (Arabic phone 360, English computer 1366): /proof with gloss on both sides (two groups, three canvases each, «اللمعة بس» violet only where the mask is and «التصميم» with no violet read from the pixels, the rows, two ticks, approving with one tick refused and focused, with both recorded); front only (one group, the back as today; a mask that 404s leaves an empty box and no error); no gloss (switch off, and a mug: no gloss class, one tick, approval as before); the cart (three views, one tick, ordering works); a back with gloss and no print, on /proof and in the cart (Arabic phone 360, English computer 1366: its figure after the front's with its name and size, no mock-up or print file, «التصميم» all white, «اللمعة بس» violet only on the border, «فوق التصميم» violet near it only, its check line named, still two ticks; a front-only proof unchanged) (10 tests) |
| `test/library-gloss-306.test.js` | E9's server part (`libraryHasGloss`, `// ed:`): the list marks only the ready designs with gloss (a flag in a group too), nothing with the switch off, a damaged design file reads as no gloss and the list still answers |
| `test/e2e/gloss-ready-off.e2e.js` | E9 and E10 (see "A ready design with gloss, and turning gloss off"): the tag, the banner, «شغّلها» / «لأ», the switch off; the turn-off and both-to-front dialogs, toast and undo (Arabic phone 360, English and Arabic computer 1366) |
| `test/options.test.js` | Lamination's own prices are unchanged (it now finds lamination by id) |
