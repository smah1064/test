# Catalogue module: Products, the product editor, Ready designs

Screens: `products` (the list and the editor) and `library` (ready designs), for Management and for Catalogue.
Files: `mod.css`, `mod.js` (laid over the real page after the shell), `draw.js` (pictures), `out/` (the pictures),
`work/` (contact sheets, run logs, the numbers in `measure.json`; `probe*.js` are my first look at the screens,
kept for reference and superseded by `draw.js`).

    timeout 280 flock -w 240 ../../browser.lock node draw.js <job> [desk|m360] [ar|en]
    jobs: before, beforeStaff, products, editor, library, staff, en, measure

`mod.js` re-arranges what the real page drew, so the real buttons keep working on the lab copy: searching,
pausing, saving, the "sent for approval" answer and Catalogue's own sign-in are the shop's real behaviour, not
drawings. `window.__naCatOpt = { role }` is optional; without it the role is read from the shell's menu, so the
lead's `s.open(..., { role: 'catalogue', css, js })` works too (prices are then locked by the mock itself).

## Checked against the updated shop code (29 Nov, 05:28 to 05:33)

The shop's code was brought up to the live version while this was being made. Every picture in `out/` (all 92,
before and after) was drawn again on the new code and looked at again on contact sheets (`work/sheet-*.png`).

- **Nothing changed on my screens.** The product list, the editor and ready designs draw the same parts with the
  same words; the measurements came out the same to the pixel (`work/measure.json` against
  `work/measure-before-update.json`). No selector of `mod.js` or `draw.js` had to change.
- `src/roles.js`: the 13 new lines I can see are routes for payments, the wallet, shelves and jobs coming back
  from a printing house. Catalogue still has the same five permissions (`catalog.view`, `catalog.edit`,
  `library.view`, `library.edit`, `uploads`) and every product and ready-design change is still `approve: true`.
  I found no new name in the `PERMS` list compared with my first read (30 names both times); if one was added
  elsewhere, it is not one Catalogue holds.
- `public/admin.html`: the `tab-products` and `tab-library` blocks, and every id my module uses, are as before.
  `public/js/admin.js`: the ready-designs code moved down the file and behaves the same (50 at a time, the fold,
  the bar, the browser's question boxes). `public/js/i18n.js`: `lib.addHelp` and `lib.added` still say «للمتجر»,
  so that wording change still stands.
- Shell fixes: I dropped my own 44 px toast-button patch (now in `shell.css`). Notes now carry the shell's
  border. I kept two things that are not among the four fixes: the toast sits higher while one of my bottom
  bars is showing, and the sticky title row is set back on phones (see "For the lead").
- One run failed at 05:26 while the files were being replaced (the page's own script stopped at sign-in); the
  same job ran clean afterwards.

## Pictures

`<screen>-before.<pf>.ar` and `<screen>-after.<pf>.ar` for `products`, `product-editor`, `library`, on `desk`
and `m360`; one English picture per group (`*-after.desk.en`). States:

- Products: `-after-tall`, `-after-menu` (the row's "more"), `-after-missing` (filter "no costs"), `-after-empty`,
  `-after-pause` (today's own dialog), `-after-paused` (the answer, with "تراجع").
- Editor: `-after-tall`, one per group (`-prices`, `-options`, `-avail`, `-print`, `-more`; `-prices-tall`,
  `-print-tall`), `-after-unsaved`, `-after-leave` (the question), `-after-saved`.
- Ready designs: `-after-tall`, `-after-add`, `-after-zip`, `-after-setting`, `-after-menu`, `-after-picked`,
  `-after-ask`, `-after-done` (with "تراجع"), `-after-removed` («الممسوحة»), `-after-none`.
- Catalogue's view (a real Catalogue sign-in on the copy): `products-catalogue-*`, `product-editor-catalogue-*`
  (`-after`, `-after-prices` locked, `-after-unsaved`, `-after-sent`), `library-catalogue-*` (`-after`,
  `-after-ask`); `*-catalogue-before` is what Catalogue sees today.

## What changed, and which finding it answers

### Products: the list

| Change | Answers |
|---|---|
| One toolbar: search, state (one select holding today's six filters with their counts), "+ منتج جديد". Categories are chips with counts instead of a select. The help paragraph is gone. | brief; A12 (forms and text above the list) |
| 50 rows at a time, "ظاهر ٥٠ من ١٢٠ منتج" and "اعرض ٥٠ كمان (فاضل ٧٠)". | A12 |
| A row is one line: picture, name with its category under it, price in its own column, state tag, then "تعديل", "إيقاف مؤقت" (or "اظهره على الموقع" / "رجّعه للبيع") and "⋯". Behind "⋯": "شوفه على الموقع", "منتج جديد من ده", "وقف البيع". | brief; A8 (pause, stop and edit were 33 px neighbours), A18 |
| The product code is not in the row (search still finds by code). "إضافتنا", "متعدّل", "من المقاسات" and the "آخر تعديل" line are on the product's own page only. | A19 |
| "محتاجة نظرة:" line: chips that filter the list, each with its count: "من غير صورة", "من غير تكاليف" (Management only: Catalogue never sees costs), "مقاسات محتاجة مراجعة". The same words are amber tags on the rows. When nothing is missing the line says so. | brief ("missing something at a glance"); A5 |
| Changes waiting for approval: one line above the toolbar (Management: "تعديلين مستنيين موافقتك." + "افتح الموافقات"), and a blue tag on the product's row. | brief (3); A5 |
| Every action answers in the shell's toast; pausing and stopping carry "تراجع". | A6, A18 |
| Phone: search; state and "+ منتج جديد" on one line; chips in one sliding row; a row is picture, name, price, tags, then three 44 px buttons. | A4, A8, A9 (same idea) |

### Products: the editor

| Change | Answers |
|---|---|
| Nine section links become six groups that stay on screen as chips, one group on screen at a time: الاسم والصور · الأسعار · الألوان والمقاسات · الإتاحة والمخزون · الطباعة · السجل ووقف البيع. Photos sit right under the name; prices have a place of their own; colours and sizes (the options) are together. A link inside the page that points at a section opens its group. | brief ("clear section navigation", "one obvious place for photos, prices and options") |
| The page was one scroll of 5,712 px (9,236 on a phone); the groups are 800 to 2,076 px (1,082 to 3,882). | A12 |
| The habits stay: a Save per section that wakes on a change, "لسه ما اتحفظش", "تراجع". New: while a section has something unsaved its Save bar stays at the bottom of the screen, and its group's chip carries a dot, so nothing unsaved is out of sight. | "What works well"; A2's lesson |
| The code left the header; it is one quiet line under the name fields. Size codes left the price table (they repeat the size's name). | A19 |
| Leaving with unsaved changes, deleting a photo, "undo all" and the pack-price warning ask in the shell's dialog (today: the browser's box). | A7 (same fault), brief |
| A photo's delete button sits on the picture's corner, so the row under it fits "‹ خليها الرئيسية ›" on one line. | tidy |
| Phone: header in three lines, chips slide, the Save bar is one line above the bottom bar, colour dots 44 px. | A8 |

### Ready designs

| Change | Answers |
|---|---|
| A gallery: 5 tiles a row on a computer (about 208 px pictures), 2 on a phone (158 px), instead of rows with a 72 px picture. A tile: tick box, picture (tap = bigger), name, theme, state tag, one main button ("إيقاف مؤقت" / "اظهره" / "رجّعه") and "⋯" ("صورة أكبر", "افتحه على الموقع", "امسح"). The code is gone from view (search still finds it). | brief; A12, A19 |
| One toolbar: search, "ارفع تصميمات (ملف مضغوط)", "+ تصميم جاهز". Each button opens its own form under the toolbar (today: one fold holding both). | brief; A12 |
| State chips are the page's own (الكل · جديد الأسبوع ده · المرفوعة · على الموقع · موقوف مؤقتًا · مش على أي منتج · الممسوحة). Under them: theme, **product (new)**, artwork, order. | brief |
| 50 at a time (already in the code since the review; kept), "ظاهر ٥٠ من ٧١٤ تصميم". | A12 |
| Several at once: tick, then the bar ("إيقاف مؤقت (٣)", "اظهرهم على الموقع", "امسح (٣)", "رجّعهم"). The question is the shell's dialog with today's wording; the answer has "تراجع". "علّم على الكل (٧١٤)" says how many it ticks. The two "all shown" buttons beside the count are gone: tick all, then the bar, does the same with one more tap. | brief; A7, A6 |
| «الممسوحة» stays, with its line "مفيش حاجة اتمسحت فعلًا…". | brief |
| The text-only rule (Management's switch) is behind a quiet "إعداد العرض" at the end of the filters; it opens under the toolbar. | A12 (a setting above the list) |
| Wording: «للمتجر» → «للموقع» in the add form. | A17 |

### Catalogue's own view

What `src/roles.js` allows, said on the screens:

- **May**: see everything on both screens, selling prices included; change name, description, category, stock,
  colours, sizes, print setup, technology, photos; make a product; pause, stop, sell again; add, pause, show,
  remove and bring back ready designs; upload a zip. Every one of these waits for Management.
- **May not**: change selling prices (nor the embroidery add-on), tick "dimensions checked", use the text-only
  switch (not drawn for Catalogue), see costs (so no "من غير تكاليف" for Catalogue).

How the screens say it:

- **"My requests" state line** on both screens: "تعديلين مستنيين موافقة الإدارة." + "شوف طلباتي". With nothing
  waiting it is one quiet line: "أي تعديل هنا بيتبعت للإدارة، وبيتنفّذ بعد ما توافق عليه."
- A product with a waiting change carries a blue tag "تعديلك مستني الإدارة" in the list, and on its own page:
  "تعديل واحد مستني موافقة الإدارة على المنتج ده. اللي على الموقع دلوقتي هو اللي قبل التعديل."
- Save reads **"ابعت للإدارة"** with "بيتنفّذ بعد موافقة الإدارة" beside it; an unsent change reads "لسه ما
  اتبعتش". After sending: the message "اتبعت للإدارة للموافقة: …" with a "طلباتي" button, and the section keeps
  today's "اتبعت للموافقة: مستني الإدارة".
- **Prices**: the chip has a lock; the section shows the values as plain text with one line: "أسعار البيع
  بتحددها الإدارة بس. تقدر تشوفها هنا، ولو شايف سعر محتاج يتغيّر كلّم الإدارة." No Save there.
- A question before removing designs adds: "الطلب هيتبعت للإدارة، وبيتنفّذ بعد ما توافق."

## Daily jobs, counted

Clicks = taps on a control, boxes = fields typed. Places are px from the top of the page (`work/measure.json`).
"Today" was measured with the lab's sign-in, whose two bars add about 100 px on a computer and 160 px on a
phone; a personal login does not have them.

| Job | Today | Redesign |
|---|---|---|
| Change a selling price in Products | 4 clicks, 2 boxes. Price box 2,688 px down (4,047 phone), reached by the "الأسعار" link | 4 clicks, 2 boxes (المنتجات, search, "تعديل", "الأسعار", price, "حفظ"). Price box 534 px (575 phone); Save in view while unsaved |
| Add a product photo | 4 clicks, 1 box, file chooser. Button 4,962 px down (8,147 phone), reached by the "الصور" link | 3 clicks, 1 box, file chooser. Button on the first group, 1,027 px down (1,295 phone): one scroll instead of a click |
| Pause a product | 3 clicks, 1 box (the reason is pre-ticked) | the same 3 clicks, then "تراجع" for a slip |
| Stop selling a product from the list | 2 clicks | 3 clicks ("⋯", "وقف البيع", confirm): one more, on purpose |
| Find products that lack a photo, costs or a dimensions check | not on this screen (costs: Accounts → prices; photos and the check: inside each product) | 1 click on a chip |
| Reach the first product | 553 px (842 phone) | 446 px (484 phone) |
| Scroll all that is drawn | 13,906 px for 120 rows (26,862 phone) | 4,052 px for 50 (7,466 phone) |
| Reach the first ready design | 772 px (1,344 phone) | 468 px (508 phone) |
| Look at a design properly | 72 px picture, 1 click each to enlarge | about 208 px (158 phone) in the tile: no click |
| Pause three designs | 5 clicks, browser box | 5 clicks, shell dialog, "تراجع" |
| Add a design from a share link | 3 clicks, 1 box | 3 clicks, 1 box |
| Catalogue: change a colour and know where it went | Save says "حفظ"; a 6-second message; the section's line until the page is left; the badge on "طلباتي" | Save says where it goes; message with "طلباتي"; the section's line; a line on the product; a tag in the list; the state line on both screens |

## New and changed wording

Existing wording is kept wherever it was already right; these are new or changed.

| Where | Arabic | English |
|---|---|---|
| State select, first option | كل الحالات | Any state |
| State select, last option (was «الأرشيف») | اتوقف بيعه (الأرشيف) | Stopped selling (archived) |
| Needs line | محتاجة نظرة: | Needs a look: |
| Chip / row tag | من غير صورة | No photo |
| Chip / row tag (Management) | من غير تكاليف | No costs |
| Chip | مقاسات محتاجة مراجعة | Dimensions to check |
| Row tag, Management / Catalogue | المقاسات محتاجة مراجعتك / المقاسات مستنية الإدارة | Dimensions to check / Dimensions with Management |
| Needs line, nothing missing | ✓ مفيش منتج ناقصه حاجة | ✓ Nothing is missing |
| Row tag, Management / Catalogue | تعديل مستني موافقتك / تعديلك مستني الإدارة | Change to approve / Waiting for Management |
| Count (was «{n} من {total} منتج») | ظاهر {a} من {b} منتج | Showing {a} of {b} products |
| "⋯" (its name for screen readers) | المزيد | More |
| Empty list (was «مفيش حاجة مطابقة.») | مفيش منتج مطابق · جرّب كلمة تانية، أو شيل البحث والفلاتر. | No product matches · Try another word, or clear the search and filters. |
| Management's line (1, 2, 3–10, 11+) | تعديل واحد مستني / تعديلين مستنيين / {n} تعديلات مستنية / {n} تعديل مستني … موافقتك. | 1 change is waiting for / {n} changes are waiting for your approval. |
| its button | افتح الموافقات | Open approvals |
| Catalogue's line | … موافقة الإدارة. | … Management. |
| its button | شوف طلباتي | My requests |
| Catalogue, nothing waiting | أي تعديل هنا بيتبعت للإدارة، وبيتنفّذ بعد ما توافق عليه. | Changes here go to Management and are applied once approved. |
| After pause / stop, button | تراجع | Undo |
| After undo | رجع زي ما كان | Back as it was |
| Editor groups | الاسم والصور · الأسعار · الألوان والمقاسات · الإتاحة والمخزون · الطباعة · السجل ووقف البيع | Name & photos · Prices · Colours & sizes · Availability & stock · Printing · History & stop selling |
| Code line | كود المنتج: tshirt · ثابت ومش بيتغيّر، وهو اللي في لينك المنتج على الموقع. | Product code: tshirt · Fixed. It is the one in the product's link in the shop. |
| Leave question (was a browser box) | تخرج من غير حفظ؟ · فيه تعديلات على المنتج ده لسه ما اتحفظتش. لو خرجت دلوقتي هتروح. · كمّل التعديل / اخرج من غير حفظ | Leave without saving? · Some changes to this product are not saved yet. Leaving now drops them. · Keep editing / Leave without saving |
| Delete a photo (was a browser box) | تمسح الصورة دي؟ · هتتشال من صور المنتج على الموقع. · امسح الصورة | Delete this photo? · It leaves the product's photos in the shop. · Delete the photo |
| Catalogue: Save | ابعت للإدارة | Send to Management |
| Catalogue: beside Save | بيتنفّذ بعد موافقة الإدارة | Applied once Management approves |
| Catalogue: unsent (was «لسه ما اتحفظش») | لسه ما اتبعتش | Not sent yet |
| Catalogue: on a product, nothing waiting | تعديلاتك على المنتج بتتبعت للإدارة، وبتظهر على الموقع بعد ما توافق. | Your changes to the product go to Management and show in the shop once approved. |
| Catalogue: on a product, waiting | {…} موافقة الإدارة على المنتج ده. اللي على الموقع دلوقتي هو اللي قبل التعديل. | {…} Management on this product. The shop still shows it as it was. |
| Management: on a product, waiting | {…} موافقتك على المنتج ده. | {…} your approval on this product. |
| Prices, Catalogue (was «…واطلب من الإدارة تغيّرها.») | أسعار البيع بتحددها الإدارة بس. تقدر تشوفها هنا، ولو شايف سعر محتاج يتغيّر كلّم الإدارة. | Only Management sets selling prices. You can see them here; if a price needs changing, tell Management. |
| Catalogue: inside a question | الطلب هيتبعت للإدارة، وبيتنفّذ بعد ما توافق. | This goes to Management and is applied once approved. |
| Message of a sent change, button | طلباتي | My requests |
| Designs: search (was «دوّر بالاسم أو الكود») | دوّر بالاسم أو بالكلام اللي على التصميم | Search by name or the words on the design |
| Designs: buttons (was one fold «+ إضافة تصميمات (ملف zip، أو لينك مشاركة واحد)») | + تصميم جاهز · ارفع تصميمات (ملف مضغوط); phone: ارفع ملف مضغوط | + Ready design · Upload designs (zip); phone: Upload a zip |
| Designs: add form title | تصميم جاهز جديد: من رابط مشاركة | New ready design: from a share link |
| Designs: add form help («للمتجر» → «للموقع», «اضغط» → «دوس») | اعمل التصميم في المحرر، ودوس «مشاركة» وانسخ الرابط، وبعدين الصقه هنا. هيتضاف للموقع ويتظبط على كل المنتجات. | (unchanged) |
| Designs: after adding, for the build (was «تمت إضافة «{name}» للمتجر.») | «{name}» اتضاف للموقع. | (unchanged) |
| Designs: product filter (new) | كل المنتجات, then each product's name with how many designs are offered on it | All products, then … |
| Designs: count | ظاهر {a} من {b} تصميم | Showing {a} of {b} designs |
| Designs: tick all (was «علّم على كل المعروض») | علّم على الكل ({n}) | Tick all ({n}) |
| Designs: tile button for a paused one (was «اظهره على الموقع», kept as its tooltip) | اظهره | Show |
| Designs: tile menu | صورة أكبر | Bigger picture |
| Designs: Management's switch | إعداد العرض | Display setting |

For the build: four lines of today's text say "the switch at the top" («الاختيار اللي فوق»: `rd.noneLimited`,
`rd.pausedLimited`, `rd.shownNone`, `rd.done.showSomeNone`); with the switch behind "إعداد العرض" they should
name it («إعداد العرض»).

## Pretend

- **Sample data, added to the lab copy through the shop's own API** (`prepare()` in `draw.js`; nothing on the
  live site): a cost of 1 on every product but six, so "no costs" marks a few rows and not all (the seed has no
  costs at all; how many the live shop lacks is not known to me); «زينة رمضان بالاسم» paused for the season
  until 20 Jan 2027 and «محفظة جلد محفورة» paused for a supplier; «جاكيت جينز» stopped; «مج سحري» with 3 in
  stock; a new product
  «كاب أطفال» made from the cap; a tumbler made from measurements, «تمبلر استانلس» (170 mm high, sample
  numbers), waiting for its dimensions check; two photos on the T-shirt (the shop's own two pictures of it); three
  designs removed; a Catalogue team member «كريم» with three changes waiting (pause «هودي أطفال», a photo for
  «كاب أطفال», pause one football design). The names شريف and كريم are the lead's.
- **The product filter** in Ready designs is drawn and filled with real counts, but only hides tiles among the
  50 on screen; no picture shows it in use.
- **"تراجع" after several designs** sends the opposite request and reopens the tab: a mock's way, not the build's.
- **Six groups, the "⋯" lists, the tiles**: the mock moves the real page's own parts; nothing is rebuilt.
- Not pretend: every count on the pictures, the prices, the pause dialog, saving, the "sent for approval" answer
  and its summary, and what Catalogue sees (a real Catalogue sign-in on the copy).

## What the real build needs

**Products** (`public/js/admin-products.js`, `public/css/admin-products.css`, `public/js/i18n-admin-products.js`):

1. `renderList` / `renderRows` / `rowHtml`: the toolbar, category chips, the state select, 50 at a time, the row
   (price column, tags, three actions, the "more" list), the needs line.
2. Missing marks: photo and dimensions from what the catalogue answer already holds (`photos`, `mainPhoto`, the
   two picture indexes the page loads, `drinkware.checkedAt`). Costs: the page reads `GET /api/admin/pricing`
   for people with `accounts.view` (the mock does this), or, cleaner, the server adds `costsSet` to each product
   of `GET /api/admin/catalog` for them (`src/app.js`, one field). That is the only server change, and it is
   optional.
3. Waiting changes: `GET /api/admin/approvals?status=pending` exists (Management gets all, a team member their
   own); the list reads each one's path for the product.
4. "تراجع" after pause / stop: `POD.toast` already takes an action; it calls the page's own "show in the shop".
5. Editor: `jumpHtml` → six groups (one attribute on `.pm-edit` and CSS), links to a section open its group;
   the Save bar sticks while its section is unsaved (CSS `:has`, or a class set in `setDirty`); the code line.
6. Four `confirm()` calls (leave, delete a photo, undo all, pack-price warning) → the page's own `dialog()`.
7. Catalogue wording: three strings and two conditions (`can('prices.edit')`, `owner()`).

**Ready designs** (`public/admin.html`, `public/js/admin.js`: the main chat's file, `public/css/admin-library.css`,
`public/js/i18n-admin-library.js`):

1. `admin.html`: the toolbar, two folds instead of one, the switch in a third, the filters row with a product select.
2. `admin.js`: `libRowHtml` → the tile (the 420 px "crop" picture it already draws, not the 144 px one);
   a product filter in `libScoped()` (`d.products` is in the answer); count and "tick all" texts; `confirm()` →
   `askForm` (already in the file); the message with "تراجع" (the same `PATCH` with the opposite value).
3. CSS: the grid, the tile, the tick box, the bar.
4. No server change.

**For the lead (shell)**:

- Phones: today's stylesheet makes the title row sticky (`styles.css` line 2231, added with the one-row tabs).
  Under the shell it covers the top bar when the page scrolls. `mod.css` sets it back for every screen (first
  rule of its phone block); it belongs in `shell.css`.
- `mod.js` does three things page-wide that every module could use, and that would clash if a second module did
  them too: it turns the page's `confirm()` into the shell's dialog (the question is shown, and "yes" presses
  the same button again), it says each of the page's own messages in `.na-toast` (and hides `#toast-root`), and
  it wraps `fetch` to remember the last change for "تراجع". Best lifted into `shell.js`.
- Everything in `mod.css` that touches a shell part is kept to `#tab-products` and `#tab-library`. New parts:
  `.na-select`, `.na-filters`, `.na-miss`, `.na-count`, `.na-more`, `.na-menu` (+ `.na-dots`), `.na-secnav`
  (+ `.na-dot`), `.na-gallery` / `.na-tile`, `.na-code`, `.na-note.na-cat` (a note with an icon and one button).

## Open questions for the owner

1. **Stop selling** is now behind "⋯" on a row (and on the product's own page), one tap further than today, to
   keep it away from "pause". Fine, or do you want it back on the row?
2. **"من غير صورة"** marks a product that has no picture of its own (a new product still showing the picture of
   the one it was made from). Is that the right meaning, or should it mark every product without real photos
   uploaded on this screen (in the lab's seed none of the 119 has any)?
3. **The state tag**: every row says "على الموقع". Keep it on every row, or show a tag only when a product is
   paused, stopped or missing something?
4. **Photos under the name**, on the editor's first screen. Or photos first, above the name?
5. **Ready designs tile**: name, theme and state. Do you also want "which products it is on" on the tile?
6. **"علّم على الكل (٧١٤)"** then one question pauses or removes all 714, as today. Keep it, or ask twice above
   some number?
7. **Catalogue and prices**: the locked prices say "كلّم الإدارة". Do you want a button there that sends
   Management a price suggestion (a new feature), or is talking enough?
8. **"إعداد العرض"** (text-only designs on picture products) is behind a quiet button. Fine, or keep the switch
   always in view?

## Known defects in the pictures

- The pause dialog's date box reads "mm/dd/yyyy": the test browser's language, not the shop's.
- The pause, stop and new-product dialogs are today's own (the review's "best confirmation"); only their buttons
  were made 44 px. They do not use the shell's dialog look.
- On a computer the twelve category chips take two lines.
- Category chips count products on sale; they do not follow what is typed in the search.
- English keeps today's "in the shop" where Arabic says «على الموقع».
- Design pictures are drawn by the page one after another (as today); the pictures here were taken after
  waiting for them. On a slow phone a tile shows its grey shimmer first.
- On a phone a tile's "⋯" list lies over the tile below it.
