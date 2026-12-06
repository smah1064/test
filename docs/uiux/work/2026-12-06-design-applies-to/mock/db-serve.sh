#!/bin/bash
# db-: starts the local copy of the site (scratch data only, never the live site) and makes one made-up «الإدارة» account once.
#   bash db-serve.sh <scratch folder with env.sh> <port>      (env.sh: ADMIN_PASSWORD, MOCK_MGMT_PW; never in the repository)
# Its process number goes to <scratch>/server.pid: stop it with  kill "$(cat <scratch>/server.pid)"  only.
S="$1"; PORT="$2"
[ -n "$S" ] && [ -n "$PORT" ] && [ -f "$S/env.sh" ] || { echo "usage: db-serve.sh <scratch folder with env.sh> <port>"; exit 1; }
. "$S/env.sh"
M="$(cd "$(dirname "$0")" && pwd)"
export NODE_PATH="${DB_DEPS:-/tmp/claude-0/s/813987471960/scratchpad/finishes/dash/deps/node_modules}:/opt/node-tools/node_modules"
mkdir -p "$S/data"
[ -f "$S/data/db.json" ] || echo '{ "designs": {}, "orders": [], "nextOrderNumber": 1042 }' > "$S/data/db.json"
if [ -f "$S/server.pid" ] && kill -0 "$(cat "$S/server.pid")" 2>/dev/null; then echo "already running: process $(cat "$S/server.pid")"; exit 0; fi
if curl -s -o /dev/null "http://127.0.0.1:$PORT/"; then echo "port $PORT is taken by something that is not this copy"; exit 1; fi
cd /home/user/test
PREVIEW_LOCK=off PORT="$PORT" DATA_DIR="$S/data" nohup node server.js > "$S/server.log" 2>&1 &
echo $! > "$S/server.pid"
for i in $(seq 1 60); do curl -s -o /dev/null "http://127.0.0.1:$PORT/" && break; sleep 0.5; done
echo "started: port $PORT, process $(cat "$S/server.pid")"
if [ ! -f "$S/accounts.done" ]; then
  DB_BASE="http://127.0.0.1:$PORT" node "$M/db-accounts.js" && touch "$S/accounts.done"
fi
