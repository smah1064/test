# Notes, lot msg- (#384 part B): team messaging, screens B1 to B14

UI designer, 6 Dec 2026. Mock only, nothing for the site, not committed. Words: only `ux-spec-b.md` section 4 by key (`mock/msg-words-build.js` makes `msg-words.js`, 121 keys); the site's own keys (`sh.role.*`, `sh.close`, `ord.noteAdd`, `ord.notePh`, `hj.log`...) are read from the running site.

## Re-shoot
```
S=/tmp/claude-0/s/813987471960/scratchpad/msg ; . $S/env.sh      # sign-in words (never in the repo); data/ is a copy of the #386 scratch data (made-up accounts mona = Operations, salma = Management)
cd $S/../app && PREVIEW_LOCK=off PORT=4533 DATA_DIR=$S/data node server.js &
cd /home/user/test && NODE_PATH=/opt/node-tools/node_modules node docs/uiux/work/2026-12-06-hr-and-messaging/mock/msg-shoot.js [b1 ... b14]
```
Method as #386: today's real dashboard (public/css, real fonts) with the new parts drawn over it by `mock/msg-parts.js` + `mock/msg.css`. The shoot script checks each picture (sideways scroll, tap targets 44, fields 16 px, contrast, opacity, clipped text, broken words, the word «مورد»); last run: 24 pictures, 0 problems (`msg-checks.json`). All Arabic, 360 wide at 2x (B13, B14 at 1366). Long screens shot whole.

## Pictures (img/)
- B1: `msg-b1-ar-360` «المزيد» with «الرسايل ٣» first, «٣» on the button; `-today` the «اليوم» card «رسايل مستنياك ٣» with «اتذكرت في مكان واحد» (in «محتاج منك دلوقتي», since a mention waits).
- B2 `msg-b2-ar-360` list (7 rows, 3 with news, «خاصة», left person grey, push card). B3 `-b3-ar-360` empty, `-alone`.
- B4 `msg-b4-ar-360` new chat (people by role), `-search`, `-nomatch`, `-teams`.
- B5 `msg-b5-ar-360` one to one, whole (no removed file in it any more); `-old` an old chat (last message 2 Sep 2026, invented member) opened today: words kept, a removed photo and a removed PDF, the details sheet open with `msg.keep`; `-plus` the + menu open at the foot. B6 `msg-b6-ar-360` private (no «اتشافت» in it). B7 `msg-b7-ar-360` team chat.
- B8 `msg-b8-ar-360-order` (short line in the order panel), `msg-b8-ar-360` thread, `-mention` the «@» list (Finance and Operations only). B9 `-job` and `msg-b9-ar-360`. B10 `-approvals` and `msg-b10-ar-360`.
- B11 `msg-b11-ar-360`: five stacked views (menu, one-time question, author's view, other member, Management), each with a small dark English label that is not part of the screen. B12 `msg-b12-ar-360`: six states and the toast, same labels.
- B13 `msg-b13-ar-1366` («كل المحادثات»), B14 `msg-b14-ar-1366`.

## Decided by me
- Sample sender names (منى، أمينة، ياسر، هالة، سامح...) are invented; owners only as «الإدارة». A Management reply in B10 is signed «الإدارة».
- Ruling 8: removed-file tiles live only in `msg-b5-ar-360-old.png` (an active chat never loses a file); the B5 row of ux-spec-b.md no longer lists the tile. The photos are drawn illustrations, no real photos. The job log title in B9 is «اللي حصل» (was a raw key); every other site key the mocks read was checked and resolves.
- The composer is the ruling-7 one: `+` (menu with «ضيف صورة أو ملف» and «طلب»), box, «ابعت». In the notes thread the button reads «ضيف ملاحظة» and the box takes its own row (the long example text `ord.notePh` does not fit beside the buttons at 360); the leave thread has no `+`.
- Short line in the order panel: «٣ ملاحظات للفريق، واحدة جديدة» (built from `msg.notes.line.*` and `msg.notes.newOne`); the spec's «ملاحظات الفريق ٣، ١ جديدة» is not in section 4. Leave: «ملاحظات الإجازة ٢».
- Hidden message uses a colour, never opacity; the failing-contrast risk is checked by the script.

## Could not draw as written / for the chief of staff to rule
1. **The three iPhone steps (B12)** have no words in section 4; only the line «على الأيفون: ...» is drawn. Needs the UX designer's wording.
2. **Spec vs section 4**: «موجودة» tag is «المحادثة موجودة» (section 4); the hint is «...ولا...» (section 4) not «...أو...»; older button is «اعرض الأقدم» (rule 17 says «شوف الأقدم»); «قفل الإشعارات» is «اقفل الإشعارات». I used section 4.
3. **B7 mention «@الحسابات»**: a mention is of a person, and Finance is not in the Operations team chat, so I drew «@طارق» and «@منى» (me, dark chip) instead.
4. **B6 role tag**: the other person's name and role are both «الإدارة», so the tag under the name is «خاصة» (`msg.private.tag`). The new-chat list shows the owners as one row «الإدارة»; say if each owner should be a row.
5. (done, ruling 8) **`.na-avatar.lg` collides** with a global `.lg` in `styles.css:531` (a dashed line): it drew a dashed ring on the avatar. The mock uses `.na-avatar.big`; ds-a.md and ds-b.md now say `.na-avatar.big`.
6. The side menu entry «كل المحادثات» sits after «سجل النشاط» in «التقارير والإعداد» (B13 scrolls the menu to it).
7. Order and job panels (B8, B9) are stand-ins (made-up fields), only the top short line is the design; B10's approvals card reuses part A's words (A7) as a stand-in.
8. Not drawn (words only, as the spec says): loading/error of the list, the person who left, the team details sheet, refusals, offline, sending/failed. The line «اضغط على رسالتك عشان تخفيها» (ruling 7.4) has no home yet (details sheet).

## Final QA changes (6 Dec 2026, see qa-final-b.md)
Samples made to agree and re-shot (25 pictures, 0 problems): B2/B14 row «الإدارة» now «إنت: شكرًا.» ١٠:١٢ ص (as B6); team row badge 1 (as B7's «رسالة واحدة جديدة»); B5/B2/B14 «أمينة» news is 1 (a hidden message never counts, rule 5); B8 and B9: the old first note is the viewer's (منى), the new message comes from someone else; B10 box uses `msg.ph`; B11 view 5 names the person; B13 hidden message and row preview agree; words made neutral where easy («حد من الفريق» for «زميلك», no «جاية»/«ابعتي»/«محتاجة»). `ux-spec-b.md` aligned to section 4 (B8 short line, `msg.older`, «افتحها», «المحادثة موجودة», «اقفل الإشعارات», B11 has five views).
