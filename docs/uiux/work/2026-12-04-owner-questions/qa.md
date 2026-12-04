# Owner questions sheet: design QA (task 2026-12-04-owner-questions)

Design QA reviewer, 4 Dec 2026. I judged and routed; I changed nothing but this file.

## Verdict: pass with fixes

No owner rule is broken, no picture is swapped or mislabelled, and every fact I rechecked holds. Four cards
(1, 4, 5, 10) let a plain "yes" approve more than the card shows or says; they should be corrected before his
answers are acted on. Until then: a "yes" on 1, 4, 5 and 10 should be read narrowly (see the rows).

Severity: **misleads** = could change or widen what he thinks he is approving; **cosmetic** = does not.

## Per card

| # | Result | Severity | Who fixes |
|---|---|---|---|
| 1 | Question is yes/no, "yes" matches the recommendation and the study's Q1; #184 is named first, as required. Numbers add up (see below). **Issue:** the card never says which screens follow. The study's question covers «الإحصائيات», «الحسابات» and Finance's «اليوم» (plus the per-product list and the order list, per `notes.md`); the card shows and names only the «الحسابات» summary. Add one line under "What changes": the screens that follow, "not drawn". | Misleads (scope) | uiux-ui-designer |
| 1 | The test data has no costs, so both pictures show «هامش ١٠٠٪» and cost 0; and «لسه ما اتدفعش ١٬٢١٠» appears twice in the AFTER (tile above and the new line). One caption line would do. | Cosmetic | uiux-ui-designer |
| 2 | OK: yes/no, matches the study's Q2; AFTER differs only in the order, the two pills and the sub-line; pills are the dashboard's own words. The sub-line «المدفوع الأول، وبعده الأقدم.» is a placeholder (`notes.md`) and the card does not say so. | Cosmetic | uiux-ux-designer (wording), uiux-ui-designer (say "draft") |
| 3 | OK: "yes = light only" matches the recommendation and the study's Q3; the AFTER is labelled "rough sample, not a design" in the caption and the text. | none | none |
| 4 | Follows "no printing in house"; «مستني يتبعت» is really the Production group's name (checked in the code and in picture 13b); all 11 "Today" texts exist in the code; the plan's rows are left out, as said. **Issue 1:** the title asks only about «قائمة الطباعة / طابور الطباعة» → «مستني يتبعت», but 6 of the 11 rows change other words («مش هيتطبع» → «مش هيتعمل لسه», «بتتطبع» → «بتتعمل», the two «المخزن» lines, and Finance's «(تنفيذ وشحن)» → «(بعت وفحص وشحن)», which today has no print word at all). A "yes" approves all 11. Reword the title ("the 11 team texts that speak of printing") or split. **Issue 2:** unlike card 5, nothing says the new wordings are drafts; the study said he chooses production words himself. Add the same "drafts, final words come back to you" line. | Misleads (scope) | uiux-ui-designer |
| 4 | Drafts that need the UX designer: «الطلب مش هيتعمل لسه» (word order; «لسه مش هيتعمل»), «مش هتتبعت تتعمل غير لما» (heavy; «مش هتتبعت غير لما»), «(بعت وفحص وشحن)» («بعت» as a noun is not how the team says it). | Cosmetic (drafts) | uiux-ux-designer |
| 5 | Picture is truthful; all 11 "Today" texts exist. **Issue:** the recommendation is "Yes", while the study's Q4 was "low priority; until he asks they stay, nothing is sent", and these texts are under "what stays as is" in his approved plan (§3.4, 3 Dec). That history sits at the end of the recommendation; with "yes means do what we recommend" and a one-line answer, a "5 yes" overturns part of an approved plan without him noticing. Move the history to a grey note above the pictures (as card 1 does for #184) and say plainly "yes changes what the plan of 3 Dec kept". | Misleads | uiux-ui-designer |
| 5 | «قبل ما نطبع» is also in an email (`src/notify.js`), so the count may be twelve, not eleven. Draft grammar: «بيتطبع بس التصاميم اللي ملكك» should agree («بتتطبع بس التصاميم…»). The title promises one form («قبل ما يتطبع») but the rows vary. | Cosmetic (drafts) | uiux-ux-designer |
| 6 | OK. Ratios recomputed (WCAG 2.x): `#7b8394` 3.81 / 3.55 / 3.46; `#697081` 4.96 / 4.63 / 4.51 on `#ffffff` / `#f6f7f9` / `#f3f4f7`; all as printed, all three pass 4.5. "127 places": 126 found by a search of `ink-3`. Marked a proposal. The ring in the first picture also surrounds the price, which does not change. The ~17 hand-written `#7b8394` (18 found) are not mentioned; they belong in the build note, not the question. | Cosmetic | uiux-ui-designer (ring); uiux-design-system (confirm the value) |
| 7 | OK. Confirmed: `public/js/i18n.js:89` `'hm.days.two': ['2 days', 'يومين']`; the other delivery texts say «يومين عمل». A reminder allowed by the study (Q7); it could equally ride in card 10's batch since #161 already covers it. | none | none |
| 8 | OK: only the one line changes; «تصميم جاهز» is the site's existing wording. | none | none |
| 9 | Truthful (two specimens identical, labels differ only). The study took this off his list ("not his to answer, no change"); the card says "nothing you can see, a rule for us", so it cannot mislead, but it is a question he need not answer. | Cosmetic | uiux-ui-designer (may drop) |
| 10 | The batch matches the study's "restores" items (1, 4, 5, 7, 14, 15) and says three are pictured. **Issue 1:** the «الورش / خامة» wording fixes are words he approves without seeing them. List them (today → new) in a fold, as card 4 does; they must use «المطابع والورش», «خامات سادة», «مستلزمات إنتاج». **Issue 2:** 10a's caption "All 44 px" is true of height only: the share and «⋯» buttons are about 35 px wide in the AFTER (measured on the picture: 70 px at scale 2). Either widen them in the mock-up or say "44 px high". | Misleads (1: unseen words); cosmetic (2) | uiux-ux-designer (the word list), uiux-ui-designer (the card, 10a) |
| 10 | "No new look": 10a and 10c do change what he sees a little (taller buttons, plain links). The pictures show it honestly; soften to "small repairs, nothing moves". | Cosmetic | uiux-ui-designer |
| 11 | OK: both are his decisions of 4 Dec (`owner-decisions.md` 2 and 3); the question is only the OK to send, as CLAUDE.md requires. "Same mobile on the same phone" matches his answer. 11b is honestly made (scratch data). 11a: the pill's place and words are not final (UX designer) and the card does not say so; the ring is on the title in BEFORE and on the pill in AFTER. | Cosmetic | uiux-ui-designer; uiux-ux-designer (final line) |
| 12 | OK: same picture twice, said so. "521 against 15" not recounted. | none | none |
| 13 | OK: a to e are the study's "changes" items 9, 11, 12, 13, 8, BEFORE only, each promised a picture before code. Captions match the pictures. None repeats #251 or the plan. Picture d shows «اختار طريقة الدفع» over a single choice (known since 2 Dec, not new). | none | none |
| Sheets | `sheet-03`, `-06`, `-07`, `-08`, `-09` start with an AFTER whose BEFORE is at the end of the sheet before (questions 3, 6, 8, 10a, 11a). He has to flip between two pictures to compare; for question 6, where the difference is subtle, that weakens the comparison. Cut the sheets at card or pair boundaries. | Cosmetic (close to misleading for 6) | uiux-ui-designer |

## Owner rules, checked on every text and AFTER

- Prepayment only: every payment text is transfer (Vodafone Cash / InstaPay); nothing offers cash on delivery.
- No printing in house: cards 4 and 5 move towards it; no AFTER adds "we print". Still visible in BEFORE or
  untouched areas, and correctly not asked: «بتتطبع مخصوص ليك» on the home lead (#253), «قبل ما نطبع» in card 7's
  picture (card 5's subject), «بتتطبع» in card 2's sub-line (card 4's subject).
- Blanks / supplies / packaging, supplier vs printer / workshop: no AFTER mixes them; card 4 writes «لمطبعة أو
  ورشة». Card 10's wording items are not shown (issue above).
- Not asked again: express on every product (#161), the kids' book and guest orders (only the OK to send),
  #184 (named, not reopened), #246, #251, #253, the plan's §3 rows. Clean, with the card 5 caveat.

## What I checked and how

- Read `index.html` (text of all 13 cards, pictures stripped), `notes.md`, the study's `qa.md` (§5, §6, §7, §8),
  `owner-decisions.md`, `writing-guide.md`, plan §3.4.
- Opened all 35 pictures, each BEFORE beside its AFTER, with a pixel comparison of the pairs of equal size
  (q12 identical; q04, q05, q07 differ only inside the ringed area; q09 differs only in the labels).
- Card 1 arithmetic: 36,325 + 1,210 = 37,535; 4 + 2 = 6 orders; 5 + 3 = 8 pieces; 685 + 525 = 1,210;
  36,325 - 2,400 = 33,925; 37,535 - 2,400 = 35,135. All as drawn.
- Contrast recomputed with the WCAG 2.x formula (values above).
- Searched `public/js/i18n*.js` and `src/` for the 22 "Today" texts of cards 4 and 5, for `hm.days.two`,
  «مستني يتبعت», «مستنية الدفع», «تصميم جاهز», `book.englishHint`: all found as quoted.
- Sheets: top and bottom of all 12 looked at for cuts.

Not checked: the pictures were not captured again (the designer's scratch server and data are gone), so the
measured heights in card 10 rest on `notes.md` and the pictures; English and computer widths (none were made);
the "521 / 15" count; the live site (never opened). Context7 could not be reached; it was not needed.
