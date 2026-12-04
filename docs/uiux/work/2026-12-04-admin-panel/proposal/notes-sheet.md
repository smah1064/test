# Tonight's sheet: how it was built

Scripts (scratch, re-runnable, no network): `/tmp/claude-0/s/648517087483/scratchpad/admin/sheet/build.js`, `render.js`, `check.js`.
Rebuild: `cd /tmp/claude-0/s/648517087483/scratchpad/admin/sheet && node build.js && node render.js`.

- build.js reads proposal/cards.md (only the text between its first two --- lines, so the faults list and chief-of-staff notes are never read into the sheet) and proposal/img/*.webp at run time, and writes proposal/index.html (one file; pictures and the Cairo font from public/fonts/files/ embedded as data URIs; 2.3 MB).
- Each Arabic fragment in guillemets is wrapped in bdi dir=rtl lang=ar. BEFORE grey label, AFTER green label as this morning. Smallest text 14 px (labels, small print), body 16 px, lowest contrast 6.2:1.
- render.js opens index.html at 390 px, scale 2, and writes one PNG per card to proposal/sheets/. A card taller than 3,000 CSS px is cut between blocks (never through a picture or a line), into balanced parts, each repeating the card number and title and "Card N, part X of Y".
- Checks (check.js, at 360, 390, 1366): 20 cards in order; 41 of 41 pictures embedded and loaded; 0 console errors; 0 network requests; no sideways scroll; nothing from the two excluded sections; no picture names, finding ids or file names in the text.

| PNG | height CSS px | height PNG px |
|---|---|---|
| card-00.png | 762 | 1524 |
| card-01-a.png | 1451 | 2902 |
| card-01-b.png | 1741 | 3482 |
| card-02-a.png | 3361 | 6722 |
| card-02-b.png | 2252 | 4504 |
| card-02-c.png | 2292 | 4584 |
| card-03.png | 2216 | 4432 |
| card-04-a.png | 2282 | 4564 |
| card-04-b.png | 2881 | 5762 |
| card-04-c.png | 847 | 1694 |
| card-05-a.png | 2352 | 4704 |
| card-05-b.png | 2837 | 5674 |
| card-05-c.png | 994 | 1988 |
| card-06.png | 2966 | 5932 |
| card-07-a.png | 2413 | 4826 |
| card-07-b.png | 2113 | 4226 |
| card-08.png | 2736 | 5472 |
| card-09-a.png | 1679 | 3358 |
| card-09-b.png | 1989 | 3978 |
| card-10-a.png | 2737 | 5474 |
| card-10-b.png | 2933 | 5866 |
| card-11-a.png | 3348 | 6696 |
| card-11-b.png | 2253 | 4506 |
| card-12-a.png | 2532 | 5064 |
| card-12-b.png | 1786 | 3572 |
| card-13-a.png | 1918 | 3836 |
| card-13-b.png | 2352 | 4704 |
| card-14.png | 800 | 1600 |
| card-15.png | 658 | 1316 |
| card-16-a.png | 1776 | 3552 |
| card-16-b.png | 1700 | 3400 |
| card-17.png | 822 | 1644 |
| card-18.png | 782 | 1564 |
| card-19.png | 680 | 1360 |
| card-20.png | 923 | 1846 |
| card-21.png | 562 | 1124 |

## Arabic and capitals (second pass)
- An Arabic fragment in guillemets of more than 24 characters, or a run of several joined by a dot, a comma or an Arabic comma, is set as its own right-aligned right-to-left block line between the English lines (same size; a trailing . , ; : or a wrapping pair of brackets goes inside the block). Shorter fragments stay inline in a bdi that never breaks across lines.
- Each field text starts with a capital letter, done at build time (cards.md untouched); a field starting with an Arabic fragment or a number is left alone.
- render.js deletes old card-*.png in sheets/ before writing.

## Third pass (final review)
- Header: six bold lines (title; reply line in the blue box; "A yes approves…" in the green box; three plain boxes).
- Decision blocks take whatever labels cards.md carries (First…, Second…, Keep both, Earlier…, Later…). Any other unknown field label stops the build with a message.
- "Changes something you approved?" is amber only when the text starts with "Yes".
- Punctuation right after an Arabic block (and a wrapping or closing bracket) is kept inside the block so no line starts with an orphan comma or bracket.
- compare.js (scratch) checks every sentence and field label of the owner part of cards.md against index.html: 559 checked, 0 missing.

## Not placed exactly as written
- Part headings use the wording of the task ("Part 3: two of your own decisions pull against each other: which stands?"), not cards.md's ("... that pull against each other (16 to 20)"). Counts in the cards.md part headings dropped.
- The "Pictures" lines: file names are removed; only the BEFORE/AFTER caption is shown. C11 pictures labelled "Option A" / "Option C"; C16 labelled "Your decision of 29 Nov" / "Your decision of 4 Dec".
- C16 picture b: added one line under its caption, "This one changes your decision of 29 Nov." (note 10 asked for it; same sense as the card's After). Remove if unwanted.
- Pictures are shown at natural size (CSS px = file width / 2), shrunk only to fit: C11 pictures are 260 CSS px wide (natural, below the 320 asked; not stretched); C3 pictures are 620 CSS px wide and scale down to about 356.
- Field order: cards.md puts Pictures last; here the pictures follow Today / After, as asked. Text is otherwise exactly as written (first letters are capitalised at build time). Small print is shown as "Small print: ...".
- Card number badge and "Card N" label are added furniture. Issue numbers (#67 etc) and POD-numbers stay as in the card text.
- C16 and C11, C2, C4, C5, C10, C12 are split into several PNGs; C16 splits between picture a and picture b (each on its own part).
- Two pictures are being redrawn under the same names; re-run both scripts after they land.
