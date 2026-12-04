export const meta = {
  name: 'admin-atlas-lean',
  description: 'Admin panel study: one script opens every dashboard screen, part and main panel as each role at phone and computer width, and saves its picture, its texts and controls, and its measurements',
  phases: [
    { title: 'Atlas', detail: 'every screen for every role: picture, texts and controls, measurements, contact sheets, league tables' },
  ],
}

const T = 'docs/uiux/work/2026-12-04-admin-panel'
const SCRATCH = '/tmp/claude-0/s/648517087483/scratchpad/admin'
const GOLDEN = (args && args.golden) || `${SCRATCH}/golden`
const MODEL = (args && args.model) || 'sonnet'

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
phase('Atlas')
const atlas = await agent(`Task 2026-12-04-admin-panel, the atlas: every dashboard screen, for every role, photographed and measured

Read first, and only this (the brief's section "Work economically" binds you): ${T}/brief.md (the owner's request, the yardsticks, the rules, how to run the dashboard); ${T}/lab/README.md and accounts.md (the test data and the local sign-in for each role); section 1 of docs/uiux/work/2026-12-04-site-study/ux-admin.md (the map of the dashboard: find it with grep -n "^## " and read only that section); public/admin.html (the menu) and the first 80 lines of docs/uiux/reference/design-system.md's section on buttons and pills (grep) to recognise main buttons, pills and tabs.

Objective: "cleaner" and "more organized" have to be seen across the whole dashboard at once, and measured, not judged screen by screen from memory. Build the tool that opens every place in the dashboard as each role, takes its picture and measures it, so that (a) designers can read the whole dashboard side by side, (b) the owner's "before" has numbers, and (c) the same script can later measure the "after".

What to build: ${T}/lab/atlas.js, re-runnable: node atlas.js --port <port> --out <folder> [--role <name>] [--width 360|1366] [--lang ar|en]. It signs in as each role from accounts.md, finds that role's menu from the page itself (not from a fixed list), and opens every menu screen, every part or tab inside it (the nine parts of «المخزن», the twelve of «الحسابات», the parts of «التسويق», and any other strip of tabs), and the main panels (an order's panel in three different states, a job's panel, the product editor, a stock item's card, a supplier's page and a house's page). For each place it saves:
 - a full-page picture (WebP, scale 1, quality about 60), cut at 3,120 px tall at the phone width and 2,400 px at the computer width, with the true height recorded;
 - a dump for the specialists who will study the screen without opening it again: every visible text in reading order, and every control (its label, its kind: button, link, tab, field, select, toggle; its width and height; whether it is styled as the main action; whether it is in the first screenful), as one JSON file per place;
 - measurements taken from the page: the true height in screens; how many visible things can be tapped in the first screenful and on the whole page; how many buttons are styled as the main action; how many different font sizes, font weights, text colours and background colours show in the first screenful; how many pills or tags and how many different colour pairs among them; the smallest tap target and how many are under 44 px (phone width); how many form fields; how many words in the first screenful; whether the page scrolls sideways; how many texts are cut off (scrollWidth greater than clientWidth with hidden overflow); how many tabs each strip has and whether it overflows; and the time the page took to settle.
Runs: every role at 360 x 780 and at 1366 x 800 in Arabic; Management also in English at both widths.

Where things go:
 - Raw pictures and dumps: ${SCRATCH}/atlas/<role>/<width>/<lang>/<nn>-<place>.webp and .json. NOT in the repository: there are too many.
 - In the repository: ${T}/atlas/metrics.json (one record per picture: role, width, language, place, its path in the menu, the picture's path, every measurement); ${T}/atlas/sheets/ (contact sheets, WebP, each under 400 KB: for each role and width, the first screen of each of its places side by side as thumbnails with the place's name under each, about 240 px wide for phone thumbnails and 420 px for computer ones; and for each width one or more sheets with ALL of Management's places); and ${T}/study/atlas.md.
 - ${T}/study/atlas.md holds: how to run the script; how a specialist finds the picture, the dump and the numbers of one place for one role (one example command each); the coverage (places x roles x widths x languages: how many, what failed and why); league tables from metrics.json: at the phone width the 15 tallest pages, the 15 with the most things to tap in the first screenful, the 15 with the most different text sizes and colours, the 15 with the most tap targets under 44 px, every page that scrolls sideways, every page with cut-off texts, the longest strips of tabs; the top 10 of each at the computer width; for each role the average and the worst of each number; and the places a role reaches from its menu that failed to load or were empty.

How: cp -r ${GOLDEN} ${SCRATCH}/atlas/data, then PREVIEW_LOCK=off PORT=4433 DATA_DIR=${SCRATCH}/atlas/data ADMIN_PASSWORD=pw node server.js from /home/user/test. The machine is shared with other specialists: 60 s waits, one browser, a fresh browser context for each role. Before any picture of «الافتتاح الخاص», cover invitation codes and links with a grey box. Order of work: first the whole set for Management in Arabic at both widths, then the other roles, then English. If time runs short, drop English at the computer width first, and say so. Aim for about 45 minutes. Look at a sample of the pictures and at every contact sheet before you return: a sheet of blank or half-loaded screens is worse than none. Stop your server and close your browser when you finish.

Constraints: write only ${T}/lab/atlas.js, ${T}/atlas/, ${T}/study/atlas.md and ${SCRATCH}/atlas/. The rules in brief.md apply (no edits to src/, public/ or the reference files; no commit, push or posting; never the live site; no paid tools).

Return: the script and report paths; how many places and pictures; the coverage as short lines (role, width, language: count); what failed; the league tables' top five rows each, as short lines; the sheet paths; notes.`, { label: 'atlas', phase: 'Atlas', schema: ATLAS_SCHEMA, model: MODEL })

if (!atlas) return { error: 'the atlas did not finish' }
return { scriptPath: atlas.scriptPath, reportPath: atlas.reportPath, places: atlas.places, pictures: atlas.pictures, coverage: atlas.coverage.slice(0, 20), failed: atlas.failed.slice(0, 20), leagues: atlas.leagues.slice(0, 40), sheets: (atlas.sheets || []).slice(0, 30), notes: atlas.notes }
