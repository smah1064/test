export const meta = {
  name: 'admin-audit-crosscheck',
  description: 'Admin panel study: a second specialist tries to refute the audits\' most serious findings on a fresh copy of the dashboard, before anything is built on them',
  phases: [
    { title: 'Cross-check', detail: 'each high finding and each reported fault reproduced a second way, checked against today\'s code and the owner\'s decisions' },
  ],
}

// args: { golden: '<path>', parts: [{ id: 'x1', port: 4451, reports: ['study/area-production.md', 'study/day-ops.md'] }, ...] }
const T = 'docs/uiux/work/2026-12-04-admin-panel'
const SCRATCH = '/tmp/claude-0/s/648517087483/scratchpad/admin'
const GOLDEN = (args && args.golden) || `${SCRATCH}/golden`
const PARTS = (args && args.parts) || []

const SCHEMA = {
  type: 'object',
  properties: {
    recordPath: { type: 'string' },
    checked: { type: 'number' },
    confirmed: { type: 'number' },
    corrected: { type: 'number' },
    notReproduced: { type: 'number' },
    wrong: { type: 'number' },
    notAFault: { type: 'number' },
    verdicts: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          verdict: { type: 'string', enum: ['confirmed', 'confirmed with a correction', 'not reproduced', 'wrong', 'not a fault: he approved it', 'already built or in flight'] },
          severity: { type: 'string', enum: ['high', 'medium', 'low'] },
          note: { type: 'string' },
          sameAs: { type: 'string' },
        },
        required: ['id', 'verdict', 'severity', 'note'],
      },
    },
    faults: { type: 'array', items: { type: 'string' } },
    summary: { type: 'string' },
  },
  required: ['recordPath', 'checked', 'confirmed', 'verdicts', 'faults', 'summary'],
}

function prompt(p) {
  return `Task 2026-12-04-admin-panel: cross-check ${p.id}: try to refute the most serious findings of ${p.reports.length} audit reports

Read first, and only this (the section "Work economically" of the brief binds you):
 1. ${T}/brief.md: the task, the rules, the findings format.
 2. ${T}/study/decisions-digest.md: what the owner approved, declined or has in flight, and what went live this morning. (One known slip in it: line 31 gives the storekeeper's phone bar as «اليوم», «المخزن», «الإنتاج»; on the screen it is «اليوم», «المخزن», «المزيد».)
 3. ${T}/lab/README.md and accounts.md: the test data and the local sign-in for each role.
 4. The reports: ${p.reports.map(r => `${T}/${r}`).join(', ')}. In each, read the findings table and, for the findings you check, the part of the report that describes them (grep the id). Do not read the rest.

Why: five specialists walked the dashboard and reported what makes the work hard. The proposal the owner will see is drawn from their findings, starting with the serious ones. Each specialist worked alone and fast; a finding may be a misreading, a slip of the test script, something the owner approved on purpose, or something already fixed this morning. This morning a sheet reached him with cards that claimed more than they showed, and he noticed. Your job is to be the sceptic: a finding stands only if you see it yourself.

Check: every finding of severity high, and every finding whose kind is "fault" whatever its severity (${p.extra || 'no others'}). For each one:
 - Reproduce it on your own copy with real clicks, a different way from the report's when you can (another order, another role's sign-in, the other width), and read the code the report cites at today's commit. A number (taps, pixels, counts) is measured again once.
 - Look in the digest: did he approve exactly this (then it is not a fault; it may still be proposed as a change, and must say so)? Was it built or changed this morning, or is it already in a design task?
 - Decide: confirmed / confirmed with a correction (say what is different: the number, the role, the screen, the cause) / not reproduced (what you did and what you saw) / wrong (why) / not a fault: he approved it (what, date, source) / already built or in flight (where).
 - Judge the severity yourself (high: it stops the work, loses money or stock, misleads a decision or breaks one of his rules; medium: it costs time every day; low: it is untidy), and say when two findings in these reports are the same problem (keep one id, list the others).
Then list the real faults (broken behaviour, not design) you confirmed, one line each with the shortest way to see it: they go to the owner as a separate list.

Your own copy: cp -r ${GOLDEN} ${SCRATCH}/${p.id}/data; PREVIEW_LOCK=off PORT=${p.port} DATA_DIR=${SCRATCH}/${p.id}/data ADMIN_PASSWORD=pw node server.js from /home/user/test; scripts and pictures in ${SCRATCH}/${p.id}/. Playwright is installed (require('playwright'), chromium.launch(); never playwright install). Real clicks and taps (locator.click, tap; never element.click() inside evaluate). Give waits 60 s; the machine is shared with other specialists, so a slow answer is not a fault. Put several findings in one script and read its log. Stop your server and close your browser when you finish.

Write ${T}/study/verify/${p.file} as you go: one table (id | the finding in one line | what I did | verdict | the corrected statement, if any | severity now | same as), then the confirmed faults, then what you could not check and why.

Constraints: write only that record and ${SCRATCH}/${p.id}/. Do not edit the reports. No edits to src/, public/ or docs/uiux/reference/; no commit, push or posting; never the live site; no paid tools; no real people's details; never an invitation code or link in a record or picture.

Return: the record's path; how many findings you checked and the count of each verdict; for each finding its id, verdict, severity now, a one-line note and the id it duplicates if any; the confirmed faults, one line each; a short summary.`
}

phase('Cross-check')
const results = await parallel(PARTS.map(p => () =>
  agent(prompt(p), { label: `crosscheck:${p.id}`, phase: 'Cross-check', schema: SCHEMA, agentType: 'uiux-qa-reviewer' })
    .then(r => r && { id: p.id, reports: p.reports, ...r })
))
const done = results.filter(Boolean)
log(`Cross-check: ${done.length} of ${PARTS.length} parts finished; ${done.reduce((n, r) => n + r.checked, 0)} findings checked, ${done.reduce((n, r) => n + r.confirmed, 0)} confirmed as written`)
return { parts: done, missing: PARTS.filter(p => !done.find(d => d.id === p.id)).map(p => p.id) }
