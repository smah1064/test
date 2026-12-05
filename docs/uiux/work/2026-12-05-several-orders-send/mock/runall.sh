set -e
cd /home/user/test/docs/uiux/work/2026-12-05-several-orders-send/mock
node scn.js express; sleep 6; node s-after.js s2
node scn.js base; sleep 6; for f in s3 s4a s6; do node s-after.js $f; done; node s-more.js s7; node s-more.js s6b
node scn.js diff; sleep 6; node s-after.js s4b; node s-after.js s4c
node scn.js late; sleep 6; node s-after.js s8
