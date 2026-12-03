# Code check with Context7: report

Started 3 Dec 2026 by the «Code check» chat (second account), tracking issue #210. Brief: `docs/handoff/code-check.md`.
Code checked: live branch `ccr-ca2b0d23-u6zfx5` at `af5dfc4`. Unit tests on that commit: 2139 / 2139 pass.

**How:** for each library, its documentation was looked up in Context7 for the version we use (or the nearest version
Context7 has, which is said where it differs), then compared with every place our code uses it. Where Context7 has no
entry (`@okathira/ghostpdl-wasm`, `qrcode-generator`) the package's own README, types and source were read instead.
Each high and medium finding below was checked again by hand against the code. Nothing has been changed yet: **this is
the report only, waiting for Management's OK.**

**Status of each finding:** `open` (waiting for the OK) until it is fixed (with its commit), left (with the reason), or
put off for later.

**Management's decision (3 Dec 2026, in this chat): "Yes for all".** All six batches in the order proposed below, and
the upgrades recommended: sharp 0.35.6, Express 5 (its own batch), `@anthropic-ai/sdk` 1.16.0, `@google/genai` 3.7.0.
fabric.js 6 and the newest three.js stay out (advised against).

### Progress
| Finding | Status |
|---|---|
| #2 Gemini automatic continuation | **fixed** `03017e3` (`callGemini` sends `automaticContinuation: false`; test `test/c7-ai-sdks.test.js`). Found while testing: a model that keeps answering CONTINUATION made the SDK as it ships send the request again with no end. |
| 1. ai.js answer cut short | **fixed** `03017e3` (logged, `reason: 'cut-short'`, same message to the shopper) |
| 1. retry of every 400 without the beta | left: a 400 isn't billed, and the second try costs only a wait |
| 1. timeout × retries | left: the waits are acceptable for these features |
| 2. 5xx reported as "failed" | left: "busy" and "failed" show the same "try later" message (`src/app.js:3739`), so nothing a customer sees would change |
| Upgrades `@anthropic-ai/sdk` 1.16.0, `@google/genai` 3.7.0 | **done** `88feec0` |
| #1 "Enhance photo" crops portrait phone photos | **fixed** `742fd2f` (size read after the EXIF turn: `meta.autoOrient`) |
| #5 visitor's link decoded with corrupt-data checks off | **fixed** `742fd2f` (`failOn: 'truncated'`, a broken picture is refused as "not a picture"); also `limitInputPixels` + `failOn` on the CMYK proof and the staff receipt photo |
| #14 store lock saves without the lock | **fixed** `742fd2f` (busy: "try again in a moment", 503, both languages; the temp file is fsynced before the rename). The book-redraw timer, which could now meet that refusal, is guarded: `638cbd2` (shared file) |
| sharp low: a failed pattern picture stays cached | **fixed** `742fd2f` |
| #3 error handler and `res.headersSent` | **fixed** `1ed932f` (shared file) |
| #7 the same picture embedded on every page | **fixed** `1c3cbd2` (`doc.openImage()` in the calendar and DTF film) |
| pdfkit low: book PDF never settles on a stream error | **fixed** `1c3cbd2` |
| pdfkit low: Arabic product name on the spec sheet in Helvetica | **fixed** `1c3cbd2` (Cairo when the name has Arabic letters) |
| Ghostscript `-dNOINTERPOLATE` (deprecated) | **fixed** `1c3cbd2` (`-dInterpolateControl=0`) |
| #9 background-removal worker has no memory cap | **fixed** `1c3cbd2` (stopped over `BG_MAX_MB`, default 1500 MB) |
| #8 Helvetica and RGB black in print files | **fixed** `15c4306` (marks, slugs and the spine title in the bundled Cairo, embedded, in K100 black ink). The spine title's look changes slightly: `docs/code-check/spine-before-after.png`, **Management's yes (3 Dec 2026, in this chat: "Yes ok")** |
| #6 transparent print PNGs decoded in the web process | **fixed** `3acfff7` (`printPdf`, `filmPdf`, `cutPdf` on a worker thread when the PNG has transparency; `PDF_IN_WORKER=off` goes back). Not moved: `merge.pdf` (it streams to a file and takes a label function): garment name-list prints still decode their transparent background once per side in the process |
| #10 SVG text picture without a pixel cap | **fixed** `b6c1c87` (15.5 million px, 7900 px a side) |
| #11, #12 3D preview leaks GPU memory and the WebGL context | **fixed** `5fa5a1d` |
| #13 the question box answers "No" on its own padding | **fixed** `b70805e` |
| low: `sessionStorage` not wrapped in the dashboard | **fixed** `5689285` (shared file) |
| #15 Playwright fixed sleeps | **first files** `22d4b4e`: every 2.5 s sleep, the named sleep-then-assert spots, the instant visibility checks in acct-qa-2dec, `type()` → `pressSequentially()`. The remaining short sleeps are left for when each file is edited anyway |
| Upgrade sharp 0.35.6 | **done** `3a0cca1` |
| Express 5 (its own batch) | **done** `f742378` (5.3.0). Full run: 2 163 unit tests and 875 browser tests pass. One test changed: Express 5 reads queries with the simple parser, so `?format[]=png` is no longer a list (a key of its own, ignored); the "a list is refused" check now sends `format=png&format=svg` (`test/aftercare.test.js`). Nothing on the site sends bracket-style queries. Before that: the error handler only answers with a real HTTP error code (`90a45b7`, shared file; Express 5's `res.status()` throws otherwise). No route uses `*`, `?`, `(` or `{` in its path; no removed method is used; `public/` has no dot-folders |
| Left for later | the photoset print JPEG's colour profile (`src/app.js:1931`, shared file); `MALLOC_ARENA_MAX=2` and `sharp.concurrency` are Hostinger settings (not touched here); no route test for the staff receipt photo (the staff set-up is heavy) |

## Summary: what to fix first

| # | Risk | Library | Finding | Where |
|---|---|---|---|---|
| 1 | **high** | sharp | "Enhance photo" crops portrait phone photos to a landscape shape (size read before the EXIF turn) | `src/printfiles.js:231-238` |
| 2 | medium | @google/genai | Automatic continuation is on by default: one illustration can become several paid requests, each with its own timeout | `src/cartoon.js:93-97`, `src/words.js:293,316-320` |
| 3 | medium | express | The error handler doesn't hand over when a response has already started (`res.headersSent`) | `src/app.js:12465` |
| 4 | medium | express | Express 4 is in maintenance; its earliest end-of-life date (1 Oct 2026) has passed. Express 5 looks like a small move for us (**upgrade: needs OK**) | `package.json` |
| 5 | medium | sharp | Images fetched from a visitor's link are decoded with corrupt-data checks off (`failOn: 'none'`), TIFF/HEIF accepted | `src/importer.js:268,274` |
| 6 | medium | pdfkit | Print PNGs with transparency are split and compressed synchronously in the web process (it stops answering meanwhile) | `src/printfiles.js:81,215` |
| 7 | medium | pdfkit | The same picture is embedded again on every page (a Buffer isn't cached; `doc.openImage()` is) | `src/calendar-grid.js:504`, `src/printfiles.js:215` |
| 8 | medium | pdfkit | Printed text in Helvetica (pdfkit can't embed it) and RGB black: spine titles, slugs, crop marks | `src/book-cover.js:384-392` and others |
| 9 | medium | onnxruntime-node | The background-removal worker has no memory cap (the Ghostscript one has) | `src/bgremove.js:116-134` |
| 10 | medium | fabric.js | The 300-DPI picture inside SVG print files for styled text has no pixel cap: blank on iPhones for wide text | `public/js/fabric-ext.js:758,791` |
| 11 | medium | three.js | Each open/close of the 3D preview leaks GPU memory (environment lighting, bump maps) | `public/js/preview3d.js:3025-3037` |
| 12 | medium | three.js | WebGL context never released (`forceContextLoss`): after ~16 views the oldest goes black | `public/js/preview3d.js:3025-3037` |
| 13 | medium | browser `<dialog>` | The site's confirm box answers "No" on a tap on its own padding, not only the backdrop | `public/js/common.js:727` |
| 14 | medium | Node `fs` / `Atomics` | The data store's lock blocks the server up to 5 s, then saves without the lock | `src/store.js:163-187` |
| 15 | medium | Playwright | 299 fixed sleeps and ~60 instant `isVisible()` checks after clicks: flaky under load | `test/e2e/` |

Low findings are listed in each section. **Upgrades** (each needs Management's OK): Express 4 → 5 (recommended, its
own batch); sharp 0.35.5 → 0.35.6 (patch, recommended: fixes a memory leak and a `metadata()` bug our upload checks
rely on); `@anthropic-ai/sdk` 1.12.0 → 1.16.0 and `@google/genai` 3.6.1 → 3.7.0 (minor, not urgent); fabric.js 5 → 6
and three.js r160 → latest (not worth it now); pdfkit, ghostpdl-wasm, onnxruntime-node, qrcode-generator (already
the newest). **Packages:** all five `@iconify-json/*` sets are in use; none is proposed for removal.

**Proposed batches** (each with tests that fail before and pass after, full `npm test` and `npm run test:e2e`):
1. AI SDKs: #2, plus the small ones in sections 1-2.
2. sharp and the store: #1, #5, #14, sharp lows.
3. Express: #3 (and Express 5 as a separate batch if OK'd).
4. pdfkit and ONNX: #6-#9.
5. Front end: #10-#13 (shared-file changes marked `// c7:` in their own commits).
6. Playwright waits: #15, a few files at a time.

---

## 1. `@anthropic-ai/sdk` (installed 1.12.0; latest 1.16.0)

Used in `src/ai.js` (slogans and logos, Claude Haiku 5.5), `src/bill-reader.js` (purchase bills, Claude Opus 5.5) and `src/transfer-reader.js` (payment screenshots, same client as the bill reader). Checked with Context7 (`/anthropics/anthropic-sdk-typescript`, nearest indexed release sdk-v1.14.0) and the `claude-api` skill.

**What is correct (no change needed):**
- SDK 1.x already sends API version `2026-10-21`. No `temperature` / `top_p` / `top_k` anywhere (they return a 400 on that version), no `budget_tokens`, no assistant prefill, no forced `tool_choice`.
- Structured output uses the current `output_config: { format: { type: 'json_schema', schema } }`, not the deprecated `output_format`. Every schema sets `additionalProperties: false` and `required`.
- Effort sits in `output_config.effort`. Haiku 5.5 and Opus 5.5 default to `medium`; the code sets it explicitly (`low` / `medium` / `low`).
- `stop_reason === 'refusal'` is checked before `content` is read in all three files; the readers also check `max_tokens`.
- Errors are caught with the SDK's typed classes, most specific first (`AuthenticationError`, `PermissionDeniedError`, `RateLimitError`, `BadRequestError`, `APIError`), never by matching message text.
- The readers opt into server-side refusal fallbacks the documented way: `beta.messages.create` with `betas: ['server-side-fallback-2026-07-01']` and `fallbacks: 'default'` (the scalar form needs exactly that beta date). Haiku 5.5 has no server-side fallback, so `ai.js` correctly does not send one.
- PDFs are sent as base64 `document` blocks with no line breaks (Buffer base64), as the docs require; photos are resized to at most 2576 px on the long side before sending. Request sizes stay well under the 32 MB limit (one PDF ≤ 10 MB, or ≤ 4 resized JPEGs).
- The bill reader marks the suppliers/materials system block with `cache_control`. Opus 5.5's minimum cacheable prefix is 512 tokens, so it does cache.
- `timeout` is in milliseconds (correct for TypeScript/JS); `maxRetries: 1`.
- Tests stub the SDK (no real calls, no credits).

**Findings:**
- **[low] `ai.js` does not tell "answer cut short" apart from "bad answer"** — `src/ai.js:67-73`. The docs: on Haiku 5.5 "adaptive thinking only, on by default", and thinking tokens count toward `max_tokens`. With `max_tokens: 2000` (slogans) and 6000 (logos), a long think can end with `stop_reason: 'max_tokens'` and half a JSON answer. Our code then reports the generic `aiFailed`. Risk: low (effort is `low`), but the shopper sees "failed" and it can't be told from the logs. Fix: check `stop_reason === 'max_tokens'` like the readers do, and log it.
- **[low] Every 400 from the fallback beta call is retried without the beta** — `src/bill-reader.js:203-207`, `src/transfer-reader.js:120-124`. The comment says it is for "an account without that beta", but any 400 (for example a PDF the API cannot read) is sent a second time. A 400 is not billed, so no money is lost, only a second wait. Fix (optional): retry only when the error message names the beta or `fallbacks`. Behaviour is otherwise fine; it can also stay as it is.
- **[low] Wall-clock time can reach `timeout × (maxRetries + 1)`** — `src/ai.js:30` (45 s → up to 90 s), `src/bill-reader.js:63` (60 s → up to 120 s). The skill's client-config notes: "Timeouts are retried - wall-clock can reach timeout × (max_retries+1)". Risk: a shopper waiting on "write slogans" can wait 90 s. Fix (optional): `timeout: 25000` for slogans and logos, or leave it.

**Upgrade:** 1.12.0 → 1.16.0 (1 Dec 2026), the same major and the same API version. Nothing our code uses changed. Worth taking with the next routine dependency update, not urgent. **Needs your OK.**

## 2. `@google/genai` (installed 3.6.1; latest 3.7.0)

Used in `src/cartoon.js` (book illustrations: the cartoon face, page and cover redraws) and `src/words.js` (finding and removing words in a picture), through the shared `callGemini`. Checked with Context7 (`/websites/googleapis_github_io_js-genai`; 3.6.1 is not indexed, so current docs were used, and each point was confirmed in the installed SDK's own code and types).

**What is correct:**
- `generateContent` with `config.responseModalities: ['IMAGE']` and `config.imageConfig: { aspectRatio, imageSize }`: the values used (`'1:1'`, `'3:4'`, `'1K'`, `'2K'`) are all in the documented lists.
- `config.httpOptions.timeout` is per request, in milliseconds, as documented.
- Errors are the SDK's `ApiError` with a numeric `.status`; the code reads `e.status`, so 429 becomes "busy" and 401/403 becomes "key".
- Retries: the installed SDK only retries when `httpOptions.retryOptions` is given (`index.cjs:24295`), and we give none, so no request is ever silently sent (and billed) twice.
- The answer is read from `candidates[0].content.parts[].inlineData`, and `finishReason` / `promptFeedback.blockReason` are reported when no image comes back.
- `words.js` decodes the model's picture with `limitInputPixels` and `failOn: 'truncated'` (untrusted input).

**Findings:**
- **[medium] Automatic continuation is on by default and is not turned off** — `src/cartoon.js:93-97`, `src/words.js:293`, `src/words.js:316-320`. The docs (GenerateContentConfig, `automaticContinuation`): "Defaults to true. When a response ends with finish reason `CONTINUATION`, the SDK sends the same request again with the response's continuation token until the model finishes. Timeouts, retries and billing apply to each request." The installed 3.6.1 has the same default (`index.cjs:9468`). Risk: one book page can turn into several paid requests, each with its own 180 s timeout, with no overall limit in `cartoon.js` (`words.js` has its own overall timer). Fix: set `automaticContinuation: false` in the three request configs, so one call is one paid request and one timeout. If a model really answers `CONTINUATION`, `cartoon.js` already reports it as a failed image (`finishReason`).
- **[low] A busy server (503 / 500) is reported as "failed", not "busy"** — `src/cartoon.js:103`. Only 429 maps to `busy`. Fix: treat `status >= 500` as `busy` too, so the page says "try again in a minute".
- **[low] The default image model name is fixed in code** — `src/cartoon.js:20` (`gemini-3.1-flash-image`). It can be changed with `GEMINI_IMAGE_MODEL`, and `words.js` already falls back across text models when one is missing (404). Nothing to do now; note it for when Google retires that model.

**Upgrade:** 3.6.1 → 3.7.0, minor; nothing our code uses changed. Not needed now. **Needs your OK.**

## 3. `express` (installed 4.22.3, the latest 4.x; latest overall 5.3.0)

Used in `src/app.js` (about 12,500 lines) and every `src/*-routes.js`. Checked with Context7 (`/websites/expressjs`; 4.22.3 is not indexed, so current docs were used, and each point was checked against 4.x behaviour).

**What is correct:**
- `app.disable('x-powered-by')`; `trust proxy` set to exactly one hop by default (`src/app.js:970`), as the docs advise behind one proxy.
- Body parsers are attached per route with tight `limit`s (1 kb to 150 mb by need), never one global parser; raw uploads check file signatures themselves.
- Every `async` route handler either goes through `asyncRoute` (`src/app.js:934`) or has its own `try/catch → next(e)`. That matters in Express 4, which does not catch rejected promises.
- Security headers are set on every response (`src/security.js:66-79`): CSP, `nosniff`, `X-Frame-Options`, `Referrer-Policy`, HSTS on HTTPS.
- `express.static` keeps the default `dotfiles: 'ignore'`; `sendFile` is only given paths the server built itself.
- The error handler never sends raw error text or stack traces to the browser.

**Findings:**
- **[medium] The error handler does not hand over when the response has already started** — `src/app.js:12465-12489`. The docs (Error handling): "If you call next() with an error after you have started writing the response (for example, if you encounter an error while streaming the response to the client)… when you add a custom error handler, you must delegate to the default Express error handler, when the headers have already been sent to the client: `if (res.headersSent) { return next(err) }`". Ours always calls `res.status(status).json(...)`. Risk: an error during a file download or a streamed PDF throws a second error ("Cannot set headers after they are sent") inside the error handler, and the visitor's download hangs instead of being closed. Fix: add the two-line `headersSent` check at the top. Test: a route that starts writing, then fails; the request must end, with no second error.
- **[medium] Express 4 is in maintenance, and its earliest end-of-life date has passed** — `package.json`. The docs (support phases, March 2025): "4.x … MAINTENANCE 2025-04-01, EOL no sooner than 2026-10-01", and "Only the latest version of any given major release line is supported". We are on the latest 4.x, so we still get security fixes for now. **Upgrade to Express 5:** I found none of the main things v5 breaks in our code (no `*` or `:param?` string routes, no `res.send(status)`, no `req.param()`, no `redirect(url, status)`). v5 also catches rejected promises from route handlers by itself. Its other changes (stricter `req.query` parsing, `req.body` undefined without a parser) need a full test run. My advice: worth doing before launch, as its own batch with the full test suite. **Needs your OK.**
- **[low] No server time limits set for large uploads** — `server.js` uses Node's defaults (`requestTimeout` 300 s). Routes accept up to 150 MB; on a slow connection such an upload is cut off after 5 minutes. Fix (optional): raise `server.requestTimeout` for the upload routes only, or keep it and note it.

**Outside this check, noticed in passing** (not a library question, so not proposed as a fix here): `server.js:9-12` starts the live shop with the dashboard password `"admin"` when `ADMIN_PASSWORD` is not set. It only warns. Worth confirming that Hostinger has `ADMIN_PASSWORD` set; the Security review chat may want to make the server refuse to start without it.

## 4. sharp (0.35.5)

**Usage.** 21 files under `src/` use `require('sharp')` (plus `src/warehouse-routes.js`, which gets it through `app.js`'s lazy `sharp()` helper). The work covers: user photo and logo uploads (resize, `.rotate()`/`.autoOrient()`, then re-encoded as JPEG or WebP), uploaded SVG drawn for print (`design-upload.js`), print-file production (sRGB or CMYK TIFF with `withIccProfile`, and `withDensity`), mask and raw-pixel work for books, laser, cut lines and DTF, remote image import (`importer.js`), and product and catalogue thumbnails. Docs were checked against sharp v0.35.5 through Context7 (`/lovell/sharp`), plus a look at `node_modules/sharp/src`.

**Usage that is correct.**
- Pixel limits: almost every pipeline that reads user input sets `limitInputPixels` (40–130 MP), which is well below the default 268,402,689. `metadata()` also enforces the limit, because `src/metadata.cc:33` calls `OpenInput`, which throws "Input image exceeds pixel limit" (`src/common.cc:615`). That makes the metadata checks before decoding a real guard.
- `failOn: 'truncated'` is used on uploads in `design-upload.js:314`, `words.js:36-37` and `bill-reader.js:495`.
- `.timeout(TIMEOUT)` gets the documented object form `{ seconds: N }` (`design-upload.js:313`, `words.js:38`). The docs give it as `timeout({ seconds: 3 })`.
- The uploaded-SVG path (`design-upload.js:403-422`) is careful. It sanitises with `safeSvg`, caps file size and tag count, reads the size from metadata, clamps `density` to the documented 1–100000 range, and decodes with `limitInputPixels` and a timeout. Other SVG input (`app.js:744`, `app.js:1259/1309`, `thumbs.js:148`, `embroidery.js:469`, `marketing-links.js:197`) is our own templates or files under `public/img`, not user data.
- EXIF orientation is applied with `.rotate()` or `.autoOrient()` on every phone-photo upload path: `app.js:1931/1947/3490/5374/5483/6557/7708/8668`, `acct-routes.js:679`, `photo-product-routes.js:706/988`, `bgremove-worker.js:18`, `importer.js:274`, `warehouse-routes.js:1014`. Per the docs, `rotate()` with no angle "calls `.autoOrient()`". It is not deprecated. `design-upload.js:400` and `words.js:158` swap w/h for orientations 5–8 correctly.
- Option names match the 0.35.5 API: `withIccProfile('srgb'|'cmyk')`, `withDensity` (documented "since v0.35.0"), `toColourspace('b-w')`, `flatten({background})`, `trim({threshold})`, `raw({depth:'uchar'})`, `resolveWithObject`. No deprecated or renamed options were found, and no option names that sharp silently ignores.
- Concurrency: background removal runs sharp and onnxruntime in a forked process (`bgremove.js:118`), so a crash or memory spike there cannot take down the web server.

**Findings**

- **[high] `enhancePhoto` resizes phone photos to the wrong aspect ratio** — `src/printfiles.js:231-238` (public `POST /api/enhance`, `app.js:2758`). Docs, v0.35.5, `metadata()`: "width: Number of pixels wide (EXIF orientation is not taken into consideration)". For upright dimensions they say to use `const { autoOrient } = await sharp(input).metadata(); const { width, height } = autoOrient;`. Our code takes `w`/`h` from the raw `meta.width`/`meta.height`, then runs `.rotate()` (auto-orient), then `.resize(w, h, …)`, and the default fit is `cover`. A portrait iPhone photo (Orientation 6, stored as 4032×3024) is turned upright to 3024×4032 and then cropped to a 4032×3024-shaped landscape box, which cuts off the top and bottom of the photo. Risk: a wrong image goes back to the customer and may be printed. Fix: use `meta.autoOrient.width/height` (or swap them when `meta.orientation >= 5`), or resize with only `width`/`height` and `fit: 'inside'`.

- **[medium] Remote imports turn off corrupt-data checks** — `src/importer.js:268,274`. Docs (constructor, `failOn`): "Use the default 'warning' level with untrusted input." Our code sets `failOn: 'none'` on bytes fetched from any URL a user supplies, and accepts `tiff` and `heif` too. Risk: truncated or malformed files are decoded "as best it can" into broken images, and every decoder bug in libvips can be reached from any URL. The pixel limit (60e6) and `maxBytes` do cap memory. Fix: use `failOn: 'truncated'` (the same as uploads) or the default `'warning'`. Also drop `tiff`/`heif` unless they are needed.

- **[low] Staff receipt photos rely on the default pixel limit** — `src/acct-routes.js:679`. Docs: `limitInputPixels` "default 268402689". Our code is `require('sharp')(buf).rotate().resize(...)` with no limit, on a body of up to 6 MB. A small PNG with huge stated dimensions can decode to about 1 GB of RAM. Every other upload route uses 40–80 MP. The route is staff-only (`guard`), so the risk is low. Fix: add `{ limitInputPixels: 60e6, failOn: 'truncated' }`, as `app.js:5374` does.

- **[low] `cmykProof` decodes without a limit and depends on an earlier metadata check** — `src/printfiles.js:47-51` (public, unauthenticated `POST /api/proof`, `app.js:3164`). Only the first instance has `limitInputPixels: 8e6`, and it is used only for `metadata()`. The real decodes (`sharp(buf).extractChannel…`, `sharp(buf).flatten()…withIccProfile('cmyk')`) use the default 268 MP. Today this is safe, because `metadata()` throws first (`OpenInput` enforces the limit). But the v0.35.6 changelog lists a fix for a "possible race condition where `stats` and `metadata` could resolve rather than reject". Fix: pass `{ limitInputPixels: 8e6, failOn: 'truncated' }` to all three `sharp(buf)` calls.

- **[low] Some print JPEGs have no ICC profile** — `src/app.js:1931` (photoset print file), `app.js:3581/3961` (`redraw-*.jpg`). Docs, `keepMetadata`: "The default behaviour … is to convert to the device-independent sRGB colour space and strip all metadata, including the removal of any ICC profile." These files come out as sRGB with no profile attached, while `book-cover.js:307/354`, `books.js:1235` and `printfiles.js` attach `withIccProfile('srgb')`. Risk: some RIP or prepress software assumes a different working space for untagged files, which shifts colours. Fix: add `.withIccProfile('srgb')`. At `app.js:1931/1932` you can also replace the hand-written JFIF patch `jpegWithDpi` (`app.js:197`) with `.withDensity(300)`.

- **[low] `sharp.cache(false)` affects the whole process** — `src/laser.js:22`, `src/printfiles.js:11`. Docs: `sharp.cache` "Gets or … sets the limits of libvips' operation cache", which is one global cache. The comments ("print files are big") read as if only those modules are affected. In fact the cache is turned off for every pipeline in the process as soon as either module is loaded. On a shared host this is fine, and it saves memory. Fix: move one explicit `sharp.cache(false)` call (or a small `{ memory, items }` setting) to startup in `app.js`, so the choice is visible.

- **[low] No concurrency tuning for a shared host** — no `sharp.concurrency`, `UV_THREADPOOL_SIZE` or `MALLOC_ARENA_MAX` anywhere in `src/` or `package.json`. Docs (performance): parallel images are capped by `UV_THREADPOOL_SIZE` (default 4). On "glibc-based Linux without jemalloc or without `MALLOC_ARENA_MAX`" the per-image thread count defaults to 1, and the docs recommend setting `MALLOC_ARENA_MAX` to 2 or 4 "to reduce memory fragmentation". Risk: memory slowly grows from fragmentation on a long-running glibc host. Large print jobs share 4 libuv threads with `fs` and `crypto`. Fix: set `MALLOC_ARENA_MAX=2` in the service environment, and consider using `sharp.queue` to log the backlog.

- **[low] A failed pattern thumbnail stays cached** — `src/thumbs.js:148-150` (`patternImage`) and `thumbs.js:37` (`photoBase`). The promise is stored in the map with no `.catch(() => cache.delete(key))`, whereas `cardImage` (`thumbs.js:122`) has one. The callers await it, so this is not an unhandled rejection, but one failed render keeps failing until restart. Fix: add the same `job.catch(() => patternCache.delete(key))`.

**Upgrade:** 0.35.5 is installed, which matches the `^0.35.5` range; the latest is 0.35.6 (`npm view`). It is a patch release with no API changes, including fixes for a memory leak "when shrink-on-load fails to re-open a file" and for "`stats` and `metadata` could resolve rather than reject" (our upload checks rely on that rejection). It is worth taking: run `npm update sharp` to update the lockfile. No code changes are needed.


Sources: Context7 `/foliojs/pdfkit` (v0.21.0 docs), `/websites/ghostscript_readthedocs_io_en` (Ghostscript docs; Context7 has **no entry for ghostpdl-wasm** itself, so its README, `types/index.d.ts` and `package.json` in node_modules were read), `/websites/onnxruntime_ai` + `/microsoft/onnxruntime` (JS API). Behaviour claims about pdfkit internals were checked in `node_modules/pdfkit/js/pdfkit.js` and with small scratch scripts (no repo files changed). `node --test test/pdf-print-boxes.test.js` passes (2/2).

## 5. pdfkit (0.21.0)

Usage: every print PDF (printPdf, filmPdf, bookletPdf, imagesPdf, bookPdf, book cover, calendar, cut lines, fold sheets, merge, fan wraps, laser assembly sheet, payslip, calibration card). Pattern: `new PDFDocument({ size: [w,h] in pt, margin: 0 })`, `data`/`end`/`error` listeners collecting a Buffer, images placed at true size, TrimBox/BleedBox/ArtBox set by hand on `doc.page.dictionary`, Arabic drawn with Cairo TTFs via `calendar-grid.drawText` (bidi by hand) or as pre-shaped vector paths.

Correct as is:
- Units/page sizes: everything in points (72/in, 72/25.4 per mm); 'A4'/'A5' names are valid; boxes are given in PDF space (origin bottom-left) as pdfkit leaves them untouched.
- CMYK: 4-element arrays are DeviceCMYK, 0-100 ("You can pass an array specifying an RGB or CMYK color", vector.md). Calendar/payslip K-only text is right.
- Spot colour: `cut-lines.js:957` `doc.addSpotColor(CUT_LAYER, 0, 100, 0, 0)` matches the documented `addSpotColor(name, C, M, Y, K)` and produces a Separation over DeviceCMYK.
- Arabic: TTFs (not WOFF2) are embedded and subset automatically; fontkit applies Arabic joining and RTL glyph order per run, pdfkit has no bidi and no `direction` option (only `features`), so the hand-made run ordering in `calendar-grid.js:258-290` is the right approach. `baseline: 'alphabetic'` is a documented option.
- `merge.js:99` reuses backgrounds with `doc.openImage()`; stream mode wires `error` on both doc and target stream.
- `book-cover.js:383` and `merge.js:72` already strip non-Latin text before using Helvetica.

Findings:
- **[medium] Large alpha PNGs are decoded and deflated synchronously on the main event loop** — `printfiles.js:81` (printPdf, called from `app.js:10128` with `dtfFilmPng` output), `printfiles.js:215` (filmPdf, `app.js:10171`, `app.js:12141`), also `cut-lines.js:952`, `merge.js:118` — pdfkit 0.21 `PNGImage.splitAlphaChannel()` (`node_modules/pdfkit/js/pdfkit.js:6691`) calls `decodePixelsSync()` and `zlib.deflateSync()` on the full raster; docs only say "PDFKit supports the JPEG and PNG formats". Our code passes full-size RGBA print PNGs (DTF film at 300 dpi, 22 in wide) — risk: multi-second event-loop stalls for every request plus ~2x raw-pixel memory (W×H×4 + W×H×3 + W×H) in the web process on a shared host. Fix: build these PDFs in a child process like artwork/bgremove, or pre-split with sharp (RGB JPEG/Flate + separate alpha) so pdfkit doesn't decode; at minimum use JPEG when alpha is not needed (printPdf for non-film products).
- **[medium] Same image Buffer embedded again on every page** — `calendar-grid.js:504` (`arts[i % arts.length]` on 13 desk pages), `printfiles.js:215` (a film piece that spans several pages) — pdfkit caches only string paths: `if (typeof src === 'string') image = this._imageRegistry[src]` (pdfkit.js:6775/6948). Verified: 5 pages × same Buffer → 5 image XObjects; with `doc.openImage(buf)` → 1. Risk: desk calendar with one design embeds the full-bleed art up to 13×: much bigger file, more memory and (with alpha) 13× the synchronous decode above. Fix: `const img = doc.openImage(buf)` once (as merge.js does) and pass `img` to `doc.image`.
- **[medium] Visible printed text and marks use non-embedded Helvetica and RGB black** — `book-cover.js:384-392` (spine title, printed on the product), `books.js:1250`, `printfiles.js:217,260-267`, `fold-sheets.js:331`, `pdf-slug.js:22,40`, crop marks `strokeColor('#000000')` in printfiles/books/merge/cut-lines — docs: "PDFKit ships with the 14 standard PDF fonts ... as AFM metric files only. Because of this, these fonts cannot be embedded" (accessibility.md, 0.21.0). Risk: printers' preflight (PDF/X) rejects or the RIP substitutes the font on the spine; `#111111`/`#000000` are DeviceRGB, converted to 4-colour rich black, so 6-14 pt type and hairline marks can mis-register. Fix: use the bundled `src/book-fonts/cairo-latin-*.ttf` (already embeddable) for anything printed, and `[0,0,0,100]` for text/marks (registration marks could be a `addSpotColor('All', ...)`-style separation if the printer wants them on all plates).
- **[low] Embedded images carry no colour profile; no OutputIntent** — `books.js:1235` sets `.withIccProfile('srgb')` on the JPEG, but pdfkit writes `ColorSpace: DeviceRGB` and ignores embedded ICC (pdfkit.js:6581-6597, 6645). Docs: PDF/A (`subset: 'PDF/A-2b'`, `pdfVersion: '1.7'`) adds an sRGB OutputIntent and "Must define color spaces"; pdfkit has no PDF/X or CMYK-intent option. Risk: colour depends on the printer's default RGB assumption. Fix: tell the print shop files are sRGB, or set `subset: 'PDF/A-2b'` (needs all fonts embedded, see above) to get an sRGB OutputIntent; true CMYK output needs another tool (Ghostscript pdfwrite with `-sColorConversionStrategy=CMYK`).
- **[low] Arabic text silently disappears in Helvetica** — `fan-files.js:282` `pick(p.name)` falls back to `v.ar`; verified `widthOfString('كوب')` in Helvetica = 0 and `text()` draws nothing without error. Risk: a product with only an Arabic name gets a spec sheet with an empty title. Fix: use Cairo for that line or strip like merge.js:72.
- **[low] bookPdf has no 'error' listener** — `books.js:1225` `new Promise((resolve) => doc.on('end', resolve))`. Every other builder registers `doc.on('error', reject)`. Risk: a stream error would be an unhandled 'error' event (process crash) instead of a rejected promise. Fix: add `doc.on('error', reject)` like the others.
- **[low] Whole PDFs held in memory** — all builders collect chunks and `Buffer.concat` (peak ≈ 2× file size); merge.js streams but generates synchronously so backpressure does nothing. Acceptable at current sizes (books ~30 pages of 2400 px JPEG); revisit if gang sheets grow.

Upgrade: none available — 0.21.0 is the latest on npm (checked `npm view pdfkit version`). No deprecated options found in our calls.

## 6. @okathira/ghostpdl-wasm (1.1.0, Ghostscript 10.06.0 inside)

Usage: `src/artwork-worker.mjs` (forked per job by `src/artwork.js:104` `runWorker`) renders AI/EPS/PDF to PNG (`pngalpha`/`png16m`/`bbox`), and runs PostScript jobs (`pdfInfo`, `pdfPages`, `bookletFromPdf` with `pdfwrite`). Context7 has no entry for this package; API taken from its README/types (`loadGs()` factory, `Module.FS`, `Module.callMain(args): number`; built with `-sALLOW_MEMORY_GROWTH=1`, devices limited to BMP/JPEG/PNG/PS/TIFF + defaults; max wasm memory 2 GB found in gs.js). Ghostscript docs via Context7.

Correct as is (this is a well-hardened integration):
- `-dSAFER` on every run (`artwork-worker.mjs:87,103,108,164`); docs: "Ghostscript now (as of 9.50) defaults to SAFER being active". Input only lives in the in-memory Emscripten FS of a short-lived process, so there is no disk cleanup to do.
- `--permit-file-read=<name>` for each job input (`:158`): docs say `.PDFFile` "must have been made accessible by setting --permit-file-read". Correct for `runpdfbegin` on `(in.pdf) (r) file`.
- `runpdfbegin`, `pdfgetpage`, `pdfpagecount`, `.PDFDrawPage` are documented: "replicated for the new interpreter. It should be possible to use these for the foreseeable future" (Language.html). Covered by `test/pdf-print-boxes.test.js` (passes).
- Untrusted input: separate process, `SIGKILL` after `timeoutMs` (`artwork.js:121`), RSS watchdog at 700 MB every 150 ms (`artwork.js:122-125`) because wasm memory isn't capped by `--max-old-space-size`, `MAX_JOBS = 2` plus a bounded wait queue, `--disable-wasm-trap-handler` for low virtual-memory hosts, region size checked (`artwork.js:505`). Worker always replies or the parent's `exit`/`error`/timeout handler rejects.
- Customer text put into PostScript is escaped: `psString` (`artwork.js:648`) drops non-printables and escapes `( ) \`; numbers go through `n2`.

Findings:
- **[low] `-dNOINTERPOLATE` is deprecated** — `artwork-worker.mjs:87,103,108` — docs: "This option still works, but is deprecated and is the equivalent of -dInterpolateControl=0". Fix: switch to `-dInterpolateControl=0` when convenient.
- **[low] AGPL-3.0 licence** — `package.json` of the package: `"license": "AGPL-3.0-or-later"`. Running it unmodified server-side is fine for most readings, but whoever owns licensing should know (Ghostscript itself is AGPL).
- **[low] Memory watchdog can miss short spikes** — `artwork.js:122` polls VmRSS every 150 ms; wasm can grow to 2 GB between polls. A spike only matters if the host's memory limit is below ~2 GB plus the app; the 700 MB check still stops long-running growth. Optional: lower `-dMaxBitmap` for `pages` mode or check output size limits (`-g`) for large `px`.

Upgrade: none available — 1.1.0 (2025-11-02) is the latest; it embeds Ghostscript 10.06.0. Watch the package for a rebuild when Artifex ships a security release, since all Ghostscript CVEs reach us only through this package.

## 7. onnxruntime-node (1.31.1)

Usage: `src/bgremove-worker.js` (forked per photo by `src/bgremove.js:116`): sharp resizes to 1024², builds a `float32 [1,3,1024,1024]` tensor, `InferenceSession.create(modelPath, { intraOpNumThreads: 2, interOpNumThreads: 1, graphOptimizationLevel: 'all', enableCpuMemArena: false })`, `session.run`, min-max normalises the mask. Parent: one at a time, queue of 3, 90 s `SIGKILL` timeout, model downloaded once and SHA-256-checked.

Correct as is:
- Options exist and are used as documented: `intraOpNumThreads` "available only in ONNXRuntime (Node.js binding and react-native)", `graphOptimizationLevel` 'all' is a valid value, `executionProviders` omitted → CPU in Node. Pinning 2 intra / 1 inter threads is right for a shared host (default would use all cores). `enableCpuMemArena: false` lowers peak memory, which matters for a short-lived process.
- Feeds keyed by `session.inputNames[0]`, output by `session.outputNames[0]`, matching `run()`'s check "input '…' is missing in 'feeds'".
- Session/tensor lifetime: the process exits after one photo, so no `session.release()`/`tensor.dispose()` is needed; the parent resolves on the message before exit, so even a crash at exit could not lose the result. Input is bounded (`limitInputPixels: 120e6`, `maxPx`) and a bad image returns `bad` instead of throwing.

Findings:
- **[medium] No memory cap on the background-removal process** — `bgremove.js:116-134` — unlike `artwork.js:122-125`, nothing watches the worker's RSS (the file header says ~650 MB per photo); ORT native memory is outside V8 limits. Risk: on a shared host a large photo (up to 120 MP decoded by sharp at `bgremove-worker.js:18`) plus the model can push the host into OOM; only the 90 s timeout applies. Fix: reuse artwork.js's `/proc/<pid>/status` VmRSS watchdog (e.g. 1 GB) and lower `limitInputPixels` to what customers actually upload.
- **[low] Model is re-optimised on every photo** — `bgremove-worker.js:25` creates a new session per process with `graphOptimizationLevel: 'all'`. That's by design (memory returned after each job), but each job pays for loading and optimising the 178 MB model. Option: save the optimised graph once (`optimizedModelFilePath` in SessionOptions) and load it with `graphOptimizationLevel: 'disabled'`, or keep one warm worker if traffic grows. Not verified against the 1.31 JS docs page, so treat as an idea, not a defect.

Upgrade: none available — 1.31.1 is the latest on npm. No deprecated options in use.


Read-only audit. Docs come from Context7 (`/fabricjs/fabric.js`, `/fabricjs/fabricjs.com`, `/websites/fabricjs_api`, `/mrdoob/three.js`). Context7 has no index for kazuhikoarase/qrcode-generator, so that section was checked against the vendored source itself. The warehouse camera/BarcodeDetector fallback (#202) is out of scope and was not reviewed.

## 8. fabric.js (5.3.0)

**Vendored file:** `public/vendor/fabric-5.3.0.min.js`. Its header is `var fabric=fabric||{version:"5.3.0"}`, which confirms the version. It is loaded by `editor.html:518`, `design.html:158`, `product.html:139` and `designs.html:90`, and lazily by `more-products.js:54` and `admin-library.js:615`.

**Usage:**
- **The editor** uses one interactive `fabric.Canvas` (`editor.js:645`).
- **Off-screen rendering** happens in `StaticCanvas`es: `design-render.js:102` for the shop, product, design and more-products pictures and for the cart print files, `editor.js:1608` for the "ghost" layer, and `templates.js:763` for thumbnails.
- **Callback-style v5 APIs:**
  - `fabric.util.enlivenObjects`: `design-render.js:58`, `editor.js:1605`, `editor.js:1650`
  - `Image.fromURL`: `editor.js:1521/2366/2537`, `templates.js:415/443`, `design-render.js:64`
  - `loadSVGFromString`: `editor.js:2908`, `templates.js:393/429`, `stickers.js:307`
- **Export:** `toObject(EXTRA_PROPS)` for saving, `toCanvasElement(mult)` for print PNGs, and `toSVG` for vector print files (`design-render.js:281`, `editor.js:7427`).
- **Patches to Fabric internals:** about 25 private methods are replaced, in `fabric-ext.js` (`_renderChars`, `measureLine`, `_renderTextDecoration`, `initDimensions`, `_render`, `_renderBackground`, `Image._render/_toSVG`, `Text.toSVG/_toSVG`, plus `fabric.util.createClass` for the Engrave filter at `:878`) and in `bidi-caret.js` (`IText.getSelectionStartFromPointer`, `_getCursorBoundariesOffsets`, `renderSelection`, `moveCursorLeft/Right`, `keysMapRtl`, `getUp/DownCursorOffset`).

**Correct as is (verified):**
- **Print PNG size limit.** `design-render.js:139` and `editor.js:7215/7333` cap print PNGs at 16e6 pixels and 8000 px per side. The comment at `editor.js:15` explains why: iPhone Safari's canvas limit is 16.7M pixels. `toDataURL`/`toCanvasElement` `multiplier` is used as documented ("Multiplier to scale by … when multiplier is used, cropping is scaled appropriately", fabric.Canvas#toDataURL).
- **Same-origin images.** Pictures come only from the site's own origin, `data:` or `blob:` (`fromURL(URL.createObjectURL(blob))`). The page CSP is `img-src 'self' data: blob:` (`src/security.js:34`), so a tainted canvas cannot occur and `crossOrigin` is not needed.
- **RTL and Arabic text.**
  - `direction` is set from the first strong letter (`editor.js:1844`).
  - `charSpacing` is forced to 0 for Arabic so letters stay joined (`editor.js:1845`).
  - The `dir`-attribute workaround in `fabric-ext.js:18-24` makes Fabric set `ctx.direction` itself on every draw.
  - Mixed-direction lines are laid out with the browser's bidi rules (`fabric-ext.js`, `bidi-caret.js`).

  All of this is correct for v5, which has only a single, box-wide `direction` model.
- **Fabric defaults.**
  - `fabric.enableGLFiltering = false` (`editor.js:61`) is correct for filtering images larger than the WebGL texture size.
  - The temporary `perfLimitSizeTotal`/`maxCacheSideLimit` raise during export (`editor.js:7299-7314`) is restored in `finally`.
  - `NUM_FRACTION_DIGITS = 8` (`editor.js:644`) is a valid v5 static.
- **Saved-design upload.** The SVG upload is passed through `security.sanitizeSvg` on the server (`src/app.js:2527`).

**Findings:**
- **[medium] The SVG picture of curved, boxed or styled text has no pixel cap.** `fabric-ext.js:758` and `fabric-ext.js:791`.
  - **Docs:** `toDataURL({ multiplier })` makes a canvas `multiplier` times the object's size ("Multiplier to scale by", v5 fabric.Object#toDataURL), and the docs set no upper limit.
  - **Our code:** `mult = min(24, max(2, 300 / svgUnitsPerInch))` with no area cap. On the largest print (`src/products.js:837`: `printArea.w` 280, `printWidthIn` 55.1, so u ≈ 5.1) `mult` is 24. A curved or background-box text 280 × 150 units therefore becomes about 6720 × 3600 ≈ 24M px. That is over the 16.7M iOS limit that `editor.js:15` documents, plus the shadow padding.
  - **Risk:** on iPhone the canvas is silently blank or `"data:,"`, so the vector print file (`*-design.svg`) carries an empty `<image>` for that text. The PNG print file is unaffected.
  - **Fix:** cap it the way `printMult` does: `mult = Math.min(mult, Math.sqrt(16e6 / (w*h)), 8000 / Math.max(w, h))`, where w and h are the crop width and height.
- **[low] Image `src` and `maskBorderColor` go into the SVG unescaped.**
  - **Locations:** the vendored `Image._toSVG` (`'xlink:href="', this.getSvgSrc(!0), '"'` in `fabric-5.3.0.min.js`, no escaping) and `fabric-ext.js:733` (`stroke="${this.maskBorderColor}"`).
  - **Where the JSON comes from:** design objects are stored as sent by the client (shares: `src/app.js:3007`, `objects: b.sides[sd.id].objects`) and are enlivened again on the share, design and admin pages.
  - **Risk:** a crafted `src` or `maskBorderColor` containing `"` can inject attributes into the generated SVG. This is mitigated today, because uploaded SVGs are sanitized on the server (`src/app.js:2527`) and the CSP blocks external images. It remains defence-in-depth only.
  - **Fix:** wrap both values in `fabric.util.string.escapeXml` (`fabric-ext.js` already uses it) by overriding `getSvgSrc` in the `IP._toSVG` patch. On the server, validate each object's `type` against an allow-list, `src` as `data:`/same-origin only, and colours against `/^#[0-9a-f]{3,8}$|^rgba?\(/i`.
- **[low] One unknown object `type` rejects the whole render.** `design-render.js:58`, `editor.js:1605`, `editor.js:1650`.
  - **Vendored v5:** `getKlass(t)` returns `fabric[camelize(Type)]`, and `enlivenObjects` then calls `.fromObject` on it synchronously. If the type is unknown, the result is `undefined.fromObject`, which throws a TypeError.
  - **Our code:** `new Promise((resolve) => fabric.util.enlivenObjects(objs, resolve))` rejects, so one bad object fails the whole picture or print. `refreshGhost` at `editor.js:1605` is async and its caller does not catch, which gives an unhandled rejection.
  - **Fix:** filter `objs` to known types before enlivening (on the client and in the server's design and share validation).
- **[low] Render canvases are never disposed.** `designs.js:385`, `product.js:149`, `more-products.js:~320`, `design.js:375`.
  - **Our code:** `POD_RENDER.stage()` creates a `StaticCanvas` (`design-render.js:102`) that is never `dispose()`d. `admin-library.js:653` is the only caller that does it.
  - **Risk:** on long design lists, phones (Safari counts canvas memory until garbage collection) hold many 500×600 canvases plus their objects.
  - **Fix:** call `st.canvas.dispose()` in a `finally` once the picture is made, as `admin-library.js` does.
- **[low] `objectCaching = false` for every object.** `editor.js:60`. Fabric's default is to cache. With caching off, large sticker or SVG groups (`loadSVGFromString` + `groupSVGElements`) redraw every path on each frame while dragging, which is slow on phones. This is a performance note, not a bug. One option is to enable caching for groups only.

**Upgrade:** not worth it now; stay on 5.3.0 and apply the local fixes above. Moving to v6 is a large job:
- **Promise APIs.** Every `fromURL`, `enlivenObjects` and `loadSVGFromString` call becomes Promise-based (v6 docs: `enlivenObjects(objects, options?): Promise<T[]>`, `loadSVGFromString(...): Promise<SVGParsingOutput>`). That is about 14 call sites.
- **No `createClass`.** v6 "Subclassing is done with standard `extends`", so the Engrave filter has to be rewritten.
- **Defaults stop being shared.** v6 says "We do not do any prototype mutation by default", so `Object.assign(fabric.Object.prototype, …)` at `editor.js:60-62` and `TP.curve/IP.mask/cacheProperties` in `fabric-ext.js` would be silently ignored unless moved to `ownDefaults`.
- **Moved globals.** Globals move to `config.*` (`config.perfLimitSizeTotal`).
- **The text patches.** The roughly 25 patched private text and IText methods, which carry the Arabic and bidi work, would all have to be ported and retested.

## 9. three.js (r160)

**Vendored files:** `public/vendor/three/three.module.min.js`, whose first statement is `const t="160"` (REVISION 160), plus `OrbitControls.js` and `RoomEnvironment.js` from the same release (`RoomEnvironment` has the r155+ `constructor(renderer = null)`). They are loaded through an import map in `editor.html:55` and `design.html:29`.

**Usage:**
- **Who uses THREE:** `public/js/preview3d.js` (all the 3D product models, `mount()` at `:2878`), `public/js/preview3d-lathe.js` and `public/js/preview3d-cap.js`, which receive THREE through `preview3d.js`.
- **How it is opened:** `public/js/preview.js:1023-1028` loads it lazily for the "3D" tab and disposes it at `preview.js:723` (close) and `preview.js:967` (tab change).
- **What it uses:** `WebGLRenderer`, `PMREMGenerator` + `RoomEnvironment`, `MeshStandard/Physical/BasicMaterial`, `CanvasTexture`, the usual geometries, `InstancedMesh` and `OrbitControls`.

**Correct as is (verified):**
- **No deprecated APIs.** There is no `outputEncoding`, `texture.encoding`, `sRGBEncoding`, `Geometry`, `physicallyCorrectLights`, `useLegacyLights` or `addAttribute`.
- **Colour management.** Colour textures get `tx.colorSpace = THREE.SRGBColorSpace` (`preview3d.js:30`). Non-colour textures stay at the default: the bump map at `:985` and the non-colour `tiled()` at `:1208`. That matches the manual: "Color textures … must be annotated with texture.colorSpace = SRGBColorSpace … Non-color textures … generally use the (default) … NoColorSpace". The output keeps the default `outputColorSpace = SRGBColorSpace`.
- **Lighting.** `new RoomEnvironment(renderer)` makes the r155+ light intensities match physically based mode, and `NoToneMapping` (`:2887`) is deliberate so print colours stay true.
- **Pixel ratio.** It is capped on phones with `setPixelRatio(Math.min(2, devicePixelRatio))` (`:2885`).
- **Depth range.** near/far are kept tight for 16-bit depth buffers (`:2960-2961`).
- **Teardown.** `ResizeObserver` is disconnected, rAF is cancelled, `controls.dispose()`, geometries are disposed and `renderer.domElement` is removed (`:3025-3037`).

**Findings:**
- **[medium] Teardown leaks GPU resources on every open/close of the 3D tab.** `preview3d.js:2891-2892` and `preview3d.js:3030-3036`.
  - **Docs:** PMREMGenerator.dispose: "The PMREMs it returned belong to the caller and are not disposed." RenderTarget.dispose: "This also frees the resources of the render target's textures."
  - **Our code:** `scene.environment = pmrem.fromScene(new RoomEnvironment(renderer), 0.04).texture`. Neither the returned render target nor the `RoomEnvironment` scene (which has `dispose()`, `RoomEnvironment.js:115`) is ever disposed.
  - **Our code, materials:** the traverse disposes only `mm.map`, so the `bumpMap` CanvasTextures (`:1003`, `:1081`, `:1239`) are leaked.
  - **Fix:**
    - `const env = new RoomEnvironment(renderer); const envRT = pmrem.fromScene(env, 0.04); env.dispose();` and `envRT.dispose()` in `dispose()`.
    - In the traverse, dispose every texture-valued material property (`for (const v of Object.values(mm)) if (v && v.isTexture) v.dispose()`).
- **[medium] The WebGL context is not released on dispose.** `preview3d.js:3036`.
  - **Docs:** `forceContextLoss()` "simulates a lost WebGL context using the WEBGL_lose_context extension". `dispose()` "frees the GPU-related resources allocated by the renderer" but does not lose the context.
  - **Our code:** a new `WebGLRenderer` for each 3D mount, with `renderer.dispose()` only. The context lives until garbage collection, and browsers cap live contexts (about 16), dropping the oldest with "Too many active WebGL contexts".
  - **Risk:** a shopper flipping between products and 3D tabs on a phone can hit the cap; the oldest context, which can be the editor's, then goes black.
  - **Fix:** call `renderer.forceContextLoss()` after `renderer.dispose()`.
- **[low] There is no context-loss handling.** `preview3d.js:2878-3013`.
  - **What r160 does:** `WebGLRenderer` listens for `webglcontextlost`/`restored` (vendored source) and re-uploads geometry and textures.
  - **What is lost:** the PMREM environment's GPU-rendered contents are not regenerated after a restore, so after iOS drops the context when the app is backgrounded, reflections and IBL go dark.
  - **Fix:** listen for `webglcontextrestored` on `renderer.domElement` and rebuild `scene.environment`, or ask `preview.js` to remount.
- **[low] `preserveDrawingBuffer: true` is not needed.** `preview3d.js:2881`. `snapshot()` calls `renderer.render()` and then `toBlob` in the same task (`:3021-3023`), and that reads the buffer before it is presented. The flag costs memory and bandwidth on mobile GPUs. Fix: drop it. Check the e2e screenshot tests (`test/e2e/cap-3d.e2e.js`), which read the page through Playwright, not `toBlob`.
- **[low] The render loop always runs.** `preview3d.js:3010-3014`. rAF renders every frame even when auto-spin is off and nothing has moved. Fix: render on demand (`controls.addEventListener('change', render)` plus damping frames) to save battery on phones.

**Upgrade:** low value. The code uses no APIs deprecated by r160, so moving to the latest release is mostly a vendor swap. Things to note:
- The migration guide says "r162 → r163: `WebGLRenderer` no longer supports WebGL 1". Very old devices would lose 3D, and the `try/catch` at `:2880-2883` already falls back to `null`.
- Addons move with the release, so `OrbitControls.js` and `RoomEnvironment.js` must be re-vendored together.

Worth doing only as routine maintenance after the disposal fixes above.

## 10. qrcode-generator (1.4.4)

**Vendored file:** `public/vendor/qrcode-generator-1.4.4.js` (Kazuhiko Arase, MIT; global `qrcode`, `stringToBytesFuncs['UTF-8']` at `:2252`). It is loaded by `admin.html:612`. The version is in the file name; the file has no version string inside, and its API matches 1.4.x (`createSvgTag(opts)` with `scalable`). Context7 has no index for this library, so the points below were checked against the vendored source.

**Usage:** `public/js/admin-warehouse-qr.js:91-112`.
- `qrModules(text)` and `qrSvg(text)` both call `qrcode(0, 'M')`, then `addData(String(text))`, then `make()`.
- `qrSvg` then uses `createSvgTag({ cellSize: 1, margin: 2, scalable: true })`, with a fixed class/aria string spliced into `<svg `.
- The labels go through `labHtml` (`:193-195`), which escapes every text field with `kit.esc`.
- QR content is built by `qrText` = `'WH1:' + encodeURIComponent(materialId) + ':' + encodeURIComponent(variantId)` (`admin-warehouse-qr.js:26`, mirrored in `src/wh-labels.js:19`).
- It is covered by tests that decode the output (`test/wh-ui-qr.test.js`, `test/e2e/wh-qr.e2e.js`).

**Correct as is (verified in the vendored source):**
- **`typeNumber` 0 picks the size automatically.** `make()`: `if (_typeNumber < 1) { … for (; typeNumber < 40; typeNumber++)` picks the smallest version that fits. The doc comment says "1 to 40", but 0 is the documented auto mode in the source.
- **Error correction 'M'** is a sensible level for printed stock labels, and the test asserts it (`test/wh-ui-qr.test.js:54`).
- **Non-ASCII text.** `addData` defaults to 'Byte' mode through `qrcode.stringToBytes`, and the default is `charCode & 0xff`, so non-ASCII characters would be corrupted. Our content is always ASCII because `encodeURIComponent` is applied to both ids, so the default is correct here, and `stringToBytesFuncs['UTF-8']` is not needed. If raw Arabic text is ever put into a QR, set `qrcode.stringToBytes = qrcode.stringToBytesFuncs['UTF-8']` first.
- **No injection through the SVG.** `createSvgTag` writes only numbers (module coordinates and size) and escapes `alt` and `title` with `escapeXml`; we pass neither. No data from the database enters the SVG; the label text goes through `kit.esc`.
- **Quiet zone.** The SVG has a 2-module margin, and the label adds 8 px of padding around a 64 px code (`admin-warehouse.css:120`). For a typical version 2-3 code (25-29 modules) that is more than the 4-module quiet zone the spec asks for.

**Findings:**
- **[low] `make()` throws a string, not an `Error`.** `admin-warehouse-qr.js:98/110`. The vendored source has `throw 'code length overflow. (' …` and `throw 'mode:' + mode`. `qrSvg` and `qrModules` have no try/catch, so a very long id would throw a bare string while the labels render, which the page's `(e && e.message) || String(e)` handling shows poorly. Ids are short and server-generated, so this is not reachable today. Fix: wrap in `try { … } catch { return ''; }` and return an empty QR.

**Upgrade:** none needed. 1.4.4 is the long-standing current release of this library, and the code uses it correctly.


Docs checked with Context7: MDN (`/mdn/content`), Node.js v22 API (`/websites/nodejs_latest-v22_x_api`), Playwright v1.63.0 (`/microsoft/playwright`, the installed version: `require('playwright/package.json').version` = 1.63.0, installed globally under /opt/node-tools, not in package.json).
Nothing in the repo was changed. The warehouse BarcodeDetector / iPhone camera fallback (issue #202) was skipped as asked.

## 11. Browser features (public/js/*.js, public/*.html)

**Usage summary.**
- **Camera:** the only `getUserMedia` call is the warehouse QR scanner, which belongs to #202 and was skipped. Everywhere else photos come from `<input type="file" accept="image/*" capture="environment">`: books receipts, cheques and boxes, the bill reader and the photo shoot. That needs no permission and no secure context, and falls back to the file picker on desktop. Correct.
- **Print:** 9 `window.print()` calls. They put a class on `<body>`, which `@media print` rules in 8 stylesheets use; the warehouse prints through its own hidden iframe.
- **Intl:** about 90 `Intl.*` / `toLocale*String` calls. They are consistent: `ar-EG` (Arabic-Indic digits, as intended) or `en-GB`/`en-EG`, `timeZone: 'Africa/Cairo'` for instants, `timeZone: 'UTC'` for `YYYY-MM-DD` days pinned at 12:00Z, and `hourCycle: 'h12'`.
- **`<dialog>`:** used in 16 files. `common.js` has one helper, `POD.ask`, and a site-wide MutationObserver so the phone's Back closes any open dialog.
- **Clipboard:** 10 places use `navigator.clipboard.writeText`, all with try/catch and a fallback.
- **Service worker:** `public/sw.js` handles offline navigations only.
- **Storage:** localStorage and sessionStorage are wrapped in try/catch almost everywhere.
- **Fetch:** `POD.api` wraps fetch errors.

**Findings**

- **[medium] The "ask" dialog answers "No" when someone taps inside its own padding.** `public/js/common.js:727`
  - **Docs:** the MDN `<dialog>` page says light dismiss means the dialog "is closed when the user clicks or taps outside it". Native `closedby="any"` handles that; a hand-written backdrop test must check click coordinates, not just `e.target`.
  - **Our code:** `d.addEventListener('click', (e) => { if (e.target === d) end(false); })`. The dialog has `padding: 22px 20px 18px` (`public/css/styles.css:2444`), and a tap on that padding or between the title and the text also has `target === d`. So it resolves `false`, the same as tapping the backdrop.
  - **Risk:** `POD.ask` is the site's only confirm box (cart, account, dashboard deletes, "are you sure" questions). A slightly-off tap near the buttons on a phone silently cancels the action. The dashboard's own `admin-coupons.js:90-93` already does this correctly with `getBoundingClientRect()`.
  - **Fix:** copy the coupons check (only close when `clientX`/`clientY` fall outside the dialog's rect), or put the content in an inner wrapper and give the dialog `padding: 0`.

- **[low] One storage call is not wrapped, so the dashboard script can stop.** `public/js/admin.js:76` (also `:229`, `:231`, `:276`, `:301`)
  - **Docs:** MDN (Window.sessionStorage / localStorage): "`SecurityError` … Thrown if … the request violates a policy decision. For example, the user has configured the browsers to prevent the page from persisting data. Note that if the user blocks cookies, browsers will probably interpret this as an instruction to prevent the page from persisting data."
  - **Our code:** line 75 wraps `sessionStorage.removeItem` in try/catch. Line 76, `let token = sessionStorage.getItem(KEY) || ''`, runs at the top level with no try/catch. The sign-in path (`:276`, inside the login `try`) and `signOut` (`:229`, `:231`) are not wrapped either.
  - **Risk:** for a team member whose browser blocks site data, admin.js throws while loading and the dashboard is blank, or sign-in fails with a raw error toast. Every shop page already guards this (common.js, cart.html, marketing-site.js `read`/`write`).
  - **Fix:** a small `ss.get`/`ss.set` helper with try/catch, as marketing-site.js:134-135 does, and keep the token in memory when storage is blocked.

- **[low] The print class is removed after a fixed 500 ms instead of on `afterprint`.** `public/js/admin.js:1674-1675` and `:1682-1683`, `admin-books-boxes.js:119-120`, `admin-books-receipts.js:91`, `admin-books-cheques.js:160`
  - **Docs:** MDN Window.print(): "This method will block while the print dialog is open." The afterprint event "is fired after the associated document has started printing or the print preview has been closed."
  - **Our code:** `body.classList.add(X); window.print(); setTimeout(() => body.classList.remove(X), 500)`.
  - **Risk:** this is correct where `print()` blocks, which MDN documents and desktop browsers do. Where a browser returns early (some mobile browsers prepare the preview asynchronously), the class can go before the page is captured. The whole page or box statement would then print instead of the packing list, gift card or voucher. Not reproduced here.
  - **Fix:** remove the class (and restore `B.chip`) in a one-time `afterprint` listener, keeping the timeout only as a fallback.

- **[low] Copy fallback says "Copied" even when it failed.** `public/js/admin-staff.js:617-622`, `admin-customers.js:304-309`, `admin.js:4568-4573`, `editor.js:7744-7750`, `editor.js:7826-7832`
  - **Docs:** MDN: `document.execCommand("copy")` is "deprecated and no longer guaranteed to work or be available on any browser". `Clipboard.writeText()` needs transient user activation, which "expires after a timeout".
  - **Our code:** in the catch it calls `input.select(); document.execCommand('copy');`, ignores the boolean result, and always shows the "copied" toast.
  - **Risk:** on plain HTTP (no secure context, so no `navigator.clipboard`) or on a browser that dropped `execCommand`, the person is told the link was copied when it wasn't. `proof-page.js:213-222` and `admin-finance.js:2011-2013` do this right: they show a failure message or a box to copy from.
  - **Fix:** `const ok = document.execCommand('copy');` and show the "select and copy" hint when it returns false.

- **[low] The order key falls back to `Math.random()`.** `public/cart.html:2091`
  - **Docs:** MDN marks `crypto.randomUUID()` as secure context only. Math.random is not cryptographic.
  - **Our code:** it uses `crypto.randomUUID ? crypto.randomUUID() : Date.now()-Math.random()-Math.random()`. That key is a bearer secret: `GET /api/orders/by-key/:key` returns the full order and remembers it in this browser (`src/app.js:4709-4716`).
  - **Risk:** only reached outside HTTPS, so it does not affect the live site.
  - **Fix:** use `crypto.getRandomValues` (available in non-secure contexts) for the fallback, as `editor.js:324` already does.

- **[low] Day keys depend on how `en-CA` happens to format dates.** `admin-roles.js:314`, `admin-house-jobs.js:208`, `admin-warehouse.js:54`, `admin-books.js:57`, `admin.js:3497`, `admin-order-filters.js:93`, `admin-products.js:286`, `admin-stats.js:31`, `admin-accounts.js:35`
  - **Docs:** MDN (toLocaleString): "the output may vary between implementations, even within the same locale … You should not compare the results of `toLocaleString()` to hardcoded constants."
  - **Our code:** `new Intl.DateTimeFormat('en-CA', {…2-digit…}).format(d)` is used as a `YYYY-MM-DD` key and compared with server dates. It prints `2026-12-03` on today's ICU (checked: Node ICU 78.3).
  - **Risk:** if a browser's CLDR data changes the en-CA pattern, day filters break silently.
  - **Fix:** build the key from `formatToParts`, as `designs.js:346` already does, in one shared helper.

- **[low, performance] Lists re-create a formatter for every row.** For example `admin.js:1098` (`when()`), `admin-products.js:184`, `admin-uploads.js:55`, and `common.js:327` (`money()`, called for every price).
  - **Docs:** MDN: "When the method is called many times with the same arguments, it is better to create an `Intl.DateTimeFormat` object and use its `format()` method."
  - **Fix:** cache one formatter per language, as `admin-warehouse.js:54` and `admin-stats.js:31` already do.

**Correct as is**
- **Service worker** (`public/sw.js`, registered in `common.js:918-919`): it registers only when `isSecureContext`. Its scope is `/`, and `/sw.js` is served with `Cache-Control: no-cache` (`src/app.js:12175-12177`), so updates are picked up. It caches only `/offline`, deletes old `ebda3-*` caches on activate, uses `skipWaiting` + `clients.claim` + navigation preload, and handles only GET navigations, with a try/catch fallback to the kept page.
- **Clipboard after an awaited request** (`admin-finance.js:2011`): it can lose the user gesture, but the failure is caught and the text is shown to copy by hand. Correct.
- **Non-modal dialog** (`admin-bill-reader.js:473`, `dlg.show()`): it gets its own `keydown` Escape handler, as it must.
- **`POD.ask`** restores focus to the element that had it (`common.js:708`, `:721`).
- **`POD.api`** (`common.js:789-818`) turns network errors into a translated message, reads JSON errors safely, and keeps ETags. The bill reader's abort handling (`admin-bill-reader.js:630-649`) checks `signal.aborted` before reporting.
- **Storage in shop pages:** common.js, cart.html, editor.js, more-products.js, account.js and marketing-site.js are all wrapped.
- **Warehouse label printing** (`admin-warehouse.js:265-277`) prints a hidden iframe, catches errors, and removes the iframe after 60 s.

## 12. Node.js built-ins (src/)

**Usage summary.**
- **crypto:** `randomBytes` and `randomUUID` for every token and id. There is no `Math.random` anywhere in src.
  - HMAC-signed links and cookies are compared with `timingSafeEqual`.
  - Customer passwords use `scryptSync` (N=16384, r=8, p=1, 64-byte key, 16-byte random salt). Staff passwords use `scryptSync` with the defaults and a 32-byte key.
  - The owner's password comes from the environment and is compared as a sha256 digest with `timingSafeEqual` (`security.js:460`). It is never stored, so sha256 is acceptable there.
- **fs:** 218 `*Sync` calls in app.js and about 180 across the other modules. The store writes atomically (write to a temp file, then rename) under a lock file.
- **Background work:** no `worker_threads`. Background-removal and artwork conversion run in `child_process.fork` children.
- **vm:** two uses, both on the repo's own files.

**Findings**

- **[medium] The store lock wait blocks the whole server, then writes without the lock.** `src/store.js:163-187` (`lock()`) and `:203-224` (`mutate()`)
  - **Docs:** Node v22 fs: "The synchronous APIs block the Node.js event loop and further JavaScript execution until the operation is complete."
  - **Our code:** every change does a JSON.stringify of the whole database plus `writeFileSync` + `renameSync`, under a lock file. While another copy holds the lock, `Atomics.wait(SLEEP, 0, 0, 15)` spins for up to 5 s on the main thread. After that it logs `lock wait timed out; saving anyway` and writes without the lock.
  - **Risk:** with two app copies, or a slow disk, every request on that copy freezes for up to 5 s. After the timeout two copies can write at once and one change can be lost (an order number or a payment). The 10 s stale-lock rule can also remove a live lock during a long write.
  - **Fix:** fail the request (503 "busy, try again") instead of writing without the lock. Longer term, write asynchronously or move to SQLite.

- **[low] The atomic write never calls fsync.** `src/store.js:290-294` (`writeAtomic`), also used for design files (`:241-249`)
  - **Docs:** Node v22 `fs.fsync`: "Requests that all data for the open file descriptor is flushed to the storage device."
  - **Our code:** `writeFileSync(tmp)` then `renameSync(tmp, file)`, with no fsync. If `writeFileSync` throws (for example a full disk), the `.tmp` file is left behind.
  - **Risk:** after a power loss or host crash the renamed file can be empty or cut short on some filesystems. That file is the whole database (db.json).
  - **Fix:** open the temp file, write, `fs.fsyncSync(fd)`, close, rename, and unlink the temp file in a `catch`.

- **[low] Large sync file reads inside request handlers.**
  - `src/app.js:7780`: `/catalog-photos/:pid/:file`, a public route, does `res.send(fs.readFileSync(file))`.
  - `src/app.js:2507`: `fileHash` reads a whole print PNG with `readFileSync` while an order is placed.
  - `src/app.js:11202`: bill photos and PDFs.
  - **Docs:** the same Node fs quote as above.
  - **Risk:** each request stalls the event loop for the length of the read. Print PNGs can be tens of MB.
  - **Fix:** use `res.sendFile(file)` (streamed, as at `src/app.js:3209` and `:3220`) and hash with a stream (as `bgremove.js:47-49` does).

- **[low] `scryptSync` runs on the main thread at every sign-in.** `src/customers.js:40-48`, `src/security.js:499` and `:524`, `src/app.js:7992`
  - **Docs:** Node v22: `crypto.scryptSync` "Provides a synchronous scrypt implementation". The async `crypto.scrypt` runs on the libuv thread pool. The default cost is 16384.
  - **Our code:** customer sign-in, sign-up and reset, staff sign-in, and change-password call `scryptSync` (N=16384, about 16 MB and tens of ms each). Unknown users also get a dummy hash, to keep timing equal.
  - **Risk:** a burst of sign-ins blocks the event loop. The rate limits (`limitCheck`, `SharedLimiter`) reduce this but do not remove it.
  - **Fix:** use `util.promisify(crypto.scrypt)`. Optionally raise N to 2^17 for new hashes, with `maxmem` set and the parameters stored with each hash.

- **[low] A non-ASCII token makes the shared compare throw, giving a 500 instead of a 404.** `src/app.js:1546` (`sameSecret`); also `src/customers.js:58`, `src/marketing-messages.js:281`, `src/backup.js:260`
  - **Docs:** Node v22 `timingSafeEqual`: "`a` and `b` must both be `Buffer`s … and they must have the same byte length. An error is thrown if `a` and `b` have different byte lengths" (`ERR_CRYPTO_TIMING_SAFE_EQUAL_LENGTH`).
  - **Our code:** it compares the JavaScript string lengths (`a.length === b.length`), then `Buffer.from(a)` as UTF-8. Checked: `sameSecret('é'+'a'*21, 'b'*22)` throws.
  - **Where input reaches it unchecked:** `?s=` on the book-pages route (`:3842`); `x-revise-token` (`:1562`, `:3755`, `:4763`); the orders cookie's mark (`:4747`, on every order request for that browser); and the customer session cookie (`customers.js:58`).
  - **Risk:** only the sender is affected. They get a 500 and a logged error instead of "not found" or "signed out".
  - **Fix:** compare `Buffer.byteLength` values, or compare sha256 digests of both sides. `dispatch.js:46-49` is safe because its regex allows ASCII only.

- **[low] The order key is looked up with plain `===`.** `src/app.js:4708`
  - **Docs:** Node v22: `timingSafeEqual` "is suitable for comparing HMAC digests or secret values like authentication cookies or capability urls".
  - **Our code:** `store.listOrders().find((o) => o.orderKey === key)`. The key is a 16–64 character bearer secret that opens the order (see the cart.html finding in part 11).
  - **Risk:** remote timing attacks on this are not practical. It is the only secret lookup in the codebase not done in constant time.
  - **Fix:** store `sha256(orderKey)` and look orders up by that hash.

**Correct as is**
- **Tokens and keys:** all come from `randomBytes` or `randomUUID`, with no Math.random in src.
- **HMAC links:** dispatch, backup, statement, team-view, customer session and reset, and marketing are compared with length check + `timingSafeEqual`.
- **Staff sign-in:** always hashes, even for an unknown user, so timing does not reveal accounts (`security.js:524`).
- **Owner password:** a sha256 digest compared with `timingSafeEqual`, held in memory only.
- **Session secret file:** written to a temp file, then `linkSync` into place with mode 0600 (`security.js:396-412`).
- **Path traversal:** every route that builds a path from the request checks it first, by regex or by looking the id up in the store. That covers the `/files/designs/:id/...` routes (`UUID_RE` plus `sides.some`), `/catalog-photos` (`:7776-7777`), catalog photo delete (`PHOTO_ID_RE`, `:7760`), bill photos (`READ_ID` plus the `page-\d` regex, `:11197-11199`), and the book companion (`books.companionPath`).
- **Child processes** (`src/bgremove.js:116-132`, `src/artwork.js:102-138`), in place of worker_threads:
  - Each has a timeout that does `SIGKILL`.
  - `error` and `exit` are both handled, with a `done` guard.
  - stderr is kept, last 2 KB.
  - Each runs one job at a time from a capped queue.
  - artwork also passes `--max-old-space-size=192` and watches RSS.
- **vm** (`src/app.js:9621`, `src/thumbs.js:20`): it runs only the repo's own `public/js/admin-order-filters.js` and `photo-mockups.js`, never user input. Node v22 says: "**The `node:vm` module is not a security mechanism. Do not use it to run untrusted code.**" These uses are fine as long as those two files never take code or data from users. Worth a comment in each file saying so.

## 13. Playwright tests (test/e2e/, Playwright 1.63.0)

**Usage summary.** There are 225 e2e files, run with `node:test` + `assert` and the `playwright` library, not `@playwright/test`. So there is no `expect` and no web-first assertions. Counts across the files:

| Pattern | Count | Files |
|---|---|---|
| `waitForTimeout` | 299 | 128 |
| `waitForSelector` | 1 773 | 199 |
| `waitForFunction` (good signals) | 801 | 185 |
| `page.click` | 1 853 | – |
| `page.fill` | 789 | – |
| `page.$` | 68 | – |
| `$eval` | 143 | – |
| `$$eval` | 288 | – |
| `page.type` / `locator.type` | 2 | – |
| `isVisible()` / `isHidden()` | 66 | – |
| `textContent()` | 320 | – |
| `count()` | 539 | – |

No missing `await` was found: every bare `page.click`/`waitForResponse` line sits inside `Promise.all([...])`.

**Findings**

- **[medium] 299 fixed sleeps, 37 of them 1.2–2.5 s.**
  - **Docs:** Playwright v1.63 `waitForTimeout` is marked "Discouraged: Never wait for timeout in production. Tests that wait for time are inherently flaky. Use Locator actions and web assertions that wait automatically. Use signals such as network events, selectors becoming visible, and others instead."
  - **Our code:**
    - `lantern-customer-pages.e2e.js:170` waits 2500 ms for "the draft is kept a moment after a change".
    - `untouched-ready-138.e2e.js:26` waits 2500 ms because "the automatic save runs 0.6 s after a change".
    - `marketing-carts.e2e.js:110` and `:112`, `ramadan-lanterns.e2e.js:188`, `:193`, `:277`, `:282`, and `nameplate-fit.e2e.js:33` and `:39` wait 2500 ms each.
    - 27 places sleep and then assert right away, for example `acct-books.e2e.js:194-195`, `cart-quantity.e2e.js:123-124`, `editor-stage2.e2e.js:104-105` and `check-ask-sheet.e2e.js:67-68`.
  - **Risk:**
    - Under load (the full suite, CI, a slow machine) a positive wait ("saved", "shown") can end too early and the test fails.
    - The sleeps also add about 2–3 minutes of pure waiting to every run.
    - Negative checks ("nothing was saved", `untouched-ready-138`, `account-offer.e2e.js:39`) truly need some quiet time. A short sleep is acceptable there, but should come after a positive signal that the page settled.
  - **Fix:** replace positive waits with signals: `page.waitForResponse(r => r.url().includes('/drafts'))`, `locator.waitFor({ state: 'visible' | 'hidden' })`, or `page.waitForFunction(...)`, which the suite already uses 801 times. Do it one file at a time, starting with the 2–2.5 s ones.

- **[medium] Visibility is asserted the instant after a click.** For example `acct-qa-2dec.e2e.js:150-154`, `:168-176`; `acct-books.e2e.js:84`, `:136`; and about 57 more `assert.*(await …isVisible()/isHidden())` lines.
  - **Docs:** Playwright v1.63 `Locator.isVisible`: "Does not wait for the element to become visible and returns immediately." Best practices: "When using assertions such as `isVisible()` the test won't wait a single second".
  - **Our code:** `await page.click('#bk-root [data-bk-info]'); assert.ok(await page.locator('#bk-root .bk-lead').isVisible());`. That passes only if the click handler and re-render finish before the next protocol round-trip.
  - **Risk:** a classic intermittent failure when the browser is busy.
  - **Fix:** either `await locator.waitFor({ state: 'visible' })` before asserting, or web-first assertions through `const { expect } = require('playwright/test')`. That module resolves in this environment (`typeof expect === 'function'`), but run one file to confirm it works outside the Playwright runner before converting more. Then `await expect(loc).toBeVisible()` / `toHaveText()` / `toHaveCount()`.

- **[low] Discouraged or deprecated APIs are used throughout.**
  - **Docs:** Playwright v1.63:
    - `page.$` is "Discouraged, use Locators instead".
    - "The use of ElementHandle is discouraged, use Locator objects and web-first assertions instead."
    - `waitForSelector` is "discouraged: Use web assertions that assert visibility or a locator-based `Locator.waitFor` instead".
    - `page.type(selector, …)` maps to `locator(selector).fill(...)`. `type` is deprecated in favour of `fill`, or `pressSequentially` when key-by-key input matters.
  - **Our code:** `page.$` ×68 (for example `cart-quantity.e2e.js:124`, `assert.strictEqual(await page.$('.cart-qty'), null)`), `$eval`/`$$eval` ×431, `waitForSelector` ×1 773, `page.type` at `qa-misc6.e2e.js:63`, and `locator.type` at `qty-box-180.e2e.js:31`.
  - **Risk:** the `page.$` / `$$eval` / `textContent` reads are one-shot snapshots with the same race as above. `type` still works but is deprecated.
  - **Fix:**
    - Change `qa-misc6.e2e.js:63` and `qty-box-180.e2e.js:31` to `pressSequentially` (both test key-by-key input of Arabic digits and the quantity box).
    - Change `page.$(sel) === null` checks to `locator(sel).waitFor({ state: 'detached' })` or `toHaveCount(0)`.
    - Leave the rest of the migration for when a file is being edited anyway; there is no need for a big rewrite.

**Correct as is**
- Every Playwright call is awaited. Event waits are started together with the action in `Promise.all`, for example `admin-photo-product.e2e.js:114-115` and `finance.e2e.js:201-203`.
- The suite leans on `waitForFunction` with app-state signals (`window.__editor…`) and explicit timeouts. That is the recommended signal-based waiting.
- Each test uses its own context (`helpers.js` `newContext`), so storage does not leak between tests.
- Every file's `chromium.launch` has a matching `browser.close` (268 each).

## 14. @iconify-json/* packages

**Usage summary.** `src/assets.js:17-23` lists all five sets, and `load()` reads each with a template string: `require(`@iconify-json/${set.prefix}/icons.json`)` at `src/assets.js:46`. A grep for the package names therefore finds only the comment, but every set is loaded.

The sets feed:
- the editor's icon and sticker library: `GET /api/assets` search, `/api/assets/credits`, and the single-icon route (`src/app.js:2801-2807`);
- the library packs, which refer to icons by id.

Loaded today (`assets.load()`), with the ids the packs use (counted in `src/library-packs`, `library-dsl.js`, `library.js` and `licensed.js`):

| Package | Icons loaded | Ids used by packs | Size on disk |
|---|---|---|---|
| fluent-emoji-flat | 3 139 | 168 | 8.8 MB |
| tabler | 6 545 | 45 | 2.2 MB |
| ph | 3 024 | 49 | 4.4 MB |
| lucide | 2 098 | 1 | 0.7 MB |
| mdi | 7 447 | 5 | 3.4 MB |

Tests `test/library-packs.test.js`, `library-cnc-twolayer.test.js` and `qa-tester2-2606.test.js` require `src/assets`.

**Findings**

- **[info] None of the five is unused, so nothing is proposed for removal.**
  - Removing any one would take its icons out of the editor's search (up to 7 447 icons for mdi).
  - It would also break the library-pack entries that point at it: 1 lucide and 5 mdi ids.
  - It could break designs customers already saved with those icons.
  - `load()` would only log "icon set … is not installed", so the loss would be silent.
- **[low] The only possible saving.** If the owner wants a smaller install, lucide (0.7 MB, 1 pack reference) is the cheapest to drop. That would mean replacing that one pack icon and accepting that customers lose those 2 098 icons from search. **Owner's decision; not recommended.**
