Approved design for #306: 3D raised gloss («لمعة بارزة 3D») in the editor, business cards and folded cards (owner's yes, 5 Dec)

**Addressed to the «editor» chat (second Claude account), not the main chat.** Management's rule of 5 Dec 2026 (about 05:50 Cairo), his words: "anything about the editor (new features and bugs in public/js/editor.js, public/editor.html and the editor's own files) is now coded by a new chat called «editor» on the second Claude account… for an editor feature, address the build file to the «editor» chat, not the main chat. The «editor» chat builds and tests it and sends a [MERGE]; the main chat then merges, tests everything together and deploys. This applies to #306 (raised gloss) now". So: the «editor» chat builds from this file and answers its questions; where a sentence below still says "the main chat" inside a quote of the sheet he read or the research's own title, it is kept as written. Parts outside the editor's own files (the switch read by the server, the printer's mask file, the job sheet, the return check) follow the main chat's note on this issue: they come as the «editor» chat's `// ed:` wiring, merged by the main chat. Nothing else in this file changed.

**Approved by the owner:** "Yes for all except , G3. I would add matte black card from launch, time is the same like all products on our website" (Management, 5 Dec 2026, about 05:15 Cairo), in answer to the sheet of cards G1 to G8 (`docs/uiux/work/2026-12-05-raised-gloss/sheets/`, 16 pages), each with our recommendation. Asked back the same hour what "time is the same" meant, he answered **"B"** (about 05:25 Cairo): raised gloss adds **no extra days** for the customer. The sheet's header told him: "A yes approves the design only." G7 was "For each yes, shall I send it to the main chat as soon as its build file is written and checked?": yes, so this file is sent once checked. His yes means exactly the cards below as he read them, and their pictures.

| Card | Management's decision | What it means for this file |
|---|---|---|
| G1 | Yes: this is the design to build | Build it, as described below |
| G2 | Yes: both sides of a business card from day one | Business cards: «من غير لمعة» · «الأمام» · «الوجهين» |
| G3 | **A matte black card from launch** (against our "not at launch") | **Not in this file.** Its picture (the marks on black, and which of the two ways to make it) comes to him first. Build so a dark paper can be added (see "Ready for a dark paper") |
| G4 | Yes: "let our team place the gloss", for designs uploaded as one picture, staff time counted in the price | **Not in this file.** Its picture comes to him first |
| G5 | Yes: soft-touch lamination later, after the printer's test | Not now. Keep "which laminations go with gloss" as data |
| G6 | Yes: «لمعة بارزة 3D» with «سبوت يو في بارز» under it | Keys `gloss.name`, `gloss.nameSub` |
| G7 | Yes: each approved design goes to the main chat once its build file is checked | This file (an editor feature, so by his later rule of 5 Dec it is for the «editor» chat) |
| G8 | Yes: the list of differences goes to the Research chat on #306 | Done (comment 7430985479 on #306); see "Request and research differ" |
| "B" | Gloss adds no extra days | The days part of the line under the option is not shown; see "Changed after the pictures: no extra days" |

**Task:** 2026-12-05-raised-gloss · branch `uiux/design-work` · folder `docs/uiux/work/2026-12-05-raised-gloss/`. Order of authority: this file > `cards.md` (G1 to G6, quoted below) > `rulings.md` > `ds-check.md` addendum > `ds-consistency.md` > `qa-verdict.md` > `ux-spec.md` (with its two "Changes of 5 Dec" blocks) > `notes-A.md`, `notes-B.md` > the drawing CSS `mock/gloss-A.css`, `mock/gloss-B.css`. Where they differ, this file carries the final version. The request is #306 (from the Research chat); the build request is #307.

## The cards as he read them

Cards G1 to G6, copied from `cards.md` (G7 and G8 are above). The sheet also said the prices are samples, no printer in Egypt is confirmed yet, violet only marks the gloss on screen (the real gloss is clear), the 3D shine is a drawing, and listed our readings, the differences, and what is "Not drawn yet" (all repeated in this file).

> ## The design (G1)
>
> ### G1. Is this the design to build?
>
> - **Today:** the editor has no gloss at all. A business card has paper, lamination («بدون سلوفان», «سلوفان مط +٦٠
>   ج.م.», «سلوفان لامع +٦٠ ج.م.») and a total of ٢٠٠ ج.م. for 100 cards designed on both sides.
> - **After:** what a customer meets, in order, on a business card:
>   1. **Turning it on.** In the product's choices, a new row «لمعة بارزة 3D» with «سبوت يو في بارز» under it:
>      «من غير لمعة» · «الأمام +١٨٠ ج.م.» · «الوجهين +٢٣٠ ج.م.», and one line saying what it is («لمعة شفافة بارزة
>      بتحسّها بإيدك، على الأجزاء اللي تختارها بس: اسم أو لوجو أو إطار.»).
>   2. **What it changes.** She taps «الوجهين». The price at the bottom becomes ٤٣٠ ج.م. at once, and a line says
>      «بينتج مخصوص ليك، واللمعة البارزة بتزوّد حوالي ٣ أيام شغل.» Matte lamination is chosen for her and is included
>      in the price. The choices that do not work with gloss turn grey: no lamination and glossy lamination say «مش مع اللمعة», and under the papers one line names glossy white and kraft and says why: the shine shows best, and sticks best, on a matte surface. A short message «خلّينا السلوفان مط عشان اللمعة.» has «تراجع» to undo it all.
>   3. **Nothing glossed yet.** She closes the choices. A switch «طباعة | لمعة» now sits on the design, with the line
>      «اللمعة شغالة على الوش الأمامي. دوس لمعة عشان تختار إيه اللي يلمع.» She taps «لمعة»: her print fades, the edge
>      where gloss is not allowed is marked «حافة», a bar shows ٠٪, and the hint says «لسه مفيش حاجة بتلمع. دوس على أي
>      كلمة أو لوجو.»
>   4. **Choosing what shines.** She taps her name and her logo: each gets a violet mark and a tick «اللمعة على ده». She
>      can also draw a border that only shines, with no ink under it. If she changes or moves the name, its gloss moves
>      with it. The bar shows how much of the side shines: «اللمعة على ٢١٪ من الوش الأمامي» with «تمام».
>   5. **A photo cannot shine.** She taps her photo: the tick is off and cannot be turned on, with the line «الصور مش
>      بتاخد لمعة بارزة. استخدم لوجو بخلفية شفافة أو شكل.» A logo with a transparent background can: its whole solid
>      shape shines.
>   6. **A warning.** Too much gloss (over 30%) turns the bar amber («لمعة كتير: الكروت ممكن تلزق في بعض. قلّلها.»);
>      small gloss text or two gloss parts too close are listed too. On «أضف إلى السلة» she gets today's "please check"
>      message and can go back to fix it or add it anyway.
>   7. **A stop.** Over 50%, gloss inside the edge, gloss text too small to make: the bar turns red, the parts get red
>      outlines, and «أضف إلى السلة» does not go through. A red message names the side («في ٣ حاجات في اللمعة على الوش
>      الأمامي لازم يتصلّحوا قبل ما تضيف للسلة.») and the first part to fix is picked for her.
>   8. **A folded card.** On the cover, a 6 mm band next to the fold is marked «طيّة» and kept clear of gloss, and it
>      moves to the other edge if she changes which way the card opens. The inside cannot take gloss, and its tab says
>      why («الوش ده مش بياخد لمعة: ده الوش اللي من جوه.»). Example price: 25 folded cards EGP 480, cover gloss
>      +EGP 90, total EGP 570.
>   9. **On a computer.** The same steps with the choices, the switch and the bar in the side panel next to the design.
>   10. **Preview and proof.** In the preview she turns the card and sees the shine on the glossed parts only. The
>       proof she approves before paying shows each side three ways (the design, the gloss alone, the gloss over the
>       design), the line «المعاينة للتوضيح، مش نسخة طبق الأصل…», and a second tick «شفت التصميم واللمعة في المعاينة
>       ووافقت على مكان اللمعة.» before «موافق، اطبعوه». Payment stays in advance, as on every order.
> - **Your yes also covers:** the gloss is made at a printer; we check it, pack it and ship it, as with every product.
>   The editor makes the page the printer needs for the gloss by itself, so nobody draws it by hand. Every limit (text
>   size, line width, distance from the edge and the fold, 30% and 50%) is kept in one place, so the printer's test can
>   change a number without changing the design. Undo works for every gloss step. The design works with either answer
>   to G2 to G6.
> - **Not covered:** the other 17 products that can take gloss (they come later, a few at a time, each with its own picture), and everything listed under "Not drawn yet" below.
> - **Changes something you approved?** It adds to the editor; nothing is removed. The switch «طباعة | لمعة» works like
>   the Print / Embroidery switch the editor already has; embroidery does not change. One thing is new: a choice (gloss)
>   changes and greys out other choices (paper, lamination). The proof page gains a second tick, on gloss items only.
> - **We recommend:** yes. It reuses what customers already know (the switch, the checks, the proof), and it stops a
>   bad gloss design before payment, not at the printer.
> - **Effort:** large.
> - **Pictures:** `g00-today-ar-360.webp` BEFORE: the choices today, no gloss · `g01-option-off-ar-360.webp` AFTER: the
>   new gloss row, off · `g02-option-on-ar-360.webp` AFTER: both sides on, price and days, greyed choices, undo ·
>   `g02c-1-print-ar-360.webp` AFTER: gloss on, the switch and its hint · `g02c-2-gloss-empty-ar-360.webp` AFTER: the gloss side, nothing glossed yet · `g03-gloss-layer-ar-360.webp` AFTER: name, logo and
>   border shine, bar at 21% · `g06a-photo-ar-360.webp` AFTER: a photo cannot shine · `g05-warn-ar-360.webp` AFTER: a
>   warning, then "please check" · `g04-stop-ar-360.webp` AFTER: a stop, cannot add to cart · `g09-folded-cover-ar-360.webp`
>   AFTER: folded card, the fold band · `g07-desktop-ar-1366.webp` AFTER: on a computer · `g11b-preview-3d-ar-360.webp`
>   AFTER: the shine in the preview · `g12-proof-ar-1366.webp` AFTER: the proof, three views and two ticks.
> - **Also drawn (not on this card):** `g02b` the greyed papers · `g04b` the list of what must be fixed · `g05b` the card
>   behind the warning · `g06b` a logo that can shine · `g08` the back on a computer · `g09b` the fold check · `g07b` the check list on a computer · `g09c` the inside of a folded card · `g10` and `g10b` the folded card on a computer, greyed papers · `g11a` the three views in
>   the preview. Each in Arabic and English.
>
> ## Five choices the design works with either way (G2 to G6)
>
> ### G2. Should a business card take gloss on both sides from day one, or on the front only first?
>
> - **Today:** not decided. The pictures in G1 show both sides.
> - **After:** if yes, the choices are «من غير لمعة» · «الأمام» · «الوجهين», and each side has its own switch and bar
>   (sample: front +EGP 180, both sides +EGP 230 on 100 cards). If front only, the choices are «من غير لمعة» · «الأمام»;
>   the back has no Gloss side in its switch and one line says the gloss is on the front only. Nothing else changes.
> - **Changes something you approved?** No.
> - **We recommend:** both sides. The build is the same switch on each side, so the extra work is small, and a second
>   side costs the customer more. The research picks neither; it notes that two big online printers (Vistaprint and GotPrint) sell gloss on the front only, and suggests the second side cost about 30% more than the first.
> - **Effort:** small on top of G1.
> - **Pictures:** none of its own; G1's pictures show both sides.
>
> ### G3. Should we add a black card (matte black), where the gloss shows best?
>
> - **Today:** not drawn. Business cards come in matte white, glossy white and kraft.
> - **After:** if yes, one more paper «أسود مط», and the marks on the design are drawn light so they show on black; it
>   comes back to you as its own picture. There are two ways to make it: black printed on white card (any design, but
>   the cut edges show white), or a card black all through (black edges, but colours barely show on it, so it suits
>   gloss-only designs; it is a new blank, from us or from the printer). If no, nothing changes.
> - **Changes something you approved?** No.
> - **We recommend:** not at launch. Ask the chosen printer to test gloss on black first (one designer warns it can go
>   wrong), then a picture. The research says the same: test it before selling it.
> - **Effort:** medium (a new paper, the printer's test, maybe a new blank).
> - **Pictures:** none; not drawn.
>
> ### G4. Should customers be able to choose "Let our team place the gloss"?
>
> - **Today:** not drawn. A customer who uploads a finished design as one picture cannot tap its parts; she can only draw
>   shapes that shine.
> - **After:** if yes, a second choice under the gloss row, «سيب فريقنا يحط اللمعة», with a box to write what should
>   shine («مثلًا: الاسم واللوجو بس، من غير الإطار.»). Our team places the gloss in the editor and sends her a proof to
>   approve before the order goes to the printer. The cost is staff time on every such order: reading the note, placing
>   the gloss, sending the proof, and sometimes a second round. Our rough guess: 10 to 20 minutes of one person per
>   order, and up to a day more while the customer approves. If no, she draws the shapes herself or does without.
> - **Changes something you approved?** No.
> - **We recommend:** yes, for designs uploaded as one picture only, with the staff time counted in the price. The
>   research recommends it too: every big online printer keeps a person to help.
> - **Effort:** small to build; the real cost is the staff time.
> - **Pictures:** none yet; drawn on the second sheet if you say yes.
>
> ### G5. Should soft-touch lamination (velvet feel) come later as a premium choice with gloss?
>
> - **Today:** only matte lamination goes with gloss.
> - **After:** if yes, once the printer's test passes, lamination gets one more choice that works with gloss, and gloss
>   sets "matte or soft-touch". It comes back to you as a picture. If no, matte only.
> - **Changes something you approved?** No.
> - **We recommend:** yes, but later, after the printer's test. The research says the same: gloss on soft-touch needs
>   care, and one Egyptian printer lists soft-touch.
> - **Effort:** small, later.
> - **Pictures:** none; not drawn.
>
> ### G6. Is «لمعة بارزة 3D», with «سبوت يو في بارز» under it, the right name?
>
> - **Today:** a working name, from the research. «سبوت يو في بارز» is what printers in Saudi Arabia call it. In English
>   it reads "3D raised gloss", with "Raised spot UV" under it.
> - **After:** if yes, the name stays as in the pictures. If you prefer another name, tell us; only the name changes,
>   nothing else.
> - **Changes something you approved?** No.
> - **We recommend:** yes. «لمعة» is the word customers use; «سبوت يو في» helps those who know the trade word.
> - **Effort:** tiny.
> - **Pictures:** `g01-option-off-ar-360.webp`: the name on the row.

"Your yes also covers" in G1 is approved **as written, and no further**. Everything under "Not covered" and the sheet's "Not drawn yet" comes back to him as a picture first and is **not** built from this file. G1 step 2's days line is replaced by his "B" (next section).

## Changed after the pictures: no extra days

Management's decision ("B", 5 Dec, about 05:25 Cairo): raised gloss adds no extra days for the customer. A product with gloss shows the **same delivery time** as the same product without it. The printer has to make it inside the product's normal time; arranging that is the Research chat's work (his line for them is on #306), not the editor's.

- **The line under the option** (shown when a gloss choice is on): «بينتج مخصوص ليك، واللمعة البارزة بتزوّد حوالي ٣ أيام شغل.» / "Produced for you. Raised gloss adds about 3 working days." is **not shown**. In its place: «بينتج مخصوص ليك.» / "Produced for you." (`gloss.days`, same place, same look). Nothing else is said about time.
- **Keys dropped:** `gloss.daysShort.*`. `{days}` is removed from `gloss.days` and from `gloss.ready.banner` (not built now; its picture will show it without days).
- **Settings:** no "extra days" setting. Delivery dates, the cart and checkout use the product's own time, with or without gloss.
- **Nowhere else:** the toast, the price line, the chips, the meter, the checks, the preview and the proof never mentioned days; nothing else changes. G1 step 2 (quoted above) still says "about 3 days": that is what he read before "B".
- **Pictures that still show the old line** (they are the files he saw and stay as they are; build the new line): `g02-option-on-*`, `g07-desktop-*`, `g08-desktop-back-*`, `g10-folded-desktop-*` (checked: in these four the option row is in view, Arabic and English). `g02b-option-on-paper-*` and `g10b-folded-papers-*` do not show the line (the option row is scrolled out of view).

## Built switched off

No printer in Egypt is confirmed to make raised gloss yet. **Build it switched off for customers. Management decides when it goes live.** No printer is contacted without his OK.

- **One switch**, in one place, read by the server and the editor, **off by default**. Turning it on changes nothing else.
- **Off must hide everything:** the option row (on every product, as on a product that has no gloss); the «لمعة» half of the Print | Gloss switch; the gloss tint, meter, zones and legend items; the preview's «اللمعة» tab; the proof's gloss group, gloss rows and second tick; any word about gloss on product pages, descriptions, search and the design library. The **server refuses** a gloss choice while off (today's `badOption`, «الاختيار ده مش متاح للمنتج ده.», `src/i18n.js:294`), so an old link or a hand-made request cannot order it.
- **On** in a test copy only, until Management says so.
- Before he is asked to turn it on, the parts under "Not in this file" that a live option needs (turning gloss off with parts glossed, the second tick left empty, the other checks) come to him as pictures.

## First products, and the others later

Drawn: `bizcards` (Front and Back) and `foldedcards` (Cover only; the Inside never). The other 17 products of the request come later, a few at a time, each with its own picture. The per-product settings are **data** (research build list point 1), so a product is added by data plus its approved picture, never by new code paths per product.

| Data per product | `bizcards` | `foldedcards` |
|---|---|---|
| Choices | `none` «من غير لمعة» · `front` «الأمام» · `both` «الوجهين» (G2) | `none` · `cover` «الغلاف» (the side with id `front`) |
| Sides that take gloss | `front`, `back` | `front` (Cover). `back` (Inside) never: `gloss.noSide` + `gloss.sideWhy.fold` |
| Papers greyed with gloss (`colors` ids) | `gloss` «أبيض لامع», `kraft` «كرافت» | `pearl` «لؤلؤي لامع» (our reading, ruling 2), `kraft`. `matte` and `cream` stay |
| Paper set when gloss is turned on from a greyed paper | `matte` «أبيض مطفي» | `matte` |
| Lamination | option `lamination`: gloss sets `matte`; `none` and `gloss` greyed with «مش مع اللمعة»; matte's price is included (chip shows no price) | no lamination option today: the line `gloss.included` shows; nothing to set |
| Laminations allowed with gloss | `matte` (G5: soft-touch may be added later as data) | none to choose |
| Edge band | trim to the product's safe line: 0.12 in = 3.0 mm (`src/products.js:3608`) | 0.15 in = 3.8 mm on the three edges that are not the fold (`:3622`) |
| Fold band | none | 6 mm from the fold edge (ruling 1), on the edge the `fold` option sets (`right` → right edge, `left` → left edge; `editor.js:1557-1561`) |
| Coverage counted on | each side | the cover only |
| Sample price (not a real price) | per 100 cards: Front +180, both sides +230, matte lamination included | per 25 cards: Cover +90 |
| Wave in the research | 1 | 2 |

**Prices are samples, never real prices.** Business cards, 100, both sides designed: 200 today; with gloss on both sides 200 + 230 = **430** (matte lamination, +60 today, is inside the 230, so the gloss itself is +120 / +170). Folded cards, 25: 480; with cover gloss **570**. Only these packs were drawn. Real prices per pack come from the printer's quote and Management; for tests, any numbers.

Price rules (drawn): priced per pack like lamination (`price: { 100: … }`, `src/products.js:1084`). The «الوجهين» chip shows the **total** for both sides, not the second side alone. While gloss is on, the lamination's own price is not added (included), so the total is base + gloss price. The total in the top bar or buy bar updates at once.

## Every number in one place

One settings object (research build list point 2). Values are the placeholders used in the pictures; the printer's test may change any of them without changing the design.

| Setting | Value in the pictures | Source |
|---|---|---|
| Gloss text: stop below | 10 pt | request (Arabic may be 12: open, see "Request and research differ") |
| Gloss text: warn below | 12 pt | request and research |
| Gloss line: stop below / warn below | 0.5 mm / 1 mm | request and research (checks not drawn) |
| Gap between two gloss areas: warn below | 2 mm | request and research |
| Edge band | 3 mm, or the product's safe line if larger (open) | request / research |
| Fold band | 6 mm from the fold edge | ruling 1 (ours) |
| Holes, staples, spines, write-in spaces | 3 mm | research (later products) |
| Coverage: warn above / stop above | 30% / 50% | request and research |
| Folders: stop above | 10% of the front panel | later products |
| Big solid area: warn above | 25 × 25 mm | request and research |
| Prices per pack | samples above | ruling 6 (ours; samples) |
| Same kind of check listed before "and {n} more" | 3 | UX spec §4.4 |
| Gloss mark hidden on elements narrower than | 28 px (phone) | ds-check C |

Text size = `fontSize × |scaleY|` in mm via `printWidthIn` (research, "Four details").

## What to build, point by point

Phone: 820 px or less (`MOBILE`, `editor.js:79`); computer with the docked panel: 1200 px or more. Drawn at 360 and 1366.

1. **The option row** (`g01`, `g02`). In `#prod-options`, above the lamination row: the label «لمعة بارزة 3D», under it «سبوت يو في بارز» (13 px / 400 `--ink-2`), the chips, and one line under them. Off: «من غير لمعة» chosen and the help line `gloss.help`. On: the chosen chip and `gloss.days` («بينتج مخصوص ليك.»). On a phone the gloss row's chips are three columns, name over price, 44 px high; **every other row keeps today's flow** (price on the same line), and the lamination row looks the same before and after gloss is on (ds-consistency 5). On a computer the gloss row is plain `.chips`, price inline.
2. **Turning it on** (`g02`, `g02b`, `g08`, `g10`, `g10b`). At once: price on the chip and in the total; matte lamination chosen with no price on its chip, then `gloss.why` and `gloss.included` under the lamination group; «بدون سلوفان» and «سلوفان لامع» greyed with the tag «مش مع اللمعة» and **no price**; the greyed papers get the dashed ring and `gloss.whyPaper` under the paper group, naming them as the page does («أبيض لامع وكرافت…», «لؤلؤي لامع وكرافت…»). If paper or lamination had to change, the toast `gloss.changed` («خلّينا السلوفان مط عشان اللمعة.») with «تراجع»: undo restores the option, the paper and the lamination together. Tapping a greyed chip or swatch changes nothing and shows the why-line as a toast (as sold-out does, `editor.js:4828`). On a phone, while the product sheet is open, the toast sits just above the sheet (designer A's choice; it would cover the greyed chips above the buy bar).
3. **The Print | Gloss switch** (`g02c-1`, `g03`, `g07`). On each side that has gloss, the existing switch gets the halves «طباعة» · «لمعة»: the pill `#method-pill` on a phone (`editor.js:4751-4764`; no price on the half), chips in `#method-field` on a computer. Right after the sheet closes, under the pill: `gloss.printNote` («اللمعة شغالة على الوش الأمامي. دوس لمعة عشان تختار إيه اللي يلمع.»). Pressing a half moves and deletes nothing; Undo works per layer, as embroidery (`editor.js:4787-4806`). Changing the side tab keeps the layer type (Gloss stays Gloss, `g08`). A side without gloss (the Back when only Front is chosen; the folded Inside) shows no «لمعة» half; on the folded Inside, `gloss.noSide` with «ده الوش اللي من جوه» under the tabs (`g09c`).
4. **The Gloss layer** (`g02c-2`, `g03`). The print is drawn as a ghost at **50%** opacity, glossed or not (today's ghost is full strength, `editor.js:1640`: this fade is for gloss only; embroidery keeps today's). Nothing glossed yet: meter text with 0% and an empty bar, **no tag**; `gloss.empty` and `gloss.follows`; the check chip «لسه مفيش حاجة تتفحص» (`check.nothing`). On a computer, with something glossed (g07, g08, g10), the panel shows `gloss.layerNote` then `gloss.follows` under its switch.
5. **Choosing what shines** (`g03`, `g06a`, `g06b`). Tapping a text, shape or logo on the Gloss layer turns gloss on or off for it. A glossed element is a **linked twin**: edit the text, move or resize the element, and the gloss follows; deleting the element removes its gloss, and Undo brings both back. The selected element gets a 44 px tick row «اللمعة على ده» in `#el-strip` under the element bar (not in `.float-bar`). A **photo**: the row disabled (50% opacity, `aria-disabled`) and `gloss.photo` under it. A **logo with a transparent background**: tick on, `gloss.logo` under it, and its whole solid shape shines. Any picture without a transparent background counts as a photo and uses `gloss.photo` (our reading; the spec's separate `gloss.notLogo` line is not drawn). Shapes added with today's Shapes tool while the Gloss layer is open are **gloss-only** (no ink): tinted, the "no ink" mark, the layer tag «شكل لمعة بس» (`g03`, `g07`).
6. **How gloss shows** (ds-check C and addendum): violet 45° hatch, 1.5 px lines every 5.5 px over `rgba(107,47,179,.16)`; a solid 1.5 px `#6b2fb3` outline hugging the glyphs or the logo's solid shape; a white halo `rgba(255,255,255,.95)` 1 px outside it; a 16 px sparkle mark (white disc, 1.5 px violet ring) at the element's top-left canvas corner. Gloss-only shapes: the same tint, and a "no ink" mark (one ring, one diagonal slash). On the Print layer with gloss on, glossed parts keep the tint, so the customer sees where the shine goes. The canvas never mirrors in Arabic.
7. **The coverage meter** (`g03`, `g04`, `g05`, `g10`). `gloss.meter` with a bar; ticks at the warn and stop values. 0%: no tag. Above 0 up to 30%: green «تمام». Above 30 up to 50%: amber «لمعة كتير» + `gloss.meter.warn`. Above 50%: red «لمعة كتير أوي» + `gloss.meter.stop`. While drawing: «—» and an empty bar. Counted per side over the trim area as the union of all gloss shapes; the folded card counts the cover only. **Phone:** at the foot of the stage (`inset-inline: 8px; bottom: 72px`), never over the canvas. **Computer:** a section of the docked panel, and the meter of the side shown must be visible **without scrolling** (QA 36; `g08` shows it below the fold).
8. **No-gloss zones** (`g02c-2`, `g09`, `g10`). Edge band (look below) from the trim to the edge value; label «حافة» that shows when the Gloss layer opens, then fades (0.2 s; none under reduced motion). Fold band (foldedcards): 6 mm from the fold edge at the canvas's true scale, **replacing** the edge band on that side: a flat fill (see "Look"), a dash-dot fold line 1.5 px `--ink-2` (`8 3 2 3`) along the fold edge, no hatch; the green safe line is clipped out of it; the label «طيّة», rotated −90°, **stays on screen** while the Gloss layer is open. Changing «بيتفتح» moves the band to the other edge; gloss now inside it turns red; nothing is moved for the customer. Legend (`#check-legend`): «لمعة», «ممنوع اللمعة هنا», and on folded cards «طيّة: ممنوع اللمعة».
9. **Checks drawn** (`g04`, `g04b`, `g05`, `g05b`, `g09b`, `g10`), in today's `checkIssues()` list (⛔ error, ⚠ warn; tapping an item selects its element): gloss text below the stop size (stop) and between stop and warn sizes (warn); gap between two gloss areas (warn, names both); gloss in the edge band (stop) and in the fold band (stop: element and band outlined red dashed, `editor.js:1048-1056`); coverage (warn / stop); big solid area (warn). More than three of one kind: three lines, then `gloss.check.more`. The check sheet on a phone shows **meter, then list, then legend** while gloss is on (QA 21; today the legend comes first, `editor.html:371-372`).
10. **Add to cart** (`g04`, `g05`). **A stop blocks.** Today only `stops` blocks (`editor.js:8240-8312`); other `error` items only reach the "please check" dialog. So every gloss stop must enter `stops`. On a stop: no dialog; the editor jumps to the first side with a stop, selects its first red element, the chip turns red, and a red toast `gloss.stop.*` names the side. **The toast counts stops only; the chip counts stops and warnings**, so they may differ (`g04`: chip ٤, toast ٣; QA 60). Warnings only: today's dialog «من فضلك راجع قبل الطلب» (`editor.js:8033-8039`) with each gloss line starting with the side's tab name («الأمام: …» / "Front: …"), then «ارجع أصلّح» / «أضف للسلة برضه» as today. The warnings go with the design in `clientChecks` (capped at 50, `editor.js:8329`).
11. **Preview** (`g11a`, `g11b`). A new tab «اللمعة» in `.pv-tabs`, only when gloss is on, with view tabs التصميم · اللمعة بس · اللمعة فوق التصميم and the side tabs (the two lower strips start-aligned like the top one), and the line `gloss.pv.note`. In 3D, Realistic and On a model: the glossed parts keep 100% of their colours and get the addendum's highlight (white band at 30° from vertical, about 8% of the card's width, soft edges, 70% at its core), **clipped to the gloss mask** so every glossed part lights at some angle while the card turns (QA 59); a 1 px light rim top-left and a 1 px soft shadow bottom-right on each glossed shape; gloss-only shapes show by rim, shadow and highlight only. **No violet in the preview.** Hint `gloss.pv.turn`. A browser that cannot draw 3D keeps today's behaviour; the three flat views still work. `g11b` is a drawing of the intended look (two bands, because logo and name sit apart), not renderer output.
12. **Proof** (`g12`): see "The proof page and the printer's file".
13. **Server.** Store each gloss layer as a side, as embroidery is stored (`{ id: 'gloss-front', name, on: 'front', widthIn, heightIn, bleedIn: 0, process: 'spot-uv' }`, research point 6). Refuse with `badOption`: the switch off; a product without gloss data; a side the product does not allow; a greyed paper; a lamination other than matte. Price from the server's own table, never from the page.
14. **What customers read.** «بينتج مخصوص ليك» (never "we print"); prepayment only (Vodafone Cash or InstaPay; no cash on delivery anywhere); made at a printer; we check, pack and ship it (no printing in house); a printer or workshop is «المطبعة / الورشة», never «مورد» / "supplier". Arabic digits through `POD.num` / `POD.money`, with ٪. Names and phone numbers inside Arabic sentences go in a left-to-right isolate. In English, element names in messages are in “…”; in Arabic in «…».

## Ready for a dark paper (G3 comes later)

Do not add a black paper chip (the first sheet's G3 called it «أسود مط», the second sheet's ruling 12 «أسود مطفي») and build nothing else for a black card. Only keep the canvas marks ready so a dark paper can be added later as data: on a dark surface (the test `editor.js:1043` already uses for the print edge), the no-gloss hatch and the trim line are `rgba(255,255,255,.8)`; the violet tint keeps its 1 px white halo, which is what carries it on black (`g03x-tint-on-black.webp`: a design check, left off his sheet, **not approved**; violet on black is only 2.7:1 without the halo). The fold band, the meter and the 3D highlight on black have no approved value yet: they come with the black card's picture.

## The proof page and the printer's file

**What the customer approves** (`g12`), on items with gloss only:
- Each glossed side shows three views: «التصميم» (no gloss signs), «اللمعة بس» (**solid** violet `#6b2fb3` shapes on white, nothing hatched, the photo absent; ruling 9, ours), «اللمعة فوق التصميم» (the editor's tint, outline hugging the glyphs, halo). Captions `.proof-cap`. Under them `gloss.pv.note`. Group title «بروفة اللمعة».
- With a gloss group the sides **stack in one column** (`.proof-sides:has(.gloss-proof) { grid-template-columns: 1fr }`; today `proof.css:30` auto-fits 300 px); the three views in one row, one column at 560 px or less; the side's name **above** its group.
- The summary gets two rows: «لمعة بارزة 3D» with the choice («الوجهين», «الأمام», «الغلاف»), and «السلوفان» with «مط (داخل في السعر)». Add no `proof.process.spot-uv` key, so the "Printing" row stays as today (`proof-ui.js:143-145` lists every process that has a key).
- Ticks: today's «راجعت البروفة دي…» (`proof.ok`), then a **second tick** `gloss.proof.ok` «شفت التصميم واللمعة في المعاينة ووافقت على مكان اللمعة.», same look, each row 44 px high. Then «موافق، اطبعوه» as today. Both ticks are needed to approve. Items without gloss: unchanged, one tick.
- The second tick left empty is not drawn (second sheet). Until then, our reading: refuse as today (`proof-page.js:194-198`), show today's `proofPage.needOk`, and move focus to the first unticked box.

**The printer's file** (the mask page) is **the research's spec, not ours**: one 100% K page per glossed side, the print page's exact size and boxes, no marks or slug, nothing in the bleed (research "The printer gets one black mask page per glossed side", and build list point 7). Nothing in this design changes it; the customer never sees it.

## Look: which CSS wins

Values are binding; class names are suggestions (one set: B's names). Existing tokens only, plus the violet pair `#6b2fb3` / `#f3e8ff`, the tag pairs below, `rgba(107,47,179,.16)` and `rgba(70,74,82,.6)`. Light only; weights 400 and 700; text 12 px or more (except today's `.proof-cap`). No `#9aa1b0`, no `#171a21`.

| Part | Value |
|---|---|
| Sub-name, help, line under the option | A's values; `.gloss-sub` 13 px / 400 `--ink-2`; `.gloss-help`, `.gloss-why` 13 px / 400 `--ink-2`, line-height 1.5, `role="status"`, no ⓘ; `.gloss-days` 13 px `--ink` |
| Gloss chips | phone: 3 columns, name over price, `min-height: 44px` (A); computer: today's `.chips` |
| Greyed chip `.chip.gloss-off` | bg `#f3f4f6`, text `--ink-2` weight 400, border 1 px dashed `--line`, `cursor: not-allowed`, `aria-disabled="true"`, **no line-through**, no price; hugs its content; tag may drop under the label |
| Tag `.gloss-tag` | 12 px / 400, line-height 1.5, padding 2 × 8, radius 999, `#eef1f6` / `#2b3140`, `white-space: nowrap`, `flex: none`, `vertical-align: middle` |
| Greyed swatch `.swatch.gloss-off` | 2 px dashed `--ink-3` ring, no opacity, no wash, `::before { content: none }` (never the sold-out stroke). If it misses 3:1, `#6b7280` |
| Tint, outline, halo, marks | point 6 above; halo = 3.5 px white stroke under the 1.5 px violet line (1 px outside) |
| Edge band hatch, zone label | −45°, 1 px `rgba(70,74,82,.6)`, 6 px; label white, 1 px `--line`, radius 999, padding 2 × 10, 12 px / 700 `--ink`, line-height 1.5; `.rot` turns it −90° |
| Fold band fill | `#e3e6ec` at **100%** with a 1 px `--line` inner edge (QA 57: the drawn 85% is 1.16:1 on the paper; at 100% it is 1.19:1, still under 3:1 on its own, so the band is told apart by the dash-dot fold line, the label and, when stopped, the red outline, never by the fill alone) |
| Meter `.gloss-meter.ok/.warn/.stop` | white, radius 12, shadow `0 2px 10px rgba(16,24,40,.12)`, padding 8 × 12, `gap: 8px`, no margins on the track; text 13 px / 700; tag 12 px / 700, `flex: none` (the text wraps, never the tag); track 10 px `#e3e6ec`, fill `--ok` / `--warn` / `--bad` from the start edge; ticks 1 × 14 px `--ink-3`; tags `#dcf3e4`/`#0f5c2e`, `#fff1c2`/`#6b4a00`, `#fde4e1`/`#9b1c12`; message 13 px, amber `#6b4a00`, red `#9b1c12`. In the panel: no shadow, 1 px `--line` border |
| Tick row «اللمعة على ده» `.gl-switch` | 44 px row, box 20 px, `accent-color: var(--ok)`, 14 px / 700; off-state 50% opacity; line under it 13 px `--ink-2`, `padding-inline-start: 30px` |
| Layer tags `.gloss-ltag` | «لمعة» on twins, «شكل لمعة بس» on gloss-only; 12 px / 700, `#f3e8ff` / `#6b2fb3`, on **its own line under the name**; the name keeps at least 10 characters before the ellipsis; row `min-height: 44px` on phones (ds-check addendum 5) |
| Legend swatches | 22 × 10, radius 2, `margin-inline-end: 8px`, `flex: none`; gloss: violet hatch with 1.5 px violet border; no-gloss: grey hatch, 1 px grey border; fold: `#e3e6ec`, 1 px grey border |
| "and {n} more" row | `.check-list li.gl-more`: `#f3f4f6`, `--ink-2` |
| Inside-page line; preview | `.gloss-inside-note` in the pill's slot (`top: 60px`), 13 px `--ink-2`, the check chip on its own row under the tabs (`g09c`); preview on a phone: title and close on row one, tabs on their own row |
| Toast | `#toast-root` `left: 8px; right: 8px; transform: none` in both languages; the toast full width |

## Accessibility the build must meet

- **44 px touch targets on a phone**, where the pictures show them and today's parts are smaller:
  - the toast's «تراجع» (`.toast-action`, `min-height: 32px` today, `styles.css:123`) → 44 × 44;
  - the "please check" dialog's two buttons (`#check-ask` `.btn`, `editor.html:495-496`; 36 and 39 px measured) → 44 (QA 34);
  - every chip in the product's option rows (gloss, lamination, «بيتفتح»; a plain `.chip` is about 37 px, `styles.css:207`) → 44;
  - the proof's tick rows (`.approve-check`, no height today) → 44;
  - layer rows → 44 (the buttons in them already are, `styles.css:1959`);
  - the new tick row, gloss chips, preview and view tabs → 44 (the phone rule `styles.css:1641` gives `.side-tab` 44 px; check it reaches the new view tabs). The pill halves and the swatches' hit area are 44 already.
- **Contrast:** reasons and help never in `--ink-3`; greyed chip text 7.2:1; tags 11:1; meter tags about 7:1; fills and the swatch ring at least 3:1; violet on white 7.8:1; the fold band per "Look".
- **Nothing by colour alone:** greyed = dashed border + the word «مش مع اللمعة» (papers: the why-line names them, the tag in `aria-label`); meter = words in the tag; gloss = hatch + outline + mark; zones = hatch or fill + label + legend; problems = dashed red outline + ⛔ / ⚠ + text.
- **Focus order:** the gloss row comes right after the row before it in the sheet, before lamination; the tick row right after the element bar; pill halves Print then Gloss; after a stop, the first red element is selected and the list's first item names it; on the proof: tick 1, tick 2, approve. The meter is not focusable (not a control). Greyed chips are reachable and say why.
- **The tint's halo on dark art:** the 1 px white halo outside the violet outline is required everywhere, so a glossed part reads on dark ink and, later, on black paper.
- Status lines (`gloss.why`, `gloss.whyPaper`, the meter message) are `role="status"`; the stop toast is read as an alert (today's error toast). Under reduced motion the zone label does not fade.

## Pictures

All on branch `uiux/design-work`, in `docs/uiux/work/2026-12-05-raised-gloss/img/`. Each is Arabic (`-ar-`) with an English twin (`-en-`), except `g03x`. ★ = on the sheet Management approved (Arabic); the others were drawn for the same design and the builder.

| File (Arabic; English twin with `-en-`) | What it shows |
|---|---|
| ★ `g00-today-ar-360.webp` | BEFORE: today's product sheet, no gloss, total ٢٠٠ |
| ★ `g01-option-off-ar-360.webp` | The gloss row, off: name, sub-name, three chips with prices, help line |
| ★ `g02-option-on-ar-360.webp` | «الوجهين» chosen: total ٤٣٠, line under the row (old days line), matte with no price, greyed laminations, toast with «تراجع» |
| `g02b-option-on-paper-ar-360.webp` | Greyed paper swatches and `gloss.whyPaper` |
| ★ `g02c-1-print-ar-360.webp` | Sheet closed: the pill and `gloss.printNote`, chip «لسه مفيش حاجة تتفحص» |
| ★ `g02c-2-gloss-empty-ar-360.webp` | Gloss layer empty: ghost 50%, «حافة», meter 0% without tag, hint lines |
| ★ `g03-gloss-layer-ar-360.webp` | Name, logo and border shine, meter ٢١٪ «تمام» (the English twin reads 19%: the name is shaped differently), tick row on the name |
| `g03x-tint-on-black.webp` | Design check only (not approved): the tint and white hatch on black |
| ★ `g04-stop-ar-360.webp` | Stop: meter red, red outlines, red toast (counts ٣), chip red (٤) |
| `g04b-stop-list-ar-360.webp` | Check sheet: meter, list (three ⛔ lines and the ⚠ big area); the legend is below the part shown |
| ★ `g05-warn-ar-360.webp` | Warning dialog with side-prefixed gloss lines |
| `g05b-warn-canvas-ar-360.webp` | The canvas behind it: amber meter, warned items |
| ★ `g06a-photo-ar-360.webp` | Photo selected: tick row disabled, `gloss.photo` |
| `g06b-logo-ar-360.webp` | Transparent logo selected: tick on, `gloss.logo` |
| ★ `g07-desktop-ar-1366.webp` | Computer, Front, Gloss layer: option row, switch chips, meter in the dock |
| `g07b-desktop-list-ar-1366.webp` | Computer: the legend and the green «كل حاجة هتتطبع واضحة وكاملة.» line (no problems listed; the list is on g04b and g09b) |
| `g08-desktop-back-ar-1366.webp` | Computer, Back tab on the Gloss layer, greyed laminations |
| ★ `g09-folded-cover-ar-360.webp` | Folded cover: fold band on the right, title in it (stop) |
| `g09b-folded-checks-ar-360.webp` | Its check sheet: meter, fold stop line, legend with «طيّة: ممنوع اللمعة» |
| `g09c-folded-inside-ar-360.webp` | The Inside: no «لمعة» half, `gloss.noSide`, chip on its own row |
| `g10-folded-desktop-ar-1366.webp` | Folded, computer: «الغلاف» chosen, greyed papers, meter amber ٣٦٪, chip ٢ |
| `g10b-folded-papers-ar-1366.webp` | Folded, computer: greyed papers and «بيتفتح» |
| `g11a-preview-views-ar-360.webp` | Preview: «اللمعة» tab, three views, guide line |
| ★ `g11b-preview-3d-ar-360.webp` | 3D: the shine on glossed parts only (a drawing of the intended look) |
| ★ `g12-proof-ar-1366.webp` | Proof: three views per side, stacked, summary rows, two ticks |

The pictures are the real editor and proof page with the new parts injected; the rest is today's site.

## What stays as today

Embroidery and its switch; the ghost for embroidery (full strength); the sold-out look; papers, laminations and prices of products and packs without gloss; the check chip's words; the "please check" dialog's title and buttons; the red outline; `clientChecks`; today's proof tick and «موافق، اطبعوه»; checkout's rule that every proof is approved first; prepayment; the product's delivery time.

## States and edge cases

| Part | State | What it shows |
|---|---|---|
| All drawn states | See points 1 to 12 | As drawn |
| Option row | Switch off, or product without gloss data | No row. Not drawn (nothing to draw) |
| Option row | On, nothing had to change | Chip chosen, prices, `gloss.days`, greyed chips and why-lines; no toast |
| Option row | On, paper or lamination changed (drawn, `g02`) | As above + toast `gloss.changed` with «تراجع» |
| Option row | Turned off, nothing glossed | Off at once; greyed chips return; paper and lamination stay matte. Not drawn |
| Option row | Turned off with parts glossed, or «الوجهين» → «الأمام» with a glossed back | Not drawn (second sheet). Until then, our reading: turn off at once, keep the gloss twins **hidden, never deleted**, no new message; Undo restores |
| Layer | Loading | Meter «—»; "Add to cart" while loading: today's `ed.designLoading` |
| Element | Photo, picture without transparency (`g06a`) | Tick row disabled + `gloss.photo` |
| Element | Logo with transparent background (`g06b`) | Tick on + `gloss.logo` |
| Zones | «بيتفتح» changed after glossing | Band moves; gloss inside it turns red. Not drawn |
| Preview | Gloss on, nothing glossed | Views without gloss + `gloss.pv.none` (spec text; not drawn: our reading until its picture) |
| Proof | Gloss item (`g12`) / item without gloss | Three views, two ticks / unchanged |
| Server | Gloss refused (switch off, bad side, greyed paper, non-matte lamination) | Today's red toast `badOption`; the editor stays as it is |
| Network, staff | Offline or failed save; staff editing | Today's `msg.requestFailed`; works the same |
| Biggest case | Long Arabic name glossed small, 1,000 cards, both sides | Not drawn (second sheet). Grouping (point 9), prices with thousands separators and Arabic digits, `clientChecks` cap 50 already hold |

## Forced choices the designers report, and notes for the build

From `notes-A.md`, `notes-B.md`, `ds-consistency.md` and `qa-verdict.md`:

- Gloss row on a phone: name over price in three columns, **phone only**; at 360 «الوجهين +٢٣٠ ج.م.» does not fit inline with two other chips.
- The tick row sits in `#el-strip` under the element bar; the real floating action bar was hidden in the pictures so it would not cover the card (it shows on the real page; keep it).
- Meter on a phone: under the card where there is room, above the stage buttons and the buy bar.
- Warned items get the red dashed outline too: that is what the editor does for every issue (`issueObjs`); kept.
- Zone label «حافة»: drawn only where nothing is selected (it covered the selection's rotate stem); on the real page it fades after a moment. «طيّة» stays.
- The DPI badge was left out of `g06a` / `g06b`; the real editor draws it: keep it clear of gloss borders.
- Fold band at true scale: 11.9 px against 7.6 px edge at 360; 16.9 against 10.7 px at 1366 (105 mm cover).
- `g10` has no gloss frame: a 5 mm frame would cross the fold band.
- `g07`'s quantity row cut at the dock's edge, and `g02`'s sheet fitted to its content, are picture-only.
- QA 62: in `g05b` English the gloss rectangle touches the logo disc (0 mm) with no gap line. Picture fault: the build must warn there.
- QA 64: B's photo sits 1.1 to 2 mm from the border, A's 2.4: use real geometry. QA 63 and 65 were sheet text only.
- QA 35 («موافق، اطبعوه» reads as if we print) and QA 58 (the chip says «الوجه ده تمام» while the line under it says «الوش ده») are changes to **today's** text: not in this file; each needs Management's OK, raised separately. Build today's strings.

## Wording

Keys checked by grep in `public/js/i18n*.js`: no `gloss.*` key exists today. Counted keys use the four Arabic forms (one, two, 3 to 10, 11 and more) like the other counted keys; English uses one / other. `{side}` in sentences comes from `gloss.side.*`; «الأمام» / «الخلف» stay on tabs and chips only. `{name}` is the element's name, in «…» in Arabic and “…” in English.

**NEW (build)**

| Key | Arabic | English |
|---|---|---|
| `gloss.name` | لمعة بارزة 3D | 3D raised gloss |
| `gloss.nameSub` | سبوت يو في بارز | Raised spot UV |
| `gloss.help` | لمعة شفافة بارزة بتحسّها بإيدك، على الأجزاء اللي تختارها بس: اسم أو لوجو أو إطار. | A clear raised shine you can feel, only on the parts you choose: a name, a logo or a border. |
| `gloss.choice.none` · `.front` · `.both` · `.cover` | من غير لمعة · الأمام · الوجهين · الغلاف | No gloss · Front · Both sides · Cover |
| `gloss.days` | بينتج مخصوص ليك. | Produced for you. |
| `gloss.why` | اللمعة بتبان وبتلزق أحسن على السطح المط. | The shine shows best, and sticks best, on a matte surface. |
| `gloss.whyPaper` | {papers} مش مع اللمعة: اللمعة بتبان وبتلزق أحسن على السطح المط. | {papers} don't work with gloss: the shine shows best, and sticks best, on a matte surface. |
| `{papers}` | أبيض لامع وكرافت (bizcards) · لؤلؤي لامع وكرافت (folded) | Glossy white and kraft · Pearl shimmer and kraft |
| `gloss.tag` | مش مع اللمعة | Not with gloss |
| `gloss.included` | السلوفان المط داخل في السعر. | Matte lamination is included in the price. |
| `gloss.changed` | خلّينا {what} عشان اللمعة. | We changed {what} for the gloss. |
| `gloss.what.paper` · `.lam` · `.both` | الورق مط · السلوفان مط · الورق والسلوفان مط | the paper to matte · the lamination to matte · the paper and the lamination to matte |
| Undo on the toast | reuse `cp.undo`: تراجع | Undo |
| `gloss.side.front` · `.back` · `.cover` · `.inside` | الوش الأمامي · الوش الخلفي · الغلاف · الوش اللي من جوه | front · back · cover · inside |
| `gloss.noSide` | الوش ده مش بياخد لمعة: {why}. | This side can't take gloss: {why}. |
| `gloss.sideWhy.fold` | ده الوش اللي من جوه | it is the inside page |
| Print half | reuse `emb.print`: طباعة | Print |
| `gloss.layer` | لمعة | Gloss |
| `gloss.layerName` | لمعة {side}, with {side} from `gloss.side.*`: «لمعة الوش الأمامي», «لمعة الوش الخلفي», «لمعة الغلاف» (the panel heading on g07, g08, g10) | {side} gloss, with {side} the side's tab name: "Front gloss" (g07 EN) |
| `gloss.printNote` | اللمعة شغالة على {side}. دوس لمعة عشان تختار إيه اللي يلمع. | Gloss is on for the {side}. Tap Gloss to choose what shines. |
| `gloss.empty` | لسه مفيش حاجة بتلمع. دوس على أي كلمة أو لوجو. | Nothing shines yet. Tap any word or logo. |
| `gloss.follows` | اللمعة بتمشي مع الكلمة لو غيّرتها أو حرّكتها. | The gloss follows a word if you change or move it. |
| `gloss.layerNote` (computer panel, under the switch: g07, g08, g10) | دوس على أي كلمة أو شكل أو لوجو عشان يلمع. الطباعة بتفضل ظاهرة تحتها. | Tap any word, shape or logo to make it shine. Your print stays visible underneath. |
| `gloss.meter.none` | not a separate key: the 0% meter is `gloss.meter` with 0 (g02c-2: «اللمعة على ٠٪ من الوش الأمامي», no tag) | same |
| `gloss.toggle` | اللمعة على ده | Gloss on this |
| `gloss.only` | شكل لمعة بس | Gloss-only shape |
| `gloss.ltag` | لمعة | Gloss |
| `gloss.photo` | الصور مش بتاخد لمعة بارزة. استخدم لوجو بخلفية شفافة أو شكل. | Photos can't take raised gloss. Use a logo with a transparent background, or a shape. |
| `gloss.logo` | اللوجو ده بخلفية شفافة: الشكل كله هيلمع. | This logo has a transparent background: its whole solid shape will shine. |
| `gloss.meter` | اللمعة على {pct}٪ من {side} | Gloss covers {pct}% of the {side} |
| `gloss.meter.ok` · `.warnTag` · `.stopTag` | تمام · لمعة كتير · لمعة كتير أوي | Good · A lot of gloss · Too much gloss |
| `gloss.meter.warn` | لمعة كتير: الكروت ممكن تلزق في بعض. قلّلها. | A lot of gloss: the cards can stick together. Use less. |
| `gloss.meter.stop` | لمعة كتير أوي. لازم تبقى أقل من {pct}٪ عشان تكمّل. | Too much gloss. It must be under {pct}% to go on. |
| `gloss.legend` · `.legendGloss` · `.legendFold` | ممنوع اللمعة هنا · لمعة · طيّة: ممنوع اللمعة | No gloss here · Gloss · Fold: no gloss |
| `gloss.zone.edge` · `.fold` | حافة · طيّة | Edge · Fold |
| `gloss.pt.one` · `.two` · `.few` · `.many` | نقطة واحدة · نقطتين · {n} نقط · {n} نقطة | 1 pt · {n} pt |
| `gloss.check.textStop` | {name} صغير أوي على اللمعة ({pt}). لازم يبقى {min} على الأقل عشان تكمّل. | {name} is too small for gloss ({pt}). It must be at least {min} to go on. |
| `gloss.check.textWarn` | اللمعة على {name} ({pt}) ممكن تطلع مش واضحة. الأفضل {min} أو أكتر. | Gloss on {name} ({pt}) may look unclear. {min} or more is best. |
| `gloss.check.gap` | الفاصل بين {a} و{b} صغير ({mm} مم). سيب {min} مم على الأقل عشان اللمعتين ما يلزقوش في بعض. | The gap between {a} and {b} is small ({mm} mm). Leave {min} mm so the two shines don't join. |
| `gloss.check.edge` | {name} قريب من الحافة. اللمعة لازم تبعد {mm} مم عن الحافة. | {name} is too close to the edge. Gloss must stay {mm} mm from the edge. |
| `gloss.check.fold` | {name} على الطيّة. سيب {mm} مم جنب الطيّة من غير لمعة. | {name} is on the fold. Keep {mm} mm next to the fold free of gloss. |
| `gloss.check.big` | المطابع بتنصح تتجنّب مساحات اللمعة الكبيرة المصمتة ({w} × {h} مم). قسّمها أو اعمل فيها شكل. | Printers advise against big solid gloss areas ({w} × {h} mm). Split it up or add a pattern. |
| `gloss.check.cover` | uses `gloss.meter.warn` / `gloss.meter.stop` | same |
| `gloss.check.more` | و{n} حاجة تانية زي دي. | and {n} more like this. |
| `gloss.stop.one` | في حاجة واحدة في اللمعة على {side} لازم تتصلّح قبل ما تضيف للسلة. | One thing about the gloss on the {side} must be fixed before you add to cart. |
| `gloss.stop.two` | في حاجتين في اللمعة على {side} لازم يتصلّحوا قبل ما تضيف للسلة. | (`.other`) |
| `gloss.stop.few` | في {n} حاجات في اللمعة على {side} لازم يتصلّحوا قبل ما تضيف للسلة. | (`.other`) |
| `gloss.stop.many` (`.other`) | في {n} حاجة في اللمعة على {side} لازم يتصلّحوا قبل ما تضيف للسلة. | {n} things about the gloss on the {side} must be fixed before you add to cart. |
| `gloss.pv.tab` | اللمعة | Gloss |
| `gloss.view.art` · `.only` · `.over` | التصميم · اللمعة بس · اللمعة فوق التصميم | Artwork · Gloss only · Gloss over the artwork |
| `gloss.pv.note` | المعاينة للتوضيح، مش نسخة طبق الأصل. التفاصيل الصغيرة والكلام الصغير وكمية اللمعة ممكن يبانوا مختلفين. | The preview is a guide, not an exact replica. Fine details, small text and the amount of gloss may look different. |
| `gloss.pv.turn` | لفّ الكارت عشان تشوف اللمعة. | Turn the card to see the shine. |
| `gloss.pv.none` | لسه مفيش حاجة بتلمع. | Nothing shines yet. |
| `gloss.proof.title` | بروفة اللمعة | Gloss proof |
| `gloss.proof.lam` · `.lamValue` | السلوفان · مط (داخل في السعر) | Lamination · Matte (included) |
| `gloss.proof.ok` | شفت التصميم واللمعة في المعاينة ووافقت على مكان اللمعة. | I've previewed the design and the gloss, and I approve where the gloss goes. |

The proof's gloss row uses `gloss.name` as its label and the chosen `gloss.choice.*` as its value.

**REUSED (unchanged):** `emb.print`, `cp.undo`, `check.nothing` (لسه مفيش حاجة تتفحص), `check.ok` (جاهز للطباعة), `check.issues` ({n} للمراجعة), `check.otherSide` (الوجه ده تمام · راجع: {sides}), `checkAsk.title` · `.fix` · `.add`, `ed.designLoading`, `proof.ok`, `proofPage.approve`, `proofPage.needOk`, `badOption` (`src/i18n.js`), `msg.requestFailed`.

**In the UX spec, not built now** (their states are not drawn; keys reserved): `gloss.choice.back`, `.faces`; `gloss.sideWhy.inside`; `gloss.badPaper`; `gloss.twinGone`; `gloss.onlyText`, `.onlyHelp`, `.shapeHint`; `gloss.notLogo`, `.noUpload`, `.onePicture`; `gloss.zone.hole`, `.write`, `.other`; `gloss.check.lineStop`, `.lineWarn`, `.photo`, `.hole`, `.zone`, `.soft`, `.nothing`, `gloss.what.gradient` · `.shadow` · `.clear`; `gloss.proof.needOk`; `gloss.tag.lib`, `gloss.ready.*`, `gloss.off.*`, `gloss.on.back`, `gloss.team.*`; `gloss.daysShort.*` (dropped). The spec has their current text (`ux-spec.md` §5 with both change blocks).

## Our readings (not in the request or the research)

Marked as ours on the sheet he read:
1. **Fold band** on a one-panel folded cover: 6 mm from the fold edge on the cover (ruling 1). The request says "a 6 mm band on each fold"; the research says 3 mm each side, which leaves only 3 mm on the cover.
2. **Pearl shimmer** paper greyed out with gloss on, until the printer says it works (ruling 2). Neither file covers it; the Research chat was asked.
3. **Proof views** (ruling 9): "Gloss only" as solid shapes; "Gloss over the artwork" with the editor's tint; the sides stacked in one column.
4. **The state "gloss on, nothing glossed yet"** drawn as `g02c` (ruling 10), and the check "gloss over a photo" as a stop (ruling 10; not built now: second sheet).

Also ours: the sample prices (ruling 6); matte lamination included in the gloss price on business cards.

## Request and research differ (nothing picked)

From `ux-spec.md` §6. The pictures use the request's numbers. The list went to the Research chat on #306 (G8); they settle it with the printer's test. Keep each as a setting.

1. **Arabic gloss text:** the request stops under 10 pt; the research says 12 pt is the hard floor for Arabic.
2. **Edge:** the request says 3 mm; the research says 3 mm or the product's own safe line if larger (folded cards 3.8 mm, certificates 7.6 mm). The folded-card pictures show 3.8 mm.
3. **Invitations:** the request allows front and back; the research says front (back allowed).
4. **Fold:** the request says a 6 mm band on each fold; the research says 3 mm each side (see our reading 1).
5. **Lamination:** the request says gloss sets matte lamination; the research says products without a lamination option have it built into the price.
6. **Days:** the request said +3 working days; the research 3 to 5 abroad, +3 until the printer answers. **Settled by Management's "B": no extra days.**

## The research's build list, and where this design adds or differs

The research's "Build list for the main chat" (points 1 to 11) stands; this file does not repeat it.
- **Gate:** the research starts building only after a printer is confirmed. This design: build now, switched off; Management decides go-live (G7's text, his yes).
- **1 Product data:** add the greyed papers per product (pearl, ours), the paper to switch to, the "included" line for products without lamination, the fold side from the `fold` option.
- **2 Settings:** no days setting (his "B"); the Arabic floor and the edge rule stay open.
- **3 Editor layer:** adds the 50% ghost, the layer kept on a side change, the tick row, gloss-only shapes from the Shapes tool.
- **4 Checks:** gloss stops must enter `stops` to block (point 10 above); toast and chip count differently; side-prefixed dialog lines; three per kind; only the checks drawn are built now.
- **5 Preview and proof:** adds the «اللمعة» tab, the summary rows, stacked sides; second tick on gloss items only.
- **7 Mask file:** theirs, unchanged.
- **8 Job sheet, 10 Return check:** not designed here (see questions).
- **9 Customer text:** this file's wording replaces theirs, without the days.
- **11 Tests:** also for this file's states.

## Questions for the «editor» chat (written for the main chat before Management's rule of 5 Dec)

1. **Where the switch lives.** We recommend one setting read at start (code or environment), off by default, used by the server and sent to the editor; **no** dashboard control (that would be a new screen, picture first). Tell us on #306 if you choose otherwise.
2. **"A picture with a transparent background".** We recommend: a picture counts as a logo when its edges are transparent (for example, a share of its border pixels fully transparent); otherwise it is a photo. Please choose the exact test and tell us, so the help line stays true.
3. **The view-only share link** of a design with gloss (not drawn). We recommend it shows the design as printed (no tint) until its picture; if showing the tint is small work, tell us and we draw it.
4. **The job sheet and the return check** (research points 8 and 10): plain lines in today's job sheet and packing check need no picture; any new control or screen in the dashboard comes as a `[DESIGN]` issue first. Confirm which yours are (the job sheet and the packing check are dashboard screens, not the editor's own files: per the main chat's note, as `// ed:` wiring merged by the main chat).

## Not in this file (comes to Management as a picture first)

- **The matte black card** (G3: his yes "from launch"; its picture, the marks on black and which way to make it come first).
- **"Let our team place the gloss"** (G4: yes; its picture first).
- Everything under "Not drawn yet" in the cards: a ready design with gloss already placed (library tag, «شغّلها» banner); turning gloss off with parts glossed and changing «الوجهين» to «الأمام»; "let our team place the gloss"; a design uploaded as one picture and adding a shape or text that only shines (the hint, gloss-only text); the other checks (lines too thin, shadows and fades, gloss over a photo); a stop on one side while the other has problems, and the proof's second tick left empty; holes, tassels, staples, spines and write-in spaces; folders; soft-touch (G5); the biggest case; changing «بيتفتح» with a title caught in the fold band.
- The other 17 products.
- Changes to today's text: «موافق، اطبعوه» (QA 35) and «الوجه ده تمام» (QA 58).

**Checked before sending:** the cards are copied from `cards.md` character for character; every file:line cited above was read on branch `uiux/design-work` (code at `a848553`, merged; every line number rechecked on 5 Dec); every picture named exists in both languages.
