# Lot A (`fa-`), #340 finishes: step 1 notes

Step 1: the shared look, the parts sheet and the two key frames (f14, f15), **with the design-system review's
fixes F1 to F12 and ruling 19 applied** (ds-check-customer.md section 7, rulings.md 17 to 21). Frames f02 to f07,
f09 to f13 and f16 are step 2 and are not started. Nothing outside this folder was edited; nothing was committed,
pushed or posted.

`mock/FINISH-READY` exists: F1, F2 and F3 are in and f14 shoots clean, so the other lots and the dashboard can
start from the shared files.



## For Lot D: `still()` changed after the second look (ds-check-customer 7.7.5 point 3). Shoot f17 to f20 and f42 again once.

Only `mock/finish-draw.js` changed, only inside `still()` (the preview's look) and its two settings; `paint()` (the editor's
look) is untouched, so no editor, cart, proof or dashboard picture changes.

1. **Clear gloss on the black card** (flat gloss and 3D raised gloss): the shape now carries a faint sheen all over,
   `SHINE.sheenDark = rgba(255,255,255,.10)` (1.3 : 1 on the card), drawn under the band. Before, a flat gloss part the band
   did not cross was not drawn at all. The band is as it was (flat .40, raised .70 on black), so it still reads at rest, and
   the sheen stays far under it and under any foil ("not brighter than real gloss on black").
2. **A foil on kraft** (raised and hot, every colour): the shape keeps the editor's outline in the preview too, 1.5 px
   `#4a5160` (`--ink-2`), set by `PAPERS.kraft.previewLine`. Before, hot foil in gold (1.08 : 1) and rose gold (1.01 : 1) held
   only by a 1 px shade. White, cream and the black card are unchanged: no outline in the preview.

Not changed, for the reviewer to see on f42: on the light papers a **flat** gloss part away from the band still shows nothing
in Realistic (raised gloss has its rim and shadow). `still()` stays "not approved yet" (ruling 20).

## For the build file

- **The radio group has its own box** (ds-check-customer 7.7.4). The mock keeps `display: contents` on `.finish-group`
  (`mock/finish.css`); the build uses these three rules instead, and the page looks the same:
  ```css
  .finish-opts > .finish-group { display: grid; grid-template-columns: inherit; gap: inherit; grid-column: 1 / -1; grid-row: 1; min-width: 0; }
  .finish-opts > .finish-group > :first-child { grid-column-start: 2; }   /* the first cell is the delete card's */
  .finish-opts > .finish-opt.is-delete { grid-column: 1; grid-row: 1; align-self: start; position: relative; z-index: 1; }
  ```
  Test with VoiceOver on an iPhone and TalkBack on Android that the group is announced with its name and "1 of 4". One limit:
  if a card in the first row grows (a tag that wraps), the delete card stays 56 px.
- **The "change paper" link** (`finish.changePaper`) is a plain `.link-btn` with a 44 px target and no `aria-expanded`. On the
  parts sheet it borrows `.finish-more` only for its 44 px height; it folds nothing.

## For the other lots: what changed in the shared files after spec section 15 (rulings 22 to 24)

- `mock/finish-words.js` was generated again (257 keys). New or changed: `black.tag` («مش على الأسود» / "Not on black"),
  `finish.tag.paper.white|cream|matte|gloss|kraft`, `finish.inDesign`, `finish.zoomHint`, `bar.wholeItem`.
- `FINISH_PARTS.opts({ off })`: a card greyed **by the paper** is now written `off: { raisedfoil: { paper: 'kraft' } }`, and
  «عادي» on the black card `off: { plain: { paper: 'black' } }`; the part takes the paper's one-line tag itself
  (`FINISH_PARTS.paperTag(paperId, lang)` gives the same words). A plain string still works. All these cards are 56 px
  high again. `finish.tag.not` is never set on a finish card.
- `FINISH_PARTS.rows({ used })`: a finish in use is `used: { raisedgloss: { price: 900, parts: 2 }, raisedfoil: { price: 2200,
  colours: ['gold', 'silver'] } }`; the row reads «في تصميمك: جزئين» / «في تصميمك: ذهبي، فضي» under the name, with the price as
  it stands in her total at the line's end (a foil: the sum of its colours). `finish.inUse` is no longer in a row. The total
  line `finish.sum` under the rows is the frame's own (`.gloss-sub`), not part of `rows()`.

## Shoot everything again (one command)

```
NODE_PATH=/opt/node-tools/node_modules node docs/uiux/work/2026-12-05-finishes-letterheads-folders/mock/fa-shoot.js
```

- Run from the repo root. An optional word filters by picture name (`… fa-shoot.js f14`).
- The parts sheet and f14 open straight from `mock/` (no server). **f15's two editor pictures need a local copy of
  the shop**: start one as the brief says (your own scratch `DATA_DIR` and port), then pass it with
  `FA_SHOP=http://localhost:<port>` (default port 4671). Stop it by its own process number only. Without the shop
  the script says so, keeps the earlier editor pictures if they are there, and still shoots the page round them.
- Every page is checked while it is shot: no console error, nothing wider than the screen, no name, price or tag
  cut in a card, targets at least 44 px, direction right for the language, the CSS tokens equal to the script's
  values (the six foils, the lift on light papers and on black, the gloss violet), and every sample of the key
  drawn in the size tier it stands for.
  Last full run (with the shop): all checks passed.
- After a change to the spec's words: `node docs/uiux/work/2026-12-05-finishes-letterheads-folders/mock/fa-words-build.js`
  (writes `finish-words.js` again from the spec's tables and the site's own word files).

## What is in `mock/`

Shared, all Lot A's (ruling 18); every lot and the dashboard link these and ask Lot A for a change:

| File | What it is |
|---|---|
| `finish.css` | Tokens (`--foil-gold`, `--foil-silver`, `--foil-rose`, `--foil-white`, `--foil-holo`, `--foil-glitter`, `--card-black`, `--finish-gloss`), the 16 px mark (`.finish-mark`), the finish card and its grid (`.finish-opts`, `.finish-opt`, `.finish-group`), the named foil swatch (`.foil-sws`, `.foil-sw`, `.foil-disc`), the info rows (`.finish-rows`, `.finish-row`), the finishes block under an item (`.finish-lines`, `.finish-line`, `.finish-more`), the list's bin (`.finish-list`, `.finish-bin`), the chip (`.finish-chip`), the pill's greyed half, the legend (`.pv-legend`, and the band swatch on the paper: `.lg.lg-nogloss.on-tint`, `.on-dark`), the move dialog (`dialog.move-ask`). Prefix `finish-` and `foil-`, never `fin-`. Greyed states are a dashed `--ink-3` line and `#f3f4f6`, never 50% opacity. Load after `public/css/styles.css`. |
| `finish-draw.js` | `FINISH_DRAW`: `paint()` (the editor look of any of the thirteen passes on white, cream, kraft or the black card, with the size floor and the mark), `still()` (the preview look: **not approved yet**, ruling 20, until its first picture f42 is seen), `maskPicture()` (a pass's mask as a small picture, for the dashboard), `markHtml()` / `mark()` / `markOn()`, `band()`, `cssFill()`, `wordMask()`, `shapeMask()`, `sample()`. A part is a mask (a canvas whose alpha is the shape), as today's `gloss-draw.js`. |
| `finish-data.js` | `FINISH_DATA`: names, the thirteen passes, papers, sample prices and packs (marked as samples: `sampleNote`, `isSample`), the two designs' facts, order #1042 with its two items, and order #1047 as the place the dashboard's designers add to (they send it to Lot A). |
| `finish-words.js` | `FINISH_WORDS`: the spec's words by key, both languages. Generated by `fa-words-build.js`; never typed by hand. The words are the UX designer's. |
| `finish-art.js` | `FINISH_ART`: the two sample designs drawn once (Rawafed letterhead, Bayt Al Yasmin folder), in the views print, finishes, still, only, art; the bands; one mask per pass; coverage counted from the drawing. |
| `finish-parts.js` | `FINISH_PARTS`: the markup of the shared parts written once (`opts`, `colours`, `rows`, `lines`, `legend`, `named`, `mark`). |
| `FINISH-READY` | Empty. It says F1 to F3 are in. |

Lot A's own:

| File | What it is |
|---|---|
| `fa-00-parts.html` | The parts sheet: every shared part in every state. `?lang=en` for English. |
| `fa-f14-key.html` + `fa-key.js` | f14, the key. `?lang=en`, `?grey=1`. 360 first; three columns from 1000 px. |
| `fa-f15-key-phone.html` + `fa-f15-editor.js` | f15: today's real editor on a phone at fit size beside the same letterhead at 300%, in colour and in grey scale; under them the key, colour beside grey scale. |
| `fa.css`, `fa-lib.js`, `fa-fonts.css` | The sheets' own layout, language switch and the site's Cairo font by relative path (any lot may link `fa-fonts.css` as it is). |
| `fa-shoot.js`, `fa-words-build.js` | The shoot and its checks; the words generator. |

## The pictures (`img/`)

| Picture | What it shows |
|---|---|
| `fa-00-parts-ar-360.png`, `fa-00-parts-en-360.png` | The parts sheet. |
| `f14-ar-360.png`, `f14-en-360.png` | The key, whole. Sections alone: `f14-<lang>-360-1-four.png` (the four finishes on each paper), `-2-colours.png` (the six foil colours, hot and raised, on white and black), `-3-sizes.png` (plain and the thirteen passes on the four papers at 12 to 27 px and under 12 px), `-4-legend.png` (marks, legend, the no-finish band on each paper with its legend entry). |
| `f14-ar-1366.png` | The same key at the spec's width. |
| `f15-ar-360.png`, `f15-en-360.png` | The whole of f15 (736 wide: two phones of 360 side by side). |
| `f15-<lang>-360-colour.png` | In colour: the phone at fit size, and the same letterhead at 300% beside it. |
| `f15-<lang>-360-grey.png` | The same two phones in grey scale. |
| `f15-<lang>-360-key-colour.png`, `-key-grey.png` | The key under them: in colour, and the same in grey scale. |
| `f15-editor-<lang>-360.png`, `f15-editor-<lang>-360-300.png` | The two real-editor pictures by themselves (360 x 780): fit size, and 300%. |
| `ds-review-hotfoil-lift.png` | The reviewer's own trial of F1 and F2 (not mine). |

## Which parts and tokens each thing uses

- **Marks:** `.finish-mark` only, one `<i>`, drawn by CSS from the tokens, always `aria-hidden` with the name
  beside it. On a canvas `FINISH_DRAW.markOn()` draws the same mark from the same numbers.
- **Canvas looks:** clear gloss is today's approved look, numbers unchanged (`#6b2fb3`, tint .16, hatch 1.5 px
  every 5.5 px at 45 degrees, outline 1.5 px, white halo 2.5 px at .95); on the black card the #306 values (lilac
  `#b07cf0`, tint `rgba(176,124,240,.35)`; ruling 20). Foil is its token's fill to its edge, with a 1.5 px
  `--ink-2` outline on light papers and none on black. Raised adds the lift edge (2 px right and down,
  `rgba(23,26,33,.6)`; on the black card `rgba(255,255,255,.35)`). Raised foil has a 1 px light rim inside its top
  and left edges; hot foil has a 1 px shade in the very same band on light papers and nothing on the black card.
- **Finish card, swatch, rows, lines, chip, dialog:** new parts as the check proposes them; they sit on today's
  `--ink`, `--ink-2`, `--ink-3`, `--line`, `--accent`, `--radius`, `.gloss-tag`, `.gloss-why`, `.gloss-sub`,
  `.layers li`, `.summary`, `.side-tabs`, `.side-tab`, `.method-pill`, `.btn`, `.link-btn`, `.lg`.
- **f15's editor pictures:** today's page from a local copy. Today's, untouched: the top bar, tools, design area
  and canvas, check chip, undo and preview buttons, buy bar, the pill's own element and CSS, the zoom, and at 300%
  the editor's own "see the whole item" card. The mock's: the pill's two halves, the room it takes, the chip, the
  design painted on the real canvas, the sample numbers (1,000 sheets, 4,900).

## What changed from today's screen (before / after)

- Before: a letterhead's editor has no pill, no finishes, packs of 100, 250 and 500.
- After (f15): the pill «طباعة | تشطيبات» at the top of the design area, the chip «٤ تشطيبات، +٣٬٤٠٠ ج.م.» at the
  row's far end, the sheet smaller to give the pill its room, the finished parts in their looks, the no-finish
  band round the edge.

## What changed after the design-system review

| Fix | What I did | Where |
|---|---|---|
| F1 | Hot foil: the pressed-in ring is gone. One 1 px shade inside the top and left edges on light papers; the fill alone on the black card. `pressDark`, `pressIn`, `pressLine` and the unused `eroded()` removed. | `finish-draw.js` (`LOOK`, `paint()`) |
| F2 | The lift on the black card: `.7` to `.35`, in the script and in the mark's CSS. | `finish-draw.js` (`LOOK.liftDark`), `finish.css` (`.finish-mark.on-black`) |
| F3 | The preview's hot foil follows F1. | `finish-draw.js` (`still()`) |
| F4 | The preview's band on the black card: `.55` to `.70`. | `finish-draw.js` (`SHINE.bandAlphaDark`) |
| F5 | `still()` always draws the band: with `light` left out it rests at `SHINE.bandAt`. Marked "not approved yet" in its comment. | `finish-draw.js` (`still()`) |
| F6 | `--finish-gloss: #6b2fb3`, used by the mark's ring and its sparkle. | `finish.css` |
| F7 | `forced-color-adjust: none` on the mark, the discs and the tick. | `finish.css` |
| F8 | The bin's margins are logical; the `[dir="rtl"]` twin is gone. A note says its colour inside `.layers li` is the site's `--ink-3`. | `finish.css` |
| F9 | The finishes block's heading comes from the key `finish.words`. | `finish-parts.js` (`lines()`) |
| F10 | The delete card is outside the radio group: `.finish-opts` is then only the grid, and the four finishes sit in `.finish-group` (`role="radiogroup"`, `display: contents`). | `finish-parts.js` (`opts()`), `finish.css` |
| F11 | The shoot also checks `--finish-lift` (light and black) and `--finish-gloss` against the script. | `fa-shoot.js` |
| F12 | The English key's first section is one column, so the look never touches its tile. | `fa-key.js`, `fa.css` |
| Ruling 19 | f15 shows the phone at fit size and the same letterhead at 300% beside it, in colour and in grey scale; the key follows under them. The same pattern is kept for f07 in step 2. | `fa-f15-editor.js`, `fa-f15-key-phone.html` |

## What the pictures show now

1. **The four finishes are told apart at 12 px and more, in colour and in grey scale**, on all four papers: the
   two glosses by the lift edge, the two foils by the lift edge and the rim against the plain fill, gloss against
   foil by hatch against metal. On the black card hot foil is now a solid metal word, and a raised foil's lift
   reads as a grey shadow. My reading of my own pictures; the reviewer looks at f14 and f15 again.
2. **At fit size on a phone most of the letterhead is under the floor.** The sheet is 234.8 x 331.6 px (1.12 px
   per mm): the logo 26.5 px (full look, no mark), the company name 10 px (outline and flat fill), the line
   1.5 px, the band 13.5 px.
3. **At 300% the looks are whole.** The sheet is 704 x 995 px (3.35 px per mm): the logo 79.5 px and the band
   40.5 px with their marks; the Arabic name 29 px with its mark; the English name 25 px (full look, no mark);
   the line 3.5 to 4 px (still an outline and a flat fill).
4. **Under 12 px silver, holographic and glitter are the same picture** (accepted: the name tells them).
5. **White foil on white and cream** is the outline only, as the check says. The key says so in one line.

## Still open

1. **F10 uses `display: contents` on the radio group.** Whether the group's role survives it in every supported
   browser is not checked (Context7 unreachable; seen in Playwright's Chromium only). For the build file.
2. **The greyed «عادي» card on the black folder is still two lines** (about 65 px) until the UX designer gives a
   one-line `black.tag` (review 7.6, point 1). The paper tag still uses `finish.tag.not` with a paper's name
   (7.6, point 2). The used row's «مستخدم، من غير زيادة» beside a price is unchanged (7.6, point 4).
3. **At 300% the editor's own "see the whole item" card shows an empty sheet**: it is today's card with its own
   small canvas, and the mock paints only the design area. It also sits where an Arabic letterhead's logo is, so
   the picture is scrolled to put the sheet's head under it.
4. **"+EGP 17,000" on a finish card** is not measured: the sample data's biggest price for one finish is
   +EGP 4,200, which fits. By the measured width of "+EGP 1,100" it should take about 91 of the 97 px.
5. **Not drawn in step 1:** the computer's two-column cards (the CSS is there), the preview look in a frame
   (`still()` is written and not approved; its first picture is f42, Lot D's).
6. **Not checked:** Safari and Firefox (`clip-path: polygon()`, two-position colour stops, `inset`,
   `:focus-visible`, `<dialog>`, `forced-color-adjust`, `display: contents`); no library documentation (Context7,
   proxy 403). The two made-up company names were not searched for real companies.
7. **The sheets' captions are mine**, not words of the product (titles and one-line explanations on the parts
   sheet, the key and f15). The product's words all come from `finish-words.js`.

## For the «editor» chat, when this is built

- Today's `fit()` centres the product by scrolling the design area. With the pill's room a letterhead is too
  small to scroll to: it would sit 49 to 50 px high and the pill would cover its top. The frame moves it to the
  middle with a top margin on the canvas's box.
- 1,000 sheets is not a pack today, and `#method-pill` is hidden on a letterhead.
- Proposed hatch strength for the no-finish band on cream and kraft: alpha .9 (the check's point).
- From the review, for the build files: one tab stop and arrows for the radios; `aria-controls` on
  `.finish-more`; a colour greyed by the limit says why in its name; `.finish-opts` could take
  `repeat(auto-fill, minmax(100px, 1fr))` instead of the 821 px rule.

## Local servers

Two local copies of the shop were used, each on its own port and scratch data folder, and each was stopped by its
own process number. The second one's recorded number was its shell's, so I found the server itself by its port
and data folder before stopping it; another server running on a different port (not mine) was left alone.
Earlier, a command of mine that would have started a home-made file server over the repo was refused by the
permission system; nothing in it ran and I did not try it another way.
