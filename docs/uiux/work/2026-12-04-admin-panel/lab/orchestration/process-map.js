export const meta = {
  name: 'admin-process-map',
  description: 'Admin panel study: map how the work really flows (orders, stock, money), check each map against the code and the owner decisions, merge them, and draw the process for the owner to confirm',
  phases: [
    { title: 'Map', detail: 'three mappers: order to delivery, stock and purchasing, money and control' },
    { title: 'Check', detail: 'a critic tries to refute each map against the code and the owner decisions' },
    { title: 'Merge', detail: 'one process document with the corrections applied and the open questions' },
    { title: 'Draw', detail: 'a phone-readable picture of the process for the owner' },
    { title: 'QA', detail: 'verdict on the picture; fixes go back to the specialist until it passes' },
  ],
}

const T = 'docs/uiux/work/2026-12-04-admin-panel'
const SCRATCH = '/tmp/claude-0/s/648517087483/scratchpad/admin'
const SEED = '/tmp/claude-0/s/648517087483/scratchpad/data-admin'

const MAPPERS = [
  {
    id: 'order', port: 4440, title: 'from a customer\'s order to delivery, and after',
    focus: 'From a customer\'s order to delivery and after it: the order is placed; the prepayment (a Vodafone Cash or InstaPay transfer, the screenshot, Finance confirming it; the amount is less, more, missing, never arrives; the hold on an unpaid order and how it lapses); the design review (a customer\'s own upload, a ready design, changes asked from the customer, the proof and its approval); the work is sent to a printer or workshop (which house makes which product, how it is sent, WhatsApp, the agreed day; one piece or many; pieces that go on a DTF film); the house\'s steps; the piece comes back to us; our check (fine, or a problem: who pays for the redo, how it is sent again); the one handwork at our place («لزقها لي»: sticking a UV DTF wrap on its glass at packing); gathering an order\'s pieces on a shelf; packing; shipping; delivered; and after delivery: a customer\'s problem, a returned piece (a returned ready-made piece and Management\'s decision: kept or waste), a refund, a cancel at each stage, a gift order, an express order. Include what the customer sees and is told at each step (the order page, messages) only as far as it changes what the team must do.',
  },
  {
    id: 'stock', port: 4441, title: 'stock and purchasing',
    focus: 'Stock and purchasing: the three kinds (blanks «خامات سادة», production supplies «مستلزمات إنتاج», packaging «تغليف») and returned ready-made pieces; who provides the blank for each product (us or the house); buying from a supplier (the shopping list, the purchase bill, receiving, places and shelves, QR labels); handing blanks and supplies to a printer or workshop for a job and what comes back from it; issuing for packing; counts (the first full count, routine counts, differences); waste; minimum levels and how they feed the shopping list; a returned item arriving and Management deciding; what the storekeeper may and may not do (the ticks in «الفريق والصلاحيات»); how stock is tied to an order\'s pieces and jobs, and to the books (which accounts, as far as the screens and documents say).',
  },
  {
    id: 'money', port: 4442, title: 'money and control',
    focus: 'Money and control: a customer\'s prepayment from the transfer to the confirmed payment and where it lands (cash box, bank, Vodafone Cash, InstaPay), wallet credit and coupons, refunds; what we owe printers and workshops (a job\'s price, a house\'s price list, unpriced work, the house\'s invoice and matching it, paying a house, a house\'s mistake charged to the house) and what we owe suppliers (bills, payments, statements); expenses, receipts, cheques, payroll, partners and assets; the books (set-up and opening balances, the day\'s close, reports) and the quick views («الأرباح والطلبات», «الإحصائيات»); and the controls around all of it: who can do what (roles and permissions), what needs Management\'s approval («الموافقات»: how it is asked, shown and answered), the activity log, the two protected Management accounts, team set-up.',
  },
]

const MAP_SCHEMA = {
  type: 'object',
  properties: {
    path: { type: 'string' },
    summary: { type: 'string' },
    steps: { type: 'number' },
    things: { type: 'number' },
    exceptions: { type: 'number' },
    differences: { type: 'array', items: { type: 'string' } },
    questions: { type: 'array', items: { type: 'string' } },
    notChecked: { type: 'array', items: { type: 'string' } },
  },
  required: ['path', 'summary', 'differences', 'questions'],
}

const CRITIC_SCHEMA = {
  type: 'object',
  properties: {
    verdict: { type: 'string', enum: ['holds', 'holds after corrections', 'unreliable'] },
    recordPath: { type: 'string' },
    checked: { type: 'number' },
    held: { type: 'number' },
    wrong: { type: 'number' },
    missing: { type: 'number' },
    corrections: { type: 'array', items: { type: 'string' } },
    questionsAlreadyAnswered: { type: 'array', items: { type: 'string' } },
    summary: { type: 'string' },
  },
  required: ['verdict', 'recordPath', 'corrections', 'summary'],
}

const mapPrompt = m => `Task 2026-12-04-admin-panel, process map: ${m.title}

Read first: ${T}/brief.md (the owner's request, "The process comes first" and its list of sources, the rules for everyone).

Why: the owner asked us to study the admin panel very carefully and make it easier, cleaner and more organized, then added: "Make sure you understand the process well". Before anyone redesigns a screen we must know exactly how the work flows: who does what, in what order, on which screen, what they need to see, and what happens when something goes wrong. Your map is one of three. A critic will try to refute it against the code; then the three are merged and drawn as a picture the owner confirms or corrects. Everything after that (the menu, every screen) is organized around it, so a wrong or missing step here misleads all of it.

Your part: ${m.focus}

Sources, in order of authority: the owner's decisions say how the process SHOULD run (CLAUDE.md, which you already have; docs/no-inhouse/plan.md with his answers of 3 Dec and docs/no-inhouse/explain/; docs/accounting/how-it-works.md, decisions.md, glossary.md, stages.md; docs/warehouse/; docs/blanks-supplies/; docs/handoff/*.md for the chats that build each part; docs/uiux/README.md; docs/uiux/payment-step-2026-11-28/ and docs/uiux/order-gathering-2026-11-28/; the owner-decisions.md files under docs/uiux/work/2026-12-04-*/; an issue where a document points to one: gh api repos/smah1064/test/issues/<n> and its /comments, read only). The code says how it runs TODAY (src/ for the states, steps, rules and permissions, starting from src/roles.js and the routes; public/js/admin*.js and public/js/i18n-admin*.js for what each screen lets each role do and the exact Arabic labels). Where the two differ (decided but not built yet; built but not what was decided), list it: do not smooth it over.

You may look at the screens on a local copy if it helps: cp -r ${SEED} ${SCRATCH}/process-${m.id}/data, then run on port ${m.port} as brief.md says (sign in at /admin with the password pw). This is optional; the code and the documents are the main sources. Stop the server when done.

Expected output: ${T}/study/process-${m.id}.md with:
 1. The process as numbered steps from start to end. For each step: who does it (a role, the customer, the printer or workshop, or the system by itself); what triggers it; on which dashboard screen and with which control (the Arabic label exactly as written, with file:line); what the person must see to do it; what it changes (the state before and after, by the code's own names); who is told and how (a count on a screen, a message, WhatsApp, email, nothing); and what the next person needs from it.
 2. Every thing that moves through the process and its life: all its states by the code's own names with their on-screen labels in Arabic and English, who can move it from each state to the next, and the states that are dead ends.
 3. The exceptions, each thought through as a whole cycle (the owner's rule of 28 Nov: "what happens when the amount is less, more, late, missing, cancelled"): the path it takes, who decides, where it shows on the dashboard, and where it gets stuck or cannot be seen today.
 4. The hand-offs between people: who waits for whom, how they find out, and every place where a hand-off depends on someone's memory or on something outside the dashboard (a WhatsApp chat, a phone call, paper).
 5. Decided but not built, and built but not decided, each with its sources.
 6. What the project's own information cannot tell you: numbered yes/no questions for the owner, each with your recommendation. Only real gaps, and check first that he has not already answered (CLAUDE.md, the plan, the decisions files, the issues).
 7. A plain summary of the flow in at most 15 short lines, written for the owner.

Acceptance criteria: every step, state and rule carries its source (file:line or document and section). No step is invented: if the code does not do it, write "outside the dashboard" or "not built". The owner's standing rules shape how you describe things (nothing is printed in house; makers are «المطبعة / الورشة», sellers «مورد»; blanks, production supplies and packaging are never one word; prepayment only; nothing is made without a customer's order). Say plainly what you did not check.

Constraints: write only ${T}/study/process-${m.id}.md (scratch files go in ${SCRATCH}/process-${m.id}/). The rules in brief.md apply: never edit src/, public/ or docs/uiux/reference/; no commit, push or posting on GitHub; never the live site; no paid tools.

Return: the file path; the 15-line summary; the counts (steps, things, exceptions); the differences between decided and built; your questions for the owner; what you did not check.`

const criticPrompt = (m, map) => `Task 2026-12-04-admin-panel, check of the process map: ${m.title}

Read first: ${T}/brief.md, then the map: ${T}/study/process-${m.id}.md.

You are the critic. The owner said "Make sure you understand the process well". This map will be merged with two others, drawn, shown to him, and then used to reorganize the whole dashboard. A wrong step misleads everything after it. Try to refute it:
 1. Take every step, state, rule, label and exception in the map and check it against its cited source: open the code line and the document section. Mark each: holds / wrong (say what the source really says) / not shown by the source. Default to "not shown" when you cannot confirm it.
 2. Look for what is missing. Search the code yourself (the state names, the routes, the permission checks in src/roles.js and where they are used, the dashboard's buttons and their text keys) and the owner's documents for steps, states, roles, exceptions and hand-offs that exist and are not in the map.
 3. Check it against the owner's standing decisions (CLAUDE.md; docs/no-inhouse/plan.md and his answers; docs/accounting/decisions.md; docs/uiux/README.md; docs/uiux/work/2026-12-04-owner-questions/owner-decisions.md and docs/uiux/work/2026-12-04-site-study/owner-decisions.md): anything described against them, and any question in section 6 he has already answered (it must not be asked again; give the source).
 4. Do not rewrite the map: you judge, the UX designer corrects. Write your record to ${T}/study/verify/process-${m.id}.md: the verdict, a table of everything you checked with its mark and the right reading where it was wrong, what is missing (with sources), the questions that must be dropped, and the questions that stand.

The mapper's own summary, for orientation only (trust the file, not this): ${JSON.stringify(map.summary)}

Constraints: write only ${T}/study/verify/process-${m.id}.md. The rules in brief.md apply. You may run the site on a copy of ${SEED} (to ${SCRATCH}/process-check-${m.id}/data, port ${m.port + 5}) if a point can only be settled on screen; stop it after.

Return: the verdict (holds / holds after corrections / unreliable); the record path; counts (checked, held, wrong, missing); the corrections that matter most, one line each; questions already answered; a short summary.`

phase('Map')
const maps = await pipeline(
  MAPPERS,
  m => agent(mapPrompt(m), { label: `map:${m.id}`, phase: 'Map', schema: MAP_SCHEMA, agentType: 'uiux-ux-designer' }),
  (map, m) => {
    if (!map) return null
    return agent(criticPrompt(m, map), { label: `check:${m.id}`, phase: 'Check', schema: CRITIC_SCHEMA, agentType: 'uiux-qa-reviewer' })
      .then(critic => ({ id: m.id, title: m.title, map, critic }))
  }
)
const done = maps.filter(Boolean)
const failed = MAPPERS.filter(m => !done.find(d => d.id === m.id)).map(m => m.id)
if (failed.length) log(`Process maps that did not finish: ${failed.join(', ')}`)
if (!done.length) return { error: 'no process map finished', failed }

phase('Merge')
const MERGE_SCHEMA = {
  type: 'object',
  properties: {
    path: { type: 'string' },
    mainLine: { type: 'array', items: { type: 'string' } },
    questions: { type: 'array', items: { type: 'string' } },
    correctionsApplied: { type: 'number' },
    disagreements: { type: 'array', items: { type: 'string' } },
    summary: { type: 'string' },
  },
  required: ['path', 'mainLine', 'questions', 'summary'],
}
const merged = await agent(`Task 2026-12-04-admin-panel, the process in one document

Read first: ${T}/brief.md. Then the process maps and their checks:
${done.map(d => ` - ${T}/study/process-${d.id}.md (${d.title}); the critic's record: ${T}/study/verify/process-${d.id}.md (verdict: ${d.critic ? d.critic.verdict : 'not checked'})`).join('\n')}
${failed.length ? `Not written (say so in the document; do not invent them): ${failed.join(', ')}.` : ''}

Why: the owner said "Make sure you understand the process well". You write the one account of how the business's work flows through the dashboard that every other specialist on this task will use, and that will be drawn for him to confirm.

Do:
 1. Apply every correction the critics proved, in the map files' content as you carry it over (you may also correct the three map files themselves, marking each change "(corrected after the check)"). Where a critic and a mapper disagree, open the source, decide, and say which reading you took and why. Fill what the critics found missing.
 2. Write ${T}/study/process.md:
    1. The main line, order to delivery, in at most 15 numbered steps: who, where on the dashboard (the screen's Arabic name), what they do, what moves on.
    2. Lanes: the same flow by who does it (the customer, Finance, Operations, the printer or workshop, the storekeeper, Management, and Catalogue or Marketing where they touch it), so the hand-offs show.
    3. The lives of the things that move (order, piece and its job, payment, stock item of each kind, purchase and bill, a house's account, returned piece, customer's problem, approval): states, labels, who moves them.
    4. The exceptions as whole cycles (less, more, late, missing, cancelled, a problem piece, a return, a refund), each with where it shows today and where it is invisible.
    5. The hand-offs that depend on memory or on something outside the dashboard.
    6. Decided but not built, and built but not decided.
    7. The questions for the owner: merged, without repeats, without anything he already answered; each a yes/no with our recommendation; at most the eight that matter most, the rest listed below as "can wait".
    8. The diagram brief for the UI designer: exactly what the owner's picture must show. The boxes of the main line in order with their short labels in Arabic (as on the dashboard) and English, the lane of each, the arrows, the three or four side flows (payment exceptions; a problem piece and a redo; stock: buy, receive, hand over, back, count; money in and out with approvals), what to leave out so it stays readable on a phone, and the wording of the question cards.
 3. Keep sources (file:line, document and section) on every step and state.

Constraints: write ${T}/study/process.md; you may correct ${T}/study/process-*.md as said. Nothing else. The rules in brief.md apply.

Return: the path; the main line as one line per step; the questions for the owner; how many corrections you applied; the disagreements you settled and how; a short summary.`, { label: 'merge', phase: 'Merge', schema: MERGE_SCHEMA, agentType: 'uiux-ux-designer' })

if (!merged) return { error: 'merge did not finish', maps: done.map(d => ({ id: d.id, path: d.map.path, verdict: d.critic ? d.critic.verdict : null })) }

phase('Draw')
const DRAW_SCHEMA = {
  type: 'object',
  properties: {
    htmlPath: { type: 'string' },
    pictures: { type: 'array', items: { type: 'string' } },
    notesPath: { type: 'string' },
    notShown: { type: 'array', items: { type: 'string' } },
    summary: { type: 'string' },
  },
  required: ['pictures', 'summary'],
}
const drawBase = `Task 2026-12-04-admin-panel, the owner's picture of the process

Read first: ${T}/brief.md; ${T}/study/process.md (section 8 is your diagram brief; the rest is the content you must stay true to); docs/uiux/reference/design-system.md (today's colours and type; Arabic weights 400 and 700 only; the hint grey is #646b7a) and docs/uiux/reference/writing-guide.md.

Why: the owner said "Make sure you understand the process well". He will look at this on his phone and tell us whether we have his process right, before we reorganize the dashboard around it. It must be truthful (only what process.md says), complete on the main line, and readable at 390 px wide without zooming.

Make, in ${T}/process/:
 1. main: the main line from order to delivery, top to bottom, one box per step, each with its number (the same numbers as process.md), who does it (one colour per role, from today's palette, with a legend), the dashboard screen where it is done (its Arabic name as on the dashboard, English beside it), and what moves on.
 2. Side pictures, each on its own: exceptions (payment less, more, missing; a problem piece and its redo; cancel and refund; a customer's problem and a returned piece), stock (buy, receive, store, hand over to a printer or workshop, back, count, waste), money (the customer's payment in; printers, workshops and suppliers out; what needs Management's approval).
 3. A last card: the questions for the owner from process.md section 7, numbered, each answerable with yes or no, with our recommendation, and one line on how to answer ("1 yes, 2 no…"). And a first card of three lines: what this is, that it is our reading of his process from the code and his decisions, and that he should correct anything wrong.
Deliver: index.html (one self-contained page: no network requests, system fonts, light theme, text at least 16 px, lane labels may be 14 px, no sideways scroll at 360 px); the pictures of the page at 390 px wide and scale 2, cut only between cards or steps, each at most 2,500 px tall: process-01.png, process-02.png and so on in reading order; notes.md (how each picture maps to process.md, and anything you could not show).
Plain HTML and CSS boxes and arrows are enough and preferred. If you use any library or a browser feature you are not sure of, check its documentation through Context7 (the connector; brief.md says how).

Acceptance criteria: every box and arrow comes from process.md; step numbers match; role colours are consistent across pictures; Arabic labels are exactly the dashboard's; the owner's wording rules hold (makers are «المطبعة / الورشة», sellers «مورد»; blanks, production supplies and packaging apart; nothing printed in house); it opens offline and reads on a phone; you opened every PNG and it looks right.

Constraints: write only inside ${T}/process/. The rules in brief.md apply (no src/, public/ or reference edits; no commit, push or GitHub; no live site; no paid tools; your scripts in ${SCRATCH}/process-draw/).

Return: the page path; the pictures in order; the notes path; anything you could not show; a short summary.`
let draw = await agent(drawBase, { label: 'draw', phase: 'Draw', schema: DRAW_SCHEMA, agentType: 'uiux-ui-designer' })
if (!draw) return { error: 'drawing did not finish', processPath: merged.path, mainLine: merged.mainLine, questions: merged.questions }

phase('QA')
const QA_SCHEMA = {
  type: 'object',
  properties: {
    verdict: { type: 'string', enum: ['pass', 'pass with fixes', 'fail'] },
    recordPath: { type: 'string' },
    issues: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          where: { type: 'string' },
          what: { type: 'string' },
          severity: { type: 'string', enum: ['misleads', 'cosmetic'] },
          fixer: { type: 'string', enum: ['uiux-ui-designer', 'uiux-ux-designer'] },
        },
        required: ['where', 'what', 'severity', 'fixer'],
      },
    },
    summary: { type: 'string' },
  },
  required: ['verdict', 'issues', 'summary'],
}
const qaPrompt = round => `Task 2026-12-04-admin-panel, QA of the owner's process picture (round ${round})

Read first: ${T}/brief.md; ${T}/study/process.md; the three critics' records in ${T}/study/verify/process-*.md; then the picture: ${T}/process/index.html, every ${T}/process/process-NN.png (open each one), and ${T}/process/notes.md.

The owner will confirm or correct our understanding of his process from this picture, and the dashboard will then be reorganized around it. Give the verdict:
 1. Truth: every box, arrow, lane, number and label against process.md; and for at least 15 steps or states, against the code or document that process.md cites (open them). Anything the picture claims that we do not know.
 2. Completeness: the main line whole; each exception cycle closed (where does it end?); the critics' proven corrections carried in.
 3. The owner's rules in every word (CLAUDE.md; docs/uiux/README.md wording rules).
 4. The questions: yes/no, each with a recommendation, none he already answered (check CLAUDE.md, docs/no-inhouse/plan.md, the owner-decisions files of 4 Dec, the issues).
 5. Readability on a phone: text size, contrast, cut points, sideways scroll, Arabic right to left, English beside it.
Write ${T}/study/verify/process-picture.md (the verdict; a table of issues: where, what, misleads or cosmetic, who fixes it: uiux-ui-designer for the picture, uiux-ux-designer for the process text). You judge and route; you do not fix.

Constraints: write only that file. The rules in brief.md apply.

Return: the verdict; the issues; a short summary.`

let qa = await agent(qaPrompt(1), { label: 'qa:1', phase: 'QA', schema: QA_SCHEMA, agentType: 'uiux-qa-reviewer' })
let round = 1
while (qa && qa.verdict !== 'pass' && qa.issues.length && round < 3) {
  const forUx = qa.issues.filter(i => i.fixer === 'uiux-ux-designer')
  const forUi = qa.issues.filter(i => i.fixer === 'uiux-ui-designer')
  if (forUx.length) {
    await agent(`Task 2026-12-04-admin-panel, corrections to the process document after QA (round ${round})

Read ${T}/brief.md, ${T}/study/process.md and the QA record ${T}/study/verify/process-picture.md. Correct ${T}/study/process.md for these issues routed to you, opening the source for each before you change anything; if you disagree with one, leave the text and say why:
${forUx.map((i, n) => ` ${n + 1}. [${i.severity}] ${i.where}: ${i.what}`).join('\n')}
Update section 8 (the diagram brief) so the picture can follow. Write only ${T}/study/process.md. The rules in brief.md apply.
Return one line per issue: what you changed, or why you did not.`, { label: `fix-text:${round}`, phase: 'QA', agentType: 'uiux-ux-designer' })
  }
  const fixed = await agent(`${drawBase}

THIS IS A CORRECTION ROUND (${round}). The picture exists already in ${T}/process/. Do not start again: read the QA record ${T}/study/verify/process-picture.md, re-read ${T}/study/process.md (it may have been corrected), and fix these issues routed to you, then render the pictures again and update notes.md. If you disagree with one, leave it and say why:
${(forUi.length ? forUi : qa.issues).map((i, n) => ` ${n + 1}. [${i.severity}] ${i.where}: ${i.what}`).join('\n')}`, { label: `fix-picture:${round}`, phase: 'QA', schema: DRAW_SCHEMA, agentType: 'uiux-ui-designer' })
  if (fixed) draw = fixed
  round += 1
  const again = await agent(qaPrompt(round), { label: `qa:${round}`, phase: 'QA', schema: QA_SCHEMA, agentType: 'uiux-qa-reviewer' })
  if (!again) break
  qa = again
}
if (qa && qa.verdict !== 'pass') log(`Process picture: QA verdict after ${round} round(s) is "${qa.verdict}" with ${qa.issues.length} issue(s) left`)

return {
  processPath: merged.path,
  mainLine: merged.mainLine,
  questions: merged.questions,
  disagreements: merged.disagreements || [],
  maps: done.map(d => ({ id: d.id, path: d.map.path, verdict: d.critic ? d.critic.verdict : 'not checked', corrections: d.critic ? d.critic.corrections.slice(0, 6) : [], differences: (d.map.differences || []).slice(0, 8) })),
  failed,
  picture: { htmlPath: draw.htmlPath, pictures: draw.pictures, notShown: draw.notShown || [] },
  qa: qa ? { verdict: qa.verdict, rounds: round, left: qa.issues.filter(i => i.severity === 'misleads').map(i => `${i.where}: ${i.what}`), cosmeticLeft: qa.issues.filter(i => i.severity === 'cosmetic').length, summary: qa.summary } : null,
}
