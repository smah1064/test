# Management's sheet (task 2026-12-05-finishes-letterheads-folders, issue #340)

Re-shoot (one command, from /home/user/test; no server needed):

```
NODE_PATH=/opt/node-tools/node_modules node docs/uiux/work/2026-12-05-finishes-letterheads-folders/mock/sheet-shoot.js
```

It opens `sheet.html` (720 px wide, scale 1), checks nothing scrolls sideways and no picture fails to load, cuts between sections into
`sheet-part1.png`, `sheet-part2.png`, ... (each at most 7,900 px) and prints each part's size. Pictures are linked from `img/` by name
(f18 and f42 parts are being re-shot: just run the command again). Phone pictures sit at 360 px, half the sheet's width. Tiny grey
ids at a picture's corner are for the team only. Questions: see `sheet-questions.md`.
