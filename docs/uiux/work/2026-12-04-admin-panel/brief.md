# Task 2026-12-04-admin-panel: the dashboard, easier, cleaner, more organized

Chief of staff's brief (UI/UX account). Every specialist on this task reads this file first.

## The owner's request

His words, 4 Dec 2026: **"I need you to study the ui/ux of the admin panel very carefully, make it easier, cleaner,
and more organized"**.

History you must know: on 29 Nov he asked the second account's UI/UX chat for a redesign of the admin panel "for all
its users: easier, faster, more professional". It was drawn (24 screens, 207 pictures), he said "Yes for all", and it
went to the main chat as issues #67 (the redesign and its stages) and #68 (differences between built and approved).
Record: `docs/uiux/admin-redesign-2026-11-29/` (README, `PICTURES.md`, `SCREENS-BRIEF.md`) and
`docs/uiux/admin-review-2026-11-28/` (#43). Since then the dashboard has kept growing, built by several chats at once
(main chat, Warehouse, Accounting, Marketing, Print shop, CNC and laser): «المخزن» now has nine parts, «الحسابات»
twelve, there are 24 menu screens and six roles. He is asking again, so the result still does not feel easy, clean
and organized to him. Our job is to find out exactly why, screen by screen and role by role, and to propose the fix
as pictures he can say yes or no to.

## The process comes first

His second message, minutes later: **"Make sure you understand the process well"**. The dashboard exists to run the
business's process, so nobody redesigns a screen before we know exactly how the work flows: who does what, in what
order, on which screen, what they need to see, and what happens when something goes wrong ("what happens when the
amount is less, more, late, missing, cancelled", his rule of 28 Nov). Three process maps are written first
(`study/process-order.md`, `process-stock.md`, `process-money.md`), each checked by a critic, merged into
`study/process.md`, and drawn as a picture he confirms or corrects before the redesign is proposed.

Where the process is written down (the owner's decisions say how it SHOULD run; the code says how it runs TODAY):
`CLAUDE.md`; `docs/no-inhouse/plan.md` (his answers of 3 Dec, what changes by area, the stages) with
`docs/no-inhouse/explain/` and `pictures/`; `docs/accounting/` (`how-it-works.md`, `decisions.md`, `glossary.md`,
`stages.md`); `docs/warehouse/`; `docs/blanks-supplies/`; `docs/marketing/`; `docs/handoff/*.md` (each chat's
brief: `main.md`, `warehouse.md`, `accounting.md`, `marketing.md`, `cnc-laser.md`, `qa-security.md`);
`docs/uiux/payment-step-2026-11-28/`, `docs/uiux/order-gathering-2026-11-28/`; then `src/` (states, steps, rules,
`src/roles.js`) and `public/js/admin*.js` (what each screen lets a role do).

## What we deliver

1. **The study** (this phase): what is there (every screen, part, panel and dialog), who uses it for what, how many
   steps the daily jobs take, what makes it hard, cluttered or disorganized, what works well and must stay. Evidence
   for every claim.
2. **The proposal**: one picture sheet for the owner: numbered yes/no questions, each with a before picture (the
   dashboard today), an after picture (a mock-up), what changes in one line, our recommendation, effort and impact.
   Checked by the QA reviewer before he sees it.
3. After his yes **and** his OK to send: `[DESIGN]` issues for the main chat, with everything he approved, pictures
   included (`docs/uiux/reference/handoff-to-main.md`, `docs/uiux/README.md`).

## The yardsticks (what the three words mean here)

- **Easier**: fewer taps, screens, scrolls and things to remember for each role's daily jobs; the next step is
  obvious; a mistake can be undone; it works with one thumb on a phone.
- **Cleaner**: less on each screen (only what this role needs now); one clear main action per decision; quiet
  secondary information; the same spacing, sizes and colours everywhere; fewer versions of the same part.
- **More organized**: things sit where people look for them; one thing has one name and one place; the menu and the
  screens follow the order of the work (paid → reviewed → sent to a printer or workshop → back and checked →
  gathered → shipped) and the roles.

## Scope

The dashboard only (`/admin`): the 24 menu screens and everything inside them (parts, tabs, panels, sheets, dialogs,
messages), for the six roles (Management, Finance, Operations, Catalogue, storekeeper, Marketing: `src/roles.js`),
on a phone (360 × 780) first and a computer (1366 × 800), in Arabic first (right to left) and English second.
The map of the menu is in `docs/uiux/work/2026-12-04-site-study/ux-admin.md` §1. The code studied is the live
branch at commit `13c7d58` (4 Dec, 09:39 Cairo), merged into `uiux/design-work`. Files written before 12:30 Cairo
(`study/process-order.md`, the first part of `process-stock.md`, `ledger-history.md`, `research.md`) cite lines at
the earlier commit `384824a`: use `git show 384824a:<file>` when a cited line does not match. Since then the main
chat made live #251 (simpler job rows in «الإنتاج»), #254, #256, #257, #258, #259, #260 (this account's requests of
this morning), part of #255, and the Warehouse chat's #261 (no printing in house: the send panel's slip, hand-over
to printers and workshops). They are part of today's dashboard: study them as they are now.

Not in scope: the customer site (except where a dashboard screen links to it), new features, a new visual identity.
**Keep today's look** (colours, fonts, buttons: he prefers it, 28 and 29 Nov). The change is in structure, order,
amount, consistency and words.

## Work economically (added 12:30 Cairo, 4 Dec)

The account has a usage limit, and this morning it stopped every specialist at once. A specialist that reads
everything and takes hundreds of small steps stops everyone's work, so:

- Read only what your task names. In a large file (over about 300 lines) find your part with `grep -n` and read
  that part, not the whole file. Never read `study/ledger-history.md` whole: the short `study/decisions-digest.md`
  replaces it once it exists.
- Do browser work in a few larger scripts that save everything they see (pictures, the texts on the screen, a step
  log) and then read the log, rather than many small runs. Plan the script before you run it.
- Look only at the pictures you need.
- Write your report as you go, section by section. If you are stopped, what you wrote is kept and the next
  specialist continues from it.
- When your task's output is complete, stop: no extra polish, no second pass that was not asked for.

## Rules for everyone on this task

1. `CLAUDE.md` holds the owner's standing decisions; `docs/uiux/README.md` holds his wording rules as the earlier
   UI/UX chat kept them («الإدارة» not «صاحب الموقع»; «العميل» not «الزبون»; «الموقع» not «المتجر»; never «محل»;
   «واتساب»). The ones that bite most on the dashboard: no printing in house (everything is made at a printer or
   workshop and comes back to us to be checked, packed and shipped); «المطبعة / الورشة» («المطابع والورش») for
   makers and «مورد» only for sellers; blanks «خامات سادة», production supplies «مستلزمات إنتاج» and packaging
   «تغليف» never under one word; prepayment only; nothing made without a customer's order; the two protected
   Management accounts show no buttons by design.
2. **Approved is not a fault.** Much of the dashboard was approved by him (#67, #122, #240, #251, the warehouse look
   on 3 Dec, and today's decisions in `docs/uiux/work/2026-12-04-owner-questions/owner-decisions.md`). The ledgers
   (`study/ledger-history.md`, `study/ledger-inflight.md`, once written) list them. Because he now asks for an
   easier, cleaner, more organized dashboard, you MAY propose changing an approved thing when it clearly serves
   that, but you must mark it **"changes what he approved (what, date, source)"** so he decides knowingly. Never
   present it as a mistake. Things already sent to the main chat today are not raised again: #251, #254 and #256 to #260 are live since
   this morning (study them as built), #255 is partly built.
3. Evidence: every claim was seen on the running local copy (screenshot path + screen or selector) or read in the
   code (`file:line`). Nothing from memory, nothing assumed. Say plainly what you did not check.
4. This account designs; it never changes the site. Write only inside `docs/uiux/work/2026-12-04-admin-panel/`, in
   the files your task names. Never edit `src/`, `public/` or `docs/uiux/reference/` (the reference files change
   only through their owner, in a task that says so). Do not commit, push, or post anything on GitHub (reading
   issues with `gh api` is fine: REST only, e.g. `gh api repos/smah1064/test/issues/67`,
   `gh api -X GET search/issues -f q='repo:smah1064/test <terms>'`). Never touch the live site ebda3.me. No paid
   tools (no Creative Claw). No secrets, real customers' data or invitation codes anywhere.
5. Library and browser documentation: use **Context7 through the connector** (owner's instruction, 4 Dec). Load its
   tools with ToolSearch (`select:mcp__Context7__resolve-library-id,mcp__Context7__query-docs`). The lowercase
   `context7` server from `.mcp.json` does not connect in this environment: that is expected, use the connector.
6. Write in short, plain English. Quote interface texts in Arabic as they are, with an English gloss in brackets
   the first time. Times in Cairo.

## Running the dashboard locally

- Test data: a seeded "golden" data folder is built first (`lab/README.md` in this task folder says what it holds
  and gives the local sign-ins for each role in `lab/accounts.md`). **Copy it; never run on it directly:**
  `cp -r <golden> <your data dir>`.
- Start your own copy on your own port (your task gives both):
  `PREVIEW_LOCK=off PORT=<port> DATA_DIR=<your data dir> ADMIN_PASSWORD=pw node server.js` from `/home/user/test`
  (`node_modules` are installed). Stop it when you finish (only your own process).
- Playwright is pre-installed (`require('playwright')`, `chromium.launch()` with no options; never run
  `playwright install`). One browser at a time, closed when done. Up to ten specialists share this 4-core machine:
  give navigation and waits 60 s, and retry once before calling something broken.
- Keep your scripts in the scratchpad (`/tmp/claude-0/s/648517087483/scratchpad/admin/<your id>/`), not in the
  repository, unless your task says a script is a deliverable.

## Pictures

- Evidence screenshots: WebP, `deviceScaleFactor` 1, each under about 150 KB, in `shots/<your id>/`, named
  `<nn>-<screen>-<state>.<m360|d1366>.<ar|en>.webp`. Look at every picture you cite.
- Pictures the owner will see are made later, at scale 2, by the UI designer.
- Names, phones, orders and artwork in the pictures are test data; never use a real person's details.

## Findings (the same shape in every report)

A table with these columns, ids `<CODE>-<nn>` using your area code:

| id | screen / part | kind | what (one line) | evidence | roles | severity | effort | changes what he approved? | proposal |

- **kind**: `remove` (not needed here), `merge` (two things that are one), `move` (wrong place), `rename`,
  `reorder`, `standardize` (same part drawn differently), `disclose` (show less first, the rest on demand),
  `shorten` (fewer steps), `state` (a missing or unclear empty / loading / error / success / no-permission state),
  `wording`, `fault` (broken), `other`.
- **severity**: high (stops or misleads a daily job, or breaks an owner rule), medium (slows or confuses), low.
- **effort** for the main chat: small, medium, large.

## Areas, codes and files

| Code | id | Screens | Test data |
|---|---|---|---|
| SH | `shell` | Sign-in and set-up link; the menu on a computer; the phone's bottom bar and «المزيد»; the header and search; «اليوم» for each of the six roles | final |
| OR | `orders` | «كل الطلبات» and its filters and search; the order panel in every state; «مشاكل العملاء»; «حسابات العملاء» | first |
| PR | `production` | «الإنتاج» (five groups); the job card; send, steps, received, check, problem, gather and ship; «المراجعة» | first |
| HO | `houses` | «عند المطابع والورش» and a job's own panel; «فيلم DTF»; «المطابع والورش» (houses, who makes which product) | first |
| WS | `wh-stock` | «المخزن»: «الرئيسية», «الأصناف» (item card, new item, the three kinds, returned ready-made pieces), places, «ملصقات QR», «التقارير» | final |
| WM | `wh-moves` | «المخزن»: «استلام», «صرف», «الورش» (hand-over to and back from a house), «جرد» (first full count), «قائمة الشراء», the decision on a returned item | final |
| MD | `money-daily` | «الحسابات»: «الأرباح والطلبات», «الأسعار والتكاليف», «المصروفات», «إعدادات التوصيل والدفع»; «الإحصائيات» | final |
| BK | `books` | «الحسابات», the books: «خلاصة الفلوس», «الصناديق الفرعية», «الإيصالات», «الشيكات», «المرتبات», «الشركاء والأصول», «التقارير», «إعداد الدفاتر»; «الخزنة والبنوك» | final |
| PY | `payables` | «الموردين والمطابع والورش»: what we owe, bills, payments, statements, a house's price list and jobs, invoice matching, the bill reader | final |
| CA | `catalogue` | «المنتجات» and the product editor; «تصميمات جاهزة» and uploads; «طلبات الحقوق» | first |
| MK | `marketing` | «التسويق» (every part); «الكوبونات» | final |
| AD | `admin` | «الموافقات» / «طلباتي للموافقة»; «الفريق والصلاحيات»; «سجل النشاط»; «الافتتاح الخاص»; «النسخ الاحتياطي» | first |
| IA | `ia` | The whole menu and naming, across roles | first |
| RO | `roles-ops` | A working day of Operations and Catalogue, job by job | first |
| RM | `roles-mgmt` | A working day of Management, Finance, the storekeeper and Marketing, job by job | final |
| WD | `words` | The dashboard's words: one name for one thing, Arabic and English; the owner's wording rules | first |

"first" = the first golden data (people, printers and workshops, orders at every stage); "final" = the final golden
data (adds the warehouse, the money screens, marketing).

## Files of this task

- `brief.md` (this file), `status.md` (where the task stands)
- `lab/`: the seed scripts, `README.md`, `accounts.md`, the atlas script
- `study/`: `process.md` (and the three maps `process-order.md`, `process-stock.md`, `process-money.md`),
  `ledger-history.md`, `ledger-inflight.md`, `research.md`, `components.md`, `ia.md`, `roles-ops.md`,
  `roles-mgmt.md`, `words.md`, `area-<id>.md`, `atlas.md`, `visual-phone.md`, `visual-desk.md`, `verify/<id>.md`
  (and `verify/<id>.json`), `summary.md`
- `process/`: the picture of the process for the owner to confirm
- `shots/<id>/`, `atlas/` (every screen, both widths, both languages)
- later: `design/`, `ux.md`, `ds.md`, `sheet/`, `qa.md`
