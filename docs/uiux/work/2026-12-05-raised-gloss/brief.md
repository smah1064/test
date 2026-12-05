# Brief: 3D raised gloss as an editor option (#306)

Written by the UI/UX chief of staff, 5 Dec 2026, 03:20 Cairo. Branch: `uiux/design-work`.

## Where it comes from

`[DESIGN]` issue #306, from the Research chat (second account), at Management's request.
Management's words (5 Dec 2026): "I need to add option for 3d raised gloss on those best fit products. Research well the requirements and tell the main chat to add it as an option in the editor for those products".

The build request is #307. It waits for Management's approval of the picture.

## What to read

1. Issue #306 (the ten points under "What the picture should show", the products table, the wording, the open decisions).
2. The Research chat's file `docs/research/raised-gloss-option.md` on branch `claude/practical-planck-i1qq10` (not on our branch; read only, never copy it into `docs/uiux/`).
3. The editor as it is today: the Print / Embroidery switch and its "ghost", the product options panel, the editor's `error` / `warn` messages, the proof step, the product mock-ups.
4. `docs/uiux/reference/design-system.md`.

## What we deliver

Pictures for Management's yes or no, then a build file for the main chat. All code stays with the main chat.

First picture (as #306 suggests): the business card (`bizcards`, both sides) and one folded card (`greetingcard` or `foldedcards`, to show the fold band). Arabic and English, phone (360) and computer (1366).

States to cover: option off; on with nothing glossed yet; choosing what shines; the coverage meter; blocked areas; a warning; a stop (cannot add to cart); a photo that cannot take gloss; a paper that cannot take gloss; the preview and the proof; ready designs with gloss already placed.

## Rules that bind this design

- No printing in house: the gloss is made at a printer. Customers read «بينتج مخصوص ليك».
- «المطبعة / الورشة» for whoever makes the work, never «مورد».
- Prepayment only.
- Keep today's look of the editor; reuse what exists (the embroidery switch is the model) before adding anything new.
- The numbers (sizes, percentages, days, price) may change after the chosen printer's test: show them as values, never build the design around one number.

## Management's open decisions (from #306)

No answer was found in `CLAUDE.md`, on #306 or on #307 (checked 5 Dec, 03:20 Cairo). The design must work with either answer; each goes to him as its own yes/no with the picture:

1. Both sides of a business card from day one, or front only first.
2. A black card.
3. "Let our team place the gloss".
4. Soft-touch lamination later.
5. The option's Arabic name («لمعة بارزة 3D» with «سبوت يو في بارز» under it until he picks).

## Order of work

Brief → UX spec → design-system check → UI pictures → consistency check → QA verdict → pictures to Management → his yes → "send it to the main chat?" → a comment on #306.
