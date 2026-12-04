# ebda3.me design system (owned by the `uiux-design-system` specialist)

**Status: the inventory of what the code uses today (4 Dec 2026, task `2026-12-04-design-system-inventory`).**
Every entry was read in the code and carries its file and line. Nothing here is a wish: proposals are marked
"proposed". Line numbers are those of 4 Dec 2026; when a file has moved, search for the selector.

**Updated 4 Dec 2026 (task `2026-12-04-reference-update`):** the owner's decisions of 4 Dec (below), the sizes and
contrast ratios the site study measured, and the proposals of §1.10. A value marked **MEASURED** comes from
`docs/uiux/work/2026-12-04-site-study/measurements.md` (Playwright, Chromium, phone 360 × 780, Arabic and English);
every other value is the declared one, read in the CSS. Contrast ratios are by the WCAG 2.x formula.

How it was checked: all 45 stylesheets in `public/css/`, `public/fonts/fonts.css`, the 22 pages in `public/*.html`
and the parts drawn by `public/js/` were read and counted with `grep`. The site could not be started in this session
(no `node_modules`), so sizes are the declared values unless marked MEASURED (added later the same day from the
site study's measurements).

**Read this first (five facts that change how you design):**
1. **One real token set, 15 tokens** (`styles.css:1-16`). Everything else is a raw value: 521 different colour codes
   in the CSS. Use the tokens and the semantic pairs in §1.2; do not add a new colour code.
2. **There is no dark mode.** No stylesheet has `prefers-color-scheme`; the only hook is an unused
   `:root[data-theme="dark"]` for two dialogs (`admin-photo-product.css:14`, `:102`), and nothing sets it. **Decided:
   light only for now** (Decisions, below): design in light only and list no dark values.
3. **Two parallel families of dashboard parts:** the shell's `na-*` (`admin-shell.css`) and the warehouse's own
   `.whm …` (`admin-warehouse.css`), which redraw the same card, chip, tag, row and note. New dashboard work uses
   `na-*`; inside «المخزن» use the `.whm` parts so the screen stays one look.
4. **Arabic has two font weights only.** Cairo is loaded at 400 and 700 (`fonts/fonts.css:74-106`), while the CSS asks
   for 500, 600, 700, 800 and 900. In Arabic, 600 to 900 all draw as 700 and 500 draws as 400; in English (the
   system font) every weight is real. **Decided: design Arabic with 400 and 700 only** (Decisions, below).
5. **Breakpoints are not one pair.** The shop's editor: phone ≤ 820 px, desk ≥ 1200 px. The dashboard: phone ≤ 999 px,
   computer ≥ 1000 px. Details in §1.6.

---

## Decisions (Management, 4 Dec 2026)

Source: `docs/uiux/work/2026-12-04-owner-questions/owner-decisions.md` (questions 3, 6 and 9, each answered "Yes").

**D1. Light only for now: no dark mode, in the shop and in the dashboard.**
- Design and review in light only. No dark values, no `prefers-color-scheme` rule, no dark pictures in a design.
- A page must still be readable on a phone set to dark: it stays light. MEASURED: with the browser set to dark,
  `body` keeps `#f6f7f9` with `#171a21` text. A design must not use `color-scheme: dark`, system colours
  (`Canvas`, `CanvasText`) or a transparent surface that would let a phone's dark setting change part of a page.
- The unused dark sets in `admin-photo-product.css:14`, `:102` stay as they are; do not copy them.

**D2. Arabic text is designed with two weights only: regular 400 and bold 700.** Cairo ships only those two
(`fonts/fonts.css:74-106`). In a design (HTML mock-up or spec), write 400 or 700 and nothing else:

| Instead of | Use | Why |
|---|---|---|
| 500 | **400** | in Arabic 500 already draws as 400; if the text needs to stand out, raise the size one step or use `--ink` instead of `--ink-2` |
| 600 | **700** | in Arabic 600 already draws as 700 (buttons, chips and labels are 600 in the CSS and look bold today) |
| 800, 900 | **700** | they already draw as 700; for a level above bold use size (§1.3: 15.5 → 18 → 22 → 26) or colour (`--ink`, `--accent` for one number), never a heavier weight |
| three levels by weight (600 / 700 / 800) | two weights × size × colour | bold 700 `--ink` title, regular 400 `--ink-2` text, regular 400 `--ink-3` hint at one size step smaller |

English uses the system font, where every weight is real: a design that writes 600 would look different in the two
languages, so the same two weights apply to English. The 296 declarations of 500, 600, 800 and 900 already in the
CSS (§1.3) are not a fault to report: they stay until those files are next touched.

**D3. A darker grey for small hint text is approved.** The value is in §1.10 (proposed, not yet in the code).
Sending it to the main chat still needs his OK.

---

## 1. Tokens

### 1.1 The core tokens (shop and dashboard; `public/css/styles.css` `:root`)

| Token | Value | Line | What it is for | Uses (`var()` count) |
|---|---|---|---|---|
| `--ink` | `#171a21` | 2 | main text; the dark "chosen" fill (`.chip.active`, `.na-chip.on`, `.btn-dark`) | 290 |
| `--ink-2` | `#4a5160` | 3 | secondary text, labels | 322 |
| `--ink-3` | `#7b8394` | 4 | hints, muted text, placeholder icons. MEASURED: 3.81:1 on white, 3.55 on `--bg`, 3.46 on the dashboard page `#f3f4f7`: under the 4.5:1 needed for text. A darker value is approved by the owner and proposed in §1.10 | 127 (+12 in the pages' own `<style>` blocks) |
| `--line` | `#e3e6ec` | 5 | every border and divider | 389 |
| `--bg` | `#f6f7f9` | 6 | the shop's page background; hover fill; segmented-control track | 37 |
| `--card` | `#ffffff` | 7 | card surface (most code writes `#fff` instead: 413 times) | 13 |
| `--accent` | `#ca3d1a` | 9 | the one main action, links, focus ring, the chosen bottom-bar item | 189 |
| `--accent-ink` | `#ffffff` | 10 | text on the accent | 1 |
| `--accent-soft` | `#fff0eb` | 11 | accent tint: hover of pickers, the open row, `.notice`, urgent card | 50 |
| `--ok` | `#138a4a` | 12 | success text and fills. MEASURED: 4.41:1 on white, 3.89 on the pill tint `#e3f5ea`: just under 4.5:1 (proposal in §1.10) | 36 |
| `--warn` | `#b26b00` | 13 | warning text (rarely used: most warnings use raw ambers, §1.2). MEASURED: 4.20:1 on white: under 4.5:1 (proposal in §1.10) | 8 (+1 in `invoice.html:54`) |
| `--bad` | `#c62828` | 14 | error text, the error toast | 62 |
| `--radius` | `12px` | 15 | `.card` only (10 uses). Buttons and inputs are 10 px, dashboard cards 14 px (§1.4) | 10 |
| `--shadow` | `0 1px 2px rgba(16,24,40,.06), 0 4px 16px rgba(16,24,40,.06)` | 16 | resting cards, toast, small pop-overs | 12 |
| font | system stack; Arabic: Cairo | 17, 20 | see §1.3 | |

Hover and pressed shades are raw: primary hover `#b23314` (`styles.css:69`), dark hover `#2a2f3a` (`:71`), default
button hover `#fafbfc` with border `#c9ced8` (`:66`), focus outline of fields `#ffc6b8` (`:91`), disabled field
`#f1f3f6` (`:95`).

### 1.2 Semantic colour pairs in use (raw values; "known gaps", each a token candidate)

The same five meanings are drawn with the same pairs across the dashboard, but as raw codes. Use these exact pairs.

| Meaning | Background | Text | Border | Defined at | Proposed token (not in code) |
|---|---|---|---|---|---|
| neutral | `#eef1f6` | `#2b3140` | | `.na-tag` `admin-shell.css:162` | `--tone-neutral-bg/-ink` |
| amber (waiting, warning) | `#fff1c2` tag, `#fff8e6` note | `#6b4a00` | `#f1d28a` | `.na-tag.amber` `:163`, `.na-note.warn` `:165` | `--tone-warn-*` |
| green (done, ok) | `#dcf3e4` tag, `#eaf7ef` note | `#0f5c2e` | `#a9dcbc` | `:163`, `:165` | `--tone-ok-*` |
| red (problem) | `#fde4e1` tag, `#fde9e6` note | `#9b1c12` | `#f0b8b1` | `:163`, `:165` | `--tone-bad-*` |
| blue (information, ready) | `#e7ecff` | `#1f3a8a` | | `:163` | `--tone-info-*` |
| violet (review) | `#f3e8ff` | `#6b2fb3` | | `.pill.review` `review.css:5` | `--tone-review-*` |
| dashboard page background | `#f3f4f7` | | | `body.na` `admin-shell.css:8` | `--bg-admin` |
| side panel and sheet background | `#f6f7f9` (= `--bg`, written raw) | | | `.na-panel` `admin-orders.css:9` | use `var(--bg)` |
| scrim behind panels and dialogs | `rgba(16,24,40,.38)` | | | `.na-scrim` `admin-shell.css:113`; `::backdrop` `admin-orders.css:210` | `--scrim` |
| WhatsApp | `#25d366`, hover `#1ebe5b` | `#fff` | | `.btn-whatsapp` `styles.css:626` | `--whatsapp` |
| money-back guarantee green | `#eef8f1` | `#0f6b3a` | `#bfe3cd` | `.guar-badge` `styles.css:352` | fold into `--tone-ok-*` |
| footer and floating dark bar | `#16181d` | `#fff` | | `.site-footer` `styles.css:50`, `.float-bar` `:546` | use `var(--ink)` |

**Screen-local variable sets** (each repeats core values under new names; listed so nobody adds a sixth):

| Scope | Variables | File:line |
|---|---|---|
| `.whm` (all of «المخزن») | `--ink`, `--ink2`, `--line`, `--soft` `#f6f7f9`, `--red` `#b42318`, `--amber` `#8a5a00`, `--green` `#0f5c2e`, `--blue` `#2a44b8`, `--brand` `#ca3d1a` | `admin-warehouse.css:5` |
| `#tab-stats`, `#tab-marketing` | `--st-line` `#e3e6ec`, `--st-soft` `#7b8394`, `--st-red` `#c92a2a`, `--st-amber` `#b35c00`, `--st-green` `#2b8a3e` | `admin-stats.css:2`, `admin-marketing.css:6` |
| `#tab-library`, `.rd-viewer` | `--rd-live` `#138a4a`, `--rd-live-bg` `#e3f5ea`, `--rd-warn` `#8a5300`, `--rd-warn-bg` `#fff1d6`, `--rd-danger` `#b3261e` | `admin-library.css:10-12` |
| products manager | `--pm-live`, `--pm-live-bg`, `--pm-warn`, `--pm-warn-bg`, `--pm-bad-bg` `#fdecec` (same values as `--rd-*`) | `admin-products.css:8` |
| `#lib-up` (upload designs) | `--up-ok` `#138a4a`, `--up-ok-bg` `#e7f6ee`, `--up-ok-line`, `--up-warn` `#8a5300`, `--up-warn-bg` `#fff4e0`, `--up-warn-line`, `--up-check` | `admin-uploads.css:3-5` |
| `.dw-dlg`, `.pp-dlg` (product photos, cup measurements) | `--dw-*`, `--pp-*` drawing colours, each with a dark set that nothing switches on | `admin-photo-product.css:4-16`, `:96-105` |

**Layout variables set by JavaScript** (sizes measured on the page, not design tokens): `--na-side` 236 px
(`admin-shell.css:8`), `--na-bottom-h` (the bottom bar's real height, `admin.js:528`), `--app-h` (the editor's visible
height, `styles.css:413`), `--ph-bar-h` (`photos.css`), `--pm-under`, `--acc-under`, `--rd-nav`, `--mk-wa-lift`,
`--vw-maxh` (`view.css:31`), `--zoom-w/-h/-cols`, `--parts`, `--n`.

### 1.3 Typography

**Families**
- English (left to right): the system stack `ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica
  Neue", Arial, sans-serif` (`styles.css:17`).
- Arabic (right to left): `"Cairo"`, then the system stack (`styles.css:20`), body line-height 1.45 (`:21`). Cairo is
  self-hosted, weights **400 and 700 only**, Arabic and Latin subsets, `font-display: swap` (`fonts/fonts.css:74-106`).
- The language button shows the other language's name in Cairo on the English page (`styles.css:42`).
- Codes (SKU, ids, tracking numbers): `ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`, always
  `direction: ltr; unicode-bidi: isolate` (`.na-sku` `admin-shell.css:253`; `.pm-id` `admin-products.css:23`).
- The other 40 families in `fonts/fonts.css` (Tajawal, Amiri, Reem Kufi, Lemonada, Pacifico…) are **the customer's
  design fonts in the editor**, shown in `details.font-picker` (`styles.css:325`). They are not interface fonts.

**Sizes in use** (count of `font-size` declarations in all CSS; there is no scale variable)

| Step | px | Count | Used for (example) |
|---|---|---|---|
| micro | 11, 11.5 | 68 | badge counts, tool labels (`.tool` `styles.css:153`) |
| caption | 12, 12.5 | 227 | pills (`.pill` `:247`), table headings, `.na-group` (`admin-shell.css:24`) |
| small | 13, 13.5 | 371 | `label` (`styles.css:85`), `.btn-sm` (`:75`), `.na-tag`, hints, `small` in rows |
| body | 14, 14.5 | 335 | `.btn`, inputs (`:63`, `:87`), `.na-row`, `.na-link` (14.5) |
| body large | 15, 15.5 | 149 | dashboard inputs (`.na-form` `admin-shell.css:172`), row titles `.na-row b` (15.5) |
| input on phones | 16 | 59 | `.btn-lg` (`styles.css:73`); fields that must not make an iPhone zoom (`:712`, `:1654`, `help.css:134`) |
| heading 3 | 17, 18 | 102 | dialog titles (`.ask-form h3` 17; `body.na dialog.ask-form h3` 18), `.na-h2` 18 |
| heading 2 | 20, 22 | 44 | `.na-panel-head h2` 20; `.price-line .amount` 22; `.na-num b` 22 |
| heading 1 | 24, 26, 28 | 28 | dashboard page title 26 (`admin-shell.css:12`); `.na-hello h1` 28, 24 on phones |
| display | 34 and `clamp()` | 7 | `.na-need .n` 34; `.hero h1` `clamp(34px, 5vw, 56px)` (`styles.css:119`) |

Half-pixel sizes (12.5, 13.5, 14.5, 15.5, 11.5, 10.5) make up 418 declarations: see §5.

**Weights declared:** 700 (334), 600 (198), 800 (85), 400 (68), 500 (10), 900 (3). In Arabic only 400 and 700 exist,
and a design uses only those two (Decisions, D2).

**Line height:** headings 1.15 (`styles.css:28`); Arabic body 1.45; running text 1.5 to 1.7 (1.6 most common, 114
uses). Arabic paragraphs in notes and dialogs use 1.6 to 1.7.

**MEASURED at 360 px** (`measurements.md` §3): `body` 16 px, Arabic line 23.2 px (1.45); running text 14 and 16 px in
the shop, 14 to 14.5 px in the dashboard; shop `h1` 32 px / 700. Smallest text in the shop: 10 px (`.fx-chip small`),
10.5 px (`.tool span`), 11 px; in the dashboard: 10.5 px (`.qty-sku`), 11 px. Up to 13 different sizes sit on one
phone screen («اليوم»). A new design does not go under 12 px.

**Letter-spacing and capitals:** 13 rules use `text-transform: uppercase` with `letter-spacing` for small English
labels (`.flyout h4` `styles.css:176`, `table.orders th` `:273`, `.stat span` `:258`). Capitals do not exist in Arabic;
never rely on them for hierarchy. The dashboard turns them off case by case (`text-transform: none`, e.g.
`admin-orders.css:13`).

### 1.4 Radius (no scale variable; counts of `border-radius`)

| px | Count | Used for |
|---|---|---|
| 6 | 39 | small thumbnails, `.na-sku` |
| 8 | 101 | `.btn-sm`, `.chip`, row pictures, inner segments |
| **10** | 214 | **buttons, inputs, notes, menu items** (`.btn` `styles.css:64`, inputs `:88`, `.na-note`) |
| **12** | 120 + 10 as `var(--radius)` | `.card`, search boxes, pop-overs, `.btn-lg` |
| **14** | 68 | **dashboard cards and lists** (`.na-card`, `.na-list`, `.na-need` `admin-shell.css:68-92`); shop `.ask-form` |
| 16 | 15 | dialogs (`body.na dialog.ask-form` `admin-orders.css:209`, `.fin-dlg`, `.share-dialog .box`) |
| 18 | 13 | bottom sheets, top corners only (`.na-sheet` `admin-shell.css:124`, `.flyout` `styles.css:471`); `.pv-box` |
| 28 | 1 | the home hero (`.hm-hero` `styles.css:1353`) |
| 999 | 97 | chips, tags, pills, round icon buttons |
| 50% | 65 | swatches, avatars, dots |

### 1.5 Spacing (no scale variable; what the code uses)

- Gaps (counts of `gap: Npx`): 8 (349), 6 (260), 10 (213), 4 (135), 12 (129), 2 (67), 14 (43), 16 (21), 20 (8).
  Working scale: **2, 4, 6, 8, 10, 12, 14, 16, 20, 24, 28**.
- Shop container: max-width 1200 px, side padding 20 px, 16 px at ≤ 640 px (`styles.css:47`, `:298`).
- Dashboard container: max-width 1240 px (`admin-shell.css:10`); side menu 236 px.
- Card padding: `.na-card` 16; `.na-row` 12 × 16 (12 on phones); `.na-need` 14 × 16; dialogs 20; panel body 14 × 16.
  MEASURED at 360 px: `.na-card` 16; `.na-row` 12 × 12 (10 × 12 in the activity log); `.na-need` 12.
- Field rhythm: `.field` margin-bottom 14 (`styles.css:98`); `.na-form` gap 12 (`admin-shell.css:171`).
- **Touch height:** `min-height: 44px` or 48 px is declared 366 times; 34 to 40 px 99 times (mostly computer-only
  rows). A plain `.btn` has no min-height (padding 9 × 14 at 14 px), so every phone context adds `min-height: 44px`
  itself (§4, rule 4).
- **MEASURED heights at 360 px** (Arabic / English; `measurements.md` §1):

  | Control | Shop | Dashboard |
  |---|---|---|
  | `.btn`, `.btn-primary` | **40.3 / 37 px** (under 44) | 44 / 44 (48 where the label wraps) |
  | `.btn-lg` | 51.2 / 48 | |
  | `.btn-sm` | **32.8 / 30 px**; header language button 57.5 × 28.1 / 55.6 × 33 | 44 / 44 |
  | `.btn-icon` (editor undo and redo) | 48 × 44 (40 × 40 at 1366 px) | |
  | `.chip`, round category filter | **36.8 / 34 px** | |
  | `.chip`, size choice | 44 / 44 | «كل الطلبات» filters 44 / 44 |
  | `.na-chip` | | 44 / 44 (36 at 1366 px) |
  | field (`input`, `select`) | **40.3 / 37 px, 14 px text**; `select#governorate` 48 / 39; designs search 44, 16 px text | 44 / 44, 15 px text |
  | `.swatch` | 40 × 40 (30 × 30 at 1366 px) | |

  English is about 3 px shorter than Arabic wherever no min-height is set (Cairo's taller line). The dashboard holds
  44 px everywhere; the shop does not (proposal in §1.10).
- Safe areas: `env(safe-area-inset-bottom)` in 25 rules (toast, bottom bar, panel actions, sheets).

### 1.6 Breakpoints

| Where | Rule | Source |
|---|---|---|
| Shop editor: phone | `max-width: 820px` (`MOBILE`) | `styles.css:407`; `editor.js:79` |
| Shop editor: desk (docked panels) | `min-width: 1200px` (`DESK`) | `styles.css:1863`; `editor.js:84` |
| Shop: stacked layouts (hero, cart, editor columns) | `max-width: 960px` | `styles.css:280` |
| Shop header steps | 900, 700, 660, 600, 400, 380 | `styles.css:917-947` |
| Shop small phone | `max-width: 640px` (also 600) | `styles.css:294` |
| **Dashboard: phone** | `max-width: 999px` (35 rules, the most used query) | `admin-shell.css:114` |
| **Dashboard: computer (side menu)** | `min-width: 1000px` | `admin-shell.css:60` |
| Dashboard screens' own phone cut | 700 (finance, warehouse), 640, 600 (books), 560 | `admin-finance.js:2137`, `admin-warehouse.js:94`, `admin-books.js:184` |
| View page: wide | `min-width: 900px` | `view-page.js:11` |

About 58 different media conditions exist in all. For a new design use only: **shop 820 / 1200, dashboard 999 / 1000**,
and 640 for a shop page that is not the editor.

### 1.7 Elevation (shadows)

| Level | Value | Used by |
|---|---|---|
| 0 | `none` (36) | dashboard cards and lists are flat: border only |
| 1 resting | `var(--shadow)` | `.card` (`styles.css:105`), `.toast`, `.na-results`, `.flyout` |
| 2 pop-over | `0 10px 30px rgba(16,24,40,.18)` | menus (`.pm-menu` `admin-products.css:94`, `.rd-menu` `admin-library.css:145`) |
| 3 dialog | `0 20px 60px rgba(16,24,40,.35)` | `dialog.ask-form` in the dashboard, `.fin-dlg`, `.gift-dlg` |
| side panel | `0 0 40px rgba(16,24,40,.25)` | `.na-panel` (`admin-orders.css:9`) |
| bottom sheet | `0 -10px 40px rgba(16,24,40,.25)` (shop `.18`) | `.na-sheet`, `.flyout` on phones |
| ring (chosen) | `0 0 0 3px rgba(23,26,33,.12)` (15), `0 0 0 2px var(--accent-soft)` (7) | chosen tiles and fields |

Dialog shadows come in seven near-identical spellings (§5).

### 1.8 Layers (`z-index`, lowest to highest)

| z | What | Source |
|---|---|---|
| 1 to 8 | inside a component (sticky table cells, canvas hint 3, start prompt 4, sticky save bar 5, floating selection bar 6) | `styles.css:158`, `:546`, `:1734`; `admin-shell.css:191` |
| 10 | editor fly-out on a computer | `styles.css:175` |
| 15, 16 | photo page's sticky bar; row menus | `photos.css:102`; `admin-products.css:94`; `admin-library.css:145` |
| 20 | sticky headers: `.site-header`, `.na-top` | `styles.css:33`; `admin-shell.css:39` |
| 25 | dashboard search results | `admin-shell.css:46` |
| 30 | dashboard side menu and bottom bar | `admin-shell.css:17`, `:120` |
| 40 | scrim; the editor's fly-out as a bottom sheet | `admin-shell.css:113`; `styles.css:471` |
| 41 | side panel `.na-panel` | `admin-orders.css:9` |
| 42 | «المزيد» sheet | `admin-shell.css:124` |
| 50 | busy overlay | `styles.css:222` |
| 60 | large picture `.na-zoom`, preview `.pv-modal`, account pop-over | `admin-orders.css:115`; `styles.css:507`; `admin-roles.css:11` |
| 70 | share dialog (a `div`, not `<dialog>`) | `styles.css:618` |
| 89, 90 | WhatsApp button, consent card | `marketing-site.css:28`, `:5` |
| 100 | toasts `#toast-root` | `styles.css:108` |
| 200, 1000, 9000 | phone picture zoom `.tap-zoom`; hover zoom `.zoom-pop`; "same design on other products" veil `.mp-veil` | `styles.css:2265`, `:804`; `more-products.css:27` |
| top layer | every native `<dialog>` opened with `showModal()` sits above all of the above, **toasts included** | `common.js:735`; `admin.js:2785` |

### 1.9 Motion

- Durations: `.15s` (24 transitions, the standard for hover, border and background), `.2s` (toast in, progress
  fill), `.12s`, `.05s` for the button's press (`styles.css:65`). Easing is the browser default or `ease-out`.
- Keyframes: `toast-in` (`styles.css:115`), `spin` .8 s (`:224`), `sec-flash` (`:1088`), `help-in` (`help.css:150`),
  `vw-enter` (`view.css:49`), `up-busy`, `up-wait`, `rd-wait` (shimmer while loading), `pp-spin`.
- Reduced motion is honoured in six places only (`view.css:156`, `admin-uploads.css:33`, `admin-library.css:69`,
  `:109`, `admin-backup.css:24`, `help.css:148`) and in `preview.js:905`, `view-page.js:12`. The toast, the spinner
  and the hover lift of `.product-card` do not check it. Any new motion must.

### 1.10 Proposed values (not in the code)

Everything in this section is a **proposal**. The code still has the values of §1.1. Nothing here is built until the
owner has approved its picture where one is needed and has said to send it to the main chat.

**P1. `--ink-3` (hint grey): `#7b8394` → `#646b7a`. Proposed (2026-12-04-site-study); a darker grey was approved
by the owner on 4 Dec (question 6), with the value left to this specialist.**

| On | `#7b8394` today | `#697081` (the UI designer's) | **`#646b7a` (confirmed)** | Where hint text sits on it |
|---|---|---|---|---|
| `#ffffff` card | 3.81 | 4.96 | **5.35** | most uses |
| `#f6f7f9` `--bg`, shop page, panel | 3.55 | 4.63 | **4.99** | shop pages; `admin-products.css:267`, `admin-gifts.css:44` |
| `#f3f4f7` dashboard page | 3.46 | 4.51 | **4.86** | hint lines straight on the dashboard page (MEASURED pair, `measurements.md` §4) |
| `#fafbfc` | 3.67 | 4.79 | **5.16** | column headings `admin-house-jobs.css:53` |
| `#f5f6f8` shaded row | 3.52 | 4.59 | **4.95** | even rows `admin-shell.css:216-227` |
| `#eceff4` row under the pointer | 3.30 | 4.30 | **4.64** | `admin-shell.css:222` |
| `#eef1f6` neutral tint | 3.36 | 4.38 | **4.73** | cancelled pill `admin-roles.css:133` |
| `#fff0eb` `--accent-soft` | 3.43 | 4.47 | **4.82** | any hint inside an open row or an urgent card (§1.1) |
| `#e4e7ec` | 3.07 | 4.00 | 4.32 | one rule only: `.fin-dir.wait` `admin-finance.css:44` (see below) |

Why not `#697081`: it passes on the three plain backgrounds, but by 0.008 on the dashboard page, and it falls under
4.5:1 on the tinted surfaces where hint text really sits (shaded rows under the pointer, the neutral pill, the open
row). `#646b7a` passes on all of them, keeps the same blue-grey hue, stays clearly lighter than `--ink-2`
(`#4a5160`, 7.96:1 on white), and is the value of the 28 Nov review's specimen
(`docs/uiux/review-2026-11-28/audit/visual.md:117-118`).

The 127 uses in the CSS, checked one by one (plus 12 in the `<style>` blocks of `admin.html`, `cart.html` and
`invoice.html`): 113 are text or icon colour, 14 are borders or lines. **No use was found where darker is wrong.**
- Placeholder text: one rule, `admin-accounts.css:13`. It becomes 5.35:1, still far from typed text (17.41:1). Fine.
- Off, sold-out and waiting states (`styles.css:1506`, `:1510`, `:2155`; `admin-roles.css:84-85`;
  `admin-gifts.css:44-46`; `admin-shell.css:73`; `admin-finance.css:25`; `aftercare.css:22-26`; `help.css:68`;
  `admin-house-jobs.css:127`): each also has a second sign (a line through, a dashed border, an empty dot), so the
  state still reads. The UI designer's before / after should include one of them (a sold-out size).
- Borders and chevrons (`admin-shell.css:74`, `:78`; `help.css:26`; `styles.css:392` and 9 more): one step darker,
  no meaning changes.
- **Excluded, its own small fix:** `.fin-dir.wait` (`admin-finance.css:44`) stays under 4.5:1 with any hint grey
  (4.32); its text should be `var(--ink-2)` (6.42:1 on `#e4e7ec`).
- **Will not follow the token** (the same grey written raw: 13 text rules and two variable sets): `admin-books.css:94`, `:129`, `:141`,
  `:163`, `:215`, `:284`, `:331`, `:372`; `admin-stats.css:90`, `:118`, `:143`, `:151`, `:152`; and `--st-soft` in
  `admin-stats.css:2`, `admin-marketing.css:6`. They should become `var(--ink-3)` in the same change. Leave as they
  are: the chevron border `styles.css:2094` and the drawing guide `admin-products.css:292` (not text).

**P2. `--ok`: `#138a4a` → `#0e7d42`. Proposed (2026-12-04-site-study).** The smallest step that passes everywhere
the token is used as text.

| On | `#138a4a` today | **`#0e7d42`** | Used at |
|---|---|---|---|
| `#ffffff` | 4.41 | **5.21** | 27 text uses; white text on the fill `.btn-ok` `proof.css:115` (same ratio) |
| `#f6f7f9` | 4.11 | **4.86** | |
| `#f3f4f7` | 4.01 | **4.74** | |
| `#e3f5ea` pill tint | 3.89 | **4.59** | `.pill.shipped` `styles.css:251`; `admin-roles.css:131`, `:147`; `review.css:93`; `proof.css:98` |

The same `#138a4a` is written raw in the local sets `--rd-live`, `--pm-live`, `--up-ok`, `--pp-ok` (§1.2) and in
`admin-photo-product.css:73`: they should follow. For a new tag or pill, use the pair of §1.2 (`#0f5c2e` on
`#dcf3e4`, 6.94:1), not `--ok` on a tint.

**P3. `--warn`: `#b26b00` → `#8a5300`. Proposed (2026-12-04-site-study).** `#8a5300` is already in the code as
`--rd-warn`, `--pm-warn` and `--up-warn` (`admin-library.css:11`, `admin-products.css:8`, `admin-uploads.css:4`), so
this adds no new colour and removes one amber from §5 row 5.

| On | `#b26b00` today | **`#8a5300`** | Used at |
|---|---|---|---|
| `#ffffff` | 4.20 | **6.33** | `more-products.css:71`, `photos.css:96`, `proof.css:133`, `invoice.html:54` |
| `#f6f7f9` | 3.92 | **5.90** | |
| `#f3f4f7` | 3.82 | **5.76** | |
| `#fff4e0` amber tint | 3.86 | **5.81** | `styles.css:206`, `:484`, `:1512`, `:1584` |

P2 and P3 each change a look slightly (a deeper green, a browner amber): picture first, then the owner's yes.

**P4. 44 px minimum height for the shop's controls on phones. Proposed (2026-12-04-site-study).**
- What: at `max-width: 820px` (the shop's phone breakpoint, §1.6), `.btn`, `.btn-sm`, `.chip`, `input` (text kinds),
  `select` and `textarea` get `min-height: 44px`, declared once in `styles.css`; a control narrower than 44 px
  (the header's language button, the cart's "⋯" and share buttons) also gets `min-width: 44px`.
- Why: MEASURED under 44 px today: `.btn` 40.3 / 37, `.btn-sm` 32.8 / 30, round `.chip` 36.8 / 34, fields
  40.3 / 37, language button 28.1 high (§1.5). The dashboard already holds 44 px; the shop re-declares it case by case.
- States: no change to hover, pressed, disabled or focus; only the height. Text stays centred
  (`display: inline-flex; align-items: center` where the control is not already a flex box).
- Both directions: nothing to mirror; Arabic and English come out the same height (today English is 3 px shorter).
- Not covered (each needs its own design): the editor's sliders (16 px), tick lines (22 px) and guarantee link
  (18 px) (`measurements.md` §1); tick boxes and radios, which get their 44 px from the line around them.
- Check before building: rows that hold several `.btn-sm` (cart item actions) grow taller; the UI designer
  shows the cart at 360 px with the largest case.

**P5. 16 px field text on phones. Proposed (2026-12-04-site-study).**
- What: at `max-width: 820px`, `input`, `select` and `textarea` in the shop are `font-size: 16px`, declared once.
- Why: under 16 px an iPhone zooms the page when the field is tapped. MEASURED: shop fields are 14 px
  (checkout `#name`, `#phone`, sign-in). The code already fixes it case by case (`styles.css:712`, `:1654`,
  `help.css:134`).
- States and directions: no change; phone numbers stay left to right (`styles.css:90`).
- Note: the dashboard's fields are 15 px (`admin-shell.css:41`, `:148`, `:172`; MEASURED 15 px), so the same zoom
  happens there on an iPhone. Not part of this proposal; worth the same rule at `max-width: 999px` if the owner agrees.

---

## 2. Components

Format: **name** · selector · defined at · a real use · variants and states · right to left / left to right.
"RTL: logical" means the rule uses logical properties (`inset-inline-*`, `margin-inline-*`, `text-align: start`) and
mirrors by itself. The CSS has 544 logical declarations against about 20 physical ones (listed in §5).

### 2.1 Shared by the shop and the dashboard

| # | Component | Selector | Defined | Real use | Variants and states | RTL / LTR |
|---|---|---|---|---|---|---|
| 1 | Button | `.btn` | `styles.css:60-67` | `more-products.js:547` | hover `:66`; pressed `:67`; disabled opacity .5 `:68`; **no focus style of its own** (browser default). MEASURED at 360 px: 40.3 px Arabic, 37 px English in the shop; 44 px in the dashboard | logical |
| 2 | Main action | `.btn-primary` | `styles.css:69-70` | `common.js:714` | hover `#b23314` | |
| 3 | Dark action | `.btn-dark` | `:71-72` | `admin-books-payroll.js:55` | used for a dangerous "yes" in the shop's question (`common.js:714`) | |
| 4 | Sizes | `.btn-lg` 16 px / radius 12; `.btn-sm` 13 px / radius 8; `.btn-block`; `.btn-icon` 36 × 36 | `:73-76` | `editor.js:3277` | `.btn-icon` is declared 36 × 36. MEASURED where it is used on phones (editor undo and redo): 48 × 44; 40 × 40 at 1366 px. Alone, without a phone rule, it would be under 44 px | |
| 5 | Toggle on | `.btn.active` | `:77` | editor format buttons | dark fill | |
| 6 | Danger | `.btn-danger` (red text only) `:78`; `.btn.ask-danger` (red fill, in a dialog) `:2288`; `.na-danger` (red text and border, dashboard) `admin-shell.css:177` | | `admin-finance.js:835`; `admin-backup.js:94` | three spellings, §5 | |
| 7 | WhatsApp button | `.btn-whatsapp`, and any `.btn[href*="wa.me/"]` gets the mark | `styles.css:626-630` | `admin-house-jobs.js:495` | hover `#1ebe5b` | mark sits before the word in both directions |
| 8 | Text link button | `.link-btn` | `styles.css:861` | `admin-books-payroll.js:63` | accent, underlined; no hover or focus rule | |
| 9 | Button group | `.btn-group` | `:201-204` | `editor.js:3395` | joined corners with logical radii | logical (`border-start-start-radius`) |
| 10 | Field | `label` + `input, select, textarea`; wrapper `.field`; side by side `.row` | `:85-101` | `admin-order-filters.css:4` | focus: 2 px `#ffc6b8` outline + accent border `:91`; disabled `:95`; **no error style on the field itself**. MEASURED at 360 px in the shop: 40.3 px Arabic, 37 px English, 14 px text; ring `#ffc6b8` 1.50:1 on white | `input[type=tel]` always left to right `:90`; an empty `dir="auto"` box follows the page `:94` |
| 11 | Tick line | `.check` | `:337-338` | `admin.js:2765` | native box, `accent-color` | |
| 12 | Card | `.card` | `:105` | `.step`, `.summary`, `.product-card` | radius 12, shadow level 1 | |
| 13 | Toast | `#toast-root` > `.toast`; `.toast.error`; action `.toast-action` | `styles.css:108-115`; drawn by `POD.toast(message, type, action)` `common.js:740` | called from 50 files, e.g. `designs.js:43` | normal 2.8 s; error or with an action 6 s; longer text up to 10 s (`common.js:782`); a new toast removes old errors; `role="status"`; sits above a bottom bar marked `data-toast-above`; in the dashboard on phones 76 px up (`admin-shell.css:139`) | centred; text `dir="auto"` |
| 14 | Question (yes / no) | `dialog.pod-ask` | `styles.css:2446-2450`; `POD.ask({title, text, yes, no, danger})` `common.js:706` | every confirm in the shop | Escape and a tap outside answer "no"; focus starts on "no" and returns to where it was | native dialog, follows the page |
| 15 | Question with fields | `dialog.ask-form`, `.ask-form-btns`, `.ask-form-msg`, `.ask-check` | `styles.css:2277-2288`, `:2363`; dashboard look `admin-orders.css:209-213`; `askForm()` `admin.js:2760` | `admin.js:1324`; reused as a class by 10 files | error line `.ask-form-msg` with `role="alert"`; danger submit `.btn-danger.ask-danger` | buttons wrap; inputs `dir="auto"` |
| 16 | Status pill | `.pill` + state class | `styles.css:247-251` | `admin-search.js:17` | 30+ state classes: order stage (`.queued`, `.printing`, `.printed`, `.shipped`; `.na-stage.*` `admin-shell.css:195-201`), review (`review.css:4-9`), payment (`styles.css:2330`), order tag, gift tag, process kind (`:2427-2429`), printer / workshop days and late (`:2436-2440`) | |
| 17 | Chip (choice) | `.chips` > `.chip`, on = `.active` | `styles.css:198-200` | `designs.js:450`; dashboard order filters `admin-order-filters.css:8` | radius 8; `.cat-chips .chip` round `:308`; `.small-chips` `:399`. MEASURED at 360 px: the round ones 36.8 px Arabic, 34 px English; the square ones 44 px | |
| 18 | Colour swatch | `.swatches` > `.swatch`, chosen `.active` (ring) | `:195-197` | product colours, `layers.css` | small dots `.dot` `:146`, `.pal` `:384`, `.qty-dot` `quantities.css:3` | |
| 19 | Spinner and busy overlay | `.spinner`; `.overlay-busy` | `:222-224` | `designs.js:48`; `book.html:144` | | |
| 20 | Notice | `.notice` | `:238` | `account.js:206` | accent tint, text `#8a2b12`; restyled grey or amber in Production (`admin-orders.css:175-177`) | |
| 21 | Empty block | `.empty` (shop), `.na-empty` (dashboard) | `styles.css:239`; `admin-shell.css:166-167` | `admin-activity.js:170` | | centred |
| 22 | Segmented tabs | `.side-tabs` > `.side-tab.active`; dot `.has` | `styles.css:163-168` | `view-page.js:289` | track `--bg`, chosen white with a hairline shadow | |
| 23 | Fold | `details.pgroup` (editor) `:373-378`; `details.na-fold` (dashboard) `admin-shell.css:168-170` | | `admin-backup.js:118` | arrow turns; in the panel «▾ / ▴» (`admin-orders.css:61`) | `pgroup` arrow has its own RTL rule `styles.css:378` |
| 24 | Hidden text for screen readers | `.visually-hidden` | `styles.css:1590` | `editor.js:6592` | (`.sr-only` is a second copy: `admin-books.css:396`, `admin-orders.css:361`) | |
| 25 | Helpers | `.muted` `:102`, `.small` `:103`, `.text-end` `:306`, `.hide-sm` `:302`, `.mobile-only` `:365`, `.grid-2`, `.grid-4` `:205-206`, `[hidden]` forced `:29` | | everywhere | | logical |

### 2.2 Shop (customer side)

| # | Component | Selector | Defined | Used on | Variants and states | RTL / LTR |
|---|---|---|---|---|---|---|
| 26 | Header | `.site-header`, `.brand`, `.brand-mark`, `nav`, `.lang-toggle`, `.cart-link` + `.badge`, `.acct-link` | `styles.css:32-45`, phone steps `:903-947` | every shop page | sticky, blurred white; short link names ≤ 900 px (`.nav-short`); the name hides ≤ 600 px, the mark stays | nav pushed with `margin-inline-start: auto` |
| 27 | Site search | `.site-search-btn`, `.site-search`, `-form`, `-list`, `-item`, `-none`, `-try-*`, `-designs` | `styles.css:1151-1210`; `js/site-search.js` | header | open state `aria-expanded`; hover and focus rows; nothing found: suggestions | logical |
| 28 | Footer | `.site-footer`, `.footer-logo` (`.for-ar` / `.for-en`) | `:50-57` | every shop page | dark; the logo changes with the language | |
| 29 | Home hero and rows | `.hm-hero`, `.hm-section`, `.hm-row` (sideways row with snap), `.hm-card`, `.hm-gcard`, `.hm-showall`, `.hm-trust` | `:1353-1492`, `:2087-2140` | `index.html` | 4 cards a row on computers, a sideways row on phones | fade mask mirrored `:2108`; arrow mirrored `:2095` |
| 30 | Product card | `.product-grid` > `.product-card` (`.thumb`, `.body`, `.foot`, `.price`, `.dots`), `.saved-badge` | `:131-146` | home, designs | hover lift 2 px | badge on `inset-inline-start` |
| 31 | Product page | `.pp-hero`, start choices, not sold now `.unavail`, similar `.similar-card`, stock "only n left" | `:871-900`, `:1517-1552`, `:1583` | `product.html`, `design.html` | sold out, stopped selling | |
| 32 | Editor frame | `.editor`, `.tools` > `.tool`, `.stage-wrap`, `.stage-bar`, `.stage`, `.panel` (`.panel-scroll`, `.panel-section`, `.panel-foot`), `.price-line` | `:149-219`; redesign `:1589-1957` | `editor.html` | computer: 3 columns; ≤ 960 one column; ≤ 820 the phone layout (top bar `.ed-top`, buy bar, tools row); ≥ 1200 docked panel `.props-dock` | **the canvas is always left to right** (`.stage` `:171`); `.tools` and `.panel` borders are physical (§5) |
| 33 | Fly-out / bottom sheet | `.flyout`, `.fly-head`, `.fly-close`; phone head `.sheet-head` | `:175`, `:366-370`; phone `:469-474` | editor tools | computer: a 280 px panel; phone: a sheet from the bottom, 62dvh, top corners 18 | `inset-inline` |
| 34 | Picker tiles | `.shape-btn`, `.text-preset`, `.template-btn`, `.sticker-btn`, `.mask-btn` | `:178-183`, `:321`, `:388-403` | editor | hover: accent border + accent-soft; chosen `.active` | |
| 35 | Font picker | `details.font-picker`, `.font-list`, `.font-option` | `:325-335` | editor | chosen `.active`; each name in its own font | |
| 36 | Number stepper | `.num-step` (− field +), `.qty-step`, `.zoom-group` | `:1592-1595`, `:1021`, `:309-313` | `editor.js:3386` | disabled `.35` opacity | |
| 37 | Drop zone | `.dropzone`, `.over` | `:184-185` | editor uploads | dashed; hover and drag-over accent | |
| 38 | Quality and print check | `.quality.good/.ok/.low` `:207-210`; `.check-chip.ok/.warn/.bad` `:482-485` | | editor | three states by colour and word | |
| 39 | Layers list | `.layers li`, `.active`, `.locked`, `.grip` | `:209-213`, `:561` | editor | drag handle | |
| 40 | Floating selection bar | `.float-bar` | `:546` | editor canvas | dark bar | positioned by JS in canvas (left to right) space |
| 41 | Preview window | `.pv-modal` > `.pv-box`, `.pv-head`, `.pv-tabs` | `:507-544` | editor, product | 920 px box; full screen on phones | |
| 42 | Share window | `.share-dialog` > `.box` (a `div` overlay) | `:618-631` | editor, cart | link row left to right `:624` | |
| 43 | Size guide | `.sg-link`, `.sg-box`, `.sg-head`, `.sg-body` | `:2171-2200`; `js/size-guide.js` | product, editor | | |
| 44 | "Same design on other products" sheet | `.mp-veil` > `.mp-sheet`, `.mp-card`, `.mp-dot` | `more-products.css:27-60` | editor, cart | dialog 960 px on computers, full screen on phones; uses only core tokens | logical |
| 45 | Cart | `.cart-layout`, `.cart-item`, `.summary` (`.line`, `.total`), tick bar `.sel-bar`, coupon `.coupon-box`, saved for later | `styles.css:227-237`, `:957-961`, `:1308`, `:2142-2170` | `cart.html` | unticked item greyed; coupon message `.coupon-msg.bad` | |
| 46 | Quantities table | `.qty-*` | `quantities.css` | cart, invoice, dashboard | sizes × colours; phone layout `:101-112` | numbers isolated (`.qty-chip` `:4`) |
| 47 | Payment boxes | `.pay-box` `styles.css:341`; transfer state `.pay-state` `:2300`; `.dpay` (+`.dpay-paid`, `.dpay-off`) `:2313`; wallet `.wallet-lines` `:2347` | | checkout, order, account, order panel | amber waiting, green paid, grey off; a 4 px start-side stripe | `border-inline-start-width` |
| 48 | Guarantee | `.guar-line`, `.guar-link`, `.guar-badge`, `.guar-card` | `:348-357` | editor, home, checkout, order | green | |
| 49 | Order progress | `.status-steps` `:243-246`; timeline `.track-card`, `.track-*`; shipment `.ship-num` | `aftercare.css:14-56` | `order.html`, `account.html` | done / current / waiting | |
| 50 | Proof and approval | `.proof`, `.proof-art`, `.approve-box`, `.approve-status.blocked` | `proof.css:3-90` | checkout, `proof.html` | focus 3 px accent | |
| 51 | Get help | `.help-row`, `.help-chip`, `dialog.help-sheet` (bottom sheet ≤ 640 px with a grab line) | `help.css:14`, `:77-83`, `:118`, `:142-147` | `order.html` | all targets ≥ 44 px; enters with `help-in` only when motion is allowed | grab line centred with physical `left: 50%` (symmetric, safe) |
| 52 | Gift card on the order | `.gift-*` | `gifts.css` | order, invoice | «هدية» tag, «مجانًا» | |
| 53 | Photo prints page | `.ph-chips`, `.ph-card`, `.ph-empty`, sticky `.ph-bar`, undo toast | `photos.css:57-143` | `photos.html` | focus 3 px `#ffc6b8` | five RTL rules of its own |
| 54 | View-only page | `.vw-*` (`.vw-nav`, `.vw-thumb`, `.vw-tabs`) | `view.css` | `view.html` | page-turn `vw-enter`, off with reduced motion | direction of the turn set by `--vw-from` |
| 55 | Layered wall art colours | `.dp-layers` | `layers.css` | `design.html` | reuses `.swatch` and `.chip` | logical only |
| 56 | Consent card and WhatsApp button | `.mk-consent`, `.mk-wa` | `marketing-site.css:5-37` | every shop page | dark card at the bottom; the button lifts above it (`--mk-wa-lift`) | card uses `left` / `right` 12 px (symmetric); button on `inset-inline-start` |
| 57 | Picture zoom | hover `.zoom-pop` `styles.css:804`; phone `.tap-zoom` `:2265` | | designs, dashboard thumbnails | | |
| 58 | Sign-in and account | `.login` `:254`; account views `aftercare.css:59`; saved designs | | `account.html` | | |
| 59 | Standalone pages | `coming-soon.html`, `offline.html` (inline styles, no `styles.css`); `statement.css` (A4 statement of a supplier, printer or workshop); `invoice.html` | | | print rules: 11 `@media print` blocks | |

### 2.3 Dashboard shell and shared parts (`admin-shell.css`, `admin-orders.css`)

| # | Component | Selector | Defined | Real use | Variants and states | RTL / LTR |
|---|---|---|---|---|---|---|
| 60 | Side menu (computers ≥ 1000 px) | `.na-side`, `.na-brand`, `.na-nav`, `.na-group`, `.na-link`, `.na-badge`, `.na-me`, `.na-avatar` | `admin-shell.css:17-36` | `admin.html:118-150` | link hover `#f3f4f7`; current `.active` / `.on` dark; focus 2 px accent `:29`; badge inverts on the current link | `inset-inline-start`, `border-inline-end` |
| 61 | Top bar | `.na-top`, `.na-search`, `.na-results`, `.na-res` (`-no`, `-who`, `-match`, `-all`), `.na-none` | `:39-58`, `:254-258` | `js/admin-search.js` | sticky; result hover / keyboard `.on`; nothing found line | names in the other script cut at their own end (`:101`) |
| 62 | Bottom bar (phones ≤ 999 px) | `#na-bottom.na-bottom` (5 buttons), `.na-badge` | `:120-123`; drawn by `admin.js:511-530` | all dashboard screens | current `.on` = accent text; 60 px tall + safe area. MEASURED: 61 px with its 1 px top border; 5 buttons of 72 × 60 px; label 12 px / 700; icon 22 × 22; chosen label 5.01:1, others 7.96:1 on white; focus 2 px accent | `inset-inline` |
| 63 | «المزيد» sheet | `.na-sheet`, `.grab`, `.na-scrim.na-sheet-scrim` | `:113`, `:124-126`; `admin.js:558-584` | bottom bar's last button | Escape closes and focus returns to the button | |
| 64 | Account menu | `details.na-me-menu`, `.me-pop` | `:204-209`; `admin-roles.css:11` | under the side menu | | |
| 65 | «اليوم» cards | `.na-hello`, `.na-h2`, `.na-needs` > `.na-need` (`.n`, `b`, `small`) | `:63-74`; drawn by `admin-today.js:290` | «اليوم» | `.urgent` accent tint; `.warn` amber; `.zero` dashed and not clickable; `.odd` full width on phones; hover border | text `start` |
| 66 | "All good" line | `.na-allgood` | `:76-86` | «اليوم» | `aria-expanded` turns the arrow | |
| 67 | Number tile | `.na-nums` > `.na-num` (`b`, `span`) | `:88-90` | `admin-books-payroll.js:44` | clickable form `.fin-num-go` (`admin-finance.css:226`) | |
| 68 | Card | `.na-card` | `:92` | 17 files, e.g. `admin-books-payroll.js:43` | flat, radius 14, padding 16 | |
| 69 | Two columns | `.na-cols` | `:91` | `admin-today.js:345` | one column on phones `:136` | |
| 70 | Toolbar | `.na-toolbar`, search `.na-find`, main button `.na-main` | `:146-151` | `admin-activity.js:220`; `admin-house-jobs.js:620` | on phones the search and the main button take a full line each `:185-186` | main button pushed to the end with `margin-inline-start: auto` |
| 71 | Filter chips | `.na-chips` > `.na-chip`, on = `.on`, count in `small` | `:152-155` | `admin-activity.js:219` (21 files) | 36 px on computers; on phones 44 px in one sideways-scrolling line `:187` (MEASURED: 36.0 and 44.0; 14 px / 600, radius 999) | |
| 72 | List and row | `.na-list` > `.na-row` (`img`, `b`, `small`, `.na-acts`) | `:156-161` | `admin-activity.js:156` (13 files) | open `.is-open`; even rows shaded in the money screens `:217-219`; on phones the actions drop under and stretch `:188`. MEASURED at 360 px: padding 12 × 12, text 14.5 px, title `b` 15.5 px / 700, `small` 13.5 px | |
| 73 | Tag | `.na-tag` + `.amber`, `.green`, `.blue`, `.red` | `:162-163` | `admin-activity.js:125` (22 files) | 13 px, 700 | |
| 74 | Note | `.na-note` + `.warn`, `.ok`, `.bad` | `:164-165` | `admin-activity.js:183` (23 files) | errors use `.bad` with `role="alert"` | |
| 75 | Form | `.na-form`, `.two`, `.hint`; tick and radio lines | `:171-175` | `admin-finance.js:830` | fields 44 px, 15 px text; two columns become one on phones | |
| 76 | Sticky save bar | `.na-savebar` | `:176`, `:191` | `admin-finance.js:1461` | on phones sits above the bottom bar (`--na-bottom-h`) | buttons at the end |
| 77 | Product code | `.na-sku` | `:253` | `admin-search.js:50` | monospace chip | always left to right, isolated |
| 78 | Side panel | `.na-panel`, `.na-panel-head` (+`.na-x`), `.na-panel-body`, `.na-actions`; scrim `.na-panel-scrim` | `admin-orders.css:9-26`; `admin.js:2112-2162` | a job, one order; customer problems (`admin-problems.js:414`); printer / workshop job (`admin-house-jobs.js:670`) | 620 px on computers, the whole screen on phones; Escape closes unless a dialog, zoom or sheet is open; primary action grows twice as wide | opens on `inset-inline-end` |
| 79 | Job card (inside the panel) | `.na-job-top`, `.na-shot` (+`.cap`), `.na-pages`, `dl.spec`, `.na-job-files` | `admin-orders.css:29-60` | «الإنتاج» | pictures open large; focus 2 px accent | caption on `inset-inline-end` |
| 80 | Large picture | `.na-zoom` (`.bar`, `.view`, `.more`), `.big` | `admin-orders.css:115-124` | job card, printers' board | dark; tap to double; focus 2 px white | |
| 81 | Production rows | `#tab-queue .queue-row`, `.queue-actions`, filter buttons `#stats .stat` (`.has`, `.on`, `.zero`), `.q-showing` | `admin-orders.css:127-164` | «الإنتاج» | open `.is-open` accent tint; late rows 2 px red border | 5 px start stripe on `.q-showing` |
| 82 | «جمّع واشحن» card | `.gather-card` (`.is-complete`), `.gather-items`, `.gather-btns` | `admin-orders.css:179-195` | «الإنتاج» | amber while waiting, green when complete | |
| 83 | Order table | `table.orders`, `.mini-items`, `.mini-names` | `styles.css:271-278`; shading `admin-shell.css:215-228` | «كل الطلبات» | even rows `#f5f6f8`, hover `#eceff4`; on phones each order is a card | `text-align: start` |
| 84 | Order filters | `.of-card`, `.of-chips .chip`, `.of-more-btn`, `.of-count`, `.of-show-more` | `admin-order-filters.css` | «كل الطلبات» | uses the **shop's** `.chip`, not `.na-chip` (§5) | |
| 85 | Dialogs in the dashboard | `dialog.ask-form` (460 px) `admin-orders.css:209`; `.pack-list` `:209`; `.plan-dlg` (720 px) `:355`; `.fin-dlg` (540 / `.wide` 680) `admin-finance.css:238-244`; `.gift-dlg` (680) `admin-gifts.css:10`; `.pm-dlg` (460) `admin-products.css:133`; `.cu-credit`, `.cc-ask` `admin-coupons-customers.css:60-106`; `.rd-viewer` `admin-library.css:167` | | | all: radius 16, padding 20, backdrop `rgba(16,24,40,.38)` (two differ, §5), buttons at the end, 44 px | native dialogs follow the page |
| 86 | Money sheet | `dialog.fin-dlg.fin-sheet`, `.fin-sheet-head` | `admin-finance.css:191-193` | supplier / printer / workshop account | the side panel's look, but a native dialog | `margin-inline-start: auto` |

### 2.4 Dashboard screens' own parts

| # | Screen (menu label) | Prefix and file | Notable parts | Notes |
|---|---|---|---|---|
| 87 | «المراجعة» Review | `rv-*`, `review.css` | review card, crop dialog `.rv-crop-dlg`, pills `.review`, `.awaiting_approval`, `.changes_requested` | focus 3 px accent (`:156`) |
| 88 | «عند المطابع والورش» At printers & workshops | `hj-*`, `admin-house-jobs.css` | count tiles `.hj-tile` (`:16`), a card per printer or workshop, rows (table on computers, cards when narrow), job in the side panel `#hj-panel` | tile = a second `.na-need` (§5) |
| 89 | «مشاكل العملاء» Customer problems | `prb-*`, `admin-problems.css` | list beside the open report; panel on phones | reason radios with a focus ring on the whole line (`:106`) |
| 90 | «الإحصائيات», «التسويق» | `st-*`, `tn-*`, `tc-*`, `mk-*`; `admin-stats.css`, `admin-marketing.css` | tiles `.st-tile` (`admin-stats.css:10`), boxes `.st-box` (`:23`), `.st-table` (`:36`), inner tabs `.mk-tabs`, switch row | own variable set `--st-*`; `.st-tile` = a third number tile (§5) |
| 91 | «المنتجات» Products | `pm-*`, `admin-products.css`; `pp-*`, `dw-*` in `admin-photo-product.css` | rows `.pm-row`, row menu `.pm-menu` / `.pm-menu-item` (`:94-97`), segmented choice `.pm-seg` (`:226`), state strip `.pm-state` (`:342`), print-area editor, `.pack-warn` (`:272`) | 482 rules: the largest screen |
| 92 | «التصاميم الجاهزة» Ready designs | `rd-*`, `admin-library.css`; `up-*`, `admin-uploads.css` | gallery tile `.rd-tile` (`:93`), **switch** `.rd-switch` + `.rd-switch-ui` (`:56-63`), menu `.rd-menu` (`:145`), viewer; uploader with a progress bar `.up-track` / `.up-fill` (`admin-uploads.css:29-33`) | the only on / off switch and the only progress bar with states; focus ring `#ffc6b8` |
| 93 | «الحسابات» Accounts and «الدفاتر» the books | `acc-*`, `admin-accounts.css`; `bk-*`, `ac-*`, `admin-books.css` | part buttons `.acc-part` (`:19`), `.acc-tbl` (`:64`), negative amounts `.neg`; tabs `.ac-tabs` (`admin-books.css:9`), `.voucher`, `.cheque`, pay slip sheet `dialog.bk-mysheet` (`:318`) | 4 print blocks |
| 94 | «الموردين والمطابع والورش», «الخزنة والبنوك», «المخزون» | `fin-*`, `admin-finance.css` | `.fin-table` (`:81-82`), money field `.fin-in` 150 × 44 (`:147`), movement rows `.fin-move`, negative `.fin-neg` `#b42318` (`:184`), bill reader `.fin-br-*` | wording: «مورد» only for sellers of blanks, production supplies and packaging; a printer or workshop is never a supplier |
| 95 | «المخزن» Warehouse | everything under `.whm`; `admin-warehouse.css` + 8 files | part tabs `.part` (`:9`), card `.wcard` (`:16`), tag `.tg` + 6 colours (`:14-15`), number tile `.wnum` (`:30`), rows `.wrows` > `.wrow` (`:40-44`), table `table.wt` (`:48-54`), rule line `.rule` (`:55-57`), chips `.wchip` (`:59`), paper slip `.paper`, QR label sheet | a parallel set to `na-*` (§5); focus ring is `--ink`, not accent; keeps blanks «خامات سادة», production supplies «مستلزمات إنتاج», packaging «تغليف» and returned ready-made pieces as separate kinds: never one tag or filter that mixes them |
| 96 | «الفريق والصلاحيات», «الموافقات», «سجل النشاط» | `st-*`, `ro-*`, `ap-*`, `act-*` in `admin-roles.css`; `apv-*`; `al-*` | staff rows `.st-row` (`:79`), error line `.ro-err` (`:18`), approval card `.apv-card` | `st-` prefix is also the statistics screen's and the statement page's (§5); the two protected Management accounts show no buttons |
| 97 | Coupons, customers, rights, private preview, backups, DTF film, gifts | `cp-*`, `cu-*`, `cc-*`; `tk-*`; `pv-*`; `abk-*`; `tl-*`, `film-*`; `gift-*` | built almost only from `na-*` parts; backup progress `.abk-bar` (`admin-backup.css:22`) | `pv-` is also the shop's preview window prefix (§5) |

---

## 3. Patterns

**3.1 Forms**
- Shop: `label` above the field, `.field` blocks 14 px apart, `.row` for two side by side (`styles.css:85-101`).
- Dashboard: `.na-form` grid, the label wraps its field, `.hint` under it, `.two` for pairs, all 44 px
  (`admin-shell.css:171-175`); a long form ends with `.na-savebar`.
- Errors: there is **no red field state**. An error is a line of text: `.ask-form-msg` in a dialog
  (`styles.css:2282`), `.na-note.bad` in a screen (`admin-activity.js:183`), `.coupon-msg.bad`, `.ro-err`, or an
  error toast. Give them `role="alert"`.
- Phone numbers, links, codes and amounts typed in Latin digits are left to right inside Arabic (`styles.css:90`,
  `:624`); free text boxes use `dir="auto"`.
- On phones a field must be 16 px or the iPhone zooms in (`styles.css:1654`).

**3.2 Dialogs, sheets and panels: which one**
| Need | Use | Source |
|---|---|---|
| yes / no | `POD.ask()` → `dialog.pod-ask` | `common.js:706` |
| one to three fields, a reason, a tick | `askForm()` → `dialog.ask-form` | `admin.js:2760` |
| a longer form in the dashboard | a native dialog with `.na-form` in the `.fin-dlg` look (540 / 680 px) | `admin-finance.js:829` |
| a record beside its list | `.na-panel` + scrim (full screen on phones) | `admin-orders.css:9` |
| the phone's extra menu | `.na-sheet` | `admin-shell.css:124` |
| a customer's form on the order page | `dialog.help-sheet`: dialog on computers, bottom sheet ≤ 640 px | `help.css:77`, `:142` |
| a tool's options in the editor | `.flyout`: panel on computers, bottom sheet ≤ 820 px | `styles.css:175`, `:469` |
Rules already in the code: never the browser's own `confirm` (`common.js:703`); Escape and a tap outside close and
mean "no"; focus goes in and comes back; the phone's Back closes the open layer first; a native dialog covers toasts,
so say errors inside the dialog.

**3.3 Messages**
Toast for a result that needs no answer, with one optional action such as Undo (`common.js:740`); `.na-note` /
`.notice` for something that stays on the screen; a pill or tag for a state on a row. One toast style for both sides.

**3.4 Navigation**
- Shop: sticky header with links, search, language, account and cart; no bottom bar. The editor on phones swaps the
  header for its own top bar and a buy bar (`styles.css:1674-1730`).
- Dashboard: side menu in groups («الطلبات», «أدوات الإنتاج», «الكتالوج», «التسويق», «الفلوس», «الإدارة والإعدادات»:
  `i18n-admin-shell.js:80-84`) on computers; on phones a five-button bottom bar whose last button opens «المزيد».
  Inside a screen: `.na-toolbar` then `.na-chips`. Sub-sections: `.acc-part`, `.ac-tabs`, `.mk-tabs`, `.whm .part`
  (four different looks for the same job, §5).

**3.5 Lists with filters (dashboard)**
`.na-toolbar` (search `.na-find` + the one main button `.na-main`) → `.na-chips` with counts → `.na-list` of
`.na-row` (picture, title `b` + `small`, tag, actions) → `.na-empty` when nothing matches → a row opens `.na-panel`.
Example: `admin-activity.js:156-220`. On phones: search full width, chips in one scrolling line, actions under the row.

**3.6 Tables (dashboard)**
`table.orders` (`styles.css:271`), `.fin-table` (`admin-finance.css:81`), `.acc-tbl` (`admin-accounts.css:64`),
`.st-table` (`admin-stats.css:36`), `.whm table.wt` (`admin-warehouse.css:48`). Shared habits: headings 12 to 13 px
in `--ink-2` / `--ink-3`, `text-align: start`, amounts at the end with `tabular-nums` (`admin-warehouse.css:52`),
even rows `#f5f6f8` and hover `#eceff4` (`admin-shell.css:215-222`), totals in a heavier foot row. **On phones a
table becomes cards** (`admin-shell.css:233-245`), never a sideways scroll.

**3.7 Job card and decision card**
Job: picture(s) that open large, `dl.spec` facts, files, then actions fixed at the panel's foot with the main one
widest (`admin-orders.css:21-60`). Decision («جمّع واشحن», approvals, warehouse decisions): a card whose border and
tint say the state (amber waits, green complete), a short fact list, and at most two buttons (`:179-195`).

**3.8 Empty, loading, error**
- Empty: dashboard `.na-empty` (dashed box, a bold line and a sentence, optionally one button); a quiet card
  `.na-need.zero`; shop `.empty`, `.ph-empty`, `.empty-props`.
- Loading: `.spinner` in the box being filled (15 files); `.overlay-busy` for a whole-page wait; the text line
  `.na-loading` (`admin-shell.css:110`); shimmer only in the uploader and gallery (`up-wait`, `rd-wait`). **There is
  no shared skeleton**, although `standards.md` asks for skeletons on lists.
- Error: `.na-note.bad` in place of the list, with what to do; `.toast.error` after an action; `.ask-form-msg` in a
  dialog.
- No permission and offline: lines of text per screen; `offline.html` is its own page with inline styles.

**3.9 Money, numbers, dates, digits**
- `POD.money()` (`common.js:325`): Egyptian pounds, Arabic-Indic digits on the Arabic page, no decimals unless needed.
- `POD.num()` (`:423`), `POD.date()` (`:334`: month in words, 12-hour clock, always Cairo time), order numbers
  without "POD-" and in the page's digits (`orderNo`, `:419`), `arabicDigits()` (`:68`), `textDir()` (`:83`).
- Names, emails and codes inside a sentence go in `<bdi>`; codes and phone numbers stay left to right. `<bdi>` and
  `unicode-bidi` appear 243 times.

**3.10 Phone and computer**
| | Shop | Dashboard |
|---|---|---|
| Menu | header shrinks in steps | side menu → bottom bar + «المزيد» |
| Detail | page | panel 620 px → full screen |
| Tools | fly-out → bottom sheet | toolbar wraps, chips scroll |
| Tables | quantities table reflows | rows become cards |
| Main action | sticky bar at the bottom (`.panel-foot`, `.ph-bar`) | `.na-actions` / `.na-savebar` above the bottom bar |
| Toast | above the sticky bar | 76 px above the bottom |

---

## 4. Usage rules

| # | Do | Don't | Example in the code |
|---|---|---|---|
| 1 | Take colours from §1.1 and the pairs in §1.2 | add a new hex code or a new `--xx-*` set for one screen | `more-products.css` uses core tokens only (header comment, line 1-3) |
| 2 | One `.btn-primary` **per decision**: one in a dialog, a panel's foot or a form; in a list, at most one per card or row (the same action repeated down the list); the rest plain `.btn`. Approved examples: one "send" on each unsent «الإنتاج» row (`docs/no-inhouse/plan.md` §3.1.3, #240, 3 Dec); each ready-design tile's two buttons, one of them accent (#3, 28 Nov) | two accent buttons side by side for two different actions in the same card, row, dialog or bar; reporting an approved list as "too many primaries" | `admin-orders.css:23` (the primary grows, the others stay plain) |
| 3 | Dashboard parts from `na-*`; warehouse parts from `.whm` | redraw a card, chip, tag or note under a new prefix | `admin-activity.css:1-4` ("only what this screen adds") |
| 4 | Every control a thumb touches is ≥ 44 px on phones: add `min-height: 44px` | rely on `.btn`'s own height (MEASURED 40.3 / 37 px in the shop), or use `.btn-icon` (declared 36 px) with no phone rule | `admin-shell.css:187-188` |
| 5 | Logical properties only (`margin-inline-start`, `inset-inline-end`, `text-align: start`) | `left`, `right`, `margin-left`, a separate `[dir="rtl"]` rule | `layers.css:1-2`; counter-example `styles.css:152` |
| 6 | Mirror arrows and chevrons that point "forward"; keep ticks, clocks and logos as they are | flip the canvas or a product picture | `styles.css:1797` (`.more-chev`), `:171` (canvas stays left to right) |
| 7 | Codes, phones, links, amounts in Latin digits: left to right and isolated | let an order number or SKU reorder inside Arabic | `admin-shell.css:253`; `styles.css:90` |
| 8 | Two weights only, 400 and 700, in both languages (Decisions, D2); levels come from size and colour | 500, 600, 800 or 900 in a design; 600 against 700 against 800 as three levels | `fonts/fonts.css:74-106` |
| 9 | No meaning by colour alone: a tag or pill always carries its word | a red row with no label | `.na-tag` `admin-shell.css:162` |
| 10 | Questions through `POD.ask` / `askForm`; errors inside the open dialog | `confirm()`; a toast fired behind a modal dialog | `common.js:703-706` |
| 11 | Tables turn into cards on phones | a table that scrolls sideways | `admin-shell.css:233-245` |
| 12 | Focus ring: `outline: 2px solid var(--accent); outline-offset: 2px` | `#ffc6b8` rings on white (too faint: MEASURED 1.50:1 on white, 1.36 on the dashboard page; 3:1 needed), or none | `admin-shell.css:29` |
| 13 | Fixed bars add `env(safe-area-inset-bottom)` and never cover the bottom bar | a sticky bar at `bottom: 0` in the dashboard on phones | `admin-shell.css:191` |
| 14 | New motion ≤ .2 s and inside `prefers-reduced-motion` | an entrance that always animates | `help.css:148` |
| 15 | Words follow the owner's rules: «المطبعة / الورشة» for who makes the work, «مورد» only for who sells; «خامات سادة», «مستلزمات إنتاج», «تغليف» never under one word; prepayment only | a "supplier" tag on a printer; one "materials" chip for blanks and supplies; a cash-on-delivery option | `i18n-admin-shell.js:19-29` |
| 16 | A new token or part goes in this file first, marked "proposed (task id)", then the main chat builds it | rename or add classes in `public/` from this account | `docs/handoff/uiux.md` §2 |

---

## 5. Inconsistencies found (listed only; nothing was changed)

| # | What | Where | Recommendation |
|---|---|---|---|
| 1 | **No dark mode**, while `review-checklist.md` and `standards.md` ask for it on phones | no `prefers-color-scheme` in any CSS; unused hook `admin-photo-product.css:14`, `:102`; `offline.html:12` declares light only | **decided 4 Dec: light only for now** (Decisions, D1). `review-checklist.md` now says so; `standards.md:14` still says "dark mode (`prefers-color-scheme`)" (not this specialist's file: for the chief of staff) |
| 2 | **521 different colour codes**, 15 tokens. The core values are also written raw: `#4a5160` 66 times, `#171a21` 65, `#e3e6ec` 37, `#f6f7f9` 54, `#ca3d1a` 22 | all dashboard files; worst: `admin-warehouse*.css`, `admin-books.css` | add the tone tokens of §1.2; replace raw core values with `var()` file by file |
| 3 | Five local variable sets repeat the core under other names (`--ink2`, `--st-line`, `--rd-live`, `--pm-live`, `--up-ok`) | §1.2 table | point them at the core tokens, then retire them |
| 4 | Variables used but never defined: `--muted` **with no fallback** (the colour is dropped and the text inherits), also `--danger`, `--ok-soft`, `--bg-2`, `--bg-soft` with fallbacks of five different colours | `styles.css:561`, `:571`, `:646-648`, `:731`; `:833`, `:961`, `:1971` | `--muted` → `--ink-3`; `--danger` → `--bad` (three different reds are used as its fallback: `#c0392b`, `#b42318`, `#b3261e`) |
| 5 | Several reds, greens and ambers for one meaning: error text `#c62828` (`--bad`), `#b42318`, `#9b1c12`, `#b3261e`, `#c92a2a`, `#c0392b`; success `#138a4a`, `#0f5c2e`, `#15803d`, `#2b8a3e`, `#0b6b37`, `#1e6b34`; amber `#b26b00`, `#8a5300`, `#8a5a00`, `#6b4a00`, `#7a4a00`, `#b35c00` | across the dashboard | one text shade and one tint per meaning (§1.2) |
| 6 | One-off colours: a pink ring `#e64980` on the chosen Production filter; a blue focus ring `#2f6fed`; a purple fallback `#6c4cf0` for the accent | `admin-orders.css:143`; `admin-warehouse.css:228`; `styles.css:2140` | use `--accent` or `--ink` |
| 7 | **Parallel component families:** `.whm .wcard / .tg / .wchip / .wrow / .wnum / .rule` duplicate `.na-card / .na-tag / .na-chip / .na-row / .na-num / .na-note` with slightly different sizes (tag 12.5 against 13 px, chip 40 against 36 px, row padding 11 × 14 against 12 × 16) | `admin-warehouse.css:14-59` against `admin-shell.css:89-165` | long term: one family. Now: don't start a third |
| 8 | Three "choice chip" components: `.chip` (radius 8, on = `.active`), `.na-chip` (round, on = `.on`), `.whm .wchip`; and «كل الطلبات» uses the shop's `.chip` inside the dashboard | `styles.css:199`; `admin-shell.css:153`; `admin-order-filters.css:8` | dashboard = `.na-chip`; one name for the chosen state |
| 9 | Three status labels: `.pill` (12 px), `.na-tag` (13 px), `.whm .tg` (12.5 px), and the same state in different colours (`.pill.ord-tag` is indigo in `styles.css:2371` and amber in `admin-orders.css:166`; `.pill.gather-shelf` dark in `styles.css:2381`, amber in `admin-orders.css:184`) | as listed | one label component with the five tones |
| 10 | Number tiles drawn four times: `.na-num`, `.st-tile`, `.hj-tile`, `.whm .wnum` (and the old `.stat`) | `admin-shell.css:89`; `admin-stats.css:10`; `admin-house-jobs.css:16`; `admin-warehouse.css:30`; `styles.css:256` | `.na-num` everywhere |
| 11 | Sub-section tabs drawn four ways: `.acc-part`, `.ac-tabs`, `.mk-tabs`, `.whm .part`, besides `.side-tabs` | `admin-accounts.css:19`; `admin-books.css:9`; `admin-marketing.css:120`; `admin-warehouse.css:9` | propose one `.na-tabs` |
| 12 | Dialog looks differ: radius 14 (shop `.ask-form`) against 16; widths 420, 440, 460, 520, 540, 680, 720; backdrops `rgba(16,24,40,.38)`, `rgba(20,22,28,.5)`, `rgba(15,20,30,.45)`, `.5`, `rgba(15,17,22,.55)`, `rgba(16,24,40,.45)`; seven spellings of the dialog shadow; the shop's `.ask-form` uses the small card shadow | `styles.css:2277-2278`, `:2366`, `:2447`; `admin-orders.css:209`; `admin-finance.css:238`; `admin-products.css:135`; `help.css:83` | one dialog: radius 16, shadow level 3, one scrim token, three widths (460 / 540 / 680) |
| 13 | Overlays built three ways: native `<dialog>`, `div` overlays with their own z-index (`.share-dialog` 70, `.pv-modal` 60, `.mp-veil` 9000), and the `.na-panel` + scrim | `styles.css:507`, `:618`; `more-products.css:27` | new overlays: native `<dialog>` (or the panel); note z-index 9000 and 1000 as outliers |
| 14 | Dead styles: `.na-dialog` and `.na-toast` are defined but no page or script uses them | `admin-shell.css:179-183` | remove, or adopt as the one dashboard dialog and toast |
| 15 | Focus rings: `.btn`, `.chip`, `.na-chip`, `.link-btn` have none of their own; elsewhere 2 px accent (most), 2 px or 3 px `#ffc6b8` (about 1.5:1 on white), 3 px accent, `--ink`, `#2f6fed`, white | `styles.css:60-78`; `admin-library.css:41-149`; `photos.css:57`; `admin-warehouse-items.css:11` | one global `:focus-visible` rule: 2 px accent, offset 2 px. MEASURED: `#ffc6b8` 1.50 on white, 1.40 on `--bg`, 1.36 on the dashboard page (fails 3:1); the accent ring 5.01 / 4.67 / 4.55 (passes); three focus looks are on screen today |
| 16 | Type sizes: 418 declarations at half pixels and more than 25 different sizes; body text is 14 in the shop, 14.5 in the dashboard | §1.3 | a 7-step scale: 12, 13, 14, 15, 17, 20, 26 (+16 for phone fields) |
| 17 | Weights 500, 600, 800 and 900 are requested (296 declarations) but Cairo ships 400 and 700 | `fonts/fonts.css:74-106` | **decided 4 Dec: design with 400 and 700 only** (Decisions, D2); the declarations stay until the files are next touched |
| 18 | Radius: 10 px (214 uses) and 14 px (68) are the real button and card radii, but the only token is 12 px | §1.4 | tokens `--radius-sm 8`, `--radius 10`, `--radius-lg 14`, `--radius-xl 16`, `--radius-pill 999` |
| 19 | Breakpoints: about 58 different conditions; pairs one pixel apart (600 / 601, 640 / 641, 700 / 701, 820 / 821, 999 / 1000); dashboard screens cut to "phone" at 600, 640, 700 or 999 | §1.6 | dashboard: 999 only; shop: 820 and 640 |
| 20 | Button height: MEASURED `.btn` 40.3 / 37 px, `.btn-sm` 32.8 / 30 px, round `.chip` 36.8 / 34 px in the shop at 360 px; 44 px is re-declared 366 times, context by context | `styles.css:60`, `:75`, `:308` | §1.10, P4: proposed (2026-12-04-site-study) one 44 px minimum for shop controls on phones |
| 21 | Danger button spelled three ways (`.btn-danger` text only, `.ask-danger` filled, `.na-danger` outlined) and the shop's question uses `.btn-dark` for danger | §2.1 row 6 | one outlined and one filled danger |
| 22 | Physical properties left in the shop: the editor's `.tools` has `border-right` and `.panel` `border-left`, so in Arabic the line falls on the outer edge; `text-align: left` + an RTL override; paired RTL / LTR rules | `styles.css:152`, `:186`, `:1896-1897`; `aftercare.css:101-102`; `admin-marketing.css:147` | `border-inline-end` / `-start`, `text-align: start`, `padding-inline-start` |
| 23 | Two screen-reader helper classes with different rules | `.visually-hidden` `styles.css:1590`; `.sr-only` `admin-books.css:396`, `admin-orders.css:361` | keep `.visually-hidden` |
| 24 | Class prefixes reused for different things: `st-` (statistics, staff, statement page), `pv-` (shop preview window, private preview screen), `pp-` (product page, product photos), `bk-` (kids' books, the accounts' books, backups in `admin-roles.css`), `ph-` (photo prints, books' phone rows) | file headers | new work: check the prefix is free (`grep -rn "\.xx-" public/css`) |
| 25 | Reduced motion is checked in 6 stylesheets only; the toast, spinner and card lift ignore it | §1.9 | one global reduced-motion rule |
| 26 | Loading: no shared skeleton; four ways to say "loading" | §3.8 | propose `.na-skel` rows for lists |
| 27 | Forms: no error state on the field (no red border, no `aria-invalid` style); the label pattern differs (label above in the shop, label wrapping in the dashboard); field font 14 px in the shop makes an iPhone zoom unless a page overrides it | `styles.css:85-95`; `admin-shell.css:172` | propose `[aria-invalid="true"]` field style + one message line; §1.10, P5: proposed (2026-12-04-site-study) 16 px field text on phones (MEASURED today: 14 px in the shop, 15 px in the dashboard) |
| 28 | Uppercase and letter-spacing on small labels (13 rules) have no meaning in Arabic and the dashboard undoes them one by one | `styles.css:176`, `:258`, `:273` | drop them from shared parts |
| 29 | The browser's `theme-color` `#FAFAF7` matches no token (`--bg` is `#f6f7f9`) | `index.html:15`; `admin.html:16` | set it to `--bg` (shop) and `#f3f4f7` (dashboard) |
| 30 | Inline `style=""` in pages (22 in `editor.html`, 18 in `privacy.html`, 17 in `account.html`, 16 in `guarantee.html`) and `<style>` blocks in 7 pages | `public/*.html` | move to the stylesheets when those pages are next touched |
| 31 | Comments in the CSS still say "printing houses" and «الخامات والمخزون» (the screen is now «المخزون» and «المطابع والورش») | `styles.css:809`; `admin-finance.css:2-3`; `admin-tools.css:2` | comments only, not shown to anyone; tidy when touched, and never copy the old words into a design |

---

## 6. What changed from the 34-line starter, and open questions

**Kept (checked and right):** the ten token rows and their values; phone ≤ 820 px and desk ≥ 1200 px as the editor's
breakpoints; the dashboard side menu from 1000 px; `.na-panel` in `admin-orders.css`; the two known gaps.

**Corrected:**
1. `--radius` 12 px was listed for "cards, buttons": buttons and inputs are a hard-coded 10 px (`styles.css:64`,
   `:88`); dashboard cards are 14 px. The token is used 10 times.
2. "Dark mode values: to be listed": there are none (§5 row 1).
3. "Fonts: Cairo, Tajawal, Amiri…": the interface uses Cairo (Arabic) and the system font (English) only; the other
   families are the customer's design fonts in the editor.
4. Breakpoints: 820 / 1200 are the editor's; the dashboard works at 999 / 1000, and its screens add their own cuts.
5. Where things live: `.na-card`, `.na-chip`, `.na-form`, `.na-need` are in `admin-shell.css` (the starter put
   `.na-form` with `admin-finance.css` and `.na-need` in `admin-today.js`, which only draws it); `dialog.ask-form` is in
   `styles.css:2277` with its dashboard look in `admin-orders.css:209`; toasts are in `styles.css:108` and
   `common.js:740`; "the accent button" is `.btn-primary`.
6. Added: the screen-local variable sets, the unused `.na-dialog` / `.na-toast`, the undefined variables.

**Questions for the chief of staff (each with a recommendation):**
1. **Answered 4 Dec: light only for now (Decisions, D1).** Dark mode: the checklist asks reviewers to test it, the site has none. **Recommend:** take "dark mode" out of the
   review checklist for now and ask the owner once whether he wants it; it is a large piece of work (521 raw colours
   first need tokens), not a small fix.
2. **Answered 4 Dec: 400 and 700 only (Decisions, D2).** Arabic weights: load Cairo 600 and 800, or design with 400 and 700 only? **Recommend:** design with two weights
   now (no cost, no change to the site); raise the extra weights only if a design truly needs a third level.
3. **Answered 4 Dec: yes, OK to send as a low-priority clean-up (owner's question 12).** May the proposed tokens of §1.2 and §5 row 18 (tones, radii, scrim) be sent to the main chat as one `[DESIGN]`
   clean-up request? It changes no look, only names. **Recommend:** yes, after the owner's OK to send, as a
   low-priority item, file by file, starting with the shared `admin-shell.css`.
4. The warehouse family (`.whm`) against `na-*`: **recommend** leaving «المخزن» as approved on 3 Dec, and requiring
   `na-*` for every new dashboard screen outside it.
5. **Done 4 Dec: the measured values are in this file, marked MEASURED.** Sizes here are from the source; the local site could not be started in this session. **Recommend:** the UI designer's
   first Playwright run measures `.btn`, `.na-chip`, `.na-row` and the bottom bar at 360 px in both languages and
   reports any difference, so this file can note measured values.
