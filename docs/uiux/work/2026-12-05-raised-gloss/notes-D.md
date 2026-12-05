# Notes D: pictures t01 to t05 (second sheet, "let our team place the gloss")

Files: `mock/gloss-D.css` (N1 to N4 and the two small boxes), `mock/d-lib.js`, `d-parts.js`, `d-card.js` (draws the sample card as ONE picture, `d-card-ar.png`, `d-card-en.png`), `d-orders.js`, `d-t01.js` to `d-t05.js`. Images in `img/`, 34 files, all `t0x...-ar|en-360|1366.webp`, quality 85, largest 181 KB (t05a, a tall page). Light only. Nothing under `src/` or `public/` touched; no g* file touched.

## Method
Real pages of a local copy (port 4494, own data folder): the editor (the card uploaded through the editor's file input as one picture, 376 x 236 units, covers the bleed), the real cart and checkout, three real local orders per language (unpaid, paid) made by the real checkout (transfer in advance, test names), the real order page, the real proof page (its data mocked, as designer B did), the dashboard's real «المراجعة» and the real shop-edit editor opened by the real «عدّل التصميم في المحرر» button (signed in as Management with the shared password; Operations sees the same card, it has no amounts anyway). New parts are injected CSS and DOM. First-sheet parts reused as they are: option row (g02 code, with «بينتج مخصوص ليك.» in place of the days line), pill, ghost 50%, edge band and «حافة», meter, tint, three-view proof block.

## Prices (all sums from what is chosen)
- Base: 100 cards, Matte white, front only designed, no back: **EGP 150** (the real editor's own number for this design).
- Gloss Front +180, matte lamination included (nothing added). Team fee +100 flat.
- t01a, t01b, t02a, t04: 150 + 180 + 100 = **430**. t01c (before she chooses the team): 150 + 180 = **330**.
- t02b, t02c, t03, t04: item 430, shipping 75 (the real site's), total **505**. No days anywhere. No "sample" label inside any screen.

## Per picture: what is real, what I added
- **t01a** (choice, typed note), **t01b** (empty note at «أضف للسلة»: message `gloss.team.needNote`, box border `--bad`, focus in the box, no dialog), **t01c** (Gloss layer: pill, ghost, «حافة», meter 0%, `gloss.onePicture` and the button «سيب فريقنا يحط اللمعة»; price 330). Real: editor, sheet, rows, price bar. Added: N1 chip group (2 columns), N2 note box, the help line, the one-picture box.
- **t02a** canvas: Print layer, the one line `gloss.team.printNote` IN PLACE OF the pill (ds-check conflict 4), price 430. **t02b** real cart, meta line «لمعة بارزة 3D · الأمام · فريقنا هيحطها», price 430. **t02c** real checkout: ONE tick (ticked), `gloss.team.proofLater` under it, total 505.
- **t03a to d** real order page (a: unpaid with the pay box, b: team working, c: proof waiting with «راجع البروفة ووافق عليها», d: asked a change with `item.yourNote` «طلبك: …» and the working line). a uses N3 (`.item-proof-state.wait-pay`); b and d use `.review`; c uses `.awaiting_approval`.
- **t04a** real Review card opened, plus N4 chip, her note block (`.notice`, `dir="auto"`, wraps), real paid pill and real button. **t04b** real shop-edit editor: bar with `gloss.team.staffNote` line, Gloss layer (ghost, «حافة», the team's gloss-only logo disc and name, meter 16%), her saved choices in the left panel. **t04c** real save dialog with only «ابعته للعميل يوافق» and «إلغاء».
- **t05a** real proof page (mocked data): team note, three views, two ticks ticked (full-page picture, 360 x 2502 css). **t05b** second tick empty with `gloss.proof.needOk`. **t05c** «نعدّل إيه؟» box with her words. **t05d** thanks with `gloss.team.doneReject` and only «شوف طلبك» (no edit link).

## Forced choices
1. Front only is designed and glossed (one side), so the "mixed sides" help line is not drawn; the sum 430 stays simple.
2. Local-copy artefacts hidden: the emergency sign-in banners on the dashboard (the sidebar still shows the emergency sign-in label under Management); the "payment not open" notice in the cart (payment was set up in the local copy only so the real order could be placed).
3. t03a: the pay box is shortened to its heading, step 1 and the amount line, and the hold line (upload step and wallet/InstaPay rows hidden) so the item's state fits one 780 px screen. Order page frames b to d hide the real lines «هنبدأ فيه قريب» / "Starting soon", «الطباعة هتبدأ قريب» / "Printing starts soon" and the tracking card, and replace «✓ وافقت عليها…» with the state box. **Build note:** for a team item these order-level lines would say printing is near; the build needs a team-item variant.
4. t02c is the lower part of the real checkout (tick, line, pay), not the proof's artwork part (the artwork is above it in the same page).
5. t04: the dashboard's real item was sent back with the existing «reopen» action only to reach Review; the chip, the note and the heading line were then replaced with the new ones; the approvals log and print-file check boxes are hidden (they showed the test «reopened» row). The decision box keeps the real «وافق على الطباعة»: for a team item it should probably not be offered before her proof (not in the spec; for the UX designer).
6. t04c and the Review help line: the real texts end with «…أو اطبعه من غير ما تسأله» / "or print it without asking"; I cut that clause (and in the dialog's label) because the button is not shown (F6). The build must change those two lines too.
7. t05 views are built from the picture itself: the team's gloss shape = the dark pixels of the name plus the whole logo disc. The shine itself is not drawn (as on the first sheet).
8. t04b shows the real default text panel on the dock side (cannot be closed in the real page).
9. English t01 chips: «Let our team place the gloss +EGP 100» wraps to three lines (57 px high) in the narrow 2-column group; Arabic stays two lines (44 px).

## Measured (CSS px, 360 wide)
N1 chips 162 x 44 (AR), 162 x 57 (EN). Note box 332 x 96, font 16 px. One-picture button 158 x 44 (AR), 199 x 44 (EN). Order-page proof button min-height 44. Page scroll width 360 on every phone picture. Text 12 px or more; weights 400 and 700.

## Part F: what changes with the other answer
- F3 (one flat fee): per side or per quantity: the chip price and the 430 sums change; nothing in the layout.
- F4 (one change round included): "no" adds a price line under the fee in t01a and a line in t05c.
- F5 (team starts after payment): "no" removes t03a's N3 state (the item would read as working at once) and the unpaid lines; t02c and t01 unchanged.
- F6 (print without asking switched off): "no" adds the second button back in t04c and the help clause in t04a and t04c.
- F7 (plain line about the wait): "yes" is NOT drawn (no line is in any spec row); with yes one line goes in t05d and t03c.
- F1/F2 (black card) do not touch these pictures.

## Not drawn / not satisfied
- No Operations sign-in picture (Management view; the card has no amounts).
- The pay-state and tracker wording of the order page for team items is existing text (see forced choice 3).
- t01 sheet is taller than the first sheet's (about 600 px) to hold the three groups; it covers the canvas on that frame.
- t05a is a tall full-page picture (the three views stack at 360).
