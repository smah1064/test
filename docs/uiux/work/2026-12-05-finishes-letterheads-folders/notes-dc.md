# Notes, dashboard Lot C (`dc-`): money and stock (issue #340)

UI designer, 5 Dec 2026. Mock only: nothing here is code for the site. Not committed, not pushed, nothing posted.

## Re-shoot the whole lot (one command)

```
cd /home/user/test && . /tmp/claude-0/s/648517087483/scratchpad/finishes/dc/site/env.sh && \
  DA_BASE=http://127.0.0.1:4706 DA_SCRATCH=/tmp/claude-0/s/648517087483/scratchpad/finishes/dc/site \
  NODE_PATH=/opt/node-tools/node_modules node docs/uiux/work/2026-12-05-finishes-letterheads-folders/mock/dc-shoot.js
```

- The scratch folder is the lot's own, outside the repository; its `env.sh` holds the made-up sign-in words (made at
  run time by `da-seed.sh`; they are nowhere in the repository).
- The local copy must be running on port 4706: `bash mock/da-serve.sh <scratch folder> 4706`. From nothing:
  `bash mock/da-seed.sh <a new scratch folder> 4706`. Stop it with `kill "$(cat <scratch folder>/server.pid)"` only.
- `node …/dc-shoot.js d33 d40` shoots only those frames.

## Status

IN PROGRESS (5 Dec 2026). The three files are written (`mock/dc.css`, `mock/dc-frames.js`, `mock/dc-shoot.js`, with
`mock/dc-data.js` and `mock/dc-seed.js`). Shot and looked at so far: d32, d33, d34, d35, d36, d37, d38. Shot, not yet
looked at: d39, d40, d42, d43. Not shot yet: d41, d44, d45, d46, d47, d48, d57, d58 (the script already holds them:
the one command above shoots everything).

## What was drawn

(the table is filled at the end; until then the frame list in `mock/dc-shoot.js` says what each frame is)

## Asked of dashboard Lot A

- `ol.pass-lines` on a phone: the end slot (the amount) drops under the name at the line's start. In the cost fold an
  amount reads better at the line's end; a variant that keeps a short end slot on the name's line is asked for.

## For the UX designer

- The price list's groups: `fin.fp.group` puts « · » between product and pack; beside Arabic-Indic digits the lots'
  brief forbids it, so the Arabic chip is drawn with «،». English keeps " · ".
- Six chips in the spec's biggest case, five drawn: `finish-data.js` has two folder packs from 1,000 (1,000 and
  2,000), and no pack is invented here.
- The missing price: the spec's d42 has one (hot foil, holographic); dashboard Lot A's d09 / d55 show two. One data
  line in `mock/dc-data.js` switches this lot to two.
- «حدد سعره» before the job is sent has no maker's job to open (8.1 says it opens the job): where does it go?
- `acc.src.house` (today's) says “… charged for printing”; with finishes in the same charge the words name printing
  only.
- The unit's own word («كارت» / “card”) has no key in 9.5: only the four counted forms. Drawn from 9.1's words.
- The suppliers' prices are in today's «عدّل» form, not on the item's page: d46 / d58 have a second picture of that
  form.
- The job dialog's "no price" line (8.5) is in no frame of the list.

## For the design-system specialist

- Today's own parts the checks speak of, left as they are: `.na-chip small` (11.67 px, opacity .7), `.na-chip`
  36 px at desk width, `.fin-link` 32 px, `.pr-kinds label.check-chip` 42 px on a phone.
- Today's phone card of `table.fin-prices` paints the zebra on each cell (grey blocks), today's look, not changed.
- `mock/dc.css` lists every rule this lot adds (all scoped to `dc-` classes).

## Not checked

- Context7 could not be reached (the connector fails here: the proxy answers 403). Nothing here depends on a library.
- One browser only (Chromium).
