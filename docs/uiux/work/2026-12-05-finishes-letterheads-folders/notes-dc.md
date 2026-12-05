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

IN PROGRESS: started 5 Dec 2026. Frames are drawn in the spec's order (d32 … d48, d57, d58). This file is saved
before the frames; the table below is filled as each picture is checked.

## What was drawn

(filled as the frames are shot)

## Asked of dashboard Lot A

(none yet)

## For the UX designer

(none yet)

## For the design-system specialist

(none yet)

## Not checked

- Context7 could not be reached (the connector fails here: the proxy answers 403).
