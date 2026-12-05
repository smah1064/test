Build notes for #323, part 3 of 3: for the main chat (Part M)

Part 1 (`handoff-1-head.md`) is the head for both chats: Management's decisions, the six products, who builds what, what his yes covers, the measurements and the pictures. Part 2 (`handoff-2-editor.md`) is for the «editor» chat: Part E, with the tables both chats share.

**Where things named here are.** Steps E1 to E13 are in part 2. Shared tables are in part 2 once, under these headings: "States, screen by screen" (your rows: the page buttons, the code card on the pages, the in-app sheet on the pages), "Words" (your pages use `ar.btn`, `ar.btnRoom`, `ar.btnSub`, `ar.mug440cam`, `ar.orderThis` and the reused keys listed there), "Parts and tokens", "Accessibility the build must meet" and "Test list, with the hardest cases per phone family" (yours: the two pages on every phone and computer, the switch off, the camera header before and after any change, the codes on the pages). In part 1: "The six pilot products", "Which phone gets what" (with what [R] and [S] mean), "Who builds what", "Three numbers to measure with a tape before the build", "Pictures" (with "Pictures that differ from these notes"), "Our readings (not on the cards)" (1, 6, 7, 8 and 14 touch your pages) and "Open technical points" (1 to 3 are yours to settle; 2 and 3 with the «editor» chat). Pictures are in `docs/uiux/work/2026-12-05-view-in-your-room/img/` on the branch `uiux/design-work`. Line numbers are today's live code (`ccr-ca2b0d23-u6zfx5` at `61318fa5`).

# Part M, for the main chat

## M1. The camera library and the piece's file

**Today:** no camera-view code exists anywhere in `src/` or `public/`. The site stores three.js r160 (`public/vendor/three/`: `three.module.min.js`, `OrbitControls.js`, `RoomEnvironment.js`; no exporters). Page scripts may come only from the site itself (`script-src 'self'`, `src/security.js:26-44`; no allowance for `eval` or WebAssembly; `connect-src 'self' data: blob:`; `worker-src 'self' blob:`). On the pages with the robot check, `/editor` among them (`src/app.js:12979`), the same rules also allow Cloudflare Turnstile (`challenges.cloudflare.com`) in `script-src`, `frame-src` and `connect-src`, and nothing else. The window runs on `/editor` too, so both sets of rules apply to it.
**New:**
1. **Store the library on the site.** The Research chat chose `<model-viewer>` 4.4.0 [R]; it cannot come from another site under today's rules. Whatever it loads by itself (decoders, workers) must also be stored here or switched off. Do not loosen `script-src`. The library's decoders must not need `wasm-unsafe-eval`; if they cannot run without it, the main chat decides ("Open technical points" 3, part 1).
2. **It wants a newer three.js than the site stores** (4.4.0 asks for three ^0.183 [R]; the site has r160). How the two live together is open (see "Open technical points" 2, part 1): settle it with the «editor» chat before either builds on it.
3. **No model file is stored on the site.** The piece's file is made in her browser from the window's own model with her design (E3, part 2). What you store is the library and, if the editor chat asks, three's exporters for r160.
4. **Sizes (our budget; say on #323 if it cannot be met):** the piece's file at most 3 MB (the research found 1 to 3 MB realistic: 1 to 5 seconds on Egyptian mobile data [R]); its print picture at most 2048 px on the longer side. The library's own size: measure it and post it on #323. It is loaded only when she taps the button, never with the page.

## M2. The camera permission

**Today:** every shop page is sent `Permissions-Policy: camera=()` (`src/security.js:73`; only `/admin` pages get `camera=(self)`).
**New:** whether that header stops the camera view on Android is **not known** [S]: he was told "Whether the site lets the camera open on its shop pages is tested on a real phone before it goes live." Test it on a real Android phone in Chrome first. If it blocks: allow the camera for the site itself on `/design`, `/product` and `/editor` only, and nothing else. Whether the camera view needs another feature named in that header: to confirm against current documentation by the builder (Context7). No third-party script runs on these pages, and the build must not read, save or send the camera picture.

## M3. The ready-design page (`/design`)

**Today:** the picture's stage `.dp-stage` (`public/design.html:74`) with one button «معاينة ثلاثية الأبعاد» `#dp-preview` (`:76-78`) in its corner, which opens the window (`public/js/design.js:582-587`); colours `:85`, sizes `:89`. The size is put in the address only after she taps a size (`design.js:153`). The window is given the size only for layered products (`design.js:586`).
**New:**
1. **A second button** beside `#dp-preview`, named by the window (E12, part 2): «شوفه في مكانك» or «شوفه في أوضة», plain white with the same 16 px cube (the page's one primary stays «أضف إلى السلة», `#dp-add` `design.html:95`).
   - **Up to 640 px** (`v23-ar-360.png`, `v23-en-360.png`): both buttons leave the picture's corner and stack under the picture, inside the stage card: two full-width buttons, 8 px apart, 44 px high, then the sub-line `ar.btnSub` «شوف قطعتك بمقاسها الحقيقي قبل ما تطلبها. بتتعمل مخصوص ليك.» in `--ink-2` (the lighter grey fails on that card's background).
   - **Wider** (`v23-ar-1366.png`, `v23-en-1366.png`): one row in the picture's corner, as the one button sits today; no sub-line. On a computer the second button reads «شوفه في أوضة».
   - Before: `v2-ar-1366.png`.
2. **Always give the window the chosen size** (not only for layered products), and act on its "choice changed" message exactly as on a tap on the page's own chip or swatch (`design.js:541-581`): price, picture, address.
3. **The link** for the code (computers) and for the in-app sheet: the page's address with the design, product, colour and **always the size**, the marker (E12, part 2) and `lang=en` on an English page (`public/js/common.js:19-20`). The code in the pictures points to a test copy.
4. **Arriving with the marker:** open the window by itself, on «ثلاثي الأبعاد» where the phone can show the camera view, on «في أوضة» where it cannot. Never start the camera without her tap.

**States:** the six products only; any other product: the page is exactly as today. Loading, errors and the rest happen inside the window (Part E, part 2).

## M4. The product page (`/product`)

**Today:** photos only: the photo card with «✏️ عدّل التصميم ده» (`public/product.html:75`), the small photos under it (`:76`), sizes as text (`:83`), colour swatches (`:90`). The page loads no window, no 3D and no import map (`:139-154`). It reads only `id` and `color` from the address, and its price is "from".
**New:**
1. **The button.** On phones, the button under the small photos (so the gallery stays with its photo): one plain full-width button, 44 px, same cube, named by the window; under it the sub-line `ar.btnSub`, centred, small grey (`v24-ar-360.png`, `v24-en-360.png`; before `v3-ar-360.png`). On a computer, in the text column, 12 px under «صمّم من الصفر» and «اختار تصميم جاهز» (`v1-alt-ar-1366`, `v1-alt-en-1366`): the same button, 44 px, the full width of that column, reading «شوفه في أوضة» / “See it in a room”, with no sub-line. That is Management's pick of 5 Dec 2026, 19:56 ("Our readings" 8, part 1). The two choices are the block `#pp-choices` (`public/product.html:103`). One width rule in the page's own CSS (your file, so no wiring) says which place shows: we take the page's own two-column rule, wider than 760 px (`public/css/styles.css:945-946`); at 760 px and narrower the page is one column and the button is under the small photos with its sub-line.
2. **The window, for the first time on this page** (`v25-ar-360.png`, `v25-en-360.png`, `v25-ar-1366.png`, `v25-en-1366.png`, `v26-ar-1366.png`, `v26-en-1366.png`): only the tabs «ثلاثي الأبعاد» and «في أوضة»; the choices row; the footer with a last row «اطلبه بالمقاس ده» (`ar.orderThis`), full width, **the window's one primary** (so the camera / room button is plain white here). Load the window's code and 3D only when she taps, so the page stays as light as today.
3. **What it shows:** the first size (30 × 45 for the portrait canvas), the colour of the page's main photo, and a sample design (point 5).
4. **«اطلبه بالمقاس ده»** is a link to `/design` with that design, the product, the colour and the size she chose in the window (a size in the address counts as chosen there: `design.js:143`). A colour change in the window changes the page's swatch and picture as a swatch tap does. The page has no size choice, so the size lives in the window and in that link only; the page's "from" price does not change.
5. **Which design.** He was told: "The product page uses its own main photo's design, its first size and that photo's colour." In today's code the main photo is the manager's own photo if there is one, else the lifestyle photo, else the «بتصميم جاهز» picture (`public/js/product.js:170-182`), and that picture counts only while its design is offered on the product (`:177-178`). On today's catalogue that gives: poster `ph-poster`, canvas `ph-canvas`, mat `set-el-7abayeb`; for the landscape canvas, the mug and the panel the photo has no design that the product offers. The pictures use `st-vintage-70s-sunset` (landscape canvas) and `st-up-bokra` (mug), which those products do offer (ruling 20). **We recommend one sample design per pilot product, kept as data** (those five, and the panel's first ready design), falling back to the first design in the page's ready grid if it is no longer offered. Never a licensed design, never a customer's.
6. **The link** for the code and the sheet: the page's address with the product, colour, **size** (new for this page) and the marker; arriving with the marker opens the window as in M3.

**States:** a product outside the six: nothing changes. A sold-out size or colour: as the page shows it.

## M5. The private link on the server

**Today:** `POST /api/shares` (`src/app.js:3122`; body up to 15 MB; robot check for a guest `:3131`; limits `:802`), the page `/s/:id` (`:13044`), and the copy for the editor (`GET /api/shares/:id/design`, `:3258`). Links are removed after 120 days (`src/security.js:861`). The robot check is allowed on the cart, account and editor pages only (`src/app.js:12979`).
**New:** as designed, **nothing new on the server**: «اعمل الكود» and «انسخ رابط تصميمك» use today's route with today's checks, limits and messages, and the phone opens `/editor?share=<id>`. `/design` and `/product` codes save nothing, so they need no robot check. Tell us on #323 if you see a reason to mark these saves apart from «مشاركة»'s (we see none).

## M6. The words

All new keys are `ar.*` (the "Words" table, part 2). They are used on three pages, two of them yours. Our advice (question E-Q2, part 2): one editor-owned file, as `i18n-gloss.js` is (`public/editor.html:529`), with one `<script>` line added by you to `design.html` and `product.html`.

## M7. The switch

**Management's yes (5 Dec 2026, 19:56 Cairo; ruling 30 f).** The cards had no switch; we recommended one, and asked, he answered "1 to 7 do all the recommended": it is built switched off, it stays hidden from customers until it passes the tests on real phones, and he says when it goes live. He had also been told that the camera permission "is tested on a real phone before it goes live", and three numbers wait for a tape (part 1). Build it **switched off for customers**. How it is built is our advice: one switch, read by the server at start and sent to the pages, off by default, as the raised-gloss one is (`src/app.js:861`); no dashboard control (that would be a new screen: picture first). Off hides the buttons, the tab and everything else on all three pages. On in a test copy and for the phone tests; Management says when it goes live. Tell us on #323 if you build the switch another way.

## M8. Emails and other pages

None are touched: no email, no cart or checkout change, no dashboard screen, no help text. Prepayment only, as everywhere.

## Questions for the main chat

- **M-Q1.** The switch (M7): where does it live?
- **M-Q2.** The camera header (M2): the result of the phone test, and the change if one is needed.
- **M-Q3.** The library and three.js ("Open technical points" 2, part 1): your decision with the «editor» chat.
- **M-Q4.** The product page's sample designs (M4 point 5): agreed as data?
- **M-Q5.** Does a link saved by «اعمل الكود» need to be told apart from «مشاركة»'s anywhere (M5)?
