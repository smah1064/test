# Final design QA: #384 part B (team messaging), 6 Dec 2026

**Verdict: pass with fixes.** All fixes below that were small were made by me and re-shot (25 pictures, `msg-shoot.js` script check: 0 problems). Four points are left for the chief of staff, none blocks the sheet.

## What I checked
- Read the brief (#384), #383, his answers 86 to 89, rulings 2, 3, 5, 7, 8, study, spec, ds-b, notes; looked at all 25 `img/msg-*.png`.
- Script check on every picture (real dashboard + mock): no sideways scroll at 360, tap targets 44 px on phones (40 px on computer), fields 16 px, text under 12 px, clipped text, text contrast (WCAG AA) on every tint including the lavender, blue, red, yellow and green lines, no opacity dimming, the word «مورد» absent.
- Words: every Arabic string on the pictures is a section 4 key or an existing site key; no raw key anywhere (the «hj.log» fault of ruling 8 is fixed). No «شات», no «محل», no em or en dash in the folder's md files and mock files. No cash on delivery, no printer called «مورد».
- Plurals: «رسالة واحدة جديدة», «ملاحظتين للفريق», «٥ أعضاء», «٩٠ يوم», «٥ أيام شغل» are right.

## His answers and the rules, as drawn
- 86 A: removed photo and PDF only in `msg-b5-ar-360-old` (last message 2 Sep, 95 days before; `msg.keep` in details); active chats (B5, B7, B14) keep their files. Met.
- 87: B6 private line with lock, lavender and bar, no «اتشافت»; owner row «خاصة» in B2/B14; no owner chat in B13; B13 help line says so. Met.
- 88 B: B12 has no hours box. Met. 89 B: «اتشافت» only in B5 and B14 (two team members); none in B6, B7, B13. Met.
- Three fixed lines each with icon, words and a 4 px bar (eye / lock / team); notes lines are not tinted like «مشاكل العملاء». Met.
- Printers, workshops and customers never in a chat (B9's printer is only a field on the job panel); the two owners only as «الإدارة»; sample people invented. Met.

## Issues found and fixed by me
| # | Picture | Problem | Fix |
|---|---|---|---|
| 1 | B2, B14 vs B6 | Row «الإدارة» said «إنت: تمام» ١٠:١٠ but B6 ends with my «شكرًا.» at ١٠:١٢ | row now «إنت: شكرًا.» ١٠:١٢ ص |
| 2 | B2, B14 vs B7 | Team row badge ٣, B7 divider says one new message | badge 1 |
| 3 | B5, B2, B14 | «رسالتين جداد» counted a hidden message; rule 5 says hidden never counts | divider «رسالة واحدة جديدة», row badge 1 |
| 4 | B8, B9 | The «جديد» divider sat before the viewer's own message (an own message is never news) | old first note is the viewer's, new message from سامح / رنا |
| 5 | B10 | Leave thread box showed the order example «العميل كلمنا، التوصيل بعد ٦ المسا» | box shows `msg.ph` «اكتب رسالة…» |
| 6 | B11 view 5 | «اتخفت بواسطة عضو التشغيل» (makes the person a man; B13 uses a name) | «اتخفت بواسطة منى»; spec says {who} is the name |
| 7 | B13 | Row preview «هبعتلك الفاتورة بكرة» but last message «تمام.»; hidden text copied from B11 under another author | agreed |
| 8 | B3, B4 | «زميلك» (male noun) in `msg.list.empty`, `msg.new.helpDirect` | «حد من الفريق»; spec section 4 and B3 row updated |
| 9 | B7, B10 | «جاية معاكم», «ابعتي», «محتاجة», «ابعتيلي» make named people women | neutral sentences |
| 10 | spec text | Differed from section 4: B8 short line, «شوف الأقدم», «فتحها», «موجودة», «قفل الإشعارات», B11 «three views» (five drawn) | spec aligned to section 4 and the pictures |

## Left for the chief of staff (not changed, with my recommendation)
1. **«سيب الشغل»** (`msg.left`, `msg.line.left`, and part A's `hr.lf.btn`) is a male verb said of any person. Neutral Arabic would be «مش على الفريق دلوقتي». It is part A's word too, so one answer for both parts. Recommend: change both together before the sheets go out.
2. **B12 iPhone, three steps:** section 4 has no words for them (ruling 8 accepted drawing only the line). The build file needs them. Recommend: the UX designer writes three short steps before the build file.
3. **@mention list (B8, B8-mention):** shows Finance and Operations only; rule 20 lets anyone who may open the order be mentioned, and Management may. Recommend: add an «الإدارة» group to that list picture (a small re-shoot), or say in the sheet that Management is offered too.
4. **Times:** the mock clock is 12:40 Cairo, yet some «النهارده» messages are stamped ١:٢٥ to ٢:١٥ م. Invisible on the pictures (no clock shown); recommend leaving it.

No approved answer or ruling was changed. Nothing outside this folder was touched; nothing committed.

## After ruling 10 (6 Dec 2026)
Done in part B only (25 pictures re-shot, 0 problems, B2 and B8-mention looked at): tag «(مش في الفريق)» / "(Left the team)" and `msg.line.left` «{who} مش في الفريق دلوقتي. المحادثة للقراية بس.»; `msg.hint` «من غير أرقام بطاقة ولا كلمات سر ولا بيانات بنك.» (B5 to B10 show it); `msg.push.ios.1` to `.3` added to section 4 (words only); the @ list on B8 has a «الإدارة» row and the spec says it notifies every Management member; all «النهارده» sample times are now at or before 12:40 (the mock clock) and keep their order. Part A files untouched. Old points 1 to 3 above are closed; point 4 (times) is closed too.
