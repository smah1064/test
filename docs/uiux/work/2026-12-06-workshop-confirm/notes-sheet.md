# Sheet for Management, #353

**One command (from the repository root), re-shoots all parts from the files in `img/` by path:**

    NODE_PATH=/opt/node-tools/node_modules node docs/uiux/work/2026-12-06-workshop-confirm/mock/sheet-shoot.js

It reads `sheet.html` (1,560 px wide, system fonts), reports sideways scroll, console errors and any part over 7,900 px, and rewrites `sheet-part1.png` ... `sheet-partN.png` (scale 1). Cuts are only between sections, so no picture is cut. If a re-shot picture changes height, the cuts move by themselves; if it changes width, `sheet.html` sets each picture's width (phone 720, three-across 500, w08 computer 1400, w13 computer 800).

## What is on each part (last run)
1. Title and two lines; Part A items 1 to 4 (first open AR + EN; after «استلمت» x3; several jobs; sample x3). 1560 x 7618
2. Part A items 5 and 6 (مش هنلحق sheet x2; closed pages). 1560 x 5383
3. Part B items 7 and 8 (message; job card grey, red, computer view). 1560 x 6955
4. Item 9 (Operations' «اليوم» + reminder). 1560 x 5305
5. Item 10 (عند المطابع والورش, phone + computer; the tall phone picture). 1560 x 7153
6. Part C item 11 (Management «اليوم» alert card). 1560 x 5537
7. Items 12 and 13, the "what changes" box, and the four questions (47 to 50). 1560 x 5308

Not on the sheet (not in the brief's list): `w09-ar-1366`, and the English twins of w02 to w06.
