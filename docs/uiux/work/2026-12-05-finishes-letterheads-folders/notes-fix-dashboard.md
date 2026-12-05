# Notes: the dashboard fix round (section 16), 7 key frames

6 Dec 2026. Mock only. Not committed. Scratch (outside the repo): `/tmp/claude-0/s/813987471960/scratchpad/finishes/dash/`, port 4722; the server was stopped by its own process number.

Re-shoot (this machine had no `node_modules` in the repo, so the site's packages were installed in the scratch folder and put on NODE_PATH; nothing in the repo changed):
```
S=<scratch>; . $S/env.sh; export DA_BASE=http://127.0.0.1:4722 DA_SCRATCH=$S NODE_PATH=$S/deps/node_modules:/opt/node-tools/node_modules
node mock/da-shoot.js d02 d07 d09 d14 d55      # da-
node mock/dc-shoot.js d40 d57 d58              # dc-
```
`mock/STILL-V2-READY` already existed when I shot, so the pictures use the new customer-side drawing.

## Per frame
- **d02** (point 8): `job.finFiles.help` now ends after «الأسود = مكان التشطيب.»; «موصى به» only on the print block's button.
- **d07** (3, 4, 5, 8): size row label «مقاس القطعة مفرودة» (`job.size.noInk`); method row «طريقة الشغل (للمطبعة/الورشة)» (`job.method.fin`); «اللون / المقاس» row and its help line kept; lamination line is the item's own «السلوفان المط» (it already was; the key is dropped from the words); help line without the PDF sentence; «موصى به» once (guide button).
- **d09** (6): sum ١٤٬١٠٠ = طباعة ٤٬٥٠٠ + تشطيبات ٩٬٦٠٠; the line «مفيش سعر في قايمتها لـ: بصمة فويل هولوجرام». d55 (the phone twin) re-shot in step. English lists now join with "; " (`D_SHARED.list`).
- **d14** (2, 9): list = guide (no number) + 3 finish files; small heading «تصميم العميل (للمرجع)» with one ticked chip «PDF معاينة · تصميم العميل»; count «٥ ملفات هتتبعت: ٣ تشطيب + الدليل والمعاينة» (unticked: `send.count.splitBlackNoPrev`, drawn in code only).
- **d40** (16): `ol.pass-lines.no-n` (no number column); line = mark, name, maker's note, amount at the end. The parts line's source now reads «(الطباعة والتشطيبات باللي المطبعة أو الورشة حاسبتنا عليه)».
- **d57** (18): fixed foot (`.dc-jfoot`, sticky, same idea as today's `.gift-dlg .acts`) with «الإجمالي» and the two buttons; the picture is shot from the dialog's top so the lines are seen running under the foot.
- **d58** (17): held ٤٠٠ (no negative), available ٠, line «ناقص ٦٠٠ للطلبات المدفوعة».

## Files changed (all in `mock/`)
`d-shared.js` (words block regenerated; `passLines` option `noNum`; English list separator "; "), `d-shared.css` (`.no-n`), `da-frames.js`, `da-shoot.js` (sample numbers), `da-words-build.js` (skips `job.order.lam`, strips builder instructions from two English words, reads the `acc.src.house` finishes sentence from section 16), `dc-frames.js`, `dc-shoot.js`, `dc.css`. No fa-/fb-/fc-/fd-/finish-* file touched.

## Script checks
All 8 pictures: ok (no sideways scroll, nothing clipped, targets, direction, no console error); tallest 5,314 px (d07 screen-grown) , all under 7,900. I looked at every PNG: nothing looks wrong.

## Not applied / honest gaps
1. d58 says «محجوز ٤٠٠» (today's card) and the short line says 600; the words "of 1,000" are not drawn, since the spec gives no word for it. 1,000 = 400 + 600 can be read, but it is not written.
2. `send.count.splitBlackNoPrev` (chip unticked) has the words and the code but no picture.
3. English twins (d03, d04, d08, d11, d39/d41, d46...) were not re-shot.
4. Context7 unreachable (proxy 403); nothing here depends on a library beyond CSS `position: sticky`, used as today's gift dialog does. Chromium only.

## Older pictures now out of date in words (keep off Management's sheet)
- d01, d03, d04, d08 (help line with the PDF sentence; d08 also size/method labels and «طباعة من بره»), d05, d06 (help line), d10, d11, d13 (two passes missing is not in them; but help line is old), d49 to d51 unaffected.
- d42 is right (one missing); d43, d39, d41, d44, d46, d45, d33's chips (`،` already applied), any frame showing cost lines with numbers (d39, d41, d42, d43) or the old cost note, d46/d45 (held 1,000 / available -600), d44 (dialog without fixed foot), d12/d22/d60 (the NOUR_A samples and old words).
- The old d09 11,200 figure (two missing) is gone.
