# Consistency check, second sheet, part 1: the black card and the two leftover states (#306)

Design-system specialist, 5 Dec 2026. Read: `ux-spec-2.md` (A, C, D, wording), `ds-check-2.md`, `rulings.md` 12 to 18, `notes-C.md`, `mock/gloss-C.css`, the 14 pictures. I opened the Arabic or English twin of every picture (b00, b01a, b01b, b02a, b02b, b02c, b03, b04a, b04b, c01a, c01b, c02a, c02b, c02c) and the other twin for b02a, b02c, b03, b04a, b04b, c01b, c02a, c02c; the remaining twins (b00-en, b01a-en, b01b-ar, b02b-ar, c01a-en, c02b-... as listed in finding 22) come from the same script and were not opened. Nothing edited except this file.

## Verdict: consistent with fixes

The black card is drawn with the parts named in ds-check-2 (swatch row, name line with price span, `.toast`, `.layers li`, `.check-list li.warn`, `dialog.pod-ask`, `.item`-less proof page, `.gloss-ltag`), no price on a swatch, no days anywhere, the chip reads «أسود مطفي» / "Matte black", «بينتج مخصوص ليك.» / "Produced for you." is untouched, and all prices add up (item 4 below). The marks on black follow the table of ds-check-2 §1 and pass 3:1. Four things need a redraw or a decision before Management sees the sheet (findings 1 to 4); the rest are small.

## Measured contrast (item 2)

Black as drawn: the card renders `#1d1d1d` in the pictures (measured; ds-check-2 assumed `#1a1a1a`; the difference is under 0.2 on every ratio). Ratios computed from the values in the CSS and scripts; the card pixel and the print-label pixels were sampled from the pictures.

| Mark on the black card (`#1d1d1d`) | Value | Contrast | Needs | Result |
|---|---|---|---|---|
| Gloss outline and hatch line | `#b07cf0` | 5.6:1 | 3:1 | pass |
| Gloss hatch line on its own tint fill (`rgba(176,124,240,.35)` over black) | `#b07cf0` on about `#4e3c64` | 3.2:1 | 3:1 | pass (the outline and halo carry the shape) |
| Tint fill alone | | 1.8:1 | not relied on | ok |
| White halo (`rgba(255,255,255,.95)`) | | 16:1 | 3:1 | pass; the lilac outline against the halo is 3.0:1 (the edge of pass) |
| No-gloss hatch and trim line | `rgba(255,255,255,.8)` = `#d1d1d1` | 11.0:1 | 3:1 | pass |
| Sparkle disc / no-ink disc | white disc, ring `#6b2fb3` | disc 16:1 on black; ring 7.8:1 on the disc | 3:1 | pass |
| Zone label «حافة» / "Edge" | `--ink` on `#fff` | 17:1 text; pill 16:1 on black | 4.5:1 | pass |
| Selection frame `#ca3d1a` | | 3.4:1 | 3:1 | pass (handles white) |
| Print ghost, white ink at 50% | `#8c8c8c`-ish | 5.2:1 | 4.5:1 | pass |
| Dark word in b02c | `#2a2f3a` | 1.26:1 | (it is the example of "hardly shows") | the warning is right to fire |
| Red dashed problem outline (b02c) | `rgba(224,49,49,.95)` | 3.8:1 | 3:1 | pass |
| **Print-area label above the card** (`#f1f2f4` on the stage `#f4f6f8`) | | **1.04:1** | 4.5:1 | **fails** (finding 3) |
| Warn item text `#7a4a00` on `#fff8eb` (b02c) | existing pair | 7.0:1 | 4.5:1 | pass |

Non-colour signs (rule: never colour alone): gloss = closed outline + sparkle + 45 deg hatch; no-gloss = -45 deg hatch, no outline, «حافة» label; the legend names both. Pass.

## Findings

Severity: **high** = fix before Management sees it; **medium** = fix in this redraw round, not blocking understanding; **low** = small or note. Who: UI designer / UX author / build-file note.

| # | Picture(s) | What | Severity | Who fixes |
|---|---|---|---|---|
| 1 | b04b ar/en | The black card images overflow the proof's art boxes: the box behind them is the light `#f1f3f6` (not `.proof-art-box.is-dark`, `proof.css:43`, `:54`, as ds-check-2 §1 says), the card runs past the box's rounded bottom and touches the next caption («الوش الأمامي» / "Front" sits on the card's edge), and the bottom frame line of the "Gloss only" view is cut off (the violet border's lower edge is missing in both sides' "Gloss only"). Draw the three views inside 200 px-high boxes with the card contained (`max-height: 100%`), black-card views in `.is-dark` (`#1f2329`), "Gloss only" on white with the whole border visible. | high | UI designer |
| 2 | c02c ar/en | The dialog for "both sides to front" reuses the title «نقفل اللمعة؟» / "Turn gloss off?" and the buttons «اقفل اللمعة» / "Turn gloss off"; but the gloss on the front stays on. The title and primary button say the wrong thing, and the body text is the designer's own (notes C: «اللمعة اللي على الوش الخلفي (حاجتين) هتتشال من طلبك بس هنحتفظ بيها…» / "The gloss on the back (2 parts) leaves your order but is kept…"). Spec 2 gives no wording for this dialog. **For the UX author:** write the title, body and button pair for "remove the back's gloss" (and check the dual form «حاجتين»); the designer then redraws c02c with those words. I did not rewrite it. | high | UX author, then UI designer |
| 3 | b01a, b01b, b02a, b02b, b02c, b03, b04a (not b04), every black picture | The print-area label above the card ("Print area · 9 × 5.5 cm" / «منطقة الطباعة»…) is drawn `#f1f2f4` (`editor.js:1129`, the dark-surface colour) but it sits on the light stage, so it is 1.04:1 and shows as a pale smudge over the blue bleed line. **Build file:** ask that the label take `--ink-2` (`#4a5160`, 7.96:1 on the stage) whenever it is drawn outside the card, on any paper; the light version stays only for text drawn on the card itself (the white .8 edge line is right). **Pictures:** draw the label as it will be after that change (`--ink-2`), instead of the smudge; say so in the sheet's text. Not hiding it. | high (it is in 9 pictures and unreadable) | UI designer (draw) + build-file note |
| 4 | b03 en | The name's tint box starts about 7 px (1 mm) from the logo's tint at the right of the disc (the EN name is wider); the first sheet's rule (QA 8) is a 2 mm gap, yet the chip says "Ready to print" and the meter "Good". Same fault QA found in g03 EN. Make the EN name smaller or move it so the gap is at least 2 mm (about 14 px at 360); keep the meter value. | high | UI designer |
| 5 | b02a ar/en | `black.back` is drawn in a white card with a shadow, full width, text 14 px / 700 `--ink`. ds-check-2 §3: a plain line, `.muted.small` (13 px / 400 `--ink-2`), in the slot under the tabs (the `.gloss-inside-note` slot of sheet 1, `top: 60px; inset-inline: 8px`). The white box is a new container that exists nowhere else. Draw it as the plain line, or list the box as a new part with tokens. | medium | UI designer |
| 6 | c01b ar/en | The banner is `.gl-ready` (white, `--line` border, radius 12, shadow `0 2px 10px rgba(16,24,40,.12)`): the meter's white card, not the `.notice` that ds-check-2 §3 names (`styles.css:249`: `--accent-soft`, `#8a2b12`, radius 10, 13 px). Use `.notice` (13 px text, radius 10) with the price in 700; or keep the white card and name it as the one approved container "card on the stage" (meter, pill, banner) in the build file. Either is fine if said; today it is neither. The two buttons (328 x 44, one primary) are right. | medium | UI designer (or chief of staff to approve the white card) |
| 7 | b04a ar/en | The shine is faint: the real 3D card renders `#303030` (not `#1a1a1a`), the band's core is .55, and white ink under a white band cannot brighten, so only the logo disc and the border rims show a glint. The .55 cap was my caution for a card at `#1a1a1a`; it is withdrawn. Change: band core **`rgba(255,255,255,.70)`** (the sheet-1 value), width **10%** of the card (so it crosses the border and the disc together), keep the 1 px top-left rim `rgba(255,255,255,.9)` and the 1 px bottom-right rim `rgba(255,255,255,.25)`. Name and phone stay un-glossed in the picture (white ink): glossed shapes should be the border and the logo disc, which have dark or tinted areas. With these values acceptable; if QA still finds it faint, the sheet says so (the real limit of white-on-black, as the designer notes). | medium | UI designer |
| 8 | b00 ar/en | Way 2 (card black all through): the zoomed cut edge still shows a pale strip at the right edge, as in way 1. The point of way 2 is a black edge; the circle must be black to the rim (keep the thin card outline only). Way 1 is right (white strip). | medium | UI designer |
| 9 | b03 ar/en | Same state, two meter numbers: «٢٦٪» (AR) and 27% (EN). One state, one number (the first sheet's QA rule). Draw both at 26% or make the shapes identical. | low | UI designer |
| 10 | b02b ar/en | The locked «خلفية سودا» / "Black background" row: lock is black and the name starts at a different column from the other rows (x 138 against about 280 to 340). Real locked rows (e.g. «الخلفية» in g07) show the closed lock in the accent colour (`--accent`); draw the locked row with the real lock colour and the same name column, with the grip and ✕ spaces empty. | low | UI designer |
| 11 | c02a, c02c ar/en | The two dialog buttons are stacked full width with the primary on top. In g05 (the real `pod-ask`) they sit side by side. If the stacking is the real `.pod-ask-btns` behaviour at 360 when the labels are short, keep; otherwise redraw as a row. Confirm against `styles.css:2471-2475`. | low | UI designer |
| 12 | c01a ar/en | The tag «لمعة بارزة» / "Raised gloss" (`.gl-ltag`, 12 px / 700, `#6b2fb3` on `#f3e8ff`, 6.6:1) covers part of the first thumbnail's logo. Move it to the card's corner outside the art (or top-end corner for one card). Tag itself is right. | low | UI designer |
| 13 | b04b ar/en | One 360 x 3330 frame. Acceptable as the real scrolling page, but Management reads on a phone: also deliver four crops of at most 360 x 780 at the section borders: summary and print file; front group; back group; decision (ticks and buttons). Also the side's name shows twice (above the group and in the caption under it); keep the one above the group (QA 31) and drop the duplicate or keep the real caption only. | low | UI designer |
| 14 | b03 ar/en | Busy at 360 (white hatch, white halo, lilac hatch, double outline on the gloss-only border). **Acceptable**: every mark passes 3:1 and has a non-colour sign. One optional calming change if QA asks: draw the gloss-only border as one outline (outer lilac line with the halo) instead of two. No value change to ds-check-2. | low | none (optional) |
| 15 | b02a ar/en | Empty back: **acceptable**: it is the one frame where `black.back` belongs. Add one line to the sheet's text: "the front is designed in the other pictures". Check chip "Ready to print" on an empty back follows spec A9. | low | chief of staff (sheet text) |
| 16 | all b pictures | The sample card on black uses an inverted light logo file (`mock/logo-light.png`) and light text; the first sheet's card had a dark logo. A customer's own dark logo or photo on black gets no warning (the existing ink check reads text, not images). Say so in the build file: a dark uploaded logo on black is not caught. | low | build-file note |
| 17 | b02c | The warn item matches `black.check.ink` with the name in quotes; the check as coded does not run on cards (ds-check-2 §2). The chip count is hidden by the open sheet; fine. | low | build-file note (already noted) |
| 18 | c02b ar/en | Price 260: **agrees with the first sheet's story.** On the first sheet the 230 gloss price includes matte lamination (EGP 60 today), so with gloss on no lamination is added (c02a 430 = 200 + 230). With gloss off, the matte lamination that stays costs its own 60: 200 + 60 = 260. The confirm text says "the matte paper and lamination stay", so she is told. The only risk is a customer who expected 200: the toast does not say the 60 stays; the UX author may add "Matte lamination stays (+EGP 60)". | low | UX author (optional) |
| 19 | b01a, b01b | Black swatch: ring `--ink` 2 px chosen, hit area 44 x 44, price in the name line «أسود مطفي +٤٠ ج.م.» with the price span at opacity .7 (as a chip's), four swatches fit at 360, order white, glossy white, kraft, black (mirrored in Arabic). Matches ds-check-2. | note | none |
| 20 | all | Wording checked against `ux-spec-2.md` §4 and `ux-spec.md` (`gloss.off.*`, `gloss.ready.*`): `black.help.print`, `black.help.solid`, `black.back`, `black.layer`, `black.bgOn`, `black.check.ink`, `black.edge`, `black.pv.note`, `gloss.ready.banner` (no days), `gloss.off.title` / `body.few` / `confirm` / `keep` / `done` all match character for character in the twins I opened. Only c02c differs (finding 2). No days anywhere. «بينتج مخصوص ليك.» is untouched (c02a visible behind the dialog; "Produced for you." in c02a/c02c EN). | note | none |
| 21 | all | Digits and mirroring: Arabic pictures use Arabic-Indic digits for money, counts and percent (٢٤٠، ٤٧٠، ٢٣٠، ٤٣٠، ٢٦٠، ١٠٠ كارت، ٦٠)، phone numbers stay Latin isolated; English uses Latin. Right-to-left order correct: swatches, tabs, pill halves, chips, toast action at the end, meter fill from the right, dialog text start-aligned. The canvas is not mirrored. Nothing clipped at 360 except finding 1 (proof boxes). | note | none |
| 22 | not opened | b00-en, b01a-en, b01b-ar, b02b-ar, c01a-en, c02b not-ar... (b02b-ar and c01a-en and b00-en): same script as their twins; I checked nothing different in the CSS (`gloss-C.css`). QA should spot-check them. | note | QA |

## What the build file should ask for (from this part)

- The print-area label: `--ink-2` whenever it sits outside the card (finding 3).
- 44 px for the toast action, dialog buttons and every gloss chip at 360 (sheet 1 rule; the pictures already show 44).
- The locked black layer row, delete off, closed lock in the accent colour (finding 10).
- The proof's art box for a black card: `.proof-art-box.is-dark` (finding 1).
- Dark uploaded logos and photos on black are not warned (finding 16).

## Part 2 (t01 to t05)

To be written when the pictures arrive: N1 (who places the gloss), N2 (note box), N3 (order-page status), N4 (Review reason), the Review screen at 1366, the shop-edit bar and dialog, the proof of the team's gloss.
