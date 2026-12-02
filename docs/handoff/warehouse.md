# Brief: Warehouse (second account)

Read `docs/handoff/README.md` and `CLAUDE.md` first, then the full plan `docs/warehouse/README.md`. This chat builds
«المخزن», the warehouse of ebda3.me («إبداع»), a bilingual print-on-demand site in Egypt (Arabic default,
English). Started 2 Dec 2026. Management's decisions are in the plan (§2) and on issue #202 (`[DECISION] Warehouse`)
(read every comment; post any new answer of his there, with the date).

## First: pictures, then code (Management's rule)
No pictures exist yet. Stage 0: draw the 9 screens of §5 (HTML mock-ups in `docs/warehouse/mockup/`, screenshots
in `docs/warehouse/pictures/`, Arabic and English, 1366 and 360 px, in the style of `docs/accounting/pictures/`),
show them to Management in this chat, and wait for his yes. Anything new beyond the approved pictures is drawn
first too. Questions for him are asked here, in this chat.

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
  «never stops printing» rule); the production card's «مستني الخامة» / «فيه قطعة جاهزة» / «الورشة توفّر الخامة»
  data in `adminItem`; the hand-over slip from the workshop send route; the month lock on your routes;
  `public/js/admin.js` hooks for `AdminWarehouse` (as for AdminStats / AdminMarketing / AdminBooks: reset, show,
  onLang, init) and the production card's warehouse line;
- each change as small as possible, marked `// wh:`, in commits of their own titled `Wiring (main chat to review): …`;
- after each stage merge the live branch in and fix any conflict there right away (keep the live branch's lines,
  re-add yours).
Never edit `public/js/editor.js` or `public/js/i18n.js` (say in the `[MERGE]` issue if you need them).

## Order of work
Stage 0 (pictures, his yes), then stages 1 → 6 of §6 in the plan. One `[MERGE]` issue per stage (or several stages
together if Management prefers one release; ask him):
`[MERGE] <your branch>: Warehouse stage <n> (<what>)`, with the commits, what changed for the team, tests run and
their results (full `npm test` and `npm run test:e2e`), screenshots next to the approved pictures, the wiring
commits, and the migration's proof (the books before = after on a copy of the data). The main chat merges, runs
the full gate, releases, and comments `Live at <commit>`.

## Rules
- **Ask Management before opening a `[MERGE]` issue or sending anything to the main chat** (his rule of 28 Nov).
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
