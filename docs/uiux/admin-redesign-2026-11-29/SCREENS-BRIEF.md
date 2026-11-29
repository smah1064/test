# Dashboard redesign, part two: the screens

    LAB  = /tmp/claude-0/-home-user-test/d885a991-65b2-53b8-bea7-19eccacda6eb/scratchpad/uxlab
    HOME = LAB/adminnew            (the redesign's folder; your own work goes in HOME/<your module>/)
    REPO = /home/user/test         (the shop's code: READ-ONLY for you. Never edit it, never run git there.)

The shop is ebda3.me «إبداع»: print-on-demand in Egypt, Arabic first (RTL), English second. Its owner asked for the
admin panel to be redesigned for all its users: easier, faster, more professional. Part one (the layout) is done and
**approved by the owner**: a side menu in groups, a bottom bar on phones, a "Today" screen per role, one place for
an order, one search box. You redo one group of screens **inside that layout**, as a mock-up laid over the real
dashboard. Other helpers do other groups at the same time; the lead (who wrote this) checks everything and shows the
owner. He decides from pictures, so the pictures must be finished, honest and free of visible defects.

## Read first (in this order)

1. `HOME/shell.css`: the look and **the shared parts** at the end (toolbar, chips, list rows, tags, notes, empty
   state, fold, form, save bar, toast, dialog). `HOME/shell.js`: the menu, roles, "Today", the order panel.
2. `HOME/lib.js`: how to open the seeded dashboard with the shell on it and take pictures.
3. `LAB/admin-audit/admin.md`: the usability review of today's panel. The findings for your screens are your to-do
   list (ids A1…A22 and the four faults). Some were fixed in the code since; look at the real screen before you
   "fix" something.
4. Your screens in `REPO/public/admin.html`, `REPO/public/js/admin*.js`, the `REPO/public/js/i18n*.js` texts, and
   `REPO/src/roles.js` (who may see and do what).
5. The designs the owner already approved, which you must follow exactly where they touch your screens:
   `REPO/docs/uiux/order-gathering-2026-11-28/` (items kept together, shelves) and
   `REPO/docs/uiux/payment-step-2026-11-28/` (payments in the dashboard, the wallet). Their `README.md` files list
   his decisions; their `draw.js` files hold the approved wording.

## The owner's rules (binding)

- **Keep today's look**: the shell's colours, fonts, radii and buttons. He disliked three bolder redesigns of the
  customer site. No new colours, no new fonts, no decoration. "Professional" here means calm, consistent, aligned.
- Wording: friendly Egyptian Arabic, short. Say «الإدارة» (English "Management"), never «صاحب الموقع» / "the owner".
  «العميل», never «الزبون». «الموقع», never «المتجر» or «محل». «واتساب» (with its logo on buttons), never «واتسابي».
  English stays plain and short. Every new text in both languages.
- Phones: 360 px wide, no sideways scroll, every control 44 px or taller, RTL properly mirrored.
- Prepayment only at launch: build nothing that depends on cash on delivery, and do not show "cash on delivery" in
  anything new.
- Never the browser's own `confirm` / `prompt` boxes in what you show: use the shell's dialog.
- No invented business facts (prices, times, counts that the pages do not hold). Sample values are fine where a
  screen needs data the seed does not have; list them under "pretend".
- Roles: Management (owner), Operations, Finance, Catalogue. A screen shows a role only what `src/roles.js` allows
  (Operations never sees money; only Management changes selling prices, team, settings). If your screen differs by
  role, draw the roles that use it.
- Do not remove a real control, a required step or a safety check. Rearranging, folding rarely used things, renaming
  and restyling are the job.

## What "easier, faster, more professional" means on a screen

- The first screen says what this screen is for and what needs doing now; the list or the one main action is above
  the fold, not under a form that is used once a month (fold those behind a "+ …" button or `details.na-fold`).
- One toolbar per screen: search, filter chips, the one main action. One way to list things (`.na-list` rows; tables
  only for real tables of numbers, and those turn into rows on phones).
- Every action answers (a line or `.na-toast`, with undo where it makes sense). Destructive actions ask in
  `.na-dialog`, naming the thing and the consequence.
- Long pages: show 50 and "show more", or search first. No page of 100,000 px.
- Fewer clicks for the daily jobs; count them before and after for the README.

## How to work

- Your module is `HOME/<module>/`: `mod.css` (added after shell.css), `mod.js` (run in the page after the shell is
  up; it may rebuild parts of your screens' DOM from what the real page drew, and must not throw when a screen is
  not there), `draw.js` (your script), `out/` (pictures), `README.md`.
- Use the shell's shared parts. If you need a part that does not exist, add it in **your** `mod.css` with a `na-`
  name and say so in the README; do not edit `shell.css`, `shell.js` or `lib.js`.
- Drawing: `const { session } = require('../lib'); const s = await session('<name>', outDir);`
  `const v = await s.open('desk'|'m360', 'ar'|'en', { role, start: '<tab id>', css, js })` gives the signed-in
  dashboard with the shell and your module; `shell: false` gives today's dashboard for the "before" pictures.
  `await v.go('<tab id>')`, `await v.shot('name', { tall: true })`, `await v.close()`, `await s.close()`.
  Tab ids: queue, review, orders, customers, film, houses, products, library, accounts, coupons, approvals, staff,
  activity, rights, preview, backup. The seeded copy has 15 orders in every state, one customer account, two
  coupons, two printing houses, three expenses (`LAB/admin-audit/seed.js` shows how it was made; add to a copy
  through the page or the API if you need more, never to `admin-audit/data/seed` itself).
- **One browser at a time on this machine: run every script as `timeout 280 flock -w 240 LAB/browser.lock node …`.**
  Keep each run under about two minutes (a few screens per run) so the others get their turn, and never hold the lock
  while you read or think. No `pkill` / `killall`. Never the live site.
- Look at every picture you make (Read tool) before you call it done. Go at least two rounds: draw, look hard
  (alignment, clipped or overlapping text, orphan words, RTL slips, crowded or empty areas, anything under 44 px on
  the phone), fix, redraw.

## What you hand back

In `HOME/<module>/`:

- `out/`: for each of your screens, **before** (today, `shell: false`) and **after**, at `desk` Arabic and `m360`
  Arabic, plus one `desk` English after-picture per screen group. Name them `<screen>-before.<pf>.<lang>.png` and
  `<screen>-after.<pf>.<lang>.png` (states get a suffix: `-after-open`, `-after-empty`…).
- `README.md`: per screen, what changed and which finding it answers; the daily jobs counted before and after; every
  new or changed wording (Arabic and English); what is **pretend** in the pictures; what the real build needs
  (`admin.html` / CSS only, `admin.js`, server); open questions for the owner (numbered, short); defects you know are
  still in a picture.

Then report back in a few lines: the screens done, the three changes that matter most, the pretend list, the open
questions, and anything you could not do and why. Do not send anything anywhere else: no GitHub, no other chats.
