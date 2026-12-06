# Design-system check before drawing (#353, task 2026-12-06-workshop-confirm)

Read-only pass, 6 Dec 2026. Every class and token below was grepped in `public/css/` or `public/js/` today.
Light only (decision D1): no `color-scheme: dark`; Arabic weights 400 and 700 only (D2); type never under 12 px.
Colour ratios are WCAG 2.x, computed today. `design-system.md` is stale on one point: its §1.2 still lists the tone
pairs as "proposed", but they are now real tokens in `styles.css:20-37` (`--tone-*`), and `--ink-3` is now `#646b7a`.

## 0. Tokens to use (all in `styles.css` `:root`)

| Use | Token | Ratio of the text on it |
|---|---|---|
| Main text / secondary / hint | `--ink` `#171a21` / `--ink-2` `#4a5160` / `--ink-3` `#646b7a` | 17.4 / 7.96 / 5.35 on white |
| Amber pill, row, note | bg `--tone-warn-bg #fff1c2` (pill) or `--tone-warn-note #fff8e6` (note, card); text `--tone-warn-ink #6b4a00`; border `--tone-warn-line #f1d28a` | 7.15 on pill, 7.61 on note, 8.06 on white |
| Red pill, note | bg `--tone-bad-bg #fde4e1` (pill) or `--tone-bad-note #fde9e6`; text `--tone-bad-ink #9b1c12`; border `--tone-bad-line #f0b8b1` | 6.76 / 7.00 / 8.18 on white |
| Green (saved, done) | `--tone-ok-bg #dcf3e4`, `-note #eaf7ef`, `-ink #0f5c2e`, `-line #a9dcbc` | 6.94 / 7.35 |
| Main action, focus, edge | `--accent #ca3d1a` (white on it 5.01) | |
| Radius / spacing | buttons, inputs, notes 10; shop `.card` 12 (`--radius`); dashboard cards 14; dialogs 16; pills 999. Gaps 6, 8, 10, 12, 16 | |

**Never** as text: `--warn #b26b00` (4.20 on white, issue #347), raw `#b35c00`/`#a35400`/`#8a5a00` ambers, `--ok` on a tint
(3.89), white on `#25d366` (`.btn-whatsapp`, 1.98). `--ink-3` is fine on the amber and red tints (5.05, 4.58).
Borders of tints (1.5 to 1.7 against white) are decoration only: the word and the glyph carry the meaning.

## 1. Per frame

**w01 / w01e: the workshop's page, one job.**
- Shell (see §2). Job in one `.card` (`styles.css:146`, padding 16, gap 16, as `.proof-card` `proof.css:~150`).
  Spec lines as the `.proof-spec` dl (`proof.css:6`): `dt` 12 px `--ink-3` 700, `dd` 14 px 700; product name 18 px 700.
  The agreed day gets its own line at 16 px 700 `--ink` (the page's one emphasised value; not red, not amber).
- State line: `.na-tag` (`admin-shell.css:165`) with a word and ✓ where done. Tones as the board's `TONE`
  (`admin-house-jobs.js:163`): received and working grey, ready blue, plus today's amber/red only on the dashboard.
- Saved line: `.na-note.ok` (`admin-shell.css:168`); error line: `.na-note.bad`. (`.pf-box` `proof.css:23-27` is the same
  idea in older raw colours; use the `.na-note` values, they are the tokens.)
- Buttons, step line, files: §2. New: the step line and the page's own small stylesheet.

**w02 / w02e: after «استلمت».** Same parts. Undo = `.link-btn` (`styles.css:911`) with `min-height:44px` (as
`.bk-again .link-btn` `styles.css:838`) and the minutes left in `--ink-2` 13 px. Ready-day field: `label` (`styles.css:~96`) +
`input[type=date]`, 16 px text, 44+ high. Draw the field and one caption "not after {day}"; the OS date sheet is not drawn.

**w03 / w03e: several jobs.** One `.card` per job. Collapsed = one 48 px row: product, quantity, state `.na-tag`, chevron
(the `.na-allgood` pattern: `aria-expanded`, chevron turns, `admin-shell.css:78-88`). Moved or cancelled job: same row with
`--ink-3` text, `--bg` fill and one `.na-note`, no buttons. «استلمنا كله» top button: see conflict C2.

**w04 / w04e: a sample.** Block: `.na-note.warn` (7.61). Off buttons: plain `.btn` with `aria-disabled`, opacity not
below .55 (as `#hj-panel .hj-acts .btn[disabled]`, `admin-house-jobs.css:~160`) and the reason line under them in the `.hj-why`
look (`#fff8e1` / `#6b4a00`, 7.59): the reason is real text, never a tooltip. «ضيفوا صورة»: `.btn.btn-primary` with the
camera glyph, built like `.hj-add` (`admin-house-jobs.css`, a `<label>` around a hidden file input). After sending: `.na-note` neutral,
file name, and an optional local thumbnail 96 px (`.ph-add` size, `admin-books.css:50`; made from the phone's own file, costs no data).

**w05 / w05e: «مش هنلحق» sheet.** `dialog.ask-form` (`styles.css:2328-2335`, same as `#hj-ask`, `admin-house-jobs.js:862`),
centred, scrolls inside. Six reasons as `.chip-radio` rows (`styles.css`, 44 px on phones as `admin-orders.css:378`), one text line
(`maxlength` 200, 16 px), the day field, `.na-note` for "this doesn't change the agreed day", buttons in `.ask-form-btns`:
«بلّغوا إبداع» `.btn-primary`, cancel `.btn`. Nothing red: the page must not blame.

**w06 / w06e: closed pages (five mini phones in one frame).** `.empty` centred block (`styles.css:280`) or `.proof-done`
(`proof.css:120`), one line, a glyph, no buttons. Wrong link: add the shop's WhatsApp as `.btn` + `wa.me` href (the CSS adds
the WhatsApp glyph by itself, `styles.css:672-673`). No connection: `.na-note.bad` above the button that went back to unpressed.

**w07: send panel preview.** *Nothing like it exists today* (the send panel, `admin.js:1297-1325`, shows no text). Build it
from `.na-note` neutral (`#eceef3`, text `--ink-2` 6.86) with `white-space: pre-line`, `dir="auto"`, 14.5 px; the link line in
`<bdi dir="ltr">`, underlined; a `h3` 15 px 700 `--ink-2` label (`.na-panel .na-card h3`, `admin-orders.css:25`). E-mail top: the
site's own e-mail shell (`notify.js:656-664`: bg `#f4f5f7`, white card radius 14 padding 20, button `#ca3d1a` 11 × 18 radius 10).

**w08 / computer twin: job card panel (J5).** Everything exists: `.na-panel` (`admin-orders.css:9`), `.hj-card`, `.hj-top.late`,
`.hj-spec` (their day = one more `dt/dd`), `.hj-bar`, the story `.hj-tl` (`li.done / .now / .todo`, `<small>` meta,
`admin-house-jobs.css:~118-128`). Red line: `.na-note.bad`. «علّمها بدالهم»: plain `.btn.hj-tell` (`#hj-panel .hj-tell`, full width,
44 px) then a confirm in `dialog.ask-form` (as `#hj-ask`). "Opened" line: a plain `li` (default grey dot), text `--ink-3`.
New: the by-marker, §4.

**w09 / computer twin: «اليوم», Operations.** Counts = `.na-need`: amber `.na-need.warn` (`admin-shell.css:74`, number `#8a5a00`
on `--tone-warn-note` 5.59), red `.na-need.urgent` (`:73`), hidden at zero (`hideZero: true`, `admin-today.js:47`). Lists:
`.na-card` + `.na-h2` + `.na-list/.na-row` (`admin-shell.css:159-164`; row = maker 15.5 bold, order and product 13.5 `--ink-2`,
tag, buttons at the end). Amber tag `.na-tag.amber` with clock glyph and the word; a grouped message = one row with `.na-tag.grey`
«٢ شغلانة». Reminder and follow-up buttons: `a.btn.hj-wa` (`admin-house-jobs.css:~58`, green tint, 6.06; the `wa.me` glyph is
automatic); e-mail-only maker: plain `.btn`. «شوف الباقي»: `.link-btn` 44 px. Empty no-news: `.na-allgood` without the chevron
(dashed, `✓`). On phones `.na-row .na-acts .btn` is already 44 px (`admin-shell.css:~192`).

**w10: Management.** Alert card = `.na-card` + `border-color: var(--tone-bad-line)` + `border-inline-start: 4px solid var(--bad)`
(precedent: `.shop-note`, `proof.css:~158`, a 4 px start edge) + `.na-tag.red` with "!" and «محتاجاك». Title `.na-h2`, facts as `.hj-spec`.
J1 below as a normal red-pill row. Empty no-news inset: `.na-allgood`.

**w11: reminder sheet.** `dialog.ask-form` (`#hj-ask` pattern) holding the w07 preview component and two buttons: `a.btn.hj-wa`
(WhatsApp) and `.btn` (e-mail), the "opened at …" line in `--ink-3` 13 px. One primary only: the way that matches the maker's
channel; the other is plain.

**w12: suggestions.** The send panel's maker comparison cards already do this: `.sc-list` / `.sc` / `.sc-h` / `.sc-g` / `.sc-t`
(`admin-orders.css:478-490`, built `admin.js:1250-1266`): name, price, jobs out, on-time %. They are scoped to `.send-panel`; the
build must lift that scope. Do not copy `.sc-g i` (`#9aa0ab`, 11.5 px: fails). Under each: «ابعتها هناك» `.btn` 44 px
(`.btn-primary` only on the first suggestion), then «سيبها عند…» `.link-btn`, «كلّمهم» `a.btn.hj-wa`. Empty = `.na-note`.

**w13 / computer twin: «الإنتاج» rows.** Rows are `.queue-row` with `.pill` tags (`styles.css:288`); the board uses `.na-tag`. Use
`.na-tag.amber` / `.na-tag.red` in the rows too (§3). Red row: today's late look (`.hj-row.is-late`, `#fff7f7`,
`admin-house-jobs.css:~45`; in the queue the red border `#c92a2a`, `admin-orders.css:149`); amber row: `--tone-warn-note` fill. The
two new chips are `.na-chip` (`admin-shell.css:156`, 44 px on phones, `.on` = ink fill).

**w14: e-mail to Management.** The e-mail shell of `notify.js:656-664` / `794-798` (Tahoma, `#f4f5f7`, white card radius 14, facts table
`#f8f9fb`, primary button `#ca3d1a`, secondary white with `#d5d8de` border). Inline styles only (e-mail): the red cause is a bold
line in `#9b1c12`, never red fill alone.

## 2. The workshop's public page

- **Shell to reuse (the look of `proof.html`):** `html lang/dir` script, `.site-header` (60 px) with only the brand logo and
  `.btn.btn-sm.lang-toggle` (min-height 44); no shop nav, cart or search, no footer links. `main.container` (padding 16-20, max 900
  but phone first), `.card`, body Cairo 16 px on `--bg #f6f7f9`, `<meta name="robots" content="noindex">` and `referrer no-referrer`
  as `proof.html:6-7`. Language switch keeps the state.
- **Three buttons:** `.btn.btn-lg.btn-block` (`styles.css:107-108`, measured 48 to 51 px) with `min-height: 52px`, gap 10, full width,
  stacked in the order received / working / ready; label 16 px 700.
  **Primary (the accent `.btn-primary`) per state:** waiting = «استلمت»; received = «شغالين»; working = «جاهزة للاستلام»; ready or
  closed = none; sample waiting = «ضيفوا صورة». The others are plain `.btn`. A finished step stays full size: `--tone-ok-bg`
  fill, `--tone-ok-ink` text, `--tone-ok-line` border, "✓" and the word, `aria-pressed="true"` (not `:disabled`, which drops to .5 opacity).
  «مش هنلحق»: `.link-btn` text, 44 px high, centred under the buttons, `--ink-2`, underlined, not red.
- **Step line (new composition, no new token):** three items in a row (mirrors in left to right): a 28 px circle and the word under
  it at 13 px. Done = ✓ on `--tone-ok-bg` with `--tone-ok-ink`; current = number on `--ink` fill, white text (the `.na-chip.on` idea);
  next = number on white with `--line` border. State is the glyph and the word, not colour alone. Joiners are 2 px `--line`.
- **Files list:** one `.btn` row each (44 px, full width, `text-align:start`): file name in `<bdi dir="ltr">` (as `.na-sku`, `admin-shell.css:253`),
  format and size at 12.5 px `--ink-3`. Links, no thumbnails, nothing loads before a tap.
- **Date picker:** only the native `input[type=date]` exists (`admin.js:1308`, `1507` use `min=` today; `#hj-ask` makes it 44 px,
  `admin-house-jobs.css`). There is no own picker. Use `min` = today and `max` = the agreed day; the server still refuses a later day and
  the page shows `wk.date.late` as `.na-note.bad`.
- **Sample photo:** a `<label>` styled as a button around `<input type="file" accept="image/*" capture="environment" hidden>` (precedents
  `admin-bill-reader.js:690`, `admin-books-boxes.js:210`); shrink with canvas to JPEG, quality about 0.82 (precedent `admin-books.js:768`).
- **Weight on slow data, what exists:** every public page today (proof, invoice, 404, statement) loads `fonts.css` (39 KB of rules, 82
  faces; the browser fetches only the used files: Cairo Arabic 13.3 + 14.0 KB and Cairo Latin 15.0 + 15.3 KB for the two weights),
  `styles.css` 207 KB, `common.js` 85 KB and `i18n.js` 301 KB, raw. So copying the proof page's shell costs roughly 700 KB; the spec's "a few KB"
  needs the page's own small stylesheet that repeats the values above (tokens, `.btn`, `.card`, `.na-tag`, `.na-note`, `.ask-form`) and its own
  two-language words. Fonts: Cairo 400 and 700 only, `font-display: swap` as today; English in the system stack; no other font.
- **Accessibility:** every target 44 px or more (buttons 52); text 14 px or more except 12.5 `--ink-3` captions; focus ring 2 px `--accent`
  (`styles.css:~119`); `aria-live="polite"` on the saved and error lines; order numbers, files and phone in `dir="ltr"` isolates; days through
  `POD.day`, digits through `POD.num`; undo arrows mirror, ✓ and clock do not. Both directions are drawn in w01 and the twins.

## 3. Amber and red, the same everywhere

| Place | Amber | Red |
|---|---|---|
| Pill (job card head, board row, «الإنتاج» row) | `.na-tag.amber` + clock glyph + «مستنيين تأكيد» | `.na-tag.red` + "!" glyph + the reason |
| Row | `--tone-warn-note` fill, border `--tone-warn-line` | existing `is-late` look (`#fff7f7`) |
| Card / note | `.na-note.warn`, `.na-need.warn` | `.na-note.bad`; alert card §1 w10 |
| «اليوم» counts | `.na-need.warn` | `.na-need.urgent` (same as `houseLate`, `admin-today.js:45`) |
Text only ever `--tone-warn-ink` or `--tone-bad-ink`. Known gaps, not to be copied: today's red is drawn five ways (`#c92a2a` on `.hj-red`, `.hj-custday`,
tiles; `#b42318` on `.pill.late-pill` `styles.css:2495`; `#8f2a10` on `.hj-failed`; accent tint on `.na-need.urgent`; `#c62828` on `.jl-late`). All pass 4.5 : 1
(4.5 to 8.2) but are different reds side by side. Proposal for the build, not for the drawing: new states use `--tone-bad-*` and today's `late-pill` moves to it later.

## 4. "By the workshop" and "by the team" on the timeline

Under each step's time in the story (`.hj-tl li small`, `hj.log.meta`) add a `.na-tag.grey` (`admin-house-jobs.css:~57`, `#4a5160` on `#eef0f4` 6.98):
workshop = building glyph + «من الورشة» (or «من المطبعة» by the maker's kind); team = small ebda3 mark (`favicon.svg` at 16 px) + «من الفريق»;
after a call = the team tag plus a phone glyph and «بعد مكالمة». Word + glyph + position, same neutral tone for all three, so the answer survives greyscale.
The dot colour keeps its meaning (done green, now amber); it is not used for "who". Glyphs: inline SVG, stroke 2, 14 px (as `.na-link svg`).

## 5. Proposed new (minimum; nothing is written into design-system.md)

1. **Lean workshop stylesheet** (page-only, about 6 KB): copies existing values; no new look. Why: the shop shell is about 700 KB.
2. **Step line** (§2): three circles; no existing three-step component (`.hj-bar` is a 6 px dashboard bar, colour only).
3. **By-marker** (§4): a `.na-tag.grey` plus two glyphs.
4. **Message preview block** (w07, w11): `.na-note` with `pre-line`; no preview exists in the send panel.
5. **Alert card edge** (w10): `.na-card` plus a 4 px start edge in `--bad`; no card with content exists in «اليوم» (only count tiles).
6. **Lift `.sc` out of `.send-panel`** for w12. No new tokens in any item.

## 6. Conflicts with the spec, for the UX designer

- **C1.** Today `sent` («مستني تأكيدهم») is already an amber tag on the board (`TONE.sent = 'amber'`, `admin-house-jobs.js:163`). New amber means
  "deadline passed". Both amber = no difference. Proposed: a job sent and still inside its deadline becomes grey; amber only after. This changes today's board; say so to Management.
- **C2.** w03: «استلمنا كله» and the open card's own main button are two primaries. Proposed: top button is the one primary while any job waits; the card's buttons are plain until none waits.
- **C3.** "Page weighs a few KB" cannot hold with the existing shell (§2); needs item 1 above, a build decision.
- **C4.** Spec 4.2 / w07: the send panel shows no message today, so the "preview" is new, not a change.
- **C5.** «اليوم» has no pills or lists of jobs today (counts only); w09's "red as a pill" is a row inside a new list card.
- **C6.** Wording: 3.3 says «ضيف صورة أول قطعة» (singular) but `wk.sample.btn` and the other page keys speak to the workshop in the plural («ضيفوا», «احفظوا»). Use the plural.
- **C7.** "Not colour alone" for the page's «مش هنلحق» (not red) is met; for the old `.btn-whatsapp` it is not (1.98 : 1): use `.hj-wa`.

**Not checked:** Context7 (proxy 403: native `date` `min`/`max` behaviour in the phone pickers is from memory, so the server rule stays);
nothing was opened in Playwright, so the 44 px sizes of `.na-tag`, `.hj-wa` and `.link-btn` on the page are declared, not measured; the
site's CSP and gzip for static files; `.chip-radio` base rules in `styles.css` (only the dashboard override was read); contrast of
`.sc-g small` `#6b7280`; whether `favicon.svg` reads at 16 px; dark-mode phone behaviour of native date and file controls (set `color-scheme: light`).
