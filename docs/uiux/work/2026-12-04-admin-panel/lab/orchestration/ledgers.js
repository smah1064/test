export const meta = {
  name: 'admin-ledgers',
  description: 'Admin panel study: two ledgers (what the owner already approved or decided about the dashboard; what other chats are building and own), each attacked by a critic and corrected',
  phases: [
    { title: 'Compile', detail: 'approved history; work in flight and ownership' },
    { title: 'Attack', detail: 'a critic samples the rows against their sources and hunts for missed decisions' },
    { title: 'Correct', detail: 'proven corrections applied to the ledger' },
  ],
}

const T = 'docs/uiux/work/2026-12-04-admin-panel'

const LEDGERS = [
  {
    id: 'history',
    title: 'what the owner already approved or decided about the dashboard',
    body: `Why: every later step of this task (the area auditors, the checkers, the designers, the QA reviewer) uses your ledger to tell "approved: keep it, or change it knowingly" from "never decided". Today's earlier study raised several approved things as faults; this ledger is what prevents that. It must be complete and exact.

Read completely:
 - docs/uiux/admin-review-2026-11-28/ (ADMIN-BRIEF.md, admin.md; sent as issue #43) and docs/uiux/admin-redesign-2026-11-29/ (README.md, SCREENS-BRIEF.md, PICTURES.md, and each module's README under orders/, production/, catalogue/, money/). Open a sample of the pictures in pictures-all/ for each screen so you know what the approved screen looked like.
 - Issues #43, #67 and #68 with ALL their comments (gh api repos/smah1064/test/issues/67 and gh api "repos/smah1064/test/issues/67/comments?per_page=100&page=1", then page=2 and so on until a page is empty).
 - Every other issue whose title or body touches the dashboard and carries a decision or approval by the owner. Search several ways (gh api -X GET search/issues -f q='repo:smah1064/test <terms>' with terms such as admin, dashboard, لوحة, الإنتاج, المخزن, الحسابات, "[DESIGN]", "[PLAN]", "Management's decision", owner, approved), and read at least #102, #103, #110, #116, #122, #141, #161, #184, #198, #240, #246, #251, #252 to #260 with their comments. Searches are rate-limited to a few a minute: pace them.
 - docs/uiux/README.md; docs/uiux/decisions-2026-11-30/ and decisions-2026-12-01/; every docs/uiux/review-*/README.md from 29 Nov to 4 Dec (what he picked, approved or declined in each); docs/uiux/payment-step-2026-11-28/, order-gathering-2026-11-28/, multi-product-2026-11-29/, finance-review-2026-11-29/, bill-reader-2026-11-30/.
 - docs/no-inhouse/plan.md (his answers of 3 Dec; section 3: the approved changes by area; section 4: the stages and which are built); docs/accounting/decisions.md; docs/warehouse/; docs/handoff/*.md; CLAUDE.md (you already have it); docs/uiux/work/2026-12-04-owner-questions/owner-decisions.md and docs/uiux/work/2026-12-04-site-study/owner-decisions.md.
 - git log on the dashboard's files for commit subjects that record a decision of his (git log --since=2026-11-25 --format='%h %ad %s' --date=short -- public/js/admin*.js public/css/admin*.css public/admin.html src/roles.js | grep -i -E "owner|approved|decision|management").

Expected output: ${T}/study/ledger-history.md with:
 1. The 29 Nov redesign: its principles and, screen by screen, what he approved (the menu groups and names, the phone's bottom bar, «اليوم» for each role, the order panel, search, each module's screens), with the picture file that shows it, and for each: built as approved / built differently (how; issue #68) / not built / changed since (by what, when).
 2. The ledger, one row per decision: | # | Area (the brief's codes: SH, OR, PR, HO, WS, WM, MD, BK, PY, CA, MK, AD; GEN for general rules; WORD for wording) | What he decided or approved, in one line | His words, where recorded | Date | Source (issue and comment, or file and section) | Still in force? (yes / replaced by … / unclear) | What it forbids or requires for a reorganization of the dashboard |
 3. "Do not ask again" (things he said not to raise) and "Declined" (things he said no to), each with its source.
 4. Sent to the main chat and not built yet, so nobody proposes them as new: #251, #254 to #260 and any other; each with the screen and what changes.
 5. The ten decisions that most constrain a reorganization of the dashboard, and why.
 6. What you could not read or confirm.

Acceptance criteria: every row has a source you opened. Quote his words exactly where they are recorded. Where two sources disagree, show both and do not pick. Nothing inferred: a look that was built but never shown to him is not "approved".`,
  },
  {
    id: 'inflight',
    title: 'work in flight on the dashboard, and who owns which screen',
    body: `Why: the dashboard is built by several chats at once (the main chat, Warehouse, Accounting, Marketing, Print shop, CNC and laser), and the main chat is still building the plan the owner approved on 3 Dec. A proposal that collides with work in flight, or redraws a screen another chat is about to change, wastes his time. This ledger tells the designers what is moving and how a change must be handed over.

Read:
 - docs/handoff/README.md and every docs/handoff/*.md: which chat owns which screens and files, its plan and open stages, how changes to its screens are requested.
 - docs/no-inhouse/plan.md (section 4: the stages, built or not), docs/accounting/stages.md and README.md, docs/warehouse/, docs/marketing/, docs/blanks-supplies/, docs/code-check/, docs/research/ where they speak of dashboard screens.
 - Every OPEN issue on smah1064/test (page through gh api "repos/smah1064/test/issues?state=open&per_page=100&page=N" until a page is empty; that list also returns pull requests: skip entries with a pull_request field), and the issues closed in the last five days whose comments say "Live at" for a dashboard screen (gh api "repos/smah1064/test/issues?state=closed&since=2026-11-29T00:00:00Z&per_page=100&page=N").
 - The churn: git log --since=2026-11-27 --format='%h %ad %s' --date=short -- <file> for public/js/admin*.js, public/js/i18n-admin*.js, public/css/admin*.css, public/admin.html, src/roles.js (which files change most, and the subjects).
 - Branches on the remote that touch dashboard files and are not merged into the live branch: git ls-remote --heads origin, then for the likely ones (hold/*, claude/*, uiux/*) git fetch origin <branch> and git log --oneline FETCH_HEAD --not origin/ccr-ca2b0d23-u6zfx5 -- public/js/admin* public/css/admin* public/admin.html | head. Fetch by name only; change nothing.

Expected output: ${T}/study/ledger-inflight.md with:
 1. Ownership: screen or part (the brief's area codes) → the chat that builds it, its handoff file, the files it owns, how a change there is asked for.
 2. In flight, by screen: what is being built or planned (source), what will change on the screen, when if known, and what it means for a redesign (collides / already solves it / none).
 3. Open issues by screen: number, title, kind (QA, SEC, DESIGN, MERGE, PLAN), one line; and what kind of proposal each already covers.
 4. The churn map: files by number of commits in the last week, with the main subjects.
 5. Unmerged branches that touch the dashboard, and what they hold.
 6. How a dashboard change must be handed over so that the right chat builds it (from the handoff documents).
 7. What you could not confirm.

Acceptance criteria: every row has a source you opened (file and section, issue number, commit). No guessing about what a chat "probably" plans.`,
  },
]

const BUILD_SCHEMA = {
  type: 'object',
  properties: {
    path: { type: 'string' },
    rows: { type: 'number' },
    headlines: { type: 'array', items: { type: 'string' } },
    conflicts: { type: 'array', items: { type: 'string' } },
    notConfirmed: { type: 'array', items: { type: 'string' } },
  },
  required: ['path', 'headlines', 'notConfirmed'],
}
const CRITIC_SCHEMA = {
  type: 'object',
  properties: {
    verdict: { type: 'string', enum: ['reliable', 'reliable after corrections', 'unreliable'] },
    recordPath: { type: 'string' },
    sampled: { type: 'number' },
    wrong: { type: 'number' },
    missed: { type: 'number' },
    corrections: { type: 'array', items: { type: 'string' } },
    summary: { type: 'string' },
  },
  required: ['verdict', 'recordPath', 'corrections', 'summary'],
}

const results = await pipeline(
  LEDGERS,
  l => agent(`Task 2026-12-04-admin-panel, ledger: ${l.title}

Read first: ${T}/brief.md (the owner's request, the areas and their codes, the rules for everyone).

${l.body}

Constraints: write only ${T}/study/ledger-${l.id}.md. The rules in brief.md apply: GitHub is read-only (gh api, REST); no commit, push or posting; no edits to src/, public/ or docs/uiux/reference/; no live site; no paid tools. You do not need to run the site.

Return: the path; the number of rows; the ten headlines (the entries that matter most for a reorganization of the dashboard), one line each; conflicts between sources; what you could not confirm.`, { label: `ledger:${l.id}`, phase: 'Compile', schema: BUILD_SCHEMA }),
  (built, l) => {
    if (!built) return null
    return agent(`Task 2026-12-04-admin-panel, attack on the ledger: ${l.title}

Read first: ${T}/brief.md, then the ledger ${T}/study/ledger-${l.id}.md.

Every specialist on this task will trust this ledger to know what the owner already approved, declined or has in flight. An error here either reopens something he settled or blocks something he never decided. Try to break it:
 1. Sample at least 25 rows, including every one of its headline entries, and open each source: does the source say that? Is the date right? Are his words quoted exactly? Is "still in force" right, or did a later decision replace it?
 2. Hunt for what it missed, by different routes than the author used: comments written by the owner's account on issues (page through gh api "repos/smah1064/test/issues/comments?since=2026-11-25T00:00:00Z&per_page=100&page=N" and look for answers such as yes, no, approved, numbered answers); documents under docs/ changed in the last ten days (git log --since=2026-11-24 --name-only --format= -- docs | sort -u); CLAUDE.md's dated decisions; the owner-decisions files of 4 Dec.
 3. For the "sent and not built" and "in flight" entries, check the issue's state and last comment today.
 4. Do not rewrite the ledger: write your record to ${T}/study/verify/ledger-${l.id}.md: the verdict, a table of the rows you sampled (row, holds or wrong, the right reading and source), the missed entries (each as a ready ledger row with its source), and what you could not check.

Constraints: write only ${T}/study/verify/ledger-${l.id}.md. GitHub read-only. The rules in brief.md apply.

Return: the verdict (reliable / reliable after corrections / unreliable); the record path; how many rows you sampled, how many were wrong, how many entries were missed; the corrections, one line each; a short summary.`, { label: `attack:${l.id}`, phase: 'Attack', schema: CRITIC_SCHEMA, agentType: 'uiux-qa-reviewer' })
      .then(critic => ({ l, built, critic }))
  },
  (pair, l) => {
    if (!pair) return null
    const { built, critic } = pair
    if (!critic || !critic.corrections.length) return { id: l.id, path: built.path, headlines: built.headlines, verdict: critic ? critic.verdict : 'not checked', applied: 0, notConfirmed: built.notConfirmed }
    return agent(`Task 2026-12-04-admin-panel, corrections to the ledger: ${l.title}

Read ${T}/brief.md, the ledger ${T}/study/ledger-${l.id}.md and the critic's record ${T}/study/verify/ledger-${l.id}.md. Apply every correction the critic proved: open the source for each first; fix the wrong rows in place; add the missed entries as rows in the right area; update the headline list if it changes. Where you find the critic wrong, keep the row and say why in a short "Disputed" list at the end. Add a line at the top: "Checked and corrected on 4 Dec 2026 (record: study/verify/ledger-${l.id}.md)".

Constraints: write only ${T}/study/ledger-${l.id}.md. GitHub read-only. The rules in brief.md apply.

Return: how many rows you corrected, how many you added, what you disputed, and the final ten headlines, one line each.`, { label: `correct:${l.id}`, phase: 'Correct' })
      .then(text => ({ id: l.id, path: built.path, headlines: built.headlines, verdict: critic.verdict, corrections: critic.corrections.slice(0, 10), applied: text ? 1 : 0, appliedNote: text ? String(text).slice(0, 1500) : 'the correction step did not finish', notConfirmed: built.notConfirmed }))
  }
)

const missing = LEDGERS.filter((l, i) => !results[i]).map(l => l.id)
if (missing.length) log(`Ledgers that did not finish: ${missing.join(', ')}`)
return { ledgers: results.filter(Boolean), missing }
