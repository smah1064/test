# Notes, lot `qb-` (#343 QR tool): S8, S9, S11 to S15, Arabic at 360

UI designer, 6 Dec 2026. Mock only, nothing in `src/` or `public/` touched, not committed, no paid tools. Never touched `qa-*`.

## Re-shoot (one command set)
```
S=/tmp/claude-0/s/813987471960/scratchpad/qb; M=docs/uiux/work/2026-12-06-qr-tool/mock
# local copy of the site (scratch data) on 4345, and the mock's own static server on 4346
(cd /tmp/claude-0/s/813987471960/scratchpad/app && PREVIEW_LOCK=off PORT=4345 DATA_DIR=$S/data ADMIN_PASSWORD=pw node server.js &)   # stop by its own pid only
(cd /home/user/test && node $M/qb-serve.js 4346 &)
cd /home/user/test && export NODE_PATH=/opt/node-tools/node_modules
node $M/qb-words-build.js          # words: the spec's table + today's i18n  -> qb-words.json
node $M/qb-art.js                  # the stand's artwork (real codes) -> qb-art-stand.png
node $M/qb-scenes-editor.js [s8 s9a s9b s11 s12a s12b s13]
node $M/qb-scenes-static.js [s14 s15]      # both write mock/qb-checks.json
```
Editor pictures (S8, S9, S11, S12, S13) are today's REAL editor (local copy, real fabric canvas, real preview, real dialogs) with the new parts injected by `qb-editor-parts.js`; S14 is a static page on the real dashboard style sheets (`qb-s14.html`); S15 is today's real `/proof` page with its data answered by the script, the new block injected. So only S14 is a static html file; the others are scripts (deviation 1).

## Pictures (`img/`, 360 wide, scale 2)
| File | Shows |
|---|---|
| `qb-s8-ar-360` | S8 business card (the other lot's card: «سارة أحمد», «مصممة جرافيك», «0100 123 4567», «sara@example.com»), ONE WhatsApp code selected at the left, 2.6 cm of dark squares (rule 11: 2 cm x 1.3, to scale on 9 x 5.5 cm), covering no text: strip «تم · غيّر الكود · لون الكود · المزيد», handles, dotted clear-zone outline (N3), copy / delete bar, plain-words line on the canvas; chip «جاهز للطباعة» |
| `qb-s9-ar-360-colour` | S9 colour on the same card, one WhatsApp code in blue: palette dots (blue active) + the warning row `qr.check.faintWarn`; chip «⚠ ١ للمراجعة» |
| `qb-s9-ar-360-checks` | S9 check sheet on a greeting card: stop (crosses the fold), stop (faint gold), warning (near the edge), red outlines, legend row for the clear zone; legend row «الحاشية الفاضية: سيبها فاضية» (`qr.legend.clear`) |
| `qb-s9-ar-360-small` | NEW. S9 code too small: the S8 card, code selected at its minimum 2.0 cm, message `qr.check.small` (cm = ٢) in the dark line under the canvas (the spec's rule 11 says only «a short message»: same place as the plain-words line, my choice); chip «جاهز للطباعة». Re-shoot: `... qb-scenes-editor.js s9c` |
| `qb-s11-ar-360` | S11 live preview (menu stand): picture + one card per code: Link with the line, «جرّبه قبل ما تطلب: امسحه بموبايل تاني…», «افتحه هنا»; Wi-Fi card without the button. Code 222 px = 6 px a square. Tall page (1560 css px) |
| `qb-s12-ar-360`, `-ticked` | S12 the tick dialog on the rights dialog's markup: button off / on |
| `qb-s13-ar-360` | S13 moving the card to a mug: today's `POD.ask` (the product switch's own question) with `qr.switch` |
| `qb-s14-ar-360`, `-shown` | S14 job panel: pill «كود QR», card «الكود ده بيفتح»; each row = «كود ١ من ٢» tag + the line from `admin.qr.row.link` / `.wifi` (no separate type pill, the type is not said twice), «افتح اللينك»; Wi-Fi password exactly 8 dots «••••••••» / shown and «اخفي»; tick date; «اطلب تعديل في الكود» |
| `qb-s15-ar-360`, `-shown` | S15 proof page: «الأكواد على تصميمك» above the tick, two codes, masked / shown password, tick with «والأكواد» |

## Checks (`mock/qb-checks.json`, run in the page before each shot)
Pass on all 12 pictures: no sideways scroll (scrollWidth 360); no word broken across lines; contrast of every text of the new parts 4.5:1 or more (the disabled «متابعة» is exempt); dialogs `role="dialog"` with `aria-labelledby` (rights box, `pod-ask`, preview, panel); S11 code is whole pixels (6 px a module, 222 px, twice); the hidden Wi-Fi password is not in the page (S14, S15 hidden) until shown; every button / row / toggle of the new parts 44 px or more (S12's two buttons are 40 px today: `qb.css` sets 44).
Fail, and are today's parts, not new: the strip's labels «غيّر الكود · لون الكود · المزيد» are 10.5 px (today's `.el-btn span` 11 px rule is lower here: today's «اللون» label is the same size) and the palette dots are 34 px (`.strip-dots .pal`, today's). The build should raise both for the strip.

## Deviations from the spec / ds.md, and what I did
1. Editor pictures are shot from the live local editor, not static html (needs the real canvas). S14 is static; S15 uses the real page.
2. Greeting card has no fold line in today's editor (it is the cover only). In `qb-s9-ar-360-checks` I drew a dash-dot fold (folder style) down the middle; the build must take the position from the product's fold data. Also three codes on one card is a picture of the three states, not a real design.
3. Sample words: the live editor flags Sara's texts (they are its own sample words), but the other lot shows the same card as ready. So S8 / S9 use the same card and texts, with the chip set to today's «جاهز للطباعة» state and the red outlines cleared by the script (S9-colour then sets its own «⚠ ١ للمراجعة» chip). S13's background card follows the same `card()` but was not re-shot.
4. The rights dialog's link «لأصحاب الحقوق: طلب إزالة» is hidden in S12 (it is about imported pictures).
5. S8 float bar: today's group bar («اختار الكل») is replaced by copy + delete as the spec says.
6. S14 omits the page behind the panel and the panel's footer buttons; the review card with the pre-filled note is not drawn (spec: words only).
7. Not drawn: S13's cart stop, 4 codes, names-list and mirrored lines, S12 with 4 codes (words only in the spec).

## Missing words (nearest used)
- S9 legend row for the clear zone: no label in §3; used `qr.check.clear` («سيب الحاشية الفاضية حوالين الكود فاضية.»).
- S13 dialog title: none in §3; used today's `msg.noRoomTitle` («تغيّر لـ مج سيراميك؟») and today's buttons `msg.noRoomYes` / `msg.noRoomNo`.
- S11 card title: none; used the type names `qr.type.link` («لينك») and `qr.type.wifi` («واي فاي»).
- Design text on the stand: «منيو» (from `qr.type.linkNote`), «واي فاي»; «مريم وكريم»; «كافيه النيل» (the sample story). `title` of the copy button «تكرار» is today's.

## Shared snippets for the other lot
`mock/qb-qr.js` (real code: `matrix`, `path`, `svg`; UTF-8 on, level M, node and browser), `qb-data.js` (the sample story), `qb-words-build.js` -> `qb-words.json` (spec table + site words), `qb-editor-parts.js` (`QBE.code`, `strip`, `floatBar`), `qb.css` (N3 legend swatch, S11 card, N2 display chip, `.qr-pill`, proof block, 44 px rules), icons for the strip: pencil = today's `FB.edit`.

Round 2 (ruling 8): words rebuilt from the spec; S12 (new `qr.rights.text` / `.check`), S13 (`qr.switch` as at build time, re-read before shooting), S14, S15 (8 dots) and S9-checks re-shot. S15's rows still show the type heading above «الكود ده بيفتح: ...» as before (spec only changed S14 rows).