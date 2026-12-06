# Final review: #384 part A («الموظفين»), 6 Dec 2026

**Verdict: pass with fixes.** Six small fixes were made by me and the six pictures they touch re-shot (checks: 12 pictures, 0 problems; the other 12 untouched). Nothing is left that blocks the sheet. Four low points remain for the chief of staff.

Method: I looked at all 24 `hr-*` pictures (and re-looked at the 6 re-shot ones), read the brief, answers 81 to 85, rulings 1, 3, 4, 6, 9, 10, the spec's rules, screens and section 4, and checked dates against the December 2026 calendar (6 Dec = Sunday; Fridays 4, 11, 18, 25; January 2027: 1 Jan = Friday, 7 Jan = Thursday). The script checks in `checks-hr.md` (direction, sideways scroll, 44 px, 16 px fields, contrast, clipping) were re-run on the re-shot pictures.

## Rules and answers, as drawn
- 81 A: A8 shows the automatic dashboard line and the prepared WhatsApp text with «ابعت على واتساب» (tapped by Management); no-number and no-login variants. Met.
- 82 B: A6 (24 to 27 Dec = 3 days, Friday out, Saturday in), A4 (8 to 9 Dec = 2), A3 (13 to 17 Dec = 5, 8 to 10 Nov = 3), A14 shading of the four Fridays and A9 January holiday: all correct. Met.
- 83 B: no medical paper, no health field anywhere; hints «مش للأوراق الطبية» and «ماتكتبش تفاصيل صحية». Met.
- 84 and 85: A5 shows the three pairs, each on its first option; A4, A9, A14 show daily/piece workers as «إجازة» (letter «ج») with no balance and no kind choice (A4 record sheet). Met.
- Balance: 6 Apr to 6 Dec = 8 months x 21 / 12 = 14 earned, 3 taken, 11 left, after the request 6: A3, A6, A7, A12, A13 agree. Met.
- Protected accounts: role «الإدارة» only, «حساب محمي», no leaving, no change, no login switch (A1, A11 protected). Met.
- ID «٢٩ •••• ٤٥» and «العنوان متسجل» in the own view (A12). Management's own A3 shows the address (that is Management's view, rule 5). Met.
- No printers, workshops or suppliers appear; all people invented; no payment-on-delivery; no em or en dashes in the docs (grep clean).
- Plural forms right («٣ أيام», «يومين», «٥ أيام شغل», «اتنين في إجازة», «٥ أشخاص»).

## Issues found and fixed (by me)
| # | Picture | Problem | Fix |
|---|---|---|---|
| 1 | hr-a4-ar-360 | Hassan's block said «٣ أيام» but his listed leaves are 2 + 2 | Block now «٤ أيام إجازة السنة دي»; spec rows and notes changed |
| 2 | hr-a7 (both), a8 (all three), a10, a9, a14 | One waiting request on A7 («الكل ١») but A9 and A14 showed a second waiting one (Iman, casual 8 to 9 Dec) and A10 said 3 approvals | A7 now has two cards (Iman first, the older, with the «ناس تانيين في إجازة…» line; then Laila), chips «٢», A10 says «٢»; spec A7 and A10 rows changed |
| 3 | hr-a14-ar-1366 | Hassan had a 20 to 22 Dec bar that is not in his list on A4 (it is the leave being recorded) | Bar removed |
| 4 | hr-a14-ar-1366-jan | Laila had a striped (waiting) January leave, but only two requests wait | Drawn as approved |
| 5 | hr-a7-refuse, a8 x3, a11 | «لـليلى», «لـسمير», «لـحسن» showed the spec's tatweel as a typo | The mock joins it («لليلى»); the spec keeps `لـ{name}` as the build instruction |
| 6 | ux-spec-a.md screens table and rules | Stale words from before ruling 9: «حسابه شغال», «لسه عنده», «سيبه», «حسابه هيتوقف…», «مفيش رقم واتساب له», «بياخد أيامه», «بيتحسب لهم…», «بنجيب ملفه», «اتوافق على الإجازة», the ID error without «يكون», A12 file note | All set to the section 4 words |

## Left for the chief of staff (my recommendation)
1. **Zero days** reads «٠ أيام إجازة السنة دي» (A3, A6, A13). Recommend: when zero, show «٠» with a plain «لسه مفيش» line, or leave as is. Low, a word choice for the owner's sheet.
2. **Orphan «دي»** wraps alone on its own line in the sick and casual blocks at 360 (A3, A6). Low; the build can use `hr.lv.takenOnly` with a shorter wording or a nowrap on «السنة دي». Recommend telling the main chat in the build file, no re-draw.
3. **A8 no-login** sits over Laila's card in the background, while the sheet is about Hassan. Low, explained by the stand-in rule; the sheet text says so.
4. **A11 sample:** Samir (a part-time designer) holds «صندوق فلوس» and «مخزن التغليف». Plausible for a demo of the list; if the owner finds it odd, swap the sample to the packer. Low.
No approved answer or ruling was changed.

Files changed: `ux-spec-a.md`, `notes-hr.md`, `mock/hr-parts.js`, and the pictures `img/hr-a4-ar-360.png`, `hr-a7-ar-360.png`, `hr-a7-ar-360-refuse.png`, `hr-a8-ar-360.png`, `hr-a8-ar-360-nophone.png`, `hr-a8-ar-360-nologin.png`, `hr-a10-ar-360.png`, `hr-a11-ar-360.png`, `hr-a14-ar-1366.png`, `hr-a14-ar-1366-jan.png` (A11 protected and A9 were re-shot unchanged in content). Nothing committed.

## After ruling 11 (6 Dec 2026)
- Point 1: zero forms added to section 4 (`hr.days.zero` «مفيش», `hr.lv.count.zero` «مفيش يوم شغل»; the count-words line now says five forms); the mock uses them, so sick and casual read «مفيش إجازة السنة دي» (A3, A6 x3, A13). `hr-words.js` rebuilt (221 keys).
- Point 3: `hr-a8-ar-360-nologin` now sits over the packer's own page (Hassan, A4's page), not Laila's card.
- Point 4: `hr-a11-ar-360` lists an advance (٢,٠٠٠ ج.م.) and money owed (٣٥٠ ج.م.) only; no cash box, no warehouse.
- Point 2 (the line break before «دي») left as it is.
- Re-shot: a3, a4 (both), a6 (three), a8 (three), a11 (both), a13; checks 0 problems on every run. Not committed; no msg-* file touched.
