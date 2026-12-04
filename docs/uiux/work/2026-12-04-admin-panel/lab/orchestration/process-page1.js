export const meta = {
  name: 'admin-process-page1',
  description: 'Admin panel study: check the finished order process map against today\'s code and the owner\'s decisions, draw it as a picture for him to confirm, and review the picture before he sees it',
  phases: [
    { title: 'Check the map', detail: 'every step of the main line, the exceptions and the hand-offs tested against today\'s code and the owner\'s decisions' },
    { title: 'Draw', detail: 'the process as phone-sized pages, plain words' },
    { title: 'Review', detail: 'the picture checked against the checked map and the rules; fixes until it passes' },
  ],
}

const T = 'docs/uiux/work/2026-12-04-admin-panel'
const SCRATCH = '/tmp/claude-0/s/648517087483/scratchpad/admin'

const CHECK_SCHEMA = {
  type: 'object',
  properties: {
    verdict: { type: 'string', enum: ['reliable', 'reliable after corrections', 'unreliable'] },
    recordPath: { type: 'string' },
    stepsChecked: { type: 'number' },
    wrong: { type: 'number' },
    outdated: { type: 'number' },
    corrections: { type: 'array', items: { type: 'string' } },
    flow: { type: 'array', items: { type: 'string' } },
    exceptions: { type: 'array', items: { type: 'string' } },
    questions: { type: 'array', items: { type: 'string' } },
    dropped: { type: 'array', items: { type: 'string' } },
    summary: { type: 'string' },
  },
  required: ['verdict', 'recordPath', 'stepsChecked', 'wrong', 'corrections', 'flow', 'questions', 'summary'],
}
const DRAW_SCHEMA = {
  type: 'object',
  properties: {
    htmlPath: { type: 'string' },
    pictures: { type: 'array', items: { type: 'string' } },
    notShown: { type: 'array', items: { type: 'string' } },
    notes: { type: 'string' },
  },
  required: ['htmlPath', 'pictures', 'notes'],
}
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
          severity: { type: 'string', enum: ['must fix', 'should fix', 'cosmetic'] },
        },
        required: ['where', 'what', 'severity'],
      },
    },
    summary: { type: 'string' },
  },
  required: ['verdict', 'recordPath', 'issues', 'summary'],
}

phase('Check the map')
const check = await agent(`Task 2026-12-04-admin-panel: check the process map of an order before it is drawn for the owner

Read first: ${T}/brief.md (the task, the rules, and the section "Work economically": it binds you). Then ${T}/study/process-order.md, all of it (835 lines; this one file is your subject). It was written this morning by the UX designer, who was cut off by the usage limit just before returning: treat it as complete but unreviewed, and written against the older commit 384824a.

Why: the owner said "Make sure you understand the process well". The next step draws this map as a picture he will confirm or correct, and the whole reorganization of the dashboard will follow the order of the work as this map states it. A wrong step, a missing exception, or a question he has already answered would cost his trust. Since the map was written the main chat made live #251, #254, #256, #257, #259, #260 and the Warehouse chat's #261 (the send panel's slip; hand-over to printers and workshops; no printing in house): part of the map is now out of date.

Do:
 1. The main line (sections 1 and 7): test every line of the 15-line flow and at least 20 of the detailed steps against TODAY's code (src/ and public/js/admin*.js; the map cites file:line at the old commit: git show 384824a:<file> shows what it saw) and against the owner's decisions (CLAUDE.md; docs/no-inhouse/plan.md sections 1 and 2; in ${T}/study/ledger-history.md use grep for the rows you need, do not read it whole). For each: who does it, on which screen, what it is called on the dashboard today, what comes next. Mark: holds / wrong / out of date since this morning / unclear.
 2. The exceptions (section 3): are these cycles all there and right: paid less, paid more, payment not arrived, no screenshot, late at a printer or workshop, a problem at the check and a redo, cancelled, refunded, a customer's problem after delivery, a returned piece? Test at least eight.
 3. The hand-offs (section 4): test each one.
 4. Section 5 (decided but not built; built but not decided): the state of each item today (gh api repos/smah1064/test/issues/<n> is allowed, read only).
 5. Section 6, the questions for the owner: for each, look for an answer he already gave (CLAUDE.md; grep the ledger's sections 2 and 3; docs/uiux/work/2026-12-04-owner-questions/owner-decisions.md; the issue it names). Drop the answered ones, with the answer and its source. Keep at most six, each a yes/no in plain words with a recommendation.
 6. To settle a doubt on the running dashboard: cp -r ${SCRATCH}/golden-1 ${SCRATCH}/process-check/data, then PREVIEW_LOCK=off PORT=4445 DATA_DIR=${SCRATCH}/process-check/data ADMIN_PASSWORD=pw node server.js from /home/user/test; /admin, the emergency password pw signs in as Management; the team's local sign-ins are in ${SCRATCH}/seed-1/check-golden-tables.md and docs/uiux/work/2026-12-04-admin-panel/lab/seed-1.js (grep "password"). Use it sparingly, with real clicks. Stop it when you finish.

Write ${T}/study/verify/process-order.md with:
 A. The verdict, and a table of what you tested (step or claim | holds, wrong, out of date or unclear | the right statement | source).
 B. "The flow as it should be drawn": the corrected main line as 12 to 16 numbered lines, each: who (the role) | does what | on which dashboard screen (its Arabic name in «» as it is today) | what the customer sees or gets. Plain words a non-technical owner reads in English.
 C. "When something goes wrong": each exception in one or two lines: at which step, what happens, who acts, where it returns to.
 D. "Hand-offs": who passes to whom, and how the next person learns of it.
 E. The questions to keep (at most six), and the ones dropped with the answer he already gave.
 F. Corrections the map's author must make (for a later step; do not edit the map).

Constraints: write only ${T}/study/verify/process-order.md (and scratch files under ${SCRATCH}/process-check/). The rules in brief.md apply: no edits to src/, public/ or the reference files; no commit, push or posting; never the live site; no paid tools.

Return: the verdict; the record's path; how many steps you tested, how many were wrong and how many out of date; the corrections as short lines; the corrected flow, one line per step; the exceptions, one line each; the questions kept; the questions dropped with their answers; a short summary.`, { label: 'check:order-map', phase: 'Check the map', schema: CHECK_SCHEMA, agentType: 'uiux-qa-reviewer' })

if (!check) return { error: 'the check of the order map did not finish' }
log(`Order map: ${check.verdict}; ${check.stepsChecked} steps tested, ${check.wrong} wrong, ${check.outdated || 0} out of date; ${check.questions.length} questions kept`)

phase('Draw')
const drawPrompt = `Task 2026-12-04-admin-panel: draw the life of an order, for the owner to confirm

Read first: ${T}/brief.md (the task, the rules, "Work economically"). Then ${T}/study/verify/process-order.md sections B, C, D and E: the checked flow, the exceptions, the hand-offs and the questions. That record is your only source for content: do not read the long map behind it. For the look: the colour tokens and the type in docs/uiux/reference/design-system.md (grep the tokens section; keep today's look: the site's colours and the Cairo font, which is in public/fonts or loaded by public/css: use the local files, not the internet).

Objective: the owner said "Make sure you understand the process well". Show him our understanding as a picture he reads on his phone in two minutes and answers with "yes" or "step N is wrong". He is busy and not technical; he writes short English; the dashboard's names are Arabic.

Make: ${T}/process/index.html (phone first, 390 px wide; English, with the dashboard's Arabic names in «» for screens and buttons, each Arabic fragment with dir="rtl" so it renders correctly), and render it to PNG pages ${T}/process/process-01.png and up: 390 px wide, deviceScaleFactor 2, each page at most 2,300 CSS px tall so that it stays readable in a chat. Playwright is installed (require('playwright'), chromium.launch(), never playwright install); keep the render script in ${SCRATCH}/process-draw/.
 Page 1, "The life of an order": the numbered steps from top to bottom. For each: the number, who does it (a small role chip: Customer, Finance, Operations, Printer or workshop, Storekeeper, Management), what happens in one short line, and the dashboard screen where it is done. A thin line on the side groups the steps into the stages: paid → reviewed → sent to a printer or workshop → back and checked → gathered → shipped.
 Page 2, "When something goes wrong": each exception as a short card: "At step N: if … → who does what → back to step M."
 Page 3, "Who hands over to whom": the hand-offs, and how the next person knows.
 Page 4, "Please confirm": the questions from section E, numbered, each a yes/no with our recommendation; and at the end: "Reply 'yes' if this is how it works, or tell me the step number that is wrong." Say at the foot: "Stock and money come next, as pages 5 and 6."
Rules for the content: only what the record says, nothing added, nothing guessed. Plain words; no code, file or field names; no accounting jargon. The owner's words: a maker is a "printer or workshop", never a "supplier"; "Management", not "the owner"; "customer"; prepayment only (Vodafone Cash or InstaPay); nothing is printed in house: everything is made at a printer or workshop and comes back to us to be checked, packed and shipped.
Before you return, open every PNG and read it as he would: text at least 14 CSS px, nothing cut off or overlapping, the Arabic fragments in the right order, step numbers the same on every page.
Write ${T}/process/notes.md: what each page shows, what was left out and why.

Constraints: write only inside ${T}/process/ and ${SCRATCH}/process-draw/. The rules in brief.md apply (no edits to src/, public/ or the reference files; no commit, push or posting; no paid tools; no real people's details).

Return: the HTML path; the PNG paths in order; what is not shown; notes.`
let draw = await agent(drawPrompt, { label: 'draw:process', phase: 'Draw', schema: DRAW_SCHEMA, agentType: 'uiux-ui-designer', model: 'opus' })
if (!draw) return { error: 'the drawing did not finish', check }

phase('Review')
let qa = null
let rounds = 0
for (let round = 1; round <= 3; round++) {
  qa = await agent(`Task 2026-12-04-admin-panel: review the process picture before the owner sees it (round ${round})

Read first: ${T}/brief.md (the rules and "Work economically"). Then ${T}/study/verify/process-order.md sections B to E (the checked flow, exceptions, hand-offs, questions): the picture must say exactly that. Then LOOK at every page: ${draw.pictures.join(', ')} (and ${draw.htmlPath} for the text).${round > 1 ? ` This is round ${round}: your earlier record is ${T}/study/verify/process-picture.md; check that each issue in it is fixed and that the fixes broke nothing.` : ''}

Why: this is the first thing the owner sees from this study, and he will answer "yes" to it. This morning a sheet reached him with cards that claimed more than they showed. A plain "yes" here must approve only what is true.

Check: (1) every step, role, screen name and exception on the picture is in the record, and nothing in the record's main line is missing or reordered; (2) the Arabic screen names are spelled as in the record and render in the right order; (3) the owner's rules: no "supplier" for a printer or workshop, no printing in house, prepayment only, "Management" not "the owner", nothing made without an order; (4) a non-technical reader understands each line: no code, file or field names, no jargon; (5) it reads on a phone: text size, contrast, nothing cut off or overlapping, each page's length; (6) the questions are yes/no, each with a recommendation, and none was already answered by him; (7) a "yes" cannot be read as approving a change to the dashboard: the picture describes how the work runs today.
Write your record to ${T}/study/verify/process-picture.md (the verdict; each issue: page and place, what is wrong, how serious, who fixes it).

Constraints: write only that record. Do not edit the picture.

Return: the verdict (pass / pass with fixes / fail); the record's path; the issues (where, what, severity: must fix / should fix / cosmetic); a short summary.`, { label: `review:picture:${round}`, phase: 'Review', schema: QA_SCHEMA, agentType: 'uiux-qa-reviewer' })
  rounds = round
  if (!qa) break
  const open = qa.issues.filter(i => i.severity !== 'cosmetic')
  if (qa.verdict === 'pass' || !open.length || round === 3) break
  const fixed = await agent(`${drawPrompt}

THIS IS A CORRECTION ROUND. The picture exists (${draw.htmlPath} and its PNG pages). The QA reviewer's record is ${T}/study/verify/process-picture.md. Fix exactly these issues, change nothing else, render the pages again, and look at each one:
${open.map(i => ` - [${i.severity}] ${i.where}: ${i.what}`).join('\n')}`, { label: `fix:picture:${round}`, phase: 'Review', schema: DRAW_SCHEMA, agentType: 'uiux-ui-designer', model: 'opus' })
  if (fixed) draw = fixed
  else break
}

return {
  check: { verdict: check.verdict, recordPath: check.recordPath, stepsChecked: check.stepsChecked, wrong: check.wrong, outdated: check.outdated || 0, corrections: check.corrections.slice(0, 15), flow: check.flow, exceptions: (check.exceptions || []).slice(0, 14), questions: check.questions, dropped: (check.dropped || []).slice(0, 10), summary: check.summary },
  picture: { htmlPath: draw.htmlPath, pictures: draw.pictures, notShown: draw.notShown || [], notes: draw.notes },
  qa: qa ? { verdict: qa.verdict, rounds, left: qa.issues.filter(i => i.severity !== 'cosmetic'), cosmetic: qa.issues.filter(i => i.severity === 'cosmetic').length, summary: qa.summary } : { verdict: 'not reviewed', rounds },
}
