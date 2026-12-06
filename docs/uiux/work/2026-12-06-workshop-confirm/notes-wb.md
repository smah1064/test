# Notes, lot `wb-` (#353): dashboard frames w07 to w14

UI designer, 6 Dec 2026. Mock only; nothing here is code for the site. Not committed.

## Re-shoot (one command)
```
S=/tmp/claude-0/s/813987471960/scratchpad/w353/wb          # scratch (sign-in words in $S/env.sh, never in the repository)
bash docs/uiux/work/2026-12-06-workshop-confirm/mock/wb-serve.sh $S 4811   # local read-only copy; makes the 2 made-up accounts once
cd /home/user/test && . $S/env.sh && export NODE_PATH=/opt/node-tools/node_modules:/tmp/claude-0/s/813987471960/scratchpad/finishes/dash/deps/node_modules
node docs/uiux/work/2026-12-06-workshop-confirm/mock/wb-shoot.js [w07 w09 ...]     # about 3 minutes
kill "$(cat $S/server.pid)"                                                          # stop it by its own number only
```
After a wording change in ux-spec.md: `node mock/wb-words-build.js` (writes wb-words.js from the spec's tables), then re-shoot.
The site's packages are in a scratch folder (`WB_DEPS` to change it); nothing installed in the repository.

## What is drawn (12 pictures, Arabic, device scale 2, in `img/`)
Today's real dashboard (`/admin`, signed in as «التشغيل» or «الإدارة»); its answers for «اليوم» and «عند المطابع والورش» are replaced by the spec's sample data (section 7, Tue 8 Dec 2026, 10:30); new parts drawn over it by `mock/wb-parts.js` with today's classes and tokens.
| Frame | Pictures |
|---|---|
| w07 send panel, WhatsApp preview with the two new link lines (marked by a start edge: a picture-only mark) + e-mail top | w07-ar-360 (the message is today's own text, made by `src/dispatch.js`, read only) |
| w08 job card J5 (red, by-markers: workshop / team / team after a call, their day, red note, «علّمها بدالهم بعد مكالمة»), J10 grey | w08-ar-360, w08-ar-360-grey, w08-ar-1366 |
| w09 «اليوم» Operations: red rows with «الإدارة اتبلّغت», amber list (J2, the J8/J9 row «شغلانتين», J10 grey), no-news (J3, J4) | w09-ar-360, w09-ar-1366 |
| w10 «اليوم» Management: alert card J5 at top, J1 as a red row, empty no-news inset | w10-ar-360 |
| w11 reminder sheet (J2): message, «التذكير…» ways, opened-the-link line | w11-ar-360 |
| w12 alert card J1 with two suggestions | w12-ar-360 |
| w13 «عند المطابع والورش» rows grey / amber / red, two new chips | w13-ar-360, w13-ar-1366 |
| w14 e-mail to Management (J1) in a phone mail view | w14-ar-360 |

## Checks (script, every picture): all 12 pass
No sideways scroll, nothing clipped, direction RTL, targets at least 44 px (40 at 1366 in the script; the new buttons and chips are 44), text at least 12 px, contrast at least 4.5 : 1, amber and red text only in `--tone-warn-ink` / `--tone-bad-ink`, no « · » beside Arabic-Indic digits, no console error, none taller than 7,900 px (tallest 2,999). I looked at every picture.

## Where I differ from the spec or ds.md
1. **Counted words:** the grouped row says «شغلانتين» (dual), not ds.md's «٢ شغلانة»; taken from the spec's own `hj.today.amber.two`.
2. **Sample data:** the spec says الأمل has "3 jobs out"; its own table puts 4 there (J10, J8, J9, J4), so w12 and w13 say 4. Prices in w12 exist only for J1 (spec); J5's suggestions show «—» and today's «مفيش سعر…».
3. **J1's maker is e-mail only:** its card has no «كلّمهم» (WhatsApp) button; J5's card (البدر, WhatsApp) has it.
4. **No-news first line** uses today's «شغالين عليها» for "the last news".
5. **«اليوم» for Management (w10)** shows only the alert, J1, and the empty no-news inset, not the amber list (it is the same card as w09).
6. **«محتاجين الإدارة»** heads the red rows on Operations' «اليوم» (the spec's chip word); the spec has no heading for them.
7. **By-marker** is the tag of ds.md section 4 (word and glyph) under each step; the spec's patterns `hj.log.byHouse/byTeam/byTeamCall` are not used. The words «من الورشة», «من الفريق», «بعد مكالمة» are read from spec 4.2 by the builder.
8. The tile «لسه ما أكدوش» on «عند المطابع والورش» loses its amber (ruling 1a); its count is still every job not confirmed.
9. «محتاجاك» and «كلّمهم» and «هتبقى جاهزة يوم» are read from the spec's text, not a table.
10. The WhatsApp reminder button is today's `.hj-wa` (green tint, 6.06 : 1), first and full width; the e-mail way is a plain `.btn`. No accent primary on the sheet; the maker's channel decides the order only.

## Not drawn / not checked
- English, other states (reminder sent «التذكير اتفتح ✓», failed, loading, biggest case «شوف الباقي»): words only, as the spec says.
- Reminder sheet for an e-mail-only maker; a «سيبها» confirmation; the «علّمها بدالهم» confirm dialog.
- The ebda3 mark at 14 px is blotchy (favicon.svg scaled): ds.md left this open.
- The e-mail is drawn in Cairo (Tahoma is not on this machine); the real e-mail uses Tahoma. Link shape `ebda3.me/j/…` is made up. Times «فتحوا اللينك» (J2 Mon 6:10 pm; J5 Mon 9:05 am) are invented.
- At 1366 today's own chips and small buttons are 36 px high; the new ones are 44, so they look taller than their neighbours.
- Chromium only; Context7 unreachable (proxy 403): nothing here depends on a library beyond `<dialog>.showModal()` and `position: fixed`.

## Round 2 (ruling 3, 6 Dec 2026)
Words re-read from the corrected spec (`wb-words-build.js`, 147 keys). Re-shot: all 12 pictures (the sample data changed); all pass the script checks; I looked at each.
1. **Words:** amber is «فات معاد التأكيد» (pill, chip `hj.chip.late`, «اليوم» heading «٣ شغلانات فات معاد تأكيدهم», sheet title `hj.remind.title`); grey «مستني تأكيدهم» stays. The chip row now has today's «متأخر (٠)» (real, untouched) beside the new «فات معاد التأكيد (٣)» and «محتاجين الإدارة (٢)»: the spec reuses today's key `hj.chip.late`; I left today's chip in place.
2. **w09:** late list = J2 and the J8/J9 row only (3 jobs, 2 rows); J10 is gone from it. The grouped row has «افتح» beside the reminder (360 and 1366).
3. **w10:** the alert card (J5) and the J1 red row sit under «محتاج منك دلوقتي»; «مفيش حاجة مستنية قرارك» removed; two counted rows in «شغل الفريق» in today's row pattern: «فات معاد التأكيد» (3) and «من غير أخبار» (2); the empty inset is gone.
4. **Order numbers** never break (every `bdi dir=ltr` is nowrap).
5. **By-marker «من الفريق»:** today's person line glyph (from `admin-today.js`), no ebda3 mark.
6. **1366:** new buttons and chips in «عند المطابع والورش» follow today's size (36 px) and width; text may wrap to two lines in the narrow cell. 44 px stays at 360. The script exempts exactly those elements at desk width. The red row has the same tint as at 360 (was grey; fixed against today's zebra rule).
7. **w08 at 1366:** the list behind the card now shows the same new state as w13 (grey, late, red, grouped row).
8. **Jobs out at الأمل: 5.** From the spec's table I counted J4, J6, J8, J9, J10; none is back. J6 (POD-1038, mugs with a sample, 40) is now on the board: its sample photo is a 1-pixel stand-in from the mock (today's «العينة وصلت» pill and «شوف العينة» button). Drawn «٥ شغلانات» on w10, w12 and w13's group head; the tile reads 9 jobs out.
Not done / to know: J6's real row is today's blue sample pill, not one of the new tones; the grouped «افتح» is drawn, not its filtered list; English and the other states stay in words.

## Round 3 (final-review fixes, QA 1 to 7, 10 to 13, 19, 20, 22, 26; rulings 5 and 6)
- One story (ux-spec 7): 10 jobs out (الأمل 5, الندى 2, البدر 2, الشروق 1); grey 1 (J10); amber 3 jobs in 2 rows (J2, J8+J9); red 2 (J1, J5); no news 2 (J11 one day, J3 three days). Tiles, «الأرقام» (10 out, 892 pieces), «نظرة سريعة» (10 at makers), chips, counted rows and per-maker "jobs out" all come from `wb-data.js`; no typed numbers elsewhere. Today's tiles the story does not touch are 0.
- w07: the three link lines sit after the expiry line, a blank line, then today's thanks (marked block).
- w08: by-marker «من {house}» / «من الفريق»; no call tag or button; grey "opened the link" line on both cards; J5's red lines separate (reason, `hj.alert.theirDay` line, «الإدارة اتبلّغت»); no ready-day line (J5 gave none on or before its agreed day).
- w09: «افتح» on every row; late list 3 jobs in 2 rows; no-news J3 then J11 (nearest agreed day first); grouped row has no piece total.
- w10: J5 open card, J1 row with «افتح»; counted rows 3 and 2.
- w11: only the maker's own ways (الندى: WhatsApp) plus «اقفل».
- w12/w10 suggestions: maker with a red job last, red pill (`hj.alert.theirOwn`), plain button; primary on الأمل; `hj.alert.moveNote` on the card; «كلّمهم» only where the maker has WhatsApp (J5's البدر, w10). J1's maker (الشروق) is e-mail only, so w12 has no «كلّمهم».
- w13: new chips right after «متأخر» at desk; at 360 they come first (the third is partly cut: the row scrolls); `hj.legend.colours`; the grey chip and tile count grey jobs only (1); reminder label one line at 1366.
- w14: J5's one e-mail, both causes, `mail.alert.days`, `mail.alert.once`.
- Averages: a fraction takes the singular everywhere («متوسط ٢٫١ / ٢٫٨ / ٣٫٢ يوم»).
- New script check: no word or order number breaks across lines. All pictures pass. Context7 was not reachable.

## Round 4 (ruling 7)
- (a) The tile «لسه ما أكدوش الاستلام» shows 5 (J10, J2, J8, J9, J1: every job with no confirmation, whatever its colour) on w13 and behind w08 at 1366; the chip «مستني تأكيد (١)» stays grey only.
- (b) Words rebuilt before w10 and w12 (166 keys); the spec already had `hj.alert.theirOwn.noAnswer / .cant`: البدر shows «مش هيلحقوا شغلانة تانية (عطل في الماكينة)», الشروق shows «مردّوش على شغلانة تانية».
- (c) w10: «معاد العميل في خطر» is on its own full line under the customer's day. Other pills in the lot checked: they sit on full-width lines or wrap-free flex rows.
- (d) w13 at 360: «ابعت تذكير على واتساب» on one line with a narrow «افتح» beside it.
- (e) w08: «مش هنلحق» is one mark; the day they gave and «الإدارة اتبلّغت» are lines under it.
- (f) accepted as drawn.
