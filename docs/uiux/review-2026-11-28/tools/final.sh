#!/bin/bash
# Final pictures for the owner's report: one variant (before | a | b | c), launch payment wording, crisp phone pictures.
#   tools/final.sh before          tools/final.sh a
set -e
LAB="$(cd "$(dirname "$0")/.." && pwd)"
V="$1"; MOD=""
[ "$V" != "before" ] && MOD="--mod $LAB/design/$V"
OUT="$LAB/final/$V"; rm -rf "$OUT"; mkdir -p "$OUT"
R="flock $LAB/browser.lock node $LAB/tools/render.js --prepay $MOD --out $OUT"
$R --dpr 2 --profiles m360 --langs ar --scenes home,product-mug,product-tshirt,designs,design,cart-empty,checkout,order,account,editor,editor-text
$R --dpr 2 --profiles m360 --langs en --scenes home,product-mug,checkout
$R --dpr 1 --profiles desk --langs ar --scenes home,product-mug,checkout
node "$LAB/tools/towebp.js" "$OUT" "$LAB/report/img/$V"
