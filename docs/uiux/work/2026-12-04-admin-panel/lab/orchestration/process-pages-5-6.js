export const meta = {
  name: 'admin-process-pages-5-6',
  description: 'Admin panel study: draw the checked stock and money processes as pages 5 and 6 of the process picture, in the same look as the order pages, and review them before the owner sees them',
  phases: [
    { title: 'Draw', detail: 'stock (page 5) and money (page 6) as phone-sized pictures, plain words', model: 'opus' },
    { title: 'Review', detail: 'the pictures checked against the checked maps, the rules and pages 1 to 4; fixes until they pass' },
  ],
}

const T = 'docs/uiux/work/2026-12-04-admin-panel'
const SCRATCH = '/tmp/claude-0/s/648517087483/scratchpad/admin'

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

phase('Draw')
const drawPrompt = `Task 2026-12-04-admin-panel: draw the stock process (page 5) and the money process (page 6), for the owner to confirm

Read first: ${T}/brief.md (the task, the rules, "Work economically": it binds you). Then, in ${T}/study/verify/process-stock-money.md, ONLY these sections (grep -n "^#" shows the line numbers): 1B, 1C, 1D, 1E (stock: the flow as it should be drawn, when something goes wrong, hand-offs, the two questions kept) and 2B, 2C, 2D, 2E (money, the same). That record is your only source for content: do not read the long maps behind it, and do not use its sections 1A, 1F, 1G, 2A, 2F, 2G or Part 3 (they are internal).
For the look: pages 1 to 4 already exist, drawn an hour ago by another UI designer: ${T}/process/index.html, its notes ${T}/process/notes.md, and its build and render scripts in ${SCRATCH}/process-draw/ (build.js, render.js). LOOK at ${T}/process/process-01.png and process-03.png before you draw. Your pages must look like the same document: the same header, role chips and their colours, step cards, the coloured line that groups steps, exception cards, the "Please confirm" cards, the same font files and sizes. Copy that page's style block as it is. Those files are READ ONLY for you: a reviewer and the first designer may be correcting them this very minute, so never edit index.html, notes.md, the scripts in process-draw/ or process-01.png to process-07.png.

Objective: the owner said "Make sure you understand the process well". Pages 1 to 4 show him the life of an order. These two pages show him the two things that run beside it: our stock (blanks, production supplies, packaging) and the money. He reads them on his phone and answers "yes" or names the step that is wrong. He is busy and not technical; he writes short English; the dashboard's names are Arabic.

Make: ${T}/process/stock-money.html (phone first, 390 px wide; English, with the dashboard's Arabic names in «» for screens and buttons, every Arabic fragment isolated right-to-left as the first designer did), built by your own script in ${SCRATCH}/process-draw-2/ and rendered to ${T}/process/process-08.png and up (390 px wide, deviceScaleFactor 2, each picture at most 2,300 CSS px tall). Playwright is installed (require('playwright'), chromium.launch(), never playwright install).
 Page 5, "Stock: from the supplier, to our shelf, to the printer or workshop, and back". Picture 1: the steps of section 1B from top to bottom, numbered S1, S2 … (the letter S, so nobody mixes them with the order's steps 1 to 16 of page 1); for each: who does it (the same role chips), what happens in one short line, the dashboard screen. Group the steps with the side line (for example: set up, buy and receive, out to a printer or workshop, back and counted, counts and returns). Picture 2: "When something goes wrong" as short cards (section 1C; lettered, not numbered), then "What rests on memory" (from section 1D: only the hand-offs where the next person is not told by the dashboard, each in one line), then "Please confirm": the two questions of section 1E numbered 5 and 6 (pages 1 to 4 already use questions 1 to 4), each a yes/no with "We recommend: …" and "Reply 5 yes / 5 no".
 Page 6, "Money: what comes in, what goes out, who approves". The same two pictures from sections 2B, 2C, 2D and 2E: steps numbered M1, M2 …; the questions numbered 7 and 8.
 The label at the top of each picture: "Page 5 · Stock · part 1 of 2" and so on (no "of 4": pages 1 to 4 say that).
 End page 6 with: "Reply 'yes' if this is how it works, or tell me the step that is wrong (for example S4 or M7)."
Rules for the content: only what the record's sections say; nothing added, nothing guessed; where a section is too long for its picture, keep the lines that change who does what or where the thing goes, and list what you left out in your notes. Plain words; no code, file or field names; no accounting words (no debit, credit, account numbers, posting): say "what we owe them", "the books", "counted in the month's profit". The owner's words, which bind everywhere: a "supplier" («مورد») ONLY sells us blanks, production supplies or packaging; whoever makes the work is a "printer or workshop" («المطبعة / الورشة»), never a supplier and never "the house"; blanks («خامات سادة»), production supplies («مستلزمات إنتاج») and packaging («تغليف») are three different things, never "materials" for all of them; "Management", not "the owner"; nothing is printed in house; payment in advance only (Vodafone Cash or InstaPay); a made piece a customer sends back is a "ready-made piece (returned)" that only Management decides on. One point of order: page 1 (step 10) draws a parcel coming back as "Operations takes the piece in, then the storekeeper counts our blanks"; draw the same order on page 5, and let question 6 ask him which comes first.
Before you return, open every PNG and read it as he would: text at least 14 CSS px, nothing cut off or overlapping, the Arabic fragments in the right order, the same look as process-01.png.
Write ${T}/process/notes-stock-money.md: what each picture shows, what was left out and why.

Constraints: write only ${T}/process/stock-money.html, ${T}/process/notes-stock-money.md, ${T}/process/process-08.png and up, and ${SCRATCH}/process-draw-2/. The rules in brief.md apply (no edits to src/, public/ or the reference files; no commit, push or posting; never the live site; no paid tools; no real people's details).

Return: the HTML path; the PNG paths in order; what is not shown; notes.`
let draw = await agent(drawPrompt, { label: 'draw:stock+money', phase: 'Draw', schema: DRAW_SCHEMA, agentType: 'uiux-ui-designer', model: 'opus' })
if (!draw) return { error: 'the drawing of pages 5 and 6 did not finish' }
log(`Pages 5 and 6 drawn: ${draw.pictures.length} pictures`)

phase('Review')
let qa = null
let rounds = 0
for (let round = 1; round <= 2; round++) {
  qa = await agent(`Task 2026-12-04-admin-panel: review pages 5 and 6 of the process picture (stock and money) before the owner sees them (round ${round})

Read first: ${T}/brief.md (the rules and "Work economically"). Then, in ${T}/study/verify/process-stock-money.md, sections 1B to 1E and 2B to 2E (the checked flows, exceptions, hand-offs and the questions kept): the pictures must say exactly that. Then LOOK at every picture: ${draw.pictures.join(', ')} (and ${draw.htmlPath} for the text), and at ${T}/process/process-01.png and process-02.png, the order pages they must match.${round > 1 ? ` This is round ${round}: your earlier record is ${T}/study/verify/process-picture-stock-money.md; check that each issue in it is fixed and that the fixes broke nothing.` : ''}

Why: the owner will answer "yes" to these pages, and the reorganization of the dashboard will follow the order of the work as they state it. This morning a sheet reached him with cards that claimed more than they showed. A plain "yes" here must approve only what is true.

Check: (1) every step, role, screen name and exception on the pictures is in the record's sections, in the same order, and nothing of the two flows is missing; (2) the Arabic screen names are spelled as in the record and render in the right order; (3) the owner's rules: "supplier" only for a seller of blanks, production supplies or packaging, never for a printer or workshop; blanks, production supplies and packaging never under one word; no printing in house; prepayment only; "Management" not "the owner"; nothing made without an order; a returned made piece is Management's decision; (4) a non-technical reader understands each line: no code, file or field names, no accounting words; (5) it reads on a phone: text size, contrast, nothing cut off or overlapping, each picture's length; (6) questions 5 to 8 are yes/no, each with a recommendation, none already answered by him (the record says where it looked), and the two that touch something he approved say so in plain words; (7) a "yes" cannot be read as approving a change to the dashboard: the pictures describe how the work runs today; (8) they look like the same document as pages 1 to 4, and the parcel coming back is drawn in the same order as page 1's step 10.
Write your record to ${T}/study/verify/process-picture-stock-money.md (the verdict; each issue: picture and place, what is wrong, how serious, who fixes it).

Constraints: write only that record. Do not edit the pictures.

Return: the verdict (pass / pass with fixes / fail); the record's path; the issues (where, what, severity: must fix / should fix / cosmetic); a short summary.`, { label: `review:stock+money:${round}`, phase: 'Review', schema: QA_SCHEMA, agentType: 'uiux-qa-reviewer' })
  rounds = round
  if (!qa) break
  const open = qa.issues.filter(i => i.severity !== 'cosmetic')
  if (qa.verdict === 'pass' || !open.length) break
  const fixed = await agent(`${drawPrompt}

THIS IS A CORRECTION ROUND. The pictures exist (${draw.htmlPath} and its PNG pictures). The QA reviewer's record is ${T}/study/verify/process-picture-stock-money.md. Fix exactly these issues, change nothing else, render the pictures again, and look at each one:
${open.map(i => ` - [${i.severity}] ${i.where}: ${i.what}`).join('\n')}`, { label: `fix:stock+money:${round}`, phase: 'Review', schema: DRAW_SCHEMA, agentType: 'uiux-ui-designer', model: 'opus' })
  if (fixed) draw = fixed
  else break
  if (round === 2) log('Two rounds done: the last fixes were not reviewed again; the chief of staff looks at the pictures before the owner does')
}

return {
  picture: { htmlPath: draw.htmlPath, pictures: draw.pictures, notShown: draw.notShown || [], notes: draw.notes },
  qa: qa ? { verdict: qa.verdict, rounds, left: qa.issues.filter(i => i.severity !== 'cosmetic'), cosmetic: qa.issues.filter(i => i.severity === 'cosmetic').length, summary: qa.summary } : { verdict: 'not reviewed', rounds },
}