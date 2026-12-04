# Reference update: record and the hint-grey spec (design-system specialist, 4 Dec 2026)

Task `2026-12-04-reference-update`. Sources: the owner's answers
(`../2026-12-04-owner-questions/owner-decisions.md`, questions 3, 6, 9), the site study's measurements
(`../2026-12-04-site-study/measurements.md`) and its QA's items D1 to D5 (`../2026-12-04-site-study/qa.md` §8).
Contrast by the WCAG 2.x relative-luminance formula, recomputed here; the site was not run and nothing in `src/`
or `public/` was changed.

## 1. What changed and why

### `docs/uiux/reference/design-system.md`

| # | Where | Change | Why |
|---|---|---|---|
| 1 | top | "Updated 4 Dec" note: what MEASURED means and where it comes from | acceptance: every value is from the code or marked as measured |
| 2 | new section "Decisions (Management, 4 Dec 2026)" | D1 light only for now (and what "stays readable on a phone set to dark" means for a design); D2 Arabic weights 400 and 700 only, with a table of what to use instead of 500, 600, 800, 900; D3 the darker hint grey is approved | owner's questions 3, 9, 6 |
| 3 | "Read this first" facts 2 and 4 | point to the decisions instead of the open questions | same |
| 4 | §1.1 `--ink-3`, `--ok`, `--warn` | measured ratios added; use counts completed (12 more `--ink-3` and 1 more `--warn` in the pages' own `<style>` blocks) | QA D4; counted with `grep` |
| 5 | §1.3 | measured text sizes at 360 px; the two-weights decision | `measurements.md` §3 |
| 6 | §1.5 | table of measured control heights, shop against dashboard; `.na-row` 12 × 12 | QA D1; `measurements.md` §1, §6 |
| 7 | §2.1 rows 1, 4, 10, 17; §2.3 rows 62, 71, 72 | measured values beside the declared ones (`.btn` 40.3 / 37; `.btn-icon` 48 × 44 where used on phones; fields; chips; bottom bar 61 px; `.na-chip` confirmed; `.na-row`) | QA D1 |
| 8 | new §1.10 "Proposed values (not in the code)" | P1 `--ink-3`, P2 `--ok`, P3 `--warn`, P4 44 px minimum for shop controls on phones, P5 16 px field text on phones; each marked "proposed (2026-12-04-site-study)" | QA D3, D4 |
| 9 | §4 rule 2 | "one `.btn-primary` per screen or dialog" → one **per decision**: one in a dialog, panel foot or form; in a list at most one per card or row. Names the two approved cases (#3, 28 Nov; plan §3.1.3, #240, 3 Dec) | QA D2: the old wording made approved screens look like faults |
| 10 | §4 rules 4, 8, 12 | measured values; rule 8 now says two weights in both languages | D1, owner's question 9 |
| 11 | §5 rows 1, 15, 17, 20, 27 | marked decided, or pointed to §1.10, with measured values | same |
| 12 | §6 questions 1, 2, 3, 5 | marked answered or done (question 3 = owner's question 12, OK to send) | so nobody asks him again |

### `docs/uiux/reference/review-checklist.md`

- "Sizes and devices": "light and dark mode on the phone" replaced by: light only for now (Management's decision,
  4 Dec 2026, with the file it is recorded in); check the page stays readable on a phone set to dark.
- "After every release": "light and dark" replaced by light, plus one look with the phone set to dark.

### Not changed, and why

- `docs/uiux/reference/standards.md:14` still says "Respect … dark mode (`prefers-color-scheme`)". It is outside
  this task's files. It now contradicts the decision (question 1 below).
- `writing-guide.md` and `brief.md` (QA D6): the UX designer's.

## 2. The hint grey: confirmed value

**`--ink-3`: `#7b8394` → `#646b7a`** (not `#697081`).

| Background | Today `#7b8394` | `#697081` | **`#646b7a`** |
|---|---|---|---|
| `#ffffff` (cards) | 3.81 | 4.96 | **5.35** |
| `#f6f7f9` (`--bg`, shop page) | 3.55 | 4.63 | **4.99** |
| `#f3f4f7` (dashboard page) | 3.46 | 4.51 | **4.86** |
| `#f5f6f8` (shaded table row) | 3.52 | 4.59 | **4.95** |
| `#eceff4` (row under the pointer) | 3.30 | 4.30 | **4.64** |
| `#eef1f6` (neutral pill) | 3.36 | 4.38 | **4.73** |
| `#fff0eb` (`--accent-soft`) | 3.43 | 4.47 | **4.82** |

`#697081` is correct on the three backgrounds it was checked on, but only by 0.008 on the dashboard page, and it
fails on the tinted surfaces the dashboard puts hint text on. `#646b7a` passes on every one, is the same hue, is
still clearly lighter than `--ink-2` (7.96:1), and is the value the 28 Nov review already showed in a specimen
(`docs/uiux/review-2026-11-28/audit/visual.md:117-118`).

## 3. Ready-to-send spec (for a `[DESIGN]` issue, after the owner's OK to send)

> **[DESIGN] Darker grey for small hint text (`--ink-3`)**
>
> Management approved a darker grey for small hint text on 4 Dec 2026. The grey used today is too pale to read
> comfortably and fails the contrast standard (WCAG 2.2 AA, 4.5:1) on every background.
>
> **Change (one token):** `public/css/styles.css:4`
> `--ink-3: #7b8394;` → `--ink-3: #646b7a;`
>
> **Contrast (WCAG formula), before → after:** on white 3.81 → 5.35; on the shop page `#f6f7f9` 3.55 → 4.99; on
> the dashboard page `#f3f4f7` 3.46 → 4.86; on shaded rows `#f5f6f8` 3.52 → 4.95; on a row under the pointer
> `#eceff4` 3.30 → 4.64; on the neutral pill `#eef1f6` 3.36 → 4.73; on `--accent-soft` `#fff0eb` 3.43 → 4.82.
>
> **Places affected by the token alone:** 127 `var(--ink-3)` in 22 stylesheets (most: `styles.css` 40,
> `admin-shell.css` 9, `review.css` 7, `proof.css` 7, `help.css` 6, `admin-products.css` 6) and 12 in the
> `<style>` blocks of `admin.html`, `cart.html` and `invoice.html`. 113 are text or icons (hints, table headings,
> captions, prices per piece, search icons); 14 are borders or lines (hover borders, two chevrons, one dashed
> box), which become one step darker. No class names change.
>
> **Same grey written raw: make these `var(--ink-3)` in the same change** (otherwise they stay pale):
> `admin-books.css:94`, `:129`, `:141`, `:163`, `:215`, `:284`, `:331`, `:372`; `admin-stats.css:90`, `:118`,
> `:143`, `:151`, `:152`; and `--st-soft` in `admin-stats.css:2` and `admin-marketing.css:6`.
>
> **One rule to fix separately in the same change:** `.fin-dir.wait` (`admin-finance.css:44`) is hint grey on
> `#e4e7ec`: 4.32:1 even with the new value. Its text should be `var(--ink-2)` (6.42:1).
>
> **Excluded (leave as they are):** the chevron border `styles.css:2094` and the drawing guide line
> `admin-products.css:292` (raw `#7b8394`, not text); the warehouse's own placeholder greys
> (`admin-warehouse-count.css:13`, `admin-warehouse-in.css:19`, `admin-warehouse-places.css:30`); the
> zero-count Production filters `#9b9fa8` and disabled buttons (not on this token).
>
> **Checked, nothing to exclude:** the one placeholder on the token (`admin-accounts.css:13`, becomes 5.35:1,
> typed text is 17.41:1); the off, sold-out, cancelled and waiting states on the token (`styles.css:1506`,
> `:1510`, `:2155`; `admin-roles.css:84-85`, `:133`; `admin-gifts.css:44-46`; `admin-shell.css:73`;
> `admin-finance.css:25`; `aftercare.css:22-26`; `help.css:68`): each has a second sign (a line through, a dashed
> border, an empty dot), so it still reads as off.
>
> **How to check:** product page, cart and checkout at 360 px in Arabic and English; «اليوم», «كل الطلبات» and
> «الحسابات» at 360 and 1366 px; a sold-out size; the order page's waiting steps. Light only (decision of 4 Dec).

Before it is sent: the UI designer's before / after of the product page and the cart should be redrawn with
`#646b7a` if it was drawn with `#697081` (the two differ by a small step; question 2 below).

## 4. Other proposals written into `design-system.md` §1.10 (not for sending yet)

| | Token or rule | Today | Proposed | Ratios (white / `#f6f7f9` / `#f3f4f7` / tint) |
|---|---|---|---|---|
| P2 | `--ok` | `#138a4a` | `#0e7d42` | 4.41 / 4.11 / 4.01 / 3.89 on `#e3f5ea` → **5.21 / 4.86 / 4.74 / 4.59** |
| P3 | `--warn` | `#b26b00` | `#8a5300` (already in the code as `--rd-warn`, `--pm-warn`, `--up-warn`) | 4.20 / 3.92 / 3.82 / 3.86 on `#fff4e0` → **6.33 / 5.90 / 5.76 / 5.81** |
| P4 | shop controls on phones (`.btn`, `.btn-sm`, `.chip`, fields; ≤ 820 px) | 40.3 / 37, 32.8 / 30, 36.8 / 34, 40.3 / 37 px (MEASURED) | `min-height: 44px` once; `min-width: 44px` for the narrow ones | |
| P5 | shop field text on phones | 14 px (MEASURED) | 16 px once | |

P2 and P3 change a look slightly, so they need a picture and his yes. P4 and P5 restore the 44 px rule and stop
the iPhone's zoom; the cart's rows get a little taller, which the UI designer should show at 360 px.

## 5. Questions for the chief of staff

1. `standards.md:14` still asks to respect "dark mode (`prefers-color-scheme`)". **Recommend:** change it to
   "light only for now (Management, 4 Dec 2026); pages stay light and readable on a phone set to dark", by
   whoever owns that file.
2. The owner's yes was to "a darker grey (proposed `#697081`, awaiting the specialist's confirmation)". The
   confirmed value is one small step darker. **Recommend:** no new question to him; show `#646b7a` in the
   before / after he sees with the request to send, and say in one line that it is the confirmed value.
3. Send `--ok` and `--warn` with the grey, or separately? **Recommend:** one picture for all three (they are the
   same finding, top 15 item 6), but only the grey is approved today, so the issue carries the grey alone unless
   he says yes to the other two on that picture.
4. The dashboard's fields are 15 px, so an iPhone zooms there too. **Recommend:** add the dashboard to P5
   (16 px at ≤ 999 px) when P4 and P5 are shown to him; it is one line and changes no layout.
