# Study B: team messaging (issue #384 part B, decision #383 item 9 and 10)

Study only: nothing is drawn or specified. Today's screens were shot on a local copy at 360 px, Arabic:
`img/today-b-*.png`, all together in `today-sheet-b.png`. Code references are to the repository as it is today.

## 1. What was decided

Management, 6 Dec 2026, "yes for all recommended" (#383, `docs/hr/plan.md`):
- **Item 9:** "Team messaging: option B: notes on the work (a thread on each order, job and leave request, @mentions) plus
  one-to-one and team chats in the dashboard; WhatsApp stays for printers, workshops and customers only."
- **Item 10:** "Management can read every chat: yes, and every team member is told so on the chat screen."
- **Plan, "How it is built":** "stored in the shop's data, never deleted by a team member (hidden only); photos and PDFs with
  the warehouse photos' size limit; a red count in the menu and a phone notice when the dashboard is on the home screen; a
  WhatsApp nudge only for Management's approvals." Still to check: "what each phone allows (a home-screen app on iPhone needs
  iOS 16.4 or later)."
- "Option B" is named but "option A" is not written anywhere in the repository; B is the whole of item 9 above.
- Earlier, #386 (answers 77 and 78): reports later become a thread with «الدعم الفني» here, and Management then talks
  in that thread. Its answer bubble B1 was meant to be shared (`2026-12-06-report-button/handoff-main.md:127`).
- Management's 6 Dec 17:31 instruction (`owner-answers.md`): do #384 on the cheaper model.

## 2. How the four things meet today's code

| Part B item | Today | Size |
|---|---|---|
| 1 Notes on the work | A flat note list on orders only; a one-way note on a printer job; nothing on a leave request (no leave yet) | medium |
| 2 Chats | Nothing: no person-to-person message anywhere | large |
| 3 «Management can read» notice | Nothing; no message exists yet | small to draw, but it drives the Management reader (large) |
| 4 Notices | Count badges only; no bell; no push | medium (counts) and large (phone notice) |

### 2.1 Notes on the work
- **Orders have a team-notes list** (screen shot `today-b-order-notes.png`): `POST /api/admin/orders/:orderId/notes`
  (`src/app.js:7749-7756`), right `orders.view` (`src/roles.js:192`), 500 characters, the last 50 kept, each `{ id, text, by,
  at }` where `by` is the person's name as text, not an id. Drawn at the foot of the order panel (`public/js/admin.js:3778-3784`),
  one input and «ضيف ملاحظة»; words `ord.notes`, `ord.notePh`, `ord.noteAdd` (`public/js/i18n.js:1471-1473`). Seen by whoever may
  see orders: Management, Finance and Operations. **Catalogue, Marketing and Warehouse have no `orders.view`**
  (`src/roles.js:66-86`), so a thread on an order never reaches them: an @mention of such a person cannot open the order.
- No @mention, no photo, no reply, no "new" mark, no notice. The list shows the raw login word «owner» for the emergency login
  (visible in the picture): `whoName` fixes that elsewhere (`admin.js:3470`) but not here. Small fault to report.
- **Jobs («عند المطابع والورش») have one-way notes**, not threads: «اكتب ملاحظة» (`public/js/admin-house-jobs.js:921-929`, 981)
  posts `house-note` (`src/app.js:7005-7012`) and the text becomes a line in the job's «اللي حصل» log (`today-b-job-panel.png`;
  `hj.log.note`, line 468). The log keeps the last 80 lines (`app.js:6945`). Operations see it (`houses.view`); the storekeeper does not.
- **Leave requests do not exist yet** (part A builds them). A thread on one needs a rule for who may see it (see 5.4).
- **The only real thread is «مشاكل العملاء»** (`today-b-problem-thread.png`): `.prb-msg` bubbles (`public/css/admin-problems.css:76-80`,
  drawn by `admin-problems.js:217-228`), the customer's at the start, the shop's tinted at the end, then a reply box. Two
  things to keep in mind: the bubble's styles are scoped under `#tab-problems` and `#prb-panel`, so they must be lifted out
  to be shared (the same job as #386's B1); and **that thread is shown to the customer** (`prb.replyHint`: «هيظهر للعميل»).
  A team thread that looks the same but is private needs an unmistakable "only the team sees this" line.
- **Where a thread sits:** the order panel is a full-screen layer on phones (`.na-panel`, `admin-orders.css:9`), long (2 to 3
  screens, `2026-12-04-admin-panel/study/area-orders.md` OR-12); notes are at its very end, last item, below cancel and refund.
  The job panel is the same layer with its action buttons at the foot. A thread is therefore a place to reach from a short
  count line near the top ("٣ ملاحظات، ١ جديدة") that opens the thread, not text added to the end.

### 2.2 Chats
- No message model, no per-person read mark, no unread count, no list of people to pick from outside «الفريق والصلاحيات».
- **People are named** by `shown` (their name; the login word is a fallback) in activity lines, notes and logs
  (`src/app.js:7436`, 7847); the role is a separate tag `sh.role.*` (six roles, `src/roles.js:34`, 87-94). A person can hold
  several roles. The shared emergency login is «الإدارة (دخول الطوارئ)» (`me.emergencyName`), not a person.
- **Photos:** warehouse photos go up to 15 MB, are re-saved as JPEG at 1600 px quality 82, 6 per note
  (`src/warehouse-routes.js:2552-2582`); accounting's receipts allow 5 MB and 5 photos (`src/acct-routes.js:667`). The picker
  is a hidden `input[type=file]` with `capture` on phones (`admin-warehouse-in.js:1132`). **PDF:** only the bill reader
  accepts one (`admin-bill-reader.js:690`, 1014); there is no shrinking for a PDF, so "the warehouse photo limit" does not
  carry over by itself. Open point: the PDF cap (`questions-b.md`, rulings).
- **Storage:** all shop data is one JSON file saved as a whole (`src/store.js:7`, 95, 299); big things already live in
  separate files (approvals, `app.js:9440-9446`; the activity log, 4 MB files, 6 kept, `roles.js:671`). A chat with thousands
  of lines belongs in its own files, with pages ("show older", as `admin-activity.js` does). A build note for the main chat.
- **Refresh:** every list refreshes every 15 seconds while the tab is visible (`admin.js:6055`). A chat that waits up to 15
  seconds feels broken. Recommend a quick refresh (about 4 seconds) only while a chat is open, the 15 seconds elsewhere; no
  new server technology is needed (no websocket library is installed, `package.json`).

### 2.3 The notice that Management can read every chat
Nothing exists. It is a line on the chat screen, not a pop-up: short, plain, always visible when the box is open, in both
languages, never hidden behind "more". Behind it Management needs a reader: a list of every chat with a filter by person
(a new screen, the same shape as «بلاغات الفريق» of #386). Hiding a message (the plan: "hidden only") and Management reading go
together: Management sees hidden text, marked, so "hide" is never a way to keep something from him.

### 2.4 Notices, and the phone notice
- **Today:** a number on a menu entry (`BADGES`, `admin.js:446`; «مشاكل العملاء» draws its own) and toasts. **On a phone the
  bar shows a count only for the five screens on it** (`badgeOf`, `admin.js:462-467`); a count on something inside «المزيد»
  is not shown (the same gap #386 closes with a number on «المزيد»; reuse that fix). No bell.
- **Installable today:** yes, in part. `admin.html:11-16` links the shop's manifest and the iPhone meta tags; the shop's worker
  `/sw.js` is registered from `common.js:931-933`. But: the manifest's `start_url` is `/` (`public/site.webmanifest`), so a
  dashboard added to the home screen **opens the shop**, not `/admin`; there is no install link in the dashboard (`data-install`
  is only in the shop's footer); and the worker only shows the offline page (`sw.js:1-44`).
- **New for a phone notice:** a dashboard manifest (start at `/admin`), a push handler in the worker, a push subscription saved
  per person and per device, server keys, a sender (no push library is in `package.json`), and a "turn on notices" step the
  person taps (a phone only allows the question after a tap). Needs HTTPS (live: yes). iPhone: only a dashboard added to the
  home screen, iOS 16.4 or later, and the person must accept. Android and computers: the browser asks. Never promise a notice
  the phone did not agree to: the screen must show "notices on this phone: on / off / blocked".
- **WhatsApp today:** one CallMeBot line to **Management's own phone** only (`src/notify.js:25-27`, 332-338): new order,
  transfer waiting, rights request, customer problem (`notify.js:470-611`). Customers get e-mail (Brevo) and, from staff,
  a prepared `wa.me` message a person taps (`admin-problems.js:56`, `admin-house-jobs.js:205`, the new-person link
  `admin-staff.js:459`). Printers and workshops get a prepared WhatsApp or e-mail per house (`house.prefer`). Team members get
  no automatic message at all.
- **The surprise:** Management's approvals have **no WhatsApp nudge today**, only a count (`app.js:9419-9451` creates the
  request and sends nothing). So "WhatsApp nudge only for Management's approvals" is a new nudge, not a kept one. And
  CallMeBot reaches only the phone it was set up for, which fits Management's own phone and nobody else's. The leave-decision
  WhatsApp to a person (#383 item 5) is the same limit; part A's question 81 asks it. This study does not ask it again.

## 3. Where chats could live on a phone

The bar has five places for Management, Operations (4 + «المزيد») and Finance, four for Catalogue and Marketing, three for the
storekeeper (`admin.js:443`, `drawBar` 504-531). #293 and #386 settled the top bar (logo, search, one report icon) and the
approved order inside «المزيد». The bars "do not change" (card 26).
1. **Option 1 (recommended): inside «المزيد», first entry «الرسايل», plus the count on the «المزيد» button, plus a card on
   «اليوم» ("رسايل مستنياك"), plus the notes inside each order and job.** Cost: two taps to the chat list; no bar change;
   the same count rule as #386 (one build, two uses). Chats are secondary, the notes are the daily use and sit in the work.
2. **Option 2: a place on the bar.** Free for Catalogue, Marketing and the storekeeper; for the other three it pushes an approved
   screen into «المزيد» (breaks the approved bars). Different bars would put chat in different places per role. Costs approval
   from Management and moves muscle memory.
3. **Option 3: a top-bar icon.** One tap everywhere, but at 360 px the search already loses its words with one icon (#386); a
   second icon leaves about 120 px. Possible only if one icon serves both (reports and chats), which blurs two different things.
On a computer: an entry in the side menu in the work group's neighbour, a two-column screen (list, then the open chat).

## 4. Privacy points (the plan and the law)
- Management reads every chat; told on the chat screen; no read log is asked for (question 94).
- Hide, never delete: the person hides, others see "تم إخفاء رسالة"; Management sees the text, dimmed, with who hid it and when.
  The author keeps seeing their own hidden line, marked. Nobody can erase, and no edit of a sent message in the first version.
- **Who may start what:** not decided (question 92). **Printers and workshops:** never in a chat (no login; WhatsApp stays).
  **Customers:** never in a chat; the customer problem thread is separate and stays customer-visible.
- **Customer data:** the team's chats may point at an order but should carry it as a link «طلب POD-1001» (number only, opening the
  order if the reader may), not copy a phone or address (Law 151 of 2020). One hint line under the box; nothing is blocked.
- **Health and ID papers:** never in chats; a leave-request thread is visible to the person and Management only (see the rulings in `questions-b.md`).
- **A person who left:** the login is off on the leaving day (plan); their messages stay, their name stays with «(سيب الشغل)»,
  their one-to-one chats become read-only, Management still reads them.
- **Retention:** the plan says "never deleted by a team member"; it does not say for how long the system keeps them
  (question 91). #386 answer 77 A gives a precedent: words for good, pictures 90 days after.

## 5. Risks
1. **Read receipts** pressure people and add a save for each read (question 94). 2. **Messages out of hours:** a phone buzzing at
night is a labour matter as well as a design one (question 93). 3. **A chat about a customer with their details** (section 4).
4. **A person who left:** a stale @mention and an unanswered chat; shown as left, not as "away". 5. **Search:** the top search
finds orders only (`admin-search.js`); no message search in the first version, a search inside one open chat is cheap and
enough. 6. **Very long threads:** page of 30, "show older", jump to the first unread; the order's 50-note cap and the job's 80
lines must go (or the thread would lose its start). 7. **15-second refresh vs "live":** 2.2. 8. **A private thread that
looks like the customer's:** the same bubble, so the label and the tint must differ. 9. **@mention of a person who cannot
open the thing** (section 2.1): offer only people who may open it. 10. **Many Management members:** all read all; the two
protected accounts (`CLAUDE.md`, 30 Nov) are ordinary members of chats. 11. **An old phone or a refused permission:** the
count still works; nothing depends on the push.

## 6. Out of scope
Customer, printer or workshop chats; voice, video, calls; reactions, typing marks, "online" dots; editing a sent message;
e-mail digests; chat bots; search across all messages; attendance (phase 2); insurance, tax, reviews (phase 3); the
leave-decision WhatsApp (part A, question 81); the design of the report threads of #386 beyond "the thread has «الدعم الفني»".

## 7. Words to respect
Role names, never people's names, in examples; «المطابع والورش» never «موردين»; «الدعم الفني» for the reports' side as
#386 names it («الفريق التقني» is the button); «الرسايل» / "Messages" for chats, «ملاحظات الفريق» / "Team notes" for notes
(the existing key `ord.notes`); never «شات» in the interface.
