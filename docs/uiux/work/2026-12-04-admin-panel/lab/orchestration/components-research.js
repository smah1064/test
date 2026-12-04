export const meta = {
  name: 'admin-components-research',
  description: 'Admin panel study: the map of the dashboard\'s parts (how many versions of each, which one to keep) and what good practice says about dashboards like this one, each checked',
  phases: [
    { title: 'Map', detail: 'every part of the dashboard and its versions, from the code and the running copy; outside practice from named sources' },
    { title: 'Check', detail: 'a second specialist tests the counts and the sources' },
    { title: 'Correct', detail: 'proven corrections applied' },
  ],
}

const T = 'docs/uiux/work/2026-12-04-admin-panel'
const SCRATCH = '/tmp/claude-0/s/648517087483/scratchpad/admin'
const SEED = '/tmp/claude-0/s/648517087483/scratchpad/data-admin'

const ITEMS = [
  {
    id: 'components',
    agentType: 'uiux-design-system',
    checker: 'uiux-qa-reviewer',
    prompt: `Task 2026-12-04-admin-panel, groundwork: the map of the dashboard's parts

Read first: ${T}/brief.md (the owner's request, the yardsticks for "cleaner", the areas and their codes, the rules, how the dashboard is run locally). Then your own reference docs/uiux/reference/design-system.md, and docs/uiux/work/2026-12-04-site-study/ui.md and measurements.md (what an earlier study measured).

Objective: "cleaner" for the owner means, among other things, that the same part looks and behaves the same everywhere. The dashboard was built by several chats at once, and there are at least two families of parts (the shell's na-* classes and the warehouse's .whm). The designers who follow need one exact answer to: for each kind of part, how many versions exist, on which screens, which ONE should stay, and what the cheapest path to one family is. You own that answer.

What to cover (the dashboard only: public/admin.html, public/js/admin*.js, public/css/admin*.css, and the dashboard's texts in public/js/i18n-admin*.js or wherever they live):
 1. Page skeleton: the header of a screen (title, sub-line, actions), tabs and sub-tabs, filter bars and chips, search, the content area, the bottom bar on a phone, sticky action bars.
 2. Lists and tables: rows, cards, tables that turn into cards on a phone, group headers, counters, pagination or "show more", sorting.
 3. Panels: side panels, sheets, dialogs, confirm boxes, full-screen editors; how each opens, closes, scrolls and where its main button sits.
 4. Forms: fields, labels, hints, required marks, errors, selects, date and number fields, file uploads, toggles, steppers; field text size; the way a form is saved (button place and wording).
 5. Buttons: primary, secondary, danger, text, icon-only; sizes; how many primaries appear per screen.
 6. Status: pills and tags (every class, colour pair and its measured contrast), badges, counters, progress.
 7. Messages: notes, warnings, errors, success, toasts; empty, loading, "couldn't load", no-permission states.
 8. Numbers, money, dates, digits (Arabic or Western), units, separators.
 9. Icons and emoji used as icons.
 10. Spacing, radius, shadows, type sizes actually used (count the distinct values).

How: read the code and count with grep (give the command or the file:line for every count). To see the parts rendered, run your own copy: cp -r ${SEED} ${SCRATCH}/components/data (an earlier study's data; a richer set is being built and is not ready yet), then PREVIEW_LOCK=off PORT=4436 DATA_DIR=${SCRATCH}/components/data ADMIN_PASSWORD=pw node server.js from /home/user/test; the dashboard is at /admin (password pw). Take a small picture of each version of each part (clipped to the part) at 360 px and 1366 px into ${T}/shots/components/, named by part and version. Stop your server when you finish.

Expected output: ${T}/study/components.md with:
 1. The matrix: one table per kind of part; rows = versions (class or pattern, file:line, the picture), columns = the screens (by the brief's area codes) that use it, with the count of uses.
 2. For each kind: the ONE to keep and why (most used, approved by the owner, most accessible), and what each other version must change to become it (small / medium / large for the main chat).
 3. The clean page skeleton: one description, with measurements, of how every dashboard screen should be laid out (header, tabs, filters, list, panel, actions) at 360 and 1366, built only from parts that exist today.
 4. The numbers that show the mess, in one table (for example: how many pill classes, how many button heights, how many distinct font sizes, how many colour codes outside the tokens, how many versions of a filter bar, how many ways a panel closes).
 5. The cheapest path to one family, in ordered steps the main chat could take one at a time without redrawing screens, each with its effort and what the owner would see change.
 6. Accessibility faults found on the way (contrast pairs under 4.5:1 with the measured ratio, tap targets under 44 px on a phone, field text under 16 px on a phone, missing focus rings), each with file:line.
 7. Proposed additions or changes to docs/uiux/reference/design-system.md, as a list for a later task (do not edit the reference now).
 8. What you did not check.

Acceptance criteria: every count can be reproduced from the command or file:line you give; every "keep this one" has a reason; nothing in the skeleton needs a new visual identity (the owner keeps today's look). Mark anything that would change what he approved as the brief's rule 2 says.

Constraints: write only ${T}/study/components.md and ${T}/shots/components/. The rules in brief.md apply (no edits to src/, public/ or docs/uiux/reference/; no commit, push or posting; no live site; no paid tools). Stop only your own server.

Return: the path; the numbers table as a list of short lines; the ten most important "one to keep" decisions, one line each; the ordered steps of the cheapest path, one line each; accessibility faults (count and the worst five); what you did not check.`,
    check: `Task 2026-12-04-admin-panel, check of the map of the dashboard's parts

Read first: ${T}/brief.md, then ${T}/study/components.md and the pictures it cites in ${T}/shots/components/.

The designers will build the "cleaner" proposal on this map: which version of each part stays, and the numbers that show the mess. A wrong count or a wrong "keep this one" will be shown to the owner. Try to break it:
 1. Re-run or re-derive at least 20 of its counts from the code (grep in public/admin.html, public/js/admin*.js, public/css/admin*.css) and compare. Include every number in its "numbers that show the mess" table.
 2. For each "one to keep": is it really the most used or the approved one? Check against docs/uiux/reference/design-system.md and, where the owner approved a look (issues #67, #122, #240, #251; the warehouse look of 3 Dec), against that record. Flag a choice that would silently change what he approved.
 3. Look for kinds of part it missed: open ten dashboard screens on your own copy (cp -r ${SEED} ${SCRATCH}/components-check/data; PREVIEW_LOCK=off PORT=4476 DATA_DIR=${SCRATCH}/components-check/data ADMIN_PASSWORD=pw node server.js from /home/user/test; /admin, password pw) at 360 and 1366 and list any part on screen that the map does not name.
 4. Re-measure five of its contrast ratios and five of its tap-target sizes.
 5. Is the "cheapest path" really ordered so that each step stands alone? Name any step that depends on a later one.
Do not rewrite the map. Write your record to ${T}/study/verify/components.md: the verdict, a table of what you re-checked (claim, holds or wrong, the right value and how you got it), what was missed, and what you could not check. Stop your server when you finish.

Constraints: write only ${T}/study/verify/components.md. The rules in brief.md apply.

Return: the verdict (reliable / reliable after corrections / unreliable); the record path; how many claims you re-checked and how many were wrong; the corrections, one line each; a short summary.`,
  },
  {
    id: 'research',
    agentType: undefined,
    checker: undefined,
    prompt: `Task 2026-12-04-admin-panel, groundwork: what good practice says about a dashboard like this one

Read first: ${T}/brief.md (the owner's request, the yardsticks, the scope, the rules). Then docs/uiux/reference/standards.md (the standards this account already holds) and docs/uiux/work/2026-12-04-site-study/ux-admin.md section 1 (the map of the dashboard: 24 menu screens in six groups, six roles), so your research answers this dashboard's real problems and not dashboards in general.

Objective: the designers who will reorganize this dashboard need outside evidence for their choices: principles and proven patterns from named, reliable sources, so that what we recommend to the owner rests on more than taste. The dashboard is a back office for a small made-to-order business: orders, outsourced production with several steps, stock, bookkeeping, a product catalogue, a small team with six roles, used mostly on a phone, in Arabic (right to left) first and English second.

Privacy rule (important): search the web in GENERIC terms only. Never put the business's name, the owner's name, the site's address, product names or anything from the repository into a search or a request to an outside service.

Questions to answer, each with sources:
 1. Navigation for a tool with 20 to 30 destinations and several roles: how many top-level items, grouping by task or by object, role-based menus, a bottom bar on phones (how many items, what goes in "more"), where settings and rarely used screens go, naming of menu items.
 2. A role's home screen ("today"): what belongs on it, how many items, work queues against charts, counts that link to filtered lists.
 3. Lists of work (orders, jobs): filters, saved views or tabs by state, search, density, what a row must show, bulk actions, tables on phones.
 4. Detail panels and long records (an order with many pieces): side panel against full page, sections and progressive disclosure, where the main action sits, sticky actions on phones, timelines.
 5. Multi-step work with hand-offs (send out, receive back, check, gather, ship): steppers, status wording, showing "what is next and who has it", exception handling (late, short, damaged, redo).
 6. Forms in back-office tools: length, defaults, inline validation, destructive actions and undo, confirmations.
 7. Cognitive load and clutter: what the research says about choice overload, recognition against recall, consistency, visual hierarchy, density on phones; how to decide what to remove.
 8. Consistency across modules built by different teams: design systems, one component per job, how to converge without a redesign.
 9. Empty, loading, error and no-permission states in admin tools.
 10. Right-to-left and bilingual dashboards: mirroring, numerals, mixed-direction text, icons that flip or not, phone ergonomics.
 11. Accessibility that matters most for a phone-first back office (WCAG 2.2 AA items: target size, contrast, focus, reflow, status messages).
 12. How to measure "easier" before and after without real users: task step counts, keystroke-level estimates, heuristic evaluation (state the method's limits).

Sources to prefer: standards and primary research (W3C WCAG 2.2 and its Understanding documents, ISO 9241 summaries), long-standing usability research publishers, the public design-system documentation of large admin products (their guidance pages for navigation, tables, forms, empty states, mobile patterns), platform guidelines for phones and for right-to-left layouts. Use the WebSearch tool (load it with ToolSearch: select:WebSearch) and read the pages themselves (the web-fetch agent or a fetch tool if you have one), not only search snippets. For design-system or framework documentation you may also use Context7 through the connector (ToolSearch: select:mcp__Context7__resolve-library-id,mcp__Context7__query-docs). If a source cannot be opened, say so and do not cite it.

Expected output: ${T}/study/research.md with:
 1. Fifteen to twenty-five principles, each: the principle in one line; what it means for THIS dashboard in one or two lines (which screens or which of the yardsticks it speaks to); the source (title, publisher, address, the date you read it); and how strong the evidence is (standard / research with data / expert guidance / common practice).
 2. Pattern notes for the twelve questions above: the recommended pattern, when it fails, and the source.
 3. A one-page checklist the area auditors can hold against a screen (25 to 35 yes/no lines), each line traced to a principle.
 4. Where sources disagree, both sides.
 5. What you could not find or open.

Acceptance criteria: every principle has a source you opened yourself; no invented statistics, and any number comes with its source and the context it was measured in; nothing about this business went into a search.

Constraints: write only ${T}/study/research.md. The rules in brief.md apply (no edits elsewhere; no commit, push or posting; no paid tools; you do not need to run the site).

Return: the path; the principles as short lines (principle, strength, source name); the checklist's line count; disagreements; what you could not open.`,
    check: `Task 2026-12-04-admin-panel, check of the outside-practice research

Read first: ${T}/brief.md, then ${T}/study/research.md.

The designers will quote these principles to the owner as the reason for their choices. A principle with a source that does not say it, or an invented number, would embarrass the whole proposal. Try to break it:
 1. Open the source of every principle (the WebSearch tool through ToolSearch select:WebSearch, and the web-fetch agent or a fetch tool to read the page). Does the page exist, and does it say what the principle claims? Is any number quoted with its real context?
 2. Is each "what it means for this dashboard" line a fair use of the source, or a stretch?
 3. Which of the twelve questions in the task are answered thinly or not at all?
 4. Is anything stated as settled where good sources disagree?
Privacy rule: generic search terms only; never the business's name, the owner's name, the site's address or anything from the repository in a search or a request to an outside service.
Do not rewrite the research. Write your record to ${T}/study/verify/research.md: the verdict, a table (principle, source opened yes or no, holds / stretched / wrong, note), the thin questions, and what you could not open.

Constraints: write only ${T}/study/verify/research.md. The rules in brief.md apply.

Return: the verdict (reliable / reliable after corrections / unreliable); the record path; how many principles you checked and how many were wrong or stretched; the corrections, one line each; a short summary.`,
  },
]

const BUILD_SCHEMA = {
  type: 'object',
  properties: {
    path: { type: 'string' },
    headlines: { type: 'array', items: { type: 'string' } },
    numbers: { type: 'array', items: { type: 'string' } },
    steps: { type: 'array', items: { type: 'string' } },
    notChecked: { type: 'array', items: { type: 'string' } },
  },
  required: ['path', 'headlines', 'notChecked'],
}
const CRITIC_SCHEMA = {
  type: 'object',
  properties: {
    verdict: { type: 'string', enum: ['reliable', 'reliable after corrections', 'unreliable'] },
    recordPath: { type: 'string' },
    checked: { type: 'number' },
    wrong: { type: 'number' },
    corrections: { type: 'array', items: { type: 'string' } },
    summary: { type: 'string' },
  },
  required: ['verdict', 'recordPath', 'corrections', 'summary'],
}

const results = await pipeline(
  ITEMS,
  it => agent(it.prompt, { label: `map:${it.id}`, phase: 'Map', schema: BUILD_SCHEMA, agentType: it.agentType }),
  (built, it) => {
    if (!built) return null
    return agent(it.check, { label: `check:${it.id}`, phase: 'Check', schema: CRITIC_SCHEMA, agentType: it.id === 'components' ? 'uiux-qa-reviewer' : undefined })
      .then(critic => ({ built, critic }))
  },
  (pair, it) => {
    if (!pair) return null
    const { built, critic } = pair
    if (!critic || !critic.corrections.length) return { id: it.id, path: built.path, headlines: built.headlines, numbers: built.numbers || [], steps: built.steps || [], verdict: critic ? critic.verdict : 'not checked', notChecked: built.notChecked }
    return agent(`Task 2026-12-04-admin-panel, corrections to ${T}/study/${it.id}.md

Read ${T}/brief.md, the document ${T}/study/${it.id}.md and the checker's record ${T}/study/verify/${it.id}.md. Apply every correction the checker proved: re-derive each one yourself first (re-run the count, or open the source); fix the wrong entries in place; add what was missed; remove any claim whose source does not hold. Where you find the checker wrong, keep the entry and say why in a short "Disputed" list at the end. Add a line at the top: "Checked and corrected on 4 Dec 2026 (record: study/verify/${it.id}.md)".${it.id === 'research' ? ' Privacy rule: generic search terms only; nothing about this business in any search or outside request.' : ''}

Constraints: write only ${T}/study/${it.id}.md${it.id === 'components' ? ` and ${T}/shots/components/` : ''}. The rules in brief.md apply.

Return: how many entries you corrected, how many you added or removed, what you disputed, and the final headline list, one line each.`, { label: `correct:${it.id}`, phase: 'Correct', agentType: it.agentType })
      .then(text => ({ id: it.id, path: built.path, headlines: built.headlines, numbers: built.numbers || [], steps: built.steps || [], verdict: critic.verdict, corrections: critic.corrections.slice(0, 12), appliedNote: text ? String(text).slice(0, 1500) : 'the correction step did not finish', notChecked: built.notChecked }))
  }
)

const missing = ITEMS.filter((it, i) => !results[i]).map(it => it.id)
if (missing.length) log(`Did not finish: ${missing.join(', ')}`)
return { items: results.filter(Boolean), missing }
