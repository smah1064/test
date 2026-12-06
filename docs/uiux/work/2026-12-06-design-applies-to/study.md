# Study: choosing which products a ready design applies to (#350)

Task 2026-12-06-design-applies-to. Study only: nothing drawn, no spec yet.
How I checked: **[code]** = I read it in `/home/user/test`. **[local]** = I ran a copy of the shop on a temporary data folder
(`/tmp/claude-0/s/813987471960/scratchpad/`, a fresh copy, no customers) and looked at it with Playwright at Arabic 360 and 1366.
Numbers are from that fresh copy; the live shop may have more adjustments (zip uploads, paused designs) that I cannot see.
Not checked: Context7 (unreachable from here; not needed for this study), the live shop (never touched), the zip review screen
(read in code only, not walked), the customer's cart and saved-design screens (only how the server saves a design).

## 1. How it works today

**The rule that decides a design's products** [code `src/library.js` `productsFor`]
1. A design with its own list (`products` is an array) uses exactly that list. No shape, colour or "takes no general designs" check
   runs on it.
2. Any other design starts from its **subject's** list (`FITS`, one fixed table in the code, 34 subjects). Then, in this order:
   products added or removed by `alsoProducts` / `notProducts`; products made from another one by a manager follow their base product;
   then each product is kept only if it takes general designs, the **name list** suits (designs with {Name} fields only go on name-list
   products), the **shape** fits (`fitsShape`: product print area against the design's shape, kept if between 0.5x and 2.25x), and the
   **colour** fits (`fitsColour`: a design drawn for a dark colour needs a product with a dark colour, and the other way round).
3. Only after that, if Management's switch "text-only designs only where there is no picture design" is on (`textOnlyLimited`,
   Management only), text-only designs lose more products. In the fresh copy the switch is on and cuts 349 designs [local];
   the live value I could not read.

**What an admin can do today** in «التصميمات الجاهزة» [local + code `public/js/admin-library.js`]
- Search; filters: product, subject («القسم»), with-picture or text-only, sort; state chips (all, new this week, on the site, paused...).
- Per design: pause / show / delete / bring back. Tick several tiles and pause, show, delete or bring back all of them (bar at the bottom).
- Open a bigger picture: it shows the code, who added it and **«معروض على: تيشيرت كلاسيك، هودي، سويتشيرت +٢٣ كمان»**, read only.
- Add a design from the editor's share link; upload a zip; add fonts; the text-only switch (Management).
- **Nothing changes a design's products or subject after it is published.** The server proves it: a library change that carries
  `products` is refused («badProductField») [local: sent as Catalogue, refused]. The routes only know `hidden` and `deleted`.
- The one place where products are ticked is the **zip upload review** (`public/js/admin-uploads.js`, `prodsHtml`): a list of chips,
  each with a tick and a one-line reason («⚠ ...», dpi, ink clash), the best 6-ish first, «كمان» to show more, a dropdown to add
  any other product. This review has its **own scoring** (`suggest` in `src/design-upload.js`: shape, resolution, ink) which is not the
  library's `fitsShape` / `fitsColour`. After publishing, an uploaded design carries its ticked list as its own list (rule 1).
- «المنتجات» (the products screen) says nothing about designs [code: no mention in `admin-products.js`; local: list of 121 with
  category chips «ملابس ١٣ ...»]. A product's page shows no designs.

**Words today:** the same word «القسم» means a design's subject (filter in «التصميمات الجاهزة») and a product's category (chips in
«المنتجات»). They never meet in one sentence today; the new screens will put them side by side. [code `i18n-admin-library.js`, `i18n-admin-products.js`]

## 2. The real numbers [local, from the shop's own data]

| What | Number |
|---|---|
| Ready designs | **731** (all templates; 224 with picture art, 507 text-only) |
| Subjects | **34** (smallest 6 designs, biggest «للأعمال» 67, «رمضان» 64, «جمل مضحكة» 54) |
| Products | **121** in **11** product categories (ملابس 13, المنزل 28, إكسسوارات 5, أدوات مكتبية 3, هدايا ومناسبات 16, المدرسة 5, للأعمال 23, كتب أطفال 2, طباعة صور 2, أقمشة ومفروشات 5, حفر وقص ليزر 19) |
| Products that take **no general designs** | **52**: laser 28, CNC / UV / lantern "own designs only" 11, fabric by the metre 6, blanks 4, books 2, photo set 1 |
| Products that take designs | **69** in 8 categories (للأعمال 18, المنزل 14, ملابس 13, هدايا ومناسبات 11, إكسسوارات 5, المدرسة 4, أدوات مكتبية 3, طباعة صور 1). **This is the longest tick list a phone must show.** |
| Designs with **their own fixed list** | **236** (146 laser, 37 CNC / UV / lantern, 53 on ordinary products; 220 of the 236 have exactly one product) |
| Designs that add or remove products one by one | 35 add (`alsoProducts`), 26 remove (`notProducts`) |
| Licensed (Marvel) designs | 13, each with its own one-product list, 12 different products (the collection's licence list) |
| Subject lists | 12 to 31 products each |
| Products per design today (without the text-only switch) | median 17, most 34, none with 0 |
| Designs on **no product** (with the switch on) | 57, all text-only: hidden by Management's own text-only switch, which is **on** in a fresh copy; with the switch off no design is on no product (under answer 53 A the chip «مش على أي منتج» counts designs with nothing shown after the switch and hand ticks). The 57 are also paused |
| Products with **no** design at all | 2 (`bookmarks`, `placecards`); the most-used T-shirt has 475 designs |
| Colours | 69 products take designs; 54 of them have more than one colour (median 3, most 7), 216 colour cells in all |
| Products made by a manager from a base | 0 in the fresh copy (the code lets a product follow its base's designs) |

The 236 own-list designs all carry their own shape; that is the closest thing to "exact shape" the data has. There is **no flag**
saying "exact shape" today. Of the 236, 183 are laser / CNC / UV / lantern (their own products take only their own designs);
53 are on ordinary products (13 of them licensed): 5x7 cards, mouse pads, business cards, letterhead, folders, envelopes, banners, a cap, a polo...

## 3. Who may do what today [code `src/roles.js`, `src/app.js`; local]

- **Catalogue** («المنتجات والتصميمات»): `library.view`, `library.edit`, `uploads`. **Management** («الإدارة»): everything. Operations,
  Finance, Marketing and Warehouse have no access to the library.
- **Catalogue's library changes wait** («الموافقات», `approve: true`): publish a design, pause / show / delete (one or many), publish
  an upload. The request is kept exactly as sent and **run again unchanged** when Management approves. Management's own changes go
  live at once. [roles.js lines 267-278]
- A change is checked **when it is sent**, not only when approved (e.g. a design that does not exist is refused at once) [app.js `APPROVAL_CHECKS`].
- Approvals show a short sentence («تصميمات جاهزة: تصميم واحد: إيقاف») and a table of "what changes" (field, value) in both languages;
  Management can type a note to the person who asked, next to «وافق» and «ارفض» [local screenshot `img/today-approvals-360.png`].
- Limits to remember: one person has at most 50 waiting changes; the same change pressed twice is one request; a bulk library
  change may hold up to 2000 designs; the single-design route takes only 1 KB and the bulk route 64 KB, so the new routes will need bigger limits.
- The tile of a design with a waiting change shows a tag («تعديل مستني»), already built [code `rd.tagWaitMine`].
- The text-only switch is Management's alone (`settings`).

## 4. The rule after his 8 answers (one sentence per case)

1. **Ordinary design, one subject:** its products are its subject's list, plus the ones ticked on for this design, minus the ones
   unticked for this design; it remembers **only its own differences**, so every other product keeps following the subject's list
   when that list changes (our reading of answer 1: "not adjusted" applies per product, not to the whole design).
2. **Design in several subjects:** it shows under each subject and its products are the **union** of the subjects' lists, then its own
   differences on top; the **first** subject is the main one (it picks the product the design is pictured on).
3. **Exact-shape design:** its list is its own and never follows a subject; the only products offered to tick are those of the **same
   making way** (the product's `process`, e.g. engrave, lasercut, cnc, uv, paper) whose print area passes the same shape test; all
   other products are not shown.
4. **Licensed design:** any product can be ticked; every product outside the design's licence list (today: its one product) carries a
   **licence warning** on top of any shape or colour warning; the rest of the Marvel rules and "draft until Management says publish" stay.
5. **Shape or colour check fails:** the product is greyed with its reason, starts **off** (so on day one the shop looks exactly as
   today), and can be turned on after a warning; this holds for ordinary and licensed designs, not for exact-shape ones (rule 3).
6. **Colours:** by default every colour of a ticked product (as today); optionally limited per design and product (never fewer than one;
   unticking every colour is the same as unticking the product); the colour check offers its suggestion, nobody is limited without
   a tick; sizes are never limited.
7. **Products that take no general designs (52):** not offered for ordinary designs, with one line saying why (today's rule, kept).
8. **Who and when:** Catalogue and Management; Catalogue's change waits in «الموافقات»; **the server refuses** to save a design on a
   product (or colour) it is not allowed on.
9. **Go-live changes nothing for customers:** every design starts with exactly the list it has today (the 236 stay "their own", the 495
   others follow their subject's list); only later edits change the shop.

## 5. Every place that must respect it

| Place | Today | Code |
|---|---|---|
| Product page's ready-design grid and its «designed» photo | filters `/api/library` by `POD.designFor`; the photo is dropped if its design is not offered | `product.js:70`, `:174` |
| `/designs` filter by product | `designFor` | `designs.js:85` |
| Design page's product switcher | `designFor`; **if a design fits nothing it falls back to every ordinary product** | `design.js:78-79` |
| Editor's ready-design picker and search | `designFor` for the open product | `editor.js:2197`, `:2911` |
| Search "designs to try" | `/api/library?ids=` | `site-search.js:334` |
| `/api/library` and `/api/library/:id` | list offers designs with **zero products** too (only text-only "limited" ones are held back) | `app.js:2744-2765` |
| **Saving a design on a product** | the server checks only that the design is shown, never that the product or colour is allowed. **This is the new check.** | `app.js:2490-2498` |
| Checkout / order | no re-check found (not read in depth) | - |
| The dashboard: filter by product, counts per product, viewer line «معروض على», "limited" notes | read `d.products` | `admin-library.js:79, 86, 461, 746` |
| Zip review and its publish | own scoring; stores an own list | `admin-uploads.js`, `app.js:10015` |
| Approvals: words and "what changes" table for each new action | per route label + `changes` | `roles.js` ROUTES, `app.js:8240` |

`POD.designFor` in `public/js/common.js:683` is the one client function four pages share. After the build it must also know the
colours. The editor's picker puts a design on the canvas without marking where it came from (only the design page's link into the editor,
`?library=`, sets it), so the server can check a design **started from the design page**; a customer's own drawing or a picker drop is
not something it can know about [code `editor.js` `libraryId`, `app.js:2490`].

## 6. Risks and edge cases the picture must answer

1. **A design left with no product.** Today it can still be listed and the design page then offers it on every ordinary product
   (the fallback above). After the build it must leave the shop and the dashboard must say «مفيش منتج» (and a filter for it).
2. **A product unticked while the design is in a cart, a saved design or an open order.** The cart item and saved design are
   copies the customer made; nothing re-checks them. Placed orders must never change. Open question for Management (Q51).
3. **Two subjects that disagree.** Union; an untick by hand sticks even if the other subject lists the product; removing a product
   from one subject does not remove it from a design that is also in a subject that still lists it. The screen must say where each
   tick comes from («من القسم» / «ضفته أنا» / «شيلته أنا»).
4. **A subject's list changes** and 50 to 67 designs follow it: the approval card must say the number ("changes 54 designs") and list
   the ones with their own adjustments that **do not** change.
5. **A phone and 69 products.** One flat list is about 69 rows of 44 px, 3000+ px of scroll. Group by the 8 product categories, folded,
   with "ticked / of" on each header and one tick for the whole group; colours open only inside a ticked product; at most about 7 dots.
6. **Bulk over many designs** (the list can select all 731): one request, one approval card, with a summary (what is added, removed,
   how many designs really change, how many already had it, how many are skipped because exact-shape).
7. **Two warnings on one product** (licensed + shape + colour): show every reason, one line each, never only one.
8. **The text-only switch** cuts lists after the rules above; a product ticked by hand for a text-only design would silently vanish.
   Open question (Q53).
9. **Catalogue's waiting change meets Management's later change** to the same design: the approvals screen already has a
   "changed since" mark; the new card must reuse it.
10. **Two fit engines** (library `fitsShape` / `fitsColour` and the zip review's `suggest`) can disagree; the new screens use the
    library's, as it is what the shop enforces. The zip review keeps its own until it is moved over.
11. **Products that are paused or not yet sold** keep their ticks; they only do not show in the shop.
12. **Heavy requests:** one design with 69 products and colours may pass the 1 KB limit of today's single-design route (builders).

## 7. Screenshots (Arabic, local copy, no customer data)

- `img/today-library-360.png`: the list, search, the three top buttons, chips, the two filters (the product filter is cut at the left
  edge at 360: an old fault, not part of this task).
- `img/today-bulk-360.png`: two tiles ticked; the bottom bar offers only pause, delete.
- `img/today-viewer-360.png` and `img/today-viewer-products-360.png`: the bigger picture; the last line is the read-only products.
- `img/today-viewer-1366.png`, `img/today-library-1366.png`: the same at 1366 (the side menu on the right; 5 tiles a row).
- `img/today-approvals-360.png`: «الموافقات» with a Catalogue change waiting (a pause), with its small table and the note field.
- `img/today-products-360.png`: «المنتجات»: 121 products, 11 category chips, nothing about designs.
