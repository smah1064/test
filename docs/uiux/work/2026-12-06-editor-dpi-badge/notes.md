# DPI badge over the print-area size label (today's editor, no mock)

**Result: reproduced on today's code alone.** Local copy of the repo as it is, `PREVIEW_LOCK=off`, no RAISED_GLOSS, no mock, Chromium, Arabic, 360 px wide, device scale 2, mobile and touch.
Not checked: Context7 (its server fails here, proxy 403). Nothing else of the site was touched; the server was stopped by its own process number.

## What was done
Opened `/editor?product=<id>&lang=ar`, uploaded a generated 1200 x 480 blue PNG, scaled it to about 30% of the page width, put it 4 units under the top edge of the print area (right, centre or left) with the photo selected, and recorded the canvas draw calls (text and rounded rectangle) to get the real boxes in CSS px. No console errors in any run.

## Measured boxes (CSS px, page coordinates; "overlap" = width x height of the intersection)
| product | screen | photo position | badge (l-r, t-b) | size label (l-r, t-b) | overlap |
|---|---|---|---|---|---|
| letterhead | 360x780 | right (logo top-right in Arabic) | 235-280, 172-188 | 190-331, 173-186 | 45 x 12.6 px, YES |
| letterhead | 360x780 | centre | 135-180, 172-188 | 190-331 | none (11 px apart) |
| letterhead | 360x780 | left | 34-79 | 190-331 | none |
| letterhead | 360x640 | right | 218-263, 163-179 | 143-284, 165-178 | 45 x 12.6 px, YES |
| letterhead | 360x640 | centre | 149-194 | 143-284 | 45 x 12.6 px, YES |
| letterhead | 360x640 | left | 80-125 | 143-284 | none |
| mug | 360x780 and 360x640 | right | 252-297, 328-344 | 172-316, 332-344 | 45 x 12.6 px, YES |
| mug | both | centre | 149-194 | 172-316 | 22.5 x 12.6 px, YES |
| mug | both | left | 47-92 | 172-316 | none |
| T-shirt | 360x780 | right / centre / left | 204-249 / 162-207 / 121-166 | 96-244 (short form) | 40 / 45 / 45 x 12.6 px, YES |
| T-shirt | 360x640 | any | 144-239, 246-262 | short label (not captured by my text filter; visible in the picture) | YES, seen in the picture |

The badge (16 px tall) and the label (about 12 px tall) share the same vertical band whenever the photo sits at the top of the print area; the badge stays above the photo's left edge and the label is right-aligned to the area's right edge (Arabic), so they cross whenever the photo's left edge is under the label's width (about the right 40 to 70% of the area).

## What the user sees (read from the pictures)
- `img/dpi-letterhead-ar-360x640-right.png`: the green DPI pill sits on top of «منطقة الطباعة، ٢١ × ٢٩٫٧ سم»; the first words of the label are hidden and the DPI digits are mixed with the label's letters.
- `img/dpi-mug-ar-360x780-right.png`: same, over «منطقة الطباعة، ٢١٫٩ × ٨٫٩ سم»; both texts are unreadable where they meet.
- `img/dpi-tshirt-ar-360x640-center.png`: same, over the short label; the size in cm is hidden.
Which text is hidden: the pill is drawn after the label, so the label's middle part (the words «منطقة الطباعة» and the first numbers) is covered; the DPI number stays readable but is crossed by the label's strokes.
A photo placed low on the page or on the left does not show it. Also noted in an earlier try: a photo dragged above the page puts the badge at the very top edge (clamped at 2 px) in the same way.

## Place in the code (read only)
- `public/js/editor.js` about line 1080-1100: the DPI badge, at `bx = r.left`, `by = Math.max(r.top - 22 * px, 2 * px)`, 16 px tall.
- `public/js/editor.js` about line 1152-1166: the size label (`printArea` / `printAreaShort`), at `a.y - 6 * px`, right-aligned in Arabic.
Both are drawn on the same canvas in the `after:render` handler (line 1023); nothing keeps them apart.

## Suggested fix (one line)
When the badge box would meet the label box, draw the badge inside the photo (under its top edge) or below the selection box instead of above it.

## Screenshots
All in `img/`: `dpi-<product>-ar-360x<780|640>-<right|centre|left>.png` (names use "center").
