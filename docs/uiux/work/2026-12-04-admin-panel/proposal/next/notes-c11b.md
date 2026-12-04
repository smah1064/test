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
| Operations | اليوم · الإنتاج · المراجعة · الطلبات | [الطلبات] عند المطابع والورش ٤ · مشاكل العملاء ١ · حسابات العملاء · الإحصائيات · [أدوات الإنتاج] فيلم DTF · المطابع والورش · المخزن · [الإدارة والإعدادات] طلباتي للموافقة ١ · سجل النشاط · طلبات الحقوق ١ | طلباتي للموافقة ١ · [الطلبات] عند المطابع والورش ٤ · فيلم DTF · [العملاء] مشاكل العملاء ١ · طلبات الحقوق ١ · حسابات العملاء · المخزن · [التقارير والإعداد] الإحصائيات · المطابع والورش · سجل النشاط |
| Finance | اليوم · الطلبات · الحسابات · الخزنة والبنوك | [الطلبات] عند المطابع والورش ٤ · مشاكل العملاء ١ · حسابات العملاء · الإحصائيات · [أدوات الإنتاج] المخزن · [التسويق] الكوبونات · [الفلوس] الموردين والمطابع والورش · [الإدارة والإعدادات] طلباتي للموافقة ١ · سجل النشاط | طلباتي للموافقة ١ · [الطلبات] عند المطابع والورش ٤ · [العملاء] مشاكل العملاء ١ · حسابات العملاء · المخزن · [الفلوس] الموردين والمطابع والورش · [التسويق] الكوبونات · [التقارير والإعداد] الإحصائيات · سجل النشاط |
| Catalogue | اليوم · المنتجات · التصميمات | [الإدارة والإعدادات] طلباتي للموافقة ١ · سجل النشاط | طلباتي للموافقة ١ · [التقارير والإعداد] سجل النشاط |
| Marketing | اليوم · التسويق · الكوبونات | [الإدارة والإعدادات] طلباتي للموافقة ١ · سجل النشاط | طلباتي للموافقة ١ · [التقارير والإعداد] سجل النشاط |
| Storekeeper | اليوم · المخزن (the code's bar also lists «الإنتاج», which this role cannot open) | [الإدارة والإعدادات] طلباتي للموافقة · سجل النشاط | طلباتي للموافقة · [التقارير والإعداد] سجل النشاط |

Each list then ends as today: who is signed in, «غيّر كلمة السر بتاعتي», «English», «خروج».

## Forced choices and things seen

1. **Forced choice: the bar under the open sheet.** In the code the open sheet (z-index 42, fixed at the bottom)
   covers the bottom bar (z-index 30), so on a real phone the bar is not visible while «المزيد» is open. To show
   the bar as asked, each picture adds the role's bar, captured with the sheet closed, below a 24 px grey gap. It
   is not where it would be on the phone.
2. **Forced choice: «طلبات الحقوق» drawn as today's code allows (card 15 is not built).**
   - **Operations:** today the code lets Operations open it, so its after-list has «طلبات الحقوق ١» under
     «العملاء». c11.md's «المزيد» table leaves it out for Operations, the after-card-15 reading.
   - **Catalogue:** today the code does not let Catalogue open it, so Catalogue's list has no «العملاء» group.
     c11.md's table shows «[العملاء] طلبات الحقوق» for Catalogue.
   - **After card 15:** Operations loses that entry, and Catalogue gets «العملاء» with that one entry, a heading
     over a single entry.
3. **Seen, not changed: the storekeeper's bar.** `BAR.warehouse` in `admin.js` lists «الإنتاج», but the storekeeper
   cannot open it, so the bar shows «اليوم · المخزن» only, as c11.md says.
4. **Seen, not changed: «المخزون» (`materials`)** stays hidden for every role, since everyone who could see it sees
   «المخزن». So it never appears in any list.
5. **Short lists:** Catalogue, Marketing and the storekeeper have **two entries only**: «طلباتي للموافقة» on its
   own at the top, then «سجل النشاط» under the heading «التقارير والإعداد». Drawn.

## What reads badly (for the builder and the reviewer)

- **The close button covers the first entry's badge.** In every AFTER the list now starts with an entry
  («الموافقات» / «طلباتي للموافقة»), not a heading. The sheet's «✕» (absolute, top 10 px, at the start of the line
  in Arabic, that is the left) sits on that entry's start: Management's badge «٦» and the others' «١» are almost
  hidden under it. Before, a heading came first, so nothing was covered. The build needs room for it, for example
  starting the list below the «✕» row. **Not decided here; drawn as the code would make it.**
- **A heading over a single entry.** The two-entry lists show a heading «التقارير والإعداد» over «سجل النشاط»
  alone: a heading that reads like more is coming. Same for Finance's «[الفلوس] الموردين والمطابع والورش» and
  «[التسويق] الكوبونات» (one entry each, as before).
- **The «المخزن» gap.** The 16 px gap with no heading reads well enough in Management's and Operations' lists. In
  Finance's list «المخزن» sits between «العملاء» and «الفلوس» and could still be taken as the last of «العملاء».
- **Names in the pictures.** The sheet's own line «<name>، <role>» shows the test people's made-up names; file names
  and these notes use roles only.
