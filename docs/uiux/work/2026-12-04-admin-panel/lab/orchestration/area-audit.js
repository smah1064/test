export const meta = {
  name: 'admin-area-audit',
  description: 'Admin panel study: audit dashboard areas on the seeded local copy (every screen, part and state, each role, phone first, steps counted), check each audit against the running copy and the owner\'s approved decisions, then correct it',
  phases: [
    { title: 'Audit', detail: 'a UX specialist per area: every screen, part and state, each role, phone first; the daily jobs walked and counted' },
    { title: 'Check', detail: 'a QA specialist re-walks the findings on its own copy, sorts them against what the owner approved or already sent, and hunts for what was missed' },
    { title: 'Correct', detail: 'the proven corrections and the missed parts are worked into the report' },
  ],
}

const T = 'docs/uiux/work/2026-12-04-admin-panel'
const SCRATCH = '/tmp/claude-0/s/648517087483/scratchpad/admin'
const GOLDEN = (args && args.golden) || `${SCRATCH}/golden-1`
const WANT = (args && args.ids) || []

const AREAS = {
  shell: {
    code: 'SH', kind: 'area', port: 4410, file: 'area-shell.md',
    title: 'the shell: sign-in, the menu, the phone\'s bottom bar, search, and «اليوم» for each role',
    roles: 'all six roles, plus the member who has not set a password yet and the one turned off',
    screens: ` - The sign-in page and the set-up link page (a new member choosing a password; a wrong password; a member turned off; an expired session; the emergency sign-in if there is one).
 - The menu on a computer: groups, order, counters, what each role sees, the collapsed state.
 - The phone's bottom bar for each role, and the «المزيد» [more] sheet.
 - The header: the screen's title, the language switch, the person's name and role, sign-out, anything that notifies.
 - Search: what it finds (orders, customers, products, jobs?), the result list, no result, on a phone.
 - «اليوم» [today] for each of the six roles: what it shows, its counts, links and shortcuts, the latest orders; a quiet day and a busy day.`,
    look: ` - Does «اليوم» answer "what do I do now?" for each role, in the order of the work? Does every count lead to a list that shows exactly those items?
 - Taps from sign-in to each role's three most common jobs.
 - The phone's Back button between dashboard screens: the owner already approved fixing it today (question 13). Do not raise it as new: describe exactly how it behaves now, screen by screen, so the designers can specify the fix.
 - Offline and slow loading; whether the language choice is remembered; what a person with no permission for a screen sees when they reach it by a link.`,
  },
  orders: {
    code: 'OR', kind: 'area', port: 4411, file: 'area-orders.md',
    title: '«كل الطلبات», the order panel in every state, «مشاكل العملاء», «حسابات العملاء»',
    roles: 'Operations, Finance, Management; and what Catalogue, the storekeeper and Marketing see if they reach an order',
    screens: ` - «كل الطلبات» [all orders]: the list, the filters and state chips, search, sorting, what a row shows, paging, empty and filtered-empty.
 - The order panel in EVERY state the test data holds: waiting for payment with and without a transfer screenshot; paid less; paid more; a payment marked as not arrived; in review; in production with pieces at mixed stages (the eight-piece order); gathered; shipped; delivered; cancelled; refunded; with a customer's problem; a gift; express; with a discount code; with a customer's note. And every action in it: confirming a payment, less or more, «ما وصلش», cancel, refund, the address, notes, messages to the customer on WhatsApp, the shipping fields, anything printed.
 - «مشاكل العملاء» [customer problems]: the list, one problem, the actions that answer or solve it.
 - «حسابات العملاء» [customer accounts]: the list, one customer, their credit.`,
    look: ` - The order panel is the most used part of the dashboard. Measure its length on a phone in each state, the order of its sections against what each role needs in that state, how many actions show at once, and what shows that is not needed in that state.
 - Confirming a prepayment, counted five ways (full, less, more, not arrived, no screenshot).
 - From a customer's WhatsApp message with an order code to the open order: how many taps?
 - "The orders that need me" against "all orders": can each role get its own work list? Overlap between «كل الطلبات», «الإنتاج» and «اليوم».
 - Already decided, build on it and do not raise it again: the piece rows inside the order panel (docs/uiux/work/2026-12-04-order-panel-pieces/ux.md and ds.md, the owner's yes to question 13 today), and whatever #255 to #260 already change on these screens.`,
  },
  production: {
    code: 'PR', kind: 'area', port: 4412, file: 'area-production.md',
    title: '«الإنتاج» and its five groups, the job card and its actions, gathering and shipping, «المراجعة»',
    roles: 'Operations and Management',
    screens: ` - «الإنتاج» [production] with its five groups: what each holds, the order of the groups, the counters, a row or card, filters, the late and express marks.
 - The job card and every action: send to a printer or workshop (choosing the house, the files, the WhatsApp message, the agreed day, the price), the steps while it is out, «استلمناها» [we received it], the check («سليمة ✓» / «فيه مشكلة»), a problem and a redo, gathering an order's pieces (the shelf), packing and shipping (the shipping fields, the tracking number, the "no tracking number" question, marked as shipped), the «لزقها لي» handwork at packing.
 - «المراجعة» [review]: the list, one design to review, approve, ask the customer for changes, decline; a customer's own upload against a ready design.`,
    look: ` - One order is many pieces at different stages, sometimes at several houses. Can Operations always answer "what is next, and who has it" without opening each piece?
 - Taps to take a typical three-piece order from paid to shipped; the same for the eight-piece order. Is there any way to act on several pieces at once (send several to one house, receive several)?
 - What the phone shows in the first screenful of «الإنتاج». How late work is brought forward.
 - The group «عند المطابع والورش» inside «الإنتاج» against the separate screen with the same name (that screen itself belongs to another specialist: note only the overlap).
 - Already approved today (question 13), not to be raised as new: «الإنتاج» shows waiting-for-payment work first with the customer's name; lists get a "couldn't load, try again" state. Already sent: #257 («المراجعة» shows paid first, with a paid / waiting pill). Describe today's behaviour exactly so the designers can specify these.`,
  },
  houses: {
    code: 'HO', kind: 'area', port: 4413, file: 'area-houses.md',
    title: '«عند المطابع والورش», a job\'s own panel, «فيلم DTF», «المطابع والورش»',
    roles: 'Operations, Management; Finance where it can read',
    screens: ` - «عند المطابع والورش» [at printers and workshops]: the jobs that are out, by house; step, agreed day, late or not; filters; a job's own panel (steps, files, price, messages, receiving).
 - «فيلم DTF» [DTF film]: the pieces waiting, building a film, nesting, sending it to a DTF printer, a film's states.
 - «المطابع والورش» [printers and workshops]: the list of houses, adding and editing one, its kind and contact, which house makes which product, prices, unpriced work, turning a house off.`,
    look: ` - The same jobs are seen from «الإنتاج» and from here: which screen is for what, do the names say so, and do the two always agree?
 - A house also appears in the money screen «الموردين والمطابع والورش» (prices, invoices): where does a person set a house's price, and can they tell?
 - The owner's wording rule: a printer or workshop is never a "supplier" / «مورد», and «المطابع والورش» is said wherever workshops are meant too. List every text on these screens that breaks it (key and file:line).
 - The menu group «أدوات الإنتاج» [production tools]: what it holds and whether the name fits.`,
  },
  'wh-stock': {
    code: 'WS', kind: 'area', port: 4414, file: 'area-wh-stock.md',
    title: '«المخزن»: «الرئيسية», «الأصناف», places, «ملصقات QR», «التقارير»',
    roles: 'the storekeeper, Operations (quantities), Finance (with prices), Management',
    screens: ` - «المخزن» → «الرئيسية» [home]: what it shows to each role.
 - «الأصناف» [items]: the list by kind (blanks, production supplies, packaging, and returned ready-made pieces), the item card, a new item, editing, colours and sizes, minimum levels, photos.
 - Places and shelves.
 - «ملصقات QR» [QR labels]: making, printing, scanning.
 - «التقارير» [reports].`,
    look: ` - The nine parts of «المخزن» as a strip of tabs on a phone: how it scrolls, whether the person knows where they are, which parts the storekeeper opens daily.
 - The storekeeper's first screenful.
 - The owner's rule of 3 Dec: blanks «خامات سادة», production supplies «مستلزمات إنتاج» and packaging «تغليف» are never under one word. List every text that says plain «خامات» or "materials" for more than one kind (key and file:line). Ready-made pieces exist only as returned items; nobody adds one by hand.
 - Quantities against prices by role.
 - The warehouse has its own family of parts (.whm). Its look was approved on 3 Dec: record where it differs from the rest of the dashboard as a fact for the designers, not as a fault.
 - Scanning on a phone; search.`,
  },
  'wh-moves': {
    code: 'WM', kind: 'area', port: 4415, file: 'area-wh-moves.md',
    title: '«المخزن»: «استلام», «صرف», «الورش», «جرد», «قائمة الشراء», the decision on a returned item',
    roles: 'the storekeeper, Operations, Finance, Management',
    screens: ` - «استلام» [receiving]: a delivery from a supplier, against a purchase, partial, a wrong quantity, damaged.
 - «صرف» [issue]: to an order or job, to waste.
 - «الورش» [workshops]: handing blanks and production supplies over to a printer or workshop, and what comes back.
 - «جرد» [count]: a count, the first full count, differences, approval.
 - «قائمة الشراء» [shopping list]: what to buy and from whom, turning it into a purchase.
 - The decision on a returned ready-made piece (Management only: kept or waste; kept, it fills a matching paid order or becomes a gift).`,
    look: ` - Each move as a journey on a phone, counted with a QR scan and without: what the storekeeper types against what they pick; undoing or correcting a wrong move; the exceptions (short, over, damaged, the wrong item).
 - The link between sending a job to a house (the production screens) and handing over its blanks (here): one action or two, in which order, and can the two disagree?
 - The owner's rules: supplies handed to a house count as spent that day and what comes back returns to stock; a house's mistake is charged to the house; nothing is made without a customer's order. Note any screen or text that suggests otherwise.`,
  },
  'money-daily': {
    code: 'MD', kind: 'area', port: 4416, file: 'area-money-daily.md',
    title: '«الحسابات»: «الأرباح والطلبات», «الأسعار والتكاليف», «المصروفات», «إعدادات التوصيل والدفع»; and «الإحصائيات»',
    roles: 'Finance and Management; Operations for «الإحصائيات» (without money)',
    screens: ` - «الحسابات» [accounts], its first row of parts: «الأرباح والطلبات» [profits and orders], «الأسعار والتكاليف» [prices and costs], «المصروفات» [expenses], «إعدادات التوصيل والدفع» [delivery and payment settings].
 - «الإحصائيات» [statistics], which sits in the orders group of the menu.`,
    look: ` - The twelve parts of «الحسابات» in two rows: how they look and scroll on a phone, which ones Finance opens daily and which once a year, and settings sitting among daily screens.
 - A price can be changed in «الأسعار والتكاليف», in the product editor («المنتجات») and in a house's price list: which is for what, and do the names tell the person?
 - Overlap between «الإحصائيات» and «الأرباح والطلبات».
 - Tables on a phone; date ranges; export.
 - Prepayment only: Vodafone Cash or InstaPay. Note any text or setting that still offers cash on delivery.`,
  },
  books: {
    code: 'BK', kind: 'area', port: 4417, file: 'area-books.md',
    title: 'the books inside «الحسابات» (eight parts) and «الخزنة والبنوك»',
    roles: 'Finance and Management',
    screens: ` - The books: «خلاصة الفلوس» [money summary], «الصناديق الفرعية» [sub-boxes], «الإيصالات» [receipts], «الشيكات» [cheques], «المرتبات» [payroll], «الشركاء والأصول» [partners and assets], «التقارير» [reports], «إعداد الدفاتر» [books set-up].
 - The separate menu screen «الخزنة والبنوك» [cash and banks].`,
    look: ` - Who is this for? Read docs/accounting/how-it-works.md and glossary.md: a Finance person who is not an accountant. List the words such a person would not know.
 - Three places speak of money boxes («خلاصة الفلوس», «الصناديق الفرعية», «الخزنة والبنوك»): what is each for, and can the person tell from the names?
 - The set-up sitting among the daily parts; the states before the books are started.
 - The length of the forms (a receipt, a cheque, a payroll run); the list of reports; tables on a phone.`,
  },
  payables: {
    code: 'PY', kind: 'area', port: 4418, file: 'area-payables.md',
    title: '«الموردين والمطابع والورش»: what we owe, bills, payments, statements, invoice matching, the bill reader',
    roles: 'Finance and Management',
    screens: ` - «الموردين والمطابع والورش» [suppliers, printers and workshops]: the list of who we owe; one supplier's page; one house's page (its price list, its jobs, its invoices, its statement).
 - A purchase bill (new, its lines, the three kinds: blanks, production supplies, packaging); a payment; a return or discount.
 - Matching a house's invoice against the jobs it did.
 - The bill reader (reading a photographed bill).`,
    look: ` - The owner's wording rule sits on this very screen: «مورد» only for sellers of blanks, production supplies and packaging; makers are «المطبعة / الورشة». Are the two kept apart in the lists, the forms and the words? List every text that mixes them (key and file:line).
 - A house appears in three places (production's «المطابع والورش», «عند المطابع والورش», and here): which facts live where, and can the person tell where to go?
 - Counted journeys: record a purchase bill; pay a house for a month of jobs; match an invoice that differs from the jobs; a house's mistake charged to the house (the owner's rule of 3 Dec).`,
  },
  catalogue: {
    code: 'CA', kind: 'area', port: 4419, file: 'area-catalogue.md',
    title: '«المنتجات» and the product editor, «تصميمات جاهزة» and uploads, «طلبات الحقوق»',
    roles: 'Catalogue and Management',
    screens: ` - «المنتجات» [products]: the list, filters, availability, search; the product editor, every section (names, prices, colours and sizes, print areas, photos, who makes it, the blank it is made on, availability) and sending a change for approval.
 - «تصميمات جاهزة» [ready designs]: the library, collections, uploading, editing, hiding; customers' design uploads if they are shown here.
 - «طلبات الحقوق» [rights requests]: the list, one request, the decision.`,
    look: ` - The product editor's length and order on a phone; what a Catalogue person changes daily against once.
 - The approval path: a Catalogue change waits for Management. Is that clear at the moment of saving, and afterwards?
 - A price shows in three places (the editor, «الأسعار والتكاليف», a house's price list): which is which?
 - The Marvel licence is confirmed by the owner: do not question it. Licensed collections stay hidden until he says publish.`,
  },
  marketing: {
    code: 'MK', kind: 'area', port: 4420, file: 'area-marketing.md',
    title: '«التسويق» (every part) and «الكوبونات»',
    roles: 'Marketing, Management; Finance for «الكوبونات»',
    screens: ` - «التسويق» [marketing]: every part it has (visitors, sources, carts, messages, campaigns, occasions and whatever else is there).
 - «الكوبونات» [coupons]: the list, a new code, its rules, its use, turning one off.`,
    look: ` - What the Marketing person can act on against what they can only read.
 - Charts and tables on a phone.
 - «الكوبونات» is used by Marketing and by Finance: does it sit where both look?
 - A menu group called «التسويق» that holds a screen also called «التسويق».`,
  },
  admin: {
    code: 'AD', kind: 'area', port: 4421, file: 'area-admin.md',
    title: '«الموافقات» / «طلباتي للموافقة», «الفريق والصلاحيات», «سجل النشاط», «الافتتاح الخاص», «النسخ الاحتياطي»',
    roles: 'Management; and Finance, Operations and Catalogue for «طلباتي للموافقة»',
    screens: ` - «الموافقات» [approvals] as Management: waiting and decided, approve and decline, what each request shows. «طلباتي للموافقة» [my requests] as each other role.
 - «الفريق والصلاحيات» [team and permissions]: the list, adding a member, roles, the set-up link, turning a member off, removing one. The two protected Management accounts show no buttons by design (the owner's rule of 30 Nov): not a fault.
 - «سجل النشاط» [activity log]: filters, what a line says, finding who did what to an order.
 - «الافتتاح الخاص» [private opening]: the invitations.
 - «النسخ الاحتياطي» [backup]: make, download, restore.`,
    look: ` - The approval loop from end to end (a Catalogue or Finance change → waits → Management decides → the requester sees the answer): the steps, and where each person learns the state.
 - Which of these screens are daily and which are rare, and where they sit in the menu.
 - Dangerous actions (restoring a backup, removing a member) and how they are confirmed.
 - Never copy an invitation code or link into your report or pictures: crop or cover it.`,
  },
  ia: {
    code: 'IA', kind: 'ia', port: 4430, file: 'ia.md',
    title: 'the whole menu and the naming, across the six roles',
    roles: 'all six roles',
  },
  'roles-ops': {
    code: 'RO', kind: 'roles', port: 4431, file: 'roles-ops.md',
    title: 'a working day of Operations and of Catalogue, job by job',
    roles: 'Operations and Catalogue',
  },
  'roles-mgmt': {
    code: 'RM', kind: 'roles', port: 4432, file: 'roles-mgmt.md',
    title: 'a working day of Management, Finance, the storekeeper and Marketing, job by job',
    roles: 'Management, Finance, the storekeeper and Marketing',
  },
  words: {
    code: 'WD', kind: 'words', port: 4434, file: 'words.md',
    title: 'the dashboard\'s words: one name for one thing, in Arabic and English',
    roles: 'all six roles',
  },
}

const READ_FIRST = a => `Read first, in this order:
 1. ${T}/brief.md: the owner's request, what easier / cleaner / more organized mean here, the rules, how to run the dashboard, the picture and findings formats. It is the contract for your report.
 2. ${T}/lab/README.md and ${T}/lab/accounts.md: what the test data holds (which order is in which state) and the local sign-in for each role.
 3. The process, so that you judge each screen by the job it serves: ${T}/study/process.md if it exists; otherwise ${T}/study/process-order.md, process-stock.md and process-money.md (whichever exist: they are being written this morning).
 4. What the owner already decided: ${T}/study/ledger-history.md and ledger-inflight.md if they exist (also being written this morning: use them if they are there, and say in your report whether you had them); docs/uiux/work/2026-12-04-owner-questions/owner-decisions.md (today's answers and the issues already sent, #254 to #260); and the "Noted, not raised" and "do not raise again" lists in docs/uiux/work/2026-12-04-site-study/ux-admin.md and qa.md.
 5. The earlier study of the dashboard (docs/uiux/work/2026-12-04-site-study/ux-admin.md, sections 1 to 7): start from what it found on your subject, confirm or correct it on the richer data, and go deeper. That study could not reach many states; you can.
 6. If they exist: ${T}/study/components.md (the versions of each part, and which one to keep) and ${T}/study/research.md (its checklist).`

const WHY = `Why this matters: the owner asked for the dashboard to be studied "very carefully" and made "easier, cleaner, and more organized", and then added "Make sure you understand the process well". He asked for much the same on 29 Nov, approved a redesign, and is asking again: so a general tidy-up is not the answer. He needs to see exactly what makes the work hard, cluttered or out of order for the person doing it, with proof, and what to do about it. Your report is the evidence the designers will draw the proposal from. What you do not write down will not be fixed.`

const METHOD = a => `Work method: your own copy of the data (cp -r ${GOLDEN} ${SCRATCH}/${a.id}/data), your own server (PREVIEW_LOCK=off PORT=${a.port} DATA_DIR=${SCRATCH}/${a.id}/data ADMIN_PASSWORD=pw node server.js, from /home/user/test), your scripts in ${SCRATCH}/${a.id}/. Many specialists share this machine: give navigation and waits 60 s and retry once before calling something broken. Use real clicks and taps (locator.click, tap), never element.click() inside evaluate: the earlier study got two false faults that way; test anything that looks broken a second way before you call it a fault. Write the report as you go, section by section, so nothing is lost if you run long. Stop your server and close your browser when you finish.

Constraints: write only ${T}/study/${a.file} and ${T}/shots/${a.id}/. The rules in brief.md apply: no edits to src/, public/ or docs/uiux/reference/; no commit, push or posting; never the live site; no paid tools; no real people's details; never an invitation code or link in a report or a picture. This is a study: describe and propose in words; do not draw mock-ups.`

const RETURN = `Return: the report path; what you covered and what you could not; the number of findings by severity; your twelve most important findings (id and one line each); the five things that must stay; the jobs you counted as short lines (job, role, taps, screens); your questions for the owner; and a five-line summary of what most makes this hard, cluttered or disorganized.`

function auditPrompt(a) {
  if (a.kind === 'area') return `Task 2026-12-04-admin-panel, area ${a.code} (${a.id}): ${a.title}

${READ_FIRST(a)}

Your screens (this list comes from an earlier map; the code and the running copy are the truth: cover everything that is really there):
${a.screens}

${WHY}

What to do, for every screen, part, tab, panel, sheet and dialog in your area:
 A. Inventory. Sign in as each role that can see it (${a.roles}) and record what is on it: every part in order from top to bottom, at 360 x 780 (the phone comes first) and at 1366 x 800; every button and link and where it leads; every state you can reach (empty, loading, "couldn't load", success, no permission, a long list, long names, one item, many items). Arabic first; check English on the main screens (texts that do not fit, are left untranslated, or mean something else).
 B. The jobs. From the process, list the daily jobs done on these screens, by role. Walk each one on the running copy at the phone width and count: taps, screens or panels opened, scrolls, fields typed, what the person must remember or look up elsewhere, and how they know it worked. Walk the exceptions too (the owner's rule: "what happens when the amount is less, more, late, missing, cancelled").
 C. Measure, for each screen at 360: its height in screens (scrollHeight / 780); how many things can be tapped in the first screenful and on the whole page; how many buttons are styled as the main action; how many different text sizes and pill or tag colours show; the smallest tap target. At 1366: the first-screen count. One table: these numbers are the "before" the owner will compare with.
 D. Judge against the brief's yardsticks, as the person doing the job: what shows that this role does not need at this moment; what they need and must hunt for; what is in a different order from the work; one thing under two names or in two places; one part drawn two ways; steps that could be one; anything that can be lost or done wrong with no way back; words a new team member would not understand.
 E. Keep what works: what is clear, fast and well placed and must not be changed.

Particular to this area:
${a.look}

Expected output: ${T}/study/${a.file} with:
 1. What you covered (screens x roles x widths x states), what you could not and why, and the commit you studied (git rev-parse --short HEAD).
 2. The inventory, screen by screen (compact: one table per screen).
 3. The jobs table: job | role | taps | screens | fields typed | must remember | exceptions walked | the hard spot.
 4. The measurements table.
 5. The findings table in the brief's exact shape, ids ${a.code}-01 and up, ordered by severity. For each: the evidence (picture path and what to look at, or file:line), the roles it touches, whether it changes something the owner approved (what, date, source), and a concrete proposal in one or two lines (what the screen would do instead). Completeness before polish: every real problem, the small ones too, and nothing you did not see.
 6. What works well and must stay.
 7. Questions only the owner can answer (at most five, each a yes/no with your recommendation), after checking CLAUDE.md, the ledgers and the issues for an answer he already gave.
 8. Ideas for reorganizing this area: two or three ways, a few lines each, with what each would save in the jobs table.
Pictures: ${T}/shots/${a.id}/, named and sized as the brief says: one for every finding and for every screen and state in the inventory. Look at each picture you cite.

${METHOD(a)}

${RETURN}`

  if (a.kind === 'ia') return `Task 2026-12-04-admin-panel, ${a.code}: ${a.title}

${READ_FIRST(a)}
 7. The menu the owner approved on 29 Nov: docs/uiux/admin-redesign-2026-11-29/ (README.md, SCREENS-BRIEF.md, PICTURES.md and the menu pictures) and issue #67 (gh api repos/smah1064/test/issues/67).

${WHY}
"More organized" is his third word and it is yours: things sit where people look for them, one thing has one name and one place, and the menu follows the order of the work and the roles. The dashboard has 24 menu screens in six groups, «المخزن» with nine parts, «الحسابات» with twelve, and six roles; several chats have added screens since he approved the menu.

What to do:
 A. The full tree as it is: every place a person can reach in the dashboard: menu groups → screens → tabs and parts → sub-tabs → panels that act as places (an order's panel, a job's panel, the product editor, an item's card). For each: its Arabic and English name everywhere it is written (the menu, the page title, the tab, buttons that lead to it, the phone's bottom bar, «المزيد», search results), the roles that see it, and the code that defines it (file:line). Check it on the running copy signed in as each role: six trees, and the phone's bottom bar and «المزيد» for each role.
 B. Depth and reach: for the 25 to 30 most common jobs across the roles (take them from the process maps), the taps from «اليوم» on a phone to the place where the job is done, and how many different places a person visits to finish it.
 C. Faults of organization, each with evidence: one thing in two places (name both and what differs); two things under one name or nearly the same name (for example a group and a screen both called «التسويق»; three screens about printers and workshops; three places about money boxes); a thing in a group it does not belong to (for example «المخزن» under «أدوات الإنتاج», «الإحصائيات» under «الطلبات», settings among daily parts); daily screens behind rare ones; groups in a different order from the work; names that do not say what is inside; a name that differs between the menu, the page title and the button that leads there; Arabic and English names that mean different things; strips of tabs too long for a phone. These examples are leads to test, not conclusions.
 D. For each role: what it sees and never needs; what it needs and is far away; whether the phone's bottom bar holds that role's most used screens.
 E. The menu he approved on 29 Nov against today's: what was added since, by which chat (git log on public/admin.html and the handoff documents), and where it was put.
 F. A card sort by reasoning: take every place and group it three ways (by the order of the work; by role; by object: orders, products, stock, money, people) and say which grouping keeps each role's jobs closest together.

Expected output: ${T}/study/${a.file} with:
 1. The six trees and the phone bars (compact), and the commit you studied.
 2. The names table: place | menu name (Arabic / English) | page title | other names in use | roles | file:line.
 3. The depth table: job | role | taps from «اليوم» | places visited.
 4. The findings table in the brief's exact shape, ids ${a.code}-01 and up. A change to the menu he approved on 29 Nov is allowed here and must be marked "changes what he approved (what, date, source)".
 5. What is well organized and must stay.
 6. Three candidate menus as text trees, labelled A, B and C (for example: by the order of the work; by role; the smallest change from today), each with the depth table recomputed, what it changes from what he approved, and its cost for the main chat. Do not pick the winner: the next phase does that.
 7. Questions only the owner can answer (at most five, yes/no, each with your recommendation).
Pictures: ${T}/shots/${a.id}/ (each role's menu at 1366; each role's bottom bar and «المزيد» at 360; the long tab strips).

${METHOD(a)}

Return: the report path; what you covered and could not; the number of findings by severity; your twelve most important findings (id and one line each); the five things that must stay; the depth table's worst ten rows as short lines (job, role, taps, places); the three candidate menus in two lines each; your questions for the owner; a five-line summary.`

  if (a.kind === 'roles') return `Task 2026-12-04-admin-panel, ${a.code}: ${a.title}

${READ_FIRST(a)}
 7. src/roles.js (what each role may see and do) and the handoff documents that describe these people's work (docs/handoff/main.md, warehouse.md, accounting.md, marketing.md, whichever apply).

${WHY}
Other specialists study the dashboard screen by screen. You study it person by person: "easier" is felt by one person across a whole day, moving between screens, and the trouble often lies between the screens.

What to do, for each role (${a.roles}):
 A. The day: from the process and the handoff documents, every job this person does in a day and in a week, with its trigger (how do they learn it is needed: a count on «اليوم», a WhatsApp message, a delivery at the door, a time of day?) and how often.
 B. Walk the whole day at the phone width (360 x 780), signed in as that role, in the order a real day brings it. For each job: the path (screen → tap → panel …), taps, screens, scrolls, fields typed, switches between screens, what must be remembered or copied from one screen to another, where a person would hesitate, what happens after a mistake, and how they know the job is finished and nothing else is waiting.
 C. The busy day: the same with ten times the work (thirty orders to send out, forty pieces back from a house at once). What gives way first: no way to act on several at once, a long scroll, no filter, no sort?
 D. Interruptions: a customer calls about an order in the middle of another job. How fast is the order found, and can the person get back to where they were (the phone's Back button, typed text kept or lost)?
 E. Hand-offs: where one role's job ends and another's begins, how the second person learns of it, and where work can fall between two people.
 F. The role's menu and «اليوم»: what they see and never use; what they use and is far away.
 G. Repeat each role's three most common jobs at 1366 x 800 and note what differs on a computer.

Expected output: ${T}/study/${a.file} with:
 1. For each role: the day (the jobs, their triggers, how often), and the commit you studied.
 2. The jobs table: job | role | trigger | path | taps | screens | fields typed | switches | must remember | the hard spot.
 3. The busy day and the interruptions.
 4. The hand-offs table: from | to | how the second learns | what can fall between.
 5. The findings table in the brief's exact shape, ids ${a.code}-01 and up, ordered by severity.
 6. What works well for each role and must stay.
 7. For each role: "the five changes that would save this person the most", each with the saving estimated from the jobs table.
 8. Questions only the owner can answer (at most five, yes/no, each with your recommendation).
Pictures: ${T}/shots/${a.id}/: the path of each job, picture by picture.

${METHOD(a)}

${RETURN}`

  return `Task 2026-12-04-admin-panel, ${a.code}: ${a.title}

${READ_FIRST(a)}
 7. The word tables the owner already approved or was shown: docs/uiux/work/2026-12-04-owner-questions/ux.md (today's tables), docs/uiux/reference/writing-guide.md, docs/accounting/glossary.md, docs/uiux/README.md (his wording rules), docs/no-inhouse/plan.md (the words of 3 Dec), and section 7 of the earlier study.

${WHY}
"One thing has one name" is part of "more organized", and unclear words are a large part of "not easy". The owner has given wording rules several times, and the dashboard's texts were written by several chats.

What to do:
 A. Gather every dashboard text, Arabic and English: the dashboard's i18n files (public/js/i18n-admin*.js and any other file the dashboard loads), texts written straight into public/admin.html and public/js/admin*.js, and messages the server sends to dashboard screens (src/). Count them.
 B. The vocabulary. For each thing the dashboard speaks of (order; piece or item; job; design; printer, workshop, house; supplier; blank; production supply; packaging; returned ready-made piece; stock item; place or shelf; customer; team member; role; Management; payment or transfer; receipt; bill, invoice; expense; cash box; approval; review; gather; pack; ship; deliver; problem; return; refund; credit; coupon; and the rest you find): every word used for it in Arabic and in English, with counts and two examples (key and file:line). Mark the one to keep: the owner's rules first, then the tables he approved, then the most used.
 C. Rule-breakers, each with key and file:line: «مورد» or "supplier" for a printer or workshop; «مطبعة» alone where workshops are meant too; plain «خامات» or "materials" covering blanks and production supplies together; «صاحب الموقع» or "site owner" where «الإدارة» is meant; «الزبون»; «المتجر»; «محل»; anything that offers cash on delivery; anything that says we print in house; Western digits inside Arabic texts where the rest uses Arabic digits, or the reverse. Whatever #254 to #260 already cover goes in a separate "already sent" list, not raised again.
 D. Clarity: button labels that do not say what will happen; two labels for one action; one label for two actions; confirmations that do not name what will be lost; error messages that do not say what to do next; English left in the Arabic interface and Arabic left in the English one; ids, codes and field names shown to people. On the running copy, measure the thirty longest button and tab texts at 360 px: do they fit on one line?
 E. The texts of the states (empty, loading, error, success, no permission): are they there, do they say the next step, and are they said the same way everywhere?

Expected output: ${T}/study/${a.file} with:
 1. The counts, and the commit you studied.
 2. The glossary: thing | Arabic word to keep | English word to keep | other words in use (with counts) | why this one (rule, approved table, or most used: with its source).
 3. The rule-breakers table.
 4. The findings table in the brief's exact shape, ids ${a.code}-01 and up (mostly wording, rename and standardize).
 5. The thirty longest texts measured at 360.
 6. What reads well and must stay.
 7. Questions only the owner can answer (at most five, yes/no, each with your recommendation), after checking the tables he already approved today.
Pictures: ${T}/shots/${a.id}/ for the texts that do not fit and for each kind of unclear message.

${METHOD(a)}

Return: the report path; what you covered and could not; the number of findings by severity; your twelve most important findings (id and one line each); the five things that must stay; the ten things with the most different names, as short lines (thing: the words in use); your questions for the owner; a five-line summary.`
}

function checkPrompt(a) {
  const own = `your own copy of the data (cp -r ${GOLDEN} ${SCRATCH}/${a.id}-check/data) and your own server (PREVIEW_LOCK=off PORT=${a.port + 40} DATA_DIR=${SCRATCH}/${a.id}-check/data ADMIN_PASSWORD=pw node server.js, from /home/user/test)`
  const walk = a.kind === 'words'
    ? ` 1. Re-derive at least 25 of its counts and every rule-breaker row from the code (grep; open each file:line). Is the text really there, on a dashboard screen, with that meaning? Mark each: holds / weak (true but overstated) / wrong / not checked.
 2. For every "word to keep" in the glossary: is it what the owner's rules and the tables he approved say (docs/uiux/work/2026-12-04-owner-questions/ux.md and owner-decisions.md, docs/uiux/README.md, CLAUDE.md, docs/accounting/glossary.md)? A glossary choice that goes against a word he approved is the most serious error.`
    : ` 1. Re-walk, on ${own}, every high-severity finding and at least fifteen others spread across the screens (all of them if there are fewer): open the screen as the role named, do the steps with real clicks and taps, and look at the picture cited. Is it true, as described, for the roles named? Mark each: holds / weak (true but overstated, or only in one state) / wrong / not checked.
 2. Re-count four rows of its jobs or depth table (taps, screens, fields) and five rows of its measurements, if it has them.`
  return `Task 2026-12-04-admin-panel, check of ${a.code} (${a.id}): ${a.title}

Read first: ${T}/brief.md; the report ${T}/study/${a.file} and the pictures it cites in ${T}/shots/${a.id}/; ${T}/lab/README.md and accounts.md (the test data and the local sign-ins); the ledgers ${T}/study/ledger-history.md and ledger-inflight.md (their first line says "Checked and corrected" once they are final: if they are missing or not yet corrected, say so in your record and go to the sources yourself: brief.md rule 2, CLAUDE.md, docs/uiux/work/2026-12-04-owner-questions/owner-decisions.md, the issues); ${T}/study/process.md if it exists.

Why: every finding in this report may become a before-and-after picture in front of the owner. Earlier today a study raised things he had already approved as faults, and a picture sheet reached him with cards that claimed more than they showed. Your check is what stops that happening again. Treat the report as unproven until the running copy and the record agree with it.

What to do:
${walk}
 3. Sort EVERY finding against the record: clear (never decided) / changes-approved (he approved the thing it would change: say what, when and where; allowed, but it must be marked) / already-sent (in #251, #254 to #260 or another open issue: which) / duplicate (of which finding) / collides (with work in flight: which chat, which stage) / breaks-rule (the proposal breaks an owner rule: which). Compare with the report's own "changes what he approved?" column: a wrong "no" there is the most serious error.
 4. Hunt for what it missed. ${a.kind === 'words' ? 'Take three i18n files it cites least and read them through; list unclear, inconsistent or rule-breaking texts it did not raise.' : `Open every screen of its subject yourself at 360 and 1366 as each role (${a.roles}) and list the parts, states, dialogs, roles or jobs the report does not mention, and the problems you see that it did not raise.`} Write each as a ready row for its findings table (ids ${a.code}-C01 and up) with your own evidence (pictures in ${T}/shots/${a.id}/, file names starting with check-).
 5. Read its proposals as the owner's rules would: does any bring back cash on delivery, assume printing in house, call a printer or workshop a supplier, mix blanks with production supplies, put buttons on the two protected accounts, make something without a customer's order, or ask for a new look?
Do not edit the report. Write your record to ${T}/study/verify/${a.id}.md: the verdict; a table of every finding (id | evidence: holds, weak, wrong or not checked | decision | source | note); the recounts; the missed parts and your new rows; what you could not check. Write the same table as JSON to ${T}/study/verify/${a.id}.json: an array of objects with the keys id, evidence, decision, source, note. ${a.kind === 'words' ? '' : 'Stop your server and close your browser when you finish.'}

Constraints: write only ${T}/study/verify/${a.id}.md, ${T}/study/verify/${a.id}.json and pictures named check-* in ${T}/shots/${a.id}/. The rules in brief.md apply (no edits to src/, public/ or the reference files; no commit, push or posting; never the live site; no paid tools; never an invitation code or link in a record or picture).

Return: the verdict (reliable / reliable after corrections / unreliable); the record path; how many findings you tested and how many were wrong and how many weak; how many are changes-approved, already-sent, collide or break a rule; what was missed (short lines) and how many new rows you wrote; the corrections the report needs, one line each; a short summary.`
}

function fixPrompt(a, critic) {
  return `Task 2026-12-04-admin-panel, corrections to ${a.code} (${a.id}): ${a.title}

Read ${T}/brief.md, the report ${T}/study/${a.file}, the checker's record ${T}/study/verify/${a.id}.md (verdict: ${critic.verdict}), and ${T}/lab/README.md and accounts.md. You may run your own copy: cp -r ${GOLDEN} ${SCRATCH}/${a.id}-fix/data, then PREVIEW_LOCK=off PORT=${a.port + 80} DATA_DIR=${SCRATCH}/${a.id}-fix/data ADMIN_PASSWORD=pw node server.js from /home/user/test (60 s waits; real clicks and taps; stop it when you finish).

The report is the evidence the designers will draw the owner's proposal from, so it must end up true and complete. Do this:
 1. Each finding the checker marked wrong or weak: test it again yourself. If the checker is right, correct the row, or move it to a "Withdrawn" list at the end with the reason. If you find the checker wrong, keep the row and put it in a short "Disputed" list with your evidence.
 2. For every finding, set the "changes what he approved?" column from the checker's decision and its source. Findings that are already sent or duplicates move to a "Not raised again" list with the issue or finding number. A proposal that breaks an owner rule is rewritten so that it does not, or withdrawn.
 3. Fill the gaps the checker named: go to the parts, states, roles or jobs that were missed, study them the way the report's sections do, and add them (inventory rows, measurements, jobs, findings with ids continuing the sequence, pictures in ${T}/shots/${a.id}/). Add the checker's new rows once you have confirmed each one.
 4. Correct the recounted numbers.
 5. Update the summary and the order of the findings, and add this as the report's first line: "Checked and corrected on 4 Dec 2026 (record: study/verify/${a.id}.md)".

Constraints: write only ${T}/study/${a.file} and ${T}/shots/${a.id}/. The rules in brief.md apply.

Return: the report path; the number of findings by severity after correction; how many you withdrew, added and moved to "not raised again"; what you dispute; the twelve most important findings now (id and one line each); the five things that must stay; the jobs counted as short lines (job, role, taps, screens); the questions for the owner; what is still open or unchecked; a five-line summary.`
}

const AUDIT_SCHEMA = {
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
const CHECK_SCHEMA = {
  type: 'object',
  properties: {
    verdict: { type: 'string', enum: ['reliable', 'reliable after corrections', 'unreliable'] },
    recordPath: { type: 'string' },
    tested: { type: 'number' },
    wrong: { type: 'number' },
    weak: { type: 'number' },
    changesApproved: { type: 'number' },
    alreadySent: { type: 'number' },
    collides: { type: 'number' },
    breaksRule: { type: 'number' },
    missed: { type: 'array', items: { type: 'string' } },
    newRows: { type: 'number' },
    corrections: { type: 'array', items: { type: 'string' } },
    summary: { type: 'string' },
  },
  required: ['verdict', 'recordPath', 'tested', 'wrong', 'weak', 'missed', 'corrections', 'summary'],
}
const FIX_SCHEMA = {
  type: 'object',
  properties: {
    reportPath: { type: 'string' },
    high: { type: 'number' },
    medium: { type: 'number' },
    low: { type: 'number' },
    withdrawn: { type: 'number' },
    added: { type: 'number' },
    notRaisedAgain: { type: 'number' },
    disputed: { type: 'array', items: { type: 'string' } },
    top: { type: 'array', items: { type: 'string' } },
    mustStay: { type: 'array', items: { type: 'string' } },
    jobs: { type: 'array', items: { type: 'string' } },
    questions: { type: 'array', items: { type: 'string' } },
    stillOpen: { type: 'array', items: { type: 'string' } },
    summary: { type: 'string' },
  },
  required: ['reportPath', 'high', 'medium', 'low', 'top', 'summary'],
}

const unknown = WANT.filter(id => !AREAS[id])
if (unknown.length) log(`Unknown area ids skipped: ${unknown.join(', ')}`)
const items = WANT.filter(id => AREAS[id]).map(id => ({ id, ...AREAS[id] }))
if (!items.length) return { error: 'no area ids given in args.ids', known: Object.keys(AREAS) }
log(`Areas: ${items.map(a => a.code).join(', ')} on ${GOLDEN}`)

const clip = (arr, n) => (arr || []).slice(0, n)

const results = await pipeline(
  items,
  a => agent(auditPrompt(a), { label: `audit:${a.code}`, phase: 'Audit', schema: AUDIT_SCHEMA, agentType: 'uiux-ux-designer' }),
  (audit, a) => {
    if (!audit) return null
    return agent(checkPrompt(a), { label: `check:${a.code}`, phase: 'Check', schema: CHECK_SCHEMA, agentType: 'uiux-qa-reviewer' })
      .then(critic => ({ audit, critic }))
  },
  (pair, a) => {
    if (!pair) return null
    const { audit, critic } = pair
    const base = { code: a.code, id: a.id, reportPath: audit.reportPath, notCovered: clip(audit.notCovered, 8) }
    if (!critic) return { ...base, state: 'audited, not checked', high: audit.high, medium: audit.medium, low: audit.low, top: clip(audit.top, 12), mustStay: clip(audit.mustStay, 5), jobs: clip(audit.jobs, 12), questions: clip(audit.questions, 5), summary: audit.summary }
    const check = { verdict: critic.verdict, tested: critic.tested, wrong: critic.wrong, weak: critic.weak, changesApproved: critic.changesApproved || 0, alreadySent: critic.alreadySent || 0, collides: critic.collides || 0, breaksRule: critic.breaksRule || 0, missed: clip(critic.missed, 8), newRows: critic.newRows || 0 }
    return agent(fixPrompt(a, critic), { label: `correct:${a.code}`, phase: 'Correct', schema: FIX_SCHEMA, agentType: 'uiux-ux-designer' })
      .then(fix => {
        if (!fix) return { ...base, state: 'checked, corrections not applied', check, corrections: clip(critic.corrections, 12), high: audit.high, medium: audit.medium, low: audit.low, top: clip(audit.top, 12), mustStay: clip(audit.mustStay, 5), jobs: clip(audit.jobs, 12), questions: clip(audit.questions, 5), summary: audit.summary }
        return { ...base, state: 'checked and corrected', check, high: fix.high, medium: fix.medium, low: fix.low, withdrawn: fix.withdrawn || 0, added: fix.added || 0, notRaisedAgain: fix.notRaisedAgain || 0, disputed: clip(fix.disputed, 6), top: clip(fix.top, 12), mustStay: clip(fix.mustStay, 5), jobs: clip(fix.jobs, 12), questions: clip(fix.questions, 5), stillOpen: clip(fix.stillOpen, 8), summary: fix.summary }
      })
  }
)

const missing = items.filter((a, i) => !results[i]).map(a => a.code)
if (missing.length) log(`Areas whose audit did not finish: ${missing.join(', ')}`)
return { golden: GOLDEN, areas: results.filter(Boolean), missing }
