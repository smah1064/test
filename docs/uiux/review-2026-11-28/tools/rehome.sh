#!/bin/bash
# Redraw the home page pictures of one variant (after the decode fix) and refresh its WebP set.
set -e
LAB="$(cd "$(dirname "$0")/.." && pwd)"
V="$1"; MOD=""
[ "$V" != "before" ] && MOD="--mod $LAB/design/$V"
OUT="$LAB/final/$V"
R="flock $LAB/browser.lock node $LAB/tools/render.js --prepay $MOD --out $OUT"
$R --dpr 2 --profiles m360 --langs ar,en --scenes home
$R --dpr 1 --profiles desk --langs ar --scenes home
node "$LAB/tools/towebp.js" "$OUT" "$LAB/report/img/$V"
node "$LAB/tools/cropdesigns.js" "$V"
