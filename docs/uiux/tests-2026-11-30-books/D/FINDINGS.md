# Tester D (30 Nov 2026, 03:20–03:51 UTC): personalised colouring book (`coloringbook`)

Live6 = 1262e0a, local copy, Gemini stand-in only (failures on demand; coloured or grey answers on demand). Synthetic
photos. Pictures in out/. Findings 1 and 3 checked by the UI/UX chat (src/app.js ~3385–3398 calls
`cartoon.redrawPage(input, photo, book.kind)` for the cover; makeCartoon runs `books.lineArt(face)` for colouring; picture
out/face-spots-all.png).

1. HIGH: the full-colour cover is sent with the black-and-white colouring-page prompt ("black-and-white colouring book
   page… No shading, no grey, no colour… bottom fifth plain white") whenever the AI box is ticked and the photo, boy/girl
   or the tick changes, and again after the order. Whatever comes back is used, unchecked (a greyed cover was accepted).
   Fix: a colour-cover prompt for the cover; check the result. out/cover-redraw-request.png.
2. HIGH/MEDIUM: grey or coloured redrawn pages go to the proof and the PDF unchecked (stand-in grey → PDF pages 3–15 ~94%
   grey; the proof still says «جاهز للطباعة – الفحص التلقائي ما لقاش أي حاجة محتاجة تتصلح»). Fix: force redrawn colouring
   pages to clean black and white (levels/threshold) and flag pages that still have grey or colour.
   out/pdf-grey-redraws-pdf-pages.png, out/b4-proof-colour-top.png.
3. MEDIUM: the pasted preview face on colouring pages is thin, grey (≈98% of its line pixels mid-grey at print size),
   smaller than the drawn face, leaves pieces of the drawn face (superhero's eye, cheek marks), the white oval cuts nearby
   drawings (teddy's ear, the dog), and the 10 cm face on «This book belongs to…» prints blurry. Seen by every parent in
   the preview, by parents without the AI tick in print, and on any page whose redraw failed. The AI's own line drawing is
   traced again (`lineArt`), giving double outlines. books.js `lineFaceImage` (~540 `.blur().threshold(236)`),
   `lineFaceLayers`; app.js makeCartoon (~3373). out/face-spots-all.png, out/noai-face-print.png, out/face-pipeline.png.
4. MEDIUM: one visitor: 4 cartoons + 16 paid 2K cover repaints in ~20 saves (cover has no per-visitor limit; only 40 saves
   /10 min, 300/day per visitor and the shop-wide 450 repaints/day); failed calls count against the parent's 4.
5. MEDIUM: every AI error shows «ما قدرناش نرسم الكرتون المرة دي… جرّب صورة تانية واضحة»; no retry button (the button reads
   «الكتاب محدّث ✓»); the server keeps the real reason. out/b6-ar-error-429.png, out/b6-ar-limit.png.
6. MEDIUM: a hanging model: 180.8 s spinning under «حوالي ٣٠ ثانية», no cancel.
7. MEDIUM: «ارسم الصفحات تاني»: one tap, no question, any staff role, repaints all 14 pages incl. the approved cover (14 paid
   images); on a book already printing the pages swap, the PDF is refused (notApproved), no new proof, job stuck. No
   single-page redo; the dashboard doesn't say which pages were "kept as preview". app.js /api/admin/items/:itemId/redraw
   (~9007), runRedraws, admin.js redrawLine.
8. LOW/MEDIUM: Operations sees «خلص (١٤ من ٠ صفحة)» (roles.withoutAmounts strips `total`). out/b5-ahmed-bookline.png.
9. LOW/MEDIUM: right after ordering «✓ وافقت عليها – الطباعة هتبدأ قريب», seconds later «مستني موافقتك» with a version-2
   proof; nothing says this will happen. out/b2-a-desk-en-04-order-full.png, out/b4-order-awaiting.png.
10. LOW: no face / two faces accepted (without AI the printed "face" is a mountain outline); hijab lost without AI (girl
   pages have pigtails); emoji prints in colour on line art; reload loses the book (new paid cartoon); controls 40–42 px;
   the "add a photo" toast stays; no rotate; error says "JPG or PNG" but WebP works; photos of cancelled book orders never
   deleted (code reading; tester C reproduced it); COD wording on the order page.
Works well: English-only name rule; repeated taps make one book/one call; photo checks (type, 30 MB, 7000×9000, blurry
note, EXIF, transparency); cart edit restores everything, name change makes no AI call; a coloured/grey cartoon face is
turned into black lines on inside pages; errors never break the book (retry once, keep the preview page); print PDF 18
pages 594×594 pt with 0.125 in bleed, name on cover/captions/back, held until re-approval; no key: AI box hidden, book
works; no sideways scroll at 360 px; wording rules held.
Not tested: the real Gemini (likeness, hijab/glasses kept, its handling of the colour cover, line weight match, bottom
fifth white, SAFETY on children), Google's data use, host timeouts, second-proof email/WhatsApp.
