# Design-system check (before drawing): «شوفه في مكانك» (#323)

Design-system specialist, 5 Dec 2026. Read: brief, ux-spec, rulings (rulings win), `design-system.md`, and the code below. Line numbers are today's; `styles.css` = `public/css/styles.css`.

## Verdict: 4 small new parts, none with a new colour or size

Every colour, radius and size below is already in the code. The parts are only *new combinations*, to be added to `design-system.md` as "proposed (task 2026-12-05-view-in-your-room)" once the designs are approved:
- **N1 camera layer**: scrim pill + scrim chip bar + 44 px close (over the camera picture). Reason: `.fly-close` (30 px, grey on `--bg`, `styles.css:409`) and `.chip` on its own are not readable over a live picture.
- **N2 label pill**: white `.94` pill, 12 px 700, for the size-line labels in 3D and the labels of known-size things in the room. Reason: text on a 3D picture or drawing needs its own ground.
- **N3 room drawing**: one SVG component, palette from existing neutral tokens (item 9).
- **N4 progress bar**: promote `.ph-progress` (`photos.css:121-122`, page-only today) into `styles.css`. Reason: the window has only a spinner (`.pv-loading`, `styles.css:565`).

Everything else reuses: `.btn`, `.chip`, `.swatch`, `.notice`, `.side-tab`, `.check`, `.muted.small`, `.share-dialog`, `.share-link-row`, `.card`, `.spinner-sm`, `POD.toast`. Light only (no dark mode, Decision D1). No rule uses `left`/`right`: logical properties only (rule 5).

**Facts from the code that change the spec's assumptions**
- The window footer is `.pv-foot` (`styles.css:570-571`; `editor.html:462-468`, `design.html:125-128`): hint (`flex:1`), `.check` tick, `.btn.btn-sm` download. The colour notes (`pv.proofNote`) are written into `#pv-hint` (`preview.js:1083`), so that slot is one muted line today.
- Window failure today is a plain `<p class="muted" style="padding:40px;text-align:center">` (`preview.js:1170`); loading is `.pv-loading` = `.spinner` + `pv.loading` (`preview.js:1088`). No bar, no retry.
- On `/design`, size chips show the label + `POD.sizeNote` (`+٥٠ ج.م`, `design.js:461`, `common.js:492`). `size.extra` is the editor's note line (`editor.js:5942`), **not a chip label**: the choices row must use `sizeNote`.
- The phone rules that make chips 44 px and swatches 40 px (+44 hit area) are scoped by id: `#dp-sizes .chip` (`styles.css:2074`), `#pp-swatches, #dp-colors` (`:2056-2066`). Inside `#pv` they do not apply: the build adds the window's own ids to those selector lists (same values, no new ones).
- The share window (`.share-dialog`, `styles.css:659-666`) is only in `editor.html:~410`; `design.html` and `product.html` have no copy.
- `--ink-3` is already `#646b7a` in the code (P1 applied). `.btn` measures about 40 px, `.btn-sm` about 32 px: every button here gets `min-height: 44px` on phones (rule 4).

## The 13 pieces

**1. Buttons.**
- Window footer: `.btn.btn-primary` (`styles.css:93-99`, `:103`), not `-sm`; the window's one decision besides «حفظ الصورة» (`.btn-sm`). Phones: let `.pv-foot` wrap; AR button on its own row, `.btn-block`, `min-height:44px`. Icon: a 16 px outline cube/room, `stroke="currentColor" stroke-width="2"`, as `#dp-preview` has (`design.html:76`), gap 8 (`.btn`'s own).
- `/design`: second button beside `#dp-preview`, plain `.btn.btn-sm` white like `.dp-3d` (`styles.css:737`; `.btn-primary` is already `#dp-add`, rule 2: one primary per decision). Put both in one row at the same corner (the corner is `position:absolute; inset-inline-start:14px; bottom:14px`; two absolute buttons would overlap); `min-height:44px` on phones; icon 16 px like its neighbour.
- `/product`: plain `.btn.btn-block` under the `.pp-photo` card (`styles.css:920`), 44 px, same icon; not inside the card (`.pp-edit-this`, `:2250`, already sits there).
- Do not invent: a green, dark or gradient button, an emoji (emoji are only on `.pp-choice-icon`), a second primary on `/design` or `/product`.

**2. Sub-line (B, C phone).** `<p class="muted small">`, 13 px, centred under the button, on the page or card white. On the `.dp-stage` gradient `--ink-3` is **4.48:1** at `#e8ebf0` (fails); inside that card use `--ink-2` (6.66). On white `--ink-3` = 5.35.

**3. Loading with bar and %.** No bar exists in the window. Use `.pv-loading` (centred, 600, `--ink-2`, 6.72:1 on `#e9ecf1`) + the `.ph-progress` recipe (10 px high, pill, track `#eef0f3`, fill `var(--accent)`, `transition: width .3s`; markup `photos.html:154` with `role="progressbar"` + `aria-valuenow`, `photos.js:1323`) = N4. Width `min(240px, 70%)`. Keep the spinner until a real percentage exists. Percent in the page's digits (`POD.num`); `ar.loading` text 14 px. Fill vs track is 4.39:1 (non-text needs 3:1). Reduced motion: no width transition.

**4. Inside the camera (Android).** Only N1 is allowed over the picture; never `.chip`, `.notice`, `--bg` or grey text bare on the camera.
- **Pill** (hint, placed, size chip, wall lost): exactly `.stage-hint`'s look (`styles.css:198-199`): `rgba(22,24,29,.82)`, white, radius 12 (size chip: pill 999), padding 8 × 14. Text 14 px 700 (size in use; 13 regular is the editor's), line-height 1.5, max-width `calc(100% - 32px)`.
- **Contrast rule** (script): white on `rgba(22,24,29,.82)` over the worst picture = **10.07:1** over pure white, 14.18 over mid grey, 18.44 over black, 11.07 over bright yellow. Floor: scrim alpha ≥ .72 (7.03 worst, still ≥ 4.5). Below .65 it fails (.55 = 3.95). Do not use the accent on the scrim: `#ca3d1a` on the scrim is **2.01:1** (3.68 over black).
- **Wall lost:** same pill, 4 px `border-inline-start` in `#ffd27a` (already the toast's action colour, `styles.css:153`; 7.07:1 on the worst scrim) plus a "⚠" glyph; the words carry the meaning (rule 9). No amber fill: amber text on an unknown picture cannot be checked.
- **Size chips to change size:** `.chip` inside a scrim bar (same rgba, radius 12, padding 6). Inactive: today's white chip, ink text (17.41:1). Active: today's `.chip.active` ink fill + white text, **plus a 2 px white ring** (`box-shadow:0 0 0 2px #fff`), because ink on the worst scrim is only 1.73:1. Height 44, min width 48, gap 8 (the phone rule of `:2074`). Price note inside the chip as on `/design`.
- **✕:** 44 × 44 round, same scrim, white glyph 18 px, `aria-label` = `bar.close`, at the top `inset-inline-end`, `top: max(12px, env(safe-area-inset-top))`. Not `.fly-close`.
- Placement: pills top (size chip) and bottom (hint, chips) with `env(safe-area-inset-*)`; never over the piece's centre. Hint animation ≤ .2 s per step is for transitions; the looping hint must be off under `prefers-reduced-motion` (check pattern `preview.js:1015`); show a static icon then. The model-viewer's own AR overlay must be a DOM-overlay element that takes the page's `:root` tokens: confirm in the build.

**5. Strips ("back from camera", iPhone).** `.notice` (`styles.css:279`: accent-soft, `#8a2b12` 7.77:1) in the flex form of `.notice.shelves-full` (`:2447`: wrap, gap 8, centre) + «بصّ تاني» as plain `.btn.btn-sm` (44 on phones; the footer AR button stays the only accent). Place between `.pv-body` and the choices row. No new strip part. 13 px text.

**6. Errors, offline.** In the view: the pattern of `design.js:36` / `product.js:39`: text + `<button class="btn btn-primary" data-net-retry>` «جرّب تاني» (`net.retry`), centred in `.pv-body` (replace the `<p>` of `preview.js:1170`). `ar.failed` also gets a plain `.btn` «شوفها في أوضة» beside it. Offline text = `msg.network`. On the footer, never a toast (toasts are not for blocking errors, rule 10). Error text 14 px `--ink`, never red-only.

**7. Size lines and tick.** Lines: 1.5 px `--ink-2` (6.72:1 on the view's `#e9ecf1`) with a 3 px white under-stroke so they stay visible on the piece's own picture; end ticks 6 px. Labels: N2 pill (`rgba(255,255,255,.94)` as `.pp-edit-this`, `styles.css:2250`; 12 px 700, `--ink-2` 7.96:1 on white; dimensions in `<bdi>`, Arabic digits via `POD.num`). The tick: `<label class="check">` (`styles.css:378-379`, 14 px) next to `#pv-spin-wrap` (`editor.html:463`), default on; the label line min 44 px high on phones (today's spin tick has no such rule: give both the same).

**8. Choices row.** Size: `.chips` > `.chip` (+ `.active`, `aria-pressed`, `<span style="opacity:.7">` + `POD.sizeNote`) exactly as `design.js:458-464`; sold-out `.chip.sold-out` (`styles.css:1557`). Colour: `.swatches` > `.swatch` (`:233-235`; sold-out `:1554`; light colours get `.is-light`, `design.js:245`). Labels as `.field > label` (13 px 700 `--ink-2`). 44 px rules as in the facts above. Poster frame colours and canvas edges are the same `.swatch`/`.chip` the page uses (`dp-opt-*`, `design.js:245-248`); the mat shows none, its design note is `.muted.small`. Do not make a new chip shape, a bigger swatch, or a price badge.

**9. Tab, room chips, room colours, caption.**
- Tab «في أوضة»: one more `.side-tab` in `.pv-tabs` (`editor.html:451-456`; `styles.css:206-209`, phone 44 px `:1674`). At 360 px the tabs already wrap (`styles.css:554`); the editor can show 7 tabs, so draw the wrapped state. Room chips: `.side-tabs.pv-sides` row (`editor.html:458`; `.pv-sides` `:555`), only for the poster family (two rooms); single-room products show no chip row.
- Room palette (N3), every value a token: wall `var(--bg)` `#f6f7f9`; floor `var(--line)` `#e3e6ec`; furniture fill `var(--tone-neutral-bg)` `#eef1f6` with a 2 px `var(--ink-3)` outline (fill vs wall is only 1.06:1, so the outline carries the shape: 4.99:1); rulers, tile lines, dimension lines `var(--ink-2)` (7.43:1 on wall). The piece keeps its picture, with `var(--shadow)` + a 1 px `rgba(0,0,0,.2)` edge (as `.swatch`, `:234`): a white poster on the wall is only 1.07:1.
- Text: never `--ink-3` on the floor (4.28:1, fails). Labels of known-size things: N2 pill. The customer's own piece label may be `var(--accent)` text only on a white pill (5.01:1; on the floor 4.01 fails).
- Caption (`ar.roomCaption`) and honesty note (`ar.roomNote`): `.muted.small` 13 px under the drawing, two lines, never smaller. Use the existing 13 px, line-height 1.5.
- Do not invent: perspective, shadows on furniture, a photo background, a new beige or wood colour, emoji furniture.

**10. In-app sheet.** `.share-dialog` > `.box` (`styles.css:659-663`; z-index 70 sits above `#pv`, 60), title 18 px, how-to as `.muted.small`, link row `.share-link-row` (`:664-665`, `:2216-2217`: input `dir=ltr`, 13 px) + `.btn` «نسخ الرابط» (`share.copy`), 44 px high; copy as `editor.js:9121-9129` (clipboard, fallback `select()` + `execCommand`) then `POD.toast(t('share.copied'))`. Copy is the sheet's one `.btn-primary`; «شوفه في أوضة» is a plain `.btn.btn-block`. Its markup is copied into `design.html` and `product.html` (main chat). Native `<dialog>` would also work but toasts sit under it (§1.8): not needed here.

**11. QR panel (1366).** A `.card` (white, radius 12, `--shadow`) beside the room: title (17 px 700), the code, `.muted.small` line. Code: `qrcode` vendor (`public/vendor/qrcode-generator-1.4.4.js`, `createSvgTag` `:495`; use `margin: 4` modules, **not** 2 as the warehouse labels do, `admin-warehouse-qr.js:111`), error level M, modules `var(--ink)` on `#fff`, **17.41:1**, never the accent, no logo over it, no tint, no dark card. Size: the drawn square at least **192 CSS px** (preferably 224) *plus* the 4-module quiet zone inside the white; a link of 80-100 characters is about 41 modules (≥ 4.6 px each at 192). Fixed size: it does not follow the room's tap-to-zoom. «اعمل الكود»: `.btn.btn-primary`; making: the same button disabled with `.spinner-sm` (`styles.css:1048`) + `ar.qr.making`, `aria-busy="true"` (`.share-btn[aria-busy]` look, `:2213`). Errors (`tooFast`, captcha, network): `.notice` with `role="alert"` under the button, as `.ask-form-msg`.

**12. «اطلبه بالمقاس ده».** One `.btn.btn-primary.btn-block`, 44 px, in the window footer on `/product` (the page's decision once the window is open); a link, so `<a class="btn btn-primary">`. No price chip beside it; the price is in the choices row.

**13. Colour note.** `<p class="muted small">` (13 px, `--ink-3` 5.35:1 on white) under the view in 3D, room and strips, with the tab's name in `<b>` (700). No tint, no icon, no amber (it is information, not a warning).

## i18n keys the spec reuses (`public/js/i18n.js`)
`msg.network` `:363` · `net.retry` `:368` · `share.copy` `:830` · `share.copied` `:831` · `pv.proof` `:1219` · `pv.proof.make` `:1232` · `pv.drag` `:1222` · `pv.no3d` `:1228`: **all present.** Also present: `pv.3d` `:1196`, `pv.spin` `:1221`, `pv.loading` `:1227`, `pv.proofNote` `:1234`, `net.text` `:367`, `size.extra` `:1011` (note line, see above). No `ar.*` key exists yet (all new).

## Wording check
No supplier / printer-workshop, blanks / production-supplies, cash-on-delivery or "easy returns" wording in the spec. «قبل ما تطلبها» and «اطلبه» are ordering words only; `ar.btnSub` says «بتتعمل مخصوص ليك» as ruled. Poster/mug measurement notes mention "the house" only in internal text, not in customer strings.

## For the two designers
1. One primary per decision: footer AR button (window), «اعمل الكود» (QR panel), copy link (sheet), «اطلبه بالمقاس ده» (`/product` window). `/design` and `/product` pages: AR button is plain `.btn`.
2. Draw every phone control 44 px; chips 44 × 48; swatches 40 with 44 hit area; ✕ 44 round.
3. Over the camera draw only N1 (scrim .82, white 14 px 700). Active chip has a white ring.
4. Room: tokens only (item 9); QR: ink on white, 192-224 px, 4-module white border.
5. Draw the 7-tab wrap at 360 and the window footer wrapped on phones.
