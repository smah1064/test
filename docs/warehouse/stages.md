# «المخزن» Stages: what each did, its commits, its tests, what is left

The plan's §6, built on the Warehouse chat's branch (`claude/eloquent-gauss-4nkp9k`, started from the live branch
`ccr-ca2b0d23-u6zfx5` on 2 Dec 2026) and handed over once, at the end.

| Stage | What | State |
|---|---|---|
| 0 | Pictures of the 9 screens (§5), Management's yes | Drawn 2 Dec 2026; waiting for his yes |
| 1 | Items, variants, places, role and ticks, the move into «المخزن», the first count | Not started (waits for stage 0) |
| 2 | Receipt notes and bill matching, reservations, issue, bulk issue, «to buy», «مستني الخامة» | Not started |
| 3 | Workshop hand-over slips, returns, the gap decision | Not started |
| 4 | Blind counts, waste with a photo, customer returns, ready-made pieces, approvals | Not started |
| 5 | QR labels and scanning | Not started |
| 6 | Reports | Not started |

## Stage 0: pictures
- **What:** the 9 screens of plan §5 drawn inside the real dashboard (signed in as Management on a test shop),
  Arabic and English, 1366 and 360 px: 36 pictures in `pictures/` (`wh-<n>-<screen>-<lang>-<width>.png`).
- **Source:** `mockup/pages.js` (the words, in both languages, and the example numbers, which add up across
  pictures), `mockup/css.js` (the pictures' own styles), `mockup/render.js` (run `node docs/warehouse/mockup/render.js
  [screen…]`).
- **Checked:** at 360 px nothing goes sideways and every button is at least 44 px (the sub-tab strip scrolls
  inside itself).
- **Questions opened:** #205 (packaging account, W-22).
