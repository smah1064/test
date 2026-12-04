# Cross-check x1: the serious findings of two audits, tried again

Task `2026-12-04-admin-panel`. Design QA reviewer, for the chief of staff, 4 Dec 2026 (afternoon, Cairo).
Reports checked: `study/area-production.md` (PR-01 to PR-06) and `study/day-ops.md` (DO-01 to DO-06): every finding
of severity high and every finding of kind "fault". The reports are not edited.

**Status: being written as the checks run. PR-03's tap count and the second way for PR-02 are still running.**

**How.** Code: `src/`, `public/` and `server.js` are the live commit `13c7d58` (`git diff 13c7d58 HEAD` on them is
empty). Data: my own copy of the final golden data, server on port 4451. Real taps at 360 × 780 and real clicks at
1366 × 800, Arabic. Scripts, logs and pictures: `/tmp/claude-0/s/648517087483/scratchpad/admin/x1/`
(`a-read.js` + `a-read.log`: measurements that write nothing; `b-write.js` + `b-write.log`: the buttons pressed;
`texts/`: what each screen said; `shots/`). `app.js` is `src/app.js`, `admin.js` is `public/js/admin.js`; line
numbers are today's.

(table and lists follow once the last walk is in)
