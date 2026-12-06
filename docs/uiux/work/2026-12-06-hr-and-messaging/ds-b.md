# Design-system pass: team messaging (#384 part B), in the dashboard

Task 2026-12-06-hr-and-messaging, screens B1 to B14 of `ux-spec-b.md` (rulings 2, 3 and 5 applied). Light only: the dashboard has no dark theme (the only `data-theme="dark"` rules are inside the photo-product dialogs, `admin-photo-product.css:14`, `:102`), so there is no dark value to give and none is proposed. Arabic 400 / 700 (Cairo), phone 360 first, then 320. Nothing here is a screen and nothing in `src/` or `public/` was touched.

Read: the spec, rulings, owner answers, study B, `today-sheet-b.png` and `img/today-b-*.png`, `../2026-12-06-report-button/ds.md`, `styles.css:1-47`, `admin-shell.css`, `admin-orders.css:1-60` and `:115`, `admin-finance.css:220-232`, `admin-problems.css:76-90`, `admin-activity.css`, `admin.js` (`BADGES` 446, `badgeOf` 462, `drawBar` 503, `openSheet` 533, `openPanel` 2711, order notes 3778-3784), `admin-today.js:227` and `:320`, `admin-house-jobs.js:921-981`, `admin-problems.js:217-228` and `:410-425`.
Contrast numbers below were computed with the WCAG formula from the values in `styles.css`; "grey on white" style shorthand is spelled out each time.

## 0. Short answer

- **New parts (8, all small):** N1 `na-msg` (the shared bubble of #386, extended), N2 `na-composer`, N3 the fixed line as three **tones of the existing `.na-note`** (a modifier, not a part), N4 `na-div` (day and «جديد» divider), N5 `na-mention` chip (the picker reuses `.na-res`), N6 `na-file` tile (photo, PDF, removed), N7 `na-ref` order card, N8 three tiny shared modifiers (`.na-row.go`, `.na-avatar.lg`, the two-column chat layout). The «اتشافت» mark, the hidden-message row and the sending / failed states are **states of N1**, not parts.
- **Everything else exists:** `.na-panel`, `dialog.fin-sheet`, `.na-sheet`, `.na-chips`, `.na-find`, `.na-row`, `.na-tag`, `.na-badge`, `.na-need`, `.na-note`, `.na-empty`, `.na-zoom`, `.al-select`, `.al-older`, `POD.ask`, `POD.toast`.
- **Private versus customer thread:** the fixed line differs in **tint, icon and word together** (colour alone is never enough: the tints are only 1.06 to 1.10:1 against the page). Section 3.
- **Two known gaps to fix on these screens:** `.btn-icon` is 36 px (`styles.css:110`), the field border `--line` is 1.25:1 on white. Sections 2 (N2) and 6.

## 1. Tokens to use (all exist in `styles.css:1-47`)

| Need | Token / value | Where it is used here |
|---|---|---|
| Text, hints, times | `--ink` `#171a21`, `--ink-2` `#4a5160` (7.96:1 on white), `--ink-3` `#646b7a` (5.35 on white, 4.81 on `#f1f3f6`, 4.99 on the panel `#f6f7f9`) | names, times, `small`, placeholders |
| Our side bubble | `--accent-soft` `#fff0eb`, text `--ink` (15.68:1) | `na-msg.own` (B1 as #386 draws it) |
| Their bubble | `#f1f3f6` raw grey (known gap, already used by `.prb-msg`, `.na-shot`) | `na-msg` |
| News | `--accent` `#ca3d1a` fill, white text (5.01:1): `.na-badge` | counts, row badge, «جديد» |
| Chosen / me | `--ink` fill, white text (17.41:1): the `.na-chip.on` look | mention of me, chosen segment |
| Tones for lines and chips | `--tone-info-bg/-ink` `#e7ecff / #1f3a8a` (8.79:1), `--tone-review-bg/-ink` `#f3e8ff / #6b2fb3` (6.63:1), `--tone-warn-note / -ink` `#fff8e6 / #6b4a00` (7.61:1), `--tone-bad-note / -ink` `#fde9e6 / #9b1c12` (7.00:1), `--tone-ok-*` | N3, failed message, push states |
| Neutral note | `.na-note` `#eceef3` / `--ink-2` (6.86:1) | the «الإدارة تقدر تقرا» line |
| Page, panel, line | `--bg-admin` `#f3f4f7`, panel `#f6f7f9` (raw, `admin-orders.css:9`), `--line` `#e3e6ec` | |
| Radius | 12 px bubble (as `.prb-msg`), 10 px fields and notes, 14 px cards and lists, 999 pill (`--radius-pill`) | |
| Type | 14.5 / 1.55 message text (as `.prb-msg p`), 15.5 / 700 names in rows (`.na-row b`), 13.5 `small`, 12.5 times (`.prb-msg-who small`), 13 tags. **16 px in the composer, the find boxes of B2 and B4 and the notes box** (an iPhone zooms under 16; design-system P5) | |
| Spacing | 8 gap between bubbles (`.prb-notes`), 12 between sections, 16 panel padding (`.na-panel-body`), 8 and 12 inside bubbles | |
| Breakpoints | phone up to 999 px (the shell's own line: `admin-shell.css:116`), computer from 1000 px; the brief's 820 / 1200 are not used by the dashboard | |
| Layers | `.na-panel` 41 over its scrim 40, `.na-sheet` 42, `.na-dialog` 45, toast 50, `.na-zoom` 60 | the chat layer is a panel (41); a photo opens at 60 over it |

No new token is proposed. Four raw values stay known gaps and are named, not fixed: `#f1f3f6` (their bubble), `#f6f7f9` (panel), `#c9ced8` (dashed border of `.na-empty`), `#d5d9e0` (sheet grab).

## 2. Screen by screen (existing parts first)

| # | Built from (file:line) | New | Notes |
|---|---|---|---|
| B1 «المزيد» and «اليوم» | **Entry:** a new first child of `#na-nav` (`admin.html`, the sheet reads `#na-nav > *`, `admin.js:538`), `.na-link` (`admin-shell.css:25`, 48 px in the sheet `:128`) + `.na-badge` at the end (`:30`); a new id in `BADGES` (`admin.js:446`). **Count on «المزيد»:** `.na-badge` on `[data-more]` (relative, `:123`, badge `:125`), the same part as #386, summed in the build (`badgeOf`, `admin.js:462`). **Card:** `.na-need` (`admin-shell.css:70-76`, built at `admin-today.js:320`): `.n` the count, `b` «رسايل مستنياك», `small` «اتذكرت في…». Normal look `''`; `.urgent` only while a mention waits | none | Computer: ruling 5 point 1 puts «الرسايل» second, right under «اليوم», as `.na-link` first in its own place. The sheet says so under "Decided for you". At zero the card is simply left out of `list` (the zero cards fold into the «كله تمام» line, `admin-today.js:339`: leave it out of that line too, as spec rule 4 says) |
| B2 list, full | `#tab-messages` title; `.na-toolbar` + `.na-find` (`:149-152`) + `.na-chips` with `small` counts (`:155-158`, 44 px on phones `:190`); `.na-main` button «محادثة جديدة» (`:153`, full width on phones `:189`); rows = `.na-list > .na-row` (`:159-164`) with `.na-avatar` (`:34`), name `b` + role `.na-tag`, last line `small`, time `small`, `.na-badge` for news; the push card = `.na-note` + `.btn` | `.na-row.go`, `.na-avatar.lg` (N8) | Row is a `<button>`: today only `#tab-problems .prb-row` (`admin-problems.css:17`) is, and it is scoped. Names and last line cut with an ellipsis in a `<bdi>` (the `.na-latest .row small > bdi` rule, `admin-shell.css:103`). The «خاصة» tag = `.na-tag` with the review tone (N3). «(سيب الشغل)» row: `color: var(--ink-2)` and the name, never `opacity` (opacity .5 drops ink-2 to 3.2:1) |
| B3 list, empty | `.na-empty` (`:169-170`) with `b`, one line, `.btn` `.na-main`; `.na-loading` (`:112`); error `.na-note.bad` + «جرّب تاني» `.btn` | none | as `#386` R8 |
| B4 new chat | `dialog.fin-dlg.fin-sheet` (`admin-finance.css:220-232`: full height on a phone, 620 px side sheet on a computer, head with ✕ 44, scrolling body, foot): two segments as two `.na-chip` in a `role="tablist"`, `.na-find`, people grouped under `.na-group`-style headings (`:24`, 12 px 700 `--ink-3`: 4.81 on white, keep), each person = `.na-row.go`; «موجودة» = `.na-tag` | none | The spec says `.na-sheet` or `fin-sheet`: use `fin-sheet` (a search field and 40 people want the whole height above the keyboard; `.na-sheet` stops at 82 vh). Same part as #386's form |
| B5 one-to-one | **Phone:** `.na-panel` (`admin-orders.css:9-15`, full screen under 620 px) opened like `#prb-panel` (`admin-problems.js:410-425`, scrim 40, `POD.backStep` as `admin.js:2714`). Head = `.na-panel-head` with ✕ `.na-x` (44) and the avatar, name, role tag, «تفاصيل» `.btn.btn-sm` (44 on phones). Fixed line = N3. Body = `.na-panel-body` scrolling, `ul` of N1 bubbles with N4 dividers. Foot = the `.na-actions` slot (`admin-orders.css:21-23`: border-top, safe-area padding) holding N2 | N1, N2, N3, N4, N5, N6, N7 | Back closes the open layer first, then the chat, then the list (`POD.backStep`). «تفاصيل» sheet = `.na-sheet`/`fin-sheet` with `dl.spec` (`admin-orders.css:49`) for members and `p.muted.small` for `msg.keep` |
| B6 with an owner | B5 with the private tone of N3 and the lock icon | none | same bubbles, no extra tint on the screen (section 3) |
| B7 team chat | B5; sender line of each bubble (name `b` + role `small`) as `.prb-msg-who` (`admin-problems.css:79`) lifted into N1; members count `.na-tag`; PDF tile N6; mention chip N5 | none | A person shows the main role only (rule 13) |
| B8 notes on an order | **Short line in the panel:** a `.na-card` (`:94`) holding one `button.na-row.go` (44 px+, chevron, `small` «١ جديدة» as `.na-badge` with the word). Placed under the status tags, above the long spec (the old `ord-notes-box`, `admin.js:3778`, goes). **Thread:** a second `.na-panel` on top (z 41, scrim 40) or `fin-sheet`: the same part as B5 with N3 «team» tone. «@» opens `.na-results` (`:47`) with `.na-res` rows (`:49`) | N5 | Phone: Back closes the thread layer, then the order (`POD.backStep` is stackable, `admin.js:2714`: check it stacks two). The old line `.ord-notes-box input` (`admin-orders.css:93`) is the model for 44 px but its input is 15 px: 16 here |
| B9 notes on a job | Same as B8. Short line above «اللي حصل» (`hj.log`, `admin-house-jobs.js:468`); the button «اكتب ملاحظة» (`:981`) opens the layer instead of `o.ask` (`:921`) | none | The first message of old lines: N1 with no menu and no «اتشافت» |
| B10 leave thread | Same layer, N3 with the team tone but the words of rule 21; no attach button, no «@» | none | In `.na-form`-free composer: N2 with the attach and «طلب» buttons not drawn. Part A's «الموافقات» card holds the short line |
| B11 hiding | One action sheet on the author's own bubble (`.na-sheet` with one `.na-link` «اخفي الرسالة» and one «سيبها»), then `POD.ask` (the `dialog.ask-form`, `styles.css:2331`; question and two buttons) for the one-time confirm. Three views = three states of N1 | N1 states | Tap on the author's own bubble opens the sheet (no per-bubble ⋯ button: it would not fit beside an 88 % bubble at 320). Computer: a ⋯ `.btn.btn-icon` 44 px shown on hover and focus in the sender line |
| B12 notices | Row `.na-link[data-sheet="push"]` at the account end of «المزيد» (next to #386's two rows, `ds.md` R2); the sheet = `.na-sheet`; state line = `.na-note` (ok / warn / bad / plain); one `.btn.btn-primary`; the three iPhone steps = `ol` 14.5; success `POD.toast` (`.na-toast`, `admin-shell.css:185`); the card on B2 = `.na-note` + `.btn` | none | Six states each have the words of rule 26, and the tone helps only: on = `.na-note.ok`, blocked = `.na-note.bad`, iPhone = `.na-note.warn`, not asked / off / unsupported = plain `.na-note` |
| B13 «كل المحادثات» (1366) | Menu entry `.na-link` in `#na-nav` after `activity` (as «بلاغات الفريق» of #386, `ds.md` R11); toolbar `.na-toolbar` + `select.al-select` (`admin-activity.css:11`, options as `peopleOptions()`) + `.na-chips`; rows `.na-row.go` with both names (`msg.all.between`); the reading pane = the chat layout (N8) without N2; the line is a neutral N3 «القراية من هنا…» | none | Empty `.na-empty`, no match `.na-empty` + «شيل الفلاتر» `.btn`. Hidden text: N1 hidden state, Management view |
| B14 chats (1366) | `.msg-cols` two-column grid (N8), modelled on `#tab-problems .prb-cols` (`admin-problems.css:13-14`: `minmax(0,1fr) minmax(0,1.2fr)`, here `minmax(300px,380px) minmax(0,1fr)`) with the open chat in a column, not in a panel | N8 | Escape leaves the chat; Enter sends, Shift+Enter a new line; the 44 px rule relaxes to 36 on chips only (`.na-chip` today, `:156`) |

## 3. Which tint tells a private team thread from the customer thread

Today «مشاكل العملاء» shows the shop's words in `--accent-soft` and says «هيظهر للعميل» as a plain `.hint` (13 px, `--ink-2`, `admin-problems.css:84`): no tint at all on the warning. A team thread built from the same bubble would look the same, so the fixed line carries the difference. Proposed: one modifier family on `.na-note` (a bar of one line, `position: sticky` under the head, never closeable, icon 18 px + words, `border-inline-start: 4px solid` in the tone's ink):

| Line | Tone (existing tokens) | Icon | Words (spec) | Text on tint | Bar and icon on panel `#f6f7f9` |
|---|---|---|---|---|---|
| Customer sees this (today's «مشاكل العملاء», recommended to match) | warn: `#fff8e6` / `#6b4a00` | eye | «هيظهر للعميل» | 7.61:1 | `#6b4a00` 7.52:1 |
| Management can read this (every chat except an owner's, and team chats) | neutral: `#eceef3` / `#4a5160` | eye | «الإدارة تقدر تقرا المحادثة دي.» | 6.86:1 | `#4a5160` 7.43:1 |
| Team only (notes on an order, job; B8, B9, B10) | info: `#e7ecff` / `#1f3a8a` | two people | «اللي يقدر يفتح الطلب ده يشوف…» | 8.79:1 | `#1f3a8a` 9.65:1 |
| Private (a chat with an owner, B6) | review: `#f3e8ff` / `#6b2fb3` | lock | «المحادثة دي خاصة بينك وبين…» | 6.63:1 | `#6b2fb3` 7.30:1 |

- **Why these:** every pair already exists as a token (`--tone-*`), so no new colour; amber stays "this leaves the building" (the customer, as `.na-note.warn` already means "careful"); blue means information for the team; purple is the only tone no chat part uses elsewhere, and it is the rarest line, so a lock plus purple is hard to confuse.
- **The tints alone are not enough** (measured against the page: info 1.07:1, review 1.07:1, neutral 1.06:1, warn 1.01 on the panel). Meaning is carried by icon, the first words of the line and the 4 px bar (3:1 for non-text is met by 7:1 and more). Blue against purple is the weakest pair for colour blindness, which is why the icons differ and the words begin differently.
- **Bubbles do not change tint:** our side is `--accent-soft` in every thread (B1 and #386 already use it for "our side"); only the line says whose eyes. Recommended: the customer thread's line is moved from a grey hint to the warn tone, in the same sticky place, so both lines sit where the person looks first (open point 1).
- **Contrast of the rest:** names and times in `--ink-2` on `#f1f3f6` 7.16:1, on `--accent-soft` 7.17:1; times in `--ink-3` pass only on white-ish grounds (4.81:1 on `#f1f3f6`, 4.82:1 on `--accent-soft`, 4.54:1 on `#e7ecff`): keep times in `--ink-2`. The «جديد» divider text `--accent` is 4.67:1 on the panel `#f6f7f9` (13 px / 700: passes 4.5, with no room to spare, so no lighter tint under it).

## 4. New parts, in full

All proposed (task 2026-12-06-hr-and-messaging), built by the main chat after approval; names use the `na-` family; all rules `inset-inline` / `margin-inline` (no left or right), so right to left and left to right mirror without a second rule.

**N1. `na-msg` (the message bubble). Shared with #386 (B1 of the report button).**
The rules of `.prb-msg` (`admin-problems.css:76-80`) written without `#tab-problems, #prb-panel`: `ul.na-msgs` (`display: grid; gap: 8px`), `li.na-msg` (r12, padding 8 x 12, `#f1f3f6`, `max-width: 88%`, `justify-self: start`), `.na-msg.own` (`--accent-soft`, `justify-self: end`; the old `.shop` is renamed `.own` in the build; #386 draws it the same), `.na-msg-who` (name `b` + `small` time, 12.5, `--ink-2`), `p` 14.5 / 1.55 `pre-wrap`, `overflow-wrap: anywhere`, `dir="auto"`. «مشاكل العملاء» switches to it (the main chat's job, with #386).
States (modifiers, no new part): `.is-sending` (grey `#e9ecf1`, `--ink-2` 6.72:1, `small` «بنبعت…»); `.is-failed` (`--tone-bad-note`, 1 px `--tone-bad-line`, ink 7.00:1, with «الرسالة ماتبعتتش.» and two 44 px `.link-btn`s «جرّب تاني» / «سيبها»); `.is-hid` placeholder (no fill, 1 px dashed `--ink-3` 4.81:1, `--ink-2` text «تم إخفاء رسالة», eye-off icon); `.is-hid.mine` (the text in `--ink-2`, not faded with opacity, plus a `.na-tag` «مخفية»); `.is-hid.mgmt` (as mine plus a `small` line «اتخفت بواسطة…»); `.na-msg-seen` (a `small` line at the inline end under the last seen message, 12.5 `--ink-2`, «اتشافت ٢:١٥ م»: so «اتشافت» is a state, not a part); removed file: N6. **Rule:** dimmed means a different colour, never `opacity` (opacity .5 on `--ink-2` gives 3.2:1).
Direction: `justify-self: start` is the page's start side in both directions, so Arabic puts "theirs" at the right and English at the left with no extra rule.

**N2. `na-composer` (the writing foot).**
Lives in the `.na-actions` slot of `.na-panel` (`admin-orders.css:21`: border-top, safe-area padding `env(safe-area-inset-bottom)`) and as the foot of the computer pane. One row at every width: `[+ 44 x 44] [textarea] [ابعت 72 x 44]`, textarea `min-height: 44px; max-height: 120px; font-size: 16px; border: 1px solid var(--ink-3)` (the usual `--line` border is 1.25:1 on white and fails the 3:1 for a field edge; known gap in `.na-form input`, `admin-shell.css:175`, only the composer is fixed here), grows to about 5 lines. The `+` opens a two-row list with the existing `.na-results` / `.na-res` look (`admin-shell.css:47-54`) drawn upward: «ضيف صورة أو ملف» (a hidden `input[type=file][accept="image/*,application/pdf"][multiple]`, as `admin-warehouse-in.js:337`) and «طلب». Pending files sit above the row as N6 chips with a ✕ 44. The hint «متكتبش أرقام…» = `.hint` (13, `--ink-2`) under the row, wraps to two lines at 320. States: empty (send disabled, `opacity .5` as `.btn[disabled]` is the dashboard's existing rule), sending, error (a `.na-note.bad` line above the row, text and files kept), offline (`.na-note.warn` line with `msg.offline`), too long (the counter «٩٨٠ / ١٠٠٠» in `<bdi dir="ltr">`, as #386), left person (the row is replaced by the `msg.line.left` note), read only («كل المحادثات»: not drawn). Enter: send on a computer, new line on a phone (set by width, not by guessing the keyboard).
Why the tools collapse into `+`: two extra 44 px buttons leave a 132 px box at 320 (section 6). Open point 2.

**N3. The fixed line.** Tones of `.na-note` (`admin-shell.css:167-168` already has `.warn`, `.ok`, `.bad`): add `.read` (neutral, today's plain `.na-note`), `.team` (info), `.priv` (review), each with `display: flex; gap: 8px; align-items: flex-start`, icon 18 px, `border-inline-start: 4px solid`, `position: sticky; top: 0`. Section 3 has the values.

**N4. `na-div` (divider).** One part, two looks. Day: a centred `small` 13 px `--ink-2` label (`النهارده`, `إمبارح`, a date by `POD.date`) between two 1 px `--line` rules. New: the same with the label in `--accent` 700 and the rules in `--accent`, the words from `msg.divider.*`; a floating jump pill (`.btn.btn-sm`, 44, «↓ ٣ رسايل جديدة») appears when the divider is off screen and goes when it is reached. `role="separator"`; the chat opens scrolled to the divider (scrollIntoView with the sticky line's height as offset).

**N5. `na-mention` (chip).** Inline `<bdi class="na-mention">@الحسابات</bdi>`: `--tone-info-bg` pill, `--tone-info-ink` text (8.79:1), padding 0 6px, r999, 700. A mention of me: `--ink` fill, white text (17.41:1, the chosen-chip look). In the composer the chip is inserted as text with a hidden id; the picker is `.na-results` above the box (`bottom: 100%` instead of `top: 50px`), rows `.na-res` (44), name + role `small`; "nobody can open this" is `.na-none` (`admin-shell.css:59`). An orphan chip (person left) stays as text in `--ink-2`.

**N6. `na-file` (tile).** Photo: a button, 120 x 120 (96 at 320), r10, `object-fit: cover`, `#f1f3f6`, opens `.na-zoom` (`admin-orders.css:115`, opener `admin.js:3246`), as `.na-shot button` (`:32`) but square. PDF: `a.na-file` 56 px high, grid `auto 1fr`: PDF icon 28 px, name `b` 14.5 (one line, `<bdi dir="auto">` with ellipsis), size `small` `--ink-2` via `.na-sku` (LTR isolated, `admin-orders.css:578`). Removed after 90 days: no button, dashed 1 px `--ink-3`, `--ink-2` text «الصورة اتشالت بعد ٩٠ يوم», 56 px high (same height as a PDF tile so the list does not jump). Alt text for photos: the file name only (no invented description).

**N7. `na-ref` (order link card).** `button.na-ref` (or `span` when the reader has no right), 44 px high, r10, 1 px `--line` border, white fill, order icon 18, «طلب» + `<bdi dir="ltr">POD-1007</bdi>` in `.na-sku`. No amount, no name. A reader without `orders.view`: a plain `span` in `--ink-2` with no border, and the tap does nothing (`msg.order.noRight` only on a tap of a real card). Opens the order by `openPanel('order', id)` (`admin.js:2711`).

**N8. Three shared modifiers.** `.na-row.go` (a `<button>`: width 100%, border 0, background `#fff`, text-align start, hover `--bg-admin`, focus 2 px accent), `.na-avatar.lg` (44 x 44, 17 px type; `.na-avatar` is 36 at `:34`), `.msg-cols` (two columns from 1000 px, one below it, chat pane `height: calc(100vh - 140px)` with the foot pinned, as `#tab-problems .prb-cols`).

## 5. What is shared

| With | Parts |
|---|---|
| **#386 (report button)** | N1 `na-msg` (its B1; build once, #386 first); the count on `[data-more]` and its `badgeOf` sum; the two-row account end of «المزيد» (push row goes beside them); `dialog.fin-sheet` as the form; `.al-select` + `.na-chips` + `.na-row.go` for Management's list (R11 and B13 are the same screen shape); the report thread later becomes a chat thread with «الدعم الفني», using N1, N2, N3 (the team tone) |
| **Part A (HR, `ux-spec-a.md`)** | `.na-avatar.lg` and `.na-row.go` (A1's person rows); the leave request's short line + thread (A7 «الموافقات», A6 «إجازاتي» tab: B10 = N1, N2 without attach, N3 team tone); `.na-chips` with counts; `.na-card`, `fin-sheet` for person and settings sheets; the «no right» line; the same «left the team» word «(سيب الشغل)» (A11 sets it, B2 and B4 read it); the `.na-need` card pattern (A10 and B1) |
| **Neither** | N2, N4 to N7: the composer, the divider, the mention, the file tile and the order card are only used by messaging |

## 6. Touch sizes (44 px) and 320 wide

| Control | Height x width | Source |
|---|---|---|
| Rows (list, people, picker) | 56 min x full (avatar 44 + 12 padding) | `.na-row.go` |
| Chips and the two segments | 44 on phones | `admin-shell.css:190` |
| `+`, send, ✕, «تفاصيل», jump pill | 44 x 44 min (send 72 x 44) | N2, `.na-x` `admin-orders.css:14` |
| Order card, short line in a panel, PDF tile | 44 min, 56 for the PDF tile | N7, N6 |
| Tap on own bubble (opens the action sheet) | the bubble, 58 min with the sender line | N1 |
| `.btn-icon` on a computer (⋯) | **36 today** (`styles.css:110`): set `min-width/min-height: 44px` for this use (the same fix as #386 R1) | |
| Fields | 16 px type, 44 min | N2, B2, B4 |

At 320 (content width 288 inside the panel's 16 padding): bubble max 88 % = 253 px; the composer box is 288 - 44 - 72 - 16 gaps = **156 px** (a two-button version would be 112 px: too narrow, which is why the tools sit behind `+`); photo tiles 96 px, three of them fit in a row (3 x 96 + 16 = 304: **no**, two fit; they wrap to a second row); the chats list row: avatar 44, name 1 line with an ellipsis, badge and time stacked at the end (the time drops under the badge below 340 px); chips scroll sideways (`:190`); the head: ✕ 44 + avatar 36 + name (ellipsis) + «تفاصيل» as an icon-only 44 button below 340 (aria-label keeps the word). The heights: a 320 x 568 phone with the keyboard open leaves about 300 px: head 56 + line 44 + composer about 76 (no hint while the box has focus) leaves about 120 px of messages. Needs a real phone before the picture is final (as #386 ds.md item 4: add `interactive-widget=resizes-content` to the viewport of `admin.html`, which has none today).
Colour never alone: unread is the number badge and the bold name; failed is the red note and the words; hidden is the words and the tag.

## 7. Direction and digits

Counts, times and dates in the page's digits (`POD.num`, `POD.date`, Cairo time). Names, roles, file names, text and order numbers inside `<bdi dir="auto">`; order numbers and sizes `dir="ltr"` in `.na-sku`. A message with Latin words inside Arabic keeps its own flow (`dir="auto"` per `p`). Bubbles, dividers, badges and the composer row use `inset-inline`, `margin-inline`, `justify-self: start / end`, so nothing is mirrored by hand; icons that point (chevron, back, the jump arrow) are mirrored with `[dir=rtl]` the way `.na-allgood .chev` does not need (it rotates, `:86`): use the shell's existing back and chevron icons. The emergency login reads «الإدارة (دخول الطوارئ)» (`me.emergencyName`), not a person's chip.

## 8. Where the spec meets the existing code (with a fix for each)

1. **`prb-*` rules are scoped to `#tab-problems, #prb-panel`** (`admin-problems.css:76-90`), as are the row and reply rules: nothing here can borrow them yet. Fix: N1 and N8 are written unscoped; «مشاكل العملاء» is moved onto them, never the other way round.
2. **The panel stacking.** A thread on an order opens over an order panel which is already over the list (two `.na-panel`s). `#na-panel` and `#prb-panel` are separate ids with their own closers (`admin.js:2733`, `admin-problems.js:415`) and the Escape handler skips when another layer is open (`admin.js:2810`). Fix: one more id, `#msg-panel`, z-index 43 (above panel 41 and its scrim 40, below `.na-sheet` 42? No: the sheet must stay above, so the sheet is 42 and this layer 41 with its scrim 40, the same as every panel, and the order panel is hidden while the thread is open). Build note; the chosen way is open point 3.
3. **`.btn-icon` is 36** and **the field border is 1.25:1** (above).
4. **Fields are 15 px** in `.na-find input`, `.na-form` and `.na-search` (`admin-shell.css:41, 151, 175`): 16 px only on these screens' own fields.
5. **No part for a chat list row** exists (see N8), and the **order notes box** (`admin.js:3778`, `ord.notes`) and the **job's note form** (`admin-house-jobs.js:921`) are replaced, not restyled.
6. **Notes of the old model** show the login word «owner» (`study-b.md` 2.1); the thread uses `whoName` (`admin.js:3470`).
7. **The shell's phone bar does not change** (`#293`, spec rule 1): nothing in this file touches `drawBar` (`admin.js:503`).

## 9. Open points for the chief of staff (with my recommendation)

1. **Match the customer thread's line (section 3).** The spec does not touch «مشاكل العملاء», but it is the thing the private lines are told apart from. Recommend: when N1 and N3 are built, move «هيظهر للعميل» from a grey hint to the amber line, sticky under the head; no new words. If Management would rather not touch that screen, the team lines still work (they differ in tone, icon and words), so nothing blocks.
2. **Composer buttons (N2).** Recommend one row with `+` (photo or file, order) at every width, send keeps its word. The spec draws the two tools as separate buttons: at 360 they leave a 132 px box; at 320, 112. If the owner prefers them visible, use a second row only at 361 px and wider.
3. **How a thread opens over an order or job panel (B8, B9, B10).** Recommend: a layer on top that hides the panel under it, Back returns to the panel (the panel keeps its scroll); the alternative, an in-panel section, was ruled out in the spec (rule 2).
4. **Tap on own bubble versus a ⋯ button (B11).** Recommend the tap (a bubble sized to its words cannot carry a 44 px button at 320); a computer shows ⋯ on hover and focus. Needs a line in the chat's details («اضغط على رسالتك عشان تخفيها») if people miss it: a UX word, not mine.
5. **`na-msg` build order.** Recommend #386 builds N1 first (it needs it for the answer thread) and #384 follows; if #384 is first, it builds N1 and #386 reuses it. One build, two uses, either way.
6. **Part A and B share two modifiers** (`.na-row.go`, `.na-avatar.lg`). Recommend the main chat builds them once, in `admin-shell.css`, with the first of the two parts to be built.
7. **The dim of «(سيب الشغل)» rows and hidden messages is a colour, not opacity.** Recommend writing that as a rule in `design-system.md` §4 once approved (QA will check it on the pictures).

## 10. To add to `design-system.md` later (not done; this file is the source)

N1 to N8 as "proposed (task 2026-12-06-hr-and-messaging)"; N3 as the fourth to sixth tones of `.na-note`; the rule "dimmed is a colour, never opacity" (usage rule); the field-border 1.25:1 gap in §5; `.btn-icon` 36 px in §5 row 20; that `.al-older`, `.al-select`, `.na-results` and `POD.backStep` stack are reused here.
