# Rulings by the chief of staff (#340, finishes on letterheads and folders)

5 Dec 2026, 18:59 Cairo time, after the two UX specs and the two design-system checks.

1. **Where the design-system checks and the UX specs differ, the checks stand** until the specs are corrected. The
   UX designers apply the numbered spec fixes (17 on the customer's side, 14 on the dashboard's side) before the
   frames those fixes touch are drawn.
2. **Class prefix `finish-`**, never `fin-` (that is the finance screens' prefix and `.fin-opt` exists today).
3. **One finish mark everywhere** (the 16 px mark of ds-check-customer 2.4). No page draws its own dot.
4. **Two sample orders in one shared file** (`mock/finish-data.js`): the customer's spec's order, and the dashboard's
   biggest case under its own order number. The same names, prices and makers on both sides.
5. **Shared files:** `mock/finish.css`, `mock/finish-draw.js`, `mock/finish-data.js` and the parts sheet belong to
   the customer's Lot A alone. The dashboard's `d-shared.css` / `d-shared.js` belong to the dashboard's Lot A alone.
   Everyone else links them and asks the owner of the file for a change.
6. **The line under the paper choices on black (`black.help`, UX question 8): not drawn and not asked.** Management
   removed a line in that place on #306; the toast, the pill's slot and `black.noInk` already say it.
7. **Questions Management has not answered are drawn as recommended** and asked on the sheet with their pictures:
   words on black may take any finish (hot foil preselected); folders take finishes on the outside front and back
   at one price, never the spine, nothing inside; the price follows use; a white design moved onto black becomes
   one hot foil colour she picks, photos hidden not deleted.
8. **The black folder card is drawn as a blank («خامة سادة»)**, as `docs/finishes/plan.md` says, with one question
   on the sheet (blank or production supply), because the plan's line is the main chat's wording, not his own.
9. **A finish at a different workshop than the printing (dashboard question M1)** decides nine frames (d12's way
   out, d18 to d23, the "what is made again" half of d53 and d54). They are drawn last.
10. **The work plan:** the smaller change stands (ds-check-dashboard, section 5): passes are more entries in a step's
    existing list, one new kind «تشطيبات», five steps stay enough. «تقطيع وتطبيق» is not drawn as a second new kind.
11. **New question for the sheet (ds-check-customer, conflict 7):** on these two products the text style «ذهبي» is
    renamed «تدرّج ذهبي (طباعة)» / "Gold gradient (print)", so a printed gold is never taken for foil. Drawn as
    recommended.
12. **Management's sheet stays short:** only the frames the checks mark for the sheet; the rest are for the build
    files. All prices and packs above 1,000 are marked as samples in every picture.

## Management's answers (5 Dec 2026, 19:02 Cairo time)

His words: "B. 1. Yes. 2.yes. 3.yes. 4.yes", to the four questions put to him in the chat:

13. **Words on a black folder may take any of the four finishes**, hot foil preselected (UX question 7): **yes.**
14. **Folders: finishes on the outside only, front and back alike at one price, never on the spine, nothing inside
    or on the pocket for now** (UX question 3): **yes.**
15. **No "switch it on" step: a finish or a foil colour joins the price when first used on a part and leaves when
    the last one is removed, its price shown before she taps** (UX question 2): **yes.**
16. **A white design moved onto black: every word, shape and logo becomes hot foil in one colour she picks (gold
    preselected); photos hidden, not deleted, back if she returns to another paper** (UX question 6): **yes.**

These four are decided: they leave the questions list and are shown on the sheet as "you decided, drawn".

## After the design-system review of the shared look (ds-check-customer.md section 7; 5 Dec 2026, 19:47 Cairo time)

17. **The shared look is used after fixes F1 to F12.** F1 to F3 (hot foil's cue, the lift on black, the preview's
    hot foil) go in before any other lot or the dashboard shoots; Lot A writes `mock/FINISH-READY` when they are in.
18. **Ruling 5 names six shared files, all Lot A's:** `finish.css`, `finish-draw.js`, `finish-data.js`,
    `finish-words.js` (generated from the spec's tables, never typed), `finish-art.js`, `finish-parts.js`.
19. **"Must show well" on a phone:** the pictures show the phone at fit size and the same letterhead at 300% beside
    it (f07, f15). Whether the editor needs a close-up on the chosen part or a one-finger zoom on the finishes
    layer is the UX designer's to answer from what the editor has today; anything new becomes a question for
    Management on the sheet, with a picture.
20. **Lilac stays for clear gloss on the black card** (the look approved on #306). `still()` (the preview look) is
    not approved until its first picture (f42) is seen by the design-system specialist.
21. Local servers are stopped only by their own process number, never by a command that matches every server.

## After the first pictures: the spec's section 15 (5 Dec 2026, 19:54 Cairo time)

22. **The new words stand** (`black.tag` «مش على الأسود»; `finish.tag.paper.*`; a finish in use reads
    «في تصميمك: …» with its price; `finish.inUse` only as an accessible name). Lot A runs the words generator again.
23. **Question 13 (seeing a small part's finish on a phone) goes on the sheet with f07's a/b pair**, recommended (b):
    the design comes close on the chosen part by itself. An exception to ruling 7: f13, f35 and f40 stay at fit
    size, because their subject is something else; they are shot again close up only if Management says yes.
24. The corner picture's «شوف القطعة كلها» button (11 px, under 44 px high today) is sized by the design-system
    specialist when f07's pair is reviewed.

## 25. The preview does not yet "show well" on white (6 Dec 2026, 00:25 Cairo time)

My own look at Lot D's first pictures. Management's words are the test: "Spot uv, raised gloss spot uv, raised foil
must show well in editor and in preview."

a. f18 (the letterhead in 3D, three angles) does not pass that test as drawn. Only the gold logo reads as a
   finish. The raised gloss on the company's name cannot be seen at any of the three angles, the silver hot-foil
   line reads as a thin grey rule, and the flat gloss band at the foot reads as pale blue printing. The three
   angles look alike. Lot D says the same in its notes. It is not to go on a sheet for Management like this.
b. f42 (the black folder) reads better: the gold and white foil are clear and the gloss strips catch a streak of
   light. The raised gloss still reads as a pale outlined box.
c. The design-system specialist decides what `still()` must do so each of the four finishes can be told apart on
   white at 360 without reading the key (the sweep's strength and width, a lit edge and a cast shadow for raised
   parts, how flat gloss differs from raised gloss, silver against white), and Lot A changes the shared file once.
   Today's 3D model lighting the page 1.82 times brighter and showing no shine is a fact for the build file.
d. The UX designer says whether the 3D view should open nearer the finished parts, or offer a close-up of them
   (as «كبّر على التصميم» does in the real view), so a finish on a small part is not lost on a whole A4 at 360.
e. No new question for Management comes from this: it is his requirement, and we meet it before he sees it.

## 26. Lean from here, and the lots' loose ends (6 Dec 2026, 00:34 Cairo time)

a. Management's rule of 6 Dec (docs/uiux/reference/how-we-work-lean.md): key screens only, cheaper model for
   mechanical work, short build notes. The dashboard lots `db-` and `dc-` stop at about seven key frames each;
   frames already shot stay on disk and are used only if the sheet needs them.
b. Dashboard Lot B's two M1 frames (d56 the plan card, d20 the plan editor) stay, marked M1: they go on the sheet
   only beside question M1 and change or go on his no.
c. The UX designer's section 16 stands as written (no new question for Management). Its re-shoot list is cut to
   the frames that go on Management's sheet; the rest is carried in words in the build file.
d. The empty tick chips on a phone (`styles.css:578` hides the chip's words at 820 px and below) is a fact for
   the build file; the mock's three-line glue stays in `db.css`.

## 27. After the design-system look and the two UX passes (6 Dec 2026, 00:38 Cairo time)

a. The new preview look stands as the design-system specialist proposed it (ds-check-customer.md 8.1; the whole
   function in `ds-still-proposed.js`; proof in `img/ds-still-*.png`). I looked at the close-up proof: on white
   the raised gloss on the name, the gold and the gloss band now change with the light. It is proven on flat
   pictures only, so the re-shot f18 and f42 are looked at again before anything goes to Management.
b. With it goes the UX designer's close-up (ux-spec-customer.md section 16): a finish's chip under the preview
   brings the view close to that finish. On a whole A4 at 360 the look alone is not enough.
c. The fix lists per lot (ds-check-customer.md 8.3; ux-spec-customer.md 16; ux-spec-dashboard.md 16) are applied
   to the key screens only, by one helper on the cheaper model, Lot A's shared files first.

## 28. After the dashboard's fix round (6 Dec 2026, about 01:00 Cairo time; new chat)

a. The seven dashboard key frames are re-shot with section 16's corrections (`notes-fix-dashboard.md`); d55 too.
b. d58 does not write «٤٠٠ من ١٬٠٠٠»: the spec gives no word for it, and held ٤٠٠ with «ناقص ٦٠٠ للطلبات
   المدفوعة» says the same. It stays as drawn; the build file says it in words.
c. The English twins (d03, d04, d08, d11) and the older money frames (d39 to d46) are not re-shot (lean rule):
   they stay off Management's sheet, and the build file carries their changes in words.

## 29. After the customer's fix round (6 Dec 2026, about 01:10 Cairo time; new chat)

a. The key screens are re-shot (`notes-fix-customer.md`). I looked at f18 myself: on the white letterhead the gold
   logo reads, the flat-gloss band reads a little, **the raised gloss on the name reads as grey words with a
   shadow, not as shine, and the silver hot-foil line reads as a printed grey rule.** The close-up of the name
   (`img/f18-ar-360-4-close-name.png`) is soft and shows no gloss at all. Management's test is not met: f18 does
   not go to him like this.
b. Back to the design-system specialist (ruling 25 c): the look is proven on the real f18 frame at 360 this time,
   not on flat pictures. The close-ups are drawn sharp (a scaled-up scene is not a close-up).
c. A mixed order (a letterhead and a black folder): the order page keeps the print words at the order's level and
   the "made" words on the black folder's own line (the black card has no ink; CLAUDE.md). In words in the build
   file; f50 stays.
d. f37 is not re-shot (not a key screen).

## 30. The preview on white after three more rounds (6 Dec 2026, about 01:40 Cairo time)

a. The design-system specialist's new look (ds-check-customer.md section 9 and 9.1) stands: the sheet falls to a
   soft grey under the light, the foot band and the silver line swing with it, the gold logo reads. I looked at
   every f18 picture after each round.
b. A whole A4 at 360 cannot show gloss on words under 2 px a stroke (ruling 27 b): the name's raised gloss is
   judged on its close-up (`img/f18-ar-360-4-close-name.png`), which now shows crisp, thick letters with a lit
   rim, a narrow hard shadow and a steel band; every letter is whole. It reads as raised; as glossy, modestly.
c. Tuning the drawing stops here. The sheet says honestly that this is a drawing: in the built preview the light
   moves as the page turns, and the build is tested on real phones before it goes live (his own test). The build
   file carries section 9's rules and says that a real 3D scene must give a true shine, not this drawing's band.
d. f19 is not re-shot; its light places are re-chosen in the build (section 9.1).

## 31. After the final review (`qa-final.md`: pass with fixes; 6 Dec 2026, 01:50 Cairo time)

a. The four must-fix rows are fixed and re-shot before Management sees anything (rows 1 to 4).
b. Fixed in the same round, because they are on his sheet: rows 5 (the band's close-up centred; a close-up of the
   silver line added), 6 (the label's contrast only; its word is the UX designer's, for the build file), 7, 11, 15,
   16, 17, and the sample figures of rows 8 and 9 made one: the letterhead's band is 4% everywhere on the
   customer's side; the black folder's raised gloss is 5% of the front on d07 as on f38; small text in hot foil
   is "best 10 pt or more" on both sides (a sample until the printer's quote), so d25 shows a 9 pt word.
c. Row 10, the counted words, as the reviewer wrote them: «٧ ملفات هتتبعت: ملفين طباعة + ٥ ملفات تشطيب» and
   «٥ ملفات هتتبعت: ٣ ملفات تشطيب + الدليل والمعاينة» (the spec's `send.count.split*` rows follow).
d. Not changed, for the build file in words: row 8's "34%" of flat gloss on order 1047 (the Review warning needs
   a large cover; the thumbnail is a sample); row 12 (the chips scroll with a sliver of the next one showing, as
   ux-spec-dashboard.md 16 point 14 says); row 14; rows 18 to 22.
e. The sheet (rows 3, 13 and the reviewer's three conditions): section 9 leads with the close-ups and the black
   folder; the whole-page frames are shown as "all a whole A4 can show on a phone"; it says plainly that silver
   hot foil on white and gloss on thin words are the weak cases of this drawing, that the clear gloss on black is
   clear, not silver, and that the built preview is tested on real phones before it goes live.

## 32. The sheet goes to Management (6 Dec 2026, 02:28 Cairo time)

a. Every row ruling 31 named is fixed and re-shot (`notes-fix-final-customer.md`, `notes-fix-final-dashboard.md`),
   except row 7: the «حافة» tag and the DPI badge over the size label are today's own editor code, not the
   mock's. It is a fault of today's editor, for the «editor» chat, reported only with Management's OK (question 35).
b. The sheet (`sheet.html`, `sheet-part1.png` to `sheet-part4.png`) carries questions 22 to 34 in page order
   (`sheet-questions.md` maps them to the specs' numbers). I read every part. The whole-page frame f18-1 is left
   off (the light band washes out the middle of the name there, a fault of the drawing); f18-2 stays.
c. The mock keeps a 5% override for the black folder's raised gloss in `d-shared.js`; `finish-data.js` takes the
   figure itself when the build file is written.
d. Still in words for the build file: «28 px» in a few key sheets and the f42 key title's code name (not on his
   sheet); qa-final.md rows 8 (34%), 12, 14, 18 to 22; the label's word on the black card (row 6).
