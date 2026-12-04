#!/bin/sh
# Rebuild seed 2 from seed 1's data (see README.md). Usage: run-all.sh <golden-1 folder> <work folder> <port>
# Run from the repository root's lab folder: sh run-all.sh ...   (the server is started and stopped here)
set -e
SRC="$1"; WORK="$2"; PORT="${3:-4401}"
LAB="$(cd "$(dirname "$0")" && pwd)"; REPO="$LAB/../../../../.."
[ -e "$WORK" ] && { echo "$WORK exists: stop"; exit 1; }
cp -r "$SRC" "$WORK"
start() { (cd "$REPO" && PREVIEW_LOCK=off PORT="$PORT" DATA_DIR="$WORK" ADMIN_PASSWORD=pw nohup node server.js > "$WORK.server.log" 2>&1 &) ; sleep 6; }
stop() { pkill -f "PORT=$PORT" 2>/dev/null || true; for p in $(pgrep -f "node server.js"); do if tr '\0' '\n' < /proc/$p/environ | grep -q "^PORT=$PORT$"; then kill $p; fi; done; sleep 2; }
start
node "$LAB/seed-2.js" "$PORT"
stop
node "$LAB/seed-2-dates.js" "$WORK"
start
node "$LAB/seed-2.js" "$PORT" cashcount
stop
echo "Done: $WORK"
