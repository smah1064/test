# QA final: #344 names list (type or paste, numbering)

Reviewer: design QA. Read: issue, owner-answers, rulings 1-7, ux-spec, ds, notes-nl, study, CLAUDE.md. Looked at all 17 `img/nl-*.png` at full size.
Skipped as told: `nl-n9-ar-360.png` and `nl-n9-ar-360-list.png` price bar word (being re-shot).
Nothing edited, committed or sent.

## Verdict: PASS WITH FIXES
The story holds together from N1 to N11. All numbers and row numbers agree, and 71 A is respected. One wrong plural is drawn (N10). Three spec rules have no plural forms. There are two smaller picture/measurement gaps and two questions for the chief of staff. None breaks a journey, so none is a fail.

## Must-fix (before the owner sees it, or before the build file)
| # | Picture / place | Problem | Fix | Who |
|---|---|---|---|---|
| M1 | N10 `nl-n10-ar-360.png`, line «لقينا ٢ أعمدة من جدول» | A wrong plural drawn for 2. The spec key `merge.cols.found` has one form «{n} أعمدة», and spec screen N10 says «لقينا ٢ عمود», so the spec disagrees with itself too. | Forms: 2 = «لقينا عمودين من جدول», 3-10 = «{n} أعمدة», 11+ = «{n} عمود». One spec key set, then re-shoot N10. | UX designer (words), UI designer (re-shoot) |
| M2 | ux-spec section 4 (step 2) vs ruling 7 | Key clash: `merge.num.count` is «كام رقم» (the "how many" field) in the spec, and ruling 7 reuses the same key for the list header «٢٥ نسخة مرقّمة». The builder would get two meanings. The spec has also not been updated with ruling 7's header key and forms. | Rename the field to `merge.num.howmany` (or the header to `merge.num.list`). Add the header with its forms: «نسخة مرقّمة واحدة», «نسختين مرقّمتين», «٣-١٠ نسخ مرقّمة», «١١+ نسخة مرقّمة». | UX designer |
| M3 | ux-spec section 4, words with `{n}` and one form | These keys are wrong for the small numbers the owner will test with. `merge.check.body` «{n} اسم» for 5 gives «٥ اسم» (spec N7 itself says «٥ أسماء»). `merge.replace.ask` «الـ{n} اسم». `merge.lead.done` «من {n} سطر» (2 = سطرين, 3-10 = سطور). `merge.priceNote.packs` «تمن ١ باكو / ٢ باكو» (1 = «باكو واحد», 2 = «باكوين»). Only `merge.dup.*` and `merge.tidy.empty.*` have forms. The pictures draw only 25 and 5, so they hide this. | Give each of these keys one / two / few (3-10) / many (11+) forms like `merge.dup.*`. | UX designer |

## Should-fix
| # | Picture / place | Problem | Fix | Who |
|---|---|---|---|---|
| S1 | N3, N3-top, N5, N7 (behind the card), N9-list | After «استخدم الأسامي دي» the box stays on top with the same enabled button. N3-top shows the box with «٢٥ اسم», the card already filled and the button still red. N7 shows the same enabled button dimmed behind the card. The customer cannot tell "applied" from "edited but not applied". The spec (rule 10) says to press again, but no state says what the button means once the list exists. | Add a rule and a state. After use, the button is greyed (or reads «تمام» / «حدّث القايمة») until the text changes, and the sheet scrolls to the list. Draw it on N3-top. | UX designer (rule), UI designer (picture) |
| S2 | N3 repeat warning `nl-n3-ar-360.png`, N10-list, N11 (row-number links «٢ ، ٥», «٨»); toast «رجّعه» in N4-removed | They look about 20 px high and wide in the pictures, not 44, against ds.md and rule 13. `mock/nl-checks.json` holds only 2 of the 17 pictures (both N9), so "all 17 pass" cannot be trusted. The `mock/*.html` files open unstyled outside the server, so I could not re-measure; this is a judgement from the pictures. The spec gives no screen-reader name for the row links; the remove buttons do have one (`aria-label` «شيل الاسم ده: …»). | Re-run the check on all 17 and keep the file. Add `min-height` 44 px to the row links and the toast action. Spec: label «الصف ٢» for each link (go to row). | UI designer (measure, picture), UX designer (labels) |
| S3 | N9-greyed `nl-n9-ar-360-greyed.png` | The greyed «رقّم النسخ» is pale grey on white in the shape of an input, not a button. Its own text is low contrast (the disabled button is exempt, but this is the visible reason's anchor). The reason below it is ink-3 13 px, which is fine. It reads as an empty field a customer might try to type in. | Draw it as a clearly disabled button (an info or lock icon, a normal-weight label); keep the reason line. | UI designer |
| S4 | N10 | Drawn data: every row has table «١» and the card says «أحمد علي - طاولة ١». The spec says «طاولة ٣». The "first line is titles" switch is drawn as a checked checkbox, but the spec calls it a switch, off by default. «مش مستخدم» is not drawn (deviation 5, listed). | Use varied table numbers (1, 1, 2, 2, 3). Say on the sheet that the box is a switch, or change the spec to "checkbox". «مش مستخدم» can stay in words. | UI designer, UX designer |
| S5 | N11 `nl-n11-ar-1366.png` | The spec says N11 has the last-check card "as a dialog" on the computer; it is not drawn (only the phone N7). The panel is scrolled past the tabs and box, so the computer picture never shows the paste box. | Add the dialog, or write on the sheet that it is the phone card centred; scroll N11 or add a `-top` picture. | UI designer, or chief of staff to accept in words |
| S6 | Spec vs sheet, answer 72 B | The pictures and notes-nl.md do not mark step 1 / step 2. N9 (numbering), N10 (columns) and the greyed numbering row in N8/N9-greyed are step 2. The spec table has the column, but the owner sees the pictures. | Put "step 1" / "step 2" on the sheet, per picture. | UX designer (sheet) |

## For the chief of staff (rulings)
- **Arabic and English.** The issue asks for "Arabic and English". All 17 pictures are Arabic; the English strings are only in the spec's tables. Accept "English in words" explicitly, or ask for one English picture (N3 would do).
- **"Empty names" state.** The issue lists "repeated or empty names". Removed empty lines are drawn (N3). A row with an empty used field (today's `merge.empty`) is not drawn, but it is today's behaviour. Say so on the sheet.

## Checked and fine
- **Request.** Proposals 1 to 7: 1 N1/N2; 2 N3 (count, tidy notes, repeats, remove N4); 3 flipping N4/N9-list; 4 N9; 5 N10; 6 price 300 → 288 → 12,000, 750; 7 N7. Over the limit N6; computer N11; the greyed numbering N9-greyed.
- **Answers.** 71 A: numbering shown on table numbers (N9), greyed with the spec's reason on business cards (N9-greyed); the reason's wording equals `merge.num.no`. No numbering on flyers or ID cards is drawn, which is fine, same rule.
- **Numbers.** 25 × 12 = 300; 24 → 288; 1,000 → 12,000; 5 × 150 = 750 and the note «٥ باكو … (١٠٠ كارت في الباكو)»; 25 × 30 = 750; «هيطلع من ٠١ لحد ٢٥» matches 2 digits and the card «٠٧» / row «٠١». The repeat rows «٢ ، ٥» match «منى حسن» at rows 2 and 5 (N10-list); the long name at row 8 matches N11 «الصف ٨». After removing «سارة» the list shows «Omar Khaled» at row 3 and the count 24.
- **Words.** The pictures' Arabic equals the spec keys (checked N1-N9). Plurals drawn are right: ٦ أسماء, ٢٥ اسم, ٥ أسماء, ١٠٠٠ اسم, «اتشالت ٣ سطور فاضية». «بينتج مخصوص ليك» is used (N7); no "we print", no cash on delivery, no "supplier". The panel title «اطبع قائمة أسماء» and «هيتطبع» in the long-name line are today's site text (`merge.title`, `merge.small`), unchanged.
- **Phone.** N2 keeps the box, the count «٦ أسماء» and the button in view above the keyboard; RTL order is right; «Omar Khaled» reads fine in rows (left-aligned in the box because of `dir=auto`, which is real behaviour). Row remove buttons are 44 px with a name (`aria-label` plus the name). The disabled button has its visible reason (N1).
- **Design system.** Existing parts everywhere, one new part M1 (the row with a 44 px remove target). The warning cards use the existing `.merge-warn`. Nothing invented. The orange-on-cream warning text passes by eye; ink-3 notes are 13 px grey, fine; I did not measure ratios.

## To say on the sheet (the picture's own, not to be built as drawn)
1. Grey keyboard (N2) and the sheet filling the space above it: the builder must lift the editor's height freeze (ruling 7), checked on a real phone.
2. The parse answers are faked with the sample story. N10's data (all table «١») and the sample card text «مكتب النيل» are the picture's own.
3. Toast «اتشال الاسم» is static (the real one stays 6 seconds); the dimmed page behind N7 shows the box with an enabled button (see S1).
4. The price bar's word «٢٥ اسم» in N3-N8 is today's bar; the numbered list will say «نسخة مرقّمة» (the N9 re-shoot).
5. Names mode of the sheet, the tabs, the box, the list rows and the 44 px touch sizes are new, not what today's editor shows. Today's editor has no box and no per-row remove. The sheet height is kept at today's, so two scroll views are drawn (the `-top`, `-list`, `-scrolled` pictures).
6. Removing a name while a row preview is open leaves the card on «{الاسم}» with «اعرض أول صف»: today's behaviour.
7. Step 1 / step 2 per picture (S6). The numbered-list words in cart, order, e-mails and the team's panel are the main chat's, with #382.
