# Build file for the «editor» chat, part 2 of 2: the preview, the proof, the black folder card (#340)

**For:** the «editor» chat (second account). **Part 2 of 2:** this file stands on its own; the other part is
`handoff-editor-1.md`. The main chat's file is `handoff-main-customer.md`.
**Branch:** `uiux/design-work`. **Folder:** `docs/uiux/work/2026-12-05-finishes-letterheads-folders/` (the specs
`ux-spec-customer.md`, `ds-check-customer.md`, `names.md` are there; this file is the short version).
**Pictures:** all under `img/` in that folder. Only the pictures this file names are current; do not use the others.
**Written:** 6 Dec 2026, UX designer, UI/UX account. Nothing here edits `src/` or `public/`.

## 0. Management's approval

6 Dec 2026, 02:43 Cairo time. He was shown the pictures with questions 22 to 34 (each drawn as recommended) and
question 35. His words: **"Yes and do recommended for all"**.

- **The pictures: yes.** The design is approved as drawn. At 02:46 he added: "Send it when finished and checked" (6 Dec 2026). So this file goes to you.
- **22 to 34: as recommended.** The ones this file builds: 22 the names (in the
  chips); 27 after payment (part 10); the black folder card (Management's rules of 5 Dec); 28's lamination is
  part 1 of 2. Question 29 is the main chat's; 30 to 34 are the dashboard's and the main chat's.
- **35: yes.** The DPI badge over the size label is reported as #361; the «حافة» tag is #306's switched-off code. Both are in part 1 of 2, section 1 C, fact 2.
- His standing words of 5 Dec (CLAUDE.md, "Finishes on paper"): "Spot uv, raised gloss spot uv, raised foil must
  show well in editor and in preview." The black card: "No ink on black paper. Words and text can be done in hot
  foil only."

## 1. Read this first (said plainly)

**A. His test, and what the drawing could not prove.** "Must show well in editor and in preview" is the test. The
mock's preview on white is a drawing and it is weak: on a whole A4 at phone size only the gold logo clearly shines;
the raised gloss on the name reads as a dark word with a shadow, the silver hot-foil line as a printed grey rule,
the flat-gloss band only a little. The whole-page frames are "all a whole A4 can show on a phone", said so on his
sheet. **The build must give a true shine in the real 3D scene, and a close-up per finish** (part 9), and it is
**tested on real phones before it goes live** (rulings 30 to 32; `ds-check-customer.md` section 9). Do not copy the
mock's baked streak: it proves the looks, not the shine.

**B. Built switched off until tested; replaces #306.** Every part is behind one switch, off in production, until
the tests pass and Management says so. It **replaces #306's raised-gloss plans wherever they differ** (the plan
`docs/finishes/plan.md` and CLAUDE.md say so; the flag `RAISED_GLOSS` in `src/gloss.js` is renamed for all
finishes). Switch off means: no row, no pill, no black swatch, no packs of 1,000 and more, nothing about finishes
on any page.

**C. Facts for the build** (from the reviews; row numbers are `qa-final.md`'s, ruling numbers `rulings.md`'s)**.**
1. *Today's 3D scene (rulings 25 c, 29 b).* The letterhead's model (`pad`, `buildPad` in `preview3d.js`) lies back
   and small and draws **no shine**; only `buildBlock` and the folded card do. The scene lights the design's
   picture **1.82 times brighter** (a flat grey of 110 comes out 145; the folder's scene 1.18), so foils wash out.
   The camera cannot move its target (`controls.enablePan = false`) and comes no nearer than 0.45 of the fit.
   The Realistic picture is 1,000 px wide: too soft at a close-up.
2. *Row 6, the label on the black card.* Today's label «منطقة الطباعة، ٤٤ × ٣١ سم» says "print area" on a card
   that takes no print, and is near-white on the light stage. Decided: on the black card it reads
   `printArea.make`, “Design area · 44 × 31 cm” / «منطقة التصميم، ٤٤ × ٣١ سم» (the site's own «made» twin, today
   in `i18n.js` for engraved and laser-cut pieces). Dark grey on the light stage, kept inside the canvas.
   Also the check sheet's title: if it says "print", use its `.make` twin on the black card.
3. *Row 19.* The dashboard's Review card has «عدّل التصميم في المحرر». A team member who opens a paid order's
   design gets the same mode as the customer's revise link (part 10): move or enlarge a finish to clear a check;
   **never add or remove one**. Management's rule: only the customer places a finish, in the editor.
4. *Ruling 25 c and 29 b.* The mock's `still()` is the design-system specialist's proof of what each finish must
   do (`ds-check-customer.md` 8.1 and 9, and `mock/finish-draw.js`). Use its numbers as the target, not its code.
5. *Ruling 30 d.* The biggest-case 3D picture (f19) is out of date: its light places (−0.3, 1.25) leave the sheet in
   shade. Choose the light places again when you build it.
6. *Ruling 32 c, rows 8 and 9 (samples).* Figures in the pictures are samples until the printer's quote: coverage
    warn 30% and stop 50% for every finish; the letterhead's band is 4% of the sheet; the black folder's raised
    gloss is 5% of its front; text in hot foil "best 10 pt or more"; raised gloss text stop 10 pt, warn 12 pt;
    edge 6.4 mm; fold band 6 mm. Every number is a setting per finish (`gloss-rules.js`), never typed in a screen.
    «28 px» in the pictures is the size floor, a setting too.

## 2. What to build (numbered parts)

Sizes and looks: `mock/finish.css` and `finish-draw.js` are the reference for the design-system specialist's looks;
class prefix `finish-` / `foil-`, never `fin-`. One finish mark (`.finish-mark`, 16 px) drawn by **one script**
loaded by the editor, the proof, the cart, the order page and the invoice: no page draws its own dot (a foil's mark
is a dot in its own colour). The main chat calls your script. Words: part 14.

### Part 9. The live preview: Realistic and 3D (S7)

Realistic and 3D show every finish in its look (part 1). **The preview must give a true shine** (fact 1 above).
What the real scene must do, from `ds-check-customer.md` 9:

- Light the design picture **1.0, not 1.82**. A lamp that **moves with the drag** (and one slow pass when it opens;
  none under reduced motion). Gloss drawn **from a mask as its own roughness/clearcoat layer**; foil from a metal
  map that **changes with the angle** (anisotropic): a streak that moves with the turn, not a baked band.
- The letterhead model must draw its own shine (`buildPad`), and lie to the eye, not back and small.
- Per finish: flat gloss = film with a streak, **no edge**; raised gloss = adds a hard shadow on the far side, a lit
  rim towards the light, a bevel inside from 20 px; hot foil = flat metal, a pressed-in edge on the light's side,
  no shadow; raised foil = metal with shadow or rim; holographic = rainbow that shifts with the angle; glitter =
  grains lighting one by one; white = flat opaque. On black the clear glosses show only where the light is (band
  strength never past the approved `bandAlpha` 0.7): clear, not silver.
- The sheet is **not white** in the preview (a soft cool grey under the light) so a highlight has something to be
  brighter than. Dark ink stays dark under gloss (lightening it reads as grey, not shine).

**The close-up per finish (rulings 25 d, 27 b).** Under Realistic and 3D, a row of **chips**: «الكل» and one chip
per finish in use (mark + full name), toggle buttons (`aria-pressed`) in a group named `finish.words`, wrapping on
two lines at most at 360 then `finish.more.*`. They take the legend's place; they are also the legend. «الكل» is
chosen when the preview opens and on every change of tab. A finish's chip means "show me this finish":

| View | «الكل» | A finish's chip |
|---|---|---|
| Realistic | whole piece | the picture comes close on that finish's parts, until they fill about two thirds of the width (as close as holds them all if far apart); needs a picture drawn at its own size, not scaled (today's is 1,000 px wide). Today's tap-to-zoom stays; «كبّر على التصميم» is not shown while the chips are. |
| 3D | whole piece, turning by itself | the camera moves its target onto those parts, nearer than today's limit, the piece tilted to the eye; the turn gives way to a slow rock side to side so the light crosses again and again; her own drag stops the rock until she taps a chip. Opens on the whole piece. |
| Tab «التشطيبات» (`finish.pv.tab`) | all finishes | that finish alone in the two finish views and close on its parts |

Tab «التشطيبات»: view strip «التصميم» (`gloss.view.art`), `finish.view.only`, `finish.view.over`; the chips are its
legend (no other legend); `finish.pv.note`. Print colours tab (`pv.proof`): ink only, with `finish.pv.inkOnly`.
Hints: `finish.pv.closer` while «الكل» is chosen; `finish.pv.turn.sheet` / `.folder` while a finish is; then
`pv.drag`; Realistic shows `finish.pv.to3d`. The chips never scroll sideways; the picture keeps its place on a
360 × 640 screen.

| State | What happens |
|---|---|
| Loading | Chips are there (the foot does not jump) and act once drawn. `pv.loading`. |
| 3D not supported | `pv.no3d` + `finish.pv.no3d`; the Realistic chips work. |
| Auto-rotate off or reduce motion | No turn or rock; the view comes close and stays; the hint asks her to drag. |
| Black folder | Black piece, foils carry the picture, `black.pv.note`; never brighter than real gloss on black. |
| No finishes | No chips, no tab, as today. |
| Preview failed | Today's message; the editor untouched. |

Pictures (current): `img/f18-ar-360.png` (the sheet in three lights and the close-ups, as a drawing),
`img/f18-ar-360-4-close-name.png`, `img/f18-ar-360-5-close-logo.png`, `img/f18-ar-360-6-close-band.png`,
`img/f18-ar-360-7-close-line.png` (the silver line, the weakest), `img/f42-ar-360.png`, `img/f42-ar-360-1-real.png`,
`img/f42-ar-360-5-close-logo.png`, `img/f42-ar-360-6-close-band.png` (the black folder). **Not current: f17, f19, f20,
f21**; build from these words.

### Part 10. The proof's views and after payment (S9; the revise link)

- **The proof's drawing (yours: `gloss-proof.js`):** per side, the two pictures as today, then the group of three
  views «التصميم» / `finish.view.only` / `finish.view.over` with the chips «الكل» + one per finish; on a black folder
  «ملف التنفيذ» shows the finishes alone on white, each in its legend look. The text rows and the two ticks are the
  main chat's file. Picture: `img/f47-ar-360.png`.
- **After payment (question 27):** the revise link and the team's «عدّل التصميم في المحرر» open the editor with the
  finishes the order has, no prices, no way to add a finish or colour or remove one; parts can be moved or made
  bigger to clear a check; line `finish.paid`. The server enforces this (main file).

### Part 11. The black folder card in the editor (S1, S2, S3)

The card is a real black card, folders only, from 1,000 (swatch «كارت أسود» after kraft, `paper.blackcard`, its
price as «+{price}» in its name line when chosen; sold out as today's «خلصان»). **No ink at all on it.**

| State | What she sees |
|---|---|
| Under 1,000 | Swatch greyed (dashed ring, `aria-disabled`) with «من ١٬٠٠٠» in its name line; tapping opens a `POD.ask` dialog (title `finish.minAsk.title.folders`, text `black.minWhy`, buttons `finish.minGo.folders` and «مش دلوقتي» `finish.minAsk.no`): yes changes the quantity only, with a toast and «تراجع»; the swatch is then live. |
| Chosen, empty design | Canvas black at once (no white flash); toast `black.on`; **no pill**: `black.layerNote` in its place; no colour button, no text styles, gradient or opacity; font, size, bold, italic, alignment, spacing and "more" stay; `black.noInk` at the top of the properties; pack chips under 1,000 greyed (`black.packWhy`). |
| Chosen, design has parts | Dialog `dialog.move-ask` (not `POD.ask`: it holds a choice): `black.move.title`, `black.move.noInk`, `black.move.parts.*` («٦ أجزاء هيبقوا {finish}»), `black.move.kept.*`, `black.move.photos.*` (photos hidden, not deleted), `black.move.fx`, `black.move.change`, `black.move.start` with the six named colours (gold preselected; a colour she already uses preselected instead), `black.move.price`, buttons `black.move.yes` / `black.move.no` (Escape and Back = keep). Focus on the title. |
| After the move | Every word, shape and logo that had no finish is hot foil in the starting colour; parts with a finish keep it; photos hidden (row in the layers list tagged `black.hidden`); effects off; toast `black.moved` with «تراجع» (one step restores paper and parts). |
| Words, shapes or a logo added | Hot foil in the last colour used (already priced); if none yet, the finish row opens and the part waits (stop outline, `finish.pickOne`), so no cost is added silently. |
| Finish row on black | «عادي» greyed with `black.tag` («مش على الأسود», one line; the row stays 56 px); all four finishes; hot foil has six colours; a clear finish shows `black.clearNote`. Words on black may take any of the four finishes, hot foil preselected. |
| Image tool | A logo with a transparent background is taken as one finish; a photo is refused with `black.photo`. Stickers and library art are taken as one solid shape. |
| AI tool | Not greyed; slogans land as text (hot foil). Only the tab «لوجو من اسمك» is greyed with `black.tag` until you confirm its logos come with a transparent background; then it is let in. |
| A ready design opened on black | Converted the same way, with the dialog. |
| Back to a white paper | No dialog; toast `black.off` with «تراجع»; finishes stay; hidden photos return; pill and ink tools return; a part set to «عادي» takes its earlier print colour. |
| Checks | One warning `black.check.photos.*` for hidden photos; chip reads «١ للمراجعة», and `check.ok.make` when clear, never «جاهز للطباعة». White foil put back on white warns (`finish.check.white`). |
| Server refuses (`blackMin`, `blackInk`) | Red toast with the main chat's sentence. |
| Phone set to dark | Page stays light; only the card is black. |
| Biggest case | 2,000 folders, hot foil gold + white + raised gloss, long Arabic name across the front: the move dialog fits 360 × 640 with its buttons in view (lines scroll inside). |

**Moving a design onto black (Management, 5 Dec):** every word, shape and logo becomes hot foil in one colour she
picks; photos hidden, back if she returns to another paper. The spine band on the black card is the same colour at
40% (`rgba(227,230,236,.40)`); the pocket under the folder is drawn in the card's own black, never light grey. The label
over the card: fact 2 above (`printArea.make`). Folders take finishes on the outside front and back alike at one
price, **never on the spine, nothing inside or on the pocket for now**.
Pictures (current): `img/f34-ar-360.png`, `img/f35-ar-360.png`, `img/f36-ar-360.png`, `img/f38-ar-1366.png`. No current
picture of the move dialog (f33), the photo and AI screens (f37) or back to white (f41): build from these words.

### Part 13. Wiring (main chat to review)

Your own files do the work (`preview.js`, `preview3d.js`, `preview3d-cap.js`, `gloss-proof.js`, `gloss-draw.js`, `editor.js`, `src/gloss.js`, one new finish-mark script). Shared files, in
their own commit titled "Wiring (main chat to review): finishes", each changed line marked `// ed:`:

1. `public/js/i18n.js`: the editor's keys of part 14, in their own block.
2. `src/app.js`: the routes call your finish rules module (the same numbers the editor uses) for a saved design, the
   cart quote and the print files (one file per finish and per foil colour, named with the pass's readable name:
   `src/printfiles.js`, `FORMATS` / `makeFile`); it passes the design's finishes through. The refusals' words are
   the main chat's.
3. `public/js/common.js`: the draft and the cart item carry the finishes (each part's pass id and colour) and the
   black card as a paper.
4. `src/products.js`: only the editor-side per-product settings, if the main chat's catalogue part has not put them
   there; the catalogue itself (packs, papers, prices) is the main chat's.
5. `public/css/styles.css`, `#check-chip` scope (part 1 of 2, section 1 C, fact 3).

Agree the shape of the data with the main chat on issue #340 before you write it (see open point 2).

### Part 14. The words

New and changed keys go to `public/js/i18n.js`; the English and the Arabic below are final. Numbers through
`POD.num`, money through `POD.money` («١٬٥٠٠ ج.م.» / “EGP 1,500”); counted texts in four forms (one, two, few,
many). The mock holds the same words in `mock/finish-words.js` (reference: do not copy it by hand).

**The names** (`names.md`), the foil colours and the thirteen passes:

| Key | English | Arabic |
|---|---|---|
| `finish.spotuv` | Flat gloss | لمعة مسطّحة |
| `finish.spotuv.sub` | Spot UV | سبوت يو في |
| `finish.spotuv.help` | A clear flat shine on the parts you choose. | لمعة شفافة مسطّحة على الأجزاء اللي تختارها. |
| `finish.raisedgloss` | 3D raised gloss | لمعة بارزة 3D |
| `finish.raisedgloss.sub` | Raised spot UV | سبوت يو في بارز |
| `finish.raisedgloss.help` | A clear raised shine you can feel. | لمعة شفافة بارزة بتحسّها بإيدك. |
| `finish.raisedfoil` | Raised foil | فويل بارز |
| `finish.raisedfoil.sub` | 3D foil | فويل 3D |
| `finish.raisedfoil.help` | Raised shiny metal in the colour you pick; you can feel it. | معدن لامع بارز باللون اللي تختاره، بتحسّه بإيدك. |
| `finish.hotfoil` | Hot foil | بصمة فويل |
| `finish.hotfoil.sub` | Foil stamping | هوت فويل |
| `finish.hotfoil.help` | Flat shiny metal pressed into the paper, in the colour you pick. | معدن لامع مسطّح مبصوم على الورق، باللون اللي تختاره. |
| `finish.plain` | Plain | عادي |
| `finish.plain.help` | Printed only, no finish. | طباعة بس، من غير تشطيب. |
| `finish.spotuv.short` | Flat gloss | لمعة مسطّحة |
| `finish.raisedgloss.short` | Raised gloss | لمعة بارزة |
| `finish.raisedfoil.short` | Raised foil | فويل بارز |
| `finish.hotfoil.short` | Hot foil | بصمة فويل |
| `finish.from` | From {n} | من {n} |
| `finish.from.sheets` | From {n} sheets | من {n} ورقة |
| `finish.from.folders` | From {n} folders | من {n} فولدر |
| `finish.withColour` | {finish}, {colour} | {finish} {colour} |
| `foil.colour` | Foil colour | لون الفويل |
| `foil.glitter` | Glitter | جليتر |
| `foil.gold` | Gold | ذهبي |
| `foil.holo` | Holographic | هولوجرام |
| `foil.rosegold` | Rose gold | روز جولد |
| `foil.silver` | Silver | فضي |
| `foil.white` | White | أبيض |
| `paper.blackcard` | Black card | كارت أسود |
| `pass.hotfoil-glitter` | Hot foil, glitter | بصمة فويل جليتر |
| `pass.hotfoil-gold` | Hot foil, gold | بصمة فويل ذهبي |
| `pass.hotfoil-holo` | Hot foil, holographic | بصمة فويل هولوجرام |
| `pass.hotfoil-rosegold` | Hot foil, rose gold | بصمة فويل روز جولد |
| `pass.hotfoil-silver` | Hot foil, silver | بصمة فويل فضي |
| `pass.hotfoil-white` | Hot foil, white | بصمة فويل أبيض |
| `pass.raisedfoil-glitter` | Raised foil, glitter | فويل بارز جليتر |
| `pass.raisedfoil-gold` | Raised foil, gold | فويل بارز ذهبي |
| `pass.raisedfoil-holo` | Raised foil, holographic | فويل بارز هولوجرام |
| `pass.raisedfoil-rosegold` | Raised foil, rose gold | فويل بارز روز جولد |
| `pass.raisedfoil-silver` | Raised foil, silver | فويل بارز فضي |
| `pass.raisedgloss` | 3D raised gloss | لمعة بارزة 3D |
| `pass.spotuv` | Flat gloss | لمعة مسطّحة |

**Row 6, the black card's label** (existing key, new use; added to `ux-spec-customer.md` section 8.7):

| Key | English | Arabic |
|---|---|---|
| `printArea.make` | Design area · {w} × {h} cm | منطقة التصميم، {w} × {h} سم |

**The words of the preview and the black card** (part 1 of 2 has the rest):

| Key | English | Arabic |
|---|---|---|
| `black.check.photos.few` | {n} photos are hidden: photos are not made on the black card. | {n} صور متخبّيين: الصور مش بتتعمل على الكارت الأسود. |
| `black.check.photos.many` | {n} photos are hidden: photos are not made on the black card. | {n} صورة متخبّيين: الصور مش بتتعمل على الكارت الأسود. |
| `black.check.photos.one` | 1 photo is hidden: photos are not made on the black card. | صورة واحدة متخبّية: الصور مش بتتعمل على الكارت الأسود. |
| `black.check.photos.two` | 2 photos are hidden: photos are not made on the black card. | صورتين متخبّيين: الصور مش بتتعمل على الكارت الأسود. |
| `black.clearNote` | Clear gloss has no colour. On black it shows when the folder moves in the light. | اللمعة الشفافة ملهاش لون. على الأسود بتبان لما الفولدر يتحرك في النور. |
| `black.hidden` | Hidden on the black card | متخبّي على الكارت الأسود |
| `black.layerNote` | Black card: finishes only | كارت أسود: تشطيبات بس |
| `black.minWhy` | The black card is made from {n} folders up. | الكارت الأسود بيتعمل من {n} فولدر وطالع. |
| `black.move.change` | You can change the finish and colour of each part after. | تقدر تغيّر تشطيب ولون كل جزء بعد كده. |
| `black.move.fx` | Gradients, shadows and see-through parts become one solid colour. | التدرّجات والظلال والأجزاء الشفافة هتبقى لون واحد كامل. |
| `black.move.kept.few` | {n} parts keep the finish they have. | {n} أجزاء هيفضلوا بتشطيبهم. |
| `black.move.kept.many` | {n} parts keep the finish they have. | {n} جزء هيفضلوا بتشطيبهم. |
| `black.move.kept.one` | 1 part keeps the finish it has. | جزء واحد هيفضل بتشطيبه. |
| `black.move.kept.two` | 2 parts keep the finish they have. | جزئين هيفضلوا بتشطيبهم. |
| `black.move.no` | Keep {paper} | خلّيه {paper} |
| `black.move.noInk` | There is no colour printing on the black card. Every part becomes a finish in one colour. | مفيش طباعة ألوان على الكارت الأسود. كل جزء بيبقى تشطيب بلون واحد. |
| `black.move.parts.few` | {n} parts become {finish}. | {n} أجزاء هيبقوا {finish}. |
| `black.move.parts.many` | {n} parts become {finish}. | {n} جزء هيبقوا {finish}. |
| `black.move.parts.one` | 1 part becomes {finish}. | جزء واحد هيبقى {finish}. |
| `black.move.parts.two` | 2 parts become {finish}. | جزئين هيبقوا {finish}. |
| `black.move.photos.few` | {n} photos can't go on the black card. We hide them; they come back if you return to another paper. | {n} صور مش بيتحطوا على الكارت الأسود. هنخبّيهم، وهيرجعوا لو رجعت لورق تاني. |
| `black.move.photos.many` | {n} photos can't go on the black card. We hide them; they come back if you return to another paper. | {n} صورة مش بيتحطوا على الكارت الأسود. هنخبّيهم، وهيرجعوا لو رجعت لورق تاني. |
| `black.move.photos.one` | 1 photo can't go on the black card. We hide it; it comes back if you return to another paper. | صورة واحدة مش بتتحط على الكارت الأسود. هنخبّيها، وهترجع لو رجعت لورق تاني. |
| `black.move.photos.two` | 2 photos can't go on the black card. We hide them; they come back if you return to another paper. | صورتين مش بيتحطوا على الكارت الأسود. هنخبّيهم، وهيرجعوا لو رجعت لورق تاني. |
| `black.move.price` | Black card +{paper} · {finish} +{price} | الكارت الأسود +{paper}، و{finish} +{price} |
| `black.move.start` | Start with this foil colour | ابدأ بلون الفويل ده |
| `black.move.title` | Move this design onto the black card? | تنقل التصميم ده على الكارت الأسود؟ |
| `black.move.yes` | Move it onto black | انقله على الأسود |
| `black.moved` | Moved onto the black card. | اتنقل على الكارت الأسود. |
| `black.noInk` | No colour printing on the black card. Pick a finish instead. | مفيش طباعة ألوان على الكارت الأسود. اختار تشطيب. |
| `black.off` | Back to {paper}. Your finishes stay; hidden photos are back. | رجعنا لـ {paper}. تشطيباتك زي ما هي، والصور المخبّية رجعت. |
| `black.on` | Black card. Words and shapes you add are hot foil; you can change the finish. | كارت أسود. الكلام والأشكال اللي تضيفها بصمة فويل، وتقدر تغيّر التشطيب. |
| `black.packWhy` | The black card is made from {n} folders up. Pick another paper for fewer. | الكارت الأسود بيتعمل من {n} فولدر وطالع. اختار ورق تاني لو عايز أقل. |
| `black.photo` | Photos can't go on the black card. Upload a logo with a transparent background: it becomes one finish. | الصور مش بتتحط على الكارت الأسود. ارفع لوجو بخلفية شفافة وهيبقى تشطيب واحد. |
| `black.pv.note` | On black, clear gloss shows mostly as the folder moves in the light. | على الأسود، اللمعة الشفافة بتبان أكتر لما الفولدر يتحرك في النور. |
| `black.tag` | Not on black | مش على الأسود |
| `blackInk` | There is no colour printing on the black card. Open the design and give each part a finish. | مفيش طباعة ألوان على الكارت الأسود. افتح التصميم وادّي كل جزء تشطيب. |
| `blackMin` | The black card is made from {n} folders up. | الكارت الأسود بيتعمل من {n} فولدر وطالع. |
| `finish.check.white` | {name} is white foil on {paper}: it will hardly show. | {name} فويل أبيض على {paper}: مش هيبان تقريبًا. |
| `finish.minAsk.no` | Not now | مش دلوقتي |
| `finish.minAsk.title.folders` | Make it {n} folders? | تخلّيها {n} فولدر؟ |
| `finish.minGo.folders` | Make it {n} folders for {price} | خلّيها {n} فولدر بـ {price} |
| `finish.more.few` | and {n} more | و{n} كمان |
| `finish.more.many` | and {n} more | و{n} كمان |
| `finish.more.one` | and 1 more | وواحد كمان |
| `finish.more.two` | and 2 more | واتنين كمان |
| `finish.paid` | This order is paid with these finishes. You can move or resize them, not add or remove one. | الطلب ده مدفوع بالتشطيبات دي. تقدر تحرّكها أو تكبّرها، بس مش هينفع تزوّد أو تشيل تشطيب. |
| `finish.pickOne` | Pick a finish for this part. | اختار تشطيب للجزء ده. |
| `finish.pv.closer` | Tap a finish to see it up close. | دوس على تشطيب عشان تشوفه عن قرب. |
| `finish.pv.inkOnly` | This view shows the print colours only, without the finishes. | المعاينة دي بتورّي ألوان الطباعة بس، من غير التشطيبات. |
| `finish.pv.no3d` | The Realistic view shows your finishes. | المعاينة الواقعية بتورّيك التشطيبات. |
| `finish.pv.note` | The preview is a guide, not an exact replica. Fine details, small text and how strong the shine is may look different. | المعاينة للتوضيح، مش نسخة طبق الأصل. التفاصيل الصغيرة والكلام الصغير وقوة اللمعة ممكن يبانوا مختلفين. |
| `finish.pv.tab` | Finishes | التشطيبات |
| `finish.pv.to3d` | See it move in 3D | شوفها بتتحرك في ثلاثي الأبعاد |
| `finish.pv.turn.folder` | Turn the folder to see the finishes catch the light. | لفّ الفولدر عشان تشوف التشطيبات في النور. |
| `finish.pv.turn.sheet` | Turn the sheet to see the finishes catch the light. | لفّ الورقة عشان تشوف التشطيبات في النور. |
| `finish.view.all` | All | الكل |
| `finish.view.only` | Finishes only | التشطيبات بس |
| `finish.view.over` | Finishes over the artwork | التشطيبات فوق التصميم |
| `finish.words` | Finishes | التشطيبات |

**Today's words reused, not changed:**

| Key | English | Arabic |
|---|---|---|
| `check.nothing` | Nothing to check yet | لسه مفيش حاجة تتفحص |
| `check.ok` | Ready to print | جاهز للطباعة |
| `check.ok.make` | Ready to make | جاهز للتنفيذ |
| `gloss.view.art` | Artwork | التصميم |
| `pv.3d` | 3D | ثلاثي الأبعاد |
| `pv.drag` | Drag to turn · pinch or scroll to zoom | اسحب للتدوير · كبّر بالإصبعين أو العجلة |
| `pv.loading` | Preparing preview… | بنجهّز المعاينة… |
| `pv.no3d` | 3D preview isn’t supported on this device. | المعاينة ثلاثية الأبعاد مش شغالة على الجهاز ده. |
| `pv.proof` | Print colours | ألوان الطباعة |
| `pv.realistic` | Realistic | واقعية |
| `pv.spin` | Auto-rotate | دوران تلقائي |

Reused as today: the site's «made» twins (`.make`) on a black folder, `msg.network`, `msg.requestFailed`, `POD.ask`.

## 3. Open points and known limits

1. **The real shine is not proven.** The mock is a drawing in Chromium with software GL. Nobody has seen a real 3D
   scene with these looks; silver hot foil on white and gloss on thin words are the weak cases. Test on real
   phones, 360 px wide, an Android and an iPhone, before it goes live: that is his own test.
2. **Data shape** (part 1 of 2, open point 1): settle it with the main chat on #340 before you code.
3. **Numbers are samples** (fact 6) until the printer's quote; so are the pack prices; no days are added.
4. **Not checked in the design:** a phone set to dark; widths 390 and 412; cream and kraft with the new look; English
   twins other than the folder's; focus order and accessible names (the mock was not opened as a page); library
   documentation (Context7 was not reachable: read three.js's and Fabric.js 5.3.0's for the versions in the repo).
5. **No current picture of:** the Realistic and «التشطيبات» tab on white (f17, f20), the biggest case in 3D (f19), the
   preview's loading and "not supported" states (f21), the move dialog (f33), the photo and AI screens (f37), back to
   white (f41), the black folder's proof (f48). Build from the words above.
6. Whether the black card's logos from the AI tab come with a transparent background is yours to confirm; until then
   that tab stays greyed.
7. Nothing here changes `CLAUDE.md`: prepayment only; nothing printed in house (every finish is done at a
   «المطبعة / الورشة»; «بينتج مخصوص ليك»); the black card is a blank («خامة سادة»); foil is the printer's, not ours.
