# Rulings (chief of staff), «شوفه في مكانك» / View in your room, 5 Dec 2026

1. **Wording: «بتتعمل مخصوص ليك», as the spec has it.** The writing guide and the code note on `design.priceNote` (#253, Management's answer) keep «بينتج» to the five texts of #246 and use «بيتعمل مخصوص ليك» elsewhere. The request's example line used «بينتج»; the guide wins. The card says so in one line; Management is not asked again.
2. **Four questions for Management, as the spec has them** (Q1 two names for the button; Q2 size change inside the camera view on Android; Q3 rooms drawn flat in code; Q4 the editor's private link for the QR code and the in-app copy). The "your yes also covers" list stands.
3. **No canvas depth choice is drawn** (there is none: depth is fixed at 4 cm). "Change and look again" shows size and frame colour (poster), size and edges (canvases), size and board with letters (panel), size (mug); the mat shows no choices. The sheet's notes say the request's "canvas depth" does not exist.
4. **The colour note points to the tab by its real name** («ألوان الطباعة», or «الألوان النهائية» for the panel), not to a "print proof".
5. **iPhone: nothing of ours is drawn inside Apple's screen.** The iPhone frame is our page with the strip under the 3D view. The sheet says plainly which things only Android Chrome shows (the moving hint, the size chip, the "wall lost" message, changing size in the camera view).
6. **The camera view in the pictures is a drawn stand-in**, not a photo: a plain drawn room behind the piece, and the sheet says "stand-in for the camera". No paid picture tool, no photo of a real home.
7. **Rooms: flat drawings in code (SVG), as the spec recommends**, drawn for real in the mock at true scale from the sizes in section 5, with the known-size things labelled. The furniture sizes are common standard sizes; the card says so.
8. **Two sizes are not known yet** (the poster frame's outside size; the 440 ml mug's outside size). The pictures show the picture size for the poster and the 325 ml mug's numbers; the 440 ml mug frame (v17) shows its capacity only, with no invented centimetres. Management is told once that these two need a tape measure before the build.
9. **Drawing is split in two.** Designer A: the window and camera frames (v1–v13, v19, v20, v22–v25). Designer B: the rooms and the QR panel (v14–v18, v21, v26). Both use the same sample designs and the same window parts; B draws the room component first and A reuses it where a frame needs it (v25 does not).
10. **Frame ids `v…`, names `<id>-ar|en-360|1366.png`, scale 2.** Phone frames of the camera view are full screen (the browser's own bars are not drawn).
11. **Who builds later** (section 10) is kept for the build notes only; it is not a question for Management.

## Rulings after my look at the room frames (5 Dec, evening)

12. **On phones the room drawing keeps a fixed height (about 420 px)** and the window scrolls under it, the footer staying at the bottom, so a 30 × 40 poster is still readable. Kept as the designer drew it.
13. **The height ruler shows in the bedroom too**, not only the living room.
14. **The desk frame shows the 325 ml mug** (its size is measured), with the 440 ml chip available; the 440 ml mug is never drawn with centimetres until it is measured (ruling 8). v17 is re-shot that way; the line shown for 440 ml comes from the UX designer.
15. **The room caption needs no gender in Arabic** («مرسومة» was wrong for «بوستر» and «مج»); the UX designer rewrites it and confirms the labels of the known-size things (`ar.thing.*`).
16. **The prayer mat's sample design is the site's own «بتصميم جاهز» picture** for that product (a gift design), as the spec's rule picks it; kept. The calligraphy panel shows the template's own sample family name, not a customer's.
17. **The rooms stay calm and neutral on purpose** (line drawings in the site's neutral tokens) so the customer's piece is the only colour; the reviewer is asked whether that reads as "best quality and rich" or needs more warmth.
18. **Checked by me on the Arabic room frames:** one scale per drawing (the designer's numbers are in notes-B.md), labels readable, no real names, the QR panel beside the room on a computer.

## Rulings after my look at the window and camera frames (5 Dec, evening)

19. **The designer's seven layout decisions stand** (notes-A): on phones the title and «✕» share the first line and the tabs wrap on their own; the footer is hint, then both ticks, then the AR button beside «حفظ الصورة» (and «اطلبه بالمقاس ده» as the one primary button on `/product`); a computer's 3D tab shows «شوفه في أوضة» because a computer cannot open AR; the error's second button reads «شوفه في أوضة»; under the view the order is view, strip, colour note, choices, footer; the hint frames show no piece (it appears once a surface is found) while the size pill shows from the start.
20. **Sample designs for the landscape canvas and the mug** are ones the site really offers on those products (`st-vintage-70s-sunset`, `st-up-bokra`), not the ones in the designed-pictures index, which those products do not offer. Both designers' frames show the same pieces (checked by me).
21. **Open, waiting for the consistency check:** the strip's tone (it reads as an error in v12 and v13); the small 3D view on a 360 phone when the strip, colour note and choices are all open; the two stacked buttons on `/design`; the loading line.
22. **Checked by me on the Arabic window and camera frames:** the three "before" frames are today's pages; the camera view is a drawn stand-in; no real names, no licensed art; the words match the spec's section 3.
23. After the consistency check both designers re-shot (notes-A.md and notes-B.md, "Fixes after the consistency check"). New frames: v12-scrolled-ar-360, v23-ar-1366, v23-en-1366, v17b-ar-360 (the 440 ml line), v14-warm-ar-360 (the warmer wall, an a/b for Management inside card V3). No pilot product has more than three sizes, so the camera's chips bar needs no grid.
24. v19 and v20 (the in-app sheet) are designer A's frames; my fix-round message wrongly told A to leave v19–v22 alone. They are re-shot over the new /design layout with whatever the QA verdict asks.
25. The editor's share button reads «مشاركة» (the cart's is «شارك»); the cards say «مشاركة».
