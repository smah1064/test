# Design-system check before drawing: second sheet of raised gloss (#306): the black card and "let our team place the gloss"

Design-system specialist, 5 Dec 2026. Reading only; nothing under `src/` or `public/` was touched. Read: `owner-answers.md`, `rulings.md` 12 to 17, all of `ux-spec-2.md`, `qa-verdict.md` 28, `img/g03x-tint-on-black.webp`, and the code named below. This file adds to `ds-check.md` and its addendum (both stay binding where this file is silent). Light page chrome only, weights 400 and 700, text 12 px or more, 44 px touch targets at 360, Arabic and English drawn from the same CSS.

**Black assumed:** the card's paper is `#1a1a1a` (the lightest of the range, so the worst case: luminance 0.0103). `#111` (0.0056) is 0.5 to 1.5 points better on every ratio below. The editor already treats any paper with luminance below 0.45 as dark (`inkFor`, `editor.js:645`; `surfaceHex`, `:644`); the dark-paper marks below switch on with that same test, nothing else. The stage around the card stays the light stage (`#f6f7f9`-ish); marks that sit on the stage (zone-label pills, bleed outside the card, the meter) are unchanged.

## 1. The marks on a dark paper (copy these values)

Why a new colour is needed: the first sheet's violet `#6b2fb3` is **2.2:1** on `#1a1a1a` (2.7:1 in ds-check C was on `#171a21`); under 3:1, so the tint, hatch and outline would not read. The fix uses a colour the site already has: **`#b07cf0`** (`review.css:22`, `.rv-mini img` outline), 5.8:1 on `#1a1a1a`, 6.3:1 on `#111`. No new colour code is proposed.

| Mark | Light paper (sheet 1, unchanged) | **Dark paper (this sheet)** | Contrast on `#1a1a1a` | Not by colour alone |
|---|---|---|---|---|
| Gloss tint fill | `rgba(107,47,179,.16)` | `rgba(176,124,240,.35)` | fill alone 1.8:1 (it only supports; not relied on) | the hatch and outline below |
| Gloss hatch | 45 deg, 1.5 px `#6b2fb3`, period 5.5 | 45 deg, 1.5 px `#b07cf0`, period 5.5 | line 5.8:1 on black; 3.2:1 on the tint fill | angle 45 deg and a closed outline; the no-gloss hatch runs the other way |
| Gloss outline | solid 1.5 px `#6b2fb3` hugging the shape | solid 1.5 px `#b07cf0` hugging the shape (glyphs exactly, QA 23) | 5.8:1 | solid line, never dashed |
| Halo | `rgba(255,255,255,.95)`, 1 px outside the outline | same value, same 1 px outside | 16:1 against black; the lilac outline sits 3.0:1 against the halo | the halo is what separates the mark from the black at 360 |
| Sparkle mark | 16 px white disc, 1.5 px `#6b2fb3` ring, violet star | **unchanged** (a white disc carries itself) | disc 16:1 on black; ring 7.8:1 on the disc | sparkle shape; the no-ink mark keeps its ring and slash |
| No-gloss zone hatch | -45 deg, 1 px `rgba(70,74,82,.6)`, period 6 | -45 deg, 1 px `rgba(255,255,255,.8)`, period 6 (`editor.js:1043-1044` already uses white .8 for the edge on dark) | 11.4:1 (12.1:1 on `#111`) | opposite angle to the gloss hatch, no outline, and its label |
| Trim / print-edge line | grey dashed `[6,4]` 1.25 px | white .8 dashed `[6,4]` 1.25 px (already so in code) | 11.4:1 | dashed, as today |
| Zone label («حافة» / "Edge") | white pill, 1 px `--line`, 12 px / 700 `--ink` | **unchanged** | text `--ink` on white 17:1; pill against black 16:1 | words |
| Fold band (not on business cards; for later) | flat `rgba(227,230,236,.85)` + dash-dot 1.5 px `--ink-2` | band fill unchanged (it is light: 14:1 on black); the dash-dot line is drawn **inside the band**, on its outer edge, not on the black (`--ink-2` is only 2.2:1 on black, 6.3:1 on the band) | band 14:1; line on band 6.3:1 | flat fill against hatch; the «طيّة» / "Fold" label stays |
| Safe line (green dotted), bleed (blue), problem outline (red dashed 2 px, 3 px outside) | as today | as today (they are drawn bright enough) | green 4.2:1, blue 3.2:1, red 3.9:1 (4.2:1 on `#111`) | line styles differ (dotted, solid, dashed) |
| Selected element | `#ca3d1a` frame, white handles `#16181d` stroke (`editor.js:63-66`) | unchanged | frame 3.5:1; handles 16:1 | handles |
| Print ghost (50%, addendum 2) | ink at 50% | white ink at 50% over black = `#8c8c8c`, 5.2:1 (text 4.5:1 passed). **Dark or mid-dark ink is not readable on black at any opacity:** the existing warning (below) covers dark ink; a mid-grey ink at 50% falls to about 2.2:1: accepted for a backdrop, the real ink shows full in the Print layer | 5.2:1 for light ink | one value (50%) on every picture, light or dark |
| Meter, pill, check chip | page chrome on the stage | **unchanged**: they sit on the light stage under the card, never over the canvas | as sheet 1 | |
| Legend swatches | `.lg.lg-gloss`, `.lg.lg-nogloss` (22 x 10) | unchanged (chrome on white); the legend does not get a dark copy | | |

**Shine on black (preview, 3D and flat, `b04` frame A):** the band of addendum 3 with core opacity **.55** (not .70: it must not look brighter than a real black gloss, spec A7), 30 deg from vertical, 8% of the card width, clipped to the glossed shapes; the glossed ink keeps its own colour at 100%. The 15% black shadow vanishes on black, so: top-left rim `rgba(255,255,255,.9)` 1 px, **bottom-right rim `rgba(255,255,255,.25)` 1 px** instead of the shadow. The gloss-only border shows by those two rims and the band. Matte parts get nothing. No violet in this frame.

**Proof on black (`b04` frame B):** put the two views that show the black card in the existing dark art box: `.proof-art-box.is-dark` (`proof.css:43`, `:54`, `#1f2329`). "Artwork" = the black card with its print as printed. "Gloss only" = solid `#6b2fb3` shapes on white `#fff` (unchanged; page chrome, ruling 9). "Gloss over the artwork" = the dark-paper tint of the table (lilac), with the halo. Side name above its group, two `.approve-check` ticks, `black.edge` line in the summary as `.muted.small` `--ink-2`.

## 2. The black chip, the ink warning, and how the paper is drawn today

**The chip.** The paper row is `#swatches` > `button.swatch` (`editor.js:4727`; `styles.css:204` 30 px circle, border `rgba(0,0,0,.2)`; phone `:1661-1662` 34 px with a `::before { inset: -5px }` hit area = 44 x 44; chosen = `.active::after` 2 px `--ink` ring at `inset: -5px`, `:205`; sold out `.sold-out`, `:1521-1523`, with «خلصان»). The black swatch is one more `.swatch`, hex in the `#111` to `#1a1a1a` range. The 1 px edge `rgba(0,0,0,.2)` is invisible on black; the **chosen ring (`--ink`) and the page's white around it carry it**, and an unchosen black swatch is a solid dark disc on white (16:1): nothing to add. Four swatches at 34 px with 8 px gaps fit at 360.
**Price: no new part.** A swatch carries no price (`editor.js:4727` builds it from name and hex only). The name line already exists: `#color-label` + `#color-name` (`editor.js:4728-4729`), 13 px. It reads «الورق: أسود مطفي +{price}»; the price is a `<span style="opacity:.7">` exactly as a chip's price (`editor.js:4746`); with `{n}` = 0 nothing shows. The help line `black.help.print` under the row: `.muted.small`, **`--ink-2`** (never `--ink-3`). The white-edge note `black.edge`: same line style. The toast `black.bgOn`: `.toast` + `.toast-action` «تراجع» (`styles.css:122-125`; the action must be 44 px: sheet 1 build rule).

**The dark-ink warning (existing).** `check.inkOnColour` (`editor.js:5696-5754`, text `i18n.js:1144`, words say "garment": new words `black.check.ink`): chip `.check-chip.warn` (`styles.css:493-496`), list item `.check-list li.warn` (`:497-507`, `#fff8eb` / `#7a4a00`, ⚠), red dashed outline on the word (`editor.js:1048-1056`). As coded the check runs only `if (!st.product.surface && !embHere() && !laser())` and reads the quantity grid's garment colours; for cards the build must feed it the chosen paper (a build note, not a drawing change). Draw the warn state exactly as the first sheet's warnings.

**How the paper and the Background layer are drawn today (draw it truthfully).**
- The canvas takes the paper colour as its surface (`editor.js:644`); text and shapes added on a dark surface start white (`inkFor`, `:645`). Business cards have no fixed `surface` (`products.js:1069-1076`: `colors: PAPER_FINISH`), so choosing a dark paper turns the whole card dark on screen.
- Today that colour is **screen only** on cards: a printed «Background» rectangle (`name: 'Background'`, into the bleed, at the back, `editor.js:2229-2245`) is added only through `groundFor` (`:2107-2111`), which requires `product.fullPrint`, and cards are not full-print. So today a black card shows black but a locked printed ground does not exist: the second sheet's locked layer «خلفية سودا» is **new behaviour** (way 1). Its list row is today's layer row (`.layers li`, `styles.css:221-224`; name from `layers.background`, `editor.js:4584`, `i18n.js:269`: «الخلفية») with the lock icon; delete is off. Draw it as the same row with the lock, nothing else.
- Print edge and size label go white on a dark surface (`editor.js:1043-1044`, `:1129`); the blank-canvas hint has a light version (`:3532`).

## 3. The 12 pictures: existing parts to use

Names and states are `ux-spec-2.md` §D. Tokens as in ds-check section 0. Mark colours on black: table in §1.

| Picture | Parts (class · file:line · tokens) |
|---|---|
| **b00** two ways (360) | Two cards side by side in a 2-column grid, gap 8: `.card` look (white, `--line` border, radius 12) with a 13 px / 400 `--ink-2` line each (`.muted.small`, `styles.css:102-103`); the zoomed cut edge is **a drawing inside the picture, not a component** (white line on a black card for way 1, black edge for way 2). No price (ruling 14). Each card's title 14 px / 700 `--ink`. At 360 each column is about 160 px: keep the line to two or three wraps. |
| **b01** black chip (360) | Frame A: `#swatches .swatch` (`editor.js:4727`; `styles.css:204`, `:1661-1662`, `:205`), `#color-label` / `#color-name` with the price span (`:4728`, `:4746`), help `.muted.small` `--ink-2`. Frame B: `.toast` + `.toast-action` (`styles.css:122-125`), centred, `left/right: 8px`. |
| **b02** print on black (360) | Frame A: canvas (white text, white .8 edge), layers sheet `.layers li` with the locked «خلفية سودا» row (`styles.css:221-224`, `:1959`), `black.back` line = `.muted.small` `--ink-2` in the slot under the tabs (the `.gloss-inside-note` slot of sheet 1, `top: 60px`). Frame B: `.check-chip.warn` (`:493-496`), red dashed outline (`editor.js:1048-1056`), `.check-list li.warn` (`:497-507`). |
| **b03** gloss on black (360) | Pill `#method-pill` (`styles.css:1993-2003`), check chip, ghost at 50% (white ink), dark-paper marks of §1, edge band + «حافة» pill, meter (sheet 1 part E, on the stage under the card), selected element: the editor's own frame and `.float-bar`/`#el-strip` row with the tick line (`.check`, `styles.css:348`; part F). The legend is in the check sheet, not on this screen. |
| **b04** preview and proof (360) | Frame A: `.pv-modal > .pv-box > .pv-head > .side-tabs.pv-tabs` (`styles.css:519-524`, `:544-548`; `editor.html:444`), the «لمعة» tab and view tabs 44 px (sheet 1 part), shine of §1, `black.pv.note` = `.muted.small` `--ink-2` in `.pv-foot`. Frame B: `.proof > .proof-sides > .proof-side` (`proof.css:30-36`), `.proof-pics` (three views), `.proof-art-box.is-dark` for the black card views (`proof.css:43`, `:54`), `.proof-cap` (11.5 px / 700), `black.edge` line, two `.approve-check` (`proof.css:85-87`, 44 px rows, `accent-color: var(--ok)`), `.btn-ok` (`proof.css:115`). Stacked sides rule from addendum 4. |
| **t01** the choice (360) | Frame A: new group **N1** under the three gloss chips (below) + the note box **N2** + price in the buy bar (`.panel-foot`, `styles.css:464-476`). Frame B: the note box with its field message. Frame C: the Gloss layer: pill, `gloss.onePicture` line as `.notice` (`styles.css:249`) and a `.btn.btn-sm` «سيب فريقنا يحط اللمعة» (44 px at 360). |
| **t02** canvas, cart, checkout proof (360) | Frame A: `#method-pill` with the one-line team note under it in the pill's slot (`styles.css:1993-2003`; the whole-item `.overview` moves to `top: 112px` while the pill shows, `:2003`: see conflict 4). Frame B: `.cart-item` (`styles.css:240-243`; title 16 px, line under it `.muted.small`). Frame C: the checkout proof `.proof` with one `.approve-check`, `gloss.team.proofLater` as `.muted.small`. |
| **t03** order page (360, 4 frames) | `.item-proof-state` (`proof.css:126-129`: 13 px, padding 9 x 11, radius 10): "proof waiting" = `.awaiting_approval` (`#fff5e0` / `#6d4300`) + `.btn.btn-sm.btn-primary` «افتح البروفة» (`order.html:325`); "team working" = `.review` (`#eef4ff` / `#23427e`); "not paid" = new modifier **N3** (below) + the normal pay box (`.dpay`, `styles.css:2333-2334`); "she asked a change" = `.review` again with her words (`item.yourNote`) as a second `<p>`. |
| **t04** team side (1366) | Frame A: the Review card `.rv-item` (`review.css:37-43`), `.rv-line` (`:42-43`) with `.pill.review` (`:5`) and the payment pill `.pill.pay-paid` / `.pay-pending` (`admin.js:4187`), reasons `.rv-reasons > .rv-reason` (`:44-47`) with the new variant **N4**, her note as `.notice` with `dir="auto"` and `overflow-wrap: anywhere` (`.rv-line` already wraps), button `.btn` «عدّل التصميم في المحرر» (`rv.shopEdit`, `admin.js:4401-4409`). Frame B: the editor in shop-edit: `#shop-edit-bar.draft-bar.revise-bar` (`editor.js:8711`) with her note under the bar text (13 px, wrapped), Gloss layer open. Frame C: `dialog.ask-form` (`styles.css:2295-2302`, max 440, radius 14, buttons 44 px) with one primary button «ابعته للعميل يوافق» and the required note field (`textarea`, `:85-101`); no "print without asking" button. |
| **t05** team proof (360) | `.proof` page as sheet 1 (`proof.css`): three views per side, the existing team note block `proofPage.note`, two `.approve-check`, the missing-tick line `.approve-status.blocked` (`styles.css:1570`, `role="alert"`), the change box `proofPage.comment` = `textarea` in a `.field` (`styles.css:101`, `:109`), thanks line `.approve-status.done` (`proof.css:103`). |
| **c01** ready design (360) | Frame A: the library tag = **`.gloss-ltag`** (violet pair, 12 px / 700, sheet 1 part G) in the Templates panel card. Frame B: banner = `.notice` (`styles.css:249`), price in 14 px / 700, two buttons `.btn` (one `.btn-primary`: «شغّلها»; «لأ، من غير لمعة» plain), 44 px; they stack at 360. |
| **c02** turn off (360) | Frames A and C: `dialog.pod-ask` + `.pod-ask-btns` (`styles.css:2471-2475`; max 420, radius 16, h2 19 px; one `.btn-primary` at most, DS section 4 rule 2). Frame B: `.toast` + `.toast-action`. |

## 4. New parts (nearest existing part, tokens, sizes, both languages)

**N1. "Who places the gloss?" group** (`gloss.team.*`; proposed, task 2026-12-05-raised-gloss).
- Nearest: a `label` + `.chips > .chip` row (`styles.css:206-208`), the same as the gloss row, lamination row.
- Two chips: «هحطها بنفسي» (chosen by default) · «سيب فريقنا يحط اللمعة +{fee}». The fee is the chip's price span (opacity .7, `editor.js:4746`); chosen chip = `.active` (`--ink` / white). Label 13 px / 700 `--ink-2` as the other rows; help line `gloss.team.help` = `.muted.small` `--ink-2`.
- Sizes: 360: 2 columns, each chip 44 px high, the fee drops to a second line (as the gloss row's stacked name over price, first sheet), gap 8. 1366: plain chips side by side (about 28 to 36 px, as every desk chip), the group in its own `.panel-section` (`styles.css:199-201`).
- States: hidden unless gloss is on and a glossed side is one picture; chosen; greyed never (it hides instead). RTL / LTR: chips swap sides by the page; nothing physical.

**N2. The note box** (`gloss.team.note*`).
- Nearest: `textarea` in a `.field` (`styles.css:85-101`, `:109`; border `--line`, radius 8, focus 2 px `--accent`, `min-height: 64px`).
- At 360: font 16 px (no zoom on focus; the page's phone rule `styles.css:99` applies), min-height 96, full width; label 13 px / 700; counter `.muted.small` `--ink-2` shown from 80% of the limit; the example text as the placeholder in `--ink-3` (placeholder only, not help text). `dir="auto"`. Field error `gloss.team.needNote`: 13 px / 400 in `--bad` (`#c62828` on white 5.6:1) with the box's border `--bad`, `role="alert"`, focus moves into the box; the error carries words, not only red.
- 1366: same box, width of the panel (about 300 px).

**N3. Order-page status for "not paid yet"** (`gloss.team.afterPay`).
- Nearest: `.item-proof-state` (`proof.css:126-129`). The states "waiting" and "working" reuse `.awaiting_approval` and `.review`; "not paid" has no pair: **propose `.item-proof-state.wait-pay`** with the grey tag pair already used in sheet 1 (`#eef1f6` background, `#2b3140` text, 11:1). No new colour. Same size (13 px, padding 9 x 11, radius 10). Full width of the item card at 360 and 1366; text wraps, never truncates.

**N4. Review card reason "gloss placed by the team"** (`rv.reason.glossTeam`).
- Nearest: `.rv-reason` (`review.css:44-47`, 12 px / 600, padding 2 x 8, radius 6) and `.rv-reason.rv-r-sample`. **Propose `.rv-reason.rv-r-gloss`:** background `#f3e8ff`, text `#6b2fb3` (6.6:1), border `#e9d5ff` (the border `review.css:18` already uses). All three are existing colours; the pair is the Review screen's own violet. 12 px / 700 (the file's 600 is not in the weights rule: draw 700). Sits in `.rv-reasons` (wraps, gap 4 x 6). Not a control, no 44 px need; 1366 only.
- Her note block under it: `.notice` look, `dir="auto"`, wraps, never cut (500 characters).

## 5. Conflicts between `ux-spec-2.md` and the design system

1. **A5 "violet fill raised with a white halo" on black:** the sheet-1 violet is 2.2:1 on black (under 3:1). Use the existing `#b07cf0` (§1). Not a new colour, but new on the editor canvas; the chief should say so on the sheet.
2. **A5 white default ink / dash-dot `--ink-2`:** agreed (the fold line goes on the band, §1).
3. **A2 price in the name line:** fits (`#color-name` exists); it is the first place a paper shows a price, so the sheet should say so.
4. **B4.4 one line under the pill:** the pill's slot is shared with the whole-item `.overview`, which moves to `top: 112px` while the pill shows (`styles.css:2003`). A second line under the pill collides with it at 360: either the line replaces the pill (a side with no gloss half has no pill need) or `.overview` moves to about `top: 148px`. Build note; draw the line **in place of** the pill.
5. **Days:** Management's "B" removes the days line. The first sheet's addendum and pictures still carry «حوالي ٣ أيام شغل» (`gloss.days`); the second sheet shows none (ruling 17), including in the cart, order page and proof.
6. **A4 "Background exists only for ready designs":** more exactly it exists only on `fullPrint` products (`editor.js:2107`); business cards are not, so the locked black layer is new behaviour, drawn as an ordinary layer row (§2).
7. **A7 black shadow:** sheet-1 addendum 3's 15% black shadow cannot show on black; replaced by the pale bottom-right rim (§1).
8. **`PAPER_FINISH` shared (ruling 13):** drawn on business cards only; the design system has no conflict.

## 6. Do not

- Do not use `#6b2fb3` as a line or hatch on a dark paper (2.2:1); use `#b07cf0`. Do not use `#b07cf0` on a light paper or on the page chrome.
- Do not invent a new violet, a grey for the no-gloss zone on dark, or a dark theme: the page stays light; only the card is dark.
- Do not draw the no-gloss hatch and the gloss hatch at the same angle or in the same colour, and do not give the no-gloss zone an outline.
- Do not put `--ink-2` or `--ink-3` text, the dash-dot fold line or the meter on the black card.
- Do not draw a price on a swatch or invent a price badge; the price goes in the name line (§2).
- Do not draw a new toggle, radio group, text field, dialog, toast or card for the team choice: chips, `textarea`, `dialog.ask-form`, `.item-proof-state`, `.rv-reason` exist.
- Do not use `.na-*` parts or `.rd-switch` in the editor, cart or order page (dashboard CSS); on the dashboard use `.rv-*`, `.pill`, `.btn`.
- Do not show an amount, a fee or a price on the Review card (Operations does not see amounts).
- Do not show "print without asking the customer" on a team item.
- Do not promise days anywhere (no `gloss.days`, no "about 3 days", no wait time for the proof).
- Do not draw cash on delivery or any promise of it; the only payment is in advance.
- Do not put two `.btn-primary` in one dialog or banner; do not go under 44 px for a control at 360; no weights 500, 600, 800; no text under 12 px (except `.proof-cap`).
- Do not draw the black card's "way 2" faint colours as if they were chosen; `b00` shows the two ways, `b01` to `b04` show way 1 only.
- Do not mirror the canvas, the marks or the hatch for Arabic; only the page chrome mirrors.
