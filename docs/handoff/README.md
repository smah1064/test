# Working across two Claude accounts

The owner runs ebda3.me's work on two Claude accounts (decided 28 Nov 2026) so that neither hits its weekly
limit. Chats on different accounts cannot message each other: they work together through this repository.

## Who does what

| Account | Chats | May push to |
|---|---|---|
| Main | Main chat (merging, test gate, deploys), Print shop, CNC & laser, Superhero license | `ccr-ca2b0d23-u6zfx5` (main chat only, after the full gate) |
| Second | QA tester, Security review, UI/UX, Phone apps, Research, Videos (`videos.md`), Marketing (`marketing.md`), Accounting (`accounting.md`), Warehouse (`warehouse.md`), Code check (`code-check.md`) | its own branch only: the `claude/…` branch the session was given (see below) |

**Which branch.** A cloud session may push only to the branch it was assigned when it started (a name like
`claude/<words>`). Use that branch for all your work: wherever a brief says `uiux/…`, `apps/…`, `security/…`
or `research/…`, read "your assigned branch". The name does not matter: the main chat merges the branch your
`[MERGE]` issue names. Do not ask the owner for permission to push elsewhere.

Rules for every chat on the second account:

- Never push to `ccr-ca2b0d23-u6zfx5`, never deploy, never change Hostinger. The site deploys from that branch.
- Never edit `src/app.js`, `public/js/editor.js`, `public/js/i18n.js`, `public/js/admin.js` on a branch meant for
  merging: say what is needed in the issue and the main chat wires it (exceptions: the accounting, warehouse and code-check chats make
  their own marked changes there for the main chat to review, see `accounting.md`, `warehouse.md` and `code-check.md`).
- No secrets in the repository or in issues: no passwords, keys, invitation links, customers' data.
- Read `CLAUDE.md` first: the owner's standing decisions apply to everyone.

## How to report to the main chat: GitHub issues on smah1064/test

**A bug** (QA, security): one issue per bug.

- Title: `[QA][high|medium|low] <short title>` or `[SEC][high|medium|low] <short title>`
- Body: commit tested, area, language + device, steps, what happened, what should happen, likely cause
  (`file:line`). Describe what you saw in words. For security: what the live site answered (status, headers),
  never customers' data.
- Search the open and recently closed issues first; never file the same bug twice.

**Work ready to merge** (UI/UX, apps, security fixes): one issue per branch.

- Title: `[MERGE] <branch>: <what it does>`
- Body: the commits, what changed for customers, tests run and their result, anything the main chat must wire
  in its own files, anything the owner still has to decide.

**What the main chat does:** reads open issues after each tester run, fixes or merges, runs the full gate
(unit + browser tests), deploys, then comments `Live at <commit>` and closes the issue. To re-test, read the
closed issues' comments at the start of your next run; reopen an issue (with what you saw) if it still happens.

**A question for the owner** is asked in your own chat, not in an issue.
