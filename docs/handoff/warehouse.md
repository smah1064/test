# Brief: Warehouse (second account)

Read `docs/handoff/README.md` and `CLAUDE.md` first, then the full plan `docs/warehouse/README.md`. This chat builds
«المخزن», the warehouse of ebda3.me («إبداع»), a bilingual print-on-demand site in Egypt (Arabic default,
English). Started 2 Dec 2026. Management's decisions are in the plan (§2) and on issue #202 (`[DECISION] Warehouse`)
(read every comment; post any new answer of his there, with the date).

## Blanks vs production supplies (the owner's rule of 3 Dec 2026, #202; W-95)
Every stock item is one of three kinds, saved, never guessed: «خامة سادة» / blank (the piece a product is made on),
«مستلزمات إنتاج» / production supplies (thread, paper rolls, film, ink…: used up making it) and «تغليف» / packaging.
Never a plain «خامة / خامات» / "materials" for more than one kind; no stock jobs; a ready-made piece only as a customer's
return Management kept («منتج جاهز (مرتجع)»: a printed piece back waits for his decision, kept at its full cost or waste);
no printing room (no printing in house). A recipe takes blanks only; production supplies go to a printer or workshop
by name («صرف مستلزمات إنتاج», spent that day on its work, 5110) and what it gives back comes into stock; packaging
«صرف تغليف» is ours (5150); a hand-over slip is for the blanks going with a job. The one table of kinds, words and
accounts: `src/material-kinds.js`. How it is built: `docs/warehouse/how-it-works.md` §11; the decision: W-95.

## First: pictures, then code (Management's rule)
No pictures exist yet. Stage 0: draw the 9 screens of §5 (HTML mock-ups in `docs/warehouse/mockup/`, screenshots
in `docs/warehouse/pictures/`, Arabic and English, 1366 and 360 px, in the style of `docs/accounting/pictures/`),
show them to Management in this chat, and wait for his yes. Anything new beyond the approved pictures is drawn
first too.

## Questions along the way (Management, 2 Dec 2026)
Questions go **to the main chat, which asks Management** and posts his answer back. His standing OK for this (2 Dec
2026): a question needs no OK from him first.
- Before asking, check the plan, issue #202 and its comments: he may have answered already.
- Open one issue per question: `[Q] Warehouse: <short question>`. Body: what you need decided, why, the choices
  with your recommendation first, and what you will do meanwhile. Ask several small questions in one issue when
  they belong together.
- Carry on with the parts the question does not block. The main chat answers on the issue (his words and the date),
  copies the decision to #202, and closes it. Read your `[Q]` issues' comments at the start of each work session.
- A question he answers you directly in this chat is posted on #202 by you, with the date.

## Getting the code
The site's code is on the live branch `ccr-ca2b0d23-u6zfx5`, not `main`. Start your assigned branch from it:
`git fetch origin ccr-ca2b0d23-u6zfx5 && git checkout -B <your assigned branch> FETCH_HEAD`, and before each
`[MERGE]` merge it in again (`git fetch origin ccr-ca2b0d23-u6zfx5 && git merge FETCH_HEAD`). `npm install`, then
`npm test` and `PREVIEW_LOCK=off npm run test:e2e` (Playwright's Chromium is preinstalled in cloud sessions).

## Read before writing code
- `src/stock.js` (all of it): lots, moves, owed pieces, counts, recipes, `useForItem`, `itemBack`.
- `src/finance.js`: bills and their lines (`materialId`, `asset`), parties (suppliers 2100, printers & workshops
  2150), `dayOf` (Cairo day).
- `src/ledger.js` and `docs/accounting/README.md`, `decisions.md` (D-50, D-55, D-57): how stock becomes entries
  (1300, 1320, 5100, 5400, 5500), the month lock, the opening, the books' checks; `src/acct-reset.js`.
- `src/sku.js` (product codes), `src/products.js` (colours, sizes).
- `src/roles.js` (`PERMS`, `ROLE_PERMS`, `ROUTES`, approvals), `public/js/admin-roles.js` (`TAB_PERM`, the team
  screen).
- `src/app.js` (read only unless stated below): the materials and stock routes ~11384–11480, `useForItem` ~10016,
  the workshop jobs ~6430–6710 and the send panel, `APPROVAL_CHECKS` ~8515 and `holdForApproval` ~8766.
- `public/js/admin-finance.js` `#tab-materials` (the screen that moves to you), `admin-stats.js` (the pattern for
  a tab module), `src/marketing-routes.js` (the pattern for `mount(app, deps)`).

## Your files
New, yours:
- `src/warehouse.js` (pure: variants, notes, reserved / available, «to buy», spot-check picks, bill matching),
  more `src/wh-*.js` as needed, and `src/warehouse-routes.js` (`mount(app, deps)` with every new route and
  `approvalChecks(deps)`).
- `public/js/admin-warehouse.js` (`window.AdminWarehouse` with init / show / onLang / reset), split into
  `admin-warehouse-*.js` if it grows; `public/js/i18n-admin-warehouse.js`; `public/css/admin-warehouse.css`.
- Tests `test/wh-*.test.js`, `test/e2e/wh-*.e2e.js`; docs `docs/warehouse/*`.

You may edit with care (small, clearly marked changes, each with a test): `src/stock.js` (variants and places,
keeping every existing behaviour and test), `src/finance.js` (a bill line's match to a receipt note), `src/ledger.js`
(the new entries of §3.8, coordinated with the accounting rules), `src/roles.js` (the role, permissions, editable
ticks, your routes), `public/js/admin-roles.js` (`TAB_PERM`, the ticks screen), `public/js/admin-finance.js` (taking
`#tab-materials` out and pointing to «المخزن»; the bill match flag), `public/admin.html` (the menu item, the
tab section, your script and style tags), `src/backup.js` (photos of notes, if stored as files).

**The shared big files (`src/app.js`, `public/js/admin.js`).** As for the accounting chat, you may make the wiring
yourself on your branch only, so you can test the whole thing working:
- only the wiring listed here: require and mount `warehouse-routes`; your `approvalChecks` added to
  `APPROVAL_CHECKS`; at item done, call your issue check instead of `stock.useForItem` directly (keeping the
  «never stops printing» rule); the production card's «مستني الخامة السادة» / «فيه قطعة جاهزة» / «الورشة توفّر الخامة السادة»
  data in `adminItem`; the hand-over slip from the workshop send route; the month lock on your routes;
  `public/js/admin.js` hooks for `AdminWarehouse` (as for AdminStats / AdminMarketing / AdminBooks: reset, show,
  onLang, init) and the production card's warehouse line;
- each change as small as possible, marked `// wh:`, in commits of their own titled `Wiring (main chat to review): …`;
- after each stage merge the live branch in and fix any conflict there right away (keep the live branch's lines,
  re-add yours).
Never edit `public/js/editor.js` or `public/js/i18n.js` (say in the `[MERGE]` issue if you need them).

## Order of work: all stages on your branch, one hand-over at the end (Management, 2 Dec 2026)
Stage 0 (pictures, his yes), then stages 1 → 6 of §6 in the plan, one after the other, all on your branch.
**Nothing is handed to the main chat until every stage is finished, documented and tested together.** No `[MERGE]`
issue per stage: one at the end.

**Document everything, as the accounting chat did** (`docs/accounting/` is the model), kept up to date at every
stage, not at the end:
- `docs/warehouse/README.md`: the plan, updated to what was built (data, routes, screens, entries in the books).
- `docs/warehouse/decisions.md`: every decision numbered (W-1, W-2…): the question, the choices, Management's
  choice with his words and the date, and the test that proves it.
- `docs/warehouse/how-it-works.md`: for the team, in plain words: receiving, issuing, workshops, counts, returns,
  the «to buy» list, labels, who may do what; with screenshots.
- `docs/warehouse/glossary.md`: every warehouse word in Arabic and English.
- `docs/warehouse/stages.md`: what each stage did, its commits, its tests, what is left.
- `docs/warehouse/screens/`: screenshots of the finished screens (Arabic and English, 1366 and 360 px), next to
  the approved pictures.

**Test everything well:**
- Unit tests (`test/wh-*.test.js`) for every rule: variants, the three supply modes, receipt notes and bill
  matching (short, over, before the bill), reserved and available, issue and «اتصرف بدون إذن», bulk issue,
  workshop hand-over and return with each gap decision, customer returns, waste, blind counts and spot picks,
  approvals, the ticks (each permission on and off), the month lock, the books' entries and their checks
  (stock account = stock value), the start-again reset, the migration (the books before = after on a copy of
  the data), and that zero stock never blocks.
- Browser tests (`test/e2e/wh-*.e2e.js`) for every screen and flow, as the storekeeper, Operations, Finance and
  Management: Arabic and English, 1366 and 360 px, RTL, no sideways scroll, buttons at least 44 px, the QR
  scan (with a test image).
- The full `npm test` and `PREVIEW_LOCK=off npm run test:e2e` on your branch, all passing, before the hand-over.
- Run a QA pass yourself at the end, as a tester would: try every screen on a phone size with wrong inputs, and
  fix what you find.

**The hand-over:** ask Management in this chat first; with his OK open one issue
`[MERGE] <your branch>: Warehouse «المخزن» (stages 1–6)`, with: the commits, what changed for the team, the full
test results (counts), screenshots next to the approved pictures, the wiring commits to review, the migration's
proof, the docs list, and anything still open. The main chat reviews, merges, runs the full gate, releases, and
comments `Live at <commit>`.

## Rules
- **Ask Management before opening the `[MERGE]` issue or sending anything else to the main chat** (his rule of 28
  Nov). Questions (`[Q]` issues, above) are the exception he gave on 2 Dec.
- **One answer per decision:** check issue #202 (`[DECISION] Warehouse`) and the plan before asking him anything.
- **Never stop printing:** zero stock warns, never blocks (his decision, 29 Nov and 2 Dec).
- **Existing data is kept:** today's materials, lots, moves, counts and the books' numbers must not change when
  stage 1 goes live; the first full count then sets the real numbers.
- **Prepayment only:** reserve for paid orders; never build on cash on delivery.
- **Paid credits:** none needed; ask Management first if that changes.
- **Wording:** friendly Egyptian Arabic and plain English, every text in both. «الموردين» / "suppliers" only for
  sellers of blank products and materials; «المطابع والورش» / "printers & workshops" for everyone who makes the
  work. «الإدارة» / "Management". Layouts work at 360 px, mirrored in RTL, no sideways scroll; buttons at least 44 px.
- Protected Management accounts (src/owners.js) stay untouched; never push to `ccr-ca2b0d23-u6zfx5`, never deploy,
  never change Hostinger; no secrets in code, issues or chat.
