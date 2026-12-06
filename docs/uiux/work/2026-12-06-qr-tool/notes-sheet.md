# Sheet for Management, #343 (QR code tool)

Re-shoot (from the repository root):

    NODE_PATH=/opt/node-tools/node_modules node docs/uiux/work/2026-12-06-qr-tool/mock/sheet-shoot.js

Reads sheet.html (1,560 CSS px wide, Cairo from public/fonts for Arabic), shoots at deviceScaleFactor 2 (files are 3,120 px wide), cuts only between sections, no part over 3,600 CSS px. Reports sideways scroll and console errors (none last run). Text from sheet-content.md, word for word.

Phone pictures at 360 CSS px (half their file size), item 8 computer picture at 1,500. Crops are done in CSS (no new image files).

## Crops (pixels of the 720 px wide files)
- Item 14 (qb-s14-ar-360.png and qb-s14-ar-360-shown.png, both 720 x 2042; same regions): the blue tag is far from the card, so two crops per picture, stacked with a small dotted gap: y 0 to 250 (header with the tag «كود QR», title, order line) and y 1180 to 2042 (card «الكود ده بيفتح» down to «اطلب تعديل في الكود»).
- Item 15 (qb-s15-ar-360.png, 720 x 3822): y 2410 to 3370, from «الأكواد على تصميمك» down to the two buttons.
- Note: the very tall file is the item 15 one (3,822 px); item 14's files are 2,042 px.

## Parts (last run)
- sheet-part1.png 1560 x 3344: title, Part A heading, items 1-3
- sheet-part2.png 1560 x 2967: items 4-6
- sheet-part3.png 1560 x 2989: items 7-8
- sheet-part4.png 1560 x 2072: items 9-10
- sheet-part5.png 1560 x 2687: items 11-12
- sheet-part6.png 1560 x 3150: item 13, Part B heading, items 14-15, box "Your answers, as drawn"
- sheet-part7.png 1560 x 3030: boxes "Decided for you", "Words for your approval", "Not drawn, in words only", "About these pictures", "Before it goes live", questions 68-70
