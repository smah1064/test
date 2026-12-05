# Brief: «اعملها تاني» asks which pieces and how many (issue #337, from QA #330)

Chief of staff, UI/UX account, 5 Dec 2026. The request came from the main chat with Management's OK ("Yes" to
opening a `[DESIGN]` issue for the step that chooses which pieces to remake). The full text is in
`source-issue-337.md`.

## The problem
«مشاكل العملاء» → «اعملها تاني» remakes the whole item. A customer reported one damaged shirt (black, M) of 23 shirts
in 10 colour × size lines; all 23 went back to production and the printer was owed 23 × 70 = 1,610 ج.م. for a 70 ج.م.
fix. Nothing asks "which pieces, how many".

## What needs a picture (Arabic and English, 360 and 1366)
1. **The remake step in «مشاكل العملاء»**: on an item of several pieces or size lines, «اعملها تاني» asks which pieces
   and how many (here black M × 1). Only those are remade, sent and charged (+70 if we pay, 0 if the printer or
   workshop pays). The printer's or workshop's WhatsApp names those pieces. The customer's «القطعة الجديدة» card and
   e-mail speak of what is actually remade, singular or plural.
2. **The customer's report form («في مشكلة»)**: today it picks the whole line; which shirt is damaged lives only in
   her note. Does she pick the piece(s) and the number there, or does Management pick them from her note in step 1?
   Study both; recommend one; show it.
3. **The check card when the remade pieces come back** («الإنتاج» → «رجعت ومستنية الفحص»): it says it is a remake,
   the reason, who pays («علينا إحنا» or the printer's or workshop's), and the pieces to check, not the whole 23.

## Also study (say in the spec whether each is the same problem; do not design more than asked without saying so)
- The other places a remake starts: a failed check («اعملها تاني» on the check card), the printers' and workshops'
  page («عند المطابع والورش»), and the status change on the order. Do they remake the whole item too? If the same
  step fits there, say so as one of the questions for Management (yes/no), not as silent scope.
- Items that are one piece (one mug): the step must not add a tap there.
- Items counted in packs (100 cards, 50 stickers): a remake is the whole pack; say how the step reads there.
- A second remake of the same item; a remake of some pieces while others of the same item are still being made.
- What Operations sees and what Management sees (amounts are Management's and Finance's only).
- Blanks: each remade piece takes one more blank «خامة سادة» from the warehouse; if it is short, what the step says.

## Rules that apply
- Prepayment only. Nothing is made without a customer's order. No printing in house: every made piece goes to a
  printer or workshop («المطبعة أو الورشة», plural «المطابع والورش», never «مورد»).
- Blanks «خامات سادة», production supplies «مستلزمات إنتاج» and packaging «تغليف» are never mixed under one word.
- Who pays is already decided and asked in the form (#277): the printer or workshop by default, «علينا إحنا» for
  Management only. A printer's or workshop's mistake is charged to them by default.
- A made piece a customer sends back is «منتج جاهز (مرتجع)»; Management alone decides kept or waste. Do not change
  that; say only how the step meets it (the damaged shirt: is it sent back or not is already part of today's
  problem card: keep today's).
- Wording: «الإدارة», «العميل», «الموقع»; Egyptian Arabic as the dashboard speaks today; «بتتعمل مخصوص ليك» if needed.
- Keep today's look and today's parts; new parts only where nothing existing fits.

## What is already fixed or decided (not part of this design)
- A remake «علينا إحنا» adds its charge on top of the first making (#330 point 2, main chat).
- A remade piece of a delivered order shows in «طلبات جاهزة للشحن» and in «الأرقام» (#331, #332, #334).

## Where to read
- The live code as of `f4ae39f` is in a separate read-only copy: `/tmp/claude-0/s/648517087483/scratchpad/live`
  (never edit it). Start at `public/js/admin-problems.js` (line ~638 and the form before it), `src/app.js`
  (the `PATCH /api/admin/items/:id` handler near line 10340, and the check route), `public/js/admin.js` (the check
  card near 2778 and the status change near 5290), `public/js/admin-house-jobs.js` (near 855), the customer's
  order page and its «في مشكلة» form, the tracking card and the e-mails for a remake.
- Earlier approved designs and decisions: `docs/uiux/` (the life of an order, the admin-panel sheets), CLAUDE.md,
  `docs/no-inhouse/plan.md`, and issues #277, #330 and #337. Check them before asking Management anything.

## What I need back
`ux-spec.md` in this folder: who uses each screen and what for; the journey for each of the three pictures; every
state (one piece, several size lines, a pack, blank short, second remake, error); all words in Egyptian Arabic and
English with key names; what stays as today; the questions for Management, numbered, each a yes/no with a
recommendation, an effort (small / medium / large) and "your yes also covers"; the list of frames to draw.
Nothing in `src/` or `public/`; no commit.
