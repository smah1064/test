# Working across three Claude accounts

The owner runs ebda3.me's work on three Claude accounts (two from 28 Nov 2026; the third, for UI/UX, from 4 Dec
2026) so that none hits its weekly limit. Chats on different accounts cannot message each other: they work together through this repository.

## Who does what

| Account | Chats | May push to |
|---|---|---|
| Main | Main chat (merging, test gate, deploys), Print shop, CNC & laser, Superhero license | `ccr-ca2b0d23-u6zfx5` (main chat only, after the full gate) |
| Second | QA tester, Security review, Phone apps, Research, Videos (`videos.md`), Marketing (`marketing.md`), Accounting (`accounting.md`), Warehouse (`warehouse.md`), Code check (`code-check.md`), Editor (`editor.md`, from 5 Dec 2026) | its own branch only: the `claude/…` branch the session was given (see below) |
| Third (UI/UX, from 4 Dec 2026) | One chat, the **chief of staff** (`uiux.md`), with four project subagents: `uiux-ux-designer`, `uiux-ui-designer`, `uiux-design-system`, `uiux-qa-reviewer` (`.claude/agents/`). Designs only: every new feature's picture, UX reviews | `uiux/design-work` only (`docs/uiux/…`); never the live branch or the site's files (`src/`, `public/`) |

**Which branch.** A cloud session may push only to the branch it was assigned when it started (a name like
`claude/<words>`). Use that branch for all your work: wherever a brief says `uiux/…`, `apps/…`, `security/…`
or `research/…`, read "your assigned branch". The name does not matter: the main chat merges the branch your
`[MERGE]` issue names. Do not ask the owner for permission to push elsewhere.

Rules for every chat on the second and third accounts:

- Never push to `ccr-ca2b0d23-u6zfx5`, never deploy, never change Hostinger. The site deploys from that branch.
- Never edit `src/app.js`, `public/js/editor.js`, `public/js/i18n.js`, `public/js/admin.js` on a branch meant for
  merging: say what is needed in the issue and the main chat wires it (exceptions: the accounting, warehouse and code-check chats make
  their own marked changes there for the main chat to review, see `accounting.md`, `warehouse.md` and `code-check.md`;
  the «editor» chat owns `public/js/editor.js` outright and marks its changes in the other shared files `// ed:`, see `editor.md`).
- No secrets in the repository or in issues: no passwords, keys, invitation links, customers' data.
- Read `CLAUDE.md` first: the owner's standing decisions apply to everyone.

## How to report to the main chat: GitHub issues on smah1064/test

**A bug** (QA, security): one issue per bug.

- Title: `[QA][high|medium|low] <short title>` or `[SEC][high|medium|low] <short title>`
- Body: commit tested, area, language + device, steps, what happened, what should happen, likely cause
  (`file:line`). Describe what you saw in words. For security: what the live site answered (status, headers),
  never customers' data.
- Search the open and recently closed issues first; never file the same bug twice.

**A design** (third account, UI/UX): `[DESIGN] <title>` issues both ways: any chat asks for a new feature's picture
with one; the UI/UX account answers there with the owner-approved design (`docs/uiux/reference/handoff-to-main.md`), and
the main chat builds it. The `uiux-*` subagents are for the third account only; other chats never call them.

**Work ready to merge** (apps, security fixes, warehouse, accounting): one issue per branch.

- Title: `[MERGE] <branch>: <what it does>`
- Body: the commits, what changed for customers, tests run and their result, anything the main chat must wire
  in its own files, anything the owner still has to decide.

**What the main chat does:** reads open issues after each tester run, fixes or merges, runs the full gate
(unit + browser tests), deploys, then comments `Live at <commit>` and closes the issue. To re-test, read the
closed issues' comments at the start of your next run; reopen an issue (with what you saw) if it still happens.

**A question for the owner** is asked in your own chat, not in an issue.
