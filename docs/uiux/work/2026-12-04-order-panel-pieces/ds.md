# The order panel says where each piece is: design-system notes (before design)

Task `2026-12-04-order-panel-pieces` · design-system specialist, UI/UX account · 4 Dec 2026 · step 3 of the usual
order, after the UX spec (`ux.md`, same folder) and before the UI designer draws.

**What this file is:** for every part named in `ux.md`, the part of the site that already does the job, where it
lives, and the tokens to use, so the picture invents nothing. Two small parts are missing and are proposed in §5.

**How it was checked:** read in the code on branch `uiux/design-work` (file:line throughout). The site was not
run. Sizes and ratios marked **MEASURED** come from `docs/uiux/work/2026-12-04-site-study/measurements.md`; every
other size is **computed** from the declared CSS, and every other ratio is computed with the same WCAG 2.x
formula. The UI designer's Playwright run should measure the row heights of §4 and report any difference.
Context7 was not needed (no library is involved) and its connector did not connect in this session; the one
browser feature relied on (`list-style-type: arabic-indic`) is already used in `styles.css:358`.

**Rules that apply to everything below**
- Light only (design-system.md, D1). Arabic first, right to left; English second.
- Two weights only in the picture: 400 and 700 (D2). Parts that exist keep their CSS as it is; any new rule
  written for this picture uses 400 or 700.
- **No new colour code.** Every colour below is a token or a value already in the named rule.
- **Hint grey:** wherever the picture uses the hint level, it is `var(--ink-3)` drawn as **`#646b7a`**
  (design-system.md §1.10 P1; approved by the owner, not yet in the code), never `#7b8394`. This design needs it
  in one place at most (§1.6). The state text is a fact, not a hint: it is `--ink-2`, as the dashboard already
  does (`styles.css:2244-2245`: "Facts in the darker grey").
- Nothing under 12 px (design-system.md §1.3).

---

## 1. Which existing part each piece of the spec uses

### 1.1 The panel frame (unchanged)

| Part | Selector | Defined | Drawn at | Tokens and sizes |
|---|---|---|---|---|
| Side panel | `aside#na-panel.na-panel.na-panel-order`, scrim `.na-scrim.na-panel-scrim` | `admin-orders.css:9-10`; phones `:266-271` | `admin.js:2095-2134` | 620 px on a computer, the whole screen at ≤ 999 px; background `#f6f7f9` (= `--bg`); z 41 |
| Head | `.na-panel-head.na-order-head` > `.na-job-h` > `h2#na-panel-h` + order tag + paid tag; close `.btn.btn-sm.na-x` | `admin-orders.css:11-16` | `admin.js:2495-2502`, `2165` | `h2` 20 px / 700 `--ink`; ✕ 44 × 44; phone padding 10 × 12; bottom line `--line`. Height at 360 px: 65 px when the tags fit one line (computed) |
| Body | `.na-panel-body` > `.ship-box` (one column, gap 12) | `admin-orders.css:20`, `:75-76`, `:98-99` | `admin.js:2846-2887` | phone padding 12 / 12 / 16; gap 12 |
| The items card | `.ship-box > dl.spec.ord-facts` | card look `admin-orders.css:81`; grid `:49-52`, `:278`; full width on phones `:112` | `admin.js:2823-2829` | white, 1 px `--line`, **radius 14**, padding 14 × 16, no shadow |
| The heading «المنتجات» | `dl.spec > dt` (`admin.col.items`) | `admin-orders.css:50` | `admin.js:2824` | 13.5 px / 400 `--ink-2` (7.96:1 on white, MEASURED) |

States: open, closed; Escape, ✕, a tap outside and the phone's Back close it (unchanged). Order of the cards
stays as #67: payment, items, the new piece box, timeline, shipping, cancel and refund, notes.
**RTL / LTR:** the panel opens on `inset-inline-end`, so on the left in Arabic and on the right in English; the
✕ sits at the head's end. Nothing to mirror by hand.

### 1.2 The piece row

| Part | Use | Defined | Tokens and sizes |
|---|---|---|---|
| The list | `ol.ord-items > li` (a gift: `li.is-gift`) | `styles.css:2236`, `:2400`; `admin-orders.css:109` | list numbers from the `ol`; `padding-inline-start: 18px`; today `gap: 4px` (changes in §2) |
| Name line: product name | `<bdi>` straight in the `dd` | `admin-orders.css:49`, `:51` | 14.5 px, declared 600 → **700** in the picture, `--ink` (17.41:1, MEASURED) |
| Name line: colour and size | `span.muted` | `admin-orders.css:52` | 13.5 px / 400 `--ink-2` |
| Name line: quantities | `.qty-sum`, `.qty-grp`, `.qty-chip` | `quantities.css:58-67`; `admin.js:825` | as today, 13 px; its chips are not state tags |
| Name line: «هدية» | `span.pill.gift-tag` | `styles.css:2398`; `admin.js:2796-2800` | `#9f2f12` on `#fff1ec` with its border, 6.59:1 (computed). It belongs to the name line and does **not** count in "two tags at most" |
| Gift row tint, gift links (Management) | `li.is-gift`, `.gift-off`, `.gift-card-msg` | `styles.css:2400-2406` | tint `#fff7f4`, radius 8; unchanged |

States of a row: **none of its own** (no hover, no pressed, no open, no chosen: a row is not a control). Only
the link and the gift links inside it take focus.
**RTL / LTR:** the number sits at the start (right in Arabic). `padding-inline-start` is logical. Product names
are in `<bdi>` so an English name inside an Arabic row keeps its order.

### 1.3 The state tag(s)

**Component: the status pill, `.pill` + a state class** (`styles.css:247`; in the panel `text-transform: none`,
`admin-orders.css:26`). It is what the row uses today (`admin.js:761`, `2820`) and what «الإنتاج» rows use
(`admin.js:1643-1653`). Do not switch the row to `.na-tag`: the panel's head and «الإنتاج» are `.pill`.

- Size: 12 px / 700, padding 3 × 9, radius 999. **MEASURED** 23.4 px high (`measurements.md` §1).
- One state tag per row, then at most one more: «متأخر». The colours are in §3.
- A tag always carries its word; no icon is added (the «✓» in «رجعت واتفحصت ✓» is part of the wording).
- The tag is **not** a control: no hover, focus or pressed state, no pointer.
- **RTL / LTR:** the tag comes first on the state line (right in Arabic, left in English); the second tag follows
  it with a 6 px gap. A long English tag ("To redo: came back with a problem", roughly 220 to 240 px) plus "Late" does not
  fit 284 px on one line: let the second tag wrap; never shrink the text or cut a tag with «…».

### 1.4 The plain state text

| Part | Use | Defined | Real use today | Tokens |
|---|---|---|---|---|
| The line | a block inside the `li`, class `small` (text flows after the tag, as words in a sentence) | `admin-orders.css:52` | the same build as the order line of an «الإنتاج» row: `<div class="muted small">`, `admin.js:1902` | 13.5 px / 400 `--ink-2`; 7.96:1 on white (MEASURED), 7.53 on a gift row's `#fff7f4` (computed); line 19.6 px in Arabic (1.45) |
| The house's name | `<bdi>` | pattern of `admin.js:1643` | | same size, weight and colour as the rest (as «الإنتاج» writes it today); never cut |
| Joining the parts | the dashboard's `SEP()` | `admin.js:11` | | «،» in Arabic, « · » in English (see question 1) |
| The remake mark «بتتعاد» | `<b>`, first word of the text | | | 700, same size, colour unchanged (`--ink-2`). Weight only: it is not a third tag |
| Late: «متأخرة: معادها كان…» | the same text, coloured | `--bad`, `styles.css:14` | #251's "only when late, in red" line | `color: var(--bad)`, 400; 5.62:1 on white (MEASURED), 5.32 on `#fff7f4` (computed). The word «متأخرة» and the tag «متأخر» carry the meaning, not the colour |
| Dates and counts | `POD.date()`, `POD.num()` | `common.js:334`, `:423` | | Arabic-Indic digits on the Arabic page; Cairo time |

Do **not** use `.house-line` (`styles.css:2374`) for this line: it is a flex row, so the whole text would drop
under the tag as one block and a row would take four or five lines instead of three.
States: none. A missing part (no date, no agreed day) is left out with its comma (`ux.md` §5.4).
**RTL / LTR:** the line's direction follows the page; the house name is isolated; a film number («F12») and any
code stay left to right inside it (`<bdi dir="ltr">`).

### 1.5 The problem line (state B3 only)

| Part | Use | Defined | Tokens |
|---|---|---|---|
| The reason, as typed | `<bdi dir="auto">` on its own line under the state line | pattern of `admin.js:1643` | 13.5 px / 400 `--ink-2`, line 19.6 px; `overflow-wrap: anywhere` is already set for the items (`admin-orders.css:100`) |
| Two lines, then «…» | `-webkit-line-clamp: 2` | the technique is already used at `admin-shell.css:133` | |
| "A tap opens the rest in place" | **nothing existing does this**: see §5, proposal 2 | | |

**RTL / LTR:** `dir="auto"` gives the reason its own direction (an English reason inside an Arabic row starts at
the left); the «…» falls at the end of the second line in either direction.

### 1.6 The code and the «التفاصيل والملفات» link (unchanged parts)

| Part | Selector | Defined | Drawn at | Tokens and states |
|---|---|---|---|---|
| Product code | `span.ord-sku[dir="ltr"]` | `admin-orders.css:387` | `admin.js:2819` | monospace 12.5 px / 600 (Latin system font, a real 600: leave it), `#2b3140` on `#eef1f6` 11.48:1 (computed), radius 6, padding 1 × 7; no states. Unchanged (#136, #150) |
| The link | `button.link-btn.small.ord-files` | `styles.css:861`; colour and size from `admin-orders.css:52`; 44 px on phones `:281` | `admin.js:2820` | underlined, 13.5 px / 400 `--ink-2` (7.96:1), **min-height 44 px** at ≤ 999 px. Hover, pressed: none in the code. Focus: the browser's default today (design-system.md §5 row 15); in the picture draw the standard ring, `outline: 2px solid var(--accent); outline-offset: 2px` (rule 12) |

The link stays an underlined text link (it is an approved part); it does not become a button.
The only place the hint level may appear in this design is a hint under the link or the summary, if the UI
designer adds one: then `var(--ink-3)` = `#646b7a` (5.35:1 on white, 5.06 on `#fff7f4`). None is needed.
**RTL / LTR:** the code is always left to right and isolated; the code comes first on the line and the link
after it, in both languages.

### 1.7 The summary line (two pieces or more)

No new part: one paragraph at the top of the `dd`, above the `ol`.

| Part | Use | Defined | Tokens |
|---|---|---|---|
| «خلص: ٣ من ٨» | `<b>` straight in the `dd` | `admin-orders.css:49`, `:51` | 14.5 px / **700** `--ink` |
| The groups and counts | `span.small` after it | `admin-orders.css:52` | 13.5 px / 400 `--ink-2`, joined with `SEP()` |
| «كمل ٨ من ٨» (every piece finished) | the same `<b>`, alone | | 14.5 px / 700 `--ink`; no colour, no tag |
| Space under it | margin-bottom 8 px | working scale, design-system.md §1.5 | |
| Name for screen readers | `aria-label` (`piece.sum.aria`) on the paragraph | | |

It is **text, not tags and not chips**: #251 took the order's progress tag (`.pill.ord-tag`,
`admin.js:1631-1637`) off the rows in favour of plain lines, and a row of `.na-chip` would read as filters,
which these are not (`ux.md` §6). States: shown / not shown (one piece; shipped, delivered or cancelled).
**RTL / LTR:** counts through `POD.num`; in English the separator is « · », which `ux.md` wants kept away from
digits in Arabic only.

### 1.8 Loading, error with retry, empty, no permission

| State | Existing part | Defined | Real use | Tokens, states, notes |
|---|---|---|---|---|
| **Loading**: the text line «بنجيب الطلب…» | `p.na-loading`, with `role="status"` | `admin-shell.css:110` | `admin-house-jobs.js:627`, `admin-finance.js:1043` | 14.5 px / 400 `--ink-2` (7.96:1 on the white card) |
| **Loading**: the three grey rows | **no shared skeleton exists** (design-system.md §3.8, §5 row 26): see §5, proposal 1 | | | |
| **Loading**: the head | `.na-panel-head` with ✕; the `h2` shows the order number when the opener knows it (`data-number`, e.g. `admin.js:1902`) | `admin-orders.css:11-16` | | ✕ works while loading; `aria-busy="true"` on `.na-panel-body` |
| **Error**: «الطلب ما اتحمّلش. جرّب تاني.» + «جرّب تاني» | `div.na-note.bad` with `role="alert"`, holding the sentence and one plain `button.btn.btn-sm` | `admin-shell.css:164-165`; button `styles.css:60-67`, `:75`; 44 px in the panel `admin-orders.css:91` | the same build: `admin-gifts.js:263` (note + «جرّب تاني», laid out by `admin-gifts.css:81`: flex, wrap, gap 8) | `#9b1c12` on `#fde9e6`, border `#f0b8b1`, radius 10, padding 10 × 12, 14 px; 7.00:1 (computed). Button: plain `.btn` (not `.btn-primary`: the dashboard's retry is plain), 13 px, radius 8, **44 px**; states: hover, pressed, disabled while it tries again, focus ring 2 px accent. Focus moves to the button when the error appears |
| **Error: the order is gone** | the error toast `.toast.error`, panel closes (as today) | `styles.css:108-115` | `admin.js:2152` | unchanged |
| **Empty** (guard line only) | `p.na-note` (the neutral note) in place of the list | `admin-shell.css:164` | `admin-books-payroll.js:64`, `admin-accounts.js:238` | `--ink-2` on `#eceef3`, 6.86:1 (computed), radius 10. Not `.na-empty`: that is a 36 px dashed box for a whole screen's list, too heavy inside a card |
| **No permission: Finance** | exactly the same rows | | | nothing greyed, nothing hidden, no lock icon |
| **No permission: no `orders.view`** | the dashboard's own refusal, unchanged | | | not drawn |
| **Stale / offline** | not part of this picture (`ux.md` §5.4: belongs to the "couldn't load" task) | | | if that task draws it: `.na-note.warn` |

**RTL / LTR:** the note's text starts at the start; the retry button follows the sentence and wraps under it on
a phone (full sentence first, button second, in both languages).

---

## 2. How today's rows are built, and what exactly would change

### Today (`public/js/admin.js:2813-2830`)

```
dl.spec.ord-facts                      card: admin-orders.css:81
  dt  «المنتجات»                        admin-orders.css:50
  dd                                    14.5 px, 600, --ink: admin-orders.css:49, :51
    ol.ord-items                        styles.css:2236 (grid, gap 4, padding-inline-start 18)
      li[.is-gift]                      everything inline, in one run of text:
        bdi  name
        span.muted  colour, size        admin-orders.css:52
        div.qty-sum                     quantities.css:58
        span.pill.<status>              admin.js:761  ← the one tag: «في الانتظار», «بيتعمل»…
        span.ord-sku …                  admin-orders.css:387
        span.pill.gift-tag, gift links  styles.css:2398-2406
        button.link-btn.small.ord-files admin-orders.css:281 (44 px)
```

Because it is one run of inline text, the parts fall where the width lets them: in the study's picture
(`shots-admin/16-order-panel-8-items-360-ar.webp`) the tag sits in the middle of the name line and row 3's code
chip has jumped up beside it. A two-line row is about 71 px today (read from that picture: name line 27, link
line 44).

### What changes

| # | Change | Where | New CSS? |
|---|---|---|---|
| 1 | The `li` becomes **three block lines** in a fixed order: name line / state line / code line (+ the reason line for B3). The parts no longer float. | `admin.js:2820` | none for the blocks themselves |
| 2 | The tag **moves** from the name line to the start of the state line, and `pill(i.status)` is replaced by the state rule of `ux.md` §4 (one function, also used by the three other places of `ux.md` §8 point 6). | `admin.js:761`, `2820` | none: the classes of §3 all exist |
| 3 | The plain state text is added after the tag, on the same line, as a `.small` block. | new markup | none (`admin-orders.css:52` already styles it) |
| 4 | The code chip(s) and the link share the last line: code first, link after. | `admin.js:2819-2820` | none |
| 5 | **Rows told apart by a line**, as the lists of «الإنتاج» are ("one white box, rows divided by a line", `admin-orders.css:150-154`): on `.na-panel-order .ord-items`, `gap: 0`; each `li` gets `padding-block: 8px` and `border-top: 1px solid var(--line)`; none on the first. Three-line rows 4 px apart would run together. | `styles.css:2236` is shared, so the rule is scoped to the panel | **one small rule**, tokens only |
| 6 | 2 px between the lines of one row (`margin-top: 2px` on the state line; the code line needs none, its 44 px link gives the room). | | part of the same rule |
| 7 | The summary paragraph is added at the top of the `dd`. | `admin.js:2824` | margin only |
| 8 | List numbers in Arabic-Indic digits on the Arabic page (today they are «1. 2. 3.» beside «٣٢٥ مل»: see §5, known gaps). | | one line, as `styles.css:358` already does for another list |
| 9 | Loading and error keep the panel open instead of nothing / a toast and a close. | `admin.js:2098-2103`, `2146-2158` | proposal 1 for the grey rows; the rest exists |

**What does not change:** the card, its heading, the `ol` and its numbering in the customer's order, the name,
colour and size, the quantity summary, the code chips, the gift tag, tint and links, the link's look and its
44 px, the payment box above and the «القطعة الجديدة» box below (`admin.js:2835-2845`).

---

## 3. Tag colours for each state group

All are `.pill` + a class that exists today. "Where it is used today" is the same meaning on another screen, so
the same thing looks the same. Ratios: MEASURED where `measurements.md` §4 has the pair; otherwise computed.

| Group | States (`ux.md` §5) | Class | Text on background | Ratio | Defined | Used today for the same meaning |
|---|---|---|---|---|---|---|
| Needs our review | A1 | `.pill.review` | `#6b2fb3` on `#f3e8ff` | **6.63** MEASURED | `review.css:5` | today's row; «المراجعة» |
| Waiting for the customer | A2 | `.pill.awaiting_approval` | `#8a5300` on `#fff1d6` | 5.67 | `review.css:6` | today's row |
| Changes asked for | A3 | `.pill.changes_requested` | `#c62828` (`--bad`) on `#fde7e7` | 4.75 | `review.css:7` | today's row |
| Waiting for payment | A4 | `.pill.pay-pending` | `#4a5160` (`--ink-2`) on `#eef1f6` | **7.03** MEASURED (neutral pill) | `admin.html:57` | the "not paid" tag in this panel's head (`admin.js:2585-2587`) |
| Waiting to be sent | B1, B2, P1, P4 | `.pill.queued` | `#4a5160` on `#eef1f6` | **7.03** MEASURED | `styles.css:248` | today's row for the same stored step |
| Ours to act: came back with a problem | B3 | `.pill.pay-check` | `#8a5300` on `#fff1d6` | 5.67 | `styles.css:2330` | «الإنتاج», same words `house.toRedo` (`admin.js:1643`) |
| Ours to act: back, waiting for our check | D, P3 | `.pill.pay-check` | `#8a5300` on `#fff1d6` | 5.67 | `styles.css:2330` | «الإنتاج» (`admin.js:1645`, `1711`) |
| At a printer or workshop | C1 to C6, P2 | `.pill.house-away` | `#5b21b6` on `#f1ecff` | 7.78 | `styles.css:2373` | «الإنتاج», same words `house.away` (`admin.js:1653`) |
| **Second tag:** late | C6, P2 when late | `.pill.late-pill` | `#b42318` on `#fde2e1` | 5.37 | `styles.css:2437` | «الإنتاج» (`admin.js:1651`, `1662`); the one of #251's two tags that applies here |
| Finished, not shipped | E1, E2, P5 | `.pill.printed` | `#1d4fa8` on `#e4efff` | 6.61 | `styles.css:250` | today's row for the same stored step (`printed`); the order's "ready" stage is the same blue (`admin-shell.css:199`) |
| Shipped, delivered | F1, F2 | `.pill.na-stage.shipped`, `.pill.na-stage.delivered` | `#0b6b37` on `#e3f5ea` | 5.84 | `admin-shell.css:200` | an order's stage in the search results and «اليوم» (`admin-search.js:15`, `admin-today.js:267`) |
| Cancelled | X, C-X | `.pill.na-stage.cancelled` | `#b42318` on `#fde2e1` | 5.37 | `admin-shell.css:201` | the same two places |
| Not recognised | Z | today's `pill(i.status)` | as today | | `styles.css:248-251` | unchanged |

All pass 4.5:1 for 12 px bold text. On a gift row the tags keep their own background, so the ratios hold.

**Why these, where there was a choice**
1. **The colours tell the piece's way through the work:** grey (nothing started: A4, B) → violet (out at a
   printer or workshop) → amber (back with us, ours to act) → blue (finished, waiting to ship) → green (gone).
   Red is kept for the two things that are wrong: late, cancelled.
2. **Finished = blue `.pill.printed`, not green.** The words «رجعت واتفحصت ✓» are drawn green in the job card's
   plan (`body.na .pill.plan-ok`, `admin-orders.css:352`, `admin.js:2227`), but in this list green must mean
   "shipped", and the row's class for the stored step `printed` is already this blue. See question 2.
3. **Shipped = `.pill.na-stage.shipped`, not `.pill.shipped`.** `.pill.shipped` is `--ok` on `#e3f5ea`:
   **3.89:1 MEASURED, a fail** for 12 px text (it would reach 4.59 only when proposal P2 of design-system.md
   §1.10 is built). The `na-stage` green is already in the dashboard and passes.
4. **A problem that came back (B3) is amber, not red**, because «الإنتاج» draws the very same words in amber
   today and #251 keeps red for «متأخر» alone.

**Known gaps seen here (listed only; no change asked in this task)**
- Two violets a few shades apart mean two things: `review` (`#6b2fb3` on `#f3e8ff`) and at a printer or workshop
  (`#5b21b6` on `#f1ecff`). Both exist today in «الإنتاج»; the word tells them apart.
- Amber is written two ways in the panel: `#8a5300` on `#fff1d6` (these tags) and `#6b4a00` on `#fff1c2`
  (`.pill.ord-tag`, `admin-orders.css:166`). design-system.md §5 row 5.
- `.pill.pay-check` is a payment class name used for production states (`admin.js:1643`, `1645`). The look is
  right; the name is the main chat's to tidy.
- **The panel's head draws a cancelled order with `class="pill cancelled"` (`admin.js:2573`), and no stylesheet
  the dashboard loads has `.pill.cancelled`**: the word shows with no background. And `.pill.delivered` in the
  head is white on `#138a4a` (`admin.html:55`, in the page's own `<style>` block), 4.41:1 (the MEASURED `--ok` on white pair, inverted). Both are
  outside the rows; worth one line to the main chat with this design.

---

## 4. Sizes at 360 px

**The room:** 360 − 2 × 12 (panel body) − 2 × 16 (card padding) − 2 (border) = **302 px** inside the card;
minus 18 px for the list numbers = **284 px** for a row's content. Visible body under the head: 780 − 65 =
about **715 px** (the panel covers the bottom bar).

**Text sizes (all existing rules, nothing under 12 px)**

| Text | Size / weight | Colour |
|---|---|---|
| Order number in the head | 20 / 700 | `--ink` |
| Heading «المنتجات» | 13.5 / 400 | `--ink-2` |
| Summary: «خلص: ٣ من ٨» | 14.5 / 700 | `--ink` |
| Summary: the groups | 13.5 / 400 | `--ink-2` |
| Product name, list number | 14.5 / 700 | `--ink` |
| Colour and size | 13.5 / 400 | `--ink-2` |
| Tag | 12 / 700 | per §3 |
| State text, the reason | 13.5 / 400 (the mark «بتتعاد» 700) | `--ink-2`; late part `--bad` |
| Product code | 12.5 / 600 monospace | `#2b3140` on `#eef1f6` |
| «التفاصيل والملفات» | 13.5 / 400, underlined | `--ink-2` |
| Loading line, error note | 14.5 / 400; 14 / 400 | `--ink-2`; `#9b1c12` |

**Row height budget (computed from the declared CSS, Arabic line 1.45; to be measured in the mock-up)**

| Line | Height |
|---|---|
| Name line (one line) | 21 px (a second line of name or a quantity summary adds 21 to 26 each) |
| State line, text fits beside the tag | 24 px (the tag is 23.4 px MEASURED) |
| State line wrapped to two | 44 px (24 + 19.6) |
| Reason, two lines (B3 only) | 40 px |
| Code line | 44 px (the link's min-height) |
| Between the lines; row padding; divider | 2; 8 + 8; 1 |

| Row | Budget |
|---|---|
| Usual (state on one line): A, B1, B2, D, E, F, X | **≤ 110 px** (21 + 2 + 24 + 44 + 17) |
| State wrapped (most C rows: a name, a step, days out and a day do not fit 284 px beside the tag) | **≤ 130 px** |
| Problem (B3) | **≤ 172 px** |
| Today, for comparison | about 71 px |

**Eight pieces (POD-1010 as it stands: 3 rows that wrap, 5 that do not):** 3 × 130 + 5 × 110 = **940 px at
most**, plus the summary (two lines, about 50 px) and the heading (about 28 px): the items card is about
**1 020 px**, 1.4 screens of the panel's body; six to seven pieces show per screen. Today the same list is about
570 px. The added height is the new state line itself (about 26 to 46 px a piece) plus the divider; the
44 px code line cannot shrink (tap target). The picture should show this case whole, not its first screen only.
If the measured usual row is over 110 px or the wrapped one over 130 px, something has been added that is not
in this file.

**Tap targets (≥ 44 px)**

| Control | Size | Rule |
|---|---|---|
| ✕ | 44 × 44 | `admin-orders.css:14` |
| «التفاصيل والملفات» | 44 px high, about 105 px wide | `admin-orders.css:281` |
| Gift links (Management) | 44 px high | `styles.css:2406`, `admin-orders.css:281` |
| «جرّب تاني» | 44 px | `admin-orders.css:91` |
| The reason, when it folds (proposal 2) | 44 px high, the row's width | §5 |
| Tags, state text, summary, code chip | **not controls**: no pointer, no underline, nothing that looks pressable | |

Two links on one row (the code line's link and a gift link) keep at least 8 px between them.

---

## 5. What is genuinely missing

Both are **proposed (2026-12-04-order-panel-pieces)**; neither is in the code. They are written here only: this
task's brief limits me to this file, so the entries still have to be added to
`docs/uiux/reference/design-system.md` (§2.3 and §5 row 26) in the next reference update.

### Proposal 1: grey loading rows, `.na-skel`. Proposed (2026-12-04-order-panel-pieces)

- **Why an existing part will not do:** the dashboard has a loading *text* line (`.na-loading`) and a spinner,
  but no shared grey placeholder; the two shimmers that exist are tied to picture tiles
  (`.rd-ph-wait` `admin-library.css:105`, `.up-wait` `admin-uploads.css:114`: both fill a tile's whole box).
  `ux.md` §5.4 asks for three grey rows so the panel opens at once without jumping when the order arrives.
  design-system.md §5 row 26 already recommends this part; this task is its first use.
- **What:** a plain block, radius 6, height 12 px (text) or 14 px (title), background exactly as
  `.rd-ph-wait`: `linear-gradient(100deg, var(--line) 30%, #f1f3f6 50%, var(--line) 70%)`, 300% wide, moving
  over 1.4 s. No new colour: `--line` and `#f1f3f6` (`styles.css:95`, `admin-orders.css:156`).
- **A loading piece row** = three bars in the shape of a real row: 60% × 14, 45% × 12, 30% × 12, in a box of the
  usual row's height (110 px) with the same divider, so nothing moves when the rows arrive. Three rows, then
  the `.na-loading` line under them.
- **States:** loading only. With `prefers-reduced-motion: reduce` the bars stand still in `#f1f3f6` (rule 14).
  The bars are `aria-hidden="true"`; the text line with `role="status"` is what a screen reader hears.
- **RTL / LTR:** the bars start at the row's start (right in Arabic) through normal flow; the shimmer's
  direction carries no meaning and is not mirrored.
- **Light only.** The bars are decoration, so their low contrast on white (1.25:1 and 1.11:1) is not a text
  fault; the text line carries the message.
- **If the owner or the main chat does not want a new part:** the `.na-loading` line alone, in the open panel,
  already meets the spec's need ("opens at once, says it is getting the order").

### Proposal 2: a long reason that opens in place. Proposed (2026-12-04-order-panel-pieces)

- **Why an existing part will not do:** the only folds are `details.na-fold` (`admin-shell.css:168-170`: a
  whole card with a 44 px bold heading) and `details.pages-files` (`admin-orders.css:46`: a bordered box with a
  heading). Both hide content under a *title*; here the first two lines of the text itself must show and the
  same text must open. A two-line clamp exists (`admin-shell.css:133`) but nothing opens it.
- **What:** the reason is a `<button type="button" aria-expanded="false">` that looks like the text it holds:
  no border, no background, `font: inherit`, 13.5 px / 400 `--ink-2`, `text-align: start`, the row's full width,
  `min-height: 44px`. Closed: two lines, the browser's «…» (`-webkit-line-clamp: 2`). Open
  (`aria-expanded="true"`): the whole text. A second tap closes it.
- **States:** closed, open; focus ring 2 px `--accent`, offset 2 (rule 12); no hover colour. A reason of two
  lines or fewer is **plain text, not a button** (nothing to open), so most problem rows have no control at all.
- **RTL / LTR:** the text keeps `<bdi dir="auto">` inside the button; `text-align: start`; the «…» falls at the
  end of line two in either direction. No arrow or chevron is drawn (nothing to mirror); the «…» is the sign.
- **No new colour, no new size.**
- **Simpler alternative (question 3):** show the reason whole. At 13.5 px in 284 px a 300-character reason is
  about seven lines (about 140 px) on that one row, and it needs no new part.

### Known gaps this design touches (existing parts; not new components)

1. **List numbers are Western digits on the Arabic page** («1.», «2.» beside «٣٢٥ مل» in the study's picture),
   while the job card says «منتج ٣ من ٨». The site already fixes this for another list:
   `html[lang="ar"] .guar-page ol { list-style-type: arabic-indic; }` (`styles.css:358`). The picture should
   show Arabic-Indic numbers in Arabic, and the same one-line rule for `.ord-items` goes to the main chat with
   the design (§2, change 8).
2. `.link-btn` has no focus style of its own (design-system.md §5 row 15). The picture draws the standard ring.
3. The head's `cancelled` and `delivered` tags (end of §3).

---

## 6. Checklist the UI designer's result will be reviewed against

**Parts and tokens**
1. The frame is `.na-panel` with its head, ✕, body and white cards (radius 14, 1 px `--line`, padding 14 × 16);
   the cards are in today's order and the payment box is untouched.
2. Each piece is one `li` of `ol.ord-items` with exactly three lines in this order: name / state / code and
   link; a fourth only for a problem's reason. No picture, icon, button or chevron is added to a row.
3. Rows keep the customer's order and their numbers; Arabic-Indic numbers in Arabic.
4. One state tag per row, plus «متأخر» at most; both are `.pill` with the class and colours of §3, letter for
   letter. The «هدية» tag stays on the name line. No tag is drawn for the step, the days out or the agreed day.
5. No colour code appears that is not in this file or in design-system.md §1.1 and §1.2. No `#7b8394`; if a
   hint level is used it is `var(--ink-3)` = `#646b7a`.
6. Weights are 400 and 700 only (the code chip keeps its own monospace rule).
7. Text sizes are those of §4; nothing under 12 px; nothing is made smaller to fit.
8. The state text is `--ink-2`, the late part `--bad`, the mark «بتتعاد» bold in the same colour; the house's
   name is never cut and sits in `<bdi>`.
9. The summary is one paragraph of text (bold lead, plain counts), above row 1, only from two pieces up; not
   tags, not chips, not links.
10. Rows are divided by a 1 px `--line` rule with 8 px above and below; spacing uses 2, 4, 6, 8 and 12 only.

**Sizes at 360 px (measured in the mock-up, Arabic and English)**
11. Usual row ≤ 110 px, wrapped ≤ 130 px, problem row ≤ 172 px; the eight-piece case is shown whole.
12. ✕, the link, gift links and «جرّب تاني» are ≥ 44 px high, with ≥ 8 px between neighbours.
13. Nothing scrolls sideways at 360 px; a long English house name ("Print Co.") wraps the state line to two
    lines and keeps its dot.

**States**
14. Drawn: one piece (no summary); eight pieces at mixed stages; late (two tags); a problem with a long reason,
    closed and open; a remake out again («بتتعاد»); a work plan (P2 or P3); finished with a shelf; shipped;
    cancelled; a gift row; loading; error with retry; the empty guard line; Finance's view (identical rows).
15. Loading uses `.na-loading` (+ the proposed grey rows, standing still under reduced motion); error is
    `.na-note.bad` with one plain 44 px button and `role="alert"`; empty is a neutral `.na-note`.
16. Focus is visible on every control: 2 px `--accent`, offset 2 px. Tags and text have no hover or pointer.
17. No state is told by colour alone: each tag has its word, the late text says «متأخرة».

**Both directions**
18. Arabic: numbers and tags at the right, text flowing left; English: mirrored by logical properties only (no
    `left` / `right`, no `[dir]` rule).
19. Product codes, the film number and any tracking number stay left to right; names and the typed reason keep
    their own direction (`<bdi>`, `dir="auto"`).
20. Arabic uses «،» between the parts and Arabic-Indic digits; no «·» after a digit in Arabic.

**The owner's rules**
21. Light only; no dark picture.
22. Makers are «المطبعة/الورشة», «المطابع والورش»; never «مورد»; nothing implies we print ourselves; no cash on
    delivery anywhere in the panel's picture.
23. The two proposed parts are labelled "proposed" in the picture's notes, each with its simpler alternative.

---

## Questions for the chief of staff (each with a recommendation)

1. **The separator in English.** `ux.md` §7 note 1 says the parts are joined with ", " in English "(the
   dashboard's own `SEP()`)", but `SEP()` gives « · » in English (`admin.js:11`); only Arabic gets «،».
   **Recommend:** follow the code (« · » in English, «،» in Arabic), as every other dashboard row does, and have
   the UX designer correct that note.
2. **Finished pieces: blue or green?** Blue (`.pill.printed`) keeps today's colour for the same stored step and
   leaves green for "shipped"; green (`.pill.plan-ok`) would match the same words in the job card's plan.
   **Recommend:** blue, as in §3; the owner sees it in the picture and can say otherwise.
3. **The long reason: fold (proposal 2) or show it whole?** **Recommend:** the fold, as the UX spec asks; it is
   one small part, and only a reason over two lines becomes a control. If the main chat wants no new part,
   showing it whole is acceptable (one tall row, rare).
4. **The grey loading rows (proposal 1).** **Recommend:** yes; it is the skeleton design-system.md §5 row 26
   already asks for and other lists can reuse it. The text line alone is the fallback.
5. **The row divider (§2, change 5)** restyles an approved list inside the panel. **Recommend:** draw it; without
   it eight three-line rows 4 px apart read as one block. It costs about 13 px a row (counted in §4).
6. **The head's unstyled «اتلغى» tag and the 4.41:1 «اتسلّم» tag** (end of §3) are faults in what is live, not
   part of this design. **Recommend:** mention them in the `[DESIGN]` hand-over as a small fix, after the
   owner's OK to send, rather than drawing a fix into this picture.
7. **`design-system.md` is not updated by this task** (the brief limits me to this file). **Recommend:** add the
   two proposals and the tag table of §3 to the reference in the next reference-update task.
