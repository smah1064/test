export const meta = {
  name: 'admin-seed-2',
  description: 'Admin panel study: build the final seeded test data on top of the first (the warehouse, the money screens, suppliers and bills, marketing), with a re-runnable script, a check, and proof that no screen is empty',
  phases: [
    { title: 'Seed', detail: 'warehouse, books, bills and payments, marketing and coupons added through the local copy of the dashboard' },
    { title: 'Prove', detail: 'a second specialist opens every warehouse, money and marketing screen on a copy and lists what is still empty' },
    { title: 'Fill', detail: 'what was found empty is added, and the final data folder is published' },
  ],
}

const T = 'docs/uiux/work/2026-12-04-admin-panel'
const SCRATCH = '/tmp/claude-0/s/648517087483/scratchpad/admin'

const SEED_SCHEMA = {
  type: 'object',
  properties: {
    workPath: { type: 'string' },
    readmePath: { type: 'string' },
    scriptPath: { type: 'string' },
    loadsOk: { type: 'boolean' },
    holds: { type: 'array', items: { type: 'string' } },
    emptyScreens: { type: 'array', items: { type: 'string' } },
    couldNot: { type: 'array', items: { type: 'string' } },
    directEdits: { type: 'array', items: { type: 'string' } },
    notes: { type: 'string' },
  },
  required: ['workPath', 'readmePath', 'loadsOk', 'holds', 'emptyScreens', 'couldNot', 'notes'],
}
const PROVE_SCHEMA = {
  type: 'object',
  properties: {
    screensOpened: { type: 'number' },
    empty: { type: 'array', items: { type: 'string' } },
    thin: { type: 'array', items: { type: 'string' } },
    broken: { type: 'array', items: { type: 'string' } },
    missingStates: { type: 'array', items: { type: 'string' } },
    summary: { type: 'string' },
  },
  required: ['screensOpened', 'empty', 'thin', 'broken', 'missingStates', 'summary'],
}
const FINAL_SCHEMA = {
  type: 'object',
  properties: {
    goldenPath: { type: 'string' },
    published: { type: 'boolean' },
    readmePath: { type: 'string' },
    added: { type: 'array', items: { type: 'string' } },
    stillEmpty: { type: 'array', items: { type: 'string' } },
    couldNot: { type: 'array', items: { type: 'string' } },
    notes: { type: 'string' },
  },
  required: ['goldenPath', 'published', 'readmePath', 'stillEmpty', 'couldNot', 'notes'],
}

const WANTED = ` Warehouse («المخزن», nine parts):
  - Places and shelves (several; nested if the screen allows it).
  - 25 to 40 items across the three kinds the owner keeps apart: blanks «خامات سادة» (blank T-shirts in several colours and sizes, blank mugs, plain glass and the like), production supplies «مستلزمات إنتاج» (threads, paper rolls, DTF film, ink and the like), packaging «تغليف» (boxes, bags, tape). Some under their minimum, one at zero, one with no place, one with a long name. Never a ready-made piece added by hand (the owner's rule).
  - At least three suppliers (sellers of blanks, supplies and packaging), kept apart from the printers and workshops.
  - Receiving: one delivery received in full, one in part, one with a wrong quantity or damage if the screen has it.
  - Issue: to an order or job, and to waste.
  - Hand-over of blanks and supplies to a printer or workshop for jobs that are out, and something handed back.
  - Counts: the first full count (finished, with differences), and one count still open; a difference waiting for approval if that exists.
  - The shopping list with several lines; one line turned into a purchase if the screen allows.
  - QR labels made for some items and places.
  - A returned ready-made piece waiting for Management's decision (a delivered order's piece the customer sent back); one decided "kept" and one "waste" if both can be made; a kept piece filling a matching paid order or going as a gift if the screen allows.
  - Reports with content.
 Money («الحسابات», «الخزنة والبنوك»):
  - The books started: the set-up done with made-up opening balances; the cash box, the bank, Vodafone Cash and InstaPay, with moves between them.
  - Expenses of several kinds across two months; receipts; cheques (issued, received, cleared, and returned if that exists); a payroll run for the team; partners and assets (money put in, money taken out, one asset).
  - Delivery and payment settings filled with made-up, obviously fake details.
  - Prices and costs: costs set for several products, one product with no cost.
 Suppliers, printers and workshops («الموردين والمطابع والورش»):
  - Purchase bills from suppliers, one for each kind (blanks, production supplies, packaging): one unpaid, one part-paid, one paid; a return or a discount.
  - For the houses: a price list each; jobs done, so that we owe them; a house's invoice matched against its jobs (one that agrees, one that differs); payments to houses; a house's mistake charged to the house if the screen has it.
  - The bill reader only if it works on the local copy with no key and no outside service; otherwise skip it and say so.
 Marketing («التسويق», «الكوبونات»):
  - Whatever feeds each part of «التسويق» (visits from different sources, carts, abandoned carts, messages, campaigns, occasions), made by visiting the local shop pages or through the site's own routes.
  - Coupons: a percentage, a fixed amount, one expired, one used up, one turned off; orders that used one.
 And anything the first seed listed as "could not be made" that you can make now.
 Dates: spread the records over the last 60 days so that charts and reports have a shape. Where the site will not set a date, you may edit the local data files with the server stopped; list exactly what you edited.`

phase('Seed')
const seeded = await agent(`Task 2026-12-04-admin-panel, seed 2: the final test data (warehouse, money, suppliers and bills, marketing)

Read first: ${T}/brief.md (the task and the rules); ${T}/lab/README.md, accounts.md, seed-1.js and check-golden.js (what the first seed built, how, and its notes for you); then how these parts of the business work: docs/handoff/warehouse.md and docs/warehouse/, docs/blanks-supplies/, docs/handoff/accounting.md and docs/accounting/ (how-it-works.md, stages.md, glossary.md), docs/handoff/marketing.md and docs/marketing/, docs/no-inhouse/plan.md section 3; and ${T}/study/process-stock.md and process-money.md if they exist (they list the states and exceptions of stock and money: seed every one you can).

Objective: the first seed built the people, the printers and workshops, and orders at every stage. Eight more specialists will now study the warehouse, the money screens, what we owe, and marketing; on the first seed's data those screens are mostly empty, and an empty screen cannot be judged. Add what makes every part of them full and every journey walkable.

Where: work on a copy: cp -r ${SCRATCH}/golden-1 ${SCRATCH}/golden-2-work, then PREVIEW_LOCK=off PORT=4401 DATA_DIR=${SCRATCH}/golden-2-work ADMIN_PASSWORD=pw node server.js from /home/user/test. Never write to ${SCRATCH}/golden-1 itself: other specialists are copying it right now. Do not create ${SCRATCH}/golden: a later step publishes it.

What the data must hold (breadth before volume; each line at least once):
${WANTED}

Deliverables, in ${T}/lab/:
 - seed-2.js: re-runnable (node seed-2.js <port>) against a server started on a fresh copy of golden-1, using the site's own routes wherever it can.
 - check-golden.js extended: for each line above it prints what holds it and where to see it, and exits with an error when one is missing (keep the first seed's checks working).
 - README.md updated: one table for the whole data (what, where to see it, as which role), what could not be made and why, what you edited directly, how to copy the data and start a server.
 - accounts.md updated if you added people.
Proof before you return: stop your server, start one on a fresh COPY of ${SCRATCH}/golden-2-work, and take one picture at 1366 px of each part of «المخزن», each part of «الحسابات», «الموردين والمطابع والورش», «الخزنة والبنوك», «التسويق» and «الكوبونات», signed in as the role that owns it, into ${SCRATCH}/seed-2/. Look at every picture. List any screen that is still empty. Stop the server.

Time: about 35 minutes of work. Skip what is expensive to reach and list it, rather than run long.

Constraints: the rules in brief.md apply. Never edit src/ or public/. Never the live site. No paid tools and no outside services. No real people's details: made-up names, obviously fake numbers. Do not commit, push or post. Write only inside ${T}/lab/ and ${SCRATCH}/.

Return: the work folder's path; the README and script paths; whether the copy loaded; what the data now holds, as short lines (what: where to see it); screens still empty; what could not be made; what you edited directly; notes.`, { label: 'seed-2', phase: 'Seed', schema: SEED_SCHEMA })

if (!seeded) return { error: 'seed 2 did not finish', goldenPath: null }

phase('Prove')
const proof = await agent(`Task 2026-12-04-admin-panel, proof of the final test data

Read first: ${T}/brief.md, then ${T}/lab/README.md and accounts.md (what the test data is said to hold, and the local sign-ins).

Eight specialists are about to study the warehouse, the money screens, what we owe and marketing on copies of this data. If a screen is empty or a journey cannot be walked, their study of it is worthless and nobody will notice until the owner asks. Find the holes now.

Do: cp -r ${SCRATCH}/golden-2-work ${SCRATCH}/seed-2-proof/data, then PREVIEW_LOCK=off PORT=4402 DATA_DIR=${SCRATCH}/seed-2-proof/data ADMIN_PASSWORD=pw node server.js from /home/user/test (60 s waits; real clicks). As the role that owns each screen, open EVERY part of «المخزن» (all nine), EVERY part of «الحسابات» (all twelve), «الموردين والمطابع والورش» (the list, one supplier, one house, a bill, a payment, invoice matching), «الخزنة والبنوك», «التسويق» (every part), «الكوبونات», and also «اليوم» for the storekeeper, Finance and Marketing. For each: is there content? Is it enough to judge the screen (several rows, more than one state)? Does anything fail to load? Then hold the README's table against what you see: which states it claims are not really there? And which of these are missing altogether: an item under its minimum; a delivery received in part; a hand-over to a house and something back; a finished count with differences; an open count; a returned ready-made piece waiting for Management; a purchase bill unpaid, part-paid and paid; a house's invoice that differs from its jobs; a cheque in more than one state; a payroll run; coupons in several states; marketing parts with numbers.
Take a picture of each empty or thin screen into ${SCRATCH}/seed-2-proof/. Change nothing in ${SCRATCH}/golden-2-work. Stop your server when you finish.

Constraints: write only inside ${SCRATCH}/seed-2-proof/. The rules in brief.md apply.

Return: how many screens and parts you opened; the empty ones; the thin ones (content, but not enough to judge: say what is missing); anything broken; the states missing from the list above; a short summary.`, { label: 'prove', phase: 'Prove', schema: PROVE_SCHEMA, agentType: 'uiux-qa-reviewer' })

const holes = proof ? [...proof.empty, ...proof.thin, ...proof.missingStates] : []
log(proof ? `Proof: ${proof.screensOpened} screens opened; ${proof.empty.length} empty, ${proof.thin.length} thin, ${proof.missingStates.length} states missing` : 'The proof step did not finish: publishing the data as seeded')

phase('Fill')
const final = await agent(`Task 2026-12-04-admin-panel, seed 2, last step: fill the holes and publish the final test data

Read ${T}/brief.md, then ${T}/lab/README.md, accounts.md, seed-2.js and check-golden.js.

${holes.length ? `A second specialist opened every warehouse, money and marketing screen on a copy of ${SCRATCH}/golden-2-work and found these holes:
${holes.map(h => ' - ' + h).join('\n')}
${proof.broken.length ? `It also saw these failing to load (find out whether the data or the site is at fault; if it is the site, leave it and note it):\n${proof.broken.map(h => ' - ' + h).join('\n')}` : ''}
Add what is missing: start a server on the work folder (PREVIEW_LOCK=off PORT=4401 DATA_DIR=${SCRATCH}/golden-2-work ADMIN_PASSWORD=pw node server.js from /home/user/test), make each missing thing through the site's own routes (or, for dates only, by editing the data files with the server stopped), add the same steps to seed-2.js and the checks to check-golden.js, and update the README table. Spend at most about 15 minutes; what cannot be made goes in the README under "could not be made".` : 'The proof step found no holes (or did not run). Run check-golden.js once against a server on the work folder to confirm.'}

Then publish: stop every server of yours; cp -r ${SCRATCH}/golden-2-work ${SCRATCH}/golden.tmp; mv ${SCRATCH}/golden.tmp ${SCRATCH}/golden (so the folder never exists half-written; if ${SCRATCH}/golden already exists, stop and report it instead of overwriting). Start a server once on a COPY of ${SCRATCH}/golden (port 4401) to confirm it loads as the storekeeper and as Finance, then stop it. Put the final path and today's date at the top of the README: "Final golden data: ${SCRATCH}/golden (copy it; never run on it)".

Constraints: the rules in brief.md apply. Never edit src/ or public/. No paid tools, no outside services, no real people's details. Do not commit, push or post. Write only inside ${T}/lab/ and ${SCRATCH}/.

Return: the final data path; whether it was published and loads; the README path; what you added, as short lines; what is still empty; what could not be made; notes for the specialists who will use it.`, { label: 'fill-publish', phase: 'Fill', schema: FINAL_SCHEMA })

return {
  goldenPath: final ? final.goldenPath : null,
  published: final ? final.published : false,
  readmePath: final ? final.readmePath : seeded.readmePath,
  holds: seeded.holds.slice(0, 40),
  proof: proof ? { screensOpened: proof.screensOpened, empty: proof.empty, thin: proof.thin, broken: proof.broken, missingStates: proof.missingStates } : null,
  added: final ? (final.added || []).slice(0, 20) : [],
  stillEmpty: final ? final.stillEmpty : (proof ? proof.empty : seeded.emptyScreens),
  couldNot: final ? final.couldNot : seeded.couldNot,
  directEdits: seeded.directEdits || [],
  notes: final ? final.notes : seeded.notes,
}
