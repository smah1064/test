export const meta = {
  name: 'admin-process-check-stock-money',
  description: 'Admin panel study: check the stock and money process maps against today\'s code and the owner\'s decisions, and prepare what pages 5 and 6 of the process picture must say',
  phases: [
    { title: 'Check the maps', detail: 'the main lines, exceptions and hand-offs of stock and of money tested; the questions sorted into process facts, proposals and already answered' },
  ],
}

const T = 'docs/uiux/work/2026-12-04-admin-panel'
const SCRATCH = '/tmp/claude-0/s/648517087483/scratchpad/admin'

const SCHEMA = {
  type: 'object',
  properties: {
    verdictStock: { type: 'string', enum: ['reliable', 'reliable after corrections', 'unreliable'] },
    verdictMoney: { type: 'string', enum: ['reliable', 'reliable after corrections', 'unreliable'] },
    recordPath: { type: 'string' },
    tested: { type: 'number' },
    wrong: { type: 'number' },
    corrections: { type: 'array', items: { type: 'string' } },
    stockFlow: { type: 'array', items: { type: 'string' } },
    moneyFlow: { type: 'array', items: { type: 'string' } },
    questionsKept: { type: 'array', items: { type: 'string' } },
    proposals: { type: 'array', items: { type: 'string' } },
    dropped: { type: 'array', items: { type: 'string' } },
    summary: { type: 'string' },
  },
  required: ['verdictStock', 'verdictMoney', 'recordPath', 'tested', 'wrong', 'corrections', 'stockFlow', 'moneyFlow', 'questionsKept', 'proposals', 'summary'],
}

phase('Check the maps')
const out = await agent(`Task 2026-12-04-admin-panel: check the process maps of stock and of money before they are drawn for the owner

Read first, and only this (the brief's section "Work economically" binds you): ${T}/brief.md; then your two subjects, whole: ${T}/study/process-stock.md (404 lines) and ${T}/study/process-money.md (400 lines), both completed an hour ago against today's code (commit 13c7d58). If ${T}/study/decisions-digest.md exists by now, read it (it is the checked short list of what the owner approved); if not, use CLAUDE.md, docs/no-inhouse/plan.md sections 1 and 2 (grep), docs/accounting/decisions.md (grep) and docs/uiux/work/2026-12-04-owner-questions/owner-decisions.md.

Why: the owner said "Make sure you understand the process well". These two maps become pages 5 and 6 of the picture he confirms, and the warehouse and money screens will be reorganized to follow the order of the work as the maps state it. A wrong step, a missing exception, or a question he already answered would cost his trust.

Do, for each map:
 1. The main line (its section 7, "the flow in … lines", and section 1): test every line of the short flow and at least 12 of the detailed steps against today's code (the maps cite file:line) and against the owner's decisions. For each: who does it, on which screen (its name on the dashboard today), what comes next. Mark: holds / wrong / unclear.
 2. The exceptions (section 3) and the hand-offs (section 4): test at least six of each. Is any cycle the owner's rule asks for missing ("what happens when the amount is less, more, late, missing, cancelled")?
 3. Its questions for the owner (section 6): sort each one into
    (a) a fact about how the business runs that only he knows: keep it for the picture, as a yes/no in plain words with a recommendation;
    (b) a proposal to change the dashboard: it does not belong on a picture of how the work runs today; list it under "Proposals for the study" with the map's evidence;
    (c) already answered by him: drop it, with his answer and its source.
    Keep at most three for each map.
 4. The owner's rules, read against every step: blanks, production supplies and packaging are three kinds; a ready-made piece only as a returned item, decided by Management; supplies handed to a printer or workshop count as spent that day; a house's mistake is charged to the house; nothing made without a customer's order; sellers are suppliers and makers are printers and workshops; prepayment only; Operations never sees money.
 5. To settle a doubt on the running dashboard: copy the test data (${SCRATCH}/golden if it exists, otherwise ${SCRATCH}/golden-1) to ${SCRATCH}/process-check2/data, then PREVIEW_LOCK=off PORT=4446 DATA_DIR=${SCRATCH}/process-check2/data ADMIN_PASSWORD=pw node server.js from /home/user/test (sign-ins: ${T}/lab/accounts.md). Sparingly, with real clicks; stop it when you finish.

Write ${T}/study/verify/process-stock-money.md with, for each map:
 A. The verdict and a table of what you tested (step or claim | holds, wrong or unclear | the right statement | source).
 B. "The flow as it should be drawn": 8 to 12 numbered lines, each: who (the role) | does what | on which dashboard screen (its Arabic name in «» as it is today) | what it leads to. Plain words a non-technical owner reads in English; no account numbers, no code names.
 C. "When something goes wrong": the six to eight exceptions that matter most, one or two lines each.
 D. "Hand-offs": who passes to whom, how the next person learns of it, and where work can fall between two people today (say it as a fact, not as a proposal).
 E. The questions kept (at most three), and those dropped with his answer.
 F. "Proposals for the study": the questions that were really proposals, each with the map's evidence.
 G. Corrections the map's author must make (do not edit the maps).

Constraints: write only ${T}/study/verify/process-stock-money.md (and scratch under ${SCRATCH}/process-check2/). No edits to src/, public/ or the reference files; no commit, push or posting; GitHub read only; never the live site; no paid tools.

Return: the two verdicts; the record's path; how many claims you tested and how many were wrong; the corrections as short lines; each map's corrected flow, one line per step; the questions kept; the proposals moved to the study, one line each; the questions dropped with their answers; a short summary.`, { label: 'check:stock+money maps', phase: 'Check the maps', schema: SCHEMA, agentType: 'uiux-qa-reviewer' })

return out || { error: 'the check of the stock and money maps did not finish' }
