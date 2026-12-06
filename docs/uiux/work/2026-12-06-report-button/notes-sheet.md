# Sheet for Management, #386

Re-shoot (from the repository root):

    NODE_PATH=/opt/node-tools/node_modules node docs/uiux/work/2026-12-06-report-button/mock/sheet-shoot.js

Reads sheet.html (1,560 CSS px, Cairo from public/fonts for Arabic), shoots at deviceScaleFactor 2, cuts only between sections, no part over 3,600 CSS px. Phone pictures at 360 CSS px (tall ones whole, aligned at the top); wide pictures at 1,500.

Crop: item 12, rb-r13-ar-1366-bar.png shown only as its top bar, 66 px of the 1,500 px wide display (about 60 CSS px of the 1,366 picture, stopping below the bar's buttons and search box so no text of the greeting or menu below is cut), done in CSS.

## Parts
- part1: title, Part A heading, items 1-3
- part2: items 4-5
- part3: items 6-8
- part4: item 9, Part B heading, item 10
- part5: item 11, Part C heading, item 12
- part6: item 13, boxes "Your decisions, as drawn", "Decided for you", "Words for your approval"
- part7: "Not drawn, in words only", "About these pictures", "Before it goes live", questions 79-80
