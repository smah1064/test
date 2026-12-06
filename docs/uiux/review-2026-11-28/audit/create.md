# How a customer creates: editor, photo prints, kids' books

Audit of the pages as they are today. Phone 360 × 740 in Arabic first, then English, then computer 1366 × 800.

**What it rests on.** The lab's "before" pictures, 104 pictures I drew myself (`LAB/audit/create-shots/`, scripts in
`LAB/audit/create-tools/`), and the code. Picture names below are in `audit/create-shots/` unless they start with
`before/`; a short name such as `a02` means the file that starts with it. Where I went past the page without uploading
(photo prints to the cart, a finished book), I used the shop's own product photos on the local, empty shop copy.

**Three things the lab cannot show, so treat them as open:**
- the on-screen keyboard (what stays visible while typing);
- the browser's own dialog boxes (I logged their text, they do not appear in pictures);
- the phone's own photo chooser.

The lab phone is 740 px tall with no browser bars. A real phone shows less, so every "the product gets X px" below is
the best case.

---

## 1. Journeys as they are today (phone, Arabic)

### (a) "Put my child's name on a T-shirt and add it to the cart"

Starts at `/editor?product=tshirt` (the adult T-shirt, as in the lab scene). The kids' T-shirt is a separate product: see C5.

| # | Screen | Must notice or decide | Taps | Where a first-timer can get stuck | Picture |
|---|---|---|---|---|---|
| 1 | Editor opens. T-shirt, dashed print box with "+ ابدأ تصميمك" | That the "+" starts it. Six other things float round the shirt (front/back, print/embroidery, check chip, "اسحب للتحريك", undo/redo, live preview) | 1 ("+" or "نص") | Low risk today. At launch wording the words under the "+" vanish (C8) | `a01-open` |
| 2 | A heading «نصك هنا» lands on the shirt, selected; the text sheet opens with the words selected in a box | Type the name (it replaces the sample) | typing | Keyboard not visible in the lab. The sheet takes the lower 44% of the screen, the shirt gets 230 px | `a02-after-start`, `a03-typed` |
| 3 | Same screen | How to finish: "تم" (top right), the sheet's ✕, or a tap on the shirt | 1 ("تم") | Three ways out, none says "next". ✕ closes the sheet but leaves the name selected (then "تم" is a second tap) | `a04-sheet-closed`, `a05-done` |
| 4 | Editor, name on the shirt, chip says "جاهز للطباعة" | Tap "أضف إلى السلة". The line under the price says "أبيض، اختار المقاس" | 1 | None: the size is asked next | `a05-done` |
| 5 | Size sheet "أنهي مقاس؟" | Pick a size. Size guide link, "2XL بزيادة ٥٠ ج.م." | 1 | The button does not show the price, so a 2XL buyer does not see the new total (C15) | `a06-size-ask`, `a07-size-picked` |
| 6 | Same sheet | Confirm | 1 | None | `a07-size-picked` |
| 7 | "بنراجع ملفات الطباعة…" then the cart, "اتضاف للسلة" | Nothing | 0 | None | `a08-busy`, `a09-cart` |

**Total: 5 taps + typing the name. 3 decisions** (the words, how to finish, the size). Never asked, silently defaulted:
shirt colour (white), front, print (not embroidery).

### (b) "Take a ready mug design, change the words, add to cart"

Starts in the editor as the ready-design page opens it (`/editor?library=st-pets-chef-cat&product=mug&color=white`).

| # | Screen | Must notice or decide | Taps | Where a first-timer can get stuck | Picture |
|---|---|---|---|---|---|
| 1 | Editor opens. The mug is a flat strip 118 px tall in the middle of the screen; cat drawing and «الشيف قطة» under it | That the strip is the mug's wrap, and that the words can be tapped. Their box is 63 × 30 px | 1 (the words) | The words are the smallest thing on screen. A near miss selects the drawing instead (different tools appear) | `e01-ready-open` |
| 2 | Words selected: tools row becomes "تم، الخط، الحجم، اللون…", a bubble offers "تعديل النص", copy, delete | That "تعديل النص" is the way to change the words | 1 | Nothing says "type here". The big text box of journey (a) is behind "المزيد" | `e02-tap-words` |
| 3 | The words turn blue on the strip, keyboard opens | Type the new words | typing | The words being typed are about 10 px tall (C4) | `e03-edit-on-canvas`, `e04-typed` |
| 4 | Same | Finish with "تم" | 1 | As in (a) | `e05-done` |
| 5 | Editor | "أضف إلى السلة" (bar already says "أبيض، ٣٢٥ مل، قطعة واحدة") | 1 | None. Mug size is never asked (325 ml; 440 ml costs more and sits in the product sheet) | `e05-done`, `e07-cart` |

**Total: 4 taps + typing. 2 decisions** (what to tap and how to edit it; the new words).

The other way in, the editor's own "قوالب" tool, has two traps of its own: C1 and C2.

### (c) "Print my photos"

| # | Screen | Must notice or decide | Taps | Where a first-timer can get stuck | Picture |
|---|---|---|---|---|---|
| 1 | Photos page. Title, "يبدأ من ١٥ ج.م. للصورة", delivery lines, then the big "اختار الصور" button at 409 px down (on the first screen) | Tap it. On Android a second, red underlined line offers "اختار من المعرض (صورة صورة)" | 1 | The red line reads like an error before anything went wrong (C20) | `f01-photos-first` |
| 2 | The phone's own chooser | Pick photos | phone's own | Not visible in the lab | n/a |
| 3 | Back on the page, **still at the top**. Only the button's words ("ضيف صور تانية") and the bottom bar ("٣ صور، ٣ نسخ · ٤٥ ج.م.") changed | That it worked, and that the photos are further down | 0, about 2 swipes | **The photos are 1.3 screens below, under the print settings. Nothing on screen shows them (C6)** | `f03-photos-added-top` |
| 4 | Print settings: paper, border, size for all | Three choices, all pre-set (glossy, no border, 10 × 15) | 0 to 3 | Low | `f02-photos-scrolled` |
| 5 | "صورك": two cards per row, each with size, copies, "لفّ", "قصّ", ✕ | Copies and crop per photo (optional) | 0+ | Controls are 33 to 38 px high (C19) | `f04-photos-grid`, `f06-photos-crop` |
| 6 | "أضف للسلة" in the bar, then "بنرفع ٢ من ٣ · خلي الصفحة مفتوحة", then the cart | Nothing | 1 | None seen | `f08-photos-uploading`, `f09-photos-cart` |

**Total: 2 taps on the page + the phone's chooser. 1 real decision** (which photos) and 3 pre-set ones. It goes all the way
to the cart.

---

## 2. Findings, ranked by impact

Effort: small = hours, medium = a day or two, large = more. **"editor.js"** means the fix needs `public/js/editor.js`
(main chat only, so it costs more).

### High

**C1. A second template lands on top of the first.** High. Editor, "قوالب" panel, phone and computer.
Tapping a template adds its pieces to whatever is there; it never replaces. A customer who tries a second look gets two
designs on top of each other and a "٢ للمراجعة" warning, and must delete pieces one by one. The panel's own line says
"اختار قالب، وبعدين غيّر الكلام", which invites trying several.
Picture: `i08-second-template`. Code: `addTemplate`, editor.js 2046–2066.
Fix: when the side already holds a template, replace it and show "رجّع اللي قبله" (undo) in the toast; ask only when
the customer has added things of their own. Effort: small to medium. **editor.js.**

**C2. After picking a template, everything is selected as one block and nothing says how to change the words.** High. Phone.
The tools row shrinks to "تم" and "المزيد", the bubble shows two unlabelled icons (group, delete) right under the
design. To change a line the customer must work out: "تم", then tap that line, then "تعديل النص".
Picture: `i02-template-applied`, then `i07-template-line-tapped`. Code: editor.js 2061 ("selected together").
Fix: on phones leave nothing selected and show one line over the design for a few seconds: «دوس على أي كلمة عشان
تغيّرها». Effort: small. **editor.js.**

**C3. Print problems at "Add to cart" come up in the browser's own dialog box.** High. Editor, all screens.
Any note from the check, serious or mild, goes into a plain browser box ("من فضلك راجع قبل الطلب … تضيف التصميم
للسلة برضه؟") with the phone's own OK / Cancel. No picture of the design, no "fix it" button, not the site's look.
One OK and it is ordered: with the name dragged fully outside the print box (message: "ومش هيتطبع") the cart received a
blank T-shirt, saved only by "فريقنا هيراجع ده قبل الطباعة".
Evidence: dialog text logged by `create-tools/s3.js` and `m1.js`; cart after OK in `j06-after-outside-add`; chip and
list before it in `j03-outside`, `j04-outside-check`. Code: `confirm(...)`, editor.js 7645.
Fix: an in-page sheet like the size sheet. Each problem with its own button ("رجّعه جوّه", "غيّره دلوقتي"); main button
"ارجع أصلّح", second button "أضف برضه". "Nothing will print" should stop, not ask. Effort: medium. **editor.js.**

**C4. On a mug the words are edited at about 10 px tall.** High. Editor on a phone, mugs and other wide print areas.
The wrap is 21.9 × 8.9 cm, so on a portrait phone it is a 320 × 118 px strip with empty screen above and below. A
ready design's words sit in a 63 × 30 px box. "تعديل النص" then types directly on the strip at that size. The same
text in the sheet's box is comfortable, and the view zooms in while the sheet is open (`k05-mug-typing`), but that box
is only reached through "المزيد".
Also: nothing labels which part of the strip faces the drinker or sits by the handle; the only cue is two grey brackets.
Pictures: `e01-ready-open`, `e03-edit-on-canvas`, `e04-typed`, `k04-mug-empty`; computer for contrast `h07-desk-mug-ready`.
Fix: on phones "تعديل النص" opens the sheet's text box (as the Text tool already does), which also zooms in. Add two
small words on the strip's ends ("ناحية الإيد"). Effort: small to medium. **editor.js.**

**C5. The kids' T-shirt is drawn at about half the size of every other product.** High for journey (a). Editor, phone.
The shirt is about 190 px wide on a 360 px screen; the print box is 62 px wide; the start prompt is a bare "+"; a typed
name is unreadable once the sheet closes; the "اسحب للتحريك" tag is wider than the print box. Measured scale 0.38
against 0.67 for the adult T-shirt. Hoodie, cap, tote, phone case, cushion and onesie fill the screen properly.
Pictures: `k01-kidstee-open`, `k03-kidstee-done`; good ones for contrast `l-tote-open`, `l-onesie-open`.
Cause (my reading, fairly sure): the editor crops the empty margin off each product photo (`productBox`, editor.js
621–672) and that fails for this photo, so the whole picture is fitted instead.
Fix: correct the kids' T-shirt photo's margins or background (no code), or add a fall-back in `fit()`. I measured 20
of the 119 products; run the same script (`create-tools/m3.js`) over the rest. Effort: small. editor.js only for the
fall-back.

**C6. Photo prints: the photos you just picked are out of sight.** High for this flow. Photos page, phone.
After choosing, the page stays at the top. The customer's photos are 928 px down, under "إعدادات الطباعة". They can add
to the cart without ever seeing the automatic crop of each photo.
Picture: `f03-photos-added-top` (compare `f04-photos-grid`). Code: `addFiles` / `drain` in photos.js 740–777 never scroll.
Fix: on phones put "صورك" above "إعدادات الطباعة" (one CSS `order`), or scroll to "صورك" when the first photo is ready.
Effort: small. Not editor.js.

**C7. Kids' book: after "اعرض كتابي" the next step is 2.8 screens away and looks secondary.** High for this flow. Book page, phone.
The page jumps up to the finished cover (good: the child's name is on it). "أضف إلى السلة" is 2,070 px lower, past the
whole form, with no pointer to it. Down there the eye-catching red button is the switched-off "الكتاب محدّث ✓" and
"أضف إلى السلة" is the white one.
Pictures: `g07-book-made`, `g08-book-made-buttons`. Measured: page at 133 px, button at 2,207 px.
Fix: once the book is made, a bar fixed to the bottom of the screen with the price and "أضف إلى السلة" (the photos
page already has such a bar), and make it the red button. Effort: small. Not editor.js.

### Medium

**C8. At launch wording the first-run prompt loses its words.** Medium. Editor, phone, with prepayment wording on.
The guarantee line makes the bottom bar 105 px instead of 65. The T-shirt shrinks and "ابدأ تصميمك / اكتب هنا، أو
اختار أداة" becomes a bare "+"; the label loses "منطقة الطباعة". Already so today on hoodie, kids' hoodie, apron, polo
and cap, whose print boxes are small on screen (measured by `create-tools/m3.js`).
Pictures: `q01-editor-prepay` against `a01-open`; `l-hoodie-open`.
Fix: keep the guarantee to one short line on phones (the shop already has the short text «ضمان استرجاع الفلوس»,
linking to the same page), and let the prompt's title sit under the box when the box is small. Effort: small. First
part is CSS and text; the second needs **editor.js**.

**C9. Live preview: the header eats a quarter of the screen and there is no way to buy from it.** Medium. Preview, phone.
For clothes in Arabic the four tabs wrap to two rows and the ✕ drops to a third row alone at the far left: the header
is 198 px tall, and with the front/back row the picture starts 253 px down. The only button at the bottom is "حفظ الصورة". After liking the preview the customer must find the
✕, then "أضف إلى السلة". In "ألوان الطباعة" the two pictures are 95 px wide and labelled "(RGB)" and "(CMYK)".
Pictures: `d1-preview-real`, `d2-preview-model`, `d4-preview-proof`; English `n06-preview`; mug (3 tabs, one row) `j01-mug-preview-real`.
Fix: title and ✕ on one row, tabs on one scrolling row («3D» instead of «ثلاثي الأبعاد»); at the bottom "ارجع للتعديل"
and "أضف إلى السلة" (it can close the preview and press the existing button). Effort: small to medium. Probably
`editor.html` + `preview.js` + CSS, not editor.js.

**C10. Kids' book: "printed in English" is only said in small grey text.** Medium. Book page, Arabic.
The tab says «قصة باسم طفلك», the form is in Arabic, and a parent who types «يوسف» gets a red "اكتبه بحروف إنجليزي".
The grey note is under the photo button, a screen and a half down.
Pictures: `g01-book-first`, `g04-book-arabic-name`.
Fix: say it where the book is introduced: «القصة مكتوبة بالإنجليزي» beside the title and under the sample cover.
Effort: small (text). Not editor.js.

**C11. Kids' book: no price until the end of a 3.6-screen page.** Medium. Book page, phone.
"٦٥٠ ج.م." and both buttons sit at 2,190 px of 2,645. The first screen has the cover and no price.
Pictures: `g01-book-first`, `g02-book-buttons`.
Fix: price beside the book's title; the fixed bar from C7 carries it too. Effort: small. Not editor.js.

**C12. Image tool on a phone: file formats first, and (likely) no Gallery on Samsung.** Medium. Editor, "صورة".
The panel opens on a dashed box saying "اضغط للاختيار أو اسحب صورة هنا" (dragging is for computers) and a line of
formats (AI, EPS…), then pixel advice, then "استيراد من رابط". The plain act, "a photo from my phone", is not a button.
Separately: the photos page carries a workaround because Android's "pick many" chooser leaves out Samsung's Gallery
(photos.js 784–793). The editor's file box is also "pick many" and has no such way out (editor.html 231). I could not
test a real Samsung, so this half is inferred.
Pictures: `b07-upload`, English `n03-upload`.
Fix: a solid button «اختار صورة من موبايلك» first, formats in one small line, link import folded. Effort: small
(`editor.html` + texts). The Gallery way out needs a few lines of **editor.js**; check on a Samsung first.

**C13. A normal phone photo is flagged like a problem.** Medium. Editor, after adding a photo.
A 960 × 1200 photo on a T-shirt gets a red dashed frame, an orange "١٠٠ DPI" badge and an amber "١ للمراجعة" chip. The
sheet then says "جودة الطباعة: مقبولة". By the code it also triggers the C3 dialog at "Add to cart". Doubt is raised
at the buying moment over something the shop calls acceptable.
Pictures: `o02-photo-added`, `o03-photo-more-sheet`. Code: `check.okres`, editor.js 5252 and 7581.
Fix: "acceptable" becomes a quiet note in plain words («هتطلع كويسة. لو عندك نسخة أكبر هتبقى أوضح»), with no frame,
no amber chip, no question at the cart. Keep the alarm for truly low quality. Effort: small. **editor.js.**

**C14. Tools sit at the top of the phone, far from the thumb.** Medium. Editor, phone.
Tool row, product button and "تم" are all in the top 110 px. A layout with the tools just above the price bar is
already built and switched off "until checked on real Android phones" (editor.html 26–29).
Pictures: today `a01-open`; the switched-off layout `r01-tools-bottom-open`, `r03-tools-bottom-selected`.
Fix: finish that phone check and turn it on. Effort: small (testing). Not editor.js.

**C15. The size question does not show the price.** Medium-low. Editor, size sheet.
"2XL بزيادة ٥٠ ج.م." is on the sheet but the button stays "أضف إلى السلة". The bar that would show the total is behind
the sheet.
Pictures: `a06-size-ask`, `a07-size-picked`, kids `j05-kids-size-ask`.
Fix: «أضف إلى السلة · ٥٠٠ ج.م.» once a size is picked. Effort: small. **editor.js.**

**C16. The product sheet is four screens of content in a quarter-screen window.** Medium-low. Editor, phone.
1,088 px of content in a 266 px window. It mixes what is being bought (product, colour, size, how many) with editing
tools (print position, print check, layers); its title is «المنتج والطبقات». The product picker is one flat list of
119 products.
Pictures: `before/editor-product.m360.ar.full`, `i03-product-sheet-2`, `i04-product-sheet-3`, `i05-product-sheet-end`. Code: editor.js 4446.
Fix: keep the buying choices in this sheet under the title «المنتج». Give layers and print position a short sheet of
their own: the "المزيد" rows for them open this long sheet today and scroll it (editor.js 2559–2564). Group the picker
by kind. Effort: medium. **editor.js** for the separate sheet and the grouping; the title is text only.

### Low

**C17. Two things on the first screen talk about nothing.** Low-medium. Editor, phone, empty design.
The chip "لسه مفيش حاجة تتفحص" (169 px wide, top left) and the tag "اسحب للتحريك" under an empty print box (it moves
the whole print area, which nobody needs before there is a design). Picture: `a01-open`.
Fix: hide the idle chip until something is on the design (CSS, class `idle`); show the tag only once there is a design
(**editor.js**). Effort: small.

**C18. The library opens with its search box focused.** Low-medium. Editor, "المزيد" then "مكتبة".
On a phone that most likely raises the keyboard over the "الأكثر استخدامًا" grid the customer came to browse.
Picture: `b05-library` (focused box). Code: editor.js 2707. Keyboard not verified.
Fix: focus only on computers. Effort: one line. **editor.js.**

**C19. Photo cards: controls under thumb size.** Low-medium. Photos page, phone.
Copies "−" and "+" are 38 × 36 px, "لفّ" and "قصّ" 68 × 33 px, with no wider tap area; paper and size chips are 38 px
high. The owner's rule is 44. Measured by `create-tools/z1.js`; CSS in `photos.css` 89–98. Picture: `f04-photos-grid`.
Fix: 44 px rows (the card grows about 20 px). Effort: small. Not editor.js.

**C20. Photos, first screen: three small distractions.** Low. Picture: `f01-photos-first`.
The Gallery line is red, underlined and two lines long, always there on Android; "أو اسحبها هنا" speaks of dragging on
a phone; the bar "لسه مفيش صور · الإجمالي ٠ ج.م." with a dead button covers the page from the first second.
Fix: Gallery line as a quiet second button; drop the drag line on phones; show the bar from the first photo. Effort: small.

**C21. Three "more" controls that look alike.** Low. Editor, phone, with something selected.
"⋯" in the top bar (cart, account, save) sits 60 px above "⋯ المزيد" in the element row (all settings), and the
tools row has its own "المزيد". Picture: `a02-after-start`.
Fix: name the element one «كل الإعدادات» with a sliders icon. Effort: small. **editor.js** (the row is built there).

**C22. Small things in the check and the bubble.** Low.
The check sheet repeats the yellow sample-text note word for word above it (`c02-check-warn`). Copy and delete in the
bubble are 2 px apart (measured; undo exists). A sticker's row offers only "تم" and "المزيد" (`o01-sticker-added`).
Effort: small. **editor.js.**

**C23. Arabic wording: mostly friendly, a few formal or uneven spots.** Low. Text only (`i18n.js`, `i18n-photos.js`).
- "أضف إلى السلة" (editor, book) / "أضف للسلة" (photos), while the rest of the pages say «ضيف».
- "اضغط" in some places, "دوس" in others.
- "ثلاثي الأبعاد" (causes the wrap in C9), "استيراد من رابط", "المكان القياسي", "إرجاع".
- Font size shows "32" in the sheet and "٣٢" in the strip (`a02-after-start`, `d0-strip-size`).
No «محل» anywhere in these pages (searched). RTL is right everywhere I looked, including mirrored undo/redo.

**C24. English: clean, two slips.** Low.
"Click to choose or drop an image here" on a phone (`n03-upload`); sheet title "Product & layers" (`n01-product-sheet`).
Everything fits at 360 px; the preview tabs fit one row in English (`n06-preview`).

**C25. Computer: the order column gives its middle to a rarely used control.** Low-medium. Editor, 1366 × 800.
"مكان الطباعة" (five arrow buttons and three lines of help) is always open in the product column and pushes "فحص
الطباعة" below the fold; the check chip then scrolls to it. Space is otherwise well used.
Pictures: `h02-desk-typed`, `h06-desk-panel-end`, `before/editor.desk.ar.full`.
Fix: fold "مكان الطباعة" (a closed `<details>`). Effort: small. `editor.html` + CSS.

**C26. Kids' book: the two-book switch reads as a title and a caption.** Low. Picture: `g01-book-first`.
The chosen book is a white card, the other is plain grey text under it. Fix: two equal chips side by side. Effort: small.

---

## 3. What works well and should be kept

- **Text on a phone.** One tap puts a heading on the product with its sample words selected in a big box; typing
  replaces them (`a02`, `a03`). The view zooms to the print area while the sheet is open.
- **The element row and its strips**: font cards showing the customer's own word, size slider, colour dots, style
  chips (`d0-strip-font`, `-size`, `-colour`, `-fx`).
- **The size is asked, never guessed**, in a sheet that picks first and confirms second, with the size guide (`a06`, `j05`).
- **The yellow sample-text note** with "غيّره دلوقتي" (`c01-sample-left`): clear, placed off the design.
- **The price bar**: price, what is chosen, one red button, always on screen (`a05-done`).
- **"اتحفظ"** in the top bar, and saving by itself.
- **The live preview's content**: realistic, on a model, 3D (`d1`, `d2`, `d3`, `j01`).
- **"المزيد"** with one line per tool saying what it does (`b03-more`).
- **Photo prints**: two cards per row with the real crop, "ممكن تطلع مش واضحة" with a why, undo on changes, upload
  progress with time left and "خلي الصفحة مفتوحة" (`f04`, `f07`, `f08`).
- **Kids' book**: the oval with an eye line for the face (`g05`), picture choices for fruit and animal, the cover
  redrawn with the child's name (`g07`), the page going to the first missing answer (`g03`).
- **Computer layout**: three steady columns; choosing something never moves the product (`h02-desk-typed`).

## 4. Top 5 opportunities

1. **Make templates safe and obvious**: a new template replaces the last one (with undo), nothing left selected, one
   line "tap a word to change it" (C1, C2). Small to medium, editor.js.
2. **One in-page "before you order" sheet** instead of the browser dialog, with a fix button per problem, quiet notes
   for acceptable photo quality, and the price on the size button (C3, C13, C15). Medium, editor.js.
3. **Every product at full size on a phone, and words always edited in the big box**: kids' T-shirt fit, "تعديل النص"
   opening the sheet, mug ends labelled (C4, C5). Small to medium, partly editor.js.
4. **Let the preview close the sale**: one-row header and "أضف إلى السلة" inside it, plus a one-line guarantee so the
   launch bar stays slim (C9, C8). Small to medium, mostly not editor.js.
5. **Photos and books: bring the result to the customer**: picked photos shown at once; the book's price and "in
   English" up front and a fixed "أضف إلى السلة" bar once the book is made (C6, C7, C10, C11). Small, not editor.js.
