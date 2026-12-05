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

- **Saved and looked at:** d15-ar-360, d16-en-360, d17-ar-360 (the message, one maker), d23-ar-360 (the message for step 2;
  waits on M1). Built from today's REAL message text (the site's own send on a throwaway copy of the lot's data:
  `bash mock/db-msg.sh $S 4705`, once; the texts stay in `$S/msg`, scratch only), the sample order's facts put in, the
  spec's 4.3 blocks read from the spec file word for word, the new lines in dashed boxes, the legend outside the bubble.
- **Saved and looked at:** d24-ar-1366, d25-ar-360, d26-en-360, d27-ar-360, d28-ar-360, d29-en-1366,
  d30-ar-360-1-loading, d30-ar-360-2-failed, d31-ar-360 (the Review card and its list). The list's answer is made from the
  local copy's real items and real proofs; the page's own code draws the card, the reasons and the checks.
- **Next, in this order:** d52 (the problem form), then the M1 frames d18 to d21, d56, d59, d53, d54.

## Asked of dashboard Lot A

(none yet)

## For the UX designer

(none yet)

## For the design-system specialist

(none yet)

## Not checked

- Context7 could not be reached (the connector fails here: proxy 403).
