export const meta = {
  name: 'admin-audit-lean',
  description: 'Admin panel study: audit one or two parts of the dashboard on the seeded local copy (every screen and state, each role, phone first, the daily jobs walked and counted), one specialist per part',
  phases: [
    { title: 'Audit', detail: 'a UX specialist per part: what is on each screen, the jobs counted step by step, what makes it hard, cluttered or out of order, what must stay' },
  ],
}

const T = 'docs/uiux/work/2026-12-04-admin-panel'
const SCRATCH = '/tmp/claude-0/s/648517087483/scratchpad/admin'
const GOLDEN = (args && args.golden) || `${SCRATCH}/golden`
const WANT = (args && args.ids) || []
const MODEL = (args && args.model) || 'opus'

const PARTS = {
  orders: {
    code: 'OR', port: 4411, kind: 'screens', process: 'process-order.md',
    title: 'orders: «كل الطلبات», the order panel in every state, «مشاكل العملاء», «حسابات العملاء»',
    roles: 'Operations, Finance, Management',
    screens: ` - «كل الطلبات» [all orders]: the list, filters and state chips, search, what a row shows, empty and filtered-empty.
 - The order panel in every state the test data holds (waiting for payment with and without a screenshot; paid less; paid more; payment not arrived; in review; in production with pieces at mixed stages (the eight-piece order); gathered; shipped; delivered; cancelled; refunded; a customer's problem; a gift; express; a discount code; a note) and every action in it (confirming a payment, less or more, «ما وصلش», cancel, refund, the address, notes, WhatsApp messages, shipping).
 - «مشاكل العملاء» [customer problems] and «حسابات العملاء» [customer accounts].`,
    look: ` - The order panel is the most used part of the dashboard: its length on a phone in each state, the order of its sections against what each role needs in that state, how many actions show at once, what shows that is not needed.
 - Confirming a prepayment counted five ways (full, less, more, not arrived, no screenshot).
 - From a customer's WhatsApp message with an order code to the open order: how many taps?
 - "The orders that need me" against "all orders"; overlap between «كل الطلبات», «الإنتاج» and «اليوم».
 - The piece rows inside the order panel are already specified and approved (docs/uiux/work/2026-12-04-order-panel-pieces/ux.md): build on it, do not raise it again.`,
  },
  production: {
    code: 'PR', port: 4412, kind: 'screens', process: 'process-order.md',
    title: 'production and the houses: «الإنتاج», the job card and its actions, «المراجعة», «عند المطابع والورش», «فيلم DTF», «المطابع والورش»',
    roles: 'Operations, Management; Finance where it can read',
    screens: ` - «الإنتاج» [production] and its groups: what each holds, their order, counters, a job row (made simpler this morning by #251), the late and express marks.
 - The job card and every action: send to a printer or workshop (the house, the files, the WhatsApp message, the agreed day, the price, and the new slip of blanks and supplies from #261), the steps while it is out, «استلمناها», the check («سليمة ✓» / «فيه مشكلة»), a redo, gathering («جمّع واشحن»), packing and shipping, the «لزقها لي» handwork.
 - «المراجعة» [review] (paid first with a paid / waiting pill since this morning, #257): the list, one design, approve, ask for changes, decline.
 - «عند المطابع والورش» [at printers and workshops]: jobs out by house, a job's own panel. «فيلم DTF». «المطابع والورش»: the houses, which house makes which product, prices.`,
    look: ` - One order is many pieces at different stages, sometimes at several houses: can Operations always answer "what is next, and who has it" without opening each piece?
 - Taps to take a three-piece order from paid to shipped, and the eight-piece order. Any way to act on several pieces at once?
 - The same jobs are seen from «الإنتاج» and from «عند المطابع والورش»: which screen is for what, do the names say so, do the two agree?
 - A house also appears in the money screen «الموردين والمطابع والورش»: where is a house's price set, and can a person tell?
 - Texts that still call a printer or workshop a "supplier" / «مورد», or say «مطبعة» alone where workshops are meant (#256 fixed many this morning: list only what is left, with key and file:line).`,
  },
  warehouse: {
    code: 'WH', port: 4414, kind: 'screens', process: 'process-stock.md',
    title: 'the warehouse: all nine parts of «المخزن», and the decision on a returned item',
    roles: 'the storekeeper, Operations (quantities), Finance (with prices), Management',
    screens: ` - «الرئيسية» [home], «الأصناف» [items: the three kinds and returned ready-made pieces, the item card, a new item], places and shelves, «ملصقات QR», «التقارير».
 - The moves: «استلام» [receiving], «صرف» [issue], hand-over to and back from the printers and workshops (renamed and rebuilt this morning by #261), «جرد» [count, the first full count], «قائمة الشراء» [shopping list].
 - The decision on a returned ready-made piece (Management only).`,
    look: ` - The nine parts as a strip of tabs on a phone: how it scrolls, whether the person knows where they are, which parts the storekeeper opens daily. The storekeeper's first screenful.
 - Each move as a journey on a phone, counted: what is typed against what is picked; undoing a wrong move; the exceptions (short, over, damaged, the wrong item).
 - The link between sending a job to a house (the production screens) and handing over its blanks (here): one action or two, in which order, can they disagree?
 - The owner's rule of 3 Dec: blanks «خامات سادة», production supplies «مستلزمات إنتاج» and packaging «تغليف» never under one word: list what is left that breaks it (key and file:line).
 - The warehouse has its own family of parts (.whm), whose look he approved on 3 Dec: record where it differs from the rest of the dashboard as a fact for the designers, not as a fault.`,
  },
  money: {
    code: 'MO', port: 4416, kind: 'screens', process: 'process-money.md',
    title: 'daily money and what we owe: «الأرباح والطلبات», «الأسعار والتكاليف», «المصروفات», «إعدادات التوصيل والدفع», «الإحصائيات», «الموردين والمطابع والورش»',
    roles: 'Finance and Management; Operations for «الإحصائيات» (without money)',
    screens: ` - «الحسابات» [accounts], its first row of parts: «الأرباح والطلبات» (with this morning's "paid orders only" rule, #260), «الأسعار والتكاليف», «المصروفات», «إعدادات التوصيل والدفع».
 - «الإحصائيات» [statistics], which sits in the orders group of the menu.
 - «الموردين والمطابع والورش» [suppliers, printers and workshops]: who we owe, one supplier, one house (price list, jobs, invoices, statement), a purchase bill, a payment, a return or discount, matching a house's invoice against its jobs, the bill reader.`,
    look: ` - The twelve parts of «الحسابات» in two rows on a phone: which does Finance open daily and which once a year; settings among daily screens.
 - A price can be changed in «الأسعار والتكاليف», in the product editor and in a house's price list: which is for what, and do the names say so?
 - Overlap between «الإحصائيات» and «الأرباح والطلبات».
 - Sellers («الموردين») against makers («المطابع والورش») on the same screen: kept apart in the lists, the forms and the words?
 - Counted journeys: record a purchase bill; pay a house for its jobs; match an invoice that differs.
 - Tables on a phone; date ranges. Any text that still offers cash on delivery.`,
  },
  books: {
    code: 'BK', port: 4417, kind: 'screens', process: 'process-money.md',
    title: 'the books inside «الحسابات» (eight parts) and «الخزنة والبنوك»',
    roles: 'Finance and Management',
    screens: ` - «خلاصة الفلوس», «الصناديق الفرعية», «الإيصالات», «الشيكات», «المرتبات», «الشركاء والأصول», «التقارير», «إعداد الدفاتر».
 - The separate menu screen «الخزنة والبنوك» [cash and banks].`,
    look: ` - Who is this for? A Finance person who is not an accountant (docs/accounting/glossary.md: grep, do not read whole). List the words such a person would not know.
 - Three places speak of money boxes («خلاصة الفلوس», «الصناديق الفرعية», «الخزنة والبنوك»): what is each for, and do the names say so?
 - The set-up sitting among daily parts; the length of the forms (a receipt, a cheque, a payroll run); the list of reports; tables on a phone.`,
  },
  backoffice: {
    code: 'BO', port: 4419, kind: 'screens', process: 'process-order.md',
    title: 'catalogue, marketing and administration: «المنتجات» and the product editor, «تصميمات جاهزة», «طلبات الحقوق», «التسويق», «الكوبونات», «الموافقات», «الفريق والصلاحيات», «سجل النشاط», «الافتتاح الخاص», «النسخ الاحتياطي»',
    roles: 'Catalogue, Marketing, Management; Finance for «الكوبونات»; each role for «طلباتي للموافقة»',
    screens: ` - «المنتجات» [products] and the product editor (every section; sending a change for approval); «تصميمات جاهزة» [ready designs] and uploads; «طلبات الحقوق» [rights requests].
 - «التسويق» [marketing], every part; «الكوبونات» [coupons].
 - «الموافقات» as Management and «طلباتي للموافقة» as the others; «الفريق والصلاحيات» (the two protected accounts show no buttons by design); «سجل النشاط»; «الافتتاح الخاص»; «النسخ الاحتياطي».`,
    look: ` - The product editor's length and order on a phone; what a Catalogue person changes daily against once.
 - The approval loop from end to end (a change → waits → Management decides → the requester sees the answer): the steps, and where each person learns the state.
 - What the Marketing person can act on against what they can only read.
 - Which of these screens are daily and which are rare, and where each sits in the menu. Dangerous actions (restoring a backup, removing a member) and their confirmations.
 - The Marvel licence is confirmed: do not question it. Never copy an invitation code or link into your report or pictures.`,
  },
  ia: {
    code: 'IA', port: 4430, kind: 'ia', process: 'process-order.md',
    title: 'the whole menu, «اليوم», the phone bar and search, across the six roles',
    roles: 'all six roles',
  },
  words: {
    code: 'WD', port: 4434, kind: 'words', process: 'process-order.md',
    title: 'the dashboard\'s words: one name for one thing, in Arabic and English',
    roles: 'all six roles',
  },
  'day-ops': {
    code: 'DO', port: 4431, kind: 'day', process: 'process-order.md',
    title: 'a working day of Operations, and of Catalogue, job by job',
    roles: 'Operations (the whole day), then Catalogue (its main jobs)',
  },
  'day-office': {
    code: 'DF', port: 4432, kind: 'day', process: 'process-money.md and process-stock.md',
    title: 'a working day of Finance, the storekeeper, Management and Marketing, job by job',
    roles: 'Finance, the storekeeper, Management (each a whole day), then Marketing (its main jobs)',
  },
}

const READ = p => `Read first, and only this (the section "Work economically" of the brief binds you):
 1. ${T}/brief.md: the owner's request, what easier / cleaner / more organized mean here, the rules, the findings format.
 2. ${T}/study/decisions-digest.md: what the owner already approved, declined, or has in flight; what went live this morning. It replaces the long ledger: do not open ledger-history.md. If the digest is not there yet, it is being written this very minute: read the other items first and look again; do not write your findings table before you have read it.
 3. ${T}/lab/README.md and accounts.md: the test data and the local sign-in for each role.
 4. The process your screens serve: in ${T}/study/${p.process} read the section "The flow in … lines" and grep for the steps of your screens. The maps were checked against today's code and the running copy: ${T}/study/verify/process-order.md (the order map: its section of corrections; 20 of its statements were out of date after this morning's releases) and ${T}/study/verify/process-stock-money.md (the stock and money maps; it may still be finishing). Where a check corrects a map, the check wins.
 5. The atlas: every screen already photographed and measured for every role at 360 and 1366 (${T}/atlas/metrics.json: 334 rows, one per role x width x place, each with its picture and dump paths, true height, screens of scroll, tap targets, primary buttons, colours and font sizes; the contact sheets in ${T}/atlas/sheets/; and for each place its texts and controls in ${SCRATCH}/atlas/out/). ${T}/study/atlas.md says how to read it; if that file is not there yet it is being finished this minute: read metrics.json's fields directly with a short script (never print the whole file). Take the inventory and the measurements from the atlas rather than measuring again; measure yourself only the states it does not hold (open panels, dialogs, forms mid-way).
 6. ${T}/study/research.md: only its section 3, the checklist (grep -n "^## 3" to find it).`

const WHY = `Why this matters: the owner asked for the dashboard to be studied "very carefully" and made "easier, cleaner, and more organized", and added "Make sure you understand the process well". He asked for much the same on 29 Nov, approved a redesign, and is asking again, so a general tidy-up is not the answer. He needs to see exactly what makes the work hard, cluttered or out of order for the person doing it, with proof, and what to do about it. Your report is the evidence the designers draw the proposal from: what you do not write down will not be fixed, and what you get wrong may be shown to him.`

const METHOD = (p, id) => `How: your own copy of the data (cp -r ${GOLDEN} ${SCRATCH}/${id}/data) and your own server (PREVIEW_LOCK=off PORT=${p.port} DATA_DIR=${SCRATCH}/${id}/data ADMIN_PASSWORD=pw node server.js from /home/user/test); scripts in ${SCRATCH}/${id}/. Playwright is installed (require('playwright'), chromium.launch(); never playwright install). Walk each job with ONE script that performs it with real clicks and taps (locator.click, tap; never element.click() inside evaluate, which gave false faults in an earlier study), saves a picture at each step and writes a step log (screen, what was tapped, what appeared), then read the log. Give waits 60 s. Test anything that looks broken a second way before calling it a fault. Pictures: WebP, scale 1, under 150 KB each, in ${T}/shots/${id}/, named as the brief says; look only at the ones you cite. Write the report as you go. Stop your server and close your browser when you finish.

Constraints: write only your report and ${T}/shots/${id}/. No edits to src/, public/ or docs/uiux/reference/; no commit, push or posting; never the live site; no paid tools; no real people's details; never an invitation code or link in a report or picture. Something he approved is not a fault: you may propose changing it when that clearly makes the work easier, cleaner or more organized, marked "changes what he approved (what, date, source)". What went live this morning is studied as built. This is a study: describe and propose in words; do not draw mock-ups.`

const TABLE = code => `The findings table in the brief's exact shape (id | screen / part | kind | what | evidence | roles | severity | effort | changes what he approved? | proposal), ids ${code}-01 and up, ordered by severity; each with its evidence (a picture and what to look at, or file:line) and a concrete proposal in one or two lines. Every real problem, the small ones too; nothing you did not see.`

function prompt(id, p) {
  const file = `${T}/study/${p.kind === 'screens' ? 'area-' + id : id}.md`
  if (p.kind === 'screens') return `Task 2026-12-04-admin-panel, audit ${p.code} (${id}): ${p.title}

${READ(p)}

Your screens (this list comes from an earlier map; the running copy is the truth: cover what is really there):
${p.screens}

${WHY}

What to do:
 A. The jobs first. From the process, list the daily jobs done on these screens, by role (${p.roles}). Walk each one at the phone width (360 x 780) and count: taps, screens or panels opened, scrolls, fields typed, what the person must remember or look up elsewhere, and how they know it worked. Walk the exceptions too (the owner's rule: "what happens when the amount is less, more, late, missing, cancelled").
 B. Each screen, part, panel and dialog, as each role that sees it: what is on it, in order (take it from the atlas where it exists); the states you can reach (empty, loading, "couldn't load", success, no permission, a long list, long names). The phone first, then 1366 x 800; Arabic first, English on the main screens.
 C. Judge against the brief's yardsticks, as the person doing the job: what shows that this role does not need at this moment; what they need and must hunt for; what is in a different order from the work; one thing under two names or in two places; one part drawn two ways; steps that could be one; anything that can be lost or done wrong with no way back; words a new team member would not understand.
 D. What works: what is clear, fast and well placed and must not be changed.

Particular to this part:
${p.look}

Write ${file}:
 1. What you covered (screens x roles x widths x states), what you could not and why; the commit (git rev-parse --short HEAD).
 2. The jobs table: job | role | taps | screens | fields typed | must remember | exceptions walked | the hard spot.
 3. Screen by screen, compact: what is on it for each role, and its numbers on a phone (height in screens, things to tap in the first screenful, main-action buttons, the smallest tap target).
 4. ${TABLE(p.code)}
 5. What works well and must stay.
 6. Questions only the owner can answer: at most three, each a yes/no with your recommendation, after checking the digest for an answer he already gave.
 7. Two or three ways this part could be reorganized, a few lines each, with what each would save in the jobs table.

${METHOD(p, id)}

Return: the report's path; what you covered and could not; the number of findings by severity; your ten most important findings (id and one line each); the five things that must stay; the jobs you counted as short lines (job, role, taps, screens); your questions; a five-line summary of what most makes this part hard, cluttered or disorganized.`

  if (p.kind === 'ia') return `Task 2026-12-04-admin-panel, audit ${p.code}: ${p.title}

${READ(p)}
 7. The menu he approved on 29 Nov: docs/uiux/admin-redesign-2026-11-29/README.md and SCREENS-BRIEF.md (grep for the menu, the phone bar and «اليوم»; look at two or three of the menu pictures named in PICTURES.md).

${WHY}
"More organized" is his third word and it is yours: things sit where people look for them, one thing has one name and one place, and the menu follows the order of the work and the roles. The dashboard has 24 menu screens in six groups, «المخزن» with nine parts, «الحسابات» with twelve, and six roles; several chats have added screens since he approved the menu.

What to do:
 A. The full tree as it is: menu groups → screens → parts and tabs → panels that act as places (an order's panel, a job's panel, the product editor, an item's card). For each: its Arabic and English name everywhere it is written (menu, page title, tab, the buttons that lead to it, the phone's bottom bar, «المزيد», search), the roles that see it, and the code that defines it (file:line: public/admin.html, public/js/i18n-admin-shell.js, src/roles.js). Confirm it signed in as each role: six trees, and each role's phone bar and «المزيد».
 B. «اليوم» for each role: does it answer "what do I do now?", in the order of the work? Does each count lead to a list that shows exactly those items? What is on it that the role never needs?
 C. Depth: for the 25 most common jobs across the roles (from the process maps), the taps from «اليوم» on a phone to the place where the job is done, and how many different places a person visits to finish it.
 D. Faults of organization, each with evidence: one thing in two places; two things under one or nearly one name (leads to test, not conclusions: a group and a screen both called «التسويق»; three screens about printers and workshops; three places about money boxes); a thing in a group it does not belong to («المخزن» under «أدوات الإنتاج»? «الإحصائيات» under «الطلبات»? settings among daily parts?); daily screens behind rare ones; groups in a different order from the work; a name that differs between the menu, the page title and the button that leads there; strips of tabs too long for a phone.
 E. Search, the header, sign-in and the set-up link, the phone's Back button (#256 changed it this morning: describe how it behaves now), what a person without permission sees.
 F. The menu he approved on 29 Nov against today's: what was added since, and where it was put.

Write ${file}:
 1. The six trees and the phone bars (compact); the commit.
 2. The names table: place | menu name (Arabic / English) | page title | other names in use | roles | file:line.
 3. The depth table: job | role | taps from «اليوم» | places visited.
 4. ${TABLE(p.code)} A change to the menu he approved is allowed here and must be marked.
 5. What is well organized and must stay.
 6. Three candidate menus as text trees, A, B and C (for example: by the order of the work; by role; the smallest change from today), each with the depth table recomputed for its ten worst jobs, what it changes from what he approved, and its cost for the main chat. Do not pick the winner.
 7. Questions only the owner can answer: at most three, yes/no, each with your recommendation.

${METHOD(p, id)}

Return: the report's path; what you covered and could not; the number of findings by severity; your ten most important findings (id and one line each); the five things that must stay; the depth table's worst ten rows as short lines (job, role, taps, places); the three candidate menus in two lines each; your questions; a five-line summary.`

  if (p.kind === 'day') return `Task 2026-12-04-admin-panel, audit ${p.code}: ${p.title}

${READ(p)}
 7. src/roles.js (what each role may see and do).

${WHY}
Other specialists study the dashboard screen by screen. You study it person by person: "easier" is felt by one person across a whole day, moving between screens, and the trouble often lies between the screens.

What to do, for ${p.roles}:
 A. The day: every job this person does in a day and in a week, with its trigger (how do they learn it is needed: a count on «اليوم», a WhatsApp message, a delivery at the door, a time of day?) and how often.
 B. Walk the whole day at the phone width (360 x 780), signed in as that role, in the order a real day brings it. For each job: the path (screen → tap → panel …), taps, screens, scrolls, fields typed, switches between screens, what must be remembered or copied from one screen to another, where a person would hesitate, what happens after a mistake, and how they know the job is finished and nothing else is waiting.
 C. The busy day: the same with ten times the work (thirty orders to send out, forty pieces back at once). What gives way first: no way to act on several at once, a long scroll, no filter, no sort?
 D. Interruptions: a customer calls about an order in the middle of another job. How fast is the order found, and can the person get back to where they were?
 E. Hand-offs: where one role's job ends and another's begins, how the second person learns of it, and where work can fall between two people.
 F. Each role's three most common jobs again at 1366 x 800: what differs on a computer.

Write ${file}:
 1. For each role: the day (jobs, triggers, how often); the commit.
 2. The jobs table: job | role | trigger | path | taps | screens | fields typed | switches | must remember | the hard spot.
 3. The busy day and the interruptions.
 4. The hand-offs table: from | to | how the second learns | what can fall between.
 5. ${TABLE(p.code)}
 6. What works well for each role and must stay.
 7. For each role: the five changes that would save this person the most, each with the saving estimated from the jobs table.
 8. Questions only the owner can answer: at most three, yes/no, each with your recommendation.

${METHOD(p, id)}

Return: the report's path; what you covered and could not; the number of findings by severity; your ten most important findings (id and one line each); the five things that must stay; the jobs you counted as short lines (job, role, taps, screens); your questions; a five-line summary.`

  return `Task 2026-12-04-admin-panel, audit ${p.code}: ${p.title}

${READ(p)}
 7. The words he already approved: docs/uiux/work/2026-12-04-owner-questions/ux.md (today's tables, applied this morning by #256 and #259), docs/uiux/README.md (his wording rules), docs/accounting/glossary.md and docs/uiux/reference/writing-guide.md (grep for what you need).

${WHY}
"One thing has one name" is part of "more organized", and unclear words are a large part of "not easy". The dashboard's texts were written by several chats.

What to do (mostly by reading the code: write small scripts that extract and count, rather than reading the files by eye):
 A. Gather the dashboard's texts, Arabic and English: public/js/i18n-admin*.js and the other i18n files the dashboard loads, texts written straight into public/admin.html and public/js/admin*.js. Count them.
 B. The vocabulary: for each thing the dashboard speaks of (order; piece or item; job; design; printer, workshop; supplier; blank; production supply; packaging; returned ready-made piece; stock item; place; customer; team member; role; Management; payment; receipt; bill, invoice; expense; cash box; approval; review; gather; pack; ship; deliver; problem; return; refund; credit; coupon; and what else you find): every word used for it in Arabic and in English, with counts and two examples (key and file:line). Mark the one to keep: the owner's rules first, then the tables he approved, then the most used.
 C. What still breaks his rules after this morning's fixes, each with key and file:line: «مورد» or "supplier" for a printer or workshop; «مطبعة» alone where workshops are meant too; plain «خامات» or "materials" for blanks and production supplies together; «صاحب الموقع» where «الإدارة» is meant; «الزبون»; «المتجر»; «محل»; cash on delivery; printing in house; mixed Arabic and Western digits.
 D. Clarity: button labels that do not say what will happen; two labels for one action; one label for two actions; confirmations that do not name what will be lost; errors that do not say what to do next; English left in the Arabic interface and Arabic in the English one; ids and field names shown to people. On the running copy, measure the thirty longest button and tab texts at 360 px: do they fit on one line?
 E. The texts of the states (empty, loading, error, success, no permission): there, clear about the next step, and said the same way everywhere?

Write ${file}:
 1. The counts; the commit.
 2. The glossary: thing | Arabic word to keep | English word to keep | other words in use (with counts) | why this one (rule, approved table, or most used, with its source).
 3. What still breaks his rules.
 4. ${TABLE(p.code)}
 5. The thirty longest texts measured at 360.
 6. What reads well and must stay.
 7. Questions only the owner can answer: at most three, yes/no, each with your recommendation, after checking the tables he already approved.

${METHOD(p, id)}

Return: the report's path; what you covered and could not; the number of findings by severity; your ten most important findings (id and one line each); the five things that must stay; the ten things with the most different names, as short lines; your questions; a five-line summary.`
}

const SCHEMA = {
  type: 'object',
  properties: {
    reportPath: { type: 'string' },
    covered: { type: 'array', items: { type: 'string' } },
    notCovered: { type: 'array', items: { type: 'string' } },
    high: { type: 'number' },
    medium: { type: 'number' },
    low: { type: 'number' },
    top: { type: 'array', items: { type: 'string' } },
    mustStay: { type: 'array', items: { type: 'string' } },
    jobs: { type: 'array', items: { type: 'string' } },
    questions: { type: 'array', items: { type: 'string' } },
    summary: { type: 'string' },
  },
  required: ['reportPath', 'covered', 'notCovered', 'high', 'medium', 'low', 'top', 'summary'],
}

const unknown = WANT.filter(id => !PARTS[id])
if (unknown.length) log(`Unknown ids skipped: ${unknown.join(', ')}`)
const ids = WANT.filter(id => PARTS[id])
if (!ids.length) return { error: 'no ids given in args.ids', known: Object.keys(PARTS) }
log(`Audits: ${ids.map(id => PARTS[id].code).join(', ')} on ${GOLDEN}, model ${MODEL}`)

const clip = (a, n) => (a || []).slice(0, n)
const results = await parallel(ids.map(id => () =>
  agent(prompt(id, PARTS[id]), { label: `audit:${PARTS[id].code}`, phase: 'Audit', schema: SCHEMA, agentType: 'uiux-ux-designer', model: MODEL })
    .then(r => r ? { id, code: PARTS[id].code, reportPath: r.reportPath, notCovered: clip(r.notCovered, 8), high: r.high, medium: r.medium, low: r.low, top: clip(r.top, 10), mustStay: clip(r.mustStay, 5), jobs: clip(r.jobs, 12), questions: clip(r.questions, 3), summary: r.summary } : null)
))

const missing = ids.filter((id, i) => !results[i])
if (missing.length) log(`Audits that did not finish: ${missing.join(', ')}`)
return { golden: GOLDEN, audits: results.filter(Boolean), missing }
