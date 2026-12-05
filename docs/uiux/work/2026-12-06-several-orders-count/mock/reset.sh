#!/bin/bash
# stops my own server by its own process number, puts the sample data back, starts again on 4711. usage: reset.sh <scratch folder>
S=${1:-/tmp/claude-0/s/648517087483/scratchpad/count}
[ -f $S/s.pid ] && kill $(cat $S/s.pid) 2>/dev/null; sleep 1.5
rm -rf $S/data; cp -r $S/base $S/data
cd /home/user/test
PREVIEW_LOCK=off PORT=4711 DATA_DIR=$S/data ADMIN_PASSWORD=$(cat $S/pw.txt) nohup node server.js > $S/server.log 2>&1 &
echo $! > $S/s.pid; sleep 5; echo "server $(cat $S/s.pid)"
