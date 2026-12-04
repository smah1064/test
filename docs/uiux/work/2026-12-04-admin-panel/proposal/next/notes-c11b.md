# Card 11, follow-up (card 26): the «المزيد» list on a phone, per role, option A order

UI designer 2, 4 Dec 2026. Source of the order: `proposal/handoff/c11.md`, the per-role menus and the «المزيد»
table. Nothing new was designed.

## How the pictures were made

- **Setup:** a fresh copy of the golden data (`scratchpad/admin/ui2/data`), local server on port 4472,
  Playwright Chromium. Phone 360 px, touch, Arabic, scale 2. The window is 1,900 px tall, so the sheet
  (max-height 82 vh) shows whole, without scrolling. Signed in through the sign-in form as each role.
  Script: `scratchpad/admin/ui2/c11b.js`.
- **BEFORE:** tap «المزيد» on the bottom bar; the sheet opens as today (`openSheet()`, `admin.js`).
- **AFTER, at run time only:**
  - The `#na-nav` entries and their `.na-group` headings are reordered to option A. The headings are clones of
    the existing ones, two with new text («العملاء», «التقارير والإعداد»).
  - A hidden empty group marker sits before «المخزن», so `openSheet()` writes no heading over it; the sheet then
    gives «المخزن» 16 px above it.
  - Every group heading is hidden again if the person can open nothing under it, as `applyShell()` does.
  - Then «المزيد» is opened again. `openSheet()` builds the list itself, leaving out the bar's tabs and the tabs
    the role cannot open (the real code, unchanged).
  - No data file was edited; nothing was saved or sent.
- **Picture:** from 12 px above the sheet's top to the bottom of the window. Under it, after a 24 px grey gap,
  the role's bottom bar captured with the sheet closed (see forced choice 1). Blue rings: only on entries whose
  place moved (an entry whose group or relative order changed). Neighbouring moved entries in one group share
  one ring. A heading that was only renamed («الإدارة والإعدادات» → «التقارير والإعداد») is not ringed, nor are
  the entries under it that kept their order.

Files (`proposal/next/img/`): `c11b-1-before.webp`, `c11b-1-after.webp` (Management; two files, each about
1,370 CSS px tall), `c11b-2-operations.webp`, `c11b-2-finance.webp`, `c11b-2-catalogue.webp`,
`c11b-2-marketing.webp`, `c11b-2-storekeeper.webp`. The code has no other role (`ROLES` in `admin-roles.js`:
owner, finance, operations, catalogue, marketing, warehouse).

## Each role's list (the bar is unchanged; badges as in the test data)

| Role | Bar (as today) | «المزيد» before | «المزيد» after |
|---|---|---|---|
| Management | اليوم · الإنتاج · المراجعة · الطلبات | [الطلبات] عند المطابع والورش ٤ · مشاكل العملاء ١ · حسابات العملاء · الإحصائيات · [أدوات الإنتاج] فيلم DTF · المطابع والورش · المخزن · [الكتالوج] المنتجات · تصميمات جاهزة · [التسويق] التسويق · الكوبونات · [الفلوس] الحسابات · الموردين والمطابع والورش · الخزنة والبنوك · [الإدارة والإعدادات] الموافقات ٦ · الفريق والصلاحيات · سجل النشاط · طلبات الحقوق ١ · الافتتاح الخاص · النسخ الاحتياطي | الموافقات ٦ · [الطلبات] عند المطابع والورش ٤ · فيلم DTF · [العملاء] مشاكل العملاء ١ · طلبات الحقوق ١ · حسابات العملاء · المخزن · [الفلوس] الحسابات · الخزنة والبنوك · الموردين والمطابع والورش · [الكتالوج] المنتجات · تصميمات جاهزة · [التسويق] التسويق · الكوبونات · [التقارير والإعداد] الإحصائيات · المطابع والورش · الفريق والصلاحيات · سجل النشاط · الافتتاح الخاص · النسخ الاحتياطي |
| Operations | اليوم · الإنتاج · المراجعة · الطلبات | [الطلبات] عند المطابع والورش ٤ · مشاكل العملاء ١ · حسابات العملاء · الإحصائيات · [أدوات الإنتاج] فيلم DTF · المطابع والورش · المخزن · [الإدارة والإعدادات] طلباتي للموافقة ١ · سجل النشاط · طلبات الحقوق ١ | طلباتي للموافقة ١ · [الطلبات] عند المطابع والورش ٤ · فيلم DTF · [العملاء] مشاكل العملاء ١ · حسابات العملاء · المخزن · [التقارير والإعداد] الإحصائيات · المطابع والورش · سجل النشاط (card 15 applied) |
| Finance | اليوم · الطلبات · الحسابات · الخزنة والبنوك | [الطلبات] عند المطابع والورش ٤ · مشاكل العملاء ١ · حسابات العملاء · الإحصائيات · [أدوات الإنتاج] المخزن · [التسويق] الكوبونات · [الفلوس] الموردين والمطابع والورش · [الإدارة والإعدادات] طلباتي للموافقة ١ · سجل النشاط | طلباتي للموافقة ١ · [الطلبات] عند المطابع والورش ٤ · [العملاء] مشاكل العملاء ١ · حسابات العملاء · المخزن · [الفلوس] الموردين والمطابع والورش · [التسويق] الكوبونات · [التقارير والإعداد] الإحصائيات · سجل النشاط |
| Catalogue | اليوم · المنتجات · التصميمات | [الإدارة والإعدادات] طلباتي للموافقة ١ · سجل النشاط | طلباتي للموافقة ١ · [العملاء] طلبات الحقوق · [التقارير والإعداد] سجل النشاط (card 15 applied; no badge, see below) |
| Marketing | اليوم · التسويق · الكوبونات | [الإدارة والإعدادات] طلباتي للموافقة ١ · سجل النشاط | طلباتي للموافقة ١ · [التقارير والإعداد] سجل النشاط |
| Storekeeper | اليوم · المخزن (the code's bar also lists «الإنتاج», which this role cannot open) | [الإدارة والإعدادات] طلباتي للموافقة · سجل النشاط | طلباتي للموافقة · [التقارير والإعداد] سجل النشاط |

Each list then ends as today: who is signed in, «غيّر كلمة السر بتاعتي», «English», «خروج».

## Forced choices and things seen

1. **Forced choice: the bar under the open sheet.** In the code the open sheet (z-index 42, fixed at the bottom)
   covers the bottom bar (z-index 30), so on a real phone the bar is not visible while «المزيد» is open. To show
   the bar as asked, each picture adds the role's bar, captured with the sheet closed, below a 24 px grey gap. It
   is not where it would be on the phone.
2. **«طلبات الحقوق» drawn with card 15 applied (approved 4 Dec, #297), as c11.md's table shows.** In the AFTER
   pictures Operations no longer has it, and Catalogue has «[العملاء] طلبات الحقوق». The BEFORE stays today's code.
   **Today's code differs until card 15 is built:** Operations can still open it and Catalogue cannot. For the
   pictures the entry was hidden for Operations and shown for Catalogue at run time.
   - **Catalogue's «طلبات الحقوق» has no badge:** today the count (`tk-count`) is kept hidden for anyone without
     the rights permission, so it stays empty in the picture. After card 15 it should carry the same count as
     Management's («١» in this data); the builder should check this.
   - **A heading over one entry:** Catalogue's «العملاء» heading now covers this one entry only.
3. **Seen, not changed: the storekeeper's bar.** `BAR.warehouse` in `admin.js` lists «الإنتاج», but the storekeeper
   cannot open it, so the bar shows «اليوم · المخزن» only, as c11.md says.
4. **Seen, not changed: «المخزون» (`materials`)** stays hidden for every role, since everyone who could see it sees
   «المخزن». So it never appears in any list.
5. **Short lists:** Marketing and the storekeeper have **two entries only** (Catalogue three, with card 15): «طلباتي للموافقة» on its
   own at the top, then «سجل النشاط» under the heading «التقارير والإعداد». Drawn.

6. **Forced choice: space above the first entry (for the builder).**
   - **Why:** in every AFTER the list starts with an entry, not a heading, so the sheet's «✕» (top 10 px,
     44 × 44, ending 54 px below the sheet's top) sat on that entry's badge.
   - **Change drawn:** the first entry gets **`margin-top: 31px`** when no group heading comes before it. Its top
     moves from 27 px to **58 px** below the sheet's top, 4 px under the «✕» row, so the entry and its badge are
     fully visible. Today's first heading takes 19 px (its entry starts at 46 px).
   - **Why not the same top as today's first entry (46 px):** that would still touch the «✕», so the list starts
     below the «✕» row instead. One CSS rule; no other change.
   - **Correction (measured 4 Dec, while drawing the English pictures):** the 31 px margin collapses with the grab
     bar's 10 px bottom margin. In the pictures as drawn, the first entry's top is therefore **48 px** below the
     sheet's top, not 58 px: it starts 6 px above the «✕» box's bottom (54 px). The badge sits lower (its centre is about 72 px down) and is clear of the «✕».
     A top of 58 px would need `margin-top: 41px`. The rings in the AFTER pictures now start 3 px under the «✕» box
     (redrawn again, Arabic and English); the list itself is drawn as before (48 px).

## What reads badly (for the builder and the reviewer)

- **The close button:** fixed in the pictures by forced choice 6.
- **A heading over a single entry.** The two-entry lists (Marketing, storekeeper) and Catalogue's three-entry list show a heading over one entry
  («التقارير والإعداد» over «سجل النشاط», Catalogue's «العملاء» over «طلبات الحقوق»): a heading that reads like more is coming. Same for Finance's «[الفلوس] الموردين والمطابع والورش» and
  «[التسويق] الكوبونات» (one entry each, as before).
- **The «المخزن» gap.** The 16 px gap with no heading reads well enough in Management's and Operations' lists. In
  Finance's list «المخزن» sits between «العملاء» and «الفلوس» and could still be taken as the last of «العملاء».
- **Names in the pictures.** The sheet's own line «<name>، <role>» shows the test people's made-up names; file names
  and these notes use roles only.
- **Rings redrawn (qa-2 row 26.5).** In every AFTER picture each ring is now drawn inside its entry's own box, starting at least 5 px below the heading above it and clear of the «✕» box; nothing else changed.

## Hand-over pictures

The six AFTER lists in English at 360 for the builder, in `img/handoff/`: `c11b-1-after-360-en.webp`,
`c11b-2-operations-360-en.webp`, `c11b-2-finance-360-en.webp`, `c11b-2-catalogue-360-en.webp`,
`c11b-2-marketing-360-en.webp`, `c11b-2-storekeeper-360-en.webp`. They use the same method, data and rings as the
Arabic ones. Card 15 is applied, with the same space above the first entry and 16 px above «Warehouse». There is no
computer picture, because the list exists only on a phone.

- **Forced choice:** the two group headings that have no key today come from `proposal/handoff/c11.md`: «Customers»
  and «Reports and set-up». Every other heading and entry uses today's English keys. No heading or entry was left
  without English.
- **Forced choice:** in English the sheet runs left to right, so the «✕» sits on the right, above the badges. The
  rings start 3 px under the «✕» box, as in the Arabic pictures, where the «✕» is on the left.
- **Forced choice:** «Warehouse» has no heading, so it stands alone with 16 px of space above it, as in Arabic.
- **Seen, not changed:** for every role but Management, the second-place entry reads «My requests»
  (`sh.myRequests`); Management's reads «Approvals».
- **Seen, not changed:** the storekeeper's role reads «Warehouse» in the signed-in line, the same word as the
  warehouse tab on its bar.
- **Seen, not changed:** the Catalogue bar says «Designs», while «More» says «Ready designs» elsewhere
  (Management's list). These are today's two keys.
- **Seen, not changed:** the signed-in line shows the person's Arabic name next to the English role (for example
  «<name>, Finance»). The test names are made up, and the files use role names only.
- **Seen, not changed:** the storekeeper's «My requests» has no badge in the test data. Catalogue's «Rights requests»
  has no badge either, as in the Arabic picture.


Note by the chief of staff (4 Dec, about 21:20 Cairo): the six Arabic AFTER pictures in `next/img/` were put back to exactly the files Management saw and approved (commit `ea54784`); the ring correction above stays only in the English builder pictures in `next/img/handoff/`. The list itself is the same in both.
