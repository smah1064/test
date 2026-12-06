# Lot `qa-` (#343, the QR code tool): S1 to S7 and S10 (Arabic, 360 first; S10 at 1366)

## Re-shoot (one command)
```
cd /home/user/test/docs/uiux/work/2026-12-06-qr-tool/mock && NODE_PATH=/opt/node-tools/node_modules node qa-build.js && NODE_PATH=/opt/node-tools/node_modules node qa-shoot.js
```
`qa-build.js` opens the REAL `public/editor.html` (real markup, style sheets, fonts and `editor.js`) through `qa-serve.js` (read only, port 4860; `/api/products` is built from `src/products.js`, other `/api` calls answer 404), puts the sample design on the real canvas, puts the new parts in, then freezes the page as static HTML (scripts out, canvases turned into pictures, the real sheets still linked from `public/`). `qa-shoot.js` shoots 2x PNGs into `img/` and runs the checks (`mock/qa-checks.json`). To click around: `node qa-serve.js`, open `http://127.0.0.1:4860/mock/qa-s3.html`.

## Pictures (`img/`, 2x; phone 360 x 780)
| file | shows |
|---|---|
| `qa-s1-ar-360` | S1: «المزيد» on an empty business card, new row «كود QR» (third, after «مكتبة») |
| `qa-s1-ar-360-hint` | S1 hint: empty design, sheet closed, `qr.hint` on the `.stage-hint` pill |
| `qa-s2-ar-360` | S2: «الكود يفتح إيه؟», five rows (مكان على الخريطة، واتساب، جهة اتصال، لينك، واي فاي), Sara's card behind |
| `qa-s3-ar-360`, `-scrolled` | S3 WhatsApp, valid, `01001234567`, focus ring on the number box; scrolled to «ضيف الكود» |
| `qa-s3-ar-360-error` | S3 error: landline `0225551234`, `qr.wa.bad`, dashed empty tile, button off |
| `qa-s4-ar-360` | S4 Location on the wedding invitation, short link pasted, code of 29 modules |
| `qa-s5-ar-360`, `-scrolled` | S5 Contact card (Arabic name), «املا من كلام الكارت», three boxes, 49-module code |
| `qa-s6-ar-360`, `-shown`, `-scrolled` | S6 Wi-Fi on the menu stand: password hidden (اظهر) / shown (اخفي) / scrolled to the plain note and button |
| `qa-s7-ar-360` | S7 Link, 150-byte link (49 modules, 1 px squares), `qr.check.dense` row |
| `qa-s7-ar-360-long` | S7 refusal: 223-byte link, `qr.link.long`, dashed tile, button off |
| `qa-s10-ar-1366` | S10: docked form (tile 120 px), the code on the card with its clear-zone outline, handles, rail tool «كود QR» |

## Checks (`mock/qa-checks.json`, all 15 pictures pass)
- Sideways scroll: `scrollWidth` 360 on every phone page (1366 on S10). No inner scroller wider than its box.
- Targets: every new tappable thing (rows, «اظهر»/«اخفي», «املا من كلام الكارت», main button) at least 44 px (smallest 44); boxes 48 px high, 16 px text, on every page.
- Smallest new text 13 px. Today's own text under 12 px (tool labels 10.5, top-bar sub-line 11, S10 rail labels 11) is the editor's and is listed in the json, not changed.
- No word broken across lines in the new parts (links are left-to-right spans and wrap anywhere by design: see 3 below).
- Code tile squares: 25 -> 2 px = 66, 29 -> 2 px = 74, 49 -> 1 px = 57 (S5, S7), dock 25 -> 3.5 px = 115.5. Always a multiple of 0.5 css px = whole device pixels at 2x; the svg uses `shape-rendering: crispEdges`.
- Focus ring (2 px accent, the real `input:focus` look) on one box per form picture.
- Contrast of new text on its ground: lowest 5.01 (white on the accent button); error red, amber row and grey lines all above 4.5.
- No English on the Arabic pages except left-to-right values and the brand letters «QR». No console errors, no failed request.
- I opened every picture and looked: right-to-left, chevrons point left, tile at the right (start), numbers and links left-to-right inside their boxes, nothing cut or overlapping.

## The codes are real
`mock/qa-lib.js` `qr(text)` uses `public/vendor/qrcode-generator-1.4.4.js` with `stringToBytes = stringToBytesFuncs['UTF-8']`, level M, drawn as one vector path of runs with the 4-module border inside the tile. Texts: `https://wa.me/201001234567` (25), `https://maps.app.goo.gl/AbCdEfGhIjKlMn9` (29), contact vCard 3.0 with the Arabic name (49), `WIFI:T:WPA;S:CafeNile;P:nile2026;;` (29), the 150-byte link (49). The S10 code is a fabric path (vector) on the real canvas. All data invented (`example.com` style).

## Shared snippets for the other lot
`mock/qa-lib.js` (`qr`, `fitK`, `ICON.qr/place/whatsapp/contact/link/wifi/chev`, `ICON.rail(k)`), `mock/qa-words.js` (the Arabic words used), `mock/qa.css` (N1 `.qr-live .qr-tile .qr-line`, N2 `.secret-row`, form rules, `.is-focus`), `qa-build.js` functions `openEditor`, `addTexts`, `freeze`, `SARA` / `INVITE` / `CAFE` designs (note: class `.empty` clashes with the site's own `.empty`: use `.is-blank`).

## Missing words, deviations (what I did instead)
1. **Missing words:** none invented. `qr.change` («غيّر الكود») is used on the S10 floating bar in place of today's «اختار الكل» label; the rest are in §3. A short error line for a wrong landline uses `qr.wa.bad` (the spec's only phone error). The hint, rows and notes are as §3.
2. **S7 «new larger minimum»:** the spec has no persistent line for it (`qr.check.small` is the resize message with {cm}), so it is not drawn; the density row `qr.check.dense` is.
3. **Link line:** the plain-words line cuts the 150-byte link at 70 characters with «…» (as `importInfo`); the link, a left-to-right span, breaks anywhere inside, never a word of ours.
4. **Heights:** the sheet scroll is 281 px. WhatsApp's two boxes + button need about 350 px, so it scrolls about 70 px (the spec guessed 20): hence the `-scrolled` pictures. The tile + line stay pinned at the top as ds.md says.
5. **Dense warning row** sits under the box's help, not in the pinned block (pinned it would eat half of the 281 px). S6's plain note (`qr.wifi.warn`) uses the same amber row look.
6. **Fill-from-card button** sits under the pinned tile, above the name box (so the first box is not directly under the tile on S5 only).
7. **Hint** (`qr.hint`) is the real `.stage-hint` pill raised 62 px (bottom: 62px) so it does not cover «معاينة حية» and undo buttons; position is my choice.
8. **Chooser** has no "current type" state drawn (M1 is in `qa.css` as `.more-row.current`, unused). The tool row on form screens shows today's row (no strip), as the editor shows it with no selection.
9. **Sample design words** («دعوة فرح»، «مريم وكريم»، «كافيه النيل»، «مصممة جرافيك») are the customer's own text on the design, not editor wording. Invisible direction marks keep the editor's own «لسه مكتوب نص تجريبي» check quiet on the name.
10. **Computer picture:** the code sits on the card with the clear-zone guide (N3, dotted grey, 4 modules out) and the selection handles; the legend row in the check list is not drawn (S8 is the other lot's). Check chip reads today's «جاهز للطباعة».
11. Pixel-true: S1 equals `img/today-bizcards-more.png` apart from the 780 px screen height (today's was 740) and the new row.

## Coordinator's three points (done)
1. `qa-s3-ar-360-error`: «+971» is now wrapped in `<bdi dir="ltr">` and reads +971. **Build rule:** every number, link, e-mail, network name and country code inside an Arabic sentence (lines, errors, help, warnings) must sit in its own `<bdi dir="ltr">` (the `qa-build.js` `fill()` does it for the `{link} {phone} {name}` places; `field()` does it for `+digits` in error text).
2. Clipped size label: it was the mock (my hand-opened sheet left the canvas at "whole item" zoom, narrower than its label). Fixed: the build now clicks the editor's own `#zoom-print` after opening the sheet; re-shot S3, S4, S5, S6, S7 (all checks pass). Compared with today's real editor (text sheet open, same products, 360 px): the label is complete on the stand («١٠٫٥ × ١٤٫٨ سم» with «سم»).
   - **Today's own faults seen:** `invitations` at 360 px: the label above the print area reads only «١٣ × ١٨٫٢ سم», with no «منطقة الطباعة» (same in the real editor). With a sheet open the editor shows the card small (about 70 px wide on the invitation); not changed.
   - On the stand the real editor also shows its own «شوف القطعة كلها» button when zoomed to the print area (now visible on S6/S7 as it is today).
3. S10 code size (rule 11): code = 25 modules (`https://wa.me/201001234567`, level M). Minimum = max(2.0 cm, 25 × 0.5 mm = 1.25 cm) = 2.0 cm; default on adding = 2.0 × 1.3 = **2.6 cm**. Drawn: dark squares **2.6 cm** (0.104 cm a module), with the 4-module border (33 modules) **3.43 cm**. Same card for S8:
   - Card: «كروت شخصية», 9 × 5.5 cm print area, canvas space 500 x 600 where the print area is x 70..430, y 220..440 (40 px = 1 cm). All objects have origin at the right edge or centre as listed; texts are right-aligned, right edge x = 408, centre y given:
     - «سارة أحمد»: Cairo 700, 30 px, y 262; «مصممة جرافيك»: Tajawal 400, 17 px, y 300; `0100 123 4567`: Tajawal 400, 15 px, y 378; `sara@example.com`: Tajawal 400, 14 px, y 402 (colour #16181d; invisible direction marks after each text keep the "sample text" check quiet).
   - Code: centre at canvas (165, 330) = 2.375 cm from the print area's left edge, 2.75 cm from its top; dark squares x 113..217, y 278..382; white clear zone and the dotted grey guide (1 px, dash 2/3, `rgba(70,74,82,.6)`) x 96..234, y 261..399. Selected, 4 corner + 4 side handles (real fabric look). Floating bar: delete, down, up, copy, «غيّر الكود». Zoom: `#zoom-fit` on 1366 x 800. Code in `S10` = `qa-build.js` block "S10"; helper `qr(S.wa)`.

## Ruling 8 item 2 (S6 warning in view)
`qr.wifi.warn` (same words, same amber row) now sits directly under the password box, above `qr.wifi.passHelp`, so it is fully in view on the first screen in `qa-s6-ar-360` and `-shown`. To make room (the sheet's scroll is 281 px) S6 only uses a tighter form (`.qr-form.tight`: field gap 10 px, pinned block 6 px under) and a 55.5 px tile (1.5 px squares, still whole device pixels) instead of 74 px. `qa-s6-ar-360-scrolled` shows the rest down to «ضيف الكود». All checks pass again. Missing in the table above: row 5 now reads "S6's note is under the password box".
