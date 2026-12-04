# Handing an approved design to the main chat

Only after the owner's yes **and** his OK to send it to the main chat (`CLAUDE.md`). The main chat (account 1) builds,
tests and releases; nobody on the UI/UX account edits `src/` or `public/` or pushes to `ccr-ca2b0d23-u6zfx5`.

1. Push `docs/uiux/work/<task-id>/` to the branch `uiux/design-work` (never to `ccr-ca2b0d23-u6zfx5`).
2. Answer the `[DESIGN]` issue it came from, or open one titled `[DESIGN] <title>`, with this body:

```
**Approved by the owner:** "<his words>" (<date, Cairo>)
**Task:** <task-id> · branch uiux/design-work · folder docs/uiux/work/<task-id>/

**What changes for whom:** <2-4 lines>
**Screens:** <list, each with its screenshots (phone and computer, Arabic and English)>
**States:** <table: screen × empty / loading / error / success / … → what it shows>
**Words:** <table: key · English · Arabic> (new keys and changed keys; reused keys named)
**Components and tokens:** <from ds.md; any proposed new token or component, with why>
**QA verdict:** <pass / pass with fixes, and what was fixed>
**For the main chat to decide or check:** <server behaviour assumed, data needed, anything uncertain>
```

3. The main chat answers on the issue: questions, then `Live at <commit>`. Re-check the live screens in your next review
   and say on the issue whether they match the approved design.
