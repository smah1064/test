#!/bin/bash
# Dashboard Lot A (da-), #340: a local copy of the site with the two sample orders (#1042 and #1047), from nothing.
#
#   bash da-seed.sh <your own scratch folder> <your own port>
#   e.g. bash docs/uiux/work/2026-12-05-finishes-letterheads-folders/mock/da-seed.sh /tmp/claude-0/s/648517087483/scratchpad/finishes/da 4704
#
# In the scratch folder it makes: env.sh (the made-up sign-in words: they stay there, never in the repository), data/ (a NEW
# data folder: it stops if one is already there), server.log, server.pid, seed.json. The site's code is only read
# (/home/user/test); never the live site. It leaves the server running and says its process number: stop it with
# `kill <that number>` and nothing else (ruling 21). To start the same copy again later: bash da-serve.sh <folder> <port>.
set -e
S="$1"; PORT="$2"
[ -n "$S" ] && [ -n "$PORT" ] || { echo "usage: da-seed.sh <scratch folder> <port>"; exit 1; }
M="$(cd "$(dirname "$0")" && pwd)"
mkdir -p "$S"
if [ -e "$S/data/db.json" ]; then echo "there is already a data folder at $S/data: use a new scratch folder (nothing was changed)"; exit 1; fi
if [ ! -f "$S/env.sh" ]; then
  w() { head -c 15 /dev/urandom | base64 | tr -d '/+='; }
  printf 'export ADMIN_PASSWORD=%sAa9!\nexport MOCK_MGMT_PW=%sBb7!\nexport MOCK_OPS_PW=%sCc5!\nexport MOCK_FIN_PW=%sDd3!\nexport MOCK_WH_PW=%sEe1!\n' "$(w)" "$(w)" "$(w)" "$(w)" "$(w)" > "$S/env.sh"
  chmod 600 "$S/env.sh"
fi
. "$S/env.sh"
export DA_BASE="http://127.0.0.1:$PORT" DA_OUT="$S/seed.json" NODE_PATH="${NODE_PATH:-/opt/node-tools/node_modules}"
mkdir -p "$S/data"
# the first order of this copy is #1042 (the store's own counter, in a data folder that is ours alone)
echo '{ "designs": {}, "orders": [], "nextOrderNumber": 1042 }' > "$S/data/db.json"
bash "$M/da-serve.sh" "$S" "$PORT"
node "$M/da-seed.js" setup
node "$M/da-seed.js" 1042
# the next order is #1047: the counter is moved while this copy is stopped (by its own process number), then it starts again
sleep 1; P="$(cat "$S/server.pid")"; kill "$P"
for i in $(seq 1 40); do kill -0 "$P" 2>/dev/null || break; sleep 0.5; done
node -e 'const f=process.argv[1],fs=require("fs");const d=JSON.parse(fs.readFileSync(f,"utf8"));d.nextOrderNumber=1047;fs.writeFileSync(f,JSON.stringify(d));' "$S/data/db.json"
bash "$M/da-serve.sh" "$S" "$PORT"
node "$M/da-seed.js" 1047
echo "seeded. The local copy runs on port $PORT, process $(cat "$S/server.pid")."
