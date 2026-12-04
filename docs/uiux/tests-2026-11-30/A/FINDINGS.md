# Tester A (30 Nov 2026, 00:58–01:28 UTC): #73 groundwork (POD_EDITOR_MORE) and the two lanterns

Live6 = 1262e0a, local copy, default (cash-on-delivery) mode. Pictures in out/, scripts s1–s13, logs s*.log. Test order
POD-1016 (3 lanterns). Findings 1 and 2 checked by the UI/UX chat in the pictures (s12-mug-first-vs-direct,
s2-12-ask-phonecase, s2-13-phonecase-from-two-sided) and in editor.js.

## #73 groundwork and part A
1. HIGH: the size depends on the product the design was started on. `remap()` (editor.js ~5132) scales print area to
   print area (min of the two ratios), not the design's own outline to the new area. Started on the mug, the birthday design
   comes out at ~31% (T-shirt, poster, phone case) and 41% (cushion) of its size when opened on that product directly;
   started on the phone case ~55%. `design()` hands the same areas to the future sheet, so the sheet would repeat it.
   Fix: fit the design's bounding box into the new print area (with the same margin rule the library uses).
   Pictures: s12-mug-first-vs-direct, s12-from-*, s2-02-after-edit-mug vs s1-02-mug.
2. HIGH: a two-sided T-shirt design on the phone case prints the BACK and drops the FRONT (the question says the front has
   no room). In changeProduct, `sameNames` (prev has 2 sides) matches the case's only side (id 'back') to the T-shirt's back.
   Approved rule: a one-sided product takes the front. Pictures: s2-12-ask-phonecase, s2-13-phonecase-from-two-sided.
3. MEDIUM-HIGH: a side left out after «غيّر» is kept only until the first edit, then lost with no word (T-shirt front+back →
   mug → «غيّر» → edit → back to T-shirt: back empty). Undo is disabled after every switch. The question says
   «مش هيتطبع على المنتج ده», the toast «فاتشال», yet switching back without an edit restores it. Picture s2-15.
4. MEDIUM: POD_EDITOR_MORE gaps: `openOn()` returns undefined in every case (switched, Stay, unknown id, busy);
   `design()` carries the ink but not the colour the design was made on (needed for "start on a colour it shows on").
   Logs s8.log, s8b.log.
5. MEDIUM (adds to #90 point 4): colour follows the previous product: white → phone case «clear» → poster black (white
   exists) → notebook, bottle black; cake topper inherits white (design nearly invisible); kids T-shirt back black.
   Pictures s1-06-poster, s1-08-bottle, s1-13-caketopper, s1-16-kidstee.
6. LOW: embroidery no-room wording «لتصميم الوجه تطريز» (msg.noRoomConfirm / msg.noRoom). s8-emb-mug-question.
Works: nothing visible to customers (360 ar, Pixel 7 en, computer ar/en); design() keeps the first placement through 16
switches, reset by an edit; #73 A size holds over 16 switches (computer) and 8 (phone), never stretched; the no-room
question is in the page, Cancel/Escape/tap-outside keep product, options, price; Undo/Redo after a cancel.

## Lanterns
7. MEDIUM: two lanterns of the same kind in one order: two different ZIPs with the same name
   POD-1016-mashrabiyalantern-workshop-pack.zip, both holding POD-1016-name.svg/.dxf/-name-laser.svg (one overwrites the
   other when unzipped together). src/app.js ~9283–9294, lantern-pack.js orderPackZip(). Files out/zips/sherif-1, sherif-3.
   Fix: add the item number (e.g. -item1, or the job id) to the ZIP and the name files.
8. LOW-MEDIUM: the finish picked on the product page is dropped: navy, then «عدّل التصميم ده» opens sage (product.js
   renderPicture()); the description says «مدهون أخضر هادي» / «أبيض دافي» whatever finish. s10b-*.
9. LOW-MEDIUM: lantern editor on phones: whole lantern (good) but the name is 6–12 px on screen; selected, the handles cover
   the plaque and the «٤٫٤ × ٣ سم» label overlaps the rim. Suggest the plaque close-up while typing. s5-3, s5-plaques, s13-px7.
10. LOW: engraved lanterns say «جاهز للطباعة» / «اللي هيتطبع» in the cart and proof (editor says «جاهز للتنفيذ»); the
   ready-design page offers «معاينة ثلاثية الأبعاد» on lanterns with no 3D; two orange «موصى به» on the job card;
   «إرسال للمطبعة» offers a cut-lines file for a plaque that isn't cut; name outlines traced from 300 DPI (stair-stepped).
11. LOW: tap targets on the lantern page on phones: swatches 40×40, «→ كل المنتجات» 24 px, «English» 28 px (likely site-wide).
Works: 4:5 photos whole on 360/Pixel 7/computer; «عدّل التصميم ده» opens «سارة» / «بيت العيلة»; whole lantern, no zoom;
long names shrink, a third line is refused clearly; dark finishes get gold ink; cart, proof, checkout, order page; job card
ZIP first; ZIPs with a bilingual README, drawings, LightBurn SVG, outline SVG and DXF; wording rules held.
Not tested: the sheet itself (not built), revise/shopEdit modes, licensed designs, prepay checkout, signed workshop link.
