#!/bin/bash
# Dashboard Lot A (da-), #340: starts the local copy of the site that da-seed.sh made (read only from /home/user/test;
# scratch data only; never the live site).   bash da-serve.sh <your scratch folder> <your port>
# Its process number goes to <scratch folder>/server.pid: stop it with `kill "$(cat <scratch folder>/server.pid)"` only.
S="$1"; PORT="$2"
[ -n "$S" ] && [ -n "$PORT" ] && [ -f "$S/env.sh" ] || { echo "usage: da-serve.sh <scratch folder with env.sh> <port>"; exit 1; }
. "$S/env.sh"
if [ -f "$S/server.pid" ] && kill -0 "$(cat "$S/server.pid")" 2>/dev/null; then echo "already running: process $(cat "$S/server.pid")"; exit 0; fi
if curl -s -o /dev/null "http://127.0.0.1:$PORT/"; then echo "port $PORT is taken by something that is not this copy: choose another port"; exit 1; fi
cd /home/user/test
PREVIEW_LOCK=off PORT="$PORT" DATA_DIR="$S/data" nohup node server.js > "$S/server.log" 2>&1 &
echo $! > "$S/server.pid"
for i in $(seq 1 60); do curl -s -o /dev/null "http://127.0.0.1:$PORT/" && break; sleep 0.5; done
echo "started: port $PORT, process $(cat "$S/server.pid")"
