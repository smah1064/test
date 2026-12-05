# Notes, dashboard Lot B (`db-`): plan, Review, forms, messages (issue #340)

UI designer, 5 Dec 2026. Mock only: nothing here is code for the site. Not committed, not pushed, nothing posted.

## Re-shoot the whole lot (one command)

```
cd /home/user/test && S=/tmp/claude-0/s/648517087483/scratchpad/finishes/db/site && . $S/env.sh && \
  DA_BASE=http://127.0.0.1:4705 DA_SCRATCH=$S NODE_PATH=/opt/node-tools/node_modules \
  node docs/uiux/work/2026-12-05-finishes-letterheads-folders/mock/db-shoot.js
```

- The local copy must be running on port 4705: `bash mock/da-serve.sh $S 4705` (from nothing:
  `bash mock/da-seed.sh <a new scratch folder> 4705`, Lot A's seed, about one minute). Stop it with
  `kill "$(cat $S/server.pid)"` only.
- `node …/db-shoot.js d25 d27` shoots only those frames.
- The sign-in words are in `$S/env.sh` only (made at run time by `da-seed.sh`), nowhere in the repository.

## State of the work (updated as frames are saved)

Started. Nothing drawn yet. Order of work: the spec's order (d15 to d17, d24 to d31, d52), then the frames that wait on
question M1 (d18 to d21, d23, d56, d59, d53, d54), marked.

## Asked of dashboard Lot A

(none yet)

## For the UX designer

(none yet)

## For the design-system specialist

(none yet)

## Not checked

- Context7 could not be reached (the connector fails here: proxy 403).
