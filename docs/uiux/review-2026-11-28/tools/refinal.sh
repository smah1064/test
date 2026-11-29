#!/bin/bash
# Redraw only the pages that list ready designs (their pictures are drawn in the browser and need the longer wait).
set -e
LAB="$(cd "$(dirname "$0")/.." && pwd)"
V="$1"; MOD=""
[ "$V" != "before" ] && MOD="--mod $LAB/design/$V"
OUT="$LAB/final/$V"
R="flock $LAB/browser.lock node $LAB/tools/render.js --prepay $MOD --out $OUT"
$R --dpr 2 --profiles m360 --langs ar --scenes designs,product-mug,product-tshirt
$R --dpr 2 --profiles m360 --langs en --scenes product-mug
$R --dpr 1 --profiles desk --langs ar --scenes product-mug
node "$LAB/tools/towebp.js" "$OUT" "$LAB/report/img/$V"
