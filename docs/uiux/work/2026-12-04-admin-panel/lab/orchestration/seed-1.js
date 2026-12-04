export const meta = {
  name: 'admin-seed-1',
  description: 'Admin panel study: build the first seeded test data on a local copy (people for the six roles, printers and workshops, orders at every stage), with a re-runnable script and a check',
  phases: [
    { title: 'Seed', detail: 'a re-runnable script builds the data through the local copy of the dashboard; a check proves each state exists' },
  ],
}

const T = 'docs/uiux/work/2026-12-04-admin-panel'
const SCRATCH = '/tmp/claude-0/s/648517087483/scratchpad/admin'

const SEED_SCHEMA = {
  type: 'object',
  properties: {
    goldenPath: { type: 'string' },
    readmePath: { type: 'string' },
    accountsPath: { type: 'string' },
    scriptPath: { type: 'string' },
    loadsOk: { type: 'boolean' },
    states: {
      type: 'array',
      items: {
        type: 'object',
        properties: { state: { type: 'string' }, orders: { type: 'string' } },
        required: ['state', 'orders'],
      },
    },
    couldNot: { type: 'array', items: { type: 'string' } },
    directEdits: { type: 'array', items: { type: 'string' } },
    notes: { type: 'string' },
  },
  required: ['goldenPath', 'readmePath', 'accountsPath', 'loadsOk', 'states', 'couldNot', 'notes'],
}

phase('Seed')
const out = await agent(`Task 2026-12-04-admin-panel, seed 1: the first golden test data for the dashboard study

Read first: ${T}/brief.md (the task, the rules, how the dashboard is run locally). Then docs/uiux/lab/README.md and its scripts (shop.js, lab.js, seed-more.js, example-review.js: how the earlier reviews seeded a local copy through the site's own API), docs/no-inhouse/plan.md (how the work flows: everything is made at a printer or workshop and comes back to us), src/roles.js, and docs/uiux/work/2026-12-04-site-study/ux-admin.md section 2 (which journeys an earlier specialist managed to walk and which states it could not reach).

Objective: up to twenty specialists will study every dashboard screen on copies of this data. They need every state to exist at least once, with realistic Egyptian test content, so that no screen is empty and every journey can be walked. Build it with a re-runnable script that uses the site's own API and dashboard routes wherever possible, so the same data can be rebuilt later. A second seed will add the warehouse, the money screens and marketing on top of yours: leave it a clean base.

Where: the data folder is ${SCRATCH}/golden-1 (start from empty, or from a copy of /tmp/claude-0/s/648517087483/scratchpad/data-admin, which holds a few orders from an earlier study: your choice, say which). Your server: PREVIEW_LOCK=off PORT=4400 DATA_DIR=${SCRATCH}/golden-1 ADMIN_PASSWORD=pw node server.js, from /home/user/test.

What the data must hold (breadth before volume; each line at least once):
 People: one team member for each role in src/roles.js (Management, besides the two protected accounts in src/owners.js; Finance; Operations; Catalogue; the storekeeper; Marketing), each with a local password; one more who has not set a password yet (a set-up link waiting); one turned off.
 Customers: about eight with accounts (two with wallet credit, if the site has it) and some guests. Made-up Egyptian names, obviously fake phone numbers and addresses. Never a real person's details.
 Printers and workshops: at least four houses of different kinds (for example a DTF printer, a paper print house, a CNC or laser workshop, an embroidery workshop), each with the products it makes; prices set for some; one with unpriced work.
 Orders, about 25 to 30, so that each of these exists at least once:
  - waiting for payment with no screenshot; waiting with a transfer screenshot sent; paid less than due; paid more than due (the case that goes to approval, if it exists); a payment marked as not arrived;
  - paid and waiting in «المراجعة»: a customer's own upload, and a ready design; one where changes were asked from the customer; one approved;
  - waiting to be sent to a printer or workshop; sent, and at each step the job card offers; at a workshop; one late (past its agreed day); one express;
  - back with us and waiting for the check; checked fine; a piece with a problem, and one sent again to be redone;
  - gathered on a shelf; ready to ship; shipped; delivered;
  - cancelled; refunded; a delivered order with a customer's problem reported (so «مشاكل العملاء» is not empty);
  - one order with eight pieces at mixed stages; one biggest-case print job (for example a booklet with many pages and 100 copies); a gift order; a UV DTF wrap with «لزقها لي»; an embroidered piece; pieces that go on a DTF film (so «فيلم DTF» is not empty); an order with a discount code, if codes can be made; an order with a customer's note.
 Administration: a few requests waiting for Management in «الموافقات» and a few already decided; activity-log lines from several people; two rights (take-down) requests, one open and one closed; a customer's design upload waiting, if that exists; invitations in «الافتتاح الخاص» (made-up people); one backup made.
 Catalogue: leave the default products; make one product unavailable and one with a changed price, through the dashboard's own routes.
Dates: where a state needs a date in the past (a late job, an older order) and the API will not set it, you may edit the local data file directly with the server stopped. List exactly what you edited.

Deliverables, in ${T}/lab/:
 - seed-1.js: re-runnable, node seed-1.js <port> against a fresh local server.
 - check-golden.js: signs in as each role and prints, for each state above, the order codes in it; exits with an error on a missing state.
 - README.md: how to copy the data and start a server; a table of what the data holds (state, order codes, the house, the customer); what could not be made and why; what you edited directly.
 - accounts.md: the local sign-in for each role (name, password, role). Local test values only, marked as such.
The data folder itself stays at ${SCRATCH}/golden-1 (not in the repository). When you finish: stop your server; start it once more on a COPY of the folder and open the dashboard as Management and as Operations (a headless browser, one screenshot each to ${SCRATCH}/seed-1/) to prove it loads and the lists are full; stop it.

Time: aim to finish in about 25 minutes of work. If a state is expensive to reach, skip it and list it under "could not be made" rather than run long.

Constraints: the rules in brief.md apply. Never edit src/ or public/. Never touch the live site. No paid tools. Do not commit, push or post anything. Write only inside ${T}/lab/ and ${SCRATCH}/.

Return: the golden data path; the README, accounts and script paths; whether the copy loaded for both roles; the table of states and order codes; what could not be made; what you edited directly; and notes for the second seed (warehouse, money, marketing).`, { label: 'seed-1', phase: 'Seed', schema: SEED_SCHEMA })

return out
