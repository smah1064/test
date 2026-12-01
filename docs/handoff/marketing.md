# Brief: Marketing (second account)

Read `docs/handoff/README.md` and `CLAUDE.md` first, then the full plan `docs/marketing/README.md` and its
pictures `docs/marketing/pictures/`. This chat builds the «التسويق» Marketing tab of ebda3.me («إبداع»), a
bilingual print-on-demand site in Egypt (Arabic default, English). Started 1 Dec 2026. The plan, the decisions
and the pictures were approved by Management on 1 Dec (issue #139): build what they show; anything new beyond
them is drawn first and shown to Management before code.

## Getting the code
The site's code is on the live branch `ccr-ca2b0d23-u6zfx5`, not `main`. Start your assigned branch from it:
`git fetch origin ccr-ca2b0d23-u6zfx5 && git checkout -B <your assigned branch> FETCH_HEAD`, and before each
`[MERGE]` merge it in again (`git fetch origin ccr-ca2b0d23-u6zfx5 && git merge FETCH_HEAD`) so the main chat
gets no conflicts. `npm install`, then `npm test` and `PREVIEW_LOCK=off npm run test:e2e` (Playwright's Chromium
is preinstalled in cloud sessions).

## Your files
New, yours: `src/marketing.js` (pure sums: channels, funnel, CAC, return, LTV), `src/marketing-routes.js`
(`mount(app, deps)`, like `src/words-routes.js`), `src/analytics-store.js` (day files), `src/channels.js` (the
channel rules), `public/js/marketing-site.js` (beacon, `pod-src`, consent message, GA4 loader, WhatsApp button),
`public/js/i18n-marketing.js` (the site's new words), `public/css/marketing-site.css`, `public/js/admin-marketing.js`
(`window.AdminMarketing` with init / show / onLang / reset, like `admin-stats.js`),
`public/js/i18n-admin-marketing.js`, `public/css/admin-marketing.css`, `public/stop.html` (the stop page), and
tests `test/marketing-*.test.js`, `test/e2e/marketing-*.e2e.js`.

You may edit with care (small, clearly marked changes): `public/*.html` (one script/link tag per site page;
`admin.html`: the menu group, the tab section, your script tags), `public/js/common.js` (a `pod:cartchange`
event, the `pod-staff` flag at admin sign-in), `public/js/admin-roles.js` (TAB_PERM), `src/roles.js` (the
«التسويق» role and your routes), `src/security.js` (the page security policy, only for tools that are on),
`src/customers.js` (the offers consent), `public/js/admin-finance.js` (the expense form's two fields), the
account page's consent switch.

Never edit (say what you need in your `[MERGE]` issue; the main chat wires it): `src/app.js`,
`public/js/admin.js`, `public/js/editor.js`, `public/js/i18n.js`. What the main chat will wire for you:
- `src/app.js`: require and mount your routes; at order creation keep `source` (your `cleanSource()`) and the
  offers consent; at POST /api/designs set `cartKey` (your `visitorKey(req)`); when an order becomes paid
  (`paidNow()`, src/app.js:3850) call your `onPaid(order)`; Finance's expense route keeps `channel` and
  `campaign` for type `marketing`; include `analytics/` in backups.
- `public/js/admin.js`: the tab's hooks (as for AdminStats: init ~4605, show ~3200, onLang ~3237, reset ~238).
- `public/js/i18n.js`: the new privacy text (`pp2.cookies.*`) and the checkout box words, which you write in
  the issue in Arabic and English.
Give exact function names and where each call goes, so wiring is mechanical.

## Order of work
Stages 1 → 6 in `docs/marketing/README.md` (stage 1: counter, sources, path to purchase, overview, menu group,
role, GA4 with the consent message). One `[MERGE]` issue per stage:
`[MERGE] <your branch>: Marketing stage <n> (<what>)`, with the commits, what changed for customers and for the
team, tests run and their results (full `npm test` and `npm run test:e2e` on your branch), screenshots
compared with the approved pictures, and the wiring list above. The main chat merges, runs the full test run,
releases, comments `Live at <commit>` on your issue and on #139.

## Rules
- **Ask Management before opening a `[MERGE]` issue or sending anything to the main chat** (his rule of 28 Nov):
  say in your own chat what you want to send and wait for his OK.
- **One answer per decision:** his answers are on #139 (read its comments first); post any new answer of his
  there, with the date.
- **Prepayment only at launch:** count paid orders; never build on cash on delivery.
- **Privacy:** no IP or User-Agent on disk; nothing from outside (GA4, pixels) loads before «موافق»; messages only
  to customers who ticked the box, every message with a stop; no secrets in code, issues or chat (pixel and
  Conversions API tokens are Hostinger environment variables that Management sets).
- **Paid credits** (Creative Claw, Higgsfield…): none needed; ask Management first if that changes.
- **Wording:** friendly Egyptian Arabic and plain English, every text in both. «الموقع», never «محل» or
  «المتجر»; «العميل», never «الزبون»; «الإدارة» / "Management"; «المطابع والورش» for printers and workshops,
  «الموردين» only for sellers of blank products and materials. Layouts work at 360 px, mirrored in RTL, no
  sideways scroll.
- Protected Management accounts (src/owners.js) stay untouched; never push to `ccr-ca2b0d23-u6zfx5`, never
  deploy, never change Hostinger.
