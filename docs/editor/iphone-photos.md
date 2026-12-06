# iPhone photos (.heic) in the editor's photo box

Issue: #338. Built by the «editor» chat on 5 Dec 2026. The owner marked it urgent for this chat that day: "yes mark it
urgent for the editor chat". No picture was needed: it is a fix, and it uses the editor's existing busy message and
error toasts.

## Why

An iPhone saves its photos as HEIC. Most browsers can't draw HEIC, and the editor's photo box (`#file-input` in
`public/editor.html`) didn't list it. So the iPhone's Files app greyed those photos out. The owner tried it on his
iPhone on 5 Dec, and the live logs show his try in the editor.

A `.heic` dropped from a computer reached the editor, but was refused as the wrong type ("Please choose a JPG, PNG…").

The main chat's converter went live at `6a5eb040`:

- the server: `POST /api/images/heic-to-jpeg` (`src/app.js`), using the free `heic-convert` package, with the owner's OK.
  Nothing is kept. Photos are converted one at a time, with the longest side at most 4096 px. It is limited per visitor
  (40 in 10 minutes, 200 a day) and for the whole shop.
- the page: `POD.isHeic(file)` and `POD.heicToJpeg(file)` (`public/js/common.js`).

The photo prints page and the kids book page already used it. The owner tested the photo prints page on his iPhone:
"yes it worked in the photo prints page".

## What the customer sees

1. On an iPhone, the photo box offers `.heic` photos from the Files app.
2. While the photo is being opened, the editor's busy cover reads:
   - Arabic: «بنفتح صورة الآيفون…»
   - English: "Opening the iPhone photo…"

   These are the same words as the photo prints page. A 12 MP photo takes about 3 s.
3. The photo is then placed like any JPEG, named after the file (`IMG_0420.HEIC` becomes "IMG_0420"). It gets the same
   checks: 25 MB, print resolution, "remove the background" if ticked, Crop and Improve quality.
4. When it can't be opened, nothing is placed and an error toast says why:
   - **the server can't read the photo:** the server's own words (`heicBad`, in the page's language):
     - Arabic: «صورة الآيفون دي مفتحتش. جرّب تبعتها تاني كـ JPEG.»
     - English: "This iPhone photo couldn't be opened. Try sharing it again as a JPEG."
   - **too many photos at once:** the server's rate-limit words.
   - **the connection drops:** the shop's "No internet connection…" (`msg.network`), not the browser's
     "Failed to fetch".
   - **the server sends no words:** the editor's own copy of `heicBad` (`ed.heicBad`).
   - **over 25 MB:** refused before anything is sent (`msg.tooBig`).
5. **Booklets:** several photos picked at once go one on each page, from the current page on. `.heic` photos are among
   them; each is converted in turn.
6. **Logo-only products** (the lanterns, `upload: 'logo'`): their box still lists logo files only. A `.heic` is refused
   with the usual "logo files only" words, without being sent to the server.

## The code (`public/js/editor.js`, line numbers of 5 Dec 2026)

- `public/editor.html` line 237, `#file-input`: `accept` lists `image/heic,image/heif,.heic,.heif`.
  - `renderTools()` keeps that list.
  - It swaps the list for the logo-file list on logo-only products (unchanged).
- `addImageFile` (2350): after the logo-only checks, `if (POD.isHeic(file))`:
  1. refuse over 25 MB;
  2. `busy(true, tEd('ed.heicOpening'))`;
  3. `file = await POD.heicToJpeg(file)`;
  4. `busy(false)` (in `finally`).

  Then the usual path goes on with the JPEG.
- Error words: a `TypeError` (the connection dropped) shows `msg.network`. Otherwise the editor shows the server's
  message, or `ed.heicBad` when there is none (`heicToJpeg` throws `'heic'` then).
- `isPicture` (2507), for several files on a booklet: `.heic` / `.heif` count as photos by name too, for a browser that
  gives them no type.
- Words: `ED_TEXT` `ed.heicOpening`, `ed.heicBad` (editor.js 130–133, the editor's own words: nothing in `i18n.js`).
- Drop on the design or on the photo box: the same `addFiles` → `addImageFile` path.

## Not changed (on purpose)

- **The panel's line of file types** (`fly.upload.types`, "JPG, JPEG, PNG, AI (Illustrator), EPS, WebP or GIF") and
  the wrong-type message `msg.badType` don't name HEIC. They are in the shared `i18n.js`, and an iPhone customer doesn't
  need the word "HEIC" to pick a photo. If the owner wants HEIC named there, it is a one-line change in a
  "Wiring (main chat to review)" commit.
- **No converter in the browser:** the server's converter is the main chat's, already live and tested.

## To check on a real iPhone (after it goes live)

Claude can't hold a phone. The owner or the team: in the editor, on Safari and on Chrome, add a photo three ways:

1. a `.heic` from the Files app;
2. from Photos;
3. a new camera photo.

Note for each whether it is placed, looks right, and passes the print quality check.

**Watch for Photos and the camera.** Before this fix, iOS likely turned those photos into JPEG itself on the phone:
the box didn't list HEIC. With HEIC listed, iOS may send them as HEIC instead. They would then go through the server's
converter, about 3 s each. This is how WebKit is understood to behave; it was not tested here. Either way they are
placed, but a slower first photo is worth knowing about.

## Tests

`test/e2e/editor-heic-338.e2e.js`, 6 tests, with the main chat's real HEIC sample `test/fixtures/iphone-sample.heic`
(1280 × 854 once converted):

- **Arabic on a 360 px phone (picked in the box) and English on a 1366 px computer (dropped on the design, with no
  type, found by its name):**
  - the box lists the four HEIC entries and still all the old ones;
  - "Opening the iPhone photo…" shows while the converter runs (held back 1.2 s in the test);
  - the photo is placed at 1280 × 854, named "IMG_0420";
  - one call to the converter, no refusal;
  - the print file has the photo.
- **Both views, the failures:**
  - a broken `.heic` gets the server's words;
  - a dropped connection gets the shop's "no internet" words, not "Failed to fetch";
  - over 25 MB is refused without sending;
  - after all three, a good photo is still placed.
- **A lantern (logo files only), both views:** its box lists logo files only, and a `.heic` is refused with the logo
  words, never sent to the converter.
- **A booklet, both views:** a PNG and a `.heic` picked together land on the current page and the next one. The `.heic`
  arrives as the converted 1280 × 854 JPEG, and the toast says "2 photos placed" (Arabic digits in Arabic).

Five of the six fail on the old editor. The lantern test passes on both, as it should: it guards what must not change.
The screenshots (`SHOTS=1`) were checked: the busy message over the design on a phone, the photo placed on a computer,
and the error toast.

The server's converter has its own tests: the main chat's `test/heic-338.test.js` and `test/e2e/heic-338.e2e.js`.
