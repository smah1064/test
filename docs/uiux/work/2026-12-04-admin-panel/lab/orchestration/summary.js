export const meta = {
  name: 'admin-study-summary',
  description: 'Admin panel study: turn the eleven reports and their cross-checks into one summary: the few causes behind the findings, today\'s numbers, what must stay, the faults and the questions, read three ways and then checked for gaps',
  phases: [
    { title: 'Three readings', detail: 'all findings read for "easier", for "cleaner" and for "more organized"', model: 'opus' },
    { title: 'Summary', detail: 'one summary written from the three readings' },
    { title: 'Gaps', detail: 'a reviewer looks for what the summary lost, got wrong or asks twice; one round of fixes' },
  ],
}

const T = 'docs/uiux/work/2026-12-04-admin-panel'
const SCRATCH = '/tmp/claude-0/s/648517087483/scratchpad/admin'

const COMMON_READ = `Read first, and only this (the section "Work economically" of the brief binds you):
 1. ${T}/brief.md: the owner's request, "The process comes first", the yardsticks (what easier, cleaner and more organized mean here), the rules.
 2. ${T}/study/decisions-digest.md: what the owner approved, declined or has in flight; what went live this morning.
 3. ${T}/study/findings-all.md: EVERY finding of the eleven reports in one table, as their authors wrote them, ordered by severity, with the cross-check's verdict beside the serious ones (a second specialist tried to refute every high finding and every reported fault). A finding marked "wrong", "not reproduced" or "not a fault: he approved it" does not count as a problem; one marked "confirmed with a correction" counts as corrected.
 4. The work itself, as checked today: ${T}/study/verify/process-order.md section B (the 16-line flow) and ${T}/study/verify/process-stock-money.md sections 1B and 2B (the stock and money flows).
To look closer at a finding, open its report and grep its id (the reports are ${T}/study/words.md, area-orders.md, area-production.md, day-ops.md, day-office.md, area-warehouse.md, area-money.md, area-books.md, area-backoffice.md, ia.md, visual.md; each has a jobs table in its section 2 and "what must stay" near its end). Numbers for any screen: ${T}/study/atlas.md (league tables) and ${T}/atlas/metrics.json (read with a short script, never whole). Do not start a server; do not photograph anything.`

const WHY = `Why this matters: the owner asked for the dashboard to be studied "very carefully" and made "easier, cleaner, and more organized", and added "Make sure you understand the process well". He asked for much the same on 29 Nov, approved a redesign, and is asking again, so a general tidy-up is not the answer. Eleven specialists have now written about 310 findings. Nobody can act on 310 findings. He needs the few causes behind them, each proved with numbers, in the order of the work, so that one decision of his fixes many screens at once.`

const LENSES = [
  {
    id: 'easier', type: 'uiux-ux-designer',
    title: 'EASIER: the work takes fewer steps and nobody has to remember',
    ask: `Your reading is "easier": for each job a person does on the dashboard, what makes it take more taps, more scrolling, more typing, more screens or more memory than it should, and where does the next person not learn that it is their turn.
 - Build the table of today's numbers from the reports' jobs tables (section 2 of each report): role | job | how often (many times a day, daily, weekly, monthly; say when you estimate) | taps | screens | scroll | fields typed | where it breaks on a busy day. Keep every job; where two reports measured the same job differently, show both and say which you trust and why.
 - The hand-offs: every place where work passes from one person to the next (the three checked flows name them) and what tells the next person: an «اليوم» card, a list, a badge, a message, or nothing.
 - Then the causes: the 5 to 8 causes that explain most of the lost time (for example "one job at a time: nothing can be done to several rows at once", "the form jumps or sits far below things not needed now", "the card on «اليوم» does not open the list it counts"). For each: the cause in one plain line; every finding id it explains; the roles and screens; today's numbers; what it costs on a busy day; the direction of the fix in one or two lines; what it touches of what he approved (what, date, source), if anything.`,
  },
  {
    id: 'cleaner', type: 'uiux-ui-designer',
    title: 'CLEANER: less on each screen, one clear thing to look at, the same thing looking the same everywhere',
    ask: `Your reading is "cleaner": what makes a screen crowded, loud or uneven, and what says the same thing twice. He approved today's look (colours, the Cairo font, cards) on 29 Nov: cleaner is not a new style.
 - Start from ${T}/study/visual.md (its patterns P1 to P12 and its targets for a calm screen) and test each pattern against the other ten reports' findings: which findings does it explain, where do the walkers contradict it, what did the visual reading miss (words that repeat, numbers that disagree between screens, states shown with stale names, the same record listed in two places, lead texts, tags, counts).
 - Then the causes: the 5 to 8 causes of clutter and unevenness. For each: the cause in one plain line; every finding id it explains; the screens with their numbers from the atlas (buttons that look like the main one, tags, colours, sizes, height in screens, where the first useful row starts on a phone); the rule that would cure it, written so that it can be checked on any screen ("one filled button per screen, never repeated on rows"); the design-system part to reuse, or "needs the design system specialist"; what it touches of what he approved (what, date, source), if anything.
 - A list of the facts that show different numbers or different names on different screens (each: the fact, the screens, the values, which is right).`,
  },
  {
    id: 'organized', type: 'uiux-ux-designer',
    title: 'MORE ORGANIZED: everything in the place where the work happens, once, in the order of the work',
    ask: `Your reading is "more organized": where things live. For each role: what is on their menu, their phone bar and their «اليوم»; which of their daily work is NOT there; what is there that they never need; what lives in two or three places; what is set once but sits among the daily things; what sits under the wrong heading; which screens do one job across several tabs or several screens.
 - Start from ${T}/study/ia.md (the menu and «اليوم» study, with its three candidate menus) and test it against the other ten reports: which of their findings are really "it is in the wrong place" or "it exists twice", and which of its claims do the walkers contradict.
 - Follow the three checked flows line by line and say, for each line, where on the dashboard it is done today and how far that is from the line before it (the same screen, another tab, another menu group, another role's screen).
 - Then the causes: the 5 to 8 causes of disorder (for example "«اليوم» counts work but does not lead to it", "decisions of different kinds share one long page", "one printer or workshop is spread over three screens in two menu groups", "set-once settings sit among daily parts"). For each: the cause in one plain line; every finding id it explains; the roles and screens; today's numbers (menu entries, tabs, depth, screens of scroll to reach the thing); the direction of the fix in one or two lines; what it touches of what he approved (what, date, source), if anything.
 - Do not choose a new menu: say what any new menu must satisfy (the tests it has to pass), drawn from the findings.`,
  },
]

const LENS_SCHEMA = {
  type: 'object',
  properties: {
    reportPath: { type: 'string' },
    causes: { type: 'array', items: { type: 'string' } },
    findingsUsed: { type: 'number' },
    findingsUnplaced: { type: 'array', items: { type: 'string' } },
    contradictions: { type: 'array', items: { type: 'string' } },
    summary: { type: 'string' },
  },
  required: ['reportPath', 'causes', 'findingsUsed', 'summary'],
}

const lensPrompt = l => `Task 2026-12-04-admin-panel, reading "${l.id}": ${l.title}

${COMMON_READ}

${WHY}

${l.ask}

Rules: use only what the reports and their cross-checks say; nothing new is "found" here, and nothing is guessed. Quote numbers with their finding id. Where two reports disagree, say so and say which the cross-check supports. Something he approved is not a fault; a cause may still propose changing it, marked "changes what he approved (what, date, source)". Plain English; the dashboard's names in Arabic in «»; his words: "printer or workshop", never "supplier" or "house" for a maker; blanks, production supplies and packaging are three things; "Management".

Write ${T}/study/lens-${l.id}.md as you go: the tables asked above, then the causes (each with its finding ids), then "Findings that fit none of my causes" (ids), then "Where the reports contradict each other". Write only that file.

Return: the file's path; the causes, one line each with the count of findings it explains; how many findings you placed; the ids that fit no cause; the contradictions; a short summary.`

phase('Three readings')
const lenses = (await parallel(LENSES.map(l => () =>
  agent(lensPrompt(l), { label: `reading:${l.id}`, phase: 'Three readings', schema: LENS_SCHEMA, agentType: l.type, model: 'opus' })
    .then(r => r && { id: l.id, ...r })
))).filter(Boolean)
log(`Readings finished: ${lenses.map(l => `${l.id} (${l.causes.length} causes, ${l.findingsUsed} findings placed)`).join('; ')}`)
if (!lenses.length) return { error: 'no reading finished' }
if (args && args.only === 'readings') return { lenses }

const SUMMARY_SCHEMA = {
  type: 'object',
  properties: {
    reportPath: { type: 'string' },
    themes: { type: 'array', items: { type: 'string' } },
    faults: { type: 'array', items: { type: 'string' } },
    conflicts: { type: 'array', items: { type: 'string' } },
    questions: { type: 'array', items: { type: 'string' } },
    mustStay: { type: 'array', items: { type: 'string' } },
    numbers: { type: 'array', items: { type: 'string' } },
    notStudied: { type: 'array', items: { type: 'string' } },
    summary: { type: 'string' },
  },
  required: ['reportPath', 'themes', 'faults', 'conflicts', 'questions', 'mustStay', 'summary'],
}

const summaryPrompt = `Task 2026-12-04-admin-panel: write the study's summary

${COMMON_READ}
 5. The three readings of all the findings, each from one of the owner's three words: ${lenses.map(l => `${T}/study/lens-${l.id}.md`).join(', ')}. They are your main material: each gives its causes with the finding ids behind them, and lists what it could not place and where the reports contradict each other.
 6. What the checkers saw on the way: ${T}/study/verify/process-order.md sections A7 and E; ${T}/study/verify/process-stock-money.md sections 1E, 1F, 2E, 2F and Part 3; the four cross-check records ${T}/study/verify/audits-x1.md to audits-x4.md (their lists of confirmed faults).
 7. ${T}/status.md: the section "Faults found on the way".

${WHY}

Write ${T}/study/summary.md. It is read by the designers who draw the proposal next, and its sections 2, 3 and 5 will be shown to the owner as pictures, so write those in the plain words he reads.
 1. The study in numbers: what was covered (screens, roles, widths, jobs walked, findings by severity, how many were cross-checked and how many survived) and what was not.
 2. The work as it runs today, in at most twelve lines (from the three checked flows): who does what, in order.
 3. The themes: the 8 to 12 causes that explain most of the findings, merged from the three readings (two readings often name the same cause from two sides: make it one theme). Order them by how much of the working day they cost. For each theme: a name he would use; what is wrong in two plain lines; where (screens) and who (roles); today's numbers (the strongest three, each with its finding id); every finding id it explains; the direction of the fix in two or three lines (a direction, not a design); which of his three words it serves; what it changes or touches of what he approved (what, date, source) or "nothing"; how big the change is (small, medium, large).
 4. Today's numbers: per role, the daily jobs with taps, screens, scroll and typing (the baseline any proposal must beat), and the hand-offs where nothing tells the next person.
 5. What works well and must stay, merged across the reports, by name.
 6. Faults: broken behaviour (not design) confirmed by a cross-check or found by a checker, one line each with the shortest way to see it and its id, the most harmful first. These go to the owner as one list; nothing is sent to the main chat without his OK.
 7. Where his own decisions pull against each other: show both sides, never pick. Known: «مستني الدفع» last in «الإنتاج» (his decision of 29 Nov) against this morning's yes to "waiting-for-payment first, with the customer's name" (only a before picture was shown, nothing built); a guest's orders attaching only with the SMS check (28 to 29 Nov) against #254, live this morning with a same-browser and same-mobile proof; long tab rows on phones (sliding with arrows for Marketing and the warehouse; three tabs and «المزيد» for the books). Add any other the reports found.
 8. Questions only he can answer, gathered once: the eight of the process checks (order 1 to 4; stock and money 5 to 8: the pictures being drawn for him already ask these, so keep their numbers and wording) and, from the reports, only the ones that are not really a proposal in disguise. Each: yes/no, a recommendation, and "changes what he approved (what, date, source)" where true. Check each against the digest and CLAUDE.md first: a question he already answered is dropped, with his answer and its source. Everything else the reports "asked" becomes a proposal for the next step: list those ids.
 9. Findings no theme explains (ids), and where the reports contradict each other with what the cross-check says.
 10. For the next step: what the proposal must satisfy (the tests a new menu, a new «اليوم» and a cleaner row have to pass), drawn from the themes.

Rules: nothing new is found here; every number carries its finding id; a finding the cross-check refuted is not used; a cause that touches something he approved says so. Plain English; the dashboard's names in Arabic in «»; his words: "printer or workshop", never "supplier" or "house" for a maker; blanks, production supplies and packaging are three things; "Management". Write the file as you go.

Constraints: write only ${T}/study/summary.md. No edits to the reports, to src/, public/ or docs/uiux/reference/; no commit, push or posting; no paid tools.

Return: the file's path; the themes, one line each (name, the count of findings, the strongest number); the faults, one line each; the conflicts; the questions kept; what must stay (the ten most important); the ten strongest numbers of today; what was not studied; a short summary.`

phase('Summary')
let summary = await agent(summaryPrompt, { label: 'summary', phase: 'Summary', schema: SUMMARY_SCHEMA, agentType: 'uiux-ux-designer', ...(args && args.summaryModel ? { model: args.summaryModel } : {}) })
if (!summary) return { error: 'the summary did not finish', lenses }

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
    highNotCovered: { type: 'array', items: { type: 'string' } },
    summary: { type: 'string' },
  },
  required: ['verdict', 'recordPath', 'issues', 'summary'],
}

if (args && args.skipGaps) return { lenses: lenses.map(l => ({ id: l.id, causes: l.causes })), summary, review: { verdict: 'not reviewed yet' } }
phase('Gaps')
const qa = await agent(`Task 2026-12-04-admin-panel: look for what the study's summary lost, got wrong or asks twice

Read first: ${T}/brief.md (the rules and "Work economically"); ${T}/study/decisions-digest.md; ${T}/study/summary.md (your subject); ${T}/study/findings-all.md (every finding, with the cross-check verdicts). Open a report, a cross-check record (${T}/study/verify/audits-x1.md to x4.md) or a process check only to settle a point.

Why: the proposal the owner will see is drawn from this summary alone. What it lost will not be fixed; what it got wrong may be shown to him; a question he already answered would cost his trust (his rule: one answer per decision).

Check, with a short script where counting helps:
 1. Every finding of severity high (after the cross-check) is under a theme, in the faults list, or in section 9 with a reason. List the ids that are nowhere.
 2. No theme, number or fault rests on a finding the cross-check marked wrong, not reproduced or "not a fault: he approved it".
 3. Twenty numbers of sections 3 and 4, picked across the themes, traced to their finding and report: the same number, the same screen, the same role.
 4. Each "changes or touches what he approved" is right against the digest, and no theme changes something he approved without saying so (look hardest at «اليوم», the phone bars, «الإنتاج», «الموافقات», the warehouse tabs and the money layout).
 5. Section 7 shows both sides of each conflict and picks none.
 6. Section 8: each question is yes/no with a recommendation; none is already answered (CLAUDE.md, the digest, and gh api repos/smah1064/test/issues/<n>/comments for the issue a question names: read only); questions 1 to 8 keep the process checks' wording; nothing is asked that is really a proposal.
 7. His rules in the wording of sections 2, 3 and 5: no "supplier" or "house" for a printer or workshop; blanks, production supplies and packaging never under one word; no printing in house; prepayment only; "Management"; nothing made without an order.
 8. Sections 2, 3 and 5 can be read by a non-technical owner: no file names, code or jargon in the lines meant for him.
Write your record to ${T}/study/verify/summary.md (the verdict; each issue: section and place, what is wrong, how serious; the high findings not covered).

Constraints: write only that record. Do not edit the summary.

Return: the verdict (pass / pass with fixes / fail); the record's path; the issues (where, what, severity: must fix / should fix / cosmetic); the high finding ids not covered; a short summary.`, { label: 'gaps:summary', phase: 'Gaps', schema: QA_SCHEMA, agentType: 'uiux-qa-reviewer' })

let fixed = false
if (qa) {
  const open = qa.issues.filter(i => i.severity !== 'cosmetic')
  if (qa.verdict !== 'pass' && open.length) {
    const again = await agent(`${summaryPrompt}

THIS IS A CORRECTION ROUND. ${T}/study/summary.md exists. The reviewer's record is ${T}/study/verify/summary.md. Fix exactly these issues in the file, change nothing else, and add at its end a short section "Corrections after the review" listing what you changed:
${open.map(i => ` - [${i.severity}] ${i.where}: ${i.what}`).join('\n')}${(qa.highNotCovered || []).length ? `\nHigh findings that are nowhere in the summary: ${qa.highNotCovered.join(', ')}. Place each under a theme, in the faults, or in section 9 with a reason.` : ''}`, { label: 'fix:summary', phase: 'Gaps', schema: SUMMARY_SCHEMA, agentType: 'uiux-ux-designer', ...(args && args.summaryModel ? { model: args.summaryModel } : {}) })
    if (again) { summary = again; fixed = true }
  }
}

return {
  lenses: lenses.map(l => ({ id: l.id, reportPath: l.reportPath, causes: l.causes, findingsUsed: l.findingsUsed, unplaced: (l.findingsUnplaced || []).length, contradictions: (l.contradictions || []).slice(0, 8) })),
  summary,
  review: qa ? { verdict: qa.verdict, recordPath: qa.recordPath, mustOrShould: qa.issues.filter(i => i.severity !== 'cosmetic'), cosmetic: qa.issues.filter(i => i.severity === 'cosmetic').length, highNotCovered: qa.highNotCovered || [], fixedAfter: fixed, summary: qa.summary } : { verdict: 'not reviewed' },
}
