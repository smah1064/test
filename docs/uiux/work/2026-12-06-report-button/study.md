# Study: «بلّغ الفريق التقني» (issue #386, decision #385)

Task folder: `docs/uiux/work/2026-12-06-report-button/`. Study only; nothing is drawn or specified yet. Today's
frame was shot on a local copy at 360 and 1366 px, Arabic: `img/today-*.png`, all together in `today-sheet.png`.
Management's answer "A" of 6 Dec, 16:43 Cairo time (`owner-answers.md`, question 76) put #386 first, then #384.

## 1. What #385 decided

Management's decision of 6 Dec 2026, "Yes for all 3" (recorded on #385):
1. "A report goes straight to the tech team. Management sees every report in one list but does not pass each one on."
2. "Everyone with a dashboard login can report, daily workers included."
3. The repository is made private (the main chat's job, not a design matter).

How it works, "approved with these answers":
- A button «بلّغ الفريق التقني» on every dashboard screen. Four kinds (something doesn't work / a question / wrong
  text or number / an idea), "is it stopping your work", what happened, an optional screenshot. A number and a
  «بلاغاتي» list with each report's status and "a notice when it changes".
- Sent by itself: screen and open order or job, language, phone or computer, browser, site version, the last ~30
  actions from the activity log (refusals with their reason), the tab's script errors and failed requests. "No
  passwords; nothing the person cannot see (no amounts without the money right)."
- Reports stay on our server; the main chat reads them hourly with a private key, answers in the dashboard, fixes or
  passes them on without personal details; when live the report says «اتصلح» and the person gets a notice. A report
  marked "stopping my work" also sends Management a WhatsApp nudge.
- Later, a thread with «الدعم الفني» in team messaging (#384; `docs/hr/plan.md` item 9). Not now.

#385 does not say: how long a report and its screenshot are kept; whether Management can write on a report;
whether the shared emergency login may report. (Questions 77 and 78 in `questions.md`; the emergency login is item 4 of its chief-of-staff list.)

## 2. The dashboard's frame today (shot: `img/today-phone-360.png`, `today-more-sheet-360.png`, `today-desktop-1366.png`)

- **Top bar, `#na-top`** (`public/admin.html:195-203`, styles `public/css/admin-shell.css:39-50`): sticky, logo (hidden on
  computers), the search box (flex, max 520 px), a spacer, then «English» and «خروج». Buttons are 40 px high on
  computers. On phones (`admin-shell.css:119-121`) the logo shows and **the language and sign-out buttons are hidden**:
  only logo + search remain. At 360 px the search placeholder is already cut («دوّر برقم الطلب، الموبايل، ا…»).
- **Side menu** on computers (≥ 1000 px; `admin.html:106-173`, `admin-shell.css:17-36`): groups, links with 19 px icons,
  count badges (`.na-badge`), the account menu `#me-menu` at the foot (name, role, change password).
- **Bottom bar** on phones: `drawBar()` (`public/js/admin.js:504-531`) draws the role's main screens plus «المزيد», from
  `BAR` (`admin.js:443`): Management and Operations 4 + More (5 columns), Finance 4 + More, Catalogue 3 + More,
  Marketing 3 + More, the storekeeper («warehouse») only 2 + More = 3 columns. Each button is 60 px high, 12 px labels.
  Badges are drawn only on the bar's own screens (`badgeOf`, `admin.js:462-467`): **a count on something inside
  «المزيد» does not show on the bar today.**
- **«المزيد» sheet**: `openSheet()` (`admin.js:533-583`) lists every other screen the person may open by group, then
  the name and role line, change password (system sign-ins), language, sign-out. It closes with ✕, Escape, a tap on the
  scrim, and the phone's Back (`POD.backStep`, `admin.js:578`). Menu order is #293 (approved cards 11 and 26).
- **Notices today:** there is no bell. A "notice" is a count badge on a menu entry (`BADGES`, `admin.js:445`:
  Review, Approvals, Rights, At printers) and cards on «اليوم»; the numbers refresh every 15 s while the tab is
  visible (`admin.js:6055`), and toasts (`POD.toast`, `common.js:740`, 76 px above the bottom bar on phones).
- **Who sees which screens:** six roles only (`public/js/admin-roles.js:16`; `src/roles.js:34`): Management, Finance,
  Operations, Catalogue, Marketing, Warehouse. The tab a role may open is `TAB_PERM` (`admin-roles.js:67-73`).
  Printers and workshops have **no dashboard login**: their screens (`admin-printers.js`, «عند المطابع والورش») are
  Management's and Operations' own views of them. So "everyone with a dashboard login" = these six roles, plus the
  shared emergency owner login (`access.emergency`, a shared password, not a person).
- **Server rule that matters for the build:** a route missing from `ROUTES` is Management-only
  (`src/roles.js:555`), and each listed route needs one permission. The report routes need a right every login holds;
  none exists today. A note for the build, not a design decision.

## 3. Where the button can sit

Needs: on every screen, 44 px tap target, findable by someone under stress, not covering the bottom bar, save bars
(`.na-savebar` sits above it, `admin-shell.css:191`), the toast, or the «المزيد» sheet.

**Computer (≥ 1000 px).** Option 1 (recommended): a labelled button «بلّغ الفريق التقني» with a small icon in the top
bar, before «English». Costs nothing in space (the bar has a spacer, 1366 px shot) and the words are visible.
Option 2: a link in the side menu's foot above the account name. Quiet, but below the fold of the menu on a short
screen, and the menu scrolls.

**Phone (≤ 999 px).**
- **P1 (recommended): an icon button in the top bar, beside the search, plus a full-words entry in «المزيد».** The icon is
  44 × 44 px; the search shrinks by about 52 px (from roughly 220 to 170 px at 360), which cuts more of its placeholder
  (already cut; the short key `sh.searchShort` exists). Always one tap away, never covers content. The «المزيد» entry
  carries the words «بلّغ الفريق التقني» for those who do not recognise the icon, and «بلاغاتي» sits next to it.
- **P2: only in «المزيد».** No crowding at all, but two taps, hidden at the moment something is broken and the person is
  anxious, and the notice count has nowhere to show (§2). Acceptable as the fallback if P1 is refused.
- **P3: a floating round button above the bottom bar.** Always visible, but it covers lists, sits on the save bar and
  the toast (both already stacked above the bar), and fights the library's own bar (`admin-library.css:163,213`). Not
  recommended.

«بلاغاتي» and the notice: the same top-bar button carries a small dot or number when one of my reports changed; on
phones, a count on the «المزيد» button too (needs the bar to count entries inside the sheet: a build change to draw).

## 4. What each of the six things in #386 needs

1. **The button:** the placement above; also reachable by keyboard; hidden on the sign-in and password set-up screens;
   a way to restore where the person was (the open order, a typed form) after the sheet closes.
2. **The form (sheet on phones, dialog on computers):** no part does exactly this. Nearest: the shop's `dialog.help-sheet`
   (dialog on computers, bottom sheet ≤ 640 px: `help.css:77,142`, used by the order page's help form, `docs/uiux/reference/design-system.md` §3.2) and the
   dashboard's `.fin-dlg` native dialog with `.na-form` (540 px, `admin-finance.css:238`). Fields: four kinds as radio rows
   (`.ask-radio`, `admin-shell.css:301-304`, wrapping words), yes/no for "stopping your work" (same radios), a text
   box, the screenshot, the line about what is sent. The Send button must stay in view above the keyboard.
3. **Sent:** the number («بلاغ ١٢»), what happens next, a way to open the report in «بلاغاتي». Toast is too short for
   this; a dialog's second step or a `.na-note.ok` inside the form.
4. **«بلاغاتي»:** a list page: `.na-toolbar` + `.na-chips` + `.na-list` (design-system §3.5, example
   `admin-activity.js:156-220`), status as `.na-tag` (received, being looked at, answered, fixed and live), and a report that
   opens like a problem or approval card with the answers beneath (`admin-problems.js` panel, `admin-approvals.js` card with the decider's note). Empty:
   `.na-empty`. "A notice when it changes": the badge mechanism (`BADGES`), new entry `rp-count`.
5. **Management's list:** the same list with filters status, kind, person (chips plus a person select like the Activity log's
   person pick, `admin-activity.js`), and a report card with the automatic part laid out, the screenshot opening large
   in `.na-zoom`, and the answers. Needs a menu entry (group «التقارير والإعداد» is the nearest) and a count on «اليوم»:
   both change #293's approved order, so the picture shows them.
6. **Every state:** empty, sending (button busy, no double send), failed to send with the text kept and a retry, refused
   (no right, signed out in the middle: `signOut()` clears the page, `admin.js:318-340`, so a typed report needs
   to be kept in the browser until sent), too big a picture, too many pictures (warehouse uses 6: `MAX_PHOTOS`), offline (`offline.html`
   and `sw.js` exist), a server answer in each language.

**What exists to reuse:** confirm dialog `POD.ask` (`common.js:706`), `askForm` (`admin.js:2760`, 1 to 3 fields), toast with
one action, photo adder `label.phot.add` + `input[type=file][accept=image/*][multiple][hidden]` with ✕ remove and a
6-photo limit (`admin-warehouse-in.js:188,337`), progress bar `.up-track` (`admin-uploads.css`), `.na-note.bad` with `role="alert"`
for errors in place, `.na-zoom` for large pictures. **Missing:** a paste-an-image handler (none in the dashboard; the editor has its own),
a skeleton, a bell, a shared "failed to send, try again" row. #386 asks for paste on computers: new.

## 5. Privacy risks of "sent by itself"

What the code does today, which the design must not widen:
- The activity log line (`src/roles.js:671`) holds who, roles, label, summary, method, path, status, **ip**, and a
  `body` of what was typed (`shortBody`, `roles.js:654`): it hides only keys like password, token, secret, hash, key
  (`REDACT`, `roles.js:652`). Free typed values pass: customers' names, phones, addresses in an order edit, a printer's phone
  in a summary (`src/app.js` `workAbout`, `typed()`), amounts. So "last ~30 actions" must use the **label and a cleaned
  summary only**: never `body`, never `ip`, never a typed value; amounts only if the person has `orders.amounts`.
- The page address can hold secrets: `/admin?setup=TOKEN` (`admin.js:6003`, the one-time password link). Send the screen's
  name («كل الطلبات»), not the address; if an address is kept, drop the query and hash.
- Script errors and failed requests: today the beacon sends page, message, file, line and a 600-character stack to the server log
  only, at most 5 per page (`common.js:951-966`; `src/app.js:2929`). Nothing is kept in the tab to attach later: a new buffer is needed. Failed requests: send the method,
  the path with ids cut to a pattern, and the status; never bodies, never the answers, never the sign-in token.
- Customers' personal data: names, phones, addresses, emails of customers and team members' HR data (#384). Not collected.
- Payment details: transfer numbers, InstaPay or Vodafone Cash handles on the payment screens.
- Invitation, set-up and reset links; the Wi-Fi password on the QR tool's order card (hidden until tapped, owner's rule 67 on
  the QR task): the screenshot is the person's own and can show it.
- **The screenshot is the one part the person controls and the design cannot filter.** It can show any customer. Say so
  in the form, let the person remove it before sending, show it large first, and keep it behind sign-in like the problems photos.

What the design must say to the person, in one short block under the text: what is sent (screen, open order number
only, language, device, browser, site version, your last actions' names, errors from this page); that a closed "see
what is sent" fold lists them; what is never sent (passwords, customers' names, phones and addresses, amounts you
cannot see); and that a screenshot shows whatever was on the screen, so check it first.

## 6. Out of scope

- Customers' help forms on the shop, and the editor (they have their own flows).
- Printers and workshops (no login), the threads and chats of #384, the phone's push notices (#384 plan), the WhatsApp
  nudge's own text and the hourly check (main chat), the private repository, the read key.
- Staff-to-staff reports about a person. Anything that changes the money, orders or products.
- Colours, layouts (the UI designer), new components (the design-system specialist), code.
