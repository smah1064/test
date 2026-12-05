# Check of the build notes for #323 «شوفه في مكانك» / "View in your room" (design QA, 5 Dec 2026)

Checked: `handoff.md` (708 lines, 94,054 characters) and its three parts: `handoff-1-head.md` (27,955), `handoff-2-editor.md` (56,910) and `handoff-3-main.md` (11,413). Each part is under 60,000 characters. I checked them against `cards.md`, `owner-answers.md`, `ux-spec.md`, `rulings.md` (1 to 29), `ds-check.md`, `ds-consistency.md`, `qa-verdict.md`, `notes-A.md`, `notes-B.md`, `photo-room-sample.md`, `img/` and `mock/`. I also read today's code in `src/` and `public/` (read only) and `docs/handoff/editor.md`.

## Verdict: ready with fixes

Nothing that Management did not approve is asked for, and nothing he approved is left out. Option c is fenced off. The code citations are right except two small ones. No fix changes what the customer sees. Fixes 1 and 2 are about who owns which file, and should be made before posting so that neither chat edits the other's file. The rest are small corrections. Management's OK to send is still blank in part 1 (line 5). Nothing may be posted to the main chat until he gives it (his rule of 28 Nov).

## What I checked and how

1. **Approved and not approved.**
   - V1 yes, V2 yes, V3 b and V4 yes are each built; the decisions table matches `owner-answers.md` word for word.
   - **Option c:** these are named "do not build":
     - `v14-photo-*`, `v14-compare-ar-360` and `img/photo-room/living-sample-try1.jpg` ("Pictures that differ", point 5);
     - `ar.roomNotePhoto` ("does not cover");
     - `photo-room-sample.md` ("Nothing to build").
   - The only thing kept from option c is "keep the room's background a separate layer". That costs nothing and builds nothing visible. `ar.roomNotePhoto` is not in the Words table.
   - The sample's 12 credits were within the approved batch (36).
2. **Split by owner.**
   - The window, `preview.js`, `preview3d.js`, `editor.js` and `editor.html` are the «editor» chat's. `/design`, `/product`, `src/security.js`, `public/vendor/` and `src/app.js` are the main chat's.
   - The i18n place is left to the «editor» chat as a question (E-Q2), with `// ed:` as the other way.
   - Gaps: fixes 1 and 2.
3. **Today's code.** I spot-checked about 60 cited lines; all are true except fixes 3 and 4. Among them:
   - **Poster.** `src/products.js:336` gives the sizes 30x40 and 45x60, with `printWidthIn` 17.7. The 3D model is built at that size (`preview3d.js:278-285`: frame `max(0.8, w*0.05)` in, depth 1.1 in).
   - **Size in the address.** `/design` puts the size in the address only when one is picked (`design.js:143`, `:153`). It passes `sizeId` only for layered designs (`:586`).
   - **Editor.** `editor.js:9802` passes no `sizeId`.
   - **Share route.**
     - The route itself: `src/app.js:3122`, with `express.json` 15 MB at `:3125`.
     - A guest needs the captcha (`:3131`).
     - Limits: 10 a minute, 60 a day (`:802`), with `tooManyWait` past 90 s (`:981-984`).
     - Links last 120 days (`security.js:861`).
   - **Security headers.** `security.js:26-44` sets the CSP. `:73` sets `camera=()` everywhere except /admin.
   - **Switch precedent.** `app.js:861` (`glossOn`).
   - **Vendor files.** `public/vendor/three` holds r160, with no exporters. There is no model-viewer or WebXR code anywhere.
4. **Words.** I compared every English and Arabic cell of the Words table with `ux-spec.md`, `rulings.md`, `notes-A/B.md` and the HTML in `mock/`. All match.
   - Three cells differ from the spec, and each difference is a forced change named in the notes: `ar.colourNote` with “…” (ruling 29 e), `ar.colourNote.short` (29 a) and the four caption keys plus `ar.size.mug325` (29 e).
   - Reused keys are as in `public/js/i18n.js` (for example `share.creating` at `:835`, «بنعمل الرابط…»).
   - None of the owner's wording rules is broken. «بتتعمل مخصوص ليك» is there. There is no «بنطبع», no cash on delivery and no «محل».
   - **Cream wall.** It is always on, with no switch (E9 point 2 and N3). The notes say only the living room was drawn cream and list the grey pictures to build as cream.
5. **Library facts.** The "Which phone gets what" table is marked [R] or [S]. Every unmarked fact is listed under "Open technical points", which say "to confirm against current documentation by the builder (Context7)". This includes the second `Permissions-Policy` feature (M2). I found nothing stated as settled without a source.
6. **Measurements.** Three numbers are named: the frame's outside size, the frame's depth (ruling 29 f) and the 440 ml mug. Each says what is shown until it is measured.
   - The "band of about 2 cm" matches the code: 0.8 to 0.885 in, so 2.0 to 2.2 cm.
   - The 440 ml mug falls back to the 325 ml camera view and `ar.mug440cam`.
7. **States and tests.** The states table covers every row of the spec, the 30 s failure, Back, the in-app sheet and the code on the pages.
   - The test list covers each phone family: Android Chrome, iPhone Safari/Chrome, the in-app browsers, no-3D phones and computers, plus the products that share the builders.
   - The builder still needs the four answers asked in E-Q1 to E-Q4 and M-Q1 to M-Q5.
8. **Secrets.** I found no secrets, keys, private links or customer data. The only identifiers are commit hashes and the Creative Claw job id in `photo-room-sample.md`, which is not in the notes. There is no Marvel art: the pilot's sample designs are data chosen from the ready grid (ruling 29 b).
9. **Parts against the whole.** I compared each section of each part with the same section in `handoff.md`, by script. Every section is identical. The only differences are the dropped `---` separators, the new title lines and the questions split into "Questions for the «editor» chat" and "Questions for the main chat". The parts also agree with each other. Their cross-references need fix 6.

**Readings that were not ruled** (part 1, "Our readings"):

| Reading | Safe as a build reading? | Why |
|---|---|---|
| 4, second sentence | Safe | The "back" strip stays until she acts. It shows nothing new |
| 7 | Safe | Matches open point 11: the camera needs her tap |
| 8 | **Needs a chief-of-staff ruling** (fix 5) | The button's place on `/product` at 1366 px is not drawn in any picture. By the editor brief's rule ("anything the picture does not show is not yours to invent"), a builder would otherwise have to stop and ask |
| 10 | Safe | Today's server words, as «مشاركة» shows them |
| 12, first half | Safe | Follows "real size is the picture's size" and is listed under "Pictures that differ" |
| 13 | Safe | Today's behaviour (`editor.js:303-320`, `share.loaded` `:9965`) |
| 14 | **Needs a ruling and one line to Management** (fix 5) | New behaviour that is not on the cards. It keeps the feature hidden until he says it goes live. That is his call, so tell him in the same message that asks his OK to send |

## Fixes

| # | Part and section | What to change | Why | Severity | Owner |
|---|---|---|---|---|---|
| 1 | Part 1 "Who builds what" (window row); part 2 "Parts and tokens" N1, N3 | Say where the new tokens go: `--room-wall`, `--scrim-cam` and `--amber-on-dark`. Either scope them on the window's own selector (`.pv-modal`), or add them to `:root` as `/* ed: */` wiring | The window's own styles (`.pv-*`, `styles.css:548-560`) are inside the editor's part of `styles.css` (`docs/handoff/editor.md`: lines roughly 159–1049, "inside the editor's own selectors"). `:root` (`styles.css:1-52`) is not, so as written the «editor» chat would edit a shared block without wiring | Medium | UX designer (notes author) |
| 2 | Part 2 "Parts and tokens": `.notice.is-neutral` and N4 | `.notice.is-neutral`: scope it to the window (`.pv-modal .notice.is-neutral`), or mark it as `/* ed: */` wiring, because `.notice` is site-wide (`styles.css:279`). N4: say who moves the progress bar out of `public/css/photos.css:121-122` (photo products: the main chat, not the «editor» chat), or have the window copy the values into its own selector and leave `photos.css` alone | "Moved into the shared styles" touches a file that neither the window row nor any main row owns | Medium | UX designer |
| 3 | Part 2 E3 (line 50) and the test list (line 365) | Drop "`frame`: the engraved frame" from the products that share `buildFrame`. `engrframe` (`src/products.js:3587`) has `material: 'laser'`, so it is drawn by `buildLaser` (`preview3d.js:3034`), not `buildFrame`. Keep the engraved frame in the "exactly as today" test, but give the reason that it shares the laser builder | Today's code. A builder could guard the wrong function | Low | UX designer |
| 4 | Part 3 M4 "Today" | Colour swatches are at `public/product.html:90`, not `:91` | Today's code | Low | UX designer |
| 5 | Part 1 "Our readings" 8 and 14; part 3 M7 | Get a chief-of-staff ruling on 8 (where the button goes on `/product` at 1366 px, with no sub-line) and on 14 (the switch, built off). Mark both "Ruled… ruling 30". For 14, add one line to the request for Management's OK to send: "it is built switched off until it passes the phone tests; you say when it goes live" | Reading 8 is not shown in any picture. Reading 14 is behaviour that is not on the approved cards | Medium | Chief of staff, then UX designer |
| 6 | Cross-references after the split: part 1 line 27 "Part M below"; part 2 line 207 "the open points below"; part 3 M6 "(“Words” below)"; part 1 line 23 "Order of authority: this file >" | Say which part: "Part M (part 3)", "Open technical points (part 1)", "Words (part 2)". For the order of authority, write "`handoff.md` and its three parts >" | Each part has to stand on its own. In the split files, "below" and "this file" point to the wrong place | Low | UX designer |
| 7 | Part 3 M1 "Today" | Add that on the captcha pages, `/editor` included (`src/app.js:12979`), the CSP also allows Turnstile (`challenges.cloudflare.com`) in `script-src`, `frame-src` and `connect-src` (`security.js:26-44`). Today's text says `'self'` only, with no allowance for WebAssembly. Keep that, and add "the library's decoders must not need `wasm-unsafe-eval`, or the main chat decides it" (open point 2) | The window also runs in the editor, whose CSP is not "`'self'` only". The WebAssembly point decides whether `<model-viewer>`'s decoders can run | Low | UX designer |
| 8 | Part 1 heading "Two sizes to measure with a tape" | Rename it "Three numbers to measure with a tape" (frame outside, frame depth, 440 ml mug), or say "two things, three numbers". Update the pointers to it in parts 2 and 3 | Ruling 29 f added the depth. The heading undercounts what staff must bring | Low | UX designer |
| 9 | Part 1 line 5 "Management's OK to send" | Fill it in with his words and the time before part 3 is posted to the main chat (and fix 5's line goes in that same request) | His rule of 28 Nov: nothing goes to the main chat before he says so | Before posting | Chief of staff |

Re-check after the fixes: the same section-by-section script comparison (parts against `handoff.md`), and the four cited lines of fixes 3, 4 and 7.

## Re-check after the fixes (5 Dec 2026, evening)

### Verdict: confirmed ready, with two small additions for reading 8 (A and B below)

All nine fixes are in. The two placeholders (his OK to send, and his pick for reading 8) are the chief of staff's to fill.

### How I checked

- **Sizes.** `handoff.md` is 99,215 characters. The parts are 30,754, 58,389 and 12,499 characters, each under 60,000.
  - The coordinator's figures (29,859 / 53,920 / 12,193) are character counts. Mine are `wc -c` bytes, which come out larger because Arabic letters take two bytes each.
- **Section-by-section comparison, by script.** Every section in the three parts is identical to the same section in `handoff.md`. The only differences are the dropped `---` separators, the title lines, and the questions split per chat.
  - Nothing from `handoff.md` is missing from the parts, apart from the "For both chats" header and the combined questions.
  - Fixes 1 to 8 are therefore the same in the whole file and in the parts.
- **Fix 3: right, and the author's line is the correct one.**
  - `preview3d.js:3035` is the line `if (m.material === 'laser' || product.laser) obj = buildLaser(…)`. My `:3034` was the comment above it.
  - Part 2 E3 (line 50) and the test list (line 367) now say the engraved frame is drawn by `buildLaser`.
- **Fix 4: right.** Part 3 M4 now cites `product.html:90`.
- **Fix 7: right.**
  - Part 3 M1 names Turnstile on the captcha pages, `/editor` among them (`app.js:12979`), and says the window runs under both sets of rules.
  - "Open technical points" **3** is the right pointer. Point 3 is the one about `script-src 'self'` / WebAssembly / `wasm-unsafe-eval`; point 2 is about three.js versions. My fix text said "open point 2", which was wrong.
- **Fixes 1 and 2: read correctly in part 2 standing alone.**
  - "Parts and tokens" opens with "Where the new look lives (ruling 30 c)": the three tokens go on `.pv-modal`, not `:root`.
  - The neutral note is `.pv-modal .notice.is-neutral`.
  - N4 copies the progress bar's values into the window and leaves `photos.css` alone.
  - N1, N3 and E9 each repeat "set on `.pv-modal`".
  - Part 1's "Who builds what" row says the same.
- **Fix 5.**
  - Reading 14 stands as a recommendation (ruling 30 b, M7). The line to Management is the chief of staff's, in the OK-to-send message.
  - Reading 8 is now a picture (ruling 30 a / e) and waits for his pick.
- **Fix 6: read correctly in each part.** "steps M1 to M8 of Part M, part 3", "Open technical points … (part 1)", "the 'Words' table, part 2", and "`handoff.md` and its three parts >" in the order of authority. The parts no longer use "this file"; they say "these notes".
- **Fix 8: right.** The heading is "Three numbers to measure with a tape before the build", and the pointers to it in parts 1, 2 and 3 use the new name.

### Reading 8: can a builder pick a place before he answers?

Mostly no, with two small gaps.

What already guards it:
- Reading 8 (part 1, line 191) ends "Build the place he picks".
- M4 point 1 (part 3, line 41) says "in the place Management picks of the two drawn … His pick is recorded under 'Our readings' 8".
- Both pictures are labelled AFTER (part 1, lines 144–145), and line 145 says "Management picks one of the two".

**A. (low; UX designer).** M4 point 1 opens "**The button** under the small photos (so the gallery stays with its photo)". A builder reading only that first sentence takes it as the place for every width.
- Change the opening to "On phones, the button under the small photos…", so the open choice applies only to the computer.
- Also add one sentence to reading 8 and M4 point 1: "Until his pick is filled in, do not build the computer place; phones can go ahead."

**B. (low; UI designer).** Only the Arabic picture exists for the second place (`v1-alt-ar-1366.png`; there is no `v1-alt-en-1366`).
- If he picks it, the English page has no picture. The English is a mirror plus the same words as `v1-en-1366`, so this is not blocking.
- Still, draw `v1-alt-en-1366.png`, or state "English mirrors `v1-alt-ar-1366`, words as `v1-en-1366`".

### Lines that change for each of his answers

Each change applies in part 1 or part 3, and the same text in `handoff.md`.

**If he picks "under the small photos" (`v1-ar/en-1366`):**
1. Reading 8 (part 1 line 191; handoff.md 679):
   - fill in "Management's pick: under the small photos (his words, date)";
   - delete the clause "or in the text column, 12 px under the two choices … in the first view" and the sentence "Build the place he picks".
2. Pictures table (part 1 line 145; handoff.md 517): mark `v1-alt-ar-1366` "not chosen: do not build". Add it to "Pictures that differ from these notes" (part 1 line 173 and below; handoff.md about 541+).
3. Pictures table (part 1 line 144; handoff.md 516): drop "(… Management picks one of the two)", if it is there, and keep the row as the place to build.
4. M4 point 1 (part 3 line 41; handoff.md 328): replace "in the place Management picks of the two drawn: under the small photos (…) or in the text column, 12 px under the two choices (`v1-alt-ar-1366.png`). His pick is recorded…" with "under the small photos, as on phones (`v1-ar-1366.png`, `v1-en-1366.png`)".

**If he picks "under the two choices" (`v1-alt-ar-1366`, the recommendation):**
1. Reading 8 (part 1 line 191; handoff.md 679):
   - fill in "Management's pick: under the two choices (his words, date)";
   - keep "Phones keep the place under the small photos (`v24`)";
   - delete the "under the small photos (`img/v1-ar-1366.png`, `img/v1-en-1366.png`) … below the first view" alternative and "Build the place he picks".
2. Pictures table (part 1 lines 144–145; handoff.md 516–517):
   - row 145 becomes the AFTER to build, adding the English picture (B above);
   - mark row 144 (`v1-ar/en-1366`) "not chosen for the computer: do not build", and add it to "Pictures that differ".
3. M4 point 1 (part 3 line 41; handoff.md 328):
   - the opening becomes "On phones, the button under the small photos …";
   - the computer sentence becomes "On a computer: the same button … in the text column, 12 px under the two choices «صمّم من الصفر» and «اختار تصميم جاهز» (`v1-alt-ar-1366.png`, English mirrored)";
   - delete the "under the small photos (`v1-ar-1366.png`, `v1-en-1366.png`) or" alternative.
   
   The page CSS needs one width rule (computer versus phone place). That is the main chat's own file, so no wiring is needed.

Nothing else depends on the pick:
- `v25` / `v26` at 1366 show the window over the page, and neither button place is visible behind it.
- The states table, the Words table and the test list name no place.

### Still to do before posting

- His OK to send, with the line about the switch (ruling 30 b).
- His pick for reading 8, with lines 1–4 or 1–3 above applied.
- A and B (low).

Nothing else is left.
