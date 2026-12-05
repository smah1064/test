# Brief for the drawing lots: finishes on letterheads and folders (issue #340)

Written by the UI/UX chief of staff, 5 Dec 2026. Every lot reads this first.

## What this is

Management's rule of 5 Dec 2026 (CLAUDE.md, "Finishes on paper"): letterheads and folders take flat spot UV, raised
gloss, raised foil (five colours) and hot foil (those five plus white), mixed on one design, each priced on its own,
from 1,000 copies only; black paper is a real black card, on folders only, from 1,000, with no ink on it. No
"let our team place it". His words: "Spot uv, raised gloss spot uv, raised foil must show well in editor and in
preview." We draw pictures for his approval; nothing here is code for the site.

## Read, in this order

1. `brief.md`, `names.md` (the shared names: use them exactly).
2. `rulings.md` (1 to 24: where a ruling and a spec differ, the ruling stands; where the design-system check and a
   spec differ, the check stands).
3. Your spec: the customer's lots read `ux-spec-customer.md` (your frames in the frames list near line 935, their
   sections, the words tables in section 8, section 14 "Changes after the design-system check", section 15 "After
   the first pictures"); the dashboard's lots read `ux-spec-dashboard.md`.
4. Your check: `ds-check-customer.md` (incl. section 7, the review of the shared look) or `ds-check-dashboard.md`.
5. `notes-fa.md` (Lot A's notes on the shared files) and the pictures `img/fa-00-parts-ar-360.png`,
   `img/f14-ar-360-1-four.png`, `img/f15-ar-360-colour.png`: this is the look every lot uses.

## The shared files (do not edit them)

Customer's side, all Lot A's, in `mock/`: `finish.css`, `finish-draw.js`, `finish-data.js` (the two sample orders),
`finish-words.js` (generated from the spec's tables; never type a word by hand, never change a word), `finish-art.js`
(the two sample designs), `finish-parts.js` (the shared parts' markup). `mock/FINISH-READY` says they are ready.
Link them; if you need a change or a new shared part, do not copy and alter: write what you need in your notes file
under "Asked of Lot A" and draw with what exists. The dashboard's shared files are `mock/d-shared.css` and
`mock/d-shared.js`, owned by dashboard Lot A (`da-`); `mock/D-READY` says they are ready.

## How to draw

- Every frame is built on today's real page where one exists: run a local copy of the site, read only, from
  `/home/user/test` (`PREVIEW_LOCK=off PORT=<your own port> DATA_DIR=<a new folder of your own under
  /tmp/claude-0/s/648517087483/scratchpad/> ADMIN_PASSWORD=<your own made-up word, kept only in your scratch
  folder> node server.js`), and add the new parts over it with your own script in `mock/` (prefix of your lot).
  Check every path exists before you use it. Stop your server by its own process number only (ruling 21).
- Never edit `src/` or `public/`. Never touch the live site. Keep today's look: fonts, colours, spacing, parts.
- Frames: the widths and languages your spec's list gives (360 and 1366; Arabic first; English where listed). File
  names `img/<frame id>-<lang>-<width>.png` (e.g. `img/f22-ar-360.png`), device scale 2. One command re-shoots
  your whole lot; put it at the top of your notes.
- Words come only from `finish-words.js` / the spec's tables. Arabic: «،» between items, never « · » beside
  Arabic-Indic digits. «المطبعة / الورشة» for whoever makes the work, «مورد» only for sellers of blanks, production
  supplies and packaging; blanks «خامات سادة», production supplies «مستلزمات إنتاج» and packaging «تغليف» never
  under one word. Prepayment only. Nothing printed in house. No real people, companies or customers; no Marvel art.
- Unanswered questions for Management are drawn as the spec recommends (ruling 7), except where a ruling says
  otherwise (ruling 23).
- Check each shot by script (no sideways scroll, nothing clipped, direction right, targets at least 44 px, text at
  least 12 px, contrast) and then look at every shot yourself.

## Hand back

Your notes file (`notes-<lot>.md`): the one re-shoot command, what you drew, what you could not draw and why, where
you differ from the spec or the check, "Asked of Lot A" (or of dashboard Lot A), and what you did not check. Then a
short report with the shot list.

## Never

No commit, push, issue or comment. No sign-in words, order links, keys or customers' data in any file in the
repository. No paid service. Context7's own server fails here (proxy 403): read the vendored code instead and say
what you did not check.
