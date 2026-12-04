export const meta = {
  name: 'admin-atlas',
  description: 'Admin panel study: photograph and measure every dashboard screen for every role at phone and computer width, then two visual readings of the whole dashboard (phone, computer), each checked and corrected',
  phases: [
    { title: 'Atlas', detail: 'a re-runnable script opens every screen, part and main panel as each role, takes its picture and its measurements' },
    { title: 'Read', detail: 'two visual readings of the whole dashboard: on a phone, and on a computer' },
    { title: 'Check', detail: 'a QA specialist re-measures and tests each reading against the pictures and the record' },
    { title: 'Correct', detail: 'proven corrections applied' },
  ],
}

const T = 'docs/uiux/work/2026-12-04-admin-panel'
const SCRATCH = '/tmp/claude-0/s/648517087483/scratchpad/admin'
const GOLDEN = (args && args.golden) || `${SCRATCH}/golden`

const ATLAS_SCHEMA = {
  type: 'object',
  properties: {
    scriptPath: { type: 'string' },
    reportPath: { type: 'string' },
    places: { type: 'number' },
    pictures: { type: 'number' },
    coverage: { type: 'array', items: { type: 'string' } },
    failed: { type: 'array', items: { type: 'string' } },
    leagues: { type: 'array', items: { type: 'string' } },
    sheets: { type: 'array', items: { type: 'string' } },
    notes: { type: 'string' },
  },
  required: ['scriptPath', 'reportPath', 'places', 'pictures', 'coverage', 'failed', 'leagues', 'notes'],
}
const READ_SCHEMA = {
  type: 'object',
  properties: {
    reportPath: { type: 'string' },
    high: { type: 'number' },
    medium: { type: 'number' },
    low: { type: 'number' },
    top: { type: 'array', items: { type: 'string' } },
    worstScreens: { type: 'array', items: { type: 'string' } },
    mustStay: { type: 'array', items: { type: 'string' } },
    notLooked: { type: 'array', items: { type: 'string' } },
    summary: { type: 'string' },
  },
  required: ['reportPath', 'high', 'medium', 'low', 'top', 'worstScreens', 'summary'],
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
    metricsWrong: { type: 'array', items: { type: 'string' } },
    corrections: { type: 'array', items: { type: 'string' } },
    summary: { type: 'string' },
  },
  required: ['verdict', 'recordPath', 'tested', 'wrong', 'weak', 'corrections', 'summary'],
}

phase('Atlas')
const atlas = await agent(`Task 2026-12-04-admin-panel, the atlas: every dashboard screen, for every role, photographed and measured

Read first: ${T}/brief.md (the owner's request, the yardsticks, the rules, how to run the dashboard); ${T}/lab/README.md and accounts.md (the test data and the local sign-in for each role); docs/uiux/work/2026-12-04-site-study/ux-admin.md section 1 (the map of the dashboard) and measurements.md (how an earlier study measured); and, if they exist, ${T}/study/ia.md (the full tree of places for each role) and ${T}/study/components.md (the classes of each kind of part: use them to recognise main buttons, pills and tabs).

Objective: "cleaner" and "more organized" have to be seen across the whole dashboard at once, and measured, not judged screen by screen from memory. Build the tool that opens every place in the dashboard as each role, takes its picture and measures it, so that (a) designers can read the whole dashboard side by side, (b) the owner's "before" has numbers, and (c) the same script can later measure the "after".

What to build: ${T}/lab/atlas.js, re-runnable: node atlas.js --port <port> --out <folder> [--role <name>] [--width 360|1366] [--lang ar|en]. It signs in as each role from accounts.md, finds that role's menu from the page itself (not from a fixed list), and opens every menu screen, every part or tab inside it (the nine parts of «المخزن», the twelve of «الحسابات», the parts of «التسويق», and any other strip of tabs), and the main panels (an order's panel in three different states, a job's panel, the product editor, a stock item's card, a supplier's page and a house's page). For each place it saves:
 - a full-page picture (WebP, scale 1, quality about 60), cut at 3,120 px tall at the phone width and 2,400 px at the computer width, with the true height recorded;
 - measurements taken from the page: the true height in screens; how many visible things can be tapped in the first screenful and on the whole page; how many buttons are styled as the main action; how many different font sizes, font weights, text colours and background colours show in the first screenful; how many pills or tags and how many different colour pairs among them; the smallest tap target and how many are under 44 px (phone width); how many form fields; how many words in the first screenful; whether the page scrolls sideways; how many texts are cut off (scrollWidth greater than clientWidth with hidden overflow); how many tabs each strip has and whether it overflows; and the time the page took to settle.
Runs: every role at 360 x 780 and at 1366 x 800 in Arabic; Management also in English at both widths.

Where things go:
 - Raw pictures: ${SCRATCH}/atlas/<role>/<width>/<lang>/<nn>-<place>.webp. NOT in the repository: there are too many.
 - In the repository: ${T}/atlas/metrics.json (one record per picture: role, width, language, place, its path in the menu, the picture's path, every measurement); ${T}/atlas/sheets/ (contact sheets, WebP, each under 400 KB: for each role and width, the first screen of each of its places side by side as thumbnails with the place's name under each, about 240 px wide for phone thumbnails and 420 px for computer ones; and for each width one or more sheets with ALL of Management's places); and ${T}/study/atlas.md.
 - ${T}/study/atlas.md holds: how to run the script; the coverage (places x roles x widths x languages: how many, what failed and why); league tables from metrics.json: at the phone width the 15 tallest pages, the 15 with the most things to tap in the first screenful, the 15 with the most different text sizes and colours, the 15 with the most tap targets under 44 px, every page that scrolls sideways, every page with cut-off texts, the longest strips of tabs; the top 10 of each at the computer width; for each role the average and the worst of each number; and the places a role reaches from its menu that failed to load or were empty.

How: cp -r ${GOLDEN} ${SCRATCH}/atlas/data, then PREVIEW_LOCK=off PORT=4433 DATA_DIR=${SCRATCH}/atlas/data ADMIN_PASSWORD=pw node server.js from /home/user/test. The machine is shared with other specialists: 60 s waits, one browser, a fresh browser context for each role. Before any picture of «الافتتاح الخاص», cover invitation codes and links with a grey box. Order of work: first the whole set for Management in Arabic at both widths, then the other roles, then English. If time runs short, drop English at the computer width first, and say so. Aim for about 45 minutes. Look at a sample of the pictures and at every contact sheet before you return: a sheet of blank or half-loaded screens is worse than none. Stop your server and close your browser when you finish.

Constraints: write only ${T}/lab/atlas.js, ${T}/atlas/, ${T}/study/atlas.md and ${SCRATCH}/atlas/. The rules in brief.md apply (no edits to src/, public/ or the reference files; no commit, push or posting; never the live site; no paid tools).

Return: the script and report paths; how many places and pictures; the coverage as short lines (role, width, language: count); what failed; the league tables' top five rows each, as short lines; the sheet paths; notes.`, { label: 'atlas', phase: 'Atlas', schema: ATLAS_SCHEMA, agentType: 'uiux-ui-designer' })

if (!atlas) return { error: 'the atlas did not finish' }
log(`Atlas: ${atlas.places} places, ${atlas.pictures} pictures; ${atlas.failed.length} failed`)

const WIDTHS = [
  { id: 'phone', code: 'VP', px: '360', what: 'a phone (360 x 780)', own: 'reach of the main action by the thumb; sticky bars that cover content; strips of tabs; tables and long forms on a narrow screen; what fills the first screenful', port: 4435 },
  { id: 'desk', code: 'VD', px: '1366', what: 'a computer (1366 x 800)', own: 'wasted width and very long lines; side panels against full pages; the columns of tables; the menu\'s weight against the content; what fills the first screenful', port: 4437 },
]

const results = await pipeline(
  WIDTHS,
  w => agent(`Task 2026-12-04-admin-panel, the visual reading of the whole dashboard on ${w.what}

Read first: ${T}/brief.md (the owner's request; what "cleaner" and "more organized" mean here; keep today's look); ${T}/study/atlas.md and ${T}/atlas/metrics.json (every screen measured); then LOOK: every contact sheet for ${w.px} px in ${T}/atlas/sheets/, the full pictures (in ${SCRATCH}/atlas/<role>/${w.px}/<lang>/) of the 25 worst screens by the league tables, and at least one screen from each menu group for each role. Then docs/uiux/reference/design-system.md; ${T}/study/components.md if it exists; and, for comparison, the look the owner approved on 29 Nov (docs/uiux/admin-redesign-2026-11-29/PICTURES.md and a sample of pictures-all/ for each screen).

Objective: say exactly, as a visual designer, why the dashboard does not look clean and organized at this width, what is already clean, and what a clean version of each kind of screen would keep, calm, group or drop. The owner keeps today's look (colours, fonts, buttons): the change is in structure, order, amount and consistency, not in a new style.

For each kind of screen (a "today" home; a list of work; a detail panel; a form; a screen with a strip of parts; a report or table; a settings page) and for the worst screens one by one:
 - Hierarchy: what the eye lands on first, second and third, and whether that is what this role needs first. How many things compete at the strongest level of emphasis?
 - Density and rhythm: the spacing steps in use; cramped and loose areas; faults of alignment; uneven rows and cards; long unbroken blocks.
 - Consistency: the same part drawn differently on two screens (name both, crop both).
 - Colour load: how many colours carry meaning on one screen; pills and tags; colour that carries no meaning.
 - Text: the sizes in use, long labels, cut-off or wrapped texts, mixed digits, mixed directions.
 - Particular to this width: ${w.own}.
 - Right-to-left faults: icons, alignment, mixed-direction text.
 - Drift: where screens added after 29 Nov moved away from the look he approved.

Expected output: ${T}/study/visual-${w.id}.md with:
 1. The ten things that most make the dashboard look cluttered or disorganized at this width, each with two or three example crops (${T}/shots/visual-${w.id}/, WebP, scale 1, each under 150 KB) and the numbers from metrics.json that show it.
 2. For each kind of screen: the clean skeleton in words, with measurements (what sits at the top, what is grouped, what goes behind a "more", the spacing), built only from parts that exist today.
 3. The twenty worst screens one by one: keep / calm / group / drop.
 4. A findings table in the brief's exact shape, ids ${w.code}-01 and up.
 5. What already looks clean and must stay, with examples.
 6. What you did not look at.

You may run your own copy to look closer: cp -r ${GOLDEN} ${SCRATCH}/visual-${w.id}/data, PREVIEW_LOCK=off PORT=${w.port} DATA_DIR=${SCRATCH}/visual-${w.id}/data ADMIN_PASSWORD=pw node server.js from /home/user/test (sign-ins in ${T}/lab/accounts.md; 60 s waits; stop it when you finish).

Constraints: write only ${T}/study/visual-${w.id}.md and ${T}/shots/visual-${w.id}/. The rules in brief.md apply. Something he approved is not a fault: you may propose changing it, marked "changes what he approved (what, date, source)". Describe in words and crops; do not draw mock-ups yet.

Return: the report path; the number of findings by severity; your twelve most important findings (id and one line each); the twenty worst screens as short lines (screen: the main reason); the five things that must stay; what you did not look at; a five-line summary.`, { label: `read:${w.id}`, phase: 'Read', schema: READ_SCHEMA, agentType: 'uiux-ui-designer' }),
  (read, w) => {
    if (!read) return null
    return agent(`Task 2026-12-04-admin-panel, check of the visual reading on ${w.what}

Read first: ${T}/brief.md; the report ${T}/study/visual-${w.id}.md and its crops in ${T}/shots/visual-${w.id}/; ${T}/study/atlas.md and ${T}/atlas/metrics.json; the contact sheets for ${w.px} px in ${T}/atlas/sheets/; the ledgers ${T}/study/ledger-history.md and ledger-inflight.md (what the owner approved, and what is in flight); ${T}/lab/accounts.md.

Why: this reading will decide what the owner is shown as "cluttered" and what a "clean" screen looks like, and its numbers will be quoted to him as the "before". Treat it as unproven.

What to do:
 1. Numbers: on your own copy (cp -r ${GOLDEN} ${SCRATCH}/visual-${w.id}-check/data; PREVIEW_LOCK=off PORT=${w.port + 40} DATA_DIR=${SCRATCH}/visual-${w.id}-check/data ADMIN_PASSWORD=pw node server.js from /home/user/test) measure twelve records of metrics.json by hand at ${w.px} px (height, things to tap in the first screenful, tap targets under 44 px, cut-off texts) and compare. A league table built on a wrong measurement misleads everyone: list each record that is off by more than a tenth.
 2. Claims: for every high-severity finding and at least twelve others, look at the full picture and the crop. Is it true as described, on the screens named? Mark each: holds / weak / wrong / not checked.
 3. Sort every finding against the record: clear / changes-approved (what, when, where) / already-sent (which issue) / duplicate / collides (with work in flight) / breaks-rule (asks for a new look, or breaks an owner rule).
 4. The "clean skeleton" of each kind of screen: does it use only parts that exist today, does it keep today's look, and would it hide something a role needs (check against ${T}/study/process.md if it exists)?
 5. What did it miss? Look through the contact sheets yourself and name the screens or problems it does not mention.
Do not edit the report. Write your record to ${T}/study/verify/visual-${w.id}.md (the verdict; the measured records; a table of every finding: id | evidence | decision | source | note; what was missed; what you could not check) and the findings table as JSON to ${T}/study/verify/visual-${w.id}.json (an array of objects with the keys id, evidence, decision, source, note). Stop your server when you finish.

Constraints: write only those two files. The rules in brief.md apply.

Return: the verdict; the record path; how many findings you tested, how many were wrong and how many weak; how many change something he approved; the metrics records that were wrong (short lines); the corrections needed, one line each; a short summary.`, { label: `check:${w.id}`, phase: 'Check', schema: CHECK_SCHEMA, agentType: 'uiux-qa-reviewer' })
      .then(critic => ({ read, critic }))
  },
  (pair, w) => {
    if (!pair) return null
    const { read, critic } = pair
    const base = { id: w.id, reportPath: read.reportPath, worstScreens: (read.worstScreens || []).slice(0, 20), mustStay: (read.mustStay || []).slice(0, 5) }
    if (!critic) return { ...base, state: 'not checked', high: read.high, medium: read.medium, low: read.low, top: read.top.slice(0, 12), summary: read.summary }
    if (!critic.corrections.length) return { ...base, state: 'checked, nothing to correct', verdict: critic.verdict, high: read.high, medium: read.medium, low: read.low, top: read.top.slice(0, 12), metricsWrong: critic.metricsWrong || [], summary: read.summary }
    return agent(`Task 2026-12-04-admin-panel, corrections to the visual reading on ${w.what}

Read ${T}/brief.md, the report ${T}/study/visual-${w.id}.md and the checker's record ${T}/study/verify/visual-${w.id}.md (verdict: ${critic.verdict}). Apply every correction the checker proved: look at the picture yourself first; correct or withdraw (to a "Withdrawn" list with the reason) what is wrong or overstated; set the "changes what he approved?" column from the checker's decisions; move what is already sent to a "Not raised again" list; add what was missed after looking at it; fix any number the checker re-measured. Where you find the checker wrong, keep the row and say why in a short "Disputed" list. Add as the first line: "Checked and corrected on 4 Dec 2026 (record: study/verify/visual-${w.id}.md)".

Constraints: write only ${T}/study/visual-${w.id}.md and ${T}/shots/visual-${w.id}/. The rules in brief.md apply.

Return: the report path; the number of findings by severity now; the twelve most important findings now (id and one line each); the twenty worst screens as short lines; the five things that must stay; what you did not look at; a five-line summary.`, { label: `correct:${w.id}`, phase: 'Correct', schema: READ_SCHEMA, agentType: 'uiux-ui-designer' })
      .then(fix => fix
        ? { ...base, state: 'checked and corrected', verdict: critic.verdict, high: fix.high, medium: fix.medium, low: fix.low, top: fix.top.slice(0, 12), worstScreens: (fix.worstScreens || []).slice(0, 20), metricsWrong: critic.metricsWrong || [], summary: fix.summary }
        : { ...base, state: 'checked, corrections not applied', verdict: critic.verdict, corrections: critic.corrections.slice(0, 12), high: read.high, medium: read.medium, low: read.low, top: read.top.slice(0, 12), metricsWrong: critic.metricsWrong || [], summary: read.summary })
  }
)

return {
  atlas: { scriptPath: atlas.scriptPath, reportPath: atlas.reportPath, places: atlas.places, pictures: atlas.pictures, coverage: atlas.coverage.slice(0, 20), failed: atlas.failed.slice(0, 20), leagues: atlas.leagues.slice(0, 40), sheets: (atlas.sheets || []).slice(0, 30), notes: atlas.notes },
  readings: results.filter(Boolean),
  missing: WIDTHS.filter((w, i) => !results[i]).map(w => w.id),
}
