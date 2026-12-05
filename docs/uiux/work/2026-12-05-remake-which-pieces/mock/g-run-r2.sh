# G's R2 frames, all of them. My server on port 4497 from /home/user/test (read only), never anyone else's PID.
# Sign-in words only from the environment: export MOCK_MGMT_PW / MOCK_OPS_PW first (values: the scratch folder's SEED-READY).
set -e; R=/tmp/claude-0/s/648517087483/scratchpad/remake; M=/home/user/test/docs/uiux/work/2026-12-05-remake-which-pieces/mock
export NODE_PATH=/opt/node22/lib/node_modules
# (once) the data: an empty folder starting at order 1003, the seed, the time patch (server stopped), two copies for the remake
#   mkdir $R/g-data-r2 && echo '{"designs":{},"orders":[],"nextOrderNumber":1003}' > $R/g-data-r2/db.json
#   bash $R/g/serve-r2.sh $R/g-data-r2; cd $M && PORT=4497 ADMIN_PASSWORD=… node g-seed-r2.js   (the scratch server's word, in serve-r2.sh)
#   kill $(cat $R/g/server.pid); node $M/g-r2-patch.js $R/g-data-r2
#   cp -r $R/g-data-r2 $R/g-data-r2-queued; cp -r $R/g-data-r2 $R/g-data-r2-check
#   bash $R/g/serve-r2.sh $R/g-data-r2-queued; PORT=4497 node $M/g-seed-r2-redo.js
#   bash $R/g/serve-r2.sh $R/g-data-r2-check;  PORT=4497 node $M/g-seed-r2-redo.js back
bash $R/g/serve-r2.sh $R/g-data-r2;        cd $M && node g-r2.js r24 r25 r29 && node g-r26.js
bash $R/g/serve-r2.sh $R/g-data-r2-check;  cd $M && node g-r2.js r27 r28band
bash $R/g/serve-r2.sh $R/g-data-r2-queued; cd $M && node g-r2.js r28row
kill $(cat $R/g/server.pid)
