# Brief: Code check with Context7 (second account)

Read `docs/handoff/README.md` and `CLAUDE.md` first. This chat checks every place the code of ebda3.me («إبداع») uses an
outside library, service or browser feature against that library's **current documentation, looked up with Context7**,
and fixes what is wrong, risky or out of date. Started 3 Dec 2026 at Management's request (tracking issue #210). The site is **pre-launch**: the goal is a clean, current,
safe codebase before customers arrive.

It checks **how the code uses its libraries**, not the business rules (prices, books, warehouse): those stay as they are.

## Getting the code
The site's code is on the live branch `ccr-ca2b0d23-u6zfx5`, not `main`. Start your assigned branch from it:
`git fetch origin ccr-ca2b0d23-u6zfx5 && git checkout -B <your assigned branch> FETCH_HEAD`, and merge it in again before
each hand-over (`git fetch origin ccr-ca2b0d23-u6zfx5 && git merge FETCH_HEAD`). `npm install`, then `npm test` and
`PREVIEW_LOCK=off npm run test:e2e` (Playwright's Chromium is preinstalled in cloud sessions).

## Context7
Context7 is set up for this repository (`.mcp.json`); allow it if the session asks. For each library: `resolve-library-id`,
then `query-docs` with **the version the site uses** (`package.json`, or the vendored file's version). Never put a Context7
key in the repository. For the Anthropic SDK, also use the `claude-api` skill.

## What to check (in this order: the fastest-changing first)
| # | Library / feature | Version | Where it is used |
|---|---|---|---|
| 1 | `@anthropic-ai/sdk` (Claude) | ^1.12.0 | `src/ai.js`, `src/bill-reader.js`, `src/transfer-reader.js` |
| 2 | `@google/genai` | ^3.6.1 | `src/cartoon.js` |
| 3 | `express` | ^4.21.2 | `src/app.js` and every `src/*-routes.js` (routes, `express.json` limits, static files, headers) |
| 4 | `sharp` | ^0.35.5 | about 20 files in `src/` (`git grep -l "require('sharp')"`) |
| 5 | `pdfkit` | ^0.21.0 | `src/printfiles.js`, `books.js`, `book-cover.js`, `acct-payslip.js` and the other PDF makers |
| 6 | `@okathira/ghostpdl-wasm` | ^1.1.0 | `src/artwork-worker.mjs` |
| 7 | `onnxruntime-node` | ^1.31.1 | `src/bgremove-worker.js` |
| 8 | fabric.js (vendored) | 5.3.0 | `public/js/editor.js`, `fabric-ext.js`, `design-render.js`, `bidi-caret.js`, `more-products.js` |
| 9 | three.js (vendored) | r160 | `public/vendor/three/`, the 3D previews |
| 10 | qrcode-generator (vendored) | 1.4.4 | the warehouse's labels (`public/js/admin-warehouse-qr.js`) |
| 11 | Browser features | — | camera and `BarcodeDetector` (warehouse scan: the Warehouse chat is adding an iPhone fallback, #202, leave it to them), printing, `Intl` dates and numbers, `<dialog>`, clipboard, service worker if any |
| 12 | Node.js built-ins | Node 22 (Hostinger) | `crypto`, `fs`, `worker_threads`, `vm` |
| 13 | Playwright (tests only) | the preinstalled one | `test/e2e/` (waits, locators: flaky tests under load) |
| 14 | `@iconify-json/*` | as in package.json | check whether each is still used; unused ones can go |

## How to work
1. **Report first.** For each library in order, write what Context7's documentation says against what the code does:
   `docs/code-check/report.md`, one section per library, each finding with `file:line`, what the docs say (quoted, with
   the version), the risk (high / medium / low), and the proposed fix. Also note: deprecated calls, wrong options, missing
   error handling or timeouts, security points (headers, limits, unsafe input), and whether upgrading the library is
   worth it (with what would change).
2. **Show Management the report** in this chat (short, in plain words, the high ones first) and wait for his OK on what to
   fix. **Upgrading a library to a new version, or adding or removing a package, needs his OK each time.** Fixing how the
   code uses the version it already has does not, once he has OK'd the report.
3. **Fix in batches of one or a few libraries** (the AI SDKs first), each with tests: a test that fails before the fix and
   passes after, wherever the fix changes behaviour. Run the full `npm test` and `npm run test:e2e` before each hand-over.
4. **Hand-over per batch** (smaller is safer here, unlike the warehouse): ask Management, then open
   `[MERGE] <your branch>: Code check batch <n> (<libraries>)` with the findings fixed, the tests, the results, and the
   files touched. The main chat reviews, merges, runs the full gate, releases and comments `Live at <commit>`.
5. Keep `docs/code-check/report.md` up to date: each finding marked fixed (with its commit), left (why), or for later.

## Files
- Yours: `docs/code-check/*`, new tests `test/c7-*.test.js`, `test/e2e/c7-*.e2e.js`.
- Fixes go where the code is. **In the shared big files** (`src/app.js`, `public/js/admin.js`, `public/js/editor.js`,
  `public/js/i18n.js`): keep each change as small as possible, mark it `// c7:`, and put those changes in commits of their
  own titled `Shared file (main chat to review): …`. Merge the live branch in often: other chats change these files too.
- Don't touch the warehouse's iPhone QR work (the Warehouse chat) or features under construction in other chats.

## Questions along the way
As the Warehouse chat does: check `CLAUDE.md`, issue #210 and its comments first; then open one issue per question,
`[Q] Code check: <question>`, with the choices and your recommendation; the main chat asks Management and answers there.
Carry on with what the question doesn't block.

## Rules
- **Ask Management before opening a `[MERGE]` issue or sending anything else to the main chat** (his rule of 28 Nov).
  `[Q]` issues are the exception (as for the Warehouse chat).
- **Paid credits:** none needed (Context7 is free). Never call the AI services for real in tests (they cost money): the
  tests already stub them; keep it so. Ask Management first if anything would spend credits.
- **No secrets** in code, issues or chat (API keys stay in Hostinger's environment variables).
- **Never push to `ccr-ca2b0d23-u6zfx5`, never deploy, never change Hostinger.**
- Wording rules for any text a person sees: friendly Egyptian Arabic and plain English, every text in both; «الموردين»
  only for sellers of blank products and materials, «المطابع والورش» for printers and workshops; layouts at 360 px,
  mirrored in RTL, no sideways scroll; buttons at least 44 px.
- Prepayment only; protected Management accounts (`src/owners.js`) untouched.
