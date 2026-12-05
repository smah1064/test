#!/bin/bash
# Dashboard Lot B (db-), #340: makes today's real WhatsApp messages for the message frames (d15 to d17, d23), once.
#
#   bash db-msg.sh <the lot's scratch folder (da-seed.sh made it)> <the lot's port>
#
# A send changes the copy it is made on, so: the lot's own copy is stopped (by its own process number), its data folder is
# COPIED to a new throwaway folder beside it, the copy is served on the same port, db-msg.js sends on it, the throwaway
# server is stopped (by its own process number) and the lot's own copy is started again, untouched.
# The texts go to <scratch folder>/msg/*.txt (they hold the local copy's download links: scratch only, never the repository).
set -e
S="$1"; PORT="$2"
[ -n "$S" ] && [ -n "$PORT" ] && [ -f "$S/env.sh" ] && [ -f "$S/seed.json" ] || { echo "usage: db-msg.sh <scratch folder> <port>"; exit 1; }
M="$(cd "$(dirname "$0")" && pwd)"
W="$S-msg-$(date +%s)"
if [ -f "$S/server.pid" ] && kill -0 "$(cat "$S/server.pid")" 2>/dev/null; then P="$(cat "$S/server.pid")"; kill "$P"; for i in $(seq 1 40); do kill -0 "$P" 2>/dev/null || break; sleep 0.5; done; fi
mkdir -p "$W"
cp -r "$S/data" "$W/data"; cp "$S/env.sh" "$S/seed.json" "$W/"
bash "$M/da-serve.sh" "$W" "$PORT"
. "$W/env.sh"
set +e
DA_BASE="http://127.0.0.1:$PORT" DA_SCRATCH="$W" DB_OUT="$S/msg" node "$M/db-msg.js"; R=$?
set -e
P="$(cat "$W/server.pid")"; kill "$P"; for i in $(seq 1 40); do kill -0 "$P" 2>/dev/null || break; sleep 0.5; done
bash "$M/da-serve.sh" "$S" "$PORT"
exit $R
