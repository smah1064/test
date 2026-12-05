Approved design for #306, second sheet: the matte black card («أسود مطفي»), "let our team place the gloss" («سيب فريقنا يحط اللمعة»), and two states left from the first sheet (owner's yes, 5 Dec)

**One file, two builders.** By Management's rule of 5 Dec 2026 (about 05:50 Cairo), the «editor» chat (second Claude account) builds the editor's parts (`public/js/editor.js`, `public/editor.html`, the editor's own files) and sends a `[MERGE]`; the main chat builds everything else, merges, tests everything together and deploys. Each part below is marked **[editor]** or **[main]**. Anything the «editor» chat needs in a shared file comes as its `// ed:` wiring, merged by the main chat. This file adds to the first sheet's build file `handoff.md` (same folder) and never repeats it: where it says "as in handoff.md", that section applies unchanged.

**Approved by the owner.** In answer to the sheet of cards B1 to F8 (`index-2.html`, `sheets-2/`, 26 pages, each question with our recommendation), Management wrote (5 Dec 2026, about 06:55 Cairo):

> Yes for all except that the team work is only for 50 egp not 100 (ofcourse can be changed from admin panel)

and a minute or two later: "After you finish  . Send it" (his OK to send this file once written and checked). Before that, on the black card (about 06:27 Cairo), with a screenshot of the line under the paper choices:

> It will be black card printed on white paper . But i dont need this sentence

and after it (about 07:00 Cairo), with a screenshot of the proof page's line «حواف الكارت ممكن يبان فيها خط أبيض رفيع بعد القص.»:

> Also dont need this line. Remove it

The sheet's header told him: "A yes approves the design only." His yes means the cards quoted below as he read them, and their pictures, with the changes in the next section.

| Card | Management's decision | For this file |
|---|---|---|
| B1 | Decided before the sheet: black printed on white card; no line under the paper choices | Way 1 only. `black.help.print` is not built |
| B2, B3 | Yes | Build as drawn |
| B4 | Yes, and **no to the edge line** (07:00) | Build as drawn **without** `black.edge` anywhere |
| T1 to T5 | Yes, with the fee **EGP 50**, not 100 | Build as drawn; fee from a setting (below) |
| C1, C2 | Yes | Build as drawn |
| F3 | Yes: one flat fee per item; **EGP 50, changeable from the admin panel** | "Fee and prices" below |
| F4 to F8 | Yes | "F3 to F8 as build rules" below |

**Task:** 2026-12-05-raised-gloss · branch `uiux/design-work` · folder `docs/uiux/work/2026-12-05-raised-gloss/`. Order of authority: this file > `cards-2.md` (B1 to F8, quoted below) > `rulings.md` (12 to 31) > `ds-check-2.md` > `ds-consistency-2.md` > `qa-verdict-2.md` > `ux-spec-2.md` (its last section "Changes after the first drawing" wins over its body) > `notes-C.md`, `notes-D.md` > `mock/gloss-C.css`, `mock/gloss-D.css`. For everything gloss already does, `handoff.md` holds.

## Changed after the pictures (read this first)

The approved pictures are kept as he saw them. Build these three changes, not the pixels:

**(a) The team's fee is EGP 50, not 100, and it is a setting changeable from the admin panel.** His words: "the team work is only for 50 egp not 100 (ofcourse can be changed from admin panel)". So the front-only card is 150 + 180 + **50 = 380** (not 430), and with shipping 75 **= 455** (not 505). The chip reads «سيب فريقنا يحط اللمعة +٥٠ ج.م.» / "Our team places it +EGP 50". Pictures that still show +100, 430 or 505 (from the drawing scripts `mock/d-parts.js:27`, `:37`, `d-t02.js:8-12`, `d-t03.js:22`, `d-t04.js:47`): t01a and t01b (chip and total), t02b (cart), t02c (430, 505), t03a to t03d (430, and 505 in the pay box), t04b (430 in the editor's price). Every amount comes from the fee setting, never a literal.

**(b) No line under the paper choices.** His words (06:27): "But i dont need this sentence". `black.help.print` is not built anywhere; the paper row shows the name line with the price only. Already true in the redrawn b01a; only b00 (an explaining picture, not part of the approved sheet) still shows it.

**(c) No edge line on the proof, nor anywhere.** His words (07:00): "Also dont need this line. Remove it". `black.edge` is **not built**: not on the proof page, not under the paper row, not in a check, an email or a job note. The approved picture b04b part 4 (`b04b-4-decision`, and the full `b04b-proof-black`) still shows the line; it is kept as he saw it. Nothing in the customer's screens mentions a white line on the cut edges any more.

## Who builds what

**Correction after sending (5 Dec, 07:19 Cairo):** the «editor» chat's brief `docs/handoff/editor.md` reached the live branch after this file was checked; where they differ, the brief wins. `public/js/preview.js` and `preview3d.js` are the «editor» chat's own files (no `// ed:` wiring for E5), as are the editor's parts of `public/css/styles.css`; the shared files are the brief's list. Posted on #306 as a note under this file.

| Part | Chat | Files (verified owner) |
|---|---|---|
| E1 The black swatch and its price in the paper row | [editor] | `editor.js:4727-4729` (swatch row, name line) |
| E2 The locked black background, its toasts, the black back | [editor] | `editor.js:2104-2112`, `:2229-2245`, `:5826` |
| E3 The dark-ink warning on cards | [editor] | `editor.js:5696-5754` |
| E4 The marks on black (gloss tint, hatch, halo, no-gloss hatch, size label) | [editor] | `editor.js:1043-1056`, `:1129` |
| E5 The 3D preview on black and its line | [editor] + `// ed:` | `preview.js` is loaded by two pages (`design.html:171`, `editor.html:531`) and loads `preview3d.js` (`preview.js:1026`): shared, so `// ed:` wiring |
| E6 "Who places the gloss?" row, the note, its stop at «أضف إلى السلة» | [editor] | the gloss option rows (handoff.md "What to build") |
| E7 The one-picture box on the Gloss layer (t01c) | [editor] | `editor.js:2300-2380` (uploads, logo test) |
| E8 The team's shop-edit session (her note in the bar, «احفظ تعديل إبداع», the dialog) | [editor] | `editor.js:194`, `:256-258`, `:8056-8100`, `:8711`; `editor.html:509` |
| E9 The ready-design tag and banner (C1) | [editor] | template grid `editor.js:2170` |
| E10 The turn-off and both-to-front dialogs and toasts (C2) | [editor] | `dialog.pod-ask` (`styles.css:2471-2475`: shared CSS, `// ed:`) |
| M1 Cart line and its check label | [main] | `cart.html` |
| M2 Checkout: one tick and its line; delivery text as today, date counted from her approval on the server (F8) | [main] | `cart.html:1484-1491`; `src/app.js:4701-4716` |
| M3 Order page: four states and lines; no date before her approval | [main] | `order.html:306-345`, `:440-446`; `proof.css:126-130` |
| M4 Proof page on black and for team items | [main] | `proof-ui.js:182-235`, `proof-page.js`, `proof.css:43`, `:54` |
| M5 Review card for team items | [main] | `admin.js:4203`, `:4381-4409`; `review.css:44-47` |
| M6 Server: reason, refusals, rejected proof, dates | [main] | `src/app.js:1384-1401`, `:1655-1689`, `:1735-1752`, `:2073-2090`, `:5391` |
| M7 The fee and the black price as data and settings | [main] | `src/products.js:1061-1094`, `:4119-4130`; `src/accounting.js:147`; `admin-accounts.js:471-485` |
| M8 Emails that state a delivery date (not built: picture first) | [main] | `src/notify.js:201-211`, `:843-866` |
| M9 The black card's switch | [main] | `src/catalog.js:128`, `:264-274`; `admin-products.js:1195` |

Shared files and who writes in them: `public/js/i18n.js` and `public/css/styles.css` (loaded by every page): the «editor» chat's new keys and rules come as `// ed:` wiring. `src/products.js` (the black swatch's data, the team choice, the fee's default): main chat; the «editor» chat reads the fields it needs (names in M7) and asks if one is missing. `public/js/i18n-review.js`, `i18n-proof.js`, `i18n-aftercare.js`, `src/i18n.js`: main chat.

## Switched off

**Gloss's one switch (handoff.md "Built switched off") covers the team flow and C1, C2**: the "Who places the gloss?" row, the Gloss-layer box, the team's Review reason, the order-page states, the library tag and banner are all gloss and hide with it; the server refuses a team choice while off (`badOption`).

**It does not cover the black card.** What I found: the switch hides gloss words and choices only; black is a paper (`colors`), not gloss, and works without any gloss printer (any printer prints black on white card). Black must also be **built switched off**, for its own reason: its price is a sample until Management sets it from the printer's quote. The dashboard already turns a product's colour on and off: «المنتجات» → a product → its colours (`admin-products.js:1195`, states on / off / sold out; server `src/catalog.js:128`, refused when off `catalog.js:264-274`, `colorUnavailable`); a staff change there waits for Management's approval (`src/roles.js:239`, `approve: true`). Recommendation (ours): ship the black swatch **off** in the catalogue so Management turns it on there himself, with no new control. One small code point: today a colour can only be turned off by an edit (`catalog.js:128` adds `off`, never removes one written in `products.js`), so a built-in colour that starts off needs the main chat's small change (or a starting catalogue edit). Main chat question 1.

## Fee and prices: where they are set today

- **Product prices:** written in `src/products.js` (business cards `basePrice: 150`, `extraSidePrice: 50`, `:1073-1074`), laid over by Management's own prices from the dashboard «الحسابات» → «الأسعار والتكاليف» (`public/js/i18n.js:1600`): one row per product with the price, «+ كل وجه إضافي» and the sizes (`admin-accounts.js:475-485`, saved at `:654`; server `src/app.js:10765-10813`, `src/accounting.js:147-170`; selling prices need `prices.edit`, `admin-accounts.js:471`; a staff change waits for Management, `roles.js:288`).
- **Delivery prices:** «إعدادات التوصيل والدفع» (`admin-accounts.js:861-900`, `admin.html:429-437`; server `app.js:10835-10848`; `roles.js:293-294`).
- **Option prices** (lamination +60 per 100, gloss): in `src/products.js` only (`:1077-1087`, summed by `optionsPrice`, `:4119-4130`). **No dashboard screen edits an option's price.** A paper (colour) has no price at all today.

So: a dashboard screen already edits such numbers, but the team's fee is **not** added to it from this file: the column was never drawn, so it comes to Management as a picture first (`[DESIGN]`). Built meanwhile: the fee is a stored setting with default **50** on `bizcards` and `foldedcards` (the gloss products) that the server reads for every total; it changes in the stored setting only until the screen is approved (main chat question 2).

**Black's price:** +EGP 40 per 100 cards is a **sample**; Management sets the real one from the printer's quote, and the main chat writes it in as data (per pack, like lamination). No dashboard field for it is in this file (main chat question 3).

## The cards as he read them

Quoted from `cards-2.md` as he read them. Where they say +EGP 100, 430, 505 or keep the edge line, "Changed after the pictures" wins. The cards' "Effort" and "Pictures" lines are left out here; the pictures are listed under "Pictures".

> **The matte black card you asked for from launch, and "let our team place the gloss" you said yes to (G4).**
> **Reply with "yes for all", or a no for any of them by its number (B2 to C2, F3 to F8), and "no to the edge line" if
> you want B4's line off the proof.**
> **A yes approves the design only. After your yes, the build file goes to the «editor» chat for the editor's parts and
> to the main chat for the rest (the team's Review screen, the order page, the proof page), once you say "send it".**
> **Gloss adds no days, and no extra days are shown or promised for it, as you said ("B"). The checkout keeps today's delivery choices (see F8). The pictures are in Arabic; each has an English twin.**
>
> ## The matte black card (B1 to B4)
>
> You said: "I would add matte black card from launch, time is the same like all products on our website".
>
> ### B1. Decided: the black card is black printed on white card
>
> - **Your words (5 Dec):** "It will be black card printed on white paper . But i dont need this sentence". So the black
>   card is black printed on the white card we already use, and the line under the paper choices is not shown.
>
> ### B2. Is this how the customer chooses black?
>
> - **Today:** the paper row has three round swatches. A paper never shows a price.
> - **After:** a fourth swatch, black, after kraft. Its name line reads «الورق: أسود مطفي +٤٠ ج.م.» / "Paper: Matte
>   black +EGP 40". Her card turns black at once, and a short message
>   says «ضفنا خلفية سودا ورا التصميم.» / "We added a black background behind your design." with «تراجع» / "Undo".
>   Total for 100 cards designed on both sides: 200 + 40 = 240 ج.م.
>   The paper row shows the name and the price only; the line under it is gone, as you said.
> - **Your yes also covers:** black on business cards only for now; each other product gets its own picture. The price
>   covers both faces (the back is black too). Gloss works on black (it is matte). Choosing another paper takes the black
>   away, with «شيلنا الخلفية السودا لأن الورق اتغيّر.» / "We removed the black background because the paper changed."
>   and «تراجع». Black can sell out like any paper. Same time as every card.
> - **Not covered:** the real price (+40 is a sample; you set it from the printer's quote).
> - **Changes something you approved?** It adds a swatch. It is the first time a paper shows a price; it sits in the name
>   line, not on the swatch. The name follows the page's own «أبيض مطفي»: «أسود مطفي» / "Matte black".
> - **We recommend:** yes.
>
> ### B3. Is this how printing on black works in the editor?
>
> - **Today:** the card's colour shows only on the screen; a black card would arrive white.
> - **After:** the black is printed: a locked layer «خلفية سودا» / "Black background" covers both faces to the edge. It
>   cannot be deleted; a tap says «الخلفية السودا جزء من الكارت الأسود. غيّر الورق لو عايز تشيلها.» / "The black
>   background is part of the black card. Change the paper to remove it." An empty back stays black, with the line
>   «ظهر الكارت أسود برضه، حتى لو سبته فاضي.» / "The back is black too, even if you leave it empty." New text starts
>   white. A dark word gets a warning: «… مش هيبان تقريبًا على الكارت الأسود. اختار لون فاتح، أو ضيف إطار.» / "… will
>   hardly show on the black card. Pick a light colour, or add an outline."
> - **Your yes also covers:** today's "hardly shows" warning speaks of garments and does not run on cards; cards get these
>   words. The size line above the card is drawn dark, so it can be read next to a black card.
> - **Not covered:** a dark logo or photo she uploads is not warned about (the warning reads words only).
> - **Changes something you approved?** No.
> - **We recommend:** yes. Without the locked black layer, she sees a black card and gets a white one.
> - **Small print:** picture 1 shows an empty back on purpose; the front is designed in the other pictures.
>
> ### B4. Is this how gloss looks on black: in the editor, the preview and the proof?
>
> - **Today:** the gloss marks were drawn for white cards; on black they would not show.
> - **After:**
>   1. **Editor:** a lighter violet marks the gloss on black (the usual violet does not show on black), with a white
>      outline; the edge where gloss is not allowed gets white hatching and its label «حافة». The bar reads «اللمعة على
>      ٢٦٪ من الوش الأمامي» with «تمام». Total with gloss on both sides: 200 + 40 + 230 = 470 ج.م.
>   2. **Preview:** the turned card shows the shine on the border and the logo (over the white name it hardly shows; see below), with the line «على الكارت الأسود اللمعة بتبان لما الكارت يتحرك
>      قدام الضوء. الصورة دي تقريبية.» / "On a black card the gloss shows when the card moves in the light. This
>      picture is a guide."
>   3. **Proof:** three views per side on black, the rows «لمعة بارزة 3D» «الوجهين» and «السلوفان» «مط (داخل في السعر)»,
>      the white-edge line (B4's edge line, below), and the same two ticks as on white cards.
> - **The edge line on the proof:** the proof page keeps one short line of its own, «حواف الكارت ممكن يبان فيها خط أبيض
>   رفيع بعد القص.» / "The cut edges may show a thin white line.", so she is told once before she approves. It can go
>   too: say "no to the edge line". We recommend keeping it: it is the one place it protects us against a complaint.
> - **What the designer found:** raised gloss over white ink on black shows only faintly in the preview; it shows best
>   on the dark parts (the border, the logo). The real effect must be judged on a printed sample.
> - **Changes something you approved?** It adds the black version of the marks you approved in G1; the white card's
>   marks do not change. The lighter violet is new on the design area (it is a colour the site already uses elsewhere).
> - **We recommend:** yes, with the edge line kept, and ask the chosen printer for a printed sample on black before
>   launch.
>
> ## "Let our team place the gloss" (T1 to T5)
>
> You said yes to the idea (G4): for designs uploaded as one picture, with staff time counted in the price.
>
> ### T1. Is this how the customer asks our team to place the gloss?
>
> - **Today:** a customer who uploaded her whole card as one picture cannot tap its parts; she can only draw shapes.
> - **After:**
>   1. With gloss on and a one-picture design, a new row «مين يحط اللمعة؟» / "Who places the gloss?": «هحط اللمعة بنفسي» /
>      "I'll place it" and «سيب فريقنا يحط اللمعة +١٠٠ ج.م.» / "Our team places it +EGP 100", with the line «هنحط
>      اللمعة ونبعتلك بروفة توافق عليها. مفيش حاجة بتتنفّذ قبل ما توافق.» / "We place the gloss and send you a proof
>      to approve. Nothing is made before you approve."
>   2. A box «قولنا إيه اللي يلمع» / "Tell us what should shine" (example: «مثلًا: الاسم واللوجو بس، من غير الإطار.»).
>   3. With the box empty, «أضف إلى السلة» opens the box with «اكتب إيه اللي يلمع الأول.» / "Write what should shine
>      first." No pop-up.
>   4. On the Gloss side she meets the same offer: «تصميمك صورة واحدة، فمش هينفع تدوس على أجزائه. ارسم الأشكال اللي
>      عايزها تلمع.» with the button «سيب فريقنا يحط اللمعة».
>   Prices: front-only card 150 + gloss on the front 180 = 330 before; with the team + 100 = 430 ج.م.
> - **Your yes also covers:** the row shows only for a one-picture design; otherwise nothing changes. If she adds her own
>   words, the choice returns to her: «تصميمك مابقاش صورة واحدة، فرجّعنا اللمعة عليك.» with «تراجع». Her note is kept
>   if she turns gloss off and on again.
> - **Not covered:** the fee's rule (F3 below).
> - **Changes something you approved?** It adds the row you said yes to in G4. Nothing removed.
> - **We recommend:** yes.
>
> ### T2. Is this the design, cart and checkout for a team item?
>
> - **After:**
>   1. **Design:** the Gloss half is gone for that side; in its place «فريقنا هيحط اللمعة على الوش الأمامي. هتشوفها في
>      بروفة الأول.» / "Our team will place the gloss on the front. You'll see it in a proof first."
>   2. **Cart:** «لمعة بارزة 3D · الأمام · فريقنا هيحطها», 430 ج.م.
>   3. **Checkout:** she approves her own artwork with one tick, and reads «اللمعة لسه مش موجودة هنا. هنبعتلك بروفة
>      تانية لما فريقنا يحطها.» / "The gloss isn't here yet. We'll send you a second proof once our team has placed it."
>      She pays in advance by transfer, as on every order: 430 + 75 shipping = 505 ج.م.
> - **Changes something you approved?** Yes, a little: G1's checkout proof has two ticks on gloss items; a team item has
>   one there, because there is no gloss to see yet. The second tick comes on the team's proof (T5).
> - **We recommend:** yes.
>
> ### T3. Is this what her order page says, step by step?
>
> - **Today:** the order page says printing starts soon and shows a delivery date, which would not be true here.
> - **After:** four moments, each with its own line, and no delivery date and no tracking until she approves:
>   1. **Not paid:** «أول ما التحويل يتأكد، فريقنا هيحط اللمعة ويبعتلك بروفة.» and «استلمنا طلبك. فريقنا هيبدأ في
>      اللمعة أول ما التحويل يتأكد.»
>   2. **Team working:** «فريقنا بيحط اللمعة» and «استلمنا طلبك. فريقنا بيحط اللمعة الأول.»
>   3. **Proof waiting:** «في بروفة مستنياك» and «راجع البروفة ووافق عليها.», the button «راجع البروفة ووافق عليها», and
>      «الطلب بيروح للمطبعة أو الورشة بعد ما توافق على البروفة.» / "Your order goes to the printer or workshop after
>      you approve the proof." (F7 below).
>   4. **She asked a change:** «فريقنا بيعدّل اللمعة» and «وصل طلبك. هنبعتلك بروفة جديدة.», with her words.
> - **Your yes also covers:** after she approves, the normal lines, date and tracking come back.
> - **Changes something you approved?** For this item only, the order page's "starting soon" lines, date and tracking
>   wait for her approval. Other items do not change.
> - **We recommend:** yes. Nothing promised before she approves.
> - **Small print:** the payment box in picture 1 is cut short to fit the screen.
>
> ### T4. Is this the team's screen on the dashboard?
>
> - **After:**
>   1. **«المراجعة»:** the item carries «العميل طلب إن فريقنا يحط اللمعة», her note under «إيه اللي يلمع», and «مدفوع»
>      (or «مستنية الدفع» with «لسه ما اتدفعش: ابدأ لما التحويل يتأكد.»). No amounts on the card. «وافق على الطباعة» is
>      greyed, with «العميل لسه ما شافش اللمعة. حطها وابعتله البروفة الأول.»
>   2. **The editor:** «عدّل التصميم في المحرر» opens her design with her note in a bar under it («العميل عايز يلمع:
>      «…»»); the team draws the gloss over her picture, with the same checks she has.
>   3. **Sending it:** the save window asks «غيّرت إيه (للعميل)» and offers only «ابعته للعميل يوافق» and «إلغاء».
> - **Your yes also covers:** Operations and Management see it; Finance and the storekeeper do not. The server refuses an
>   approval before she has seen the gloss, not only the screen. When she approves, the item goes to «الإنتاج» and on to
>   a printer or workshop as usual. Staff can still approve for her with a note if she confirmed by WhatsApp, as today.
> - **Not covered:** the rule behind the greyed button (F6 below).
> - **Changes something you approved?** Adds a reason and a note to «المراجعة»; for team items only, the approve button
>   waits and the save window loses "print without asking".
> - **We recommend:** yes.
> - **Small print:** drawn signed in as Management on a test copy, with a test customer.
>
> ### T5. Is this the proof she approves?
>
> - **After:**
>   1. The team's note, then «الطلب بيروح للمطبعة أو الورشة بعد ما توافق على البروفة.», three views per side, two
>      ticks («شفت التصميم واللمعة في المعاينة ووافقت على مكان اللمعة.» is the second), «موافق، اطبعوه».
>   2. Second tick empty: «علّم على المربع التاني علشان تأكد مكان اللمعة.»
>   3. Asking a change: a box for her words; then «وصل طلبك. فريقنا هيعدّل اللمعة ويبعتلك بروفة جديدة.» with only «شوف
>      طلبك» (no link to edit it herself).
> - **Not covered:** the rules about change rounds, payment and the wait line (F4, F5, F7 below).
> - **Changes something you approved?** No: it is G1's proof with the team's note.
> - **We recommend:** yes.
>
> ## Two leftovers from the first sheet (C1, C2)
>
> ### C1. Is this how a ready design with gloss opens?
>
> - **After:** in the designs list, a tag «لمعة بارزة» / "Raised gloss". On opening: «التصميم ده معمول فيه لمعة بارزة
>   (٢٣٠ ج.م. زيادة). تشغّلها؟» with «شغّلها» and «لأ، من غير لمعة». The total stays 200 ج.م. until she says yes.
> - **Your yes also covers:** «شغّلها» turns gloss on as in G1 (matte set, price shown); «لأ» opens the design as plain
>   print, its gloss kept hidden. Nothing is ever priced without her yes.
> - **Changes something you approved?** No.
> - **We recommend:** yes. Most customers will meet gloss this way.
>
> ### C2. Is this how gloss is turned off, and "both sides" changed to "front"?
>
> - **After:**
>   1. **Turning off with 3 parts glossed:** «نقفل اللمعة؟» / "Turn gloss off?", saying the gloss leaves the order but is
>      kept, with «اقفل اللمعة» and «سيبها». Then «اللمعة اتقفلت. هنفتكر اختياراتك لو شغّلتها تاني.» with «تراجع». Total
>      430 becomes 260 (200 + 60: the matte lamination stays and costs its own 60).
>   2. **Both sides to front, with gloss on the back:** «نشيل لمعة الوش الخلفي؟» / "Remove the back's gloss?", saying the
>      back's gloss is kept, the front's stays, and the new price (430 becomes 380 = 200 + 180); «شيل لمعة الوش الخلفي» and «سيبها».
> - **Changes something you approved?** No.
> - **We recommend:** yes. It is the one step that could lose her work, so it asks first and can be undone.
>
> ## Decisions not tied to one picture (F3 to F8)
>
> F1 and F2 are settled: you chose black printed on white card (B1).
>
> ### F3. Should the team's fee be one flat amount per item (not per side, not per quantity)?
>
> - **We recommend:** yes, counted from the staff time; look at it again after 30 days. +EGP 100 is a sample.
>
> ### F4. Should one change round be included in the fee, and any more be agreed with her by message?
>
> - **We recommend:** yes.
>
> ### F5. Should the team start only after her payment is confirmed?
>
> - **We recommend:** yes. No staff time on unpaid orders; an unpaid order is cancelled at the end of its hold, as today.
>
> ### F6. For team-placed gloss, should "print without asking the customer" be switched off, and «وافق على الطباعة» wait until she has seen the gloss?
>
> - **We recommend:** yes. Her yes on where the gloss goes is the point.
>
> ### F7. Should she see one plain line, with no number, saying the order goes to the printer or workshop after she approves?
>
> - **We recommend:** yes. It is drawn in T3 and T5; with a no, it comes out.
>
> ### F8. At checkout the site shows a delivery date, as today. For a team item, should that date count from her approval of the proof?
>
> - **We recommend:** yes, and until then her order page shows no date (as drawn in T3).

## Every number in one place

All are settings or data, never literals in the screens. Samples are marked.

| Number | Value | Source |
|---|---|---|
| Team fee, one flat amount per item | **EGP 50** (pictures: 100) | Management, 06:55 |
| Black paper, per pack | **+EGP 40 per 100 cards: a sample**; real one from the printer's quote | ruling 14 |
| Gloss prices | as handoff.md (Front +180, both sides +230 per 100, samples) | ruling 6 |
| Sums | black 200 + 40 = 240; + gloss both sides 230 = 470 · team (real fee) 150 + 180 + 50 = 380; + 75 shipping = 455 · before choosing the team 330 · C1 200 until she says yes · C2 430 → 260 (matte lamination stays, +60); both sides → front 380 | cards, rulings 20, 31 |
| Black swatch | hex in `#111` to `#1a1a1a`; the pictures use `#1d1d1d` | ds-check-2 §2 |
| One picture | only images on the side; largest ≥ **60%** of the print area; not a transparent-background logo | ux-spec-2 B2 (ours) |
| Note | maxlength **500**; counter from **80%**; `dir="auto"`; 16 px; min-height 96 | ux-spec-2, ds-check-2 N2 |
| Change rounds in the fee | **1** (F4) | Management |
| Product sheet on t01 | at most **62dvh**, scrolls inside | ruling 21 |
| Touch targets at 360 | **44 px**: toast action, dialog buttons, both N1 chips, the Gloss-layer button, the order page's proof button | ds-check-2, notes-D |
| Ready banner | pushes the stage down by its height (**215 px** at 360 in c01b) | notes-C |

**Marks on black** (ds-check-2 §1; contrast on `#1a1a1a`):

| Mark | On black | Contrast |
|---|---|---|
| Gloss outline | solid 1.5 px `#b07cf0` (the colour of `review.css:22`) | 5.8:1 |
| Gloss hatch | 45°, 1.5 px `#b07cf0`, period 5.5 | 5.8:1; 3.2:1 on the fill |
| Gloss fill | `rgba(176,124,240,.35)` (supports only) | 1.8:1 |
| Halo | `rgba(255,255,255,.95)`, 1 px outside the outline | 16:1 |
| No-gloss hatch | −45°, 1 px `rgba(255,255,255,.8)`, period 6 | 11.4:1 |
| Trim / print edge | white .8 dashed `[6,4]` 1.25 px (already in code) | 11.4:1 |
| Sparkle, «حافة» label, selection frame, safe / bleed / red lines | unchanged | 16:1 / 17:1 / 3.5:1 / 4.2, 3.2, 3.9:1 |
| Fold band (later products) | fill unchanged; dash-dot line inside the band | 14:1; 6.3:1 |
| Print ghost 50% | white ink → `#8c8c8c` | 5.2:1 |
| Print-area size label outside the card | `--ink-2` `#4a5160` (today `#f1f2f4` on a dark paper, `editor.js:1129`, 1.04:1 on the stage) | 7.96:1 |

Never `#6b2fb3` as a line on black (2.2:1); never `#b07cf0` on a light paper or the page chrome. The page stays light; only the card is black.

**Shine on black (3D preview), as approved in b04a:** band core **70%** white, width **10%** of the card, 30° from vertical, clipped to the glossed shapes (name included); rims 1 px, top-left `rgba(255,255,255,.9)`, bottom-right `rgba(255,255,255,.25)` instead of the shadow; no violet. ds-check-2 asked for core .55 and 8%; the picture he approved has 70% and 10% (notes-C row 7, QA finding 5): build the picture's, as settings the printer's sample may change.

**New parts** (ds-check-2 §4): N3 `.item-proof-state.wait-pay` `#eef1f6` / `#2b3140` (11:1); N4 `.rv-reason.rv-r-gloss` `#f3e8ff` / `#6b2fb3` / `#e9d5ff`, 12 px / 700 (6.6:1). Drawing CSS: `mock/gloss-C.css`, `mock/gloss-D.css` (use their tokens, not the mock class names `.gt-*`, `.gl-*`).

## What to build: the «editor» chat's parts

**E1. Black swatch.** On business cards only: their own paper list (white matte, white glossy, kraft, black), not the shared `PAPER_FINISH` (`products.js:1061`), which postcards and bookmarks also use (`:2125`, `:2200`). A fourth `.swatch` after kraft. The price goes in the name line, never on the swatch: «الورق: أسود مطفي +٤٠ ج.م.» / "Paper: Matte black +EGP 40", price as `<span style="opacity:.7">` (as `editor.js:4746`); price 0 shows nothing. Sold out: today's dashed swatch and «خلصان». No line under the row (change b). The total updates at once.

**E2. Locked black background.** Choosing black adds one layer «خلفية سودا» (`black.layer`), black into the bleed, on **both faces**, behind everything; today's `.layers li` row with a closed lock in the accent colour, no delete, no drag (`li.locked`, notes-C row 10). Tapping it or trying to delete it shows `black.locked`. Toast `black.bgOn` with «تراجع». Choosing another paper removes it from both faces, toast `black.bgOff` with «تراجع». A face left empty still prints black: `has()` (`editor.js:5826`) must count this layer on a black card (today it ignores 'Background'); the empty back shows `black.back` in the inside-note slot (`.gloss-inside-note`, top 60 px, 13 px / 400 `--ink-2`, no box: ruling 22). An empty back is printed but not charged as a second side (our reading of "the price covers both faces"). Black fills before the layers load (no white flash). New text starts white (`inkFor`, already).

**E3. Dark-ink warning.** `check.inkOnColour` (`editor.js:5696-5754`) runs today only without a fixed surface and reads garment colours; feed it the chosen paper on cards and use the new words `black.check.ink` (warn, chip and list as today, red dashed outline on the word). A dark uploaded logo or photo is **not** warned (not drawn; "Not in this file").

**E4. Marks on black.** The table above, whenever the card's surface is dark (use `inkFor`'s test). The size label outside the card is `--ink-2` on every paper.

**E5. 3D preview on black.** As above; the line `black.pv.note` takes its own row in `.pv-foot` (`#pv-hint`, `editor.html:456-457`; `gloss-C.css`: `flex: 1 1 100%; order: -1`). `preview.js` is shared: `// ed:`.

**E6. Who places the gloss? (N1, N2).** Shows under the gloss chips only while gloss is on and at least one glossed side is one picture (B2 test above); hidden otherwise, never greyed. Chips «هحط اللمعة بنفسي» (default, ruling 25) · «سيب فريقنا يحط اللمعة +{fee}»; English "I'll place it" · "Our team places it +{fee}" (two columns; one column in both languages only if the English takes three lines). Help line `gloss.team.help` (mixed sides: the same line, no extra words). Team chosen: the note box opens (`gloss.team.note`, placeholder `gloss.team.ph`; no counter: `maxlength` stops typing). The pill's Gloss half goes for that side and `gloss.team.printNote` takes the pill's place (ds-check-2 conflict 4: in place of, not under, the pill); no tint, meter or "nothing glossed" warning for that side. «أضف إلى السلة» with the note empty: no dialog; open the sheet, scroll to the box, `gloss.team.needNote` under it (`role="alert"`), focus in the box. If the side stops being one picture (she adds words, replaces the picture): the choice returns to her, toast `gloss.team.reset` with «تراجع», note kept. Gloss off with the team chosen: off at once (nothing is glossed), note kept. The design carries the choice per side and the note.

**E7. The Gloss-layer box (t01c).** Next to `gloss.onePicture`, the white "card on the stage" (the meter's look: ruling 22) with the button «سيب فريقنا يحط اللمعة» / "Let our team place the gloss" (44 px), which sets E6's choice and opens the sheet at the note. The logo test (`POD_LOGO.logoColours`, `editor.js:2358`) must run on cards, not only on laser products (`logosOnly`, `:579`).

**E8. Shop edit for a team item.** Opened from Review (`editor.js:256-258`). The bar (`#shop-edit-bar`, `:8711`) shows `shopEdit.bar` and `gloss.team.staffNote` with her note (`dir="auto"`, `<bdi>`). The Gloss layer opens; the team draws gloss shapes and text over her faded picture, with her checks and stops. «احفظ تعديل إبداع» opens the dialog (`askShopEdit`, `:8056-8100`) with the label `shopEdit.noteLabelGloss`, the empty-note message as today (`shopEdit.noteNeeded`, `i18n.js:1134`), and only «ابعته للعميل يوافق» and «إلغاء»: the print button `#shop-edit-print` (`editor.html:509`, `:8061`) is not shown for a team item (the server refuses it too, M6).

**E9. Ready design (C1).** In the Templates grid (`editor.js:2170`, `.template-btn`) a design that carries gloss gets the tag `gloss.tag.lib` «لمعة بارزة» **under its name, in the flow**, never over the picture (12 px / 700, `#f3e8ff` / `#6b2fb3`). On opening it: the banner (white card on the stage, `--line` border, radius 12, two stacked 44 px buttons, «شغّلها» primary) with `gloss.ready.banner`, `gloss.ready.on`, `gloss.ready.skip`; the stage moves down so the banner covers nothing of the card. The total stays without gloss until «شغّلها». «لأ، من غير لمعة» opens it as plain print with its gloss kept hidden. No days in the banner.

**E10. Turning off and both → front (C2).** `dialog.pod-ask`: turning gloss off with parts glossed: `gloss.off.title`, `gloss.off.body.*`, «اقفل اللمعة», «سيبها»; toast `gloss.off.done` with «تراجع». "Both sides" → "Front" with gloss on the back: `gloss.front.title`, `gloss.front.body.*` (ends with the new price), `gloss.front.confirm`, «سيبها»; no toast after it (not drawn). The buttons stack at 360 (`flex: 1 1 140px` in a 288 px box), as drawn. When `{price}` ends in «ج.م.», the sentence adds no second full stop.

## What to build: the main chat's parts

**M1. Cart.** Line «لمعة بارزة 3D · الأمام · فريقنا هيحطها» / "3D raised gloss · Front · our team places it" (the gloss name · the side · `gloss.team.cart`, ruling 26), with the fee in the item's price. Black shows as the paper «أسود مطفي» like any paper. The check label for a team item: see main chat question 6.

**M2. Checkout.** A team item's proof has **one** tick (her artwork) and the line `gloss.team.proofLater` under it (t02c). The delivery choices and their date text stay exactly as today (`delivery.by`, `cart.html:1488-1491`). No new checkout words are built: the line saying the date counts from her approval was never drawn, so it comes as a picture first (`[DESIGN]`). The server counts the date from her approval (F8).

**M3. Order page (t03a to t03d).** For a team item, before her approval of the team's proof: no `.dlv-top` date line (`order.html:443-446`), no tracking card, and these pairs instead of `item.queued`, `pay.printingSoon`, `track.placed.hint` (`i18n.js:1483`, `:2058`; `i18n-aftercare.js:31`), in a team variant of `proofStateHtml` (`order.html:316-335`):

| State | Item box | Order line |
|---|---|---|
| Not paid (t03a) | `.wait-pay`: `gloss.team.afterPay` | `gloss.team.placed.pay` |
| Paid, team working (t03b) | `.review`: `gloss.team.item.working` + `gloss.team.working` | `gloss.team.placed.work` |
| Proof waiting (t03c) | `.awaiting_approval`: `gloss.team.item.proof` + `item.awaitingHint`, button `item.openProof` (44 px) | `gloss.team.placed.proof`, then `gloss.team.waitApprove` above the button |
| Change asked (t03d) | `.review`: `gloss.team.item.change` + `item.yourNote` | `gloss.team.placed.change` |

After her approval the normal lines, the date (counted from her approval) and tracking come back.

**M4. Proof page.** On black: the Artwork and Gloss-over views in `.proof-art-box.is-dark` (`#1f2329`, `proof.css:54`; `proof-ui.js:182`, `:235`), the card contained; Gloss only stays solid `#6b2fb3` on white; the rows «الورق: أسود مطفي» and «السلوفان» «مط (داخل في السعر)»; **no `black.edge` line** (change c); two ticks as on white cards. A team item's proof: the team's note (`proofPage.note`), then `gloss.team.waitApprove`, three views per glossed side, two ticks (the second `gloss.proof.ok`, empty → `gloss.proof.needOk`), «موافق، اطبعوه». Asking a change: her words, then `gloss.team.doneReject` with only «شوف طلبك» (no "edit it yourself" link).

**M5. Review card.** Reason `rv.reason.glossTeam` (`.rv-reason.rv-r-gloss`, in `rvReasons`, `admin.js:4203`); her note under `rv.glossTeam.note` in a `.notice` (`dir="auto"`, wraps, never cut); the payment pill as today; unpaid: `rv.glossTeam.waitPay`. «وافق على الطباعة» (`admin.js:4392`) is **disabled** until she has approved the team's proof, with `rv.glossTeam.noApprove` shown beside it as text (never a tooltip only; pattern `admin.js:1711`). Help line `rv.shopEditHelpGloss` replaces both `rv.shopEditHelp` and `rv.shopEditHelpTeam` for a team item (`admin.js:4409` picks one by role). No amounts for Operations (`NO_AMOUNTS`, `app.js:7364`). Seen by Operations and Management (`review.work`, `roles.js:78`); not Finance or Warehouse.

**M6. Server.**
- `reviewReasons` (`app.js:1384-1401`) gets `glossTeam` when an item has a team side.
- Refuse a team choice with an empty note (`glossTeamNoteNeeded`), a team side that is not one picture or while gloss is off (`badOption`), and black where the product has none (today's `unknownColor` / `colorUnavailable`).
- **`glossTeamNotYet`** on: Review approve while the team's proof has not been approved (`app.js:1745-1752`: today a plain approve with files matching her checkout approval goes straight to `queued`, which here would print without gloss); and `POST /api/admin/items/:itemId/shop-edit/print` (`app.js:2081`) for a team item. The existing approval for her with a note while the proof is with her (`app.js:1735-1744`) stays.
- Her rejection of a team proof (`app.js:1661-1666`): no new edit link (`newReviseLink`); back to the team's list (`review`, reason kept) with her words.
- Dates: at payment (`app.js:5391`) a team item's order gets no date; at her approval (or the staff approval for her) the date counts from that moment.

**M7. Data and settings.** Business cards' own paper list with black (`price` per pack, sample 40). The paper's price must reach every total: `optionsPrice` (`products.js:4119`) adds options only, so add the chosen paper's price where it is used (`app.js:4163`, `:4171`, `:4227`, `:5012`) and in the editor's total (`editor.js:6260-6275`, `unitPrice` and `optionsPrice(sizeId)`: the «editor» chat's file, so tell it the field names; `design.js:182-199` has its own `optionsPrice` for layered products). Scaling: as option prices (`products.js:4150`). Fee: a stored setting, default 50 (above), no dashboard field until its picture. Black takes its blank from the white card's stock (black printed on white card: no new blank, «خامة سادة» unchanged).

**M8. Emails.** The order-placed and payment-confirmed emails state a delivery day (`notify.js:201-211`, `:843-866`). Not built from this file: the change comes as a picture first (main chat question 5). The emails stay as today.

**M9. Black's switch.** As "Switched off" above.

## F3 to F8 as build rules

- **F3. One flat fee per item:** not per side, not per pack. Added once to the item's price when any side is placed by the team; amount from the setting (default 50). Shown as the chip's price and in the item's total; never on the Review card.
- **F4. One change round included;** more are agreed with her by message (the team's rule, no screen). She can always ask for a change on the proof; nothing stops her or charges her on screen.
- **F5. The team starts only after her payment is confirmed** (prepayment only: Vodafone Cash or InstaPay transfer). Before that: t03a on the order page, `rv.glossTeam.waitPay` on Review. An unpaid order is cancelled at the end of its hold as today, with no team time spent.
- **F6. No printing before she has seen the gloss, on the screen and on the server:** «وافق على الطباعة» disabled with its reason; no «اطبعه من غير ما تسأل العميل» in the save dialog; the server answers `glossTeamNotYet` to both (M6). The one exception stays as today: staff record her approval with a note when she confirmed another way while the proof is with her.
- **F7. One plain line, no number:** `gloss.team.waitApprove`, on the order page in the "proof waiting" state (t03c, above the button) and on the team's proof under the team's note (t05a). Nowhere else.
- **F8. A team item's delivery date counts from her approval of the team's proof.** Checkout keeps today's date text (a new line is not drawn: picture first); the order page shows no date before her approval; the emails stay as today until their picture comes; at approval the date is set as today's `deliveryFor` from that moment (standard 5, express 2 business days, `products.js:4201-4225`). No days are added for gloss (handoff.md, "B").

## States and edge cases

| Screen | State | What shows |
|---|---|---|
| Paper row | default / black chosen / black sold out / black off | 3 or 4 swatches; name line with price; dashed «خلصان»; swatch absent |
| Canvas, layers, checks | loading; empty back; tap the black layer; paper change; dark word | as E2, E3 |
| Gloss on black | tint, zones, meter, preview | marks table; meter and pill unchanged on the light stage; `black.pv.note` |
| Sheet | not one picture, or gloss off | no N1 row |
| Sheet | N1 default, team, note empty, note at the limit, mixed sides, no longer one picture | as E6; `maxlength` stops typing |
| Sheet | gloss off with team chosen / with parts glossed | off at once, note kept / dialog C2 |
| Library | design with gloss | tag; banner on opening; total without gloss until «شغّلها» |
| Cart | team item; server refusal | cart line; `glossTeamNoteNeeded` or `badOption` |
| Checkout | team item | one tick + `gloss.team.proofLater`; options count from her approval |
| Order page | not paid / working / proof waiting / change asked / approved | M3 table; after approval today's lines, date, tracking |
| Proof page | team proof; second tick empty; change asked; approved; replaced by a newer proof | M4; `gloss.proof.needOk`; `gloss.team.doneReject`; `proofPage.doneApprove`; today's `proofPage.replaced` |
| Review | team item unpaid / paid / proof with her / she asked a change | reason, note, `rv.glossTeam.waitPay`; edit opens the editor; today's `rv.awaitingNote`; back in the list with her words |
| Review | approve before her approval | button disabled with `rv.glossTeam.noApprove`; server `glossTeamNotYet` |
| Review | Finance or Warehouse | no «المراجعة» (no `review.view`) |
| Shop edit | stale design; a gloss stop | today's `shopEditStale`; same stops as for her |
| Any | offline | today's request-failed message; the note stays with the design |
| Biggest case | 1,000 cards, both faces black, long Arabic name glossed, a 500-character Arabic note with English words and numbers | price with Arabic digits and separators; checks grouped; the note wraps on Review and in the bar (`<bdi>`), never cut |

## Wording

Arabic is Egyptian; «…» in Arabic, “…” in English; numbers through `POD.num` / `POD.money`. Keys with [e] are the «editor» chat's (`public/js/i18n.js`, `// ed:`); [m] the main chat's. Existing keys used as they are: `gloss.onePicture`, `gloss.tag.lib`, `gloss.ready.on`, `gloss.ready.skip`, `gloss.proof.ok`, `gloss.proof.needOk`, `gloss.off.*` (handoff.md), `shopEdit.bar`, `shopEdit.button`, `shopEdit.send`, `item.awaitingHint`, `item.openProof`, `item.yourNote`, `proofPage.note`, `proofPage.doneApprove`, `rv.awaitingNote`, `badOption`. **Not built:** `black.help.print`, `black.edge` (changes b, c) and the way-2 keys `black.help.solid`, `black.check.solid`, `black.check.white`, `black.pv.solid`.

| Key | English | Arabic |
|---|---|---|
| `black.name` [m, data] | Matte black | أسود مطفي |
| `black.layer` [e] | Black background | خلفية سودا |
| `black.locked` [e] | The black background is part of the black card. Change the paper to remove it. | الخلفية السودا جزء من الكارت الأسود. غيّر الورق لو عايز تشيلها. |
| `black.bgOn` [e] | We added a black background behind your design. | ضفنا خلفية سودا ورا التصميم. |
| `black.bgOff` [e] | We removed the black background because the paper changed. | شيلنا الخلفية السودا لأن الورق اتغيّر. |
| `black.back` [e] | The back is black too, even if you leave it empty. | ظهر الكارت أسود برضه، حتى لو سبته فاضي. |
| `black.check.ink` [e] | {name} will hardly show on the black card. Pick a light colour, or add an outline. | {name} مش هيبان تقريبًا على الكارت الأسود. اختار لون فاتح، أو ضيف إطار. |
| `black.pv.note` [e] | On a black card the gloss shows when the card moves in the light. This picture is a guide. | على الكارت الأسود اللمعة بتبان لما الكارت يتحرك قدام الضوء. الصورة دي تقريبية. |
| `gloss.team.q` [e] | Who places the gloss? | مين يحط اللمعة؟ |
| `gloss.team.choice.me` [e] | I'll place it | هحط اللمعة بنفسي |
| `gloss.team.choice.team` [e] | Our team places it +{fee} | سيب فريقنا يحط اللمعة +{fee} |
| `gloss.team.button` [e] (t01c) | Let our team place the gloss | سيب فريقنا يحط اللمعة |
| `gloss.team.help` [e] | We place the gloss and send you a proof to approve. Nothing is made before you approve. | هنحط اللمعة ونبعتلك بروفة توافق عليها. مفيش حاجة بتتنفّذ قبل ما توافق. |
| `gloss.team.note` [e] | Tell us what should shine | قولنا إيه اللي يلمع |
| `gloss.team.ph` [e] | For example: the name and the logo only, not the border. | مثلًا: الاسم واللوجو بس، من غير الإطار. |
| `gloss.team.needNote` [e] | Write what should shine first. | اكتب إيه اللي يلمع الأول. |
| `gloss.team.printNote` [e] | Our team will place the gloss on the {side}. You'll see it in a proof first. | فريقنا هيحط اللمعة على {side}. هتشوفها في بروفة الأول. |
| `gloss.team.reset` [e] | Your design is no longer one picture, so we gave the gloss back to you. | تصميمك مابقاش صورة واحدة، فرجّعنا اللمعة عليك. |
| `gloss.team.staffNote` [e] | The customer wants shining: “{note}” | العميل عايز يلمع: «{note}» |
| `shopEdit.noteLabelGloss` [e] | What you changed (for the customer) | غيّرت إيه (للعميل) |
| `gloss.ready.banner` [e] | This design has raised gloss ({price} extra). Turn it on? | التصميم ده معمول فيه لمعة بارزة ({price} زيادة). تشغّلها؟ |
| `gloss.front.title` [e] | Remove the back's gloss? | نشيل لمعة الوش الخلفي؟ |
| `gloss.front.body.one` [e] | The gloss on the back (1 part) leaves your order but is kept. Choose “Both sides” again and it comes back as it was. The front's gloss and the matte paper and lamination stay. The price becomes {price}. | اللمعة على الوش الخلفي (حاجة واحدة) هتتشال من طلبك بس هنحتفظ بيها. لو رجّعت «الوجهين» هترجع زي ما كانت. لمعة الوش الأمامي والورق والسلوفان المط هيفضلوا زي ما هم. السعر هيبقى {price} (no full stop after it: the price ends in «ج.م.») |
| `gloss.front.body.two` / `.few` / `.many` [e] | English uses `.other`: "The gloss on the back ({n} parts)…", rest as `.one` | «(حاجتين)» / «({n} حاجات)» / «({n} حاجة)» in place of «(حاجة واحدة)», rest as `.one` |
| `gloss.front.confirm` [e] | Remove the back's gloss | شيل لمعة الوش الخلفي |
| `gloss.team.cart` [m] | our team places it | فريقنا هيحطها |
| `gloss.team.proofLater` [m] | The gloss isn't here yet. We'll send you a second proof once our team has placed it. | اللمعة لسه مش موجودة هنا. هنبعتلك بروفة تانية لما فريقنا يحطها. |
| `gloss.team.afterPay` [m] | Once your transfer is confirmed, our team places the gloss and sends you a proof. | أول ما التحويل يتأكد، فريقنا هيحط اللمعة ويبعتلك بروفة. |
| `gloss.team.placed.pay` [m] | We've got your order. Our team starts on the gloss once your transfer is confirmed. | استلمنا طلبك. فريقنا هيبدأ في اللمعة أول ما التحويل يتأكد. |
| `gloss.team.item.working` [m] | Our team is placing the gloss | فريقنا بيحط اللمعة |
| `gloss.team.working` [m] | Our team is placing your gloss. We'll send you a proof to approve. | فريقنا بيحط اللمعة. هنبعتلك بروفة توافق عليها. |
| `gloss.team.placed.work` [m] | We've got your order. Our team is placing the gloss first. | استلمنا طلبك. فريقنا بيحط اللمعة الأول. |
| `gloss.team.item.proof` [m] | A proof is waiting for you | في بروفة مستنياك |
| `gloss.team.placed.proof` [m] | Check the proof and approve it. | راجع البروفة ووافق عليها. |
| `gloss.team.waitApprove` [m] | Your order goes to the printer or workshop after you approve the proof. | الطلب بيروح للمطبعة أو الورشة بعد ما توافق على البروفة. |
| `gloss.team.item.change` [m] | Our team is changing the gloss | فريقنا بيعدّل اللمعة |
| `gloss.team.placed.change` [m] | We got your request. A new proof is coming. | وصل طلبك. هنبعتلك بروفة جديدة. |
| `gloss.team.doneReject` [m] | We got your request. Our team will change the gloss and send you a new proof. | وصل طلبك. فريقنا هيعدّل اللمعة ويبعتلك بروفة جديدة. |
| `rv.reason.glossTeam` [m] | The customer asked our team to place the gloss | العميل طلب إن فريقنا يحط اللمعة |
| `rv.glossTeam.note` [m] | What should shine | إيه اللي يلمع |
| `rv.glossTeam.waitPay` [m] | Not paid yet: start when the transfer is confirmed. | لسه ما اتدفعش: ابدأ لما التحويل يتأكد. |
| `rv.glossTeam.noApprove` [m] | The customer hasn't seen the gloss yet. Place it and send the proof first. | العميل لسه ما شافش اللمعة. حطها وابعتله البروفة الأول. |
| `rv.shopEditHelpGloss` [m] | Opens the customer's design in a new tab. When you save, send it to the customer to approve. | بيفتح تصميم العميل في تاب جديد. لما تحفظ، ابعته للعميل يوافق عليه. |
| `glossTeamNotYet` [m, server] | The customer hasn't approved the gloss yet. Send the proof first. | العميل لسه ما وافقش على اللمعة. ابعتله البروفة الأول. |
| `glossTeamNoteNeeded` [m, server] | Write what should shine when our team places the gloss. | اكتب إيه اللي يلمع لما فريقنا هو اللي يحط اللمعة. |

## Pictures

All in `img/`, Arabic `-ar-` and English `-en-`, 360 px unless said; each AFTER. "Old" marks what changes (a), (c) override.

| Picture | Shows | Part |
|---|---|---|
| b01a-black-chip | black chosen, price in the name line, no line under the row | E1 |
| b01b-black-toast | black card, `black.bgOn` + «تراجع» | E2 |
| b02a-print-black-back · b02b-print-black-layers · b02c-ink-warning | empty back with `black.back`; locked row; `black.check.ink` | E2, E3 |
| b03-gloss-on-black | marks on black, meter 26% | E4 |
| b04a-preview-black | 3D shine and `black.pv.note` | E5 |
| b04b-1-summary · -2-front · -3-back · -4-decision (and the full b04b-proof-black) | proof on black; **old: part 4 shows `black.edge`** | M4 |
| t01a-team-choice · t01b-empty-note · t01c-gloss-layer | N1, N2, the stop; the Gloss-layer box; **old: +100, 430** | E6, E7 |
| t02a-canvas · t02b-cart · t02c-checkout-proof | line in the pill's place; cart line; one tick; **old: 430, 505** | E6, M1, M2 |
| t03a-not-paid · t03b-working · t03c-proof-waiting · t03d-change-asked | the four order-page states; **old: 430, 505** | M3 |
| t04a-review · t04b-editor · t04c-save-dialog (1366) | Review card; shop edit; the dialog; **old: 430 in t04b** | M5, E8 |
| t05a-1 to t05a-4 (and t05a-proof) · t05b-second-tick-empty · t05c-ask-change · t05d-thanks | the team's proof | M4 |
| c01a-library-tag · c01b-ready-banner | C1 | E9 |
| c02a-turn-off-confirm · c02b-turn-off-toast · c02c-both-to-front | C2 | E10 |

`b00-two-ways` is not part of the approved sheet (it explains way 2, not built).

## Our readings and forced choices (ours, not his words)

1. **Black on business cards only** (ruling 13); postcards, bookmarks and notebooks each come later with their own picture.
2. **The fee** is a stored setting with default 50 for both products, read from "can be changed from admin panel"; its admin screen comes as a picture first (above).
3. **Black built switched off** in the catalogue until its real price is set (he said "from launch"; launch here means when he turns it on).
4. **An empty back on black is printed but not charged as a second side** (from "the price covers both faces", B2).
5. **The one-picture test** (60%, no transparent logo) and the **note limit** (500) are the UX spec's numbers, kept as settings.
6. **The shine in b04a** (core 70%, 10%) follows the approved picture, not ds-check-2's .55 and 8%.
7. **Words not drawn** (the checkout line for F8, the dashboard column's name, the dialog's own empty-note line) are not built from this file (see the last list); the fee is a stored setting, checkout and the dialog keep today's words.
8. **Emails** stay as today; leaving the day out of them was never drawn (picture first).
9. **A rejected team proof goes back to «المراجعة»** with her words and no edit link (ux-spec-2 B5; the T5 picture shows only «شوف طلبك»).
10. Designers' forced choices kept: t03a's pay box cut short; t04 drawn as Management (Operations sees the same card without amounts); the help line and dialog label lose "or print it without asking" (notes-D 6); c02 buttons stack at 360.

## Build notes from QA and the design-system specialist

- One spelling «مطفي» everywhere; the pill's short label shows «مطفى» from today's data (QA 9).
- A reason beside a disabled button is visible text, never a tooltip only (QA 10).
- No double full stop after a price ending in «ج.م.» (QA 3).
- `item.awaitingHint` says «عملنالك بروفة جديدة…»: "new" is wrong for a team item's first gloss proof; a team variant needs Management's OK because it changes existing text (QA 12). Built as today until he answers (main chat question 7).
- Disabled «وافق على الطباعة» is 2.1:1 (white on `#e39d8c`); disabled controls are exempt; the reason line carries it.
- The team's shapes in the editor carry the no-ink mark (circle with slash), not the sparkle; the dock shows «لمعة الوش الأمامي» with «طباعة | لمعة», «لمعة» chosen (QA 6, redrawn t04b).

## Questions for the «editor» chat

1. **Where does the design keep the team choice and the note?** We recommend per side on the design (`glossTeam: { front: true }`, `glossNote`), so the server, cart and Review read one place. Tell the main chat the field names in your `[MERGE]`.
2. **`has()` and the black back:** we recommend the locked black layer counts as content only on a black paper, so the back prints and the "blank side" stop does not fire, and the second side's price is not added when the back has nothing but the black. Say if your way differs.
3. **Shared files you need** (`i18n.js`, `styles.css`, `preview.js`): we recommend one `// ed:` block per file, keys grouped under `black.*`, `gloss.team.*`, `gloss.front.*`, `gloss.ready.*`.
4. **The logo test on cards** (`POD_LOGO.logoColours`): we recommend running it on upload for gloss products only, not for every product.
5. **Library art with a light copy** (`artToSwap`, `editor.js:5069`): read in code, not run: the swap runs when the paper's ink changes (`editor.js:4862`, `:5307`; `swapArtCopies` `:5083`; ink from `surfaceHex`, `:644-645`), so the black swatch needs a dark `hex`. A dark ready design on black still gets `black.check.ink` like any dark word.

## Questions for the main chat

1. **Black's switch:** we recommend the existing colour switch in «المنتجات», shipped off (a small change so a built-in colour can start off, `catalog.js:128`). The other way is a separate setting like gloss's; tell us which.
2. **The fee:** build it as a stored setting with default 50 that the server reads; no dashboard column until a `[DESIGN]` is approved.
3. **Black's real price:** we recommend data per pack in `products.js`, written in when Management gives the printer's quote; no dashboard field now. Say if you would rather add it to the same price screen (one more field).
4. **Checkout for F8:** build nothing new at checkout (today's date text). Count the date from her approval on the server (`app.js:5391` recomputes at payment; `notify.js:201` counts from confirmed payment today). A cart with team and other items: the whole order waits for her approval (one shipment, as today). The new checkout line comes as a `[DESIGN]`.
5. **Emails:** leave them as today; the order-placed and payment-confirmed emails keep their delivery day until a picture of the change is approved (`[DESIGN]`); the proof email is today's.
6. **The check label «جاهز للطباعة»** on a team item's design and cart line is not true before her proof (QA 8). Not drawn: we recommend building it as today and raising the label as a `[DESIGN]`.
7. **`item.awaitingHint` for a team item's first proof:** build as today; the team variant waits for Management's OK (QA 12).
8. **Stock:** black uses the white card's blank; we recommend the catalogue's per-colour count does not count black separately.

## Not in this file (picture first)

- Everything under "Not drawn yet" in `cards-2.md`: the Review screen as Operations sees it; black on other products; the card black all through (way 2) and its keys; the message after "both sides" becomes "front" (no toast: not built); the check label for a team item; one side as one picture and the other placed by her (not built); the team's card while unpaid and after a change request; a dark logo or photo on black; the message when she taps the locked layer (written here, `black.locked`, as a toast); the rest of the first sheet's list.
- The admin field for the fee (a column in «الأسعار والتكاليف» or another); the checkout line for F8 (`delivery.byAfterProof`); emails without the delivery day; the dialog's own empty-note line (`shopEdit.noteNeededGloss`); the note counter; the mixed-sides help line (`gloss.team.helpSides`); the paper line `black.both`; the toast `gloss.front.done`. Each comes as a picture first. Built meanwhile: the fee as a stored setting (default 50), today's checkout text and emails, today's `shopEdit.noteNeeded`; for the rest nothing (the dialog's confirm and the editor's own undo still work).
- Any word about a white line on the cut edges (removed by Management).

## Wording rules this file keeps

Makers are «المطبعة / الورشة» (plural «المطابع والورش»), never suppliers; nothing is printed in house (a printer or workshop makes it; we check, pack and ship); prepayment only, no cash on delivery; nothing is made without a customer's order; no days for gloss; «الإدارة», «العميل», «الموقع»; the black card is printed on the white card we already use, so no new «خامة سادة».

## Checked before sending

Code on `uiux/design-work` at `8fcc6de0`; `src/` and `public/` are identical to `a132f9ab` (`git diff a132f9ab HEAD -- src public` is empty). Every file:line above was read on 5 Dec. Two corrections to the earlier notes: the print-edge test is luminance < 0.3 (`editor.js:1043`, `:1129`), not 0.45 (that is `inkFor`, `:645`); `NO_AMOUNTS` is at `app.js:7364`, not 7352. Not verified: how `preview3d.js` draws a black card (the pictures render it about `#303030`); whether the per-colour stock count would count black on its own (`variantKey`, `stock.js:420`, keys stock by colour and size; whether the business cards' blank is kept per colour was not read). `artToSwap` was read in code, not run (E question 5). No secrets, sign-in names or customer data in this file.
