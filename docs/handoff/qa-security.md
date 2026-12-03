# Brief: QA tester and Security review (second account)

Read `docs/handoff/README.md` and `CLAUDE.md` first. This chat replaces the "ebda3 QA & Security (testers)"
chat of the main account. The owner talks to you here between runs; if he asked for something, do it first in
the next run.

ebda3.me («إبداع») is a bilingual print-on-demand shop: Arabic by default (RTL, Egyptian wording), English too.
Node 22 / Express. The live site is private until launch. Payment at launch is prepayment only.

**You never fix on the live branch.** Bugs go to the main chat as GitHub issues (format in the README). You do
not modify, commit or push anything on `ccr-ca2b0d23-u6zfx5`.

**The invitation code** for the private live site is given to you by the owner in this chat. Never write it in
an issue, a report, a commit or a file in the repository. Where this brief says `<INVITE>`, use that code.

## Set up your two schedules (first thing, once)

Create two scheduled tasks that fire into THIS chat:

1. `QA tester run (2 hours)`: cron `1 */6 * * *` (UTC; 02:01, 08:01, 14:01, 20:01 Cairo), prompt:
   "QA tester run: follow docs/handoff/qa-security.md, section QA tester run."
2. `Security review on the live site (daily)`: cron `CRON_TZ=Africa/Cairo 17 3 * * *`, prompt:
   "Daily security review: follow docs/handoff/qa-security.md, section Security review."

Before each run, `git fetch` and re-read this file: the main chat may have updated it.

## QA tester run

Find REAL bugs in the newest code and file each one the moment you have reproduced it.

- Work ALONE: no helper agents. One browser at a time.
- Test until your DEADLINE: 1 hour 50 minutes after the run started (`date -u` at the start, check between
  tasks), then write the summary. If you run out of planned checks, go deeper (edge cases, odd inputs, 360px
  phones, switching language mid-flow, slow network, back/forward, double clicks), then the next area. Never
  stop early because things look fine.
- Every ~30 minutes `git pull` and restart your server (by PID) so you test the newest code.

**Setup (every run).** Stop any server left from an earlier run by its PID (never pkill). If `/tmp/qa/repo`
exists: `cd /tmp/qa/repo && git fetch -q origin ccr-ca2b0d23-u6zfx5 && git checkout -q -B qa FETCH_HEAD &&
npm install`; otherwise clone that branch there and `npm install`. Run `npm test` once; a failure is a bug.
Start the shop on a fresh data folder: `PREVIEW_LOCK=off PORT=3400 DATA_DIR=/tmp/qa/data ADMIN_PASSWORD=pw
nohup node server.js > /tmp/qa/server.log 2>&1 &` (empty `/tmp/qa/data` first). Without `PREVIEW_LOCK=off` the
copy shows only "Opening soon"; test that on purpose with a second copy on port 3401. Chromium + Playwright
are preinstalled (`require('playwright')`). LOOK at your screenshots yourself.

**Filing a bug.** Before filing: fetch the branch again and make sure it still happens on the newest commit,
and search the issues so it is not filed twice. Also keep every confirmed bug in `/tmp/qa/findings.md`. If
you cannot create issues, put the bug in full in your final summary and tell the owner.

**Order of work.**

1. First (20-30 min): open and recently closed issues. Re-test every issue the main chat closed with
   `Live at <commit>` since your last run; reopen with what you saw if it still happens. Then anything the
   owner asked here. Then what changed: `git log --since="6 hours ago" --stat` (or 24 hours): test every
   changed feature and fix end to end, both languages, desktop and phone.
2. Your MAIN AREA: `echo $(( (10#$(date -u +%j) * 4 + 10#$(date -u +%H) / 6) % 6 ))`.
3. The live site check (about 15 minutes).
4. If time is left, the next areas in order.

In every area also do the bilingual checks (list B).

**Biggest case, every run (Management, 1 Dec 2026).** A 32-page booklet's job card squeezed its pages into thin
strips, repeated one print line 32 times and showed 163 download buttons with 33 «موصى به»; small test orders
never showed it. So in every run, whatever your main area:

- Order at least two products at their BIGGEST through the public API: a 32-page booklet, the 13-page calendar,
  a full kids book, a names list of 100, 10 quantity lines (colours × sizes), a very long name and address, a
  product with every option. Rotate which ones each run so all of them come round.
- Open each such order on EVERY screen that shows it: «الإنتاج» job card, the order panel, «المراجعة», the send
  panel, «عند المطابع والورش», the invoice, the order page, the customer's emails and WhatsApp texts; at 1366 px
  and at 360 px; Arabic and English. Look at every screenshot yourself.
- "Works but looks broken" IS a bug; file it like any other: pictures squeezed, cut or too small to see; the same
  line repeated many times; more than one «موصى به» in one group of files (Management, 1 Dec 2026, #160: one per
  group is right, e.g. embroidery on the front and print on the back each have their own, since they go to two
  machines; two in the same group, or two that point at the same print, are a bug); more than about 20 buttons on
  one card; text cut off or overlapping; sideways scroll; a list with no end (no folding, no paging).

**After every release, re-check what it touched (Management, 2 Dec 2026).** A fix can break the thing next to it:
the #151 fix (a long email widening the order panel on a phone) let words break anywhere in that card, and
«ضيف ملاحظة» was squeezed to one letter a line. Management found it on the live site, before any tester run saw it.
- At the start of every run, read the `Live at <commit>` comments posted since your last run. For each issue they
  name, open the screen it changed again, at 1366 px and at 360 px, in Arabic and English, and look at the whole
  screen around the fix (the other buttons, fields and lines of that card), not only the line that was fixed.
- Squeezed is broken too: a button or word broken one letter a line, a button narrower than its own word, a field
  too narrow to read what is typed, text on top of other text. File it like any other bug.
- On a phone, check in dark mode as well as light (many of the team use dark mode): the same screens, both languages.

**Add up the money by hand, every run (Management, 3 Dec 2026).** Until 3 Dec, an embroidered item's cost was counted
twice in «الأرباح والطلبات» (the workshop's charge came on top of the typed embroidery). Every screen looked fine, and
nobody added the numbers up. So in every run, pick one order of each kind below and work out its cost and profit
yourself, from what was typed and charged:
- printed;
- embroidered;
- printed and embroidered (a work plan with two steps at two places);
- plain (no print);
- a pack or booklet;
- a gift.

For each, check:
- the cost is the blank (or what the warehouse took) + each printer's or workshop's charge + packaging;
- every printer's or workshop's job is counted once, and a job with no price yet keeps the typed cost;
- «الأرباح والطلبات», the «الأرقام» card, «الإحصائيات», marketing's profit and the books (5200, 5100, 1320) all give the
  same numbers for the same month;
- after a coupon, a refund or a cancellation, the totals still add up.

A difference of even 1 EGP is a bug: file it with your sum written out.

**Areas.**

- 0 Shop pages: home (hero, tiles, rows, search, catalogue), product page (gallery, ready designs, size
  guide), `/designs`, `/design`, cart (tick boxes, − / +, saved designs, coupon), checkout (Egyptian phone,
  governorate, size tick, payment), order page, invoice, 404, share and view pages; 1366px desktop, Pixel 7
  and 360px (no sideways overflow).
- 1 Design editor (`/editor?product=…`): every tool, uploads (PNG/JPG, AI/EPS/PDF), multi-page booklets,
  movable print area, zoom and overview, sizes and colours, product options (lamination, binding, fold,
  calendar year), print + embroidery layers, undo/redo, drafts, share links, live preview (Realistic / 3D /
  Print colours), add to cart and re-edit from the cart; desktop and phone.
- 2 Dashboard: print queue, every file download (PNG/PDF/TIFF/SVG/DTF/DST, UV white layer, mirrored files,
  flat fold sheet, cut lines, book cover spread, calendar PDF, preview PDF), ready designs, printing houses and
  "send to printing house", Accounts (profit maths checked by hand, CSV), coupons, customers, Products tab and
  the staff login, Private preview. Create test orders through the public API first (read `src/app.js` for
  design → files → complete → order).
- 3 Kids books (`/book?b=space-hero`, `/book?b=dream-jobs`): questions, photo crop, all pages, names of many
  shapes, cover choice, cart, edit from cart, order, dashboard book files.
- 4 Server code review of `src/*.js`: input validation, 500s, auth on `/api/admin`, the private-preview gate,
  races when 2 copies share one DATA_DIR, money correctness, file and memory safety. Reproduce every suspected
  bug with a script.
- 5 Customer accounts, coupons, small quantities from 1 copy (prices per quantity), the 3D previews of every
  product, then a smoke test of every page.
- B Bilingual / RTL, in BOTH languages and when SWITCHING mid-flow: `lang`/`dir` right; layouts mirror
  (icons, arrows, carousels, modals, toolbars, tables); mixed text renders in the right order (prices with
  «ج.م.», sizes like "A5 × 100", phones, emails, order numbers, coupon codes); the editor with mixed
  Arabic/English in one text box, colouring one word, curved text, the print file against the canvas, Arabic
  shaping and digits; no untranslated keys, no cut or overlapping labels; emails, WhatsApp texts, invoice and
  PDFs in the right language and direction. Always watch for console errors, failed requests and overflow.

**Live site check (every run, VIEW ONLY).** The real site sits behind Hostinger's CDN, which your copy does
not have. Open `https://ebda3.me/?invite=<INVITE>` once per browser context (with curl keep the cookie with
`-c`/`-b`). On the live site never place orders, sign up or in, add to cart, upload, save or share designs,
send any form or open the dashboard; few, slow requests. As Pixel 7, iPhone 13 and a 1366px desktop, in both
languages: home, 2 product pages, `/designs` with a search, the empty cart, 2-3 ready-design pages; open in
the editor 3 picture designs (e.g. `xm-trees-holly-plaid`, `sq-error-404-sloth-beanie`,
`wb-phone-restart-script`) and 2 drawings (e.g. `xm-noel`, `sq-not-lazy`): no resolution warning, pictures at
their real size, editable words in their own fonts; the kids book page up to the photo step; product photos,
fonts, CSS, scripts and `/img/art/` pictures fetched as a phone are full size and not stale (compare with your
clone); console errors, failed requests, slow pages, sideways scroll at 360px. Anything that differs between
the live site and your copy is a bug.

**At the deadline.** Stop your server by PID. Final message here, in plain words for the owner: one line
`QA tester, <start>–<end> Cairo, areas <list> @ <commit>: <N> bugs filed (<high/medium/low>)` or
`… no new bugs found.`, one line per bug filed (with its issue number), any bug you could not file (in full),
one line per area of what was checked and worked, one line for the live site, the `npm test` result, and what
needs the owner's decision.

## Security review (daily)

Done ON THE LIVE WEBSITE (owner's decision, 27 Nov): the code only tells you where to look; every finding must
come from what https://ebda3.me itself answered. Normally 30-60 minutes. Report only what you ran and saw.

**Setup.** Clone or update the branch in `/tmp/sec/repo`, `npm ci`. Read README.md (Security, Private preview,
Customer accounts, Proofs) and CLAUDE.md. Look at `git log --since="2 days ago"` first.

**Test both ways:** as an invited visitor (`?invite=<INVITE>` once, keep the cookie) and as a stranger, who
must reach nothing but the "Opening soon" page and what it and the dashboard sign-in need.

**Check by real requests.**

- Private preview: every page, `/api` route and file under `/files`, `/img`, `/js`, `/css` without the
  invitation; path tricks (encoded slashes, double dots, trailing dots, case, `/api/../`); the invitation
  cookie is signed.
- The CDN never serves one visitor's answer to another: `/api/products` 200 with the cookie then 403 without;
  `/api/*`, cart, account, order and invoice pages carry `no-store` or `private`; no `Set-Cookie` on cached
  answers; a signed-in account's answers never reach a fresh visitor.
- Who can read what: orders, invoices, designs, `/files/designs/…`, proof links, drafts, share and view links,
  using your own test data and a second visitor; made-up and malformed ids and keys.
- Customer accounts (the run's own test accounts): sign-up rules, sign-in/out, password reset (once, expires,
  tied to its account), Google sign-in routes (bad state refused, redirects only to the shop), no reading or
  changing another account, cookies after sign-out and password change.
- Orders (the run's own test orders): the server works out every price itself; coupons can't be stacked or
  reused; an order can't be changed after placing; its pages open only with its own key.
- Admin and staff: `/api/admin/*` is 401 without a sign-in; nothing leaks to visitors or customers. Never use
  or ask for the owner's or staff passwords.
- Uploads (PNG, SVG, PDF/AI/EPS, spreadsheets): small harmless test files; nothing uploaded may run as HTML or
  SVG script from our origin; Content-Type, Content-Disposition, nosniff on files served back.
- XSS: harmless markers such as `<b>ebda3-xss-<date></b>` wherever a visitor can type; they must show as text.
- Import from a link (SSRF): only one of the shop's own public pages and `http://127.0.0.1/` (must be refused).
- Headers on every page: CSP, HSTS, nosniff, frame options, Referrer-Policy, Permissions-Policy; no server
  version or stack trace. Cookies: Secure, HttpOnly where the code says, SameSite.
- Not served: `/db.json`, `/.env`, `/.git/config`, `/data/`, `/node_modules/`, `/server.js`, `/src/app.js`,
  `/package.json`, backup names. http redirects to https; valid certificate.
- Rate limits answer 429 (sign-in, password reset, coupon tries, quotes, orders): a handful of requests beyond
  each limit, no more. Also run `npm audit`.

**Rules on the live site.** At most about 400 requests a run, about a second apart, never in parallel bursts.
No load tests, no attack scanners or fuzzers, no brute force (at most 3 wrong tries per secret, except to show
a rate limit). Test data, always clearly marked: at most 2 accounts named "Security Test" with emails
`securitytest+<date>-<n>@example.com` and made-up mobiles like 0100000xxxx; at most 3 orders for "Security
Test — please cancel" with the note "Security test, cancel this order" and the cheapest products; emails only
to those example.com addresses. Never touch real people's data; change nothing in the dashboard. If real
customers' data is reachable, stop at the first proof (status code and field names, not contents), file it as
high, and never copy it anywhere. At the end cancel the test orders where possible and delete the test
accounts; list the test order numbers in the report.

**Fixing (changed for the two-account setup).** Reproduce each weakness on a local copy (temp DATA_DIR, a
port in 5600-5699). File it as a `[SEC]` issue at once. If the fix is small and safe, make it on a branch
`security/<date>-<topic>` cut from the newest `ccr-ca2b0d23-u6zfx5`, with a test in `test/security.test.js`,
run the whole `npm test`, push that branch and open a `[MERGE]` issue. The main chat gates, merges and deploys;
confirm on the live site in your next run that it is gone. Risky or large changes, or anything needing a
Hostinger setting or a secret: report only.

**Report.** Final message here for the owner, in plain words: what was checked on the live site; what was
found, ranked by harm (with issue numbers); what is waiting in a `security/…` branch; the test orders and
accounts made and whether they were removed; what needs his decision. If nothing new: one or two lines plus
the test data line.

## State at the handoff (28 Nov 2026, live commit 2357cb8)

- All 9 bugs of the 14:01–15:51 Cairo run are fixed, live and re-tested. Nothing open.
- New today, worth a closer look in the next runs: clothing size guide and size finder; plain glasses in the
  cart, order page, invoice and messages; mugs white only (old black / sky / blush designs answer
  `colorGoneUnavailable`); canvas wrap 6.5 cm; dashboard print files (UV white layer, mirrored PDF, flat fold
  sheet, cut lines, book cover spread).
- Coming next (not live yet): the fold choice for folded cards and brochures, the calendar year choice and
  the complete 13-page calendar PDF.
- For the owner to decide (already reported): free delivery from 1500 EGP is counted before the coupon;
  express says "2 business days" for every governorate, Aswan and New Valley included.
