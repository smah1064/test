# Design-system check before drawing: 3D raised gloss (#306)

Design-system specialist, 5 Dec 2026. Reading only; nothing in `src/`, `public/` or `design-system.md` was touched. Light only (D1), Arabic weights 400 and 700 only (D2), no new colour code.

**Line numbers.** The ones below are today's, read in the code. Those in `design-system.md` §2 have drifted 9 to 14 lines in `styles.css` (e.g. `.chip` is `:207`, not `:198-200`; `.toast` `:122`, not `:108`; `.check-chip` `:493`, not `:482`). Use these.

## 0. The parts the editor really has (copy this look exactly)

| Part | Class | File:line | Tokens and sizes |
|---|---|---|---|
| Choice chip | `.chips` > `.chip`, chosen `.active` | `styles.css:206-208` | border 1px `--line`, bg `#fff`, radius 8, padding 6 × 10, 13px / 600 (draw 700); chosen: border and bg `--ink`, text `#fff` |
| Option chip with price | chip text + `+EGP n` inside the button | `editor.js:4746` (size chip; price span is `style="opacity:.7"`) | same chip; the price is the same line, 70% opacity |
| Greyed look today ("sold out") | `.chip.sold-out` + `.sold-tag`; swatch `.swatch.sold-out` | `styles.css:1521-1525`; markup `editor.js:4727`, `:4746` | bg `#f3f4f6`, text `--ink-3`, border dashed `--line`, `cursor: not-allowed`, **line-through** (`text-decoration-color: --ink-3`); `aria-disabled="true"`; tap shows a toast (`editor.js:4828`, `:5123`, text `ed.soldOutPick`) |
| Pill switch (phone) | `#method-pill.method-pill` > `.side-tab`, chosen `.active`, price `.mp-price` | `editor.html:154`; `styles.css:1993-2003`; `editor.js:4751-4764`, `:4781` | white, radius 999, shadow `0 2px 10px rgba(16,24,40,.12)`, `top: 60px; inset-inline-start: 8px`; half = `min-height: 44px`; chosen = `--ink` bg, white text; hidden above 820 px; the whole-item `.overview` moves to `top: 112px` while it shows (`:2003`) |
| Switch as chips (desk) | `#method-field.method-field` with `.chips` | `editor.html:332`; `editor.js:4757` | the chip look above |
| Segmented tabs | `.side-tabs` > `.side-tab(.active)`, dot `.has` | `styles.css:176-181` | track `--bg`, padding 3, radius 10; chosen white + `0 1px 2px rgba(0,0,0,.08)`; 13px; padding 6 × 14 (**about 32 px high, not 44**) |
| Check chip | `#check-chip.check-chip` `.ok` / `.warn` / `.bad` / `.idle` | `styles.css:493-496`, `:1946`; phone corner `:1643`, `:1770-1772`; desk `:1929-1931`; `editor.js:5856-5859` | pill, 12px / 700; ok `#e7f6ee` + `--ok`; warn `#fff4e0` + `--warn`; bad `#fdecec` + `--bad`; idle white + `--ink-3`; phone corner `top: 8px; inset-inline-end: 8px`, `min-height: 44px` |
| Check list and legend | `.check-legend` `li` + `.lg`; `.check-list li.warn / .error / .ok` | `styles.css:497-507`; `editor.html:371-372`; `editor.js:5866-5869` | list item 13px, padding 8 × 10, radius 10; warn `#fff8eb` + `#7a4a00`; error `#fdecec` + `#8a1c1c`; legend 12px `--ink-2`, swatch `.lg` 22 px wide, 2px line: trim grey dashed `rgba(70,74,82,.6)`, safe green dotted `rgba(47,158,68,.9)`, bleed blue solid `rgba(28,126,214,.85)` |
| Canvas lines | drawn in JS on the canvas | `editor.js:1020-1061` | bleed blue 1px solid; safe green dashed `[3,3]` 1px; print edge grey dashed `[6,4]` 1.25px (white `.8` on a dark surface, `:1043-1044`); **problem outline red dashed `[4,3]` 2px `rgba(224,49,49,.95)`, drawn 3px outside the element** (`:1048-1056`); moving area pink `#e64980` (`:1097-1099`, known one-off, do not reuse) |
| Ghost | bitmap of the other layer, drawn under the artwork | `editor.js:1598-1642` (`refreshGhost`, `_renderBackground`) | **drawn at full strength, not faded** (`drawImage`, no alpha) |
| Toast | `.toast`, `.toast.error`, `.toast-action` | `styles.css:122-125`; `common.js:740` | ink bg, white 14px, radius 10; error `--bad`; action `#ffd27a` bold underlined, `margin-inline-start: 6px`; 6 s with an action |
| Question dialog | `dialog.pod-ask`, `.pod-ask-btns` | `styles.css:2471-2475`; `common.js:706` | max 420, radius 16, padding 22 × 20, h2 19px; backdrop `rgba(15,20,30,.45)`. (`dialog.ask-form` `:2297-2302`: buttons `min-height: 44px`.) The "check before ordering" call site was not found by name; confirm at `editor.js:8302-8322` |
| Help / note lines | `.muted` `.small` `styles.css:102-103`; `.notice` `:249` (accent-soft, `#8a2b12`); `.sample-note` `:508` (amber `#fff8eb`, `#7a4a00`, border `#f3c77a`, radius 12) | | |
| Meter-like bars | `.quality.good/.ok/.low` `styles.css:215-218` (text on a tint); `.up-track` / `.up-fill` `admin-uploads.css:29-30` (dashboard-only bar: 10px, radius 999, track `#e3e6ec`, fill `--accent`) | | |
| Tick line (shop) | `.check` `styles.css:337-338` area; proof tick `.approve-check` | `proof.css:86-87` (22px box column, gap 8, 14px / 600, `accent-color: var(--ok)`, checkbox 20 px) | |
| Proof layout | `.proof-sides` > `.proof-side` > `.proof-pics` > `.proof-pic` + `.proof-cap`; `.approve-box`; `.approve-status` | `proof.css:30-36`, `:85-104`; `proof-page.js:70` | `.proof-pics` is `repeat(auto-fit, minmax(min(100%,120px),1fr))`, so three views fit in a row; caption 11.5px / 700 `--ink-3`; `.proof-art-box` 200px high, `#f1f3f6`, dark variant `.is-dark` `#1f2329` (`proof.css:43`, `:54`) |
| Preview window | `.pv-modal` > `.pv-box` > `.pv-head` > `.side-tabs.pv-tabs` | `styles.css:519-524`, `:544-548`; `editor.html:444`; `preview.js:944` (`#pv-sides` uses `.side-tab`) | box radius 18, 920 px; full screen on phones; head `flex-wrap`, tabs wrap |
| Layer row | `.layers li`, `.active` | `styles.css:221-224` | radius 8, border `--line`, 13px; active = `--accent` border + `--accent-soft`; icon buttons 44 px on phones (`:1959`) |
| Dashed drop box | `.dropzone` | `styles.css:194-195` | 2px dashed `#cfd4dd`, radius 12, hover accent |

**Shop-editor gaps that affect this task (known, not for the designer to fix):**
- The editor's option chips are 44 px only where `.small-chips`, `.tpl-cat`… say so (`styles.css:1961`); a plain `.chip` is 36.8 / 34 px (MEASURED). P4 (44 px) is only proposed. In the pictures, draw the gloss chips at 44 px high at 360 and write "44 px (P4)" in the notes.
- `.side-tab` is about 32 px high; only `.method-pill .side-tab` has `min-height: 44px` (`:1997`).
- `--ink-3` text is 3.81:1 on white (P1 proposes `#646b7a`). Do not put a reason or help sentence in `--ink-3`: use `--ink-2` (`#4a5160`, 7.96:1 on white).
- `.check-chip.warn` is `--warn` on `#fff4e0` = 3.86:1 and `.ok` is `--ok` on `#e7f6ee` about 4.0:1 (both under 4.5:1). For new tags use the §1.2 pairs, not these.
- `.mp-price` and `.chip` ask for 600 weight; draw 700.

## 1. The 12 pictures: what to copy

"Gloss parts" = the new parts of section 2. Everything else is today's.

| # | Picture | Existing parts to use (class · file:line · tokens) |
|---|---|---|
| 1 | bizcards, sheet, option off, AR 360 | Row: label `label` (13px) + `.chips` > `.chip` ×3 (none chosen `.active`), price on the chip as in `editor.js:4746`; help line under = `.muted.small` but colour `--ink-2`. The sub-name «سبوت يو في بارز» = second line, 13px 400 `--ink-3` text is under 4.5:1: use `--ink-2` 12-13px. Sheet = `.flyout` as bottom sheet `styles.css:469-474` (62dvh, radius 18 top). Chips in a column of the other option rows (lamination, paper) copy the same chip look. Money through `POD.money` (Arabic digits). |
| 2 | bizcards, on, Both, EN 360 | Chosen chip `.chip.active` (`--ink` / white). Greyed chips: **new part A** on the `.chip.sold-out` look. "Why" line: `.muted.small` in `--ink-2`. Days line: same line style, or `.notice` (`styles.css:249`) if it must stand out. Toast with Undo: `.toast` + `.toast-action` (`:122-123`), centred, above the buy bar. Top-bar price: `.price-line .amount` (`:229-230`, 22px; draw 700). |
| 3 | bizcards, Gloss layer, AR 360 | Pill `#method-pill` (`:1993-2003`): halves «طباعة» · «لمعة», chosen `--ink`; sits under the tabs `top: 60px; inset-inline-start: 8px`. Check chip `.check-chip` (`:1770-1772`) at `top: 8px; inset-inline-end: 8px`. Print ghost: existing ghost (`editor.js:1598-1642`) but **faded: new, see B7**. Edge margin: print-edge + safe lines as drawn (`editor.js:1032-1046`) plus new part D. Name and logo tint: part C. Gloss-only border: part C + "gloss-only" mark. Meter 18% "Good": part E. Selected element: `.float-bar` (`styles.css:~546-560`, dark bar) with the new switch row; the switch is a tick line `.check` (see F), not `.rd-switch` (dashboard CSS, not loaded in the editor). Layer rows `.layers li` mark twins with a small tag (part G). |
| 4 | bizcards, stop, AR 360 | Meter red (E, `--bad`). Red dashed outlines on the elements: `editor.js:1048-1056` (`rgba(224,49,49,.95)`, `[4,3]`, 2px, 3px outside). Check chip `.check-chip.bad` (`#fdecec` / `--bad`). List `.check-list li.error` (`#fdecec`, `#8a1c1c`, ⛔ + text), 13px. Stop toast `.toast.error` (`:125`, `--bad` bg, white; 6 s). No dialog. |
| 5 | bizcards, warning, EN 360 | Meter amber (E, `--warn`). `.check-chip.warn` (`#fff4e0` / `--warn`). `.check-list li.warn` (`#fff8eb`, `#7a4a00`, ⚠). Dialog: the existing "check before ordering" question (`dialog.pod-ask` `:2471-2475`; two buttons, one `.btn-primary` at most (DS §4 rule 2); copy which of «ارجع أصلّح» / «أضف للسلة برضه» is primary, and their order, from `editor.js:8317-8322`). Lines in the dialog: one `<li>` each, 13-14px, max three then «و{n} حاجة تانية». |
| 6 | bizcards, photo vs logo, AR 360 | Frame A: switch row disabled: tick line with `opacity .5` and `cursor: not-allowed` (the `.chip-radio.is-off` look, `styles.css:833`), plus the line in `--ink-2` under it (not `--ink-3`). Frame B: tick on, line below as `.muted.small` `--ink-2`; the logo gets the part C tint. Both in `.float-bar`'s properties row; touch row 44 px. |
| 7 | bizcards, Gloss layer, desk AR 1366 | Docked panel `.props-dock` / `.panel` (≥ 1200: `styles.css:1863`, `:1942-1945`), sections `.panel-section` (`:199-201`, h3 13px `--ink-3` uppercase: in Arabic no capitals, fine). Switch as chips in `#method-field` (`editor.html:332`, `editor.js:4757`). Meter: part E inside its own `.panel-section`. Check list: `#check-legend` + `#check-list` (`editor.html:371-372`). The canvas is always left to right (`.stage`, `styles.css:171`) and never mirrors; the dock's side borders are physical today (`styles.css:1896-1897`, DS §5 row 22), so copy the editor's RTL screen as it looks now. |
| 8 | bizcards, Back tab, EN 1366 | Same, mirrored by the page (`dir="ltr"`). Greyed chips in the panel: part A. Back tab = `.side-tab.active` in `.side-tabs`. Layer stays Gloss (chip chosen). |
| 9 | foldedcards, Cover, AR 360 | Tabs `.side-tabs` Cover / Inside (`styles.css:176-181`); Inside tab shows the one-line reason as `.muted.small` `--ink-2` under the tabs (pill hidden on that tab). Fold band on the right edge: part D (fold). Title in the band: red dashed outline (`editor.js:1048-1056`). Check chip red. List error item. `FOLD_OPTION` chips «بيتفتح» `.chips`. |
| 10 | foldedcards, desk EN 1366 | Panel as pic 7. Paper chips: swatches/chips `.swatch` / `.chip` with Pearl shimmer and Kraft in part A (swatch version uses the `.swatch.sold-out` look `:1521-1523`, but **no diagonal stroke**: a stroke means sold out; use the dashed ring + tag, part A). Switch as chips. Fold band on the left: part D. Meter at warning (E, amber). One option row only «No gloss / Cover». |
| 11 | bizcards, preview, AR 360 | Frame A: `.pv-box` full screen (`styles.css:544`), `.pv-head` with `.side-tabs.pv-tabs` (`editor.html:444`); new «لمعة» tab = one more `.side-tab`; inside it the three views as a second `.side-tabs` (as `#pv-sides`, `preview.js:944`), Artwork · Gloss only · Gloss over artwork; guide line `.muted.small` `--ink-2`. Frame B: the 3D view as today; sheen is the renderer's job (no DS part). Make the new tab and the view tabs `min-height: 44px` on the phone. |
| 12 | bizcards, proof, EN 1366 | `.proof` > `.proof-sides` > `.proof-side` (`proof.css:30-31`, radius 10, border `--line`, padding 10); `.proof-pics` holds the three views (auto-fit 120 px columns; captions `.proof-cap` 11.5px / 700 `--ink-3`: known small, keep). `.proof-art-box` 200px, `#f1f3f6`; the **gloss-only** view sits in the **same box** as the others. Guide line = `.muted.small`. Ticks: two `.approve-check` rows (`proof.css:86-87`) in one `.approve-box` (`:85`, dashed top border), both `accent-color: var(--ok)`. Then `.btn-ok`-style approve button as today (`proof.css:115`) and `.approve-status` (`:102-103`; blocked `--bad`, `styles.css:1570`). |

Phone buy bar, price and «أضف للسلة» in pictures 2-6, 9, 11: unchanged `.panel-foot` (`styles.css:464-476`, `:1092`, `:1734`).

## 2. New parts

Rule for all: existing tokens only; Arabic and English are the same shape (logical properties; the **canvas never mirrors**); 44 px touch on a phone; weights 400 and 700; text at 12px or more.

### A. Greyed option chip with its reason tag (`.chip.gloss-off`, proposed (task 2026-12-05-raised-gloss))
- Nearest: `.chip.sold-out` (`styles.css:1524-1525`).
- Look: same bg `#f3f4f6`, dashed border `--line`, `cursor: not-allowed`, `aria-disabled="true"`, tap shows the why-line as a toast (as `editor.js:4828`). **No line-through** (that means sold out) and **no diagonal stroke on swatches** (same reason): use text `--ink-2` at normal weight (not `--ink-3`), so it still reads.
- Tag: `.gloss-tag` after the chip text, 12px / 400, radius 999, padding 2 × 8, pair from §1.2 neutral: bg `#eef1f6`, text `#2b3140` (about 11:1); `margin-inline-start: 6px`. Wording «مش مع اللمعة» / "Not with gloss". The tag is the second sign (colour is not alone: dashed border + word).
- Why-line under the group: 13px / 400 `--ink-2`, `line-height: 1.5`; `role="status"` when it changes.
- Swatch version (paper colours): same ring look with the tag moved into the `title` / `aria-label` and the why-line; ring dashed `--line` 2px; no stroke.
- Sizes: chip radius 8, 13px, wraps to two lines at 360 (the tag may drop under the label); height 44 on phones, 36 on desk (as the editor's chips).
- RTL / LTR: tag at the end of the text via `margin-inline-start`; nothing physical.

### B. Gloss layer: faded print ghost and the pill's second half
- Nearest: ghost `editor.js:1640` + `#method-pill`.
- Ghost today is full strength. For the Gloss layer the print must read as a backdrop: draw it at 35% opacity (`globalAlpha .35` at `:1640`); this is a change to the ghost for gloss only (embroidery keeps today's look). **Conflicts with UX spec §4.2 only in that it says "fades to ghost" as if existing.**
- Pill: reuse as is, halves «طباعة» · «لمعة», no price on the half (the price is on the option chip; if shown, `.mp-price` 12px / 400).

### C. Gloss tint (glossed elements) and the gloss mark
- Nearest: red problem outline (`editor.js:1048-1056`), print-edge dashes, `.pill.review` violet pair (`review.css:5`: `#f3e8ff` / `#6b2fb3`, §1.2 "violet"). **No new colour: gloss uses the existing violet `#6b2fb3` / `#f3e8ff`.** Violet is not used on the editor canvas today (accent orange = actions, red = problems, green = safe, blue = bleed, grey = trim).
- Contrast (WCAG): `#6b2fb3` on white 7.83:1, on `#f3e8ff` 6.64:1; on `#171a21` black card only 2.7:1, so the white halo below is required.
- Three signs, never colour alone:
  1. **Fill with hatching:** 45° stripes, line 1.5px `#6b2fb3`, gap 4px, over a flat tint `rgba(107,47,179,.16)`.
  2. **Outline:** solid (not dashed: dashed = problem or zone) 1.5px `#6b2fb3` hugging the element's shape (follows a glyph box for text, the solid shape for a logo), with a **white halo 1px outside it** (`rgba(255,255,255,.95)`).
  3. **Gloss mark:** a small four-point sparkle, 16 px, in a white circle with a violet 1.5px ring, on the element's top `inset-inline-start` corner (not selectable; no touch need). On a phone at 360 hide it on elements narrower than 28 px.
- Visibility: on dark art the white halo carries it; on light art the violet carries it; on coloured art both are there (white or violet always contrasts: between them the edge is 7.8:1), and the stripes keep a shape even where both blend. The hatching is opposite (-45°, grey) for no-gloss zones (D), so the two never look alike.
- Print layer when gloss is on: same tint at 100% (it tells the customer where the shine will be), with a "Gloss" badge only on hover or select on desk.
- Gloss-only shape or text: same tint, outline dash-dot is **not** used; add the label «شكل لمعة بس» in the layer row (G) and the sparkle mark is replaced by a small "no ink" ring: 16 px, empty violet circle with a diagonal line.
- Canvas is left to right in both languages: nothing mirrors; the mark's corner uses canvas left (it is on the canvas, not in the page).
- Preview and proof use the same signs only on the "Gloss only" and "Gloss over artwork" frames; the "Artwork" frame has none.

### D. No-gloss zones and the fold band (on the canvas)
- Nearest: print edge and safe line (`editor.js:1032-1046`); legend swatch `.lg`.
- Fill: -45° grey hatching, 1px `rgba(70,74,82,.6)` (the print edge's own grey), gap 5px; on a dark surface `rgba(255,255,255,.8)` (same rule as `:1043-1044`). No tint.
- Edge band: the hatched strip between the trim and the margin ({mm} from the product's safe line); fold band: 6 mm from the fold edge on a one-panel cover (ruling 1), on the left edge when opens «من الشمال / from the left» and on the right otherwise (`editor.js:1557-1561`; canvas coordinates are left to right).
- Label: «طيّة» / "Fold", «حافة» / "Edge" etc. as a white pill `#fff`, 1px `--line`, radius 999, text 12px / 700 `--ink`, drawn on the canvas at the zone's centre (rotated 90° on a narrow band); shown when the Gloss layer opens, then fades (0.2 s, not under reduced motion); the legend keeps them.
- Violation: the element gets the red dashed outline (`editor.js:1048-1056`) and the zone is also outlined red dashed. Nothing is moved for the customer.
- Sizes (estimate; a card is 89 × 51 mm, about 3.7 px per mm at 360 and about 7 px per mm at 1366): 3 mm edge about 11 px at 360 and 21 px at 1366; 6 mm fold about 22 px and 42 px. At 360 the label may sit just outside the card if the band is under 24 px.
- Legend: one more `li` in `#check-legend` (`editor.js:5866-5869`): `.lg.lg-nogloss` = 22 × 10 px hatched swatch, text «ممنوع اللمعة هنا» 12px `--ink-2`; and `.lg.lg-gloss` = violet hatched swatch «لمعة» (the legend must name the gloss tint too).

### E. Coverage meter
- Nearest: `.quality` text pair (`styles.css:215-218`) + the track and fill of `.up-track` / `.up-fill` (`admin-uploads.css:29-30`, dashboard CSS, copy the values, do not load that file).
- Shape: card with a text row and a bar. Container: white, radius 12, shadow `0 2px 10px rgba(16,24,40,.12)` (the pill's), padding 8 × 12, at the **bottom of the stage on a phone** (above the buy bar, not floating over the canvas, so it does not fight the pill at `top: 60px` or the overview at `top: 112px`) and as a `.panel-section` in the dock on a computer. Text 13px / 700 `--ink` "Gloss covers 18% of the card" + a tag.
- Bar: height 10px, radius 999, track `#e3e6ec`; fill from `inset-inline-start`; two small ticks on the track at {warnAt}% and {stopAt}% (1px `--ink-3`, height 14px) so the thresholds read as values.
- States: fine = fill `--ok` (`#138a4a` on `#e3e6ec` 3.49:1, non-text 3:1 passed); warning = fill `--warn` (`#b26b00`, 3.32:1) + tag `#6b4a00` on `#fff1c2`; stop = fill `--bad` (`#c62828`, 4.45:1) + tag `#9b1c12` on `#fde4e1`. Tags carry words «تمام» / «لمعة كتير» / «لمعة كتير أوي» so colour is not alone. Loading: «—» and an empty track.
- RTL: fill grows from the page's start edge (`inset-inline-start: 0`), so it grows right to left in Arabic; the percent uses Arabic digits (`POD.num`, with ٪).
- Not a control: no 44 px need; if tapping it opens the list, the whole card is 44 px high.

### F. Switch «اللمعة على ده» on the selected element
- Nearest in the shop: tick line `.check` (`styles.css:~337`) or `.btn.active` toggle (`:77` region). The only real on / off switch is `.rd-switch` (`admin-library.css:56-63`), which is dashboard CSS and not loaded in the editor.
- Recommend: the `.rd-switch` look rebuilt as a shop tick line is a new component; **cheaper: use the `.check` line** (native box, `accent-color: var(--ok)`) in a 44 px row. Disabled: `opacity .5`, `aria-disabled`, with the why-line beneath in `--ink-2`.

### G. Layer row marks (twins, gloss-only)
- Nearest: `.layers li` (`styles.css:221-224`) + `.na-tag` look. Add a 12px tag at the end: «لمعة» (violet pair `#6b2fb3` on `#f3e8ff`, 6.64:1) on linked twins, «شكل لمعة بس» on gloss-only. Row 44 px high on phones (`:1959`).

### H. Three-view gloss proof and second tick
- Reuse `.proof-pics` / `.proof-pic` / `.proof-cap` / `.proof-art-box` (`proof.css:32-45`) three times per glossed side; captions Artwork · Gloss only · Gloss over the artwork. Gloss-only frame: white `#fff` art on `#f1f3f6`? **Use the violet hatched fill on white** (C) so empty areas read as nothing. The guide line `.muted.small` under the three.
- Second tick: another `.approve-check` in the same `.approve-box` (`proof.css:85-87`), identical look and 44 px row; the error line for a missing tick is the existing `.approve-status.blocked` (`styles.css:1570`) with `role="alert"`.

## 3. Do not (a pattern exists)

- Do not draw a new toggle, tab bar, chip, tag, pill, dialog or toast: chips, `.side-tabs`, `.method-pill`, `.check-chip`, `.pod-ask`, `.toast` already exist.
- Do not strike through a greyed chip or draw a diagonal line on a swatch: that is "sold out".
- Do not use the orange accent for gloss (accent = actions), red for anything but problems, green or blue (they are the safe line and bleed), or pink (`#e64980` is a moving-area one-off).
- Do not use a dashed line for gloss: dashed already means trim, safe line, problem or zone.
- Do not add a dark theme or `color-scheme: dark`; do not use weights 500 / 600 / 800.
- Do not put reasons or help text in `--ink-3`; do not go under 12px except the existing `.proof-cap` (11.5px, keep as is).
- Do not make the meter a new bar style if the track and fill above fit; do not put it over the canvas on a phone.
- Do not mirror the canvas, the hatching or the zones for Arabic; only the page chrome mirrors.
- Do not invent a second preview window or a second proof page; add a tab and three frames.
- Do not hard-code a number in a picture except as a value ({n}, {mm}, {pct}); sample numbers carry the "sample numbers, not a quote" note outside the screen.
- Do not use `.rd-switch` (dashboard-only CSS) or `.na-*` parts in the shop editor.

## 4. Conflicts between the UX spec and the design system

1. Spec §4.2 "Print as a faint ghost": today's ghost is not faded (`editor.js:1640`), so a fade is new work (B).
2. Spec §3 puts the pill "next to the check chip": in code it is under the side tabs at `top: 60px; inset-inline-start: 8px`; the check chip is at `top: 8px; inset-inline-end: 8px` (`styles.css:1770`, `:1996`).
3. Spec §4.1 "chip dashed, not struck through": correct, but `.chip.sold-out` struck-through must be overridden, not reused as is (A).
4. Spec §4.2 switch «اللمعة على ده»: no on / off switch exists in the shop (`.rd-switch` is dashboard-only); use a tick line (F).
5. Spec §4.3 "amber meter": the editor's amber pair is under 4.5:1 for text (3.86:1); use the §1.2 tag pairs.
6. Spec §9 says "touch targets 44 px on a phone": most editor chips and tabs are 32 to 37 px today (P4 not built); the pictures show 44 and the build file must say which existing ones grow.
7. Spec §4.5 preview «لمعة» tab: `.pv-tabs` already carries five tabs and wraps; a sixth works but each tab is about 32 px high on phones.


## Addendum of 5 Dec, 04:40 Cairo (binding for the redraw)

Design-system specialist. Follows `qa-verdict.md` (G1, G2, findings 3, 18, 23) and `rulings.md` 6 to 11. Where this addendum and sections 0 to 4 above differ, this addendum wins. Existing tokens only; the only values added are named below. Light only, weights 400 and 700, text 12 px or more.

### 1. D2: the fold band (one look)

Decision: the fold band is a **flat fill, no hatch**, with a **dash-dot fold line**. The edge margin stays grey hatch. Flat against hatched is what reads as different at 360 and at 1366; a second hatch would still read as "another edge" (QA 18). The fill is a colour the site already uses (`#e3e6ec`: meter track, `.up-track`).

| Item | Value |
|---|---|
| Width | **6 mm from the fold edge, at the canvas's true scale** (the same px-per-mm the edge band uses: canvas width / product width in mm). Never drawn to a nominal pixel size. At 360 about 22 px, at 1366 about 42 px (ds-check D). |
| Edge margin | the product's own real margin on the other three sides (foldedcards 0.15 in = 3.8 mm; do not fake 3 mm), grey -45 deg hatch as in D. On the fold side the fold band **replaces** the edge band (measured from the trim, not stacked on it). |
| Fill | `#e3e6ec` at 85% opacity (`rgba(227,230,236,.85)`), flat, no hatch, no tint. |
| Fold line | dash-dot, **1.5 px `--ink-2` (`#4a5160`)**, `stroke-dasharray: 8 3 2 3`, `stroke-linecap: butt`, along the fold edge (the trim side of the band, on top of the print-edge dashes, which are not drawn on that side). It is the only dash-dot on the canvas; dashed stays trim / safe / problem. No black, no `#171a21`, no second inner line. |
| Inner edge of the band | none (the fill's own edge). |
| Safe line (green dotted) | not drawn inside the fold band: clip it where it would enter the band. |
| Label | the zone-label pill of D (white `#fff`, 1 px `--line`, radius 999, padding 2 x 10, 12 px / 700 `--ink`, line-height 1.5): «طيّة» / "Fold", centred on the band's length and width, rotated -90 deg, drawn above the band. **It stays on screen while the Gloss layer is open** (the fade of D applies to the edge label only). At 360 the pill may overhang the band by a few px (band about 22 px, pill about 20 px high rotated); that is allowed. |
| Side | left edge when the card opens «من الشمال» / from the left (English), right edge otherwise (Arabic), as `editor.js:1557-1561`. The canvas never mirrors. |
| Stop look (an element in the band, or its tint crossing the fold line) | the element: the existing red dashed outline (`rgba(224,49,49,.95)`, `[4,3]`, 2 px, 3 px outside, `editor.js:1048-1056`); the band: the same red dashed 2 px outline round the band's rectangle; the fill, the dash-dot line and the label stay. The check chip counts it (a band outline is not an extra count). Nothing is moved for the customer. |
| Legend | one more `li` in the check legend: `.lg.lg-fold` = 22 x 10, fill `#e3e6ec`, 1 px border `rgba(70,74,82,.6)`, radius 2, text «طيّة: ممنوع اللمعة» / "Fold: no gloss" 12 px `--ink-2`. |
| Frames | no gloss-only frame, tint or title may cross the band unless the picture is the stop picture. g09 and g09b: band 6 mm (about 22 px at 360), not 16 px. |

### 2. The print ghost under the Gloss layer

**One value on every picture: 50% opacity for the whole print, glossed or not** (`globalAlpha .5` in place of the proposed .35 of part B; 80% is not used anywhere). Test: dark ink `#1a1d24` at 50% over off-white `#f3f1ee` gives ink about `#868887`, about 3.3:1 on the card (35% gave about 2.0:1: too faint for an 8 pt phone number). Rule for glossed elements: their own print is at the same 50%; the tint and hatch sit on top as drawn in C (hatch lines 1.5 px every 5.5 px leave about 70% of the glyph visible). Nothing glossed is allowed under 12 pt without the existing warning (g05 line), so the hatch never has to carry an 8 pt line. QA checks the redrawn g03 and g09: the unglossed phone number at 8 pt must be readable at 360.

### 3. g11b: the raised shine in the 3D preview (copy these values)

- **The parts keep their own colours, 100%.** No fade, no grey, no film, no filter on the ink (the silver emboss filters and the 4% film stay removed). The highlight is added on top.
- **Highlight band:** white `#fff`, one band across the card at **30 deg from vertical** (leaning to the right, the same in Arabic and English), **width 8% of the card's width** measured across the band, soft edges: `linear-gradient` across the band `transparent 0%, rgba(255,255,255,.70) 50%, transparent 100%`; the band centre at 58% of the card's width in the picture.
- **Clipping:** the band is painted only inside the glossed shapes (an alpha mask of the name, the logo disc and the gloss-only border). The three light up together at the same place; matte parts (subtitle, phone, photo, paper) get nothing.
- **Raised edge on each glossed shape:** 1 px rim `rgba(255,255,255,.9)` offset (-1, -1) (top-left) and 1 px soft shadow `rgba(0,0,0,.15)` offset (+1, +1), blur 0.5 px (bottom-right). Rim and shadow show on every glossed shape, with or without the band over it.
- **Gloss-only border (no ink):** shown only by rim, shadow and the band; its fill is clear (no violet, no grey). It must read as a raised line on the off-white card (the shadow carries it).
- No violet in this frame: violet marks the editor; the real gloss is clear (QA 13).
- Same sample card as the editor (QA 10): photo, logo, name, border.
- Mirroring: the card art keeps its own direction; nothing flips between the AR and EN pictures except the page chrome.

### 4. Part H and the proof (ruling 9 recorded; supersedes "Gloss-only = violet hatched fill" in C and H)

- "Gloss only": **solid shapes in the gloss violet `#6b2fb3`** (filled logo disc, filled letters, the border as a filled line) on white `#fff`, inside the same `.proof-art-box` (`#f1f3f6`). Nothing hatched. The photo is absent.
- "Gloss over the artwork": the editor's tint: 45 deg hatch (1.5 px `#6b2fb3`, 5.5 px period) over `rgba(107,47,179,.16)`, 1.5 px solid violet outline **hugging the glyphs exactly** (QA 23: no offset double), 1 px white halo outside it.
- "Artwork": no gloss signs.
- **The sides stack in one column when a gloss proof shows** (`.proof-sides:has(.gloss-proof) { grid-template-columns: 1fr }`); the three views in one row `repeat(3, minmax(0, 1fr))`, one column at 560 px or less. The side's name ("Front" / "Back", «الوش الأمامي» / «الوش الخلفي») goes **above** its group (QA 31). Captions stay `.proof-cap` (11.5 px / 700 `--ink-3`, the one known exception).
- Two ticks in one `.approve-box`, 44 px rows; the proof summary gets the two new fields of QA 11.

### 5. Layer-row tags (the name must stay readable)

Tag on its own second line, under the name, inside the row; the row grows; the name keeps at least 10 characters before it ellipsizes.

```
.layers li .l-name   { display: flex; flex-direction: column; align-items: flex-start; gap: 2px; flex: 1 1 auto; min-width: 0; }
.layers li .l-name .l-text { max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; min-width: 10ch; }
.gloss-ltag { flex: none; font-size: 12px; font-weight: 700; line-height: 1.5; padding: 2px 8px; border-radius: 999px; background: #f3e8ff; color: #6b2fb3; white-space: nowrap; }
.layers li { min-height: 44px; } /* phones, as styles.css:1959 */
```
The designer maps `.l-name` / `.l-text` onto the real row markup; the handle, lock and delete icons keep their columns. Wording of the tags is the UX designer's («لمعة», «شكل لمعة بس» / "Gloss", "Gloss-only shape").

### 6. Which CSS wins, one list for both designers this round

| Part | Value to use |
|---|---|
| Outline halo | white `rgba(255,255,255,.95)`, **1 px outside** the 1.5 px violet line (B's 3.5 px stroke on the line; A's 2.5 px at 1.75 offset is wrong) |
| No-ink mark | **one ring** (16 px disc, 1.5 px violet ring) with one diagonal slash (A); no inner ring |
| Sparkle mark | 16 px white disc, 1.5 px ring, four-point star (identical in A and B, keep) |
| Why-line | 13 px / 400 `--ink-2`, line-height 1.5, **no ⓘ**, `role="status"` |
| Tags (`.gloss-tag`, meter tag, layer tag) | 12 px, **line-height 1.5**, padding 2 x 8, radius 999, **`white-space: nowrap`, `flex: none`**; the meter tag never drops under the text (the text wraps instead) |
| Greyed swatch ring | **2 px dashed `--ink-3`**, no opacity, no wash, no diagonal stroke (`.swatch.gloss-off::before { content: none }`); the why-line names the papers (QA 22). If QA's 3:1 is still missed at `--ink-3`, the ring is `#6b7280` as QA proposes: one value on both sets |
| Meter | A's structure (`gap: 8px`, no margins on the track), ticks at 30% and 50%, tag pairs of 1.2 |
| Chips and swatches at 360 | every gloss chip and the Print / Gloss chips `min-height: 44px` (A's rule); swatch hit area 44 x 44 |
| Toast action «تراجع» | `min-height: 44px` at 820 px or less; toast `left/right: 8px` in both languages |
| Greyed chip | `.chip.gloss-off`: no line-through, `--ink-2`, dashed `--line` border, tag at the end |
| Gloss-row chips | name over price (3 columns, 44 px) on the phone for the gloss row only; every other row flows like the real chips (price on the same line); the lamination row looks the same in g01 and g02 |
| Matte lamination chosen | no price on the chip («included»), as g02 |
| Hatch | violet 45 deg, 1.5 px line, 5.5 px period, tint `rgba(107,47,179,.16)`; grey -45 deg, 1 px `rgba(70,74,82,.6)`, 6 px period (identical today; keep) |
| Zone label | white, 1 px `--line`, 999, 2 x 10, 12 px / 700 `--ink` (identical; keep) |
